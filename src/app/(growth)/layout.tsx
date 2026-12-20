import Link from "next/link";
import { dashFont } from "@/lib/fonts";
import { Logo } from "@/components/logo";
import { LanguageSwitch } from "@/components/language-switch";
import { SquiggleLine } from "@/components/landing/visuals";
import { getI18n } from "@/i18n/server";
import { localizedPath } from "@/lib/seo";
import { platformMetadata } from "@/lib/studio-meta";

export const metadata = platformMetadata;

/** Páginas públicas del programa de crecimiento: lista de espera y embajadores. */
export default async function GrowthLayout({ children }: { children: React.ReactNode }) {
  const { t, locale } = await getI18n();
  return (
    <main className={`dash ${dashFont.variable} relative flex min-h-dvh flex-col items-center overflow-hidden px-4 py-10`}>
      <SquiggleLine className="pointer-events-none absolute -top-10 -right-40 w-[640px] text-white" />
      <Link href={localizedPath("/", locale)} className="relative mb-8">
        <Logo />
      </Link>
      <div className="relative w-full max-w-2xl">{children}</div>
      <LanguageSwitch localizedUrls className="relative mt-8 text-neutral-600" />
      <p className="relative mt-4 flex gap-4 text-xs text-neutral-500">
        <Link href={localizedPath("/terminos", locale)} className="hover:text-neutral-900">
          {t.legal.termsShort}
        </Link>
        <Link href={localizedPath("/privacidad", locale)} className="hover:text-neutral-900">
          {t.legal.privacyShort}
        </Link>
      </p>
    </main>
  );
}
