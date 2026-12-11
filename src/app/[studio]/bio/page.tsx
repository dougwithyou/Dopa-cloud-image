import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { loadStudio } from "@/lib/bookings/public";
import { pickBi, parseWebsiteContent } from "@/lib/website/content";
import { loadWebsiteRow, loadWebsiteView } from "@/lib/website/server";
import { StudioWebsite } from "@/components/website/StudioWebsite";
import { catalogMetadata } from "@/components/public/catalog/SessionCatalog";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ studio: string }> };

async function load(slug: string) {
  const studio = await loadStudio(slug);
  const site = studio ? await loadWebsiteRow(studio.id, "bio") : null;
  return studio && site?.published ? { studio, site } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).studio;
  const [base, found] = await Promise.all([catalogMetadata(slug), load(slug)]);
  if (!found) return { title: "404", robots: { index: false, follow: false } };
  const loc = await getLocale();
  const t = await getTranslations({ locale: loc, namespace: "website" });
  const content = parseWebsiteContent(found.site.content);
  const description = (pickBi(loc, content.hero.lead) || pickBi(loc, content.about.body) || base.description || "").replace(/\*\*/g, "");
  return { ...base, title: { absolute: t("metaTitle", { studio: found.studio.business_name }) }, description };
}

/** Bio-site del estudio ({slug}.hidopacloud.com/bio): la página de enlaces para redes. */
export default async function StudioBioPage({ params }: Params) {
  const found = await load((await params).studio);
  if (!found) notFound();
  const loc = await getLocale();
  const [view, t] = await Promise.all([
    loadWebsiteView(found.studio, loc, found.site),
    getTranslations({ locale: loc, namespace: "website" }),
  ]);
  return <StudioWebsite view={view} t={t} />;
}
