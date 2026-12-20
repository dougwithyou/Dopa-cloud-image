// Definición de planes. Este archivo no importa nada para que también lo pueda
// usar scripts/stripe-setup.ts (Node con --experimental-strip-types).
// Starter (entry) · Pro (medium) · Agency (high). Precio normal $7.99 · $24.99 · $59.99
// (USD/mes); los primeros PROMO_MONTHS cobros van a $4.99 · $17.99 · $49.99.

export const PLAN_IDS = ["entry", "medium", "high"] as const;
/** Planes pagos (con producto en Stripe). */
export type PlanId = (typeof PLAN_IDS)[number];
/** Plan de un fotógrafo: el gratis (sin tarjeta) o uno pago. */
export type PlanTier = "free" | PlanId;
export const FREE_PLAN_ID = "free" as const;
/**
 * Días que tiene quien baja al plan gratis (canceló o terminó la prueba sin
 * pagar) para quedar dentro de los 5 GB. Después se borra lo que sobra,
 * empezando por lo más antiguo, con un correo de aviso antes.
 */
export const FREE_GRACE_DAYS = 30;
/** Días antes del borrado en que se manda el aviso final. */
export const FREE_PURGE_WARNING_DAYS = 7;

export const TRIAL_DAYS = 30;
/** El plan anual cuesta 10 meses del precio mensual: 2 meses gratis. */
export const ANNUAL_MONTHS_CHARGED = 10;

export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export function isBillingInterval(value: unknown): value is BillingInterval {
  return typeof value === "string" && (BILLING_INTERVALS as readonly string[]).includes(value);
}
/** Cobros con precio de promoción después de la prueba gratis. */
export const PROMO_MONTHS = 3;

const GB = 1024 ** 3;
const TB = 1024 ** 4;

/** Lo que incluye un plan (gratis o pago). */
export interface PlanLimits {
  storageBytes: number;
  /** null = clientes ilimitados */
  clientLimit: number | null;
  /** Páginas de reserva (landings) permitidas; null = ilimitadas. */
  landingLimit: number | null;
  /** Reservas manuales y cobros en efectivo u otro medio. */
  manualPayments: boolean;
  /** Dominio propio para galerías, portal y reservas (p. ej. galeria.estudio.com). */
  customDomain: boolean;
  /** Comisión de Hi Dopa Cloud sobre cada pago que el cliente le hace al fotógrafo. */
  bookingFeePercent: number;
  /** Comisión de la plataforma sobre el margen de cada venta de la tienda de impresiones. */
  storeFeePercent: number;
  /** Usos de la IA al mes ("Rellenar con IA" y "Escribir con IA"). */
  aiCreditsMonthly: number;
  /** Recordatorios por SMS a los clientes (sesión y pago), pagados por Hi Dopa Cloud. */
  smsReminders: boolean;
  /** Muestra "Hecho con Hi Dopa Cloud" en lo que ve el cliente. */
  poweredBy: boolean;
}

export interface Plan extends PlanLimits {
  id: PlanId;
  /** Nombre comercial (en Stripe); en la app se muestra el de los textos (labels.planName). */
  name: string;
  /** Precio mensual normal en centavos de USD (el de Stripe). */
  priceCents: number;
  /** Precio de promoción de los primeros PROMO_MONTHS cobros. */
  promoPriceCents: number;
  currency: "usd";
  /** lookup_key del precio normal (mensual) en Stripe. */
  lookupKey: string;
  /** lookup_key del precio anual (ANNUAL_MONTHS_CHARGED meses) en Stripe. */
  annualLookupKey: string;
  /** lookup_keys de precios anteriores (suscripciones viejas). */
  legacyLookupKeys: string[];
  /** Id fijo del cupón de promoción en Stripe. */
  promoCouponId: string;
  /** Id fijo del producto en Stripe. */
  stripeProductId: string;
}

export const PLANS: Record<PlanId, Plan> = {
  entry: {
    id: "entry",
    name: "Starter",
    priceCents: 799,
    promoPriceCents: 499,
    currency: "usd",
    storageBytes: 25 * GB,
    clientLimit: null,
    landingLimit: 1,
    manualPayments: false,
    customDomain: false,
    bookingFeePercent: 2.1,
    lookupKey: "hidopa_entry_monthly_v2",
    annualLookupKey: "hidopa_entry_yearly_v1",
    legacyLookupKeys: ["hidopa_entry_monthly_v1"],
    promoCouponId: "hidopa_promo_entry_v1",
    stripeProductId: "hidopa_cloud_entry",
    storeFeePercent: 5,
    aiCreditsMonthly: 10,
    smsReminders: true,
    poweredBy: false,
  },
  medium: {
    id: "medium",
    name: "Pro",
    priceCents: 2499,
    promoPriceCents: 1799,
    currency: "usd",
    storageBytes: 250 * GB,
    clientLimit: null,
    landingLimit: null,
    manualPayments: true,
    customDomain: true,
    bookingFeePercent: 0,
    lookupKey: "hidopa_medium_monthly_v2",
    annualLookupKey: "hidopa_medium_yearly_v1",
    legacyLookupKeys: ["hidopa_medium_monthly_v1"],
    promoCouponId: "hidopa_promo_medium_v1",
    stripeProductId: "hidopa_cloud_medium",
    storeFeePercent: 0,
    aiCreditsMonthly: 50,
    smsReminders: true,
    poweredBy: false,
  },
  high: {
    id: "high",
    name: "Agency",
    priceCents: 5999,
    promoPriceCents: 4999,
    currency: "usd",
    storageBytes: 2 * TB,
    clientLimit: null,
    landingLimit: null,
    manualPayments: true,
    customDomain: true,
    bookingFeePercent: 0,
    lookupKey: "hidopa_high_monthly_v2",
    annualLookupKey: "hidopa_high_yearly_v1",
    legacyLookupKeys: ["hidopa_high_monthly_v1"],
    promoCouponId: "hidopa_promo_high_v1",
    stripeProductId: "hidopa_cloud_high",
    storeFeePercent: 0,
    aiCreditsMonthly: 200,
    smsReminders: true,
    poweredBy: false,
  },
};

/**
 * Plan gratis: sin tarjeta, 5 GB, 1 página de reserva, 5 % por cobro (más lo
 * de Stripe), 15 % en la tienda, sin SMS ni dominio propio y con la marca de
 * Hi Dopa Cloud visible.
 */
export const FREE_PLAN: PlanLimits = {
  storageBytes: 5 * GB,
  clientLimit: null,
  landingLimit: 1,
  manualPayments: false,
  customDomain: false,
  bookingFeePercent: 5,
  storeFeePercent: 15,
  aiCreditsMonthly: 3,
  smsReminders: false,
  poweredBy: true,
};

/** Lo que incluye el plan de un fotógrafo. */
export function limitsFor(tier: PlanTier | string | null | undefined): PlanLimits {
  return isPlanId(tier) ? PLANS[tier] : FREE_PLAN;
}

export function isPaidPlan(tier: PlanTier | string | null | undefined): tier is PlanId {
  return isPlanId(tier);
}

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && (PLAN_IDS as readonly string[]).includes(value);
}

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** Precio normal, p. ej. "$7.99". */
export function formatPrice(plan: Plan): string {
  return usd(plan.priceCents);
}

/** Precio del plan anual en centavos: 10 meses del precio normal. */
export function annualPriceCents(plan: Plan): number {
  return plan.priceCents * ANNUAL_MONTHS_CHARGED;
}

/** Precio anual, p. ej. "$79.90". */
export function formatAnnualPrice(plan: Plan): string {
  return usd(annualPriceCents(plan));
}

/** Lo que sale al mes pagando el año, p. ej. "$6.66" (redondeado hacia abajo). */
export function formatAnnualMonthly(plan: Plan): string {
  return usd(Math.floor(annualPriceCents(plan) / 12));
}

/** Precio de promoción, p. ej. "$4.99". */
export function formatPromoPrice(plan: Plan): string {
  return usd(plan.promoPriceCents);
}

/** Plan al que corresponde un lookup_key de Stripe (actual o anterior). */
export function planFromLookupKey(key: string | null | undefined): PlanId | null {
  if (!key) return null;
  for (const plan of Object.values(PLANS)) {
    if (plan.lookupKey === key || plan.annualLookupKey === key || plan.legacyLookupKeys.includes(key)) return plan.id;
  }
  return null;
}

/**
 * Cupón de la promoción: descuenta la diferencia con el precio normal durante
 * PROMO_MONTHS meses, solo en el producto de ese plan. Se aplica 3 días antes
 * de que termine la prueba (o al suscribirse si no hay prueba), así cubre
 * exactamente los primeros PROMO_MONTHS cobros.
 */
export function promoCouponParams(plan: Plan) {
  return {
    id: plan.promoCouponId,
    name: `Promo ${plan.name} · ${PROMO_MONTHS} meses`,
    amount_off: plan.priceCents - plan.promoPriceCents,
    currency: plan.currency,
    duration: "repeating" as const,
    duration_in_months: PROMO_MONTHS,
    applies_to: { products: [plan.stripeProductId] },
    metadata: { plan_id: plan.id },
  };
}

/** Puede crear otra página de reserva con `current` páginas. */
export function canAddLanding(plan: PlanLimits, current: number): boolean {
  return plan.landingLimit === null || current < plan.landingLimit;
}

/** Créditos de IA de toda la prueba gratis. */
export const TRIAL_AI_CREDITS = 5;

export interface AiCreditWindow {
  /** Créditos del periodo. */
  limit: number;
  /** Desde cuándo se cuentan los usos (ISO). */
  since: string;
  /** Cuándo vuelven a estar completos (ISO), o null si no aplica. */
  resetsAt: string | null;
}

/**
 * Créditos de IA de un fotógrafo. En la prueba gratis: TRIAL_AI_CREDITS para
 * toda la prueba (al terminar empiezan los del plan). Con la suscripción al día (o en el periodo de gracia de un
 * pago fallido): los del plan, por mes calendario (UTC). Sin suscripción: 0.
 */
export function aiCreditWindow(
  creator: { plan: PlanTier; subscription_status: string; created_at: string; trial_ends_at: string | null },
  now = new Date(),
): AiCreditWindow {
  const plan = limitsFor(creator.plan);
  if (creator.subscription_status === "trialing") {
    return { limit: Math.min(TRIAL_AI_CREDITS, plan.aiCreditsMonthly), since: creator.created_at, resetsAt: creator.trial_ends_at };
  }
  const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const resetsAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
  const paying = creator.subscription_status === "active" || creator.subscription_status === "past_due";
  return { limit: paying ? plan.aiCreditsMonthly : 0, since, resetsAt: paying ? resetsAt : null };
}
