"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { homePathFor } from "@/lib/auth";
import { mfaPath } from "@/lib/mfa";
import { appUrl, safeNextPath } from "@/lib/env";
import { getI18n, getLocale } from "@/i18n/server";
import { headers } from "next/headers";
import { getHostStudio } from "@/lib/domains/request";
import { sendStudioRecovery } from "@/lib/client-recovery";
import { LEGAL_VERSION } from "@/lib/legal";
import { normalizeCode } from "@/lib/growth/program";
import { codeOpensSignup, findInvite, findReferralCode, getRegistrationMode, refCookie } from "@/lib/growth/server";
import { overLimit, tooManyText } from "@/lib/security/rate-limit";

export type FormState = { error?: string; message?: string } | null;

async function schemas() {
  const { t } = await getI18n();
  const e = t.auth.errors;
  return {
    e,
    Email: z.email(e.invalidEmail).transform((v) => v.trim().toLowerCase()),
    Password: z.string().min(8, e.shortPassword).max(72),
  };
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await overLimit("login")) return { error: await tooManyText() };
  const { e, Email } = await schemas();
  const parsed = z
    .object({ email: Email, password: z.string().min(1, e.enterPassword) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: e.wrongCredentials };

  const next = formData.get("next");
  const wanted = typeof next === "string" && next ? safeNextPath(next) : null;
  // Con la verificación en dos pasos activada, primero el código (hasta entonces
  // la base de datos no le muestra nada, así que el inicio se calcula después).
  if (data.user.factors?.some((f) => f.status === "verified")) redirect(mfaPath(wanted));
  redirect(wanted ?? (await homePathFor(supabase, data.user)));
}

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await overLimit("signup")) return { error: await tooManyText() };
  const { e, Email, Password } = await schemas();
  const parsed = z
    .object({ email: Email, password: Password })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (formData.get("accept_terms") !== "on") return { error: e.acceptTerms };

  // Lista de espera: sin invitación ni código de embajador no se crean cuentas.
  const inviteRaw = formData.get("invite");
  const invite = await findInvite(typeof inviteRaw === "string" ? inviteRaw : null);
  const refRaw = formData.get("ref");
  const refCode = normalizeCode(typeof refRaw === "string" ? refRaw : null) ?? (await refCookie());
  const referral = await findReferralCode(refCode);
  if ((await getRegistrationMode()) === "waitlist" && !invite && !codeOpensSignup(referral)) {
    const q = new URLSearchParams({ email: parsed.data.email, ...(refCode ? { ref: refCode } : {}) });
    redirect(`/join?${q}`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: {
      emailRedirectTo: appUrl("/auth/confirm?next=/onboarding"),
      // Constancia de que aceptó los Términos y la Privacidad (y qué versión),
      // y con qué invitación o código llegó (se usa al crear su cuenta).
      data: {
        terms_version: LEGAL_VERSION,
        terms_accepted_at: new Date().toISOString(),
        ...(invite?.invite_token ? { invite_token: invite.invite_token } : {}),
        ...(referral ? { ref_code: referral.code } : {}),
      },
    },
  });
  if (error) return { error: error.message };

  // Con confirmación de email desactivada, Supabase devuelve sesión inmediata.
  if (data.session) redirect("/onboarding");
  return { message: e.confirmEmail };
}

export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  if (await overLimit("password-reset")) return { error: await tooManyText() };
  const { e, Email } = await schemas();
  const parsed = Email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: e.invalidEmail };

  // En la dirección de un estudio: enlace a esa misma dirección y correo con su marca.
  const studio = await getHostStudio();
  if (studio) {
    const host = (await headers()).get("host");
    if (host) {
      await sendStudioRecovery({ studio, email: parsed.data, origin: `https://${host}`, locale: await getLocale() }).catch((err) =>
        console.error("[recovery] correo del estudio", err),
      );
    }
    return { message: e.resetSent };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: appUrl("/auth/confirm?next=/reset-password"),
  });
  // Mismo mensaje exista o no la cuenta (no revelar qué correos están registrados).
  return { message: e.resetSent };
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { e, Password } = await schemas();
  const parsed = z
    .object({ password: Password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: e.mismatch })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error || !data.user) return { error: e.linkExpired };
  redirect(await homePathFor(supabase, data.user));
}
