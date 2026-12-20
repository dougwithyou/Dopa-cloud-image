import Link from "next/link";
import { dashFont } from "@/lib/fonts";
import { Logo } from "@/components/logo";
import { LanguageSwitch } from "@/components/language-switch";
import { getI18n } from "@/i18n/server";
import { platformMetadata } from "@/lib/studio-meta";

export const metadata = platformMetadata;

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <main className={`dash ${dashFont.variable} min-h-dvh px-4 pt-6 pb-16 sm:px-6`}>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 pb-10 sm:pb-14">
        <Link href="/" aria-label={t.legal.back}>
          <Logo />
        </Link>
        <LanguageSwitch localizedUrls className="text-neutral-600" />
      </div>
      {children}
    </main>
  );
}
