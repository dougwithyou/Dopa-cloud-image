import Link from "next/link";
import { dashFont } from "@/lib/fonts";
import { requireCreator } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { DashboardNav, SectionTabs } from "@/components/dashboard/dashboard-nav";
import { SubscriptionBanner } from "@/components/subscription-banner";
import { InstallApp } from "@/components/dashboard/install-app";
import { ChartIcon, LogOutIcon } from "@/components/icons";
import { LanguageSwitch } from "@/components/language-switch";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n } from "@/i18n/server";
import { isPlatformAdmin } from "@/lib/admin/data";
import { platformMetadata } from "@/lib/studio-meta";

export const metadata = platformMetadata;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { creator, user } = await requireCreator();
  const [{ t, locale }, isAdmin] = await Promise.all([getI18n(), isPlatformAdmin(user.id)]);
  // Los correos al fotógrafo salen en el idioma con el que usa el panel.
  if (creator.locale !== locale) {
    await createAdminClient().from("creators").update({ locale }).eq("id", creator.id);
  }
  return (
    <div className={`dash ${dashFont.variable} min-h-dvh lg:flex`}>
      <DashboardNav />
      <div className="min-w-0 flex-1">
        <SubscriptionBanner creator={creator} />
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-4 sm:pt-6">
          <Link href="/dashboard" className="lg:invisible">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <span className="mr-1 text-neutral-600">
              <LanguageSwitch />
            </span>
            {isAdmin ? (
              <Link
                href="/dashboard/admin"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-dash-yellow transition hover:bg-neutral-950 hover:text-white"
                title={t.admin.link}
                aria-label={t.admin.link}
              >
                <ChartIcon className="h-[18px] w-[18px]" />
              </Link>
            ) : null}
            <form action="/auth/signout" method="post">
              <button
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white transition hover:bg-neutral-950 hover:text-white"
                title={t.dash.signOut}
                aria-label={t.dash.signOut}
              >
                <LogOutIcon className="h-[18px] w-[18px]" />
              </button>
            </form>
            <Link
              href="/dashboard/brand"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-950 text-sm font-semibold text-white"
              title={creator.business_name}
              aria-label={t.account.brand.title}
            >
              {creator.business_name.slice(0, 1).toUpperCase()}
            </Link>
          </div>
        </header>
        <InstallApp />
        <main className="mx-auto max-w-6xl px-4 pt-6 pb-[var(--nav-space)] sm:pt-8 lg:pb-16">
          <SectionTabs isAdmin={isAdmin} />
          {children}
        </main>
      </div>
    </div>
  );
}
