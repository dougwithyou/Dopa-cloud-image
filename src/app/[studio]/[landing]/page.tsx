import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { pickText } from "@/lib/landing/copy";
import { requestOrigin, sharePreview, shareStamp } from "@/lib/share-image";
import { LandingPageView } from "@/components/public/landing/LandingPageView";
import {
  loadAutoDiscount,
  loadPageProducts,
  loadOpenSlots,
  loadPublishedLanding,
  loadStudio,
  recordPageEvent,
  firstExtraPrice,
  showcaseItems,
} from "@/lib/bookings/public";
import { summarizeAvailability } from "@/lib/landing/availability";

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
  const [found, loc, origin] = await Promise.all([load(studio, landing), getLocale(), requestOrigin()]);
  if (!found) return {};
  const { page, studio: s } = found;
  const clean = (v: string | null) => (v ?? "").replace(/\*\*/g, "").trim();
  const name = s.business_name;
  const tab = clean(pickText(loc, page.headline_en, page.headline_es)) || name;
  // Vista previa al compartir el enlace (WhatsApp, iMessage…): en inglés, con la foto principal.
  const title = `${clean(page.headline_en) || clean(page.headline_es) || name} · ${name}`;
  const description =
    clean(page.subheadline_en) || clean(page.subheadline_es) || clean(page.eyebrow_en) || `Book your session with ${name}`;
  const imageUrl =
    page.hero_image_url && origin
      ? `${origin}/api/og/${studio}/${page.slug}?v=${shareStamp(page.hero_image_url, page.hero_focal_x, page.hero_focal_y)}`
      : null;
  return {
    title: { absolute: `${tab} · ${name}` },
    description,
    ...sharePreview({ title, description, siteName: name, imageUrl }),
  };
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

  const [discount, products, openSlots] = await Promise.all([
    loadAutoDiscount(page, promoParam),
    loadPageProducts(page, studio.id),
    loadOpenSlots(page),
  ]);
  await recordPageEvent(page, "view", promoParam, locale);

  const base = `/${studioSlug}/${page.slug}/reservar`;
  const bookHref = promoParam ? `${base}?promo=${encodeURIComponent(promoParam)}` : base;

  return (
    <LandingPageView
      page={page}
      locale={locale}
      brand={{ name: studio.business_name, logoUrl: studio.brand_logo_url, logoDarkUrl: studio.brand_logo_dark_url }}
      studioSlug={studioSlug}
      availability={summarizeAvailability(openSlots, locale, studio.timezone)}
      extraPrice={firstExtraPrice(products, locale, page.currency)}
      metaPixelId={page.meta_pixel_id ?? studio.meta_pixel_id ?? null}
      discount={discount}
      bookHref={bookHref}
      extras={showcaseItems(products, locale)}
    />
  );
}
