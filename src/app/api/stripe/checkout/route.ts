import { NextResponse, type NextRequest } from "next/server";
import { getCreatorContext } from "@/lib/auth";
import { createCheckoutSession } from "@/lib/billing";
import { isBillingInterval, isPaidPlan, isPlanId } from "@/lib/plans";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * POST (formulario) con `plan` e `interval` (month | year). Crea una sesión de Stripe Checkout y redirige.
 * Usado desde /dashboard/billing para pasar de Gratis a un plan de pago.
 * El alta inicial pasa por la Server Action de /onboarding.
 */
export async function POST(req: NextRequest) {
  const ctx = await getCreatorContext();
  if (!ctx) return NextResponse.redirect(appUrl("/login"), 303);

  const form = await req.formData();
  const plan = form.get("plan");
  if (!isPlanId(plan)) return NextResponse.json({ error: "Plan inválido" }, { status: 400 });

  const { creator } = ctx;
  if (isPaidPlan(creator.plan) && creator.stripe_subscription_id && creator.subscription_status !== "canceled") {
    // Ya tiene suscripción viva: los cambios de plan se hacen en el Customer Portal.
    return NextResponse.redirect(appUrl("/dashboard/billing?notice=use-portal"), 303);
  }

  const interval = form.get("interval");
  const url = await createCheckoutSession(creator, plan, ctx.user.email, isBillingInterval(interval) ? interval : "month");
  return NextResponse.redirect(url, 303);
}
