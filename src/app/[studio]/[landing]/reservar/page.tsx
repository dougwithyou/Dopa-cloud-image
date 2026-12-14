import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { BookingFlow } from "@/components/public/booking/BookingFlow";
import { StudioTimeZone } from "@/components/public/booking/StudioTimeZone";
import { MetaPixel } from "@/components/public/landing/MetaPixel";
import { themeToStyle } from "@/lib/landing/theme";
import { templateOf } from "@/lib/landing/templates";
import { loadCheckoutOffer, loadPageLocations, loadPublishedLanding, loadStudio, recordPageEvent } from "@/lib/bookings/public";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ studio: string; landing: string }>; searchParams: Promise<{ promo?: string; location?: string; date?: string; slot?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const studio = await loadStudio((await params).studio);
  return studio ? { title: { absolute: studio.business_name }, robots: { index: false } } : {};
}

/** Flujo de reserva de una landing: locación, fecha y hora, datos y pago. */
export default async function ReservePage({ params, searchParams }: Props) {
  const { studio: studioSlug, landing } = await params;
  const { promo, location, date, slot } = await searchParams;
  const studio = await loadStudio(studioSlug);
  if (!studio) notFound();
  const page = await loadPublishedLanding(studio.id, landing);
  if (!page) notFound();
  const locale = await getLocale();
  const promoParam = promo?.slice(0, 60) || null;

  const [locations, offer] = await Promise.all([loadPageLocations(page), loadCheckoutOffer(page, promoParam)]);
  // Embudo: alguien abrió el flujo de reserva (clic en "Reservar").
  await recordPageEvent(page, "book_click", promoParam, locale);

  return (
    <div style={themeToStyle(page.theme)} className={`tpl-${templateOf(page.template).value}`}>
      <StudioTimeZone timeZone={studio.timezone} />
      <MetaPixel
        pixelId={page.meta_pixel_id ?? studio.meta_pixel_id ?? null}
        events={[
          {
            name: "InitiateCheckout",
            params: {
              value: Number((offer.sessionCents / 100).toFixed(2)),
              currency: offer.currency.toUpperCase(),
              content_ids: [page.id],
              content_type: "product",
            },
          },
        ]}
      />
      <BookingFlow
        locale={locale}
        backHref={`/${studioSlug}/${page.slug}${promoParam ? `?promo=${encodeURIComponent(promoParam)}` : ""}`}
        studioName={studio.business_name}
        landingPageId={page.id}
        locations={locations}
        initialPromo={promoParam}
        offer={offer}
        initialPick={
          location && date && /^\d{4}-\d{2}-\d{2}$/.test(date)
            ? { locationId: location, date, slotId: slot && /^[0-9a-f-]{36}$/i.test(slot) ? slot : null }
            : null
        }
      />
    </div>
  );
}
