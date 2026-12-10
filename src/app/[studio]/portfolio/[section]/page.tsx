import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from '@/i18n/server';
import { PortfolioView, loadPortfolioPage, portfolioMetadata } from '@/components/public/portfolio/PortfolioView';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ studio: string; section: string }> };

async function load(params: Params['params']) {
  const { studio: slug, section } = await params;
  const data = await loadPortfolioPage(slug);
  const active = data?.sections.find((s) => s.slug === section) ?? null;
  return data && active ? { ...data, slug, active } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  return portfolioMetadata({ ...data, section: data.active, loc: await getLocale() });
}

/** Una carpeta del portafolio (/portfolio/bodas). */
export default async function PortfolioSectionPage({ params }: Params) {
  const data = await load(params);
  if (!data) notFound();
  return <PortfolioView {...data} loc={await getLocale()} />;
}
