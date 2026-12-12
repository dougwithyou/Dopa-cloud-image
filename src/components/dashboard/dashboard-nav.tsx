"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { Logo } from "@/components/logo";
import {
  CalendarIcon,
  GridIcon,
  ImageIcon,
  LayersIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/icons";

type TabKey =
  | "calendar" | "requests" | "availability" | "locations"
  | "clients" | "contacts"
  | "projects" | "portfolio"
  | "pages"
  | "invoices" | "contracts" | "bookingOrders" | "storeOrders" | "store" | "extras" | "discounts" | "stats"
  | "plan" | "brand" | "bookingSettings" | "referrals" | "admin";

type SectionKey = "home" | "calendar" | "clients" | "galleries" | "website" | "sales" | "settings";

type Tab = { key: TabKey; href: string; also?: string[]; adminOnly?: boolean };

/**
 * El menú principal del panel: 7 secciones. Cada una agrupa sus pantallas
 * en pestañas. `also` son rutas que cuentan como esa pestaña (detalles,
 * editores, rutas antiguas).
 */
const SECTIONS: { key: SectionKey; Icon: (p: { className?: string }) => React.ReactNode; tabs: Tab[] }[] = [
  { key: "home", Icon: GridIcon, tabs: [] },
  {
    key: "calendar",
    Icon: CalendarIcon,
    tabs: [
      { key: "calendar", href: "/dashboard/bookings" },
      { key: "requests", href: "/dashboard/bookings/requests" },
      { key: "availability", href: "/dashboard/bookings/availability" },
      { key: "locations", href: "/dashboard/bookings/locations" },
    ],
  },
  {
    key: "clients",
    Icon: UsersIcon,
    tabs: [
      { key: "clients", href: "/dashboard/clients", also: ["/dashboard/bookings/customers"] },
      { key: "contacts", href: "/dashboard/contacts" },
    ],
  },
  {
    key: "galleries",
    Icon: ImageIcon,
    tabs: [
      { key: "projects", href: "/dashboard/projects" },
      { key: "portfolio", href: "/dashboard/bookings/portfolio" },
    ],
  },
  {
    key: "website",
    Icon: LayersIcon,
    tabs: [
      {
        key: "pages",
        href: "/dashboard/bookings/pages",
        also: ["/dashboard/bookings/home", "/dashboard/bookings/website", "/dashboard/bookings/landings"],
      },
    ],
  },
  {
    key: "sales",
    Icon: ReceiptIcon,
    tabs: [
      { key: "invoices", href: "/dashboard/bookings/invoices" },
      { key: "contracts", href: "/dashboard/bookings/contracts" },
      { key: "bookingOrders", href: "/dashboard/bookings/orders" },
      { key: "storeOrders", href: "/dashboard/orders" },
      { key: "store", href: "/dashboard/store" },
      { key: "extras", href: "/dashboard/bookings/extras" },
      { key: "discounts", href: "/dashboard/bookings/discounts" },
      { key: "stats", href: "/dashboard/bookings/stats" },
    ],
  },
  {
    key: "settings",
    Icon: SettingsIcon,
    tabs: [
      { key: "plan", href: "/dashboard/billing" },
      { key: "brand", href: "/dashboard/brand" },
      { key: "bookingSettings", href: "/dashboard/bookings/settings" },
      { key: "referrals", href: "/dashboard/referidos" },
      { key: "admin", href: "/dashboard/admin", adminOnly: true },
    ],
  },
];

/** Pantallas con su propia barra fija abajo (Guardar): ahí no va la barra del menú en el teléfono. */
const EDITORS = ["/dashboard/bookings/home", "/dashboard/bookings/website", "/dashboard/bookings/landings/"];

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

function locate(path: string): { section: SectionKey; tab?: TabKey } {
  if (path === "/dashboard") return { section: "home" };
  let best: { section: SectionKey; tab: TabKey; len: number } | null = null;
  for (const s of SECTIONS) {
    for (const tab of s.tabs) {
      for (const prefix of [tab.href, ...(tab.also ?? [])]) {
        if (under(path, prefix) && (!best || prefix.length > best.len)) best = { section: s.key, tab: tab.key, len: prefix.length };
      }
    }
  }
  return best ? { section: best.section, tab: best.tab } : { section: "home" };
}

function sectionHref(s: (typeof SECTIONS)[number]) {
  return s.tabs[0]?.href ?? "/dashboard";
}

export function DashboardNav() {
  const pathname = usePathname();
  const n = useI18n().t.dash.nav;
  const { section } = locate(pathname);
  const hideBottom = EDITORS.some((p) => pathname.startsWith(p));

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 px-4 py-6 lg:flex">
        <Link href="/dashboard" className="px-3">
          <Logo />
        </Link>
        <nav aria-label={n.label} className="flex flex-col gap-1">
          {SECTIONS.map((s) => (
            <Link
              key={s.key}
              href={sectionHref(s)}
              aria-current={section === s.key ? "page" : undefined}
              className="flex items-center gap-3 rounded-full px-3 py-2.5 text-[15px] text-neutral-600 transition hover:bg-white hover:text-neutral-950 aria-[current=page]:bg-neutral-950 aria-[current=page]:text-white"
            >
              <s.Icon className="h-[18px] w-[18px] shrink-0" />
              {n.sections[s.key].label}
            </Link>
          ))}
        </nav>
      </aside>

      {hideBottom ? null : (
        <nav
          aria-label={n.label}
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-black/5 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          {SECTIONS.map((s) => (
            <Link
              key={s.key}
              href={sectionHref(s)}
              aria-current={section === s.key ? "page" : undefined}
              className="group flex flex-col items-center gap-1 px-0.5 pt-2 pb-2.5 text-[10.5px] leading-none text-neutral-500 aria-[current=page]:font-semibold aria-[current=page]:text-neutral-950"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full transition group-aria-[current=page]:bg-dash-yellow">
                <s.Icon className="h-[19px] w-[19px]" />
              </span>
              <span className="max-w-full truncate">{n.sections[s.key].short}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

/** Pestañas de la sección actual (arriba del contenido). */
export function SectionTabs({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const n = useI18n().t.dash.nav;
  const { section, tab } = locate(pathname);
  const tabs = (SECTIONS.find((s) => s.key === section)?.tabs ?? []).filter((t) => !t.adminOnly || isAdmin);
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={n.sections[section].label} className="-mx-4 mb-8 overflow-x-auto px-4 [scrollbar-width:none]">
      <div className="flex w-max gap-1.5">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={tab === t.key ? "page" : undefined}
            className="rounded-full bg-[#e6e6ea] px-3.5 py-1.5 text-sm whitespace-nowrap text-neutral-600 transition hover:text-neutral-950 aria-[current=page]:bg-neutral-950 aria-[current=page]:text-white"
          >
            {n.tabs[t.key]}
          </Link>
        ))}
      </div>
    </nav>
  );
}
