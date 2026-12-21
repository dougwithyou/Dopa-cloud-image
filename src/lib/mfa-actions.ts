"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getI18n } from "@/i18n/server";
import { homePathFor } from "@/lib/auth";
import { safeNextPath } from "@/lib/env";
import { overLimit, tooManyText } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type MfaFormState = { error?: string; message?: string } | null;

const Code = z.string().trim().regex(/^\d{6}$/);

function nextFrom(formData: FormData): string | null {
  const next = formData.get("next");
  return typeof next === "string" && next ? safeNextPath(next) : null;
}

/** Segundo paso al entrar: el código de la app sube la sesión a aal2. */
export async function verifyLoginCode(_prev: MfaFormState, formData: FormData): Promise<MfaFormState> {
  const s = (await getI18n()).t.security;
  if (await overLimit("mfa")) return { error: await tooManyText() };
  const code = Code.safeParse(formData.get("code"));
  if (!code.success) return { error: s.errCode };

  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.find((f) => f.status === "verified");
  if (!factor) redirect("/login");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.data });
  if (error) return { error: s.errCode };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  redirect(nextFrom(formData) ?? (await homePathFor(supabase, user)));
}

/** Empieza la activación: devuelve el QR y la clave para la app de códigos. */
export async function startEnroll(): Promise<{ factorId: string; qr: string; secret: string } | { error: string }> {
  const s = (await getI18n()).t.security;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: s.errGeneric };
  // Intentos anteriores que no se terminaron: fuera, para no acumularlos.
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) {
    if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `totp-${Date.now()}`,
    issuer: "Hi Dopa Cloud",
  });
  if (error || !data) return { error: s.errStart };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Termina la activación con el primer código de la app. */
export async function confirmEnroll(_prev: MfaFormState, formData: FormData): Promise<MfaFormState> {
  const s = (await getI18n()).t.security;
  if (await overLimit("mfa")) return { error: await tooManyText() };
  const code = Code.safeParse(formData.get("code"));
  const factorId = z.string().min(1).safeParse(formData.get("factorId"));
  if (!code.success || !factorId.success) return { error: s.errCode };

  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factorId.data, code: code.data });
  if (error) return { error: s.errCode };
  revalidatePath("/dashboard", "layout");
  const next = nextFrom(formData);
  if (next) redirect(next);
  return { message: s.enabled };
}

/** Desactiva la verificación en dos pasos (solo con la sesión ya verificada con código). */
export async function disableMfa(_prev: MfaFormState, formData: FormData): Promise<MfaFormState> {
  const s = (await getI18n()).t.security;
  const factorId = z.string().min(1).safeParse(formData.get("factorId"));
  if (!factorId.success) return { error: s.errGeneric };
  const supabase = await createClient();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") return { error: s.errNeedCode };
  const { error } = await supabase.auth.mfa.unenroll({ factorId: factorId.data });
  if (error) return { error: s.errGeneric };
  // La sesión vuelve a aal1 sin factores: se renueva para que el token lo refleje.
  await supabase.auth.refreshSession();
  revalidatePath("/dashboard", "layout");
  return { message: s.disabled };
}
