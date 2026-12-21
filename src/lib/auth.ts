import "server-only";
import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";
import type { CreatorRow } from "@/types/database";
import { hasSubscription } from "@/lib/subscription";
import { mfaPath, mfaStatus, needsMfaStep } from "@/lib/mfa";
import { isPlatformAdmin } from "@/lib/admin/data";

export interface SessionContext {
  supabase: ServerSupabase;
  user: User | null;
  /** Entró con contraseña pero le falta el código de su app (verificación en dos pasos). */
  mfaPending?: boolean;
}

export async function getSession(): Promise<SessionContext> {
  const supabase = await createClient();
  // getUser() valida el JWT contra Supabase Auth (no confía solo en la cookie).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Sin el segundo paso la sesión no cuenta: la base de datos tampoco le muestra nada.
  if (user && (user.factors?.some((f) => f.status === "verified") ?? false) && (await needsMfaStep(supabase))) {
    return { supabase, user: null, mfaPending: true };
  }
  return { supabase, user };
}

export async function getCreator(supabase: ServerSupabase, userId: string): Promise<CreatorRow | null> {
  const { data, error } = await supabase.from("creators").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function isClientUser(supabase: ServerSupabase, userId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** Dónde debe aterrizar un usuario recién autenticado. */
export async function homePathFor(supabase: ServerSupabase, user: User): Promise<string> {
  const creator = await getCreator(supabase, user.id);
  if (creator) return hasSubscription(creator) ? "/dashboard" : "/onboarding";
  if (await isClientUser(supabase, user.id)) return "/portal";
  return "/onboarding";
}

/** Para páginas: exige sesión o redirige a /login. */
export async function requireUser(next?: string): Promise<SessionContext & { user: User }> {
  const ctx = await getSession();
  if (ctx.mfaPending) redirect(mfaPath(next));
  if (!ctx.user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return ctx as SessionContext & { user: User };
}

/** Para páginas del panel: exige creador con checkout completado. */
export async function requireCreator(): Promise<SessionContext & { user: User; creator: CreatorRow }> {
  const ctx = await requireUser("/dashboard");
  const creator = await getCreator(ctx.supabase, ctx.user.id);
  if (!creator || !hasSubscription(creator)) redirect("/onboarding");
  return { ...ctx, creator };
}

/**
 * Para el panel de administración de la plataforma: solo platform_admins (al
 * resto, 404) y siempre con la verificación en dos pasos. Sin activarla, lleva
 * a Seguridad; activada pero sin el código en esta sesión, al segundo paso.
 */
export async function requireAdmin(next: string): Promise<SessionContext & { user: User; creator: CreatorRow }> {
  const ctx = await requireCreator();
  if (!(await isPlatformAdmin(ctx.user.id))) notFound();
  const mfa = await mfaStatus(ctx.supabase);
  if (!mfa.enrolled) redirect(`/dashboard/security?required=admin&next=${encodeURIComponent(next)}`);
  if (!mfa.satisfied) redirect(mfaPath(next));
  return ctx;
}

/** Para Route Handlers / Server Actions: no redirige, devuelve null. */
export async function getCreatorContext(): Promise<(SessionContext & { user: User; creator: CreatorRow }) | null> {
  const ctx = await getSession();
  if (!ctx.user) return null;
  const creator = await getCreator(ctx.supabase, ctx.user.id);
  if (!creator) return null;
  return { ...ctx, user: ctx.user, creator };
}
