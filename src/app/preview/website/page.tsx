import { requireCreator } from "@/lib/auth";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { loadWebsiteView } from "@/lib/website/server";
import { isWebsiteKind, isWebsiteTemplate } from "@/lib/website/content";
import { sampleWebsiteView } from "@/lib/website/sample";
import { StudioWebsite } from "@/components/website/StudioWebsite";

export const dynamic = "force-dynamic";

export const metadata = { title: "Preview", robots: { index: false, follow: false } };

type Search = { searchParams: Promise<{ kind?: string; template?: string; palette?: string; sample?: string; hf?: string; bf?: string }> };

/**
 * Vista previa del sitio web para el fotógrafo (también dentro del panel):
 * el contenido guardado con la plantilla y la paleta que esté probando,
 * aunque el sitio no esté publicado. Los enlaces no navegan. Con `sample=1`,
 * la plantilla con fotos y textos de muestra y el logo del fotógrafo (para
 * elegir plantilla sin mostrar fotos de sus clientes).
 */
export default async function WebsitePreviewPage({ searchParams }: Search) {
  const { supabase, creator } = await requireCreator();
  const { kind, template, palette, sample, hf, bf } = await searchParams;
  const loc = await getLocale();
  // Fuentes que el fotógrafo está probando (sin guardar).
  const fonts = { heading: hf ?? null, body: bf ?? null };
  if (sample === "1") {
    const view = sampleWebsiteView(isWebsiteTemplate(template) ? template : "editorial", loc, {
      slug: creator.booking_slug ?? "",
      name: creator.business_name,
      logoUrl: creator.brand_logo_url,
      logoDarkUrl: creator.brand_logo_dark_url,
    }, palette, fonts);
    const t = await getTranslations({ locale: loc, namespace: "website" });
    return <StudioWebsite view={view} t={t} preview />;
  }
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
    loadWebsiteView(studio, loc, row, { template, palette, fonts }),
    getTranslations({ locale: loc, namespace: "website" }),
  ]);
  return <StudioWebsite view={view} t={t} preview />;
}
