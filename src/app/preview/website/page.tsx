import { requireCreator } from "@/lib/auth";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { loadWebsiteView } from "@/lib/website/server";
import { isWebsiteKind } from "@/lib/website/content";
import { StudioWebsite } from "@/components/website/StudioWebsite";

export const dynamic = "force-dynamic";

export const metadata = { title: "Preview", robots: { index: false, follow: false } };

type Search = { searchParams: Promise<{ kind?: string; template?: string; palette?: string }> };

/**
 * Vista previa del sitio web para el fotógrafo (también dentro del panel):
 * el contenido guardado con la plantilla y la paleta que esté probando,
 * aunque el sitio no esté publicado. Los enlaces no navegan.
 */
export default async function WebsitePreviewPage({ searchParams }: Search) {
  const { supabase, creator } = await requireCreator();
  const { kind, template, palette } = await searchParams;
  const loc = await getLocale();
  const { data: row } = await supabase
    .from("studio_websites")
    .select("template, palette, content")
    .eq("kind", isWebsiteKind(kind) ? kind : "main")
    .maybeSingle();
  const studio = {
    id: creator.id,
    business_name: creator.business_name,
    booking_slug: creator.booking_slug ?? "",
    timezone: creator.timezone,
    meta_pixel_id: creator.meta_pixel_id,
    locale: creator.locale,
    brand_logo_url: creator.brand_logo_url,
    brand_logo_dark_url: creator.brand_logo_dark_url,
  };
  const [view, t] = await Promise.all([
    loadWebsiteView(studio, loc, row, { template, palette }),
    getTranslations({ locale: loc, namespace: "website" }),
  ]);
  return <StudioWebsite view={view} t={t} preview />;
}
