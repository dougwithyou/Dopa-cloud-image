import Link from "next/link";
import { dashFont } from "@/lib/fonts";
import { Logo } from "@/components/logo";
import { LanguageSwitch } from "@/components/language-switch";
import { SquiggleLine } from "@/components/landing/visuals";
import { getI18n } from "@/i18n/server";
import type { Metadata } from "next";
import { platformMetadata, studioIcons } from "@/lib/studio-meta";
import { getHostStudio } from "@/lib/domains/request";
import { StudioBrand } from "@/components/studio-brand";

// En la dirección de un estudio, la pestaña y el encabezado son del estudio.
export async function generateMetadata(): Promise<Metadata> {
  const studio = await getHostStudio();
  if (!studio) return platformMetadata;
  return { title: { default: studio.name, template: `%s · ${studio.name}` }, icons: studioIcons({ name: studio.name, logoUrl: studio.logoUrl }) };
}

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const [{ t }, studio] = await Promise.all([getI18n(), getHostStudio()]);
  return (
    <main className={`dash ${dashFont.variable} relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-10`}>
      <SquiggleLine className="pointer-events-none absolute -top-10 -right-40 w-[640px] text-white" />
      <Link href="/" className="relative mb-8">
        {studio ? <StudioBrand brand={{ name: studio.name, logoUrl: studio.logoUrl }} size="lg" /> : <Logo />}
      </Link>
      <div className="card relative w-full max-w-sm p-6 sm:p-8">{children}</div>
      <LanguageSwitch className="relative mt-6 text-neutral-600" />
      <p className="relative mt-4 flex gap-4 text-xs text-neutral-500">
        <Link href="/terminos" className="hover:text-neutral-900">
          {t.legal.termsShort}
        </Link>
        <Link href="/privacidad" className="hover:text-neutral-900">
          {t.legal.privacyShort}
        </Link>
      </p>
    </main>
  );
}
