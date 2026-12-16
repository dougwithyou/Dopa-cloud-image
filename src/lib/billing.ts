import "server-only";
import type Stripe from "stripe";
import { stripe, planFromPrice } from "@/lib/stripe";
import { compCouponForTier, founderCouponForPlan, priceIdForPlan, promoCouponForPlan } from "@/lib/stripe-catalog";
import { compCouponParams, trialDaysFor } from "@/lib/growth/program";
import { createAdminClient } from "@/lib/supabase/admin";
import { appUrl, portalGracePeriodDays } from "@/lib/env";
import { FREE_PLAN, FREE_PLAN_ID, PLANS, TRIAL_DAYS, isPaidPlan, type BillingInterval, type PlanId } from "@/lib/plans";
import type { CreatorRow, SubscriptionStatus } from "@/types/database";
import { isPlatformAdmin } from "@/lib/admin/data";

// ---------------------------------------------------------------------------
// Checkout y portal
// ---------------------------------------------------------------------------

/** Cliente de Stripe del fotógrafo (lo crea si aún no tiene, p. ej. en el plan Gratis). */
export async function ensureCustomer(creator: CreatorRow, email: string | undefined): Promise<string> {
  if (creator.stripe_customer_id) return creator.stripe_customer_id;
  const customer = await stripe().customers.create(
    {
      email,
      name: creator.business_name,
      metadata: { creator_id: creator.id, user_id: creator.user_id },
    },
    { idempotencyKey: `customer-${creator.id}` },
  );
  const admin = createAdminClient();
  const { error } = await admin
    .from("creators")
    .update({ stripe_customer_id: customer.id })
    .eq("id", creator.id)
    .is("stripe_customer_id", null);
  if (error) throw error;
  return customer.id;
}

/** El cupón de embajador cubre este plan (el embajador: Starter y Pro; el educador: todos). */
function compCovers(creator: CreatorRow, plan: PlanId): boolean {
  if (!creator.ambassador_active || !creator.ambassador_tier) return false;
  return compCouponParams(creator.ambassador_tier).applies_to.products.includes(PLANS[plan].stripeProductId);
}

/**
 * Checkout de suscripción con prueba gratis y tarjeta obligatoria (30 días;
 * también si llegó con el enlace de otro fotógrafo; 60 para fundadores). Si el
 * creador ya tuvo una suscripción (p. ej. canceló y vuelve), no se vuelve a
 * regalar la prueba. Fundadores: precio de lanzamiento para siempre.
 * Embajadores activos: el plan gratis mientras participen.
 * Plan anual: 10 meses del precio normal (2 meses gratis); no lleva la promo
 * de los primeros meses, pero el fundador sí conserva su precio (cupón anual).
 */
export async function createCheckoutSession(
  creator: CreatorRow,
  plan: PlanId,
  email: string | undefined,
  interval: BillingInterval = "month",
): Promise<string> {
  const customer = await ensureCustomer(creator, email);
  const comp = compCovers(creator, plan) && creator.ambassador_tier ? await compCouponForTier(creator.ambassador_tier) : null;
  const [price, coupon] = await Promise.all([
    priceIdForPlan(plan, interval),
    creator.founder
      ? founderCouponForPlan(plan, interval)
      : interval === "month"
        ? promoCouponForPlan(plan)
        : Promise.resolve(null),
  ]);
  const trialEligible = !creator.stripe_subscription_id;
  const trialDays = trialDaysFor({ founder: creator.founder, referred: Boolean(creator.referred_by_code) }, TRIAL_DAYS);

  // Promo (o precio de fundador). Con prueba, el cupón se aplica 3 días antes
  // de que termine (webhook trial_will_end) para que no se gaste durante la
  // prueba; sin prueba, va directo en el checkout. Stripe no deja combinar
  // `discounts` con `allow_promotion_codes`. El embajador lleva su cupón
  // desde el inicio (si se pausa, vuelve el de fundador si lo es).
  const discounts = comp
    ? { discounts: [{ coupon: comp }] }
    : trialEligible || !coupon
      ? { allow_promotion_codes: true }
      : { discounts: [{ coupon }] };
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: creator.id,
    line_items: [{ price, quantity: 1 }],
    payment_method_collection: "always",
    ...discounts,
    subscription_data: {
      ...(trialEligible
        ? {
            trial_period_days: trialDays,
            trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
          }
        : {}),
      metadata: {
        creator_id: creator.id,
        plan,
        interval,
        ...(trialEligible && !comp && coupon ? { promo_coupon: coupon } : { promo_applied: "1" }),
        ...(creator.founder ? { founder: "1" } : {}),
      },
    },
    metadata: { creator_id: creator.id, plan, interval },
    success_url: appUrl("/api/stripe/checkout/success?session_id={CHECKOUT_SESSION_ID}"),
    cancel_url: appUrl("/dashboard/billing?checkout=canceled"),
  });
  if (!session.url) throw new Error("Stripe no devolvió la URL de Checkout");
  return session.url;
}

/**
 * Activa o pausa el beneficio de embajador en la suscripción actual. Al
 * pausarlo, un fundador vuelve a su precio de fundador. Sin suscripción no
 * hace nada (el cupón se pone al suscribirse).
 */
export async function setAmbassadorDiscount(creator: CreatorRow, active: boolean): Promise<void> {
  if (!creator.stripe_subscription_id) return;
  const sub = await stripe().subscriptions.retrieve(creator.stripe_subscription_id, { expand: ["items.data.price"] });
  if (sub.status === "canceled" || sub.status === "incomplete_expired") return;
  const price = sub.items.data[0]?.price;
  const plan = (price && planFromPrice(price)) || (isPaidPlan(creator.plan) ? creator.plan : null);
  if (!plan) return;
  if (active && creator.ambassador_tier && compCovers({ ...creator, ambassador_active: true }, plan)) {
    const comp = await compCouponForTier(creator.ambassador_tier);
    await stripe().subscriptions.update(sub.id, { discounts: [{ coupon: comp }], metadata: { promo_applied: "1" } });
    return;
  }
  if (!active) {
    const interval: BillingInterval = price?.recurring?.interval === "year" ? "year" : "month";
    const founder = creator.founder ? await founderCouponForPlan(plan, interval) : null;
    await stripe().subscriptions.update(sub.id, { discounts: founder ? [{ coupon: founder }] : "" });
  }
}

export async function createPortalSession(creator: CreatorRow): Promise<string> {
  if (!creator.stripe_customer_id) throw new Error("El creador no tiene cliente de Stripe");
  const session = await stripe().billingPortal.sessions.create({
    customer: creator.stripe_customer_id,
    return_url: appUrl("/dashboard/billing"),
    ...(process.env.STRIPE_PORTAL_CONFIGURATION_ID
      ? { configuration: process.env.STRIPE_PORTAL_CONFIGURATION_ID }
      : {}),
  });
  return session.url;
}

// ---------------------------------------------------------------------------
// Sincronización de suscripciones (usada por el webhook)
// ---------------------------------------------------------------------------

export function mapStripeStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case "trialing":
      return "trialing";
    case "active":
      return "active";
    case "past_due":
    case "unpaid":
    case "paused":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "canceled";
    case "incomplete":
    default:
      return "incomplete";
  }
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

async function findCreatorForSubscription(
  sub: Stripe.Subscription,
  creatorIdHint?: string | null,
): Promise<CreatorRow | null> {
  const admin = createAdminClient();
  const bySub = await admin.from("creators").select("*").eq("stripe_subscription_id", sub.id).maybeSingle();
  if (bySub.data) return bySub.data;

  const creatorId = creatorIdHint || sub.metadata?.creator_id;
  if (creatorId) {
    const byId = await admin.from("creators").select("*").eq("id", creatorId).maybeSingle();
    if (byId.data) return byId.data;
  }

  const customerId = idOf(sub.customer);
  if (customerId) {
    const byCustomer = await admin.from("creators").select("*").eq("stripe_customer_id", customerId).maybeSingle();
    if (byCustomer.data) return byCustomer.data;
  }
  return null;
}

/**
 * Lee la suscripción ACTUAL desde Stripe (no confía en el payload del evento,
 * que puede llegar desordenado) y la refleja en `creators`.
 *
 * En prueba, activa o con pago pendiente queda el plan de pago. Si se cancela
 * (o nunca se completó), la cuenta pasa al plan Gratis: sigue activa con sus
 * límites, y si venía de un plan de pago empieza el plazo de 30 días para
 * quedar dentro de 5 GB (`downgraded_at`). `downgraded` avisa al webhook para
 * enviar el correo.
 */
export async function syncSubscription(
  subscriptionId: string,
  creatorIdHint?: string | null,
): Promise<{ creator: CreatorRow; subscription: Stripe.Subscription; downgraded: boolean } | null> {
  const sub = await stripe().subscriptions.retrieve(subscriptionId, { expand: ["items.data.price"] });
  const creator = await findCreatorForSubscription(sub, creatorIdHint);
  if (!creator) {
    console.warn(`[stripe] Sin creador para la suscripción ${sub.id}`);
    return null;
  }

  // La cuenta de administrador de la plataforma no depende de Stripe: no se
  // le cambian plan, estado ni límites, y no recibe correos de cobro.
  if (await isPlatformAdmin(creator.user_id)) {
    console.info(`[stripe] Cuenta de administrador: se ignora la suscripción ${sub.id}`);
    return null;
  }

  const status = mapStripeStatus(sub.status);

  // Un evento tardío de una suscripción antigua no debe pisar la actual.
  if (creator.stripe_subscription_id && creator.stripe_subscription_id !== sub.id && status !== "active" && status !== "trialing") {
    console.info(`[stripe] Ignorando suscripción antigua ${sub.id} del creador ${creator.id}`);
    return { creator, subscription: sub, downgraded: false };
  }

  const price = sub.items.data[0]?.price;
  const paidPlan = (price && planFromPrice(price)) || (isPaidPlan(creator.plan) ? creator.plan : "entry");
  const paid = status === "trialing" || status === "active" || status === "past_due";

  let update: Partial<CreatorRow>;
  let downgraded = false;
  if (paid) {
    const limits = PLANS[paidPlan];
    update = {
      plan: paidPlan,
      stripe_customer_id: idOf(sub.customer),
      stripe_subscription_id: sub.id,
      subscription_status: status,
      trial_ends_at: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
      storage_limit_bytes: limits.storageBytes,
      client_limit: limits.clientLimit,
      booking_platform_fee_percent: limits.bookingFeePercent,
      portal_access_until:
        status === "past_due"
          ? (creator.portal_access_until ??
            new Date(Date.now() + portalGracePeriodDays() * 86_400_000).toISOString())
          : null,
      downgraded_at: null,
      storage_purge_warned_at: null,
    };
  } else {
    downgraded = isPaidPlan(creator.plan);
    update = {
      plan: FREE_PLAN_ID,
      stripe_customer_id: idOf(sub.customer),
      stripe_subscription_id: sub.id,
      subscription_status: "active",
      trial_ends_at: null,
      storage_limit_bytes: FREE_PLAN.storageBytes,
      client_limit: FREE_PLAN.clientLimit,
      booking_platform_fee_percent: FREE_PLAN.bookingFeePercent,
      portal_access_until: null,
      ...(downgraded ? { downgraded_at: new Date().toISOString(), storage_purge_warned_at: null } : {}),
    };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.from("creators").update(update).eq("id", creator.id).select("*").single();
  if (error) throw error;
  const landingLimit = paid ? PLANS[paidPlan].landingLimit : FREE_PLAN.landingLimit;
  if (landingLimit !== null) await keepPublishedLandings(data.id, landingLimit);
  return { creator: data, subscription: sub, downgraded };
}

/**
 * Al bajar a un plan con límite de páginas de reserva, quedan publicadas solo
 * las primeras del catálogo; las demás pasan a borrador (no se borra nada).
 */
async function keepPublishedLandings(creatorId: string, limit: number): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("landing_pages")
    .select("id")
    .eq("creator_id", creatorId)
    .eq("status", "published")
    .order("catalog_position", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  const extra = (data ?? []).slice(limit).map((row) => row.id);
  if (extra.length) await admin.from("landing_pages").update({ status: "draft" }).in("id", extra);
}

/**
 * Aplica el cupón de promoción guardado al suscribirse con prueba. Se llama
 * cuando faltan 3 días para que termine la prueba; es idempotente.
 */
export async function applyPromoCoupon(sub: Stripe.Subscription): Promise<void> {
  const coupon = sub.metadata?.promo_coupon;
  if (!coupon || sub.metadata?.promo_applied === "1") return;
  if ((sub.discounts ?? []).length > 0) return; // ya tiene otro descuento (p. ej. un código)
  if (sub.status !== "trialing") return;
  await stripe().subscriptions.update(
    sub.id,
    { discounts: [{ coupon }], metadata: { promo_applied: "1" } },
    { idempotencyKey: `promo-${sub.id}` },
  );
}

/** Email del usuario dueño de la cuenta de creador. */
export async function creatorEmail(creator: CreatorRow): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(creator.user_id);
  if (error) return null;
  return data.user?.email ?? null;
}
