import Link from 'next/link';
import type { Metadata } from 'next';
import { cache } from 'react';
import { loadStudio, loadStudioHome } from '@/lib/bookings/public';
import { getTranslations } from '@/lib/public-i18n/server';
import { loadPublicPortfolio, type PublicPortfolioSection } from '@/lib/portfolio/server';
import { requestOrigin, sharePreview, shareStamp } from '@/lib/share-image';
import { studioIcons } from '@/lib/studio-meta';
import { StudioBrand } from '@/components/studio-brand';
import { renderDuo } from '@/components/public/landing/Duo';
import { LocaleSwitch } from '@/components/public/landing/LocaleSwitch';
import { PortfolioGrid } from './PortfolioGrid';

type Studio = { id: string; business_name: string };

/** Estudio, logo y carpetas con fotos (una sola consulta para la metadata y la página). Null → 404. */
export const loadPortfolioPage = cache(async (slug: string) => {
  const studio = await loadStudio(slug);
  if (!studio) return null;
  const [home, sections] = await Promise.all([loadStudioHome(studio.id), loadPublicPortfolio(studio.id)]);
  if (sections.length === 0) return null;
  return { studio, logoUrl: home?.brand_logo_url ?? null, sections };
});

/** Metadata del portafolio (o de una carpeta): título, logo y vista previa al compartir en inglés. */
export async function portfolioMetadata(opts: {
  studio: Studio;
  slug: string;
  loc: 'en' | 'es';
  logoUrl: string | null;
  sections: PublicPortfolioSection[];
  section?: PublicPortfolioSection;
}): Promise<Metadata> {
  const { studio, slug, loc, section } = opts;
  const [t, en, origin] = await Promise.all([
    getTranslations({ locale: loc, namespace: 'portfolio' }),
    getTranslations({ locale: 'en', namespace: 'portfolio' }),
    requestOrigin(),
  ]);
  const name = studio.business_name;
  const prefix = section ? `${section.title} · ` : '';
  const first = (section ?? opts.sections[0])?.photos[0];
  const imageUrl =
    first && origin
      ? `${origin}/api/og/${slug}/portfolio?${section ? `s=${encodeURIComponent(section.slug)}&` : ''}v=${shareStamp(first.id)}`
      : null;
  const icons = studioIcons({ name, logoUrl: opts.logoUrl });
  return {
    title: { absolute: prefix + t('metaTitle', { studio: name }) },
    description: t('metaDescription', { studio: name }),
    ...(icons ? { icons } : {}),
    ...sharePreview({
      title: prefix + en('metaTitle', { studio: name }),
      description: en('metaDescription', { studio: name }),
      siteName: name,
      imageUrl,
    }),
  };
}

/**
 * Portafolio público del estudio: pestañas por carpeta (Todo · Bodas ·
 * Familia…) y el mosaico de fotos. Sin carpeta elegida se ve todo, agrupado.
 */
export async function PortfolioView({
  studio,
  slug,
  loc,
  logoUrl,
  sections,
  active,
}: {
  studio: Studio;
  slug: string;
  loc: 'en' | 'es';
  logoUrl: string | null;
  sections: PublicPortfolioSection[];
  active: PublicPortfolioSection | null;
}) {
  const t = await getTranslations({ locale: loc, namespace: 'portfolio' });
  const tl = await getTranslations({ locale: loc, namespace: 'landing' });
  const brand = { name: studio.business_name, logoUrl };
  const shown = active ? [active] : sections;
  const copy = { open: t('open'), close: t('close'), prev: t('prev'), next: t('next') };
  const tab = (href: string, label: string, on: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={on ? 'page' : undefined}
      className={`whitespace-nowrap border px-4 py-2 font-body text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors ${
        on ? 'border-ink bg-ink text-parchment' : 'border-ink/15 text-ink/70 hover:border-ink/40 hover:text-ink'
      }`}
    >
      {label}
    </Link>
  );

  return (
    <main className="min-h-screen bg-parchment text-ink">
      <div className="flex items-center justify-between gap-4 px-[6vw] py-[22px]">
        <Link href={`/${slug}`} aria-label={studio.business_name}>
          {brand.logoUrl ? (
            <StudioBrand brand={brand} size="md" tone="light" />
          ) : (
            <span className="font-display text-[15px] font-black uppercase tracking-[0.04em]">{studio.business_name}</span>
          )}
        </Link>
        <span className="flex items-center gap-5 font-body text-[10px] uppercase tracking-[0.18em] [&_a]:border-ink/30">
          <Link href={`/${slug}/sesiones`} className="hidden hover:text-gold sm:inline">
            {t('sessions')}
          </Link>
          <LocaleSwitch />
        </span>
      </div>

      <header className="max-w-[760px] px-[6vw] pb-6 pt-6 sm:pt-10">
        <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('eyebrow')}</span>
        <h1 className="mt-3.5 font-display text-[clamp(38px,7vw,72px)] font-black leading-[1.02]">
          {active ? active.title : renderDuo(t('title'))}
        </h1>
      </header>

      {sections.length > 1 ? (
        <nav className="flex gap-2 overflow-x-auto px-[6vw] pb-8 [scrollbar-width:none]" aria-label={t('eyebrow')}>
          {tab(`/${slug}/portfolio`, t('all'), !active)}
          {sections.map((s) => tab(`/${slug}/portfolio/${s.slug}`, s.title, active?.id === s.id))}
        </nav>
      ) : null}

      <div className="space-y-14 px-[6vw] pb-16">
        {shown.map((section) => (
          <section key={section.id} aria-label={section.title}>
            {!active && sections.length > 1 ? (
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-display text-[clamp(24px,3.5vw,34px)] font-black leading-tight">{section.title}</h2>
                <Link
                  href={`/${slug}/portfolio/${section.slug}`}
                  className="whitespace-nowrap font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/60 hover:text-ink"
                >
                  {t('photos', { count: section.photos.length })} →
                </Link>
              </div>
            ) : null}
            <PortfolioGrid photos={section.photos} label={section.title} copy={copy} />
          </section>
        ))}
      </div>

      <section className="border-t border-ink/10 bg-parchment-dim px-[6vw] py-16 text-center">
        <span className="font-body text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">{t('ctaEyebrow')}</span>
        <h2 className="mt-3 font-display text-[clamp(28px,4.5vw,44px)] font-black leading-[1.1]">{renderDuo(t('ctaTitle'))}</h2>
        <Link
          href={`/${slug}/sesiones`}
          className="mt-7 inline-block bg-clay px-7 py-4 font-body text-[11px] font-semibold uppercase tracking-[0.16em] text-parchment transition-colors hover:bg-wine"
        >
          {t('cta')} →
        </Link>
      </section>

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
