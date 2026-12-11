import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { loadStudio } from "@/lib/bookings/public";
import { pickBi, parseWebsiteContent } from "@/lib/website/content";
import { loadWebsiteRow, loadWebsiteView } from "@/lib/website/server";
import { StudioWebsite } from "@/components/website/StudioWebsite";
import { SessionCatalog, catalogMetadata } from "@/components/public/catalog/SessionCatalog";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ studio: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).studio;
  const base = await catalogMetadata(slug);
  const studio = await loadStudio(slug);
  const site = studio ? await loadWebsiteRow(studio.id) : null;
  if (!studio || !site?.published) return base;
  // Con sitio publicado: el título y la descripción son los del sitio (la vista previa al compartir sigue igual).
  const loc = await getLocale();
  const t = await getTranslations({ locale: loc, namespace: "website" });
  const content = parseWebsiteContent(site.content);
  const description = (pickBi(loc, content.hero.lead) || pickBi(loc, content.about.body) || base.description || "").replace(/\*\*/g, "");
  return { ...base, title: { absolute: t("metaTitle", { studio: studio.business_name }) }, description };
}

/**
 * Portada del estudio ({slug}.hidopacloud.com/): su sitio web si lo publicó;
 * si no, el catálogo de sesiones (que siempre está también en /sesiones).
 */
export default async function StudioHomePage({ params }: Params) {
  const { studio: slug } = await params;
  const studio = await loadStudio(slug);
  if (!studio) notFound();
  const site = await loadWebsiteRow(studio.id);
  if (!site?.published) return <SessionCatalog slug={slug} />;
  const loc = await getLocale();
  const [view, t] = await Promise.all([loadWebsiteView(studio, loc, site), getTranslations({ locale: loc, namespace: "website" })]);
  return <StudioWebsite view={view} t={t} />;
}
