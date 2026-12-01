import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { LandingPageView } from "@/components/public/landing/LandingPageView";
import {
  loadAutoDiscount,
  loadPageProducts,
  loadPublishedLanding,
  loadStudio,
  recordPageEvent,
  showcaseItems,
} from "@/lib/bookings/public";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ studio: string; landing: string }>; searchParams: Promise<{ promo?: string }> };

async function load(studioSlug: string, landingSlug: string) {
  const studio = await loadStudio(studioSlug);
  if (!studio) return null;
  const page = await loadPublishedLanding(studio.id, landingSlug);
  return page ? { studio, page } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { studio, landing } = await params;
  const found = await load(studio, landing);
  if (!found) return {};
  const title = (found.page.headline_es || found.page.headline_en || found.studio.business_name).replace(/\*\*/g, "");
  return { title: { absolute: `${title} · ${found.studio.business_name}` } };
}

/** Landing pública de una sesión: /{estudio}/{landing}. */
export default async function PublicLandingPage({ params, searchParams }: Props) {
  const { studio: studioSlug, landing } = await params;
  const { promo } = await searchParams;
  const found = await load(studioSlug, landing);
  if (!found) notFound();
  const { studio, page } = found;
  const locale = await getLocale();
  const promoParam = promo?.slice(0, 60) || null;

  const [discount, products] = await Promise.all([loadAutoDiscount(page, promoParam), loadPageProducts(page, studio.id)]);
  await recordPageEvent(page, "view", promoParam, locale);

  const base = `/${studioSlug}/${page.slug}/reservar`;
  const bookHref = promoParam ? `${base}?promo=${encodeURIComponent(promoParam)}` : base;

  return (
    <LandingPageView
      page={page}
      locale={locale}
      studioName={studio.business_name}
      metaPixelId={page.meta_pixel_id ?? studio.meta_pixel_id ?? null}
      discount={discount}
      bookHref={bookHref}
      extras={showcaseItems(products, locale)}
    />
  );
}
