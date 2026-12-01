import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { MetaPixel } from "@/components/public/landing/MetaPixel";
import { themeToStyle } from "@/lib/landing/theme";
import { loadBookingForPublicPage } from "@/lib/bookings/public";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

/**
 * "¡Reserva confirmada!" después de pagar. No muestra datos personales: solo
 * el estudio y el número de reserva (los detalles llegan por correo). El
 * evento Purchase del píxel lleva solo el monto.
 */
export default async function ConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadBookingForPublicPage(id);
  if (!data) notFound();
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "confirmation" });
  const home = data.studio.booking_slug ? `/${data.studio.booking_slug}` : "/";

  return (
    <main
      style={themeToStyle(data.page?.theme)}
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-parchment px-6 text-center text-ink"
    >
      {data.pixel ? <MetaPixel pixelId={data.pixel.pixelId} events={data.pixel.events} /> : null}
      <span className="font-display text-sm font-black tracking-[0.14em] text-clay uppercase">{data.studio.business_name}</span>
      <h1 className="font-display text-4xl font-black">{t("title")}</h1>
      <p className="max-w-md font-body text-sm leading-relaxed text-ink/70">{t("body")}</p>
      <p className="font-body text-xs tracking-[0.14em] text-ink/40 uppercase">
        {t("bookingLabel")}: {data.booking.id.slice(0, 8)}
      </p>
      <Link
        href={home}
        className="mt-4 inline-flex items-center gap-2.5 bg-clay px-8 py-3.5 font-body text-xs font-semibold tracking-[0.14em] text-parchment uppercase transition-colors hover:bg-wine"
      >
        {t("backHome", { studio: data.studio.business_name })}
      </Link>
    </main>
  );
}
