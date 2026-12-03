import "server-only";
import Stripe from "stripe";
import { requireEnv } from "@/lib/env";
import { PLANS, planFromLookupKey, type PlanId } from "@/lib/plans";

let stripeClient: Stripe | null = null;

export function stripe(): Stripe {
  if (!stripeClient) {
    const key = requireEnv("STRIPE_SECRET_KEY");
    if (key.startsWith("sk_live_") && process.env.STRIPE_ALLOW_LIVE !== "true") {
      // Protección: no operar en modo live sin confirmación explícita.
      throw new Error("Clave live de Stripe detectada sin STRIPE_ALLOW_LIVE=true. Abortando.");
    }
    stripeClient = new Stripe(key, { appInfo: { name: "Hi Dopa Cloud" } });
  }
  return stripeClient;
}

/**
 * Plan correspondiente a un precio de Stripe: por lookup_key (actual o
 * anterior), por los ids viejos de STRIPE_PRICE_<PLAN> o por metadata.
 */
export function planFromPrice(price: Stripe.Price): PlanId | null {
  const byKey = planFromLookupKey(price.lookup_key);
  if (byKey) return byKey;
  for (const plan of Object.values(PLANS)) {
    if (process.env[`STRIPE_PRICE_${plan.id.toUpperCase()}`] === price.id) return plan.id;
  }
  const meta = price.metadata?.plan_id;
  if (meta && meta in PLANS) return meta as PlanId;
  return null;
}
