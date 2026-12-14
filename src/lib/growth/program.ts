// Programa de crecimiento: lista de espera, fundadores, embajadores y referidos.
// Funciones puras (solo importa plans.ts), probadas con node.
import { ANNUAL_MONTHS_CHARGED, PLANS, PLAN_IDS, type Plan, type PlanId } from "../plans.ts";

/** Fundadores (entran desde la lista de espera): prueba más larga. */
export const FOUNDER_TRIAL_DAYS = 60;
/** Quien llega con el enlace de otro fotógrafo. */
export const REFERRED_TRIAL_DAYS = 45;
/** Cada persona que alguien suma a la lista lo adelanta estos días. */
export const WAITLIST_BOOST_DAYS = 3;
/** Meses de cada referido que generan comisión al embajador. */
export const COMMISSION_MONTHS = 12;
/** Revisión del cumplimiento de los embajadores (días). */
export const AMBASSADOR_REVIEW_DAYS = 90;

export type AmbassadorTier = "ambassador" | "educator";
export const AMBASSADOR_TIERS: readonly AmbassadorTier[] = ["ambassador", "educator"];
export const TIER_COMMISSION: Record<AmbassadorTier, number> = { ambassador: 20, educator: 30 };
/** Plan que cada nivel recibe gratis. */
export const TIER_PLAN: Record<AmbassadorTier, PlanId> = { ambassador: "medium", educator: "high" };

export type RegistrationMode = "waitlist" | "open";

export function isAmbassadorTier(value: unknown): value is AmbassadorTier {
  return value === "ambassador" || value === "educator";
}

/** Días de prueba gratis según cómo llegó el fotógrafo. */
export function trialDaysFor(opts: { founder: boolean; referred: boolean }, base: number): number {
  if (opts.founder) return Math.max(base, FOUNDER_TRIAL_DAYS);
  if (opts.referred) return Math.max(base, REFERRED_TRIAL_DAYS);
  return base;
}

export function founderCouponId(plan: Plan): string {
  return `hidopa_founder_${plan.id}_v1`;
}

/** Fundadores: el precio de promoción para siempre, solo en el producto de su plan. */
export function founderCouponParams(plan: Plan) {
  return {
    id: founderCouponId(plan),
    name: `Fundador ${plan.name}`,
    amount_off: plan.priceCents - plan.promoPriceCents,
    currency: plan.currency,
    duration: "forever" as const,
    applies_to: { products: [plan.stripeProductId] },
    metadata: { plan_id: plan.id, kind: "founder" },
  };
}

/**
 * Fundadores con plan anual: el año a 10 meses del precio de fundador (el
 * descuento de un mes de fundador por cada mes que se cobra). Cupón propio
 * porque un descuento fijo se aplica una vez por factura.
 */
export function founderAnnualCouponParams(plan: Plan) {
  return {
    id: `hidopa_founder_${plan.id}_yearly_v1`,
    name: `Fundador ${plan.name} anual`,
    amount_off: (plan.priceCents - plan.promoPriceCents) * ANNUAL_MONTHS_CHARGED,
    currency: plan.currency,
    duration: "forever" as const,
    applies_to: { products: [plan.stripeProductId] },
    metadata: { plan_id: plan.id, kind: "founder", interval: "year" },
  };
}

export function compCouponId(tier: AmbassadorTier): string {
  return `hidopa_comp_${tier}_v1`;
}

/**
 * Embajadores: 100 % mientras cumplan. El embajador lo tiene en Starter y
 * Pro; el educador en todos los planes.
 */
export function compCouponParams(tier: AmbassadorTier) {
  const top = PLAN_IDS.indexOf(TIER_PLAN[tier]);
  return {
    id: compCouponId(tier),
    name: tier === "educator" ? "Educador" : "Embajador",
    percent_off: 100,
    duration: "forever" as const,
    applies_to: { products: PLAN_IDS.slice(0, top + 1).map((id) => PLANS[id].stripeProductId) },
    metadata: { kind: "comp", tier },
  };
}

// ---------------------------------------------------------------------------
// Códigos
// ---------------------------------------------------------------------------

/** Sin letras que se confunden (0/O, 1/I/L). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomCode(length: number, rand: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length];
  return out;
}

/** Código escrito por una persona → "ANAFOTO". Null si no sirve (4 a 20 letras o números). */
export function normalizeCode(input: string | null | undefined): string | null {
  const v = (input ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{4,20}$/.test(v) ? v : null;
}

/** Letras de un nombre sin tildes ni espacios: "Hi Dopa Studio" → "HIDOPASTUDIO". */
function lettersOf(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

/** Código fácil de recordar: hasta 8 letras del nombre y 2 números ("HIDOPAST27"). */
export function suggestReferralCode(name: string, rand: () => number = Math.random): string {
  const base = lettersOf(name).slice(0, 8);
  const digits = String(10 + Math.floor(rand() * 90));
  const code = (base.length >= 2 ? base : `FOTO${base}`) + digits;
  return code.slice(0, 20);
}

/** Código de embajador desde su Instagram: "ana.foto_mx" → "ANAFOTOMX". */
export function codeFromInstagram(handle: string): string | null {
  return normalizeCode(lettersOf(handle).slice(0, 16));
}

// ---------------------------------------------------------------------------
// Lista de espera
// ---------------------------------------------------------------------------

export interface WaitlistPositionInput {
  id: string;
  created_at: string;
  /** Personas que se sumaron con su enlace. */
  referrals: number;
}

/**
 * Lugar de cada persona en la lista: por fecha de inscripción, adelantando
 * WAITLIST_BOOST_DAYS por cada persona que sumó. Empieza en 1.
 */
export function waitlistPositions(entries: WaitlistPositionInput[]): Map<string, number> {
  const scored = entries.map((e) => ({
    id: e.id,
    created: new Date(e.created_at).getTime(),
    score: new Date(e.created_at).getTime() - Math.max(0, e.referrals) * WAITLIST_BOOST_DAYS * 86_400_000,
  }));
  scored.sort((a, b) => a.score - b.score || a.created - b.created || a.id.localeCompare(b.id));
  return new Map(scored.map((e, i) => [e.id, i + 1]));
}

// ---------------------------------------------------------------------------
// Comisiones
// ---------------------------------------------------------------------------

/**
 * Comisión de una factura pagada por un referido de embajador: el porcentaje
 * del monto pagado, solo durante los primeros COMMISSION_MONTHS meses desde
 * su primer pago. Devuelve centavos (0 si no corresponde).
 */
export function commissionFor(opts: {
  amountPaidCents: number;
  percent: number;
  firstPaidAt: Date;
  paidAt: Date;
}): number {
  if (opts.amountPaidCents <= 0 || opts.percent <= 0) return 0;
  const limit = new Date(opts.firstPaidAt);
  limit.setUTCMonth(limit.getUTCMonth() + COMMISSION_MONTHS);
  if (opts.paidAt.getTime() >= limit.getTime()) return 0;
  return Math.round((opts.amountPaidCents * opts.percent) / 100);
}

/** "$12.34" */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * ¿Este pago cuenta para la recompensa de referido? Solo un pago real de la
 * suscripción: las facturas de la prueba gratis son de $0 y no cuentan, así
 * que la recompensa llega cuando el invitado termina su prueba y paga su
 * primer mes (sea cual sea el plan de quien lo invitó).
 */
export function referralPaymentCounts(invoice: { amountPaidCents: number | null | undefined; subscription: boolean }): boolean {
  return invoice.subscription && (invoice.amountPaidCents ?? 0) > 0;
}
