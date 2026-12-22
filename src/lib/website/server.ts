import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { signDownloadUrl } from "@/lib/r2";
import { pickOptional, pickText } from "@/lib/landing/copy";
import { contactLinks, type ContactLink } from "@/lib/landing/studio-home";
import { loadCatalog, loadStudioHome, type PublicStudio } from "@/lib/bookings/public";
import { loadPublicPortfolio, type PublicPortfolioSection } from "@/lib/portfolio/server";
import type { StudioWebsiteRow } from "@/types/database";
import { isWebsiteTemplate, type WebsiteKind, parseWebsiteContent, portfolioImageIds, withDefaultImages, withFontsOverride, type WebsiteFontsOverride, type WebsiteContent, type WebsiteImage, type WebsiteTemplate } from "./content";
import { getWebsitePalette, type WebsitePalette } from "./palettes";

/** Foto lista para mostrar: URL y encuadre (object-position). */
export type ResolvedImage = { src: string; position: string };

export type WebsiteSession = {
  slug: string;
  title: string;
  eyebrow: string | null;
  summary: string | null;
  image: ResolvedImage | null;
  price: string | null;
  people: number | null;
};

/** Todo lo que necesita una plantilla para dibujarse (ya en el idioma pedido). */
export type WebsiteView = {
  template: WebsiteTemplate;
  palette: WebsitePalette;
  content: WebsiteContent;
  locale: "es" | "en";
  studio: { slug: string; name: string; logoUrl: string | null; logoDarkUrl: string | null };
  image(img: WebsiteImage | null | undefined): ResolvedImage | null;
  sessions: WebsiteSession[];
  portfolio: PublicPortfolioSection[];
  contacts: ContactLink[];
  /** Mostrar el formulario de contacto en la sección "Contacto". */
  contactForm: boolean;
  /** De dónde llegan los mensajes: el sitio web o el bio-site. */
  formSource: "website" | "bio";
};

/** Página del estudio (service role; el panel usa su propio cliente con RLS). */
export async function loadWebsiteRow(creatorId: string, kind: WebsiteKind = "main"): Promise<StudioWebsiteRow | null> {
  const { data } = await createAdminClient().from("studio_websites").select("*").eq("creator_id", creatorId).eq("kind", kind).maybeSingle();
  return data ?? null;
}

const money = (cents: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: (currency || "usd").toUpperCase(),
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);

/**
 * Arma la vista de un sitio. `override` deja ver una plantilla, paleta o
 * fuentes sin guardarlas (vista previa del panel).
 */
export async function loadWebsiteView(
  studio: PublicStudio,
  locale: "es" | "en",
  row: (Pick<StudioWebsiteRow, "template" | "palette" | "content"> & { kind?: WebsiteKind }) | null,
  override?: { template?: string | null; palette?: string | null; fonts?: WebsiteFontsOverride },
): Promise<WebsiteView> {
  const template: WebsiteTemplate = isWebsiteTemplate(override?.template) ? override.template : row?.template ?? "editorial";
  const palette = getWebsitePalette(override?.palette ?? (override?.template ? null : row?.palette), template);
  const [home, pages, portfolio] = await Promise.all([loadStudioHome(studio.id), loadCatalog(studio.id), loadPublicPortfolio(studio.id)]);

  // Las fotos que falten salen del portafolio (de todas sus carpetas, intercaladas).
  const order: string[] = [];
  for (let i = 0; order.length < 12; i++) {
    const row = portfolio.map((s) => s.photos[i]?.id).filter((v): v is string => Boolean(v));
    if (!row.length) break;
    order.push(...row);
  }
  const content = withFontsOverride(withDefaultImages(parseWebsiteContent(row?.content), order), override?.fonts);

  // Fotos del portafolio que usa el contenido y no están en las carpetas visibles.
  const known = new Map(portfolio.flatMap((s) => s.photos).map((p) => [p.id, p.previewUrl]));
  const missing = portfolioImageIds(content).filter((id) => !known.has(id));
  if (missing.length) {
    const { data } = await createAdminClient()
      .from("portfolio_items")
      .select("id, preview_key")
      .eq("creator_id", studio.id)
      .in("id", missing);
    await Promise.all((data ?? []).map(async (it) => known.set(it.id, await signDownloadUrl(it.preview_key, { stableForDay: true }))));
  }
  const image = (img: WebsiteImage | null | undefined): ResolvedImage | null => {
    if (!img) return null;
    const src = img.p ? known.get(img.p) : img.u;
    return src ? { src, position: `${img.x}% ${img.y}%` } : null;
  };

  const sessions: WebsiteSession[] = pages.map((page) => {
    const eyebrow = pickOptional(locale, page.eyebrow_en, page.eyebrow_es);
    const base = page.base_price_cents ?? 0;
    return {
      slug: page.slug,
      title: (pickText(locale, page.headline_en, page.headline_es) || eyebrow || page.slug).replace(/\*\*/g, ""),
      eyebrow,
      summary: pickOptional(locale, page.subheadline_en, page.subheadline_es),
      image: page.hero_image_url
        ? { src: page.hero_image_url, position: `${Number(page.hero_focal_x ?? 50)}% ${Number(page.hero_focal_y ?? 50)}%` }
        : null,
      price: page.show_price && base > 0 ? money(base, page.currency, locale) : null,
      people: page.included_people ?? null,
    };
  });

  return {
    template,
    palette,
    content,
    locale,
    studio: {
      slug: studio.booking_slug ?? "",
      name: studio.business_name,
      logoUrl: studio.brand_logo_url ?? home?.brand_logo_url ?? null,
      logoDarkUrl: studio.brand_logo_dark_url ?? null,
    },
    image,
    sessions,
    portfolio,
    contacts: home ? contactLinks(home) : [],
    contactForm: Boolean(home?.contact_form_enabled ?? true) && Boolean(studio.booking_slug),
    formSource: row?.kind === "bio" || template === "bio" ? "bio" : "website",
  };
}
