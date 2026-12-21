import { after, NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyPromoCoupon, creatorEmail, syncSubscription } from "@/lib/billing";
import { sendDowngradedToFree, sendPaymentFailed, sendTrialEnding } from "@/lib/email";
import { requireEnv, portalGracePeriodDays } from "@/lib/env";
import { PLANS, formatPrice, formatPromoPrice, isPaidPlan } from "@/lib/plans";
import { getUsage } from "@/lib/limits";
import { purgeDate } from "@/lib/free-plan";
import type { CreatorRow } from "@/types/database";
import { fulfillOrder, markOrderPaid } from "@/lib/print-fulfillment";
import { handleReferralInvoicePaid } from "@/lib/growth/server";
import { bookingSessionKind, handleBookingSessionCompleted, handleBookingSessionExpired } from "@/lib/bookings/webhook";
import { handleDisputeClosed, handleDisputeCreated, handleDisputeUpdated, handleEarlyFraudWarning } from "@/lib/disputes/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Si un intento anterior quedó colgado más de esto, se permite reprocesar. */
const STALE_CLAIM_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Falta stripe-signature" }, { status: 400 });

  // El cuerpo debe leerse en crudo para verificar la firma.
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, requireEnv("STRIPE_WEBHOOK_SECRET"));
  } catch (err) {
    console.warn("[stripe] Firma inválida", (err as Error).message);
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  const admin = createAdminClient();

  // --- Idempotencia: "reclamar" el evento insertándolo -------------------
  const claim = await admin.from("stripe_events").insert({ id: event.id, type: event.type });
  if (claim.error) {
    if (claim.error.code !== "23505") throw claim.error; // 23505 = unique_violation
    const { data: existing } = await admin
      .from("stripe_events")
      .select("processed_at, received_at")
      .eq("id", event.id)
      .single();
    if (existing?.processed_at) {
      return NextResponse.json({ received: true, duplicate: true });
    }
    const age = existing ? Date.now() - new Date(existing.received_at).getTime() : 0;
    if (age < STALE_CLAIM_MS) {
      // Otro intento lo está procesando ahora mismo: que Stripe reintente luego.
      return NextResponse.json({ error: "En proceso" }, { status: 409 });
    }
    await admin.from("stripe_events").update({ received_at: new Date().toISOString() }).eq("id", event.id);
  }

  try {
    await handleEvent(event);
    await admin.from("stripe_events").update({ processed_at: new Date().toISOString() }).eq("id", event.id);
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error(`[stripe] Error procesando ${event.type} ${event.id}`, err);
    // Liberar el reclamo para que el reintento de Stripe lo procese.
    await admin.from("stripe_events").delete().eq("id", event.id);
    return NextResponse.json({ error: "Error procesando el evento" }, { status: 500 });
  }
}

async function handleEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      // Reservas, extras y facturas del módulo de Reservas.
      const bookingKind = bookingSessionKind(session.metadata);
      if (bookingKind) {
        await handleBookingSessionCompleted(session, bookingKind);
        return;
      }
      if (session.metadata?.kind === "print_order") {
        // Pedido de impresiones: se marca pagado y se envía al laboratorio
        // después de responder a Stripe (armar el pedido tarda unos segundos).
        const orderId = await markOrderPaid(session);
        if (orderId) after(() => fulfillOrder(orderId));
        return;
      }
      if (session.mode !== "subscription" || !session.subscription) return;
      const subscriptionId =
        typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      await syncAndNotify(subscriptionId, session.client_reference_id ?? session.metadata?.creator_id);
      return;
    }

    case "checkout.session.async_payment_succeeded": {
      // Pago diferido (p. ej. transferencia bancaria) que se acreditó después.
      const session = event.data.object;
      const bookingKind = bookingSessionKind(session.metadata);
      if (bookingKind) await handleBookingSessionCompleted(session, bookingKind);
      return;
    }

    case "checkout.session.expired": {
      const session = event.data.object;
      const bookingKind = bookingSessionKind(session.metadata);
      if (bookingKind) {
        await handleBookingSessionExpired(session, bookingKind);
        return;
      }
      if (session.metadata?.kind === "print_order" && session.metadata.order_id) {
        await createAdminClient()
          .from("print_orders")
          .update({ status: "canceled", failure_reason: "Pago no completado" })
          .eq("id", session.metadata.order_id)
          .eq("status", "pending_payment");
      }
      return;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      await syncAndNotify(event.data.object.id);
      return;
    }

    case "customer.subscription.trial_will_end": {
      // Stripe lo envía 3 días antes de que termine la prueba.
      const result = await syncAndNotify(event.data.object.id);
      if (!result) return;
      const { creator, subscription } = result;
      if (!isPaidPlan(creator.plan)) return;
      if (subscription.status !== "trialing" || !subscription.trial_end) return;
      if (subscription.cancel_at_period_end || subscription.cancel_at) return; // no se cobrará
      // Precio de promoción para los primeros cobros (si se suscribió con prueba).
      const promo = Boolean(subscription.metadata?.promo_coupon);
      if (promo) await applyPromoCoupon(subscription);
      const to = await creatorEmail(creator);
      if (!to) return;
      const plan = PLANS[creator.plan];
      await sendTrialEnding({
        to,
        businessName: creator.business_name,
        planName: plan.name,
        price: promo ? formatPromoPrice(plan) : formatPrice(plan),
        trialEndsAt: new Date(subscription.trial_end * 1000),
        locale: creator.locale,
      });
      return;
    }

    case "invoice.paid": {
      // Referidos: mes gratis para quien invitó o comisión del embajador.
      await handleReferralInvoicePaid(event.data.object);
      return;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object;
      const sub = invoice.parent?.subscription_details?.subscription;
      if (!sub) return;
      const result = await syncAndNotify(typeof sub === "string" ? sub : sub.id);
      if (!result || !isPaidPlan(result.creator.plan)) return;
      const to = await creatorEmail(result.creator);
      if (to) {
        await sendPaymentFailed({
          to,
          businessName: result.creator.business_name,
          graceDays: portalGracePeriodDays(),
          locale: result.creator.locale,
        });
      }
      return;
    }

    // Disputas (contracargos) y alertas tempranas de fraude.
    case "charge.dispute.created":
      await handleDisputeCreated(event.data.object);
      return;
    case "charge.dispute.updated":
      await handleDisputeUpdated(event.data.object);
      return;
    case "charge.dispute.closed":
      await handleDisputeClosed(event.data.object);
      return;
    case "radar.early_fraud_warning.created":
      await handleEarlyFraudWarning(event.data.object);
      return;

    default:
      // Evento no manejado: se registra como procesado para no reintentarlo.
      return;
  }
}

/** Sincroniza y, si la cuenta acaba de pasar al plan Gratis, se lo avisa. */
async function syncAndNotify(subscriptionId: string, creatorIdHint?: string | null) {
  const result = await syncSubscription(subscriptionId, creatorIdHint);
  if (result?.downgraded) await notifyDowngrade(result.creator);
  return result;
}

async function notifyDowngrade(creator: CreatorRow): Promise<void> {
  const to = await creatorEmail(creator);
  if (!to) return;
  const usage = await getUsage(creator.id);
  const deadline = purgeDate(creator.downgraded_at ?? new Date());
  await sendDowngradedToFree({
    to,
    businessName: creator.business_name,
    usedBytes: usage.storageUsedBytes,
    limitBytes: creator.storage_limit_bytes,
    deadline,
    locale: creator.locale,
  });
}
