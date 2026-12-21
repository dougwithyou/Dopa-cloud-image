import "server-only";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { aiCreditWindow } from "@/lib/plans";
import { buildAdminStats, type AdminStats, type RevenueInput, type SaleInput } from "@/lib/admin/stats";
import type { CreatorRow, PrintOrderStatus } from "@/types/database";

/** ¿Es administrador de la plataforma? (tabla platform_admins, solo servidor). */
export async function isPlatformAdmin(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("platform_admins").select("user_id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

export interface AdminCreatorRow {
  id: string;
  businessName: string;
  email: string | null;
  plan: CreatorRow["plan"];
  status: CreatorRow["subscription_status"];
  createdAt: string;
  trialEndsAt: string | null;
  stripeReady: boolean;
  aiUsed: number;
  /** null = sin límite (administrador). */
  aiLimit: number | null;
  isAdmin: boolean;
}

export interface AdminDashboard {
  stats: AdminStats;
  creators: AdminCreatorRow[];
  /** null si Stripe respondió bien; si no, el motivo (los ingresos quedan incompletos). */
  stripeError: string | null;
  stripeTestMode: boolean;
}

// Estados de la tienda en los que el pedido quedó cobrado.
const PRINT_PAID: PrintOrderStatus[] = ["paid", "review", "submitting", "in_production", "shipped", "failed"];
const MAX_STRIPE_ITEMS = 3000;

async function collect<T>(list: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of list) {
    out.push(item);
    if (out.length >= MAX_STRIPE_ITEMS) break;
  }
  return out;
}

export async function loadAdminDashboard(now = new Date()): Promise<AdminDashboard> {
  const db = createAdminClient();
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const sinceIso = since.toISOString();

  const [creatorsRes, bookingsRes, invoicesRes, upsellsRes, printRes, aiRes, usersRes] = await Promise.all([
    db
      .from("creators")
      .select("id, user_id, business_name, plan, subscription_status, created_at, trial_ends_at, stripe_customer_id, stripe_connect_account_id, connect_payouts_enabled, booking_direct_charges"),
    db
      .from("bookings")
      .select("creator_id, amount_cents, refund_amount_cents, paid_at")
      .not("paid_at", "is", null)
      .is("invoice_id", null)
      .gte("paid_at", sinceIso),
    db.from("invoices").select("creator_id, total_cents, paid_at").eq("status", "paid").gte("paid_at", sinceIso),
    db.from("upsell_orders").select("creator_id, amount_cents, created_at, refunded_at").eq("status", "paid").gte("created_at", sinceIso),
    db
      .from("print_orders")
      .select("creator_id, total_cents, platform_fee_cents, paid_at")
      .in("status", PRINT_PAID)
      .gte("paid_at", sinceIso),
    db.from("ai_usage").select("creator_id, created_at").gte("created_at", sinceIso),
    db.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const { data: adminRows } = await db.from("platform_admins").select("user_id");
  const admins = new Set((adminRows ?? []).map((a) => a.user_id));
  for (const r of [creatorsRes, bookingsRes, invoicesRes, upsellsRes, printRes, aiRes]) if (r.error) throw r.error;
  const creators = creatorsRes.data ?? [];
  const emails = new Map((usersRes.data?.users ?? []).map((u) => [u.id, u.email ?? null]));

  // Ventas de los fotógrafos (lo que cobraron a sus clientes, sin reembolsos).
  const sales: SaleInput[] = [
    ...(bookingsRes.data ?? []).map((b) => ({ creatorId: b.creator_id, cents: b.amount_cents - (b.refund_amount_cents ?? 0), at: b.paid_at! })),
    ...(invoicesRes.data ?? []).map((i) => ({ creatorId: i.creator_id, cents: i.total_cents, at: i.paid_at! })),
    ...(upsellsRes.data ?? []).filter((u) => !u.refunded_at).map((u) => ({ creatorId: u.creator_id, cents: u.amount_cents, at: u.created_at })),
    ...(printRes.data ?? []).map((p) => ({ creatorId: p.creator_id, cents: p.total_cents, at: p.paid_at! })),
  ];

  // Ingresos de Hi Dopa Cloud: comisión de la tienda (base de datos) +
  // suscripciones y comisiones de reservas/facturas/extras (Stripe).
  const revenue: RevenueInput[] = (printRes.data ?? []).map((p) => ({
    creatorId: p.creator_id,
    cents: p.platform_fee_cents,
    at: p.paid_at!,
    source: "store" as const,
  }));
  const byCustomer = new Map(creators.filter((c) => c.stripe_customer_id).map((c) => [c.stripe_customer_id!, c.id]));
  const byAccount = new Map(creators.filter((c) => c.stripe_connect_account_id).map((c) => [c.stripe_connect_account_id!, c.id]));
  const gte = Math.floor(since.getTime() / 1000);
  let stripeError: string | null = null;
  try {
    const [invoices, fees] = await Promise.all([
      collect(stripe().invoices.list({ status: "paid", created: { gte }, limit: 100 })),
      collect(stripe().applicationFees.list({ created: { gte }, limit: 100 })),
    ]);
    for (const inv of invoices as Stripe.Invoice[]) {
      if (!inv.billing_reason?.startsWith("subscription") || inv.amount_paid <= 0) continue;
      const customer = typeof inv.customer === "string" ? inv.customer : inv.customer?.id;
      const paidAt = inv.status_transitions?.paid_at ?? inv.created;
      revenue.push({
        creatorId: (customer && byCustomer.get(customer)) || null,
        cents: inv.amount_paid,
        at: new Date(paidAt * 1000).toISOString(),
        source: "subscriptions",
      });
    }
    for (const fee of fees as Stripe.ApplicationFee[]) {
      const account = typeof fee.account === "string" ? fee.account : fee.account.id;
      revenue.push({
        creatorId: byAccount.get(account) ?? null,
        cents: fee.amount - fee.amount_refunded,
        at: new Date(fee.created * 1000).toISOString(),
        source: "booking_fees",
      });
    }
  } catch (err) {
    stripeError = err instanceof Error ? err.message : String(err);
    console.error("[admin] no se pudo leer Stripe", stripeError);
  }

  const stats = buildAdminStats({
    now,
    creators: creators.map((c) => ({ id: c.id, plan: c.plan, subscription_status: c.subscription_status, created_at: c.created_at })),
    sales,
    revenue,
  });

  const aiUses = new Map<string, string[]>();
  for (const u of aiRes.data ?? []) aiUses.set(u.creator_id, [...(aiUses.get(u.creator_id) ?? []), u.created_at]);

  const rows: AdminCreatorRow[] = creators
    .map((c) => {
      const window = aiCreditWindow(c, now);
      // En la prueba cuentan desde el registro; si no, desde el día 1 del mes.
      const used = (aiUses.get(c.id) ?? []).filter((at) => at >= window.since).length;
      return {
        id: c.id,
        businessName: c.business_name,
        email: emails.get(c.user_id) ?? null,
        plan: c.plan,
        status: c.subscription_status,
        createdAt: c.created_at,
        trialEndsAt: c.trial_ends_at,
        stripeReady: c.booking_direct_charges || (Boolean(c.stripe_connect_account_id) && c.connect_payouts_enabled),
        aiUsed: used,
        aiLimit: admins.has(c.user_id) ? null : window.limit,
        isAdmin: admins.has(c.user_id),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    stats,
    creators: rows,
    stripeError,
    stripeTestMode: (process.env.STRIPE_SECRET_KEY ?? "").startsWith("sk_test_"),
  };
}
