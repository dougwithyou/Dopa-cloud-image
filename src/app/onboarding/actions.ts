"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser, getCreator } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutSession } from "@/lib/billing";
import { FREE_PLAN, FREE_PLAN_ID, PLAN_IDS, isBillingInterval } from "@/lib/plans";
import { hasSubscription } from "@/lib/subscription";
import { getI18n } from "@/i18n/server";
import { applyGrowthOnCreate, onboardingEligibility } from "@/lib/growth/server";

export type OnboardingState = { error?: string } | null;


/**
 * Guarda el nombre del negocio y crea la cuenta en el plan Gratis (sin
 * tarjeta). Si eligió un plan de pago, lo envía a Stripe Checkout para la
 * prueba; si no la completa, sigue en Gratis.
 */
export async function startTrial(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const { supabase, user } = await requireUser("/onboarding");
  const { t, locale } = await getI18n();
  const o = t.auth.onboarding;
  const Schema = z.object({
    businessName: z.string().trim().min(1, o.errBusiness).max(120),
    plan: z.enum([FREE_PLAN_ID, ...PLAN_IDS], { error: o.errPlan }),
  });
  const parsed = Schema.safeParse({ businessName: formData.get("businessName"), plan: formData.get("plan") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let creator = await getCreator(supabase, user.id);
  if (creator && hasSubscription(creator)) redirect("/dashboard");

  // Los campos de plan/límites/estado no son escribibles por el usuario (ver
  // privilegios por columna en el esquema), así que se usa la service role.
  // Toda cuenta nueva nace en Gratis; el plan de pago lo pone el webhook.
  const admin = createAdminClient();
  const free = {
    plan: FREE_PLAN_ID,
    subscription_status: "active" as const,
    storage_limit_bytes: FREE_PLAN.storageBytes,
    client_limit: FREE_PLAN.clientLimit,
    booking_platform_fee_percent: FREE_PLAN.bookingFeePercent,
  };
  if (!creator) {
    // Lista de espera: solo con invitación, código de embajador o registro abierto.
    const elig = await onboardingEligibility(user);
    if (!elig.allowed) redirect("/onboarding");
    const { data, error } = await admin
      .from("creators")
      .insert({ user_id: user.id, business_name: parsed.data.businessName, locale, ...free })
      .select("*")
      .single();
    if (error) return { error: o.errCreate };
    creator = await applyGrowthOnCreate(data, elig);
  } else {
    const { data, error } = await admin
      .from("creators")
      .update({ business_name: parsed.data.businessName, locale, ...free })
      .eq("id", creator.id)
      .select("*")
      .single();
    if (error) return { error: o.errUpdate };
    creator = data;
  }

  const plan = parsed.data.plan;
  if (plan === FREE_PLAN_ID) redirect("/dashboard?welcome=free");

  let url: string;
  try {
    const interval = formData.get("interval");
    url = await createCheckoutSession(creator, plan, user.email, isBillingInterval(interval) ? interval : "month");
  } catch (err) {
    console.error("[onboarding] checkout", err);
    return { error: o.errCheckout };
  }
  redirect(url);
}
