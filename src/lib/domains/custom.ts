import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { limitsFor } from "@/lib/plans";
import type { CreatorDomainRow, CreatorRow } from "@/types/database";
import { RESERVED_SUBDOMAINS } from "./host";
import { VercelDomainError, normalizeDomain, vercelDomains } from "./vercel";

/**
 * Dominio propio del estudio (Pro y Agencia). Lo conecta el servidor en el
 * proyecto de Vercel; la fila en creator_domains la escribe solo el servidor.
 */

export type DomainErrorCode = "not_configured" | "plan" | "no_slug" | "invalid" | "taken" | "in_use_elsewhere" | "failed";
export type DomainResult = { domain: CreatorDomainRow | null; error?: DomainErrorCode };

/** Cliente de Vercel con las variables del proyecto; null si falta alguna. */
function client() {
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  if (!token || !projectId) return null;
  return vercelDomains({ token, projectId, teamId: process.env.VERCEL_TEAM_ID || null });
}

export function customDomainsConfigured(): boolean {
  return Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID);
}

function vercelError(err: unknown): DomainErrorCode {
  if (!(err instanceof VercelDomainError)) return "failed";
  if (err.status === 401 || err.status === 403) return "not_configured";
  if (err.status === 409) return "in_use_elsewhere";
  if (err.status === 400) return "invalid";
  return "failed";
}

export async function getCustomDomain(creatorId: string): Promise<CreatorDomainRow | null> {
  const { data } = await createAdminClient().from("creator_domains").select("*").eq("creator_id", creatorId).maybeSingle();
  return data ?? null;
}

/** Conecta (o cambia) el dominio del estudio y devuelve su estado. */
export async function connectCustomDomain(creator: CreatorRow, input: string): Promise<DomainResult> {
  const current = await getCustomDomain(creator.id);
  if (!limitsFor(creator.plan).customDomain) return { domain: current, error: "plan" };
  if (!creator.booking_slug || RESERVED_SUBDOMAINS.has(creator.booking_slug)) return { domain: current, error: "no_slug" };
  const domain = normalizeDomain(input);
  if (!domain) return { domain: current, error: "invalid" };
  const vercel = client();
  if (!vercel) return { domain: current, error: "not_configured" };

  const admin = createAdminClient();
  const { data: other } = await admin.from("creator_domains").select("creator_id").eq("domain", domain).maybeSingle();
  if (other && other.creator_id !== creator.id) return { domain: current, error: "taken" };

  let check;
  try {
    check = await vercel.add(domain);
  } catch (err) {
    console.error("[domains] add", domain, err instanceof Error ? err.message : err);
    return { domain: current, error: vercelError(err) };
  }

  // El dominio anterior deja de apuntar al estudio.
  if (current && current.domain !== domain) {
    await vercel.remove(current.domain).catch((err) => console.error("[domains] remove old", current.domain, err));
  }

  const now = new Date().toISOString();
  const active = check.status === "active";
  const { data, error } = await admin
    .from("creator_domains")
    .upsert(
      {
        creator_id: creator.id,
        domain,
        status: check.status,
        dns: check.dns,
        last_error: null,
        verified_at: active ? now : null,
        last_checked_at: now,
        // Si ya quedó activo lo vio en pantalla: no hace falta el correo.
        notified_at: active ? now : null,
      },
      { onConflict: "creator_id" },
    )
    .select("*")
    .single();
  if (error) {
    // Otro estudio lo tomó entre medio.
    if (error.code === "23505") return { domain: current, error: "taken" };
    console.error("[domains] save", error.message);
    return { domain: current, error: "failed" };
  }
  return { domain: data };
}

/** Vuelve a comprobar el DNS del dominio y guarda el estado. */
export async function refreshCustomDomain(row: CreatorDomainRow, opts: { notified?: boolean } = {}): Promise<DomainResult> {
  const vercel = client();
  if (!vercel) return { domain: row, error: "not_configured" };
  const now = new Date().toISOString();
  const admin = createAdminClient();
  try {
    const check = await vercel.check(row.domain);
    const active = check.status === "active";
    const fields: Partial<CreatorDomainRow> = {
      status: check.status,
      dns: check.dns,
      last_error: null,
      last_checked_at: now,
      verified_at: active ? (row.verified_at ?? now) : null,
    };
    // Se activó con el fotógrafo mirando: no hace falta el correo.
    if (active && opts.notified && !row.notified_at) fields.notified_at = now;
    // Si deja de estar activo, se vuelve a avisar cuando se active otra vez.
    if (!active) fields.notified_at = null;
    const { data } = await admin.from("creator_domains").update(fields).eq("id", row.id).select("*").single();
    return { domain: data ?? { ...row, ...fields } };
  } catch (err) {
    const code = vercelError(err);
    console.error("[domains] check", row.domain, err instanceof Error ? err.message : err);
    // 404: ya no está en el proyecto (lo quitaron a mano en Vercel).
    const lost = err instanceof VercelDomainError && err.status === 404;
    const fields: Partial<CreatorDomainRow> = {
      last_checked_at: now,
      last_error: err instanceof Error ? err.message.slice(0, 500) : "error",
      ...(lost ? { status: "error" as const, verified_at: null } : {}),
    };
    const { data } = await admin.from("creator_domains").update(fields).eq("id", row.id).select("*").single();
    return { domain: data ?? { ...row, ...fields }, error: code };
  }
}

/** Quita el dominio del proyecto de Vercel y borra la fila. */
export async function removeCustomDomain(creatorId: string): Promise<{ error?: DomainErrorCode }> {
  const row = await getCustomDomain(creatorId);
  if (!row) return {};
  const vercel = client();
  if (!vercel) return { error: "not_configured" };
  try {
    await vercel.remove(row.domain);
  } catch (err) {
    console.error("[domains] remove", row.domain, err instanceof Error ? err.message : err);
    return { error: vercelError(err) };
  }
  await createAdminClient().from("creator_domains").delete().eq("id", row.id);
  return {};
}

/**
 * Cron: vuelve a comprobar los dominios pendientes (de hasta 30 días) y
 * devuelve los que se activaron sin aviso todavía.
 */
export async function recheckPendingDomains(limit = 50): Promise<CreatorDomainRow[]> {
  if (!client()) return [];
  const admin = createAdminClient();
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const { data } = await admin
    .from("creator_domains")
    .select("*")
    .or("status.neq.active,notified_at.is.null")
    .gte("created_at", since)
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(limit);
  const activated: CreatorDomainRow[] = [];
  for (const row of data ?? []) {
    const res = row.status === "active" ? { domain: row } : await refreshCustomDomain(row);
    if (res.domain?.status === "active" && !res.domain.notified_at) activated.push(res.domain);
  }
  return activated;
}

export async function markDomainNotified(id: string): Promise<void> {
  await createAdminClient().from("creator_domains").update({ notified_at: new Date().toISOString() }).eq("id", id);
}
