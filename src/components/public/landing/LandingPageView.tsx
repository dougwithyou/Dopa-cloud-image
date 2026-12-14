import type { ReactNode } from 'react';
import { getTranslations } from '@/lib/public-i18n/server';
import type { DiscountCode, LandingPage, LandingPageSectionKey, Locale } from '@/components/public/types';
import { pickOptional, pickText } from '@/lib/landing/copy';
import { applyDiscount, formatDiscountValue, isDiscountUsable } from '@/lib/bookings/pricing';
import { resolveSectionOrder } from '@/lib/landing/sections';
import { themeToStyle } from '@/lib/landing/theme';
import { templateOf } from '@/lib/landing/templates';
import type { Availability } from '@/lib/landing/availability';
import { BrandMark, type BrandInfo } from '@/components/public/BrandMark';
import { BackgroundMusic } from './BackgroundMusic';
import { renderDuo } from './Duo';
import { PromoBanner, PROMO_BANNER_HEIGHT } from './PromoBanner';
import { LocaleSwitch } from './LocaleSwitch';
import { LandingHeader } from './LandingHeader';
import { BookingHero, type HeroModel } from './BookingHero';
import { GalleryLightbox } from './GalleryLightbox';
import { Testimonials } from './Testimonials';
import { About } from './About';
import { Closer, type CloserPrice } from './Closer';
import { Extras, type ExtraShowcaseItem } from './Extras';
import { Footer } from './Footer';
import { MetaPixel } from './MetaPixel';

const GALLERY_ID = 'gallery';
const CLOSER_ID = 'book';

/**
 * Composition root for a published landing page. Server component: reads
 * bilingual copy off the `landing_pages` row (falling back to the other
 * locale, then to chrome strings from messages/*.json for anything that
 * isn't admin-editable per the schema — section eyebrows other than the
 * hero's, and the testimonials section heading).
 */
export async function LandingPageView({
  page,
  locale,
  brand,
  studioSlug,
  metaPixelId,
  discount,
  bookHref,
  extras = [],
  extraPrice = null,
  availability = null,
  preview = false,
}: {
  page: LandingPage;
  locale: Locale;
  brand: BrandInfo;
  /** Dirección del estudio: el logo lleva a su inicio. */
  studioSlug: string;
  metaPixelId: string | null;
  discount: DiscountCode | null;
  bookHref: string;
  /** Upsell products shown (without prices) in the extras showcase. */
  extras?: ExtraShowcaseItem[];
  /** Primer extra con su precio (paquetes de la plantilla Quinceañera). */
  extraPrice?: { name: string; price: string } | null;
  /** Horarios libres para la portada (fechas, horas, calendario o cupos). */
  availability?: Availability | null;
  /** Vista previa del panel: sin enlaces vivos ni música ni píxel. */
  preview?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: 'landing' });
  const studioName = brand.name;
  const template = templateOf(page.template);

  const eyebrow = pickOptional(locale, page.eyebrow_en, page.eyebrow_es);
  const headline = pickText(locale, page.headline_en, page.headline_es) || t('hero.headlineFallback');
  const subheadline = pickOptional(locale, page.subheadline_en, page.subheadline_es);
  const ctaPrimary = pickText(locale, page.cta_primary_en, page.cta_primary_es) || t('hero.ctaPrimaryDefault');
  const ctaSecondary =
    pickText(locale, page.cta_secondary_en, page.cta_secondary_es) || t('hero.ctaSecondaryDefault');

  const galleryEyebrow =
    pickText(locale, page.gallery_eyebrow_en, page.gallery_eyebrow_es) || t('gallery.eyebrow');
  const galleryHeading =
    pickText(locale, page.gallery_heading_en, page.gallery_heading_es) || t('gallery.headingDefault');
  const aboutHeading = pickOptional(locale, page.about_heading_en, page.about_heading_es);
  const aboutBody = pickText(locale, page.about_body_en, page.about_body_es);
  const closerHeading =
    pickText(locale, page.closer_heading_en, page.closer_heading_es) || t('closer.headingDefault');
  const closerBody = pickOptional(locale, page.closer_body_en, page.closer_body_es);

  const photos = [...page.gallery]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((g) => ({
      url: g.url || null,
      tag: pickText(locale, g.tag_en, g.tag_es),
      focal: g.focal_x != null && g.focal_y != null ? { x: g.focal_x, y: g.focal_y } : null,
    }))
    // Sin foto no hay nada que mostrar: nunca se publica un recuadro vacío.
    .filter((p) => p.url);
  const heroFocal = { x: Number(page.hero_focal_x ?? 50), y: Number(page.hero_focal_y ?? 50) };

  const testimonials = [...page.testimonials]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({ quote: pickText(locale, item.quote_en, item.quote_es), author: item.author ?? '' }))
    .filter((item) => item.quote.trim() !== '');

  // Only a code the checkout would actually accept right now (active, not
  // expired, not used up) drives the ticket and the discounted price.
  const activeDiscount = discount && isDiscountUsable(discount) ? discount : null;

  const ticket =
    activeDiscount
      ? {
          code: activeDiscount.code,
          label: t('closer.ticketLabel', { value: formatDiscountValue(activeDiscount) }),
          expiresAt: activeDiscount.expires_at,
          useCodeLabel: t('closer.useCode'),
          hoursLabel: t('closer.hours'),
          minutesLabel: t('closer.minutes'),
          secondsLabel: t('closer.seconds'),
        }
      : null;

  // Session price on the closer ticket, priced exactly like the checkout
  // (same discount math); whole-dollar amounts drop the cents.
  const money = (cents: number) =>
    new Intl.NumberFormat(locale === 'es' ? 'es-US' : 'en-US', {
      style: 'currency',
      currency: (page.currency || 'usd').toUpperCase(),
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  const basePrice = page.base_price_cents ?? 0;
  const discountedPrice = applyDiscount(basePrice, activeDiscount);
  const price: CloserPrice | null =
    page.show_price && basePrice > 0
      ? {
          original: discountedPrice < basePrice ? money(basePrice) : null,
          current: money(discountedPrice),
          peopleLine: t('closer.priceUpTo', { count: page.included_people }),
          extraLine:
            page.extra_person_price_cents > 0
              ? t('closer.priceExtraPerson', { price: money(page.extra_person_price_cents) })
              : null,
        }
      : null;

  const sections: Record<LandingPageSectionKey, ReactNode> = {
    gallery: (
      <GalleryLightbox
        key="gallery"
        sectionId={GALLERY_ID}
        eyebrow={galleryEyebrow}
        heading={renderDuo(galleryHeading)}
        photos={photos}
        closeLabel={t('gallery.close')}
        prevLabel={t('gallery.prev')}
        nextLabel={t('gallery.next')}
      />
    ),
    testimonials: (
      <Testimonials
        key="testimonials"
        eyebrow={t('testimonials.eyebrow')}
        heading={renderDuo(t('testimonials.heading'))}
        items={testimonials}
      />
    ),
    about: aboutHeading ? (
      <About
        key="about"
        eyebrow={t('about.eyebrow')}
        heading={aboutHeading}
        body={aboutBody
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean)}
        signature={t('about.signature', { studio: studioName })}
        imageUrl={page.about_image_url ?? photos[1]?.url ?? page.hero_image_url}
      />
    ) : null,
    extras: (
      <Extras
        key="extras"
        eyebrow={t('extras.eyebrow')}
        heading={renderDuo(t('extras.heading'))}
        note={t('extras.note')}
        items={extras}
      />
    ),
    closer: (
      <Closer
        key="closer"
        sectionId={CLOSER_ID}
        eyebrow={t('closer.eyebrow')}
        heading={renderDuo(closerHeading)}
        body={closerBody}
        ticket={ticket}
        price={price}
        included={{
          title: t('closer.includedTitle'),
          items: (page.included_items ?? [])
            .map((item) => pickText(locale, item.en, item.es))
            .filter((text) => text.trim() !== ''),
        }}
        ctaHref={bookHref}
        ctaLabel={t('closer.cta')}
      />
    ),
  };

  // Los botones del inicio solo llevan a secciones que existen.
  const order = resolveSectionOrder(page.section_order);
  const hasGallery = photos.length > 0 && order.includes('gallery');

  const homeHref = preview ? null : `/${studioSlug}`;
  const overlay = template.tone === 'photo';
  const logo = <BrandMark brand={brand} surface={template.tone} href={homeHref} />;
  const navLinks = [
    ...(hasGallery ? [{ href: `#${GALLERY_ID}`, label: t('tpl.photos') }] : []),
  ];
  const header = (
    <LandingHeader
      logo={logo}
      links={navLinks}
      cta={{ href: preview ? '#' : bookHref, label: t('tpl.book') }}
      localeSwitch={<LocaleSwitch />}
      tone={template.tone}
      overlay={overlay}
      labels={{ menu: t('tpl.menu'), close: t('tpl.close') }}
    />
  );
  const heroPhotos = [
    ...(page.hero_image_url ? [{ url: page.hero_image_url, focal: heroFocal }] : []),
    ...photos.filter((p) => p.url !== page.hero_image_url).map((p) => ({ url: p.url, focal: p.focal })),
  ];
  const hero: HeroModel = {
    template,
    header,
    eyebrow,
    headline: renderDuo(headline),
    sub: subheadline,
    primary: { href: bookHref, label: ctaPrimary },
    secondary: hasGallery ? { href: `#${GALLERY_ID}`, label: ctaSecondary } : null,
    photos: heroPhotos.length ? heroPhotos : [{ url: null, focal: null }],
    price: price ? { current: price.current, original: price.original, people: price.peopleLine } : null,
    included: (page.included_items ?? []).map((item) => pickText(locale, item.en, item.es)).filter((x) => x.trim() !== ''),
    extra: extraPrice,
    availability: availability && availability.days.length ? availability : null,
    bookHref,
    preview,
    labels: {
      pickDate: t('tpl.pickDate'),
      bookOn: t('tpl.bookOn'),
      bookAt: t('tpl.bookAt'),
      pickTime: t('tpl.pickTime'),
      freeDates: t('tpl.freeDates'),
      spotsLeft: t('tpl.spotsLeft'),
      reserveSpot: t('tpl.reserveSpot'),
      chooseDate: t('tpl.chooseDate'),
      includedTitle: t('closer.includedTitle'),
      session: t('tpl.session'),
      withExtra: t('tpl.withExtra'),
      steps: [1, 2, 3].map((n) => ({ title: t(`tpl.step${n}Title`), body: t(`tpl.step${n}Body`) })),
      newbornCta: t('tpl.newbornCta'),
      weekdays: t('tpl.weekdays').split(','),
    },
  };

  return (
    <div style={{ ...themeToStyle(page.theme), paddingTop: ticket ? PROMO_BANNER_HEIGHT : undefined }} className={`tpl-${template.value}`}>
      {page.background_music_url && !preview && (
        <BackgroundMusic
          src={page.background_music_url}
          playLabel={t('music.play')}
          muteLabel={t('music.mute')}
          hintLabel={t('music.hint')}
        />
      )}
      {!preview && <MetaPixel pixelId={metaPixelId} />}
      {ticket && (
        <PromoBanner
          offLabel={t('banner.off', { value: formatDiscountValue(activeDiscount!) })}
          codeLabel={t('banner.code')}
          code={ticket.code}
          endsInLabel={t('banner.endsIn')}
          expiresAt={ticket.expiresAt}
          ctaHref={bookHref}
          ctaLabel={t('banner.cta')}
        />
      )}

      <BookingHero m={hero} />

      {order.map((key) => sections[key])}

      <Footer
        logo={<BrandMark brand={brand} surface="dark" size="footer" href={homeHref} />}
        tagline={t('footer.tagline')}
        legal={{ terms: t('footer.terms'), privacy: t('footer.privacy') }}
      />
    </div>
  );
}
