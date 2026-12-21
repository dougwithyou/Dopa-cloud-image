"use client";

import { useEffect, useState } from "react";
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
  | "plan" | "brand" | "bookingSettings" | "referrals" | "security" | "admin";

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
      { key: "security", href: "/dashboard/security" },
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
  const keyboardOpen = useKeyboardOpen();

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
        // Barra flotante en forma de píldora: separada de los bordes y de las
        // curvas del iPhone (safe-area), translúcida con desenfoque. Se esconde
        // mientras el teclado está abierto.
        <nav
          aria-label={n.label}
          data-keyboard={keyboardOpen ? "open" : undefined}
          style={{ left: "max(12px, env(safe-area-inset-left))", right: "max(12px, env(safe-area-inset-right))", bottom: "var(--nav-bottom)" }}
          className="dash-tabbar fixed z-40 mx-auto grid h-16 max-w-[480px] grid-cols-7 rounded-full border border-black/[.06] p-1.5 shadow-[0_10px_30px_-8px_rgba(17,17,20,.22),0_2px_6px_rgba(17,17,20,.08)] transition-[transform,opacity] duration-200 data-[keyboard=open]:pointer-events-none data-[keyboard=open]:translate-y-[calc(100%+var(--nav-bottom))] data-[keyboard=open]:opacity-0 motion-reduce:transition-none lg:hidden"
        >
          {SECTIONS.map((s) => (
            <Link
              key={s.key}
              href={sectionHref(s)}
              aria-current={section === s.key ? "page" : undefined}
              className="group flex h-[52px] min-w-0 flex-col items-center justify-center gap-[3px] rounded-[26px] text-[10px] leading-[12px] font-medium text-[#5f5f66] transition-[background-color,color,transform] duration-150 hover:bg-black/[.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#55aef0] active:scale-[.94] active:bg-black/[.06] aria-[current=page]:font-semibold aria-[current=page]:text-[#0a0a0a] motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-[14px] transition-colors duration-150 group-aria-[current=page]:bg-dash-yellow">
                <s.Icon className="h-5 w-5" />
              </span>
              <span className="max-w-full truncate px-0.5">{n.sections[s.key].short}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

/** ¿Hay un campo de texto con el foco? (en el teléfono abre el teclado) */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const typing = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.isContentEditable || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
      if (!(el instanceof HTMLInputElement)) return false;
      return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"].includes(el.type);
    };
    const onIn = (e: FocusEvent) => setOpen(typing(e.target));
    const onOut = (e: FocusEvent) => setOpen(typing(e.relatedTarget));
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);
  return open;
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
