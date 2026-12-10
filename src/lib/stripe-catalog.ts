import "server-only";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { APP_NAME } from "@/lib/env";
import { PLANS, PLAN_IDS, promoCouponParams, type Plan, type PlanId } from "@/lib/plans";
import { compCouponParams, founderCouponParams, type AmbassadorTier } from "@/lib/growth/program";

/**
 * Catálogo de suscripciones en Stripe a partir de src/lib/plans.ts: producto,
 * precio normal (por lookup_key) y cupón de promoción de cada plan, y los
 * precios que ofrece el Customer Portal. Es idempotente y se resuelve una vez
 * por proceso, así no hace falta correr el script a mano al cambiar precios.
 */
export interface CatalogEntry {
  productId: string;
  priceId: string;
  couponId: string;
}

let catalog: Promise<Record<PlanId, CatalogEntry>> | null = null;

export function ensureBillingCatalog(): Promise<Record<PlanId, CatalogEntry>> {
  if (!catalog) {
    catalog = buildCatalog().catch((err) => {
      catalog = null; // el próximo intento vuelve a probar
      throw err;
    });
  }
  return catalog;
}

async function buildCatalog(): Promise<Record<PlanId, CatalogEntry>> {
  const entries = await Promise.all(
    PLAN_IDS.map(async (id) => {
      const plan = PLANS[id];
      const product = await ensureProduct(plan);
      const [price, couponId] = await Promise.all([ensurePrice(plan, product.id), ensureCoupon(plan)]);
      return [id, { productId: product.id, priceId: price.id, couponId }] as const;
    }),
  );
  const result = Object.fromEntries(entries) as Record<PlanId, CatalogEntry>;
  await syncPortalPrices(result).catch((err) => console.error("[stripe] portal", err));
  return result;
}

function missing(err: unknown): boolean {
  return (err as { code?: string }).code === "resource_missing";
}

async function ensureProduct(plan: Plan): Promise<Stripe.Product> {
  const name = `${APP_NAME} ${plan.name}`;
  try {
    const existing = await stripe().products.retrieve(plan.stripeProductId);
    if (!existing.active || existing.name !== name) {
      return stripe().products.update(plan.stripeProductId, { active: true, name });
    }
    return existing;
  } catch (err) {
    if (!missing(err)) throw err;
    return stripe().products.create({ id: plan.stripeProductId, name, metadata: { plan_id: plan.id } });
  }
}

async function ensurePrice(plan: Plan, productId: string): Promise<Stripe.Price> {
  const found = await stripe().prices.list({ lookup_keys: [plan.lookupKey], active: true, limit: 1 });
  const current = found.data[0];
  if (
    current &&
    current.unit_amount === plan.priceCents &&
    current.currency === plan.currency &&
    current.recurring?.interval === "month" &&
    current.product === productId
  ) {
    return current;
  }
  const price = await stripe().prices.create(
    {
      product: productId,
      currency: plan.currency,
      unit_amount: plan.priceCents,
      recurring: { interval: "month" },
      lookup_key: plan.lookupKey,
      transfer_lookup_key: true,
      metadata: { plan_id: plan.id },
    },
    { idempotencyKey: `price-${plan.lookupKey}-${plan.priceCents}` },
  );
  await stripe().products.update(productId, { default_price: price.id });
  return price;
}

async function ensureCoupon(plan: Plan): Promise<string> {
  const params = promoCouponParams(plan);
  try {
    const existing = await stripe().coupons.retrieve(params.id);
    if (existing.amount_off !== params.amount_off || existing.duration_in_months !== params.duration_in_months) {
      // Un cupón no se puede editar: si cambian los montos, sube la versión del id en plans.ts.
      console.warn(`[stripe] El cupón ${params.id} no coincide con plans.ts; cambia promoCouponId.`);
    }
    return existing.id;
  } catch (err) {
    if (!missing(err)) throw err;
    const coupon = await stripe().coupons.create(params);
    return coupon.id;
  }
}

/** El portal ofrece cambiar entre los precios normales actuales. */
async function syncPortalPrices(entries: Record<PlanId, CatalogEntry>): Promise<void> {
  const id = process.env.STRIPE_PORTAL_CONFIGURATION_ID;
  if (!id) return;
  const wanted = PLAN_IDS.map((plan) => ({ product: entries[plan].productId, prices: [entries[plan].priceId] }));
  const config = await stripe().billingPortal.configurations.retrieve(id);
  const current = config.features.subscription_update.products ?? [];
  const same =
    current.length === wanted.length &&
    wanted.every((w) => current.some((c) => c.product === w.product && c.prices.length === 1 && c.prices[0] === w.prices[0]));
  if (same) return;
  await stripe().billingPortal.configurations.update(id, {
    features: { subscription_update: { enabled: true, products: wanted } },
  });
}

/** Id del precio normal de un plan. */
export async function priceIdForPlan(plan: PlanId): Promise<string> {
  return (await ensureBillingCatalog())[plan].priceId;
}

/** Id del cupón de promoción de un plan. */
export async function promoCouponForPlan(plan: PlanId): Promise<string> {
  return (await ensureBillingCatalog())[plan].couponId;
}

// ---------------------------------------------------------------------------
// Cupones del programa de crecimiento (fundadores y embajadores)
// ---------------------------------------------------------------------------

const extraCoupons = new Map<string, Promise<string>>();

/** Crea el cupón con id fijo si no existe (una vez por proceso). */
function ensureFixedCoupon(params: Stripe.CouponCreateParams & { id: string }): Promise<string> {
  let pending = extraCoupons.get(params.id);
  if (!pending) {
    pending = (async () => {
      await ensureBillingCatalog(); // los productos deben existir para applies_to
      try {
        return (await stripe().coupons.retrieve(params.id)).id;
      } catch (err) {
        if (!missing(err)) throw err;
        return (await stripe().coupons.create(params)).id;
      }
    })().catch((err) => {
      extraCoupons.delete(params.id);
      throw err;
    });
    extraCoupons.set(params.id, pending);
  }
  return pending;
}

/** Cupón de fundador del plan: el precio de promoción para siempre. */
export function founderCouponForPlan(plan: PlanId): Promise<string> {
  return ensureFixedCoupon(founderCouponParams(PLANS[plan]));
}

/** Cupón de embajador o educador: 100 % mientras esté activo. */
export function compCouponForTier(tier: AmbassadorTier): Promise<string> {
  return ensureFixedCoupon(compCouponParams(tier));
}
