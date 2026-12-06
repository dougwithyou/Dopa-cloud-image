import "server-only";
import { appUrl } from "@/lib/env";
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
  /** Landing de reservas: /{landing} en la dirección del estudio, /{slug}/{landing} en la app. */
  landing(landingSlug: string): string;
};

/**
 * Enlaces que recibe el cliente del estudio: siempre en la dirección del
 * estudio, para que la sesión y la marca sean las suyas. El panel del
 * fotógrafo sigue en la app.
 */
export async function studioLinks(creator: { id: string; booking_slug: string | null }): Promise<StudioLinks> {
  const { origin, onStudioHost } = studioOrigin({ slug: creator.booking_slug, root: studioRootDomain(), appBase: appUrl() });
  const url = (path: string) => `${origin}${path}`;
  const catalog = onStudioHost ? origin : url(`/${creator.booking_slug ?? "_"}`);
  return { origin, onStudioHost, url, catalog, landing: (landingSlug) => `${catalog}/${landingSlug}` };
}
