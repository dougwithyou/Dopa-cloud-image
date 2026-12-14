import "server-only";
import type Stripe from "stripe";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { stripe } from "@/lib/stripe";
import { isPlatformAdmin } from "@/lib/admin/data";
import { PLANS, isPaidPlan } from "@/lib/plans";
import { sendReferralReward } from "@/lib/email";
import { ensureCustomer } from "@/lib/billing";
import {
  TIER_COMMISSION,
  commissionFor,
  formatCents,
  normalizeCode,
  randomCode,
  referralPaymentCounts,
  suggestReferralCode,
  waitlistPositions,
  type RegistrationMode,
} from "@/lib/growth/program";
import type { CreatorRow, ReferralCodeRow, WaitlistEntryRow } from "@/types/database";

/** Cookie con el código de quien invitó (60 días). */
export const REF_COOKIE = "hd_ref";
export const REF_COOKIE_MAX_AGE = 60 * 24 * 60 * 60;

// ---------------------------------------------------------------------------
// Modo de registro
// ---------------------------------------------------------------------------

export async function getRegistrationMode(): Promise<RegistrationMode> {
  const { data, error } = await createAdminClient()
    .from("platform_settings")
    .select("value")
    .eq("key", "registration_mode")
    .maybeSingle();
  if (error) {
    console.error("[growth] modo de registro", error);
    return "waitlist";
  }
  return data?.value === "open" ? "open" : "waitlist";
}

export async function setRegistrationMode(mode: RegistrationMode): Promise<void> {
  const { error } = await createAdminClient()
    .from("platform_settings")
    .upsert({ key: "registration_mode", value: mode, updated_at: new Date().toISOString() });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// Invitaciones y códigos
// ---------------------------------------------------------------------------

/** Invitación aprobada y sin usar. */
export async function findInvite(token: string | null | undefined): Promise<WaitlistEntryRow | null> {
  if (!token || !/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const { data } = await createAdminClient()
    .from("waitlist_entries")
    .select("*")
    .eq("invite_token", token)
    .eq("status", "approved")
    .maybeSingle();
  return data;
}

export async function findReferralCode(raw: string | null | undefined): Promise<ReferralCodeRow | null> {
  const code = normalizeCode(raw);
  if (!code) return null;
  const { data } = await createAdminClient().from("referral_codes").select("*").eq("code", code).maybeSingle();
  return data;
}

/** El código abre el registro aunque haya lista de espera (embajadores y educadores). */
export function codeOpensSignup(code: ReferralCodeRow | null): boolean {
  return Boolean(code && code.kind !== "member");
}

export async function refCookie(): Promise<string | null> {
  return normalizeCode((await cookies()).get(REF_COOKIE)?.value);
}

export interface SignupEligibility {
  allowed: boolean;
  mode: RegistrationMode;
  invite: WaitlistEntryRow | null;
  referral: ReferralCodeRow | null;
}

/**
 * ¿Puede este usuario crear su cuenta de fotógrafo? Con lista de espera:
 * solo con invitación aprobada (para su mismo correo), con el código de un
 * embajador o si es administrador.
 */
export async function onboardingEligibility(user: User): Promise<SignupEligibility> {
  const meta = (user.user_metadata ?? {}) as { invite_token?: string; ref_code?: string };
  const email = (user.email ?? "").trim().toLowerCase();
  const admin = createAdminClient();

  let invite = await findInvite(meta.invite_token);
  if (invite && invite.email.toLowerCase() !== email) invite = null;
  if (!invite && email) {
    const { data } = await admin.from("waitlist_entries").select("*").eq("email", email).eq("status", "approved").maybeSingle();
    invite = data;
  }

  let referral = await findReferralCode(meta.ref_code ?? (await refCookie()));
  if (!referral && invite?.referred_by) referral = await findReferralCode(invite.referred_by);

  const mode = await getRegistrationMode();
  const allowed = mode === "open" || Boolean(invite) || codeOpensSignup(referral) || (await isPlatformAdmin(user.id));
  return { allowed, mode, invite, referral };
}

/**
 * Al crear la cuenta de fotógrafo: usa la invitación (lo marca fundador y,
 * si viene del programa, lo activa como embajador con su código) y registra
 * quién lo invitó.
 */
export async function applyGrowthOnCreate(creator: CreatorRow, elig: SignupEligibility): Promise<CreatorRow> {
  const admin = createAdminClient();
  const updates: Partial<CreatorRow> = {};

  if (elig.invite) {
    const { data: used } = await admin
      .from("waitlist_entries")
      .update({ status: "joined", joined_at: new Date().toISOString(), joined_creator_id: creator.id })
      .eq("id", elig.invite.id)
      .eq("status", "approved")
      .select("*")
      .maybeSingle();
    if (used) {
      updates.founder = true;
      if (used.source === "ambassador") {
        const { data: app } = await admin
          .from("ambassador_applications")
          .select("*")
          .eq("email", used.email.toLowerCase())
          .eq("status", "approved")
          .maybeSingle();
        if (app?.tier) {
          updates.ambassador_tier = app.tier;
          updates.ambassador_active = app.active;
          await admin.from("ambassador_applications").update({ creator_id: creator.id }).eq("id", app.id);
          await createReferralCode(creator, { kind: app.tier, percent: TIER_COMMISSION[app.tier], preferred: app.code });
        }
      }
    }
  }

  const ref = elig.referral;
  if (ref && ref.creator_id !== creator.id) {
    updates.referred_by_code = ref.code;
    const { error } = await admin
      .from("referrals")
      .insert({ code: ref.code, referrer_creator_id: ref.creator_id, referred_creator_id: creator.id });
    if (error && error.code !== "23505") console.error("[growth] referido", error);
  }

  if (!Object.keys(updates).length) return creator;
  const { data, error } = await admin.from("creators").update(updates).eq("id", creator.id).select("*").single();
  if (error) {
    console.error("[growth] crear cuenta", error);
    return creator;
  }
  return data;
}

/** Crea el código del fotógrafo (o devuelve el que ya tiene). */
export async function createReferralCode(
  creator: Pick<CreatorRow, "id" | "business_name">,
  opts: { kind?: ReferralCodeRow["kind"]; percent?: number; preferred?: string | null } = {},
): Promise<ReferralCodeRow> {
  const admin = createAdminClient();
  const { data: existing } = await admin.from("referral_codes").select("*").eq("creator_id", creator.id).maybeSingle();
  if (existing) {
    if (opts.kind && (existing.kind !== opts.kind || existing.commission_percent !== (opts.percent ?? 0))) {
      const { data } = await admin
        .from("referral_codes")
        .update({ kind: opts.kind, commission_percent: opts.percent ?? 0 })
        .eq("code", existing.code)
        .select("*")
        .single();
      if (data) return data;
    }
    return existing;
  }
  const candidates = [
    normalizeCode(opts.preferred),
    ...Array.from({ length: 4 }, () => suggestReferralCode(creator.business_name)),
    randomCode(8),
  ].filter((c): c is string => Boolean(c));
  for (const code of candidates) {
    const { data, error } = await admin
      .from("referral_codes")
      .insert({ code, creator_id: creator.id, kind: opts.kind ?? "member", commission_percent: opts.percent ?? 0 })
      .select("*")
      .single();
    if (data) return data;
    if (error?.code !== "23505") throw error;
    // Si el choque fue por creator_id (otra petición lo creó a la vez), se devuelve ese.
    const { data: raced } = await admin.from("referral_codes").select("*").eq("creator_id", creator.id).maybeSingle();
    if (raced) return raced;
  }
  throw new Error("No se pudo crear el código de referido");
}

// ---------------------------------------------------------------------------
// Lista de espera
// ---------------------------------------------------------------------------

/** Lugar de cada persona pendiente y cuántos sumó cada una. */
export async function waitlistStandings(): Promise<{
  positions: Map<string, number>;
  referrals: Map<string, number>;
  total: number;
}> {
  const admin = createAdminClient();
  const [{ data: pending }, { data: refs }] = await Promise.all([
    admin.from("waitlist_entries").select("id, created_at, share_code").eq("status", "pending").limit(10000),
    admin.from("waitlist_entries").select("referred_by").not("referred_by", "is", null).limit(20000),
  ]);
  const counts = new Map<string, number>();
  for (const r of refs ?? []) if (r.referred_by) counts.set(r.referred_by, (counts.get(r.referred_by) ?? 0) + 1);
  const referrals = new Map<string, number>();
  const rows = (pending ?? []).map((e) => {
    const n = counts.get(e.share_code) ?? 0;
    referrals.set(e.id, n);
    return { id: e.id, created_at: e.created_at, referrals: n };
  });
  return { positions: waitlistPositions(rows), referrals, total: rows.length };
}

// ---------------------------------------------------------------------------
// Recompensas (webhook invoice.paid)
// ---------------------------------------------------------------------------

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/**
 * Un referido pagó una factura. Las facturas de la prueba gratis son de $0 y
 * no cuentan: la recompensa llega con su primer pago real (terminó la prueba
 * y pagó su primer mes). Quien lo invitó con su código de fotógrafo recibe un
 * mes gratis como saldo en Stripe, tenga el plan que tenga (en Gratis, sin
 * tarjeta, se le crea el cliente para guardar el saldo); si el código es de
 * embajador, cada factura de los primeros 12 meses suma su comisión.
 */
export async function handleReferralInvoicePaid(invoice: Stripe.Invoice): Promise<void> {
  if (!invoice.id) return;
  if (!referralPaymentCounts({ amountPaidCents: invoice.amount_paid, subscription: Boolean(invoice.parent?.subscription_details?.subscription) })) return;
  const customerId = idOf(invoice.customer);
  if (!customerId) return;

  const admin = createAdminClient();
  const { data: referred } = await admin.from("creators").select("id").eq("stripe_customer_id", customerId).maybeSingle();
  if (!referred) return;
  const { data: referral } = await admin.from("referrals").select("*").eq("referred_creator_id", referred.id).maybeSingle();
  if (!referral) return;

  const paidAt = invoice.status_transitions?.paid_at ? new Date(invoice.status_transitions.paid_at * 1000) : new Date();
  let firstPaidAt = referral.first_paid_at ? new Date(referral.first_paid_at) : null;
  if (!firstPaidAt) {
    firstPaidAt = paidAt;
    await admin
      .from("referrals")
      .update({ status: "paying", first_paid_at: paidAt.toISOString() })
      .eq("id", referral.id)
      .is("first_paid_at", null);
  }

  const [{ data: code }, { data: referrer }] = await Promise.all([
    admin.from("referral_codes").select("*").eq("code", referral.code).maybeSingle(),
    admin.from("creators").select("*").eq("id", referral.referrer_creator_id).maybeSingle(),
  ]);
  if (!code || !referrer) return;

  if (code.kind === "member") {
    if (referral.reward_granted_at) return;
    const { data: referrerUser } = await admin.auth.admin.getUserById(referrer.user_id);
    const customerId = referrer.stripe_customer_id ?? (await ensureCustomer(referrer, referrerUser?.user?.email ?? undefined));
    // En Gratis, el saldo equivale a un mes de Starter (se usa si se suscribe).
    const amount = (isPaidPlan(referrer.plan) ? PLANS[referrer.plan] : PLANS.entry).priceCents;
    await stripe().customers.createBalanceTransaction(
      customerId,
      { amount: -amount, currency: "usd", description: "Mes gratis por referido", metadata: { referral_id: referral.id } },
      { idempotencyKey: `referral-reward-${referral.id}` },
    );
    const { data: marked } = await admin
      .from("referrals")
      .update({ reward_granted_at: new Date().toISOString() })
      .eq("id", referral.id)
      .is("reward_granted_at", null)
      .select("id")
      .maybeSingle();
    if (marked) {
      const to = referrerUser?.user?.email;
      if (to) {
        await sendReferralReward({ to, name: referrer.business_name, amount: formatCents(amount), locale: referrer.locale }).catch(
          (err) => console.error("[growth] correo de recompensa", err),
        );
      }
    }
    return;
  }

  const cents = commissionFor({
    amountPaidCents: invoice.amount_paid,
    percent: Number(code.commission_percent),
    firstPaidAt,
    paidAt,
  });
  if (cents <= 0) return;
  const { error } = await admin.from("referral_commissions").upsert(
    {
      referral_id: referral.id,
      referrer_creator_id: referral.referrer_creator_id,
      stripe_invoice_id: invoice.id,
      amount_paid_cents: invoice.amount_paid,
      percent: Number(code.commission_percent),
      commission_cents: cents,
      currency: invoice.currency ?? "usd",
    },
    { onConflict: "stripe_invoice_id", ignoreDuplicates: true },
  );
  if (error) throw error;
}
