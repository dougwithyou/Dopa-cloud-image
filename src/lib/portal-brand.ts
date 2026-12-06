import { cache } from "react";
import { getSession } from "@/lib/auth";
import type { StudioBrandInfo } from "@/components/studio-brand";
import { getHostStudio } from "@/lib/domains/request";

/**
 * Marca que muestra el portal del cliente: la del estudio del host; en la app,
 * la de su fotógrafo si tiene uno solo; con varios (o ninguno), null y el
 * portal usa un texto neutro.
 */
export const portalBrand = cache(async (): Promise<StudioBrandInfo | null> => {
  // En la dirección del estudio, siempre su marca.
  const host = await getHostStudio();
  if (host) return { name: host.name, logoUrl: host.logoUrl };
  const { supabase, user } = await getSession();
  if (!user) return null;
  const { data } = await supabase.rpc("my_creators");
  const unique = new Map((data ?? []).map((c) => [c.id, c]));
  if (unique.size !== 1) return null;
  const [c] = unique.values();
  return { name: c.business_name, logoUrl: c.brand_logo_url };
});
