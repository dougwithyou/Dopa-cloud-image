import { requireCreator } from "@/lib/auth";
import { getLocale } from "@/i18n/server";
import { LandingPageView } from "@/components/public/landing/LandingPageView";
import { summarizeAvailability } from "@/lib/landing/availability";
import { sampleLandingPage, sampleSlots } from "@/lib/landing/sample";
import { publicFontClasses } from "@/lib/public-fonts";
import { templateFontClasses } from "@/lib/template-fonts";

export const dynamic = "force-dynamic";

export const metadata = { title: "Preview", robots: { index: false, follow: false } };

type Search = { searchParams: Promise<{ template?: string }> };

/**
 * Vista previa de una plantilla de reserva para el selector del panel: con el
 * logo y el nombre del fotógrafo, y fotos y textos de ejemplo (de Pexels).
 * Los botones no navegan.
 */
export default async function LandingTemplatePreview({ searchParams }: Search) {
  const { creator } = await requireCreator();
  const { template } = await searchParams;
  const locale = await getLocale();
  const page = sampleLandingPage(template ?? "general", creator.id);
  return (
    <div className={`bk-public ${publicFontClasses} ${templateFontClasses} min-h-dvh font-body antialiased`}>
      <LandingPageView
        page={page}
        locale={locale}
        brand={{ name: creator.business_name, logoUrl: creator.brand_logo_url, logoDarkUrl: creator.brand_logo_dark_url }}
        studioSlug={creator.booking_slug ?? ""}
        metaPixelId={null}
        discount={null}
        bookHref="#"
        availability={summarizeAvailability(sampleSlots(), locale, creator.timezone)}
        extraPrice={{ name: locale === "es" ? "video corto" : "short video", price: "$300" }}
        preview
      />
    </div>
  );
}
