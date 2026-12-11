import "server-only";
import { cache } from "react";
import { appUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS, type PlanId } from "@/lib/plans";
import { rootDomainFrom, studioOrigin } from "./host";

/** Dominio raíz de los subdominios de estudios (null en local y en pruebas). */
export function studioRootDomain(): string | null {
  return rootDomainFrom(process.env.NEXT_PUBLIC_APP_URL);
}

export type StudioLinks = {
  /** https://{slug}.hidopacloud.com (o el dominio del estudio); sin dirección, la app. */
  origin: string;
  onStudioHost: boolean;
  url(path: string): string;
  /** Catálogo de landings: la raíz de la dirección del estudio (o /{slug} en la app). */
  catalog: string;
  /** Catálogo de sesiones siempre disponible (también cuando la portada es el sitio web). */
  sessions: string;
  /** Bio-site del estudio (página de enlaces para redes). */
  bio: string;
  /** Landing de reservas: /{landing} en la dirección del estudio, /{slug}/{landing} en la app. */
  landing(landingSlug: string): string;
};

/**
 * Enlaces que recibe el cliente del estudio: siempre en la dirección del
 * estudio, para que la sesión y la marca sean las suyas. El panel del
 * fotógrafo sigue en la app.
 */
export async function studioLinks(creator: { id: string; booking_slug: string | null }): Promise<StudioLinks> {
  const domain = creator.booking_slug ? await activeCustomDomain(creator.id) : null;
  const { origin, onStudioHost } = studioOrigin({ slug: creator.booking_slug, domain, root: studioRootDomain(), appBase: appUrl() });
  const url = (path: string) => `${origin}${path}`;
  const catalog = onStudioHost ? origin : url(`/${creator.booking_slug ?? "_"}`);
  return { origin, onStudioHost, url, catalog, sessions: `${catalog}/sesiones`, bio: `${catalog}/bio`, landing: (landingSlug) => `${catalog}/${landingSlug}` };
}

/**
 * Dominio propio activo del estudio, si su plan lo incluye (una consulta por
 * request). Ante cualquier error, null: los enlaces usan el subdominio.
 */
const activeCustomDomain = cache(async (creatorId: string): Promise<string | null> => {
  if (!studioRootDomain()) return null;
  try {
    const admin = createAdminClient();
    const [{ data: d }, { data: c }] = await Promise.all([
      admin.from("creator_domains").select("domain, status").eq("creator_id", creatorId).maybeSingle(),
      admin.from("creators").select("plan").eq("id", creatorId).maybeSingle(),
    ]);
    if (!d || d.status !== "active" || !c || !PLANS[c.plan as PlanId]?.customDomain) return null;
    return d.domain;
  } catch {
    return null;
  }
});
