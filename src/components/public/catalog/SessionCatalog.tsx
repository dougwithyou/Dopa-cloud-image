import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/lib/public-i18n/server";
import { bookingsDb } from "@/lib/bookings/server";
import type { DiscountCodeRow } from "@/types/database";
import { pickOptional, pickText } from "@/lib/landing/copy";
import { applyDiscount, formatDiscountValue, isDiscountUsable } from "@/lib/bookings/pricing";
import { loadCatalog, loadStudio, loadStudioHome } from "@/lib/bookings/public";
import { hasPublicPortfolio } from "@/lib/portfolio/server";
import { contactLinks } from "@/lib/landing/studio-home";
import { studioIcons } from "@/lib/studio-meta";
import { requestOrigin, sharePreview, shareStamp } from "@/lib/share-image";
import { StudioBrand } from "@/components/studio-brand";
import { ContactLinks } from "@/components/public/catalog/ContactLinks";
import { renderDuo } from "@/components/public/landing/Duo";
import { Photo } from "@/components/public/landing/Photo";
import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";
import { SessionRequestForm } from "@/components/public/catalog/SessionRequestForm";

/** Metadatos del catálogo de sesiones (portada sin sitio web, o /sesiones). */
export async function catalogMetadata(slug: string): Promise<Metadata> {
  const studio = await loadStudio(slug);
  if (!studio) return {};
  const loc = await getLocale();
  const [t, en, home, origin] = await Promise.all([
    getTranslations({ locale: loc, namespace: "home" }),
    getTranslations({ locale: "en", namespace: "home" }),
    loadStudioHome(studio.id),
    requestOrigin(),
  ]);
  const title = t("metaTitle", { studio: studio.business_name });
  const description = (pickOptional(loc, home?.home_lead_en, home?.home_lead_es) ?? t("lead")).replace(/\*\*/g, "");
  const icons = studioIcons({ name: studio.business_name, logoUrl: home?.brand_logo_url ?? null });
  // Vista previa al compartir el enlace (WhatsApp, iMessage…): en inglés, con la portada.
  const cover = home?.home_cover_url;
  const imageUrl =
    cover && origin
      ? `${origin}/api/og/${slug}?v=${shareStamp(cover, home.home_cover_focal_x, home.home_cover_focal_y)}`
      : null;
  return {
    title: { absolute: title },
    description,
    ...(icons ? { icons } : {}),
    ...sharePreview({
      title: en("metaTitle", { studio: studio.business_name }),
      description: (pickOptional("en", home?.home_lead_en, home?.home_lead_es) ?? en("lead")).replace(/\*\*/g, ""),
      siteName: studio.business_name,
      imageUrl,
    }),
  };
}

/**
 * Session catalog ({slug}.hidopacloud.com/, or /sesiones once the studio publishes its website): one card per published landing
 * page — photo, label, headline, price (with the page's active discount)
 * and a link to it — plus a "looking for a different session?" request
 * form. In the order set in Admin → Landing Pages (catalog_position);
 * drafts and archived pages never show.
 */
export async function SessionCatalog({ slug }: { slug: string }) {
  const studio = await loadStudio(slug);
  if (!studio) notFound();
  const loc = await getLocale();
  const t = await getTranslations({ locale: loc, namespace: 'home' });
  const tl = await getTranslations({ locale: loc, namespace: 'landing' });
  const [pages, home, showPortfolio, tp] = await Promise.all([
    loadCatalog(studio.id),
    loadStudioHome(studio.id),
    hasPublicPortfolio(studio.id),
    getTranslations({ locale: loc, namespace: 'portfolio' }),
  ]);
  const title = pickOptional(loc, home?.home_title_en, home?.home_title_es) ?? t('title');
  const lead = pickOptional(loc, home?.home_lead_en, home?.home_lead_es) ?? t('lead');
  const contacts = home ? contactLinks(home) : [];
  const cover = home?.home_cover_url ?? null;
  // Sin sesiones visibles el formulario se muestra igual: la página no queda vacía.
  const showRequest = (home?.home_show_request ?? true) || pages.length === 0;
  const brand = { name: studio.business_name, logoUrl: home?.brand_logo_url ?? null };

  // Auto-applied discounts (discount codes aren't publicly readable).
  const codeIds = pages.map((p) => p.discount_code_id).filter((v): v is string => Boolean(v));
  const { data: codeRows } = codeIds.length
    ? await bookingsDb().from('discount_codes').select('*').eq('creator_id', studio.id).in('id', codeIds)
    : { data: [] as DiscountCodeRow[] };
  const codes = new Map((codeRows ?? []).filter((c) => isDiscountUsable(c)).map((c) => [c.id, c]));

  const money = (cents: number, currency: string) =>
    new Intl.NumberFormat(loc === 'es' ? 'es-US' : 'en-US', {
      style: 'currency',
      currency: (currency || 'usd').toUpperCase(),
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);

  return (
    <main className="min-h-screen bg-parchment text-ink">
      <div className="flex items-center justify-between gap-4 px-[6vw] py-[22px]">
        <Link href={`/${slug}`}>
          {brand.logoUrl ? (
            <StudioBrand brand={brand} size="md" tone="light" />
          ) : (
            <span className="font-display text-[15px] font-black uppercase tracking-[0.04em]">{studio.business_name}</span>
          )}
        </Link>
        <span className="flex items-center gap-5 font-body text-[10px] uppercase tracking-[0.18em] [&_a]:border-ink/30">
          {showPortfolio ? (
            <Link href={`/${slug}/portfolio`} className="font-semibold hover:text-gold">
              {tp('nav')}
            </Link>
          ) : null}
          <LocaleSwitch />
        </span>
      </div>

      {cover ? (
        <header className="relative mb-8 flex min-h-[min(78svh,720px)] items-end overflow-hidden">
          <div className="absolute inset-0">
            <Photo
              src={cover}
              alt={studio.business_name}
              seed={0}
              priority
              focal={{ x: Number(home?.home_cover_focal_x ?? 50), y: Number(home?.home_cover_focal_y ?? 50) }}
              sizes="100vw"
              className="h-full w-full"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/5 from-30% to-black/75" />
          <div className="relative max-w-[820px] px-[6vw] pb-10 pt-24 text-[#f8f1e4]">
            <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-[#f3d9a0]">{t('eyebrow')}</span>
            <h1 className="mt-3.5 font-display text-[clamp(38px,7vw,72px)] font-black leading-[1.02] [--duo-color:#f3d9a0]">
              {renderDuo(title)}
            </h1>
            <p className="mt-4 max-w-[46ch] whitespace-pre-line font-body text-[15px] font-light leading-[1.7] text-[#f8f1e4]/90">
              {lead}
            </p>
            <ContactLinks links={contacts} tone="dark" className="mt-6" />
          </div>
        </header>
      ) : (
        <header className="max-w-[760px] px-[6vw] pb-7 pt-10">
          <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('eyebrow')}</span>
          <h1 className="mt-3.5 font-display text-[clamp(38px,7vw,72px)] font-black leading-[1.02]">
            {renderDuo(title)}
          </h1>
          <p className="mt-4 max-w-[46ch] whitespace-pre-line font-body text-[15px] font-light leading-[1.7] text-[#4b4239]">{lead}</p>
          <ContactLinks links={contacts} className="mt-6" />
        </header>
      )}

      {pages.length === 0 ? (
        <p className="px-[6vw] pb-10 font-body text-sm text-ink/70">{t('placeholderBody')}</p>
      ) : (
        <section className="grid grid-cols-1 gap-7 px-[6vw] pb-16 pt-4 md:grid-cols-2 xl:grid-cols-3">
          {pages.map((page, i) => {
            const discount = page.discount_code_id ? codes.get(page.discount_code_id) ?? null : null;
            const base = page.base_price_cents ?? 0;
            const price = applyDiscount(base, discount);
            const eyebrow = pickOptional(loc, page.eyebrow_en, page.eyebrow_es);
            const headline = (pickText(loc, page.headline_en, page.headline_es) || eyebrow || page.slug).replace(/\*\*/g, '');
            const sub = pickOptional(loc, page.subheadline_en, page.subheadline_es);
            return (
              <Link
                key={page.id}
                href={`/${slug}/${page.slug}`}
                className="group block border border-ink/[0.08] bg-white/50 transition-shadow hover:shadow-lg"
              >
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Photo
                    src={page.hero_image_url}
                    alt={headline}
                    seed={i}
                    focal={{ x: Number(page.hero_focal_x ?? 50), y: Number(page.hero_focal_y ?? 50) }}
                    sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                    className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent from-45% to-black/70" />
                  {discount && (
                    <span className="absolute left-4 top-4 bg-wine px-2.5 py-1.5 font-body text-[10px] font-semibold uppercase tracking-[0.14em] text-parchment">
                      {t('discountBadge', { value: formatDiscountValue(discount), code: discount.code })}
                    </span>
                  )}
                  <div className="absolute inset-x-5 bottom-5 text-[#f8f1e4]">
                    {eyebrow && (
                      <span className="font-body text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f3d9a0]">
                        {eyebrow}
                      </span>
                    )}
                    <h2 className="mt-2 font-display text-[28px] font-black leading-[1.08]">{headline}</h2>
                  </div>
                </div>
                <div className="px-5 pb-6 pt-[18px]">
                  {sub && <p className="line-clamp-2 font-body text-sm font-light leading-relaxed text-[#4b4239]">{sub}</p>}
                  <div className="mt-4 flex items-center justify-between gap-3">
                    {page.show_price && base > 0 ? (
                      <div className="font-body text-[13px] text-[#6b6055]">
                        {price < base && <s className="mr-1.5 text-[#a59b90]">{money(base, page.currency)}</s>}
                        <b className="font-display text-[22px] font-black text-ink">{money(price, page.currency)}</b>
                        <br />
                        {t('upTo', { count: page.included_people })}
                      </div>
                    ) : (
                      <span />
                    )}
                    <span className="whitespace-nowrap bg-clay px-4 py-3 font-body text-[11px] font-semibold uppercase tracking-[0.14em] text-parchment transition-colors group-hover:bg-wine">
                      {t('cta')} →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {showRequest && (
      <section className="border-t border-ink/10 bg-parchment-dim px-[6vw] py-16">
        <div className="max-w-[760px]">
          <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('requestEyebrow')}</span>
          <h2 className="mt-3 font-display text-[clamp(28px,4.5vw,44px)] font-black leading-[1.1]">
            {renderDuo(t('requestTitle'))}
          </h2>
          <p className="mb-8 mt-3 max-w-[50ch] font-body text-[15px] font-light leading-[1.7] text-[#4b4239]">
            {t('requestLead')}
          </p>
          <SessionRequestForm
            locale={loc}
            studio={slug}
            copy={{
              sessionType: t('form.sessionType'),
              sessionTypePlaceholder: t('form.sessionTypePlaceholder'),
              date: t('form.date'),
              firstName: t('form.firstName'),
              lastName: t('form.lastName'),
              email: t('form.email'),
              phone: t('form.phone'),
              submit: t('form.submit'),
              sending: t('form.sending'),
              success: t('form.success'),
              error: t('form.error'),
            }}
          />
        </div>
      </section>
      )}

      {contacts.length > 0 && (
        <section className="border-t border-ink/10 px-[6vw] py-10">
          <p className="mb-4 font-display text-[22px] font-black leading-tight">{studio.business_name}</p>
          <ContactLinks links={contacts} />
        </section>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-[6vw] py-8 font-body text-[10px] uppercase tracking-[0.12em] text-[#7a7168]">
        <span>{studio.business_name}</span>
        <span className="flex gap-4">
          <Link href="/terminos" className="hover:text-ink">
            {tl('footer.terms')}
          </Link>
          <Link href="/privacidad" className="hover:text-ink">
            {tl('footer.privacy')}
          </Link>
        </span>
      </footer>
    </main>
  );
}
