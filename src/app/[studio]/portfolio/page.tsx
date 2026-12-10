import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from '@/i18n/server';
import { PortfolioView, loadPortfolioPage, portfolioMetadata } from '@/components/public/portfolio/PortfolioView';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ studio: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).studio;
  const data = await loadPortfolioPage(slug);
  if (!data) return {};
  return portfolioMetadata({ ...data, slug, loc: await getLocale() });
}

/** Portafolio público del estudio ({dirección}.hidopacloud.com/portfolio). */
export default async function PortfolioPage({ params }: Params) {
  const slug = (await params).studio;
  const data = await loadPortfolioPage(slug);
  if (!data) notFound();
  return <PortfolioView {...data} slug={slug} loc={await getLocale()} active={null} />;
}
