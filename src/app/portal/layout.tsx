import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { LanguageSwitch } from "@/components/language-switch";
import { StudioBrand } from "@/components/studio-brand";
import { portalBrand } from "@/lib/portal-brand";
import { initialIcon, studioIcons } from "@/lib/studio-meta";
import { getI18n } from "@/i18n/server";

// Lo ve el cliente final: título e ícono con la marca de su fotógrafo, nunca
// la de la plataforma.
export async function generateMetadata(): Promise<Metadata> {
  const [brand, { t }] = await Promise.all([portalBrand(), getI18n()]);
  return {
    title: brand ? { default: brand.name, template: `%s · ${brand.name}` } : { default: t.portal.yourGalleries, template: "%s" },
    icons: brand ? studioIcons(brand) : { icon: initialIcon(""), apple: initialIcon("") },
  };
}

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/portal");
  const [{ t }, brand] = await Promise.all([getI18n(), portalBrand()]);
  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/portal" className="min-w-0 truncate">
            {brand ? <StudioBrand brand={brand} size="sm" /> : <span className="text-lg font-bold tracking-tight">{t.portal.yourGalleries}</span>}
          </Link>
          <div className="flex shrink-0 items-center gap-4">
            <LanguageSwitch className="text-neutral-500" />
            <form action="/auth/signout" method="post">
              <button className="text-sm text-neutral-500 hover:text-neutral-900">{t.portal.signOut}</button>
            </form>
          </div>
        </div>
      </header>
      {/* Cada página define su ancho: la lista es estrecha, las plantillas ocupan más. */}
      <main>{children}</main>
    </div>
  );
}
