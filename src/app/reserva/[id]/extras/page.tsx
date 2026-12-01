import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { UpsellGrid } from "@/components/public/booking/UpsellGrid";
import { MetaPixel } from "@/components/public/landing/MetaPixel";
import { themeToStyle } from "@/lib/landing/theme";
import { loadBookingForPublicPage, loadPageProducts } from "@/lib/bookings/public";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/**
 * Oferta de extras después de pagar (cuando no se agregaron en el checkout).
 * Muestra los extras de la landing reservada; el pago lo valida
 * /api/bookings/upsell-checkout en el servidor.
 */
export default async function ExtrasAfterPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadBookingForPublicPage(id);
  if (!data) notFound();
  const locale = await getLocale();
  const products = await loadPageProducts(data.page, data.studio.id);

  return (
    <main style={themeToStyle(data.page?.theme)} className="min-h-dvh bg-parchment px-[6vw] py-16 text-ink">
      {data.pixel ? <MetaPixel pixelId={data.pixel.pixelId} events={data.pixel.events} /> : null}
      <UpsellGrid locale={locale} bookingId={data.booking.id} products={products.filter((p) => p.price_cents > 0)} />
    </main>
  );
}
