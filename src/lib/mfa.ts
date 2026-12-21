import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";

/**
 * Verificación en dos pasos (TOTP de Supabase Auth). La sesión empieza en
 * "aal1" con la contraseña y sube a "aal2" con el código de la app.
 */
export interface MfaStatus {
  /** Tiene una app de códigos verificada. */
  enrolled: boolean;
  /** La sesión ya pasó el segundo paso (o no lo necesita). */
  satisfied: boolean;
  factorId: string | null;
}

export async function mfaStatus(supabase: ServerSupabase): Promise<MfaStatus> {
  const [{ data: factors }, { data: aal }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  const totp = factors?.totp?.find((f) => f.status === "verified") ?? null;
  return { enrolled: Boolean(totp), satisfied: !totp || aal?.currentLevel === "aal2", factorId: totp?.id ?? null };
}

/** ¿Falta el segundo paso en esta sesión? (tiene la app activada y entró solo con contraseña) */
export async function needsMfaStep(supabase: ServerSupabase): Promise<boolean> {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.nextLevel === "aal2" && data.currentLevel !== "aal2";
}

/** Página del segundo paso, con la ruta a la que vuelve después. */
export function mfaPath(next?: string | null): string {
  return next ? `/login/mfa?next=${encodeURIComponent(next)}` : "/login/mfa";
}
