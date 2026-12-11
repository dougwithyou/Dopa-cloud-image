"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";

const TABS = [
  { href: "/dashboard/bookings", key: "calendar" },
  { href: "/dashboard/bookings/customers", key: "customers" },
  { href: "/dashboard/bookings/invoices", key: "invoices" },
  { href: "/dashboard/bookings/orders", key: "orders" },
  { href: "/dashboard/bookings/contracts", key: "contracts" },
  { href: "/dashboard/bookings/requests", key: "requests" },
  { href: "/dashboard/bookings/pages", key: "pages" },
  { href: "/dashboard/bookings/portfolio", key: "portfolio" },
  { href: "/dashboard/bookings/extras", key: "extras" },
  { href: "/dashboard/bookings/discounts", key: "discounts" },
  { href: "/dashboard/bookings/availability", key: "availability" },
  { href: "/dashboard/bookings/locations", key: "locations" },
  { href: "/dashboard/bookings/stats", key: "stats" },
  { href: "/dashboard/bookings/settings", key: "settings" },
] as const;

const PAGE_EDITORS = ["/dashboard/bookings/home", "/dashboard/bookings/website", "/dashboard/bookings/landings"];

/** Pestañas del módulo de Reservas (en varias filas en el teléfono). */
export function BookingsNav() {
  const pathname = usePathname();
  const n = useI18n().t.bookings.nav;
  // El detalle de una reserva y la reserva manual cuentan como Calendario;
  // los editores de cada página (principal, bio-site, catálogo y reservas), como Páginas.
  const path = PAGE_EDITORS.some((p) => pathname.startsWith(p)) ? "/dashboard/bookings/pages" : pathname;
  const current =
    TABS.find((tab) => tab.href !== "/dashboard/bookings" && path.startsWith(tab.href))?.href ?? "/dashboard/bookings";
  return (
    <nav className="flex flex-wrap gap-1.5" aria-label={n.calendar}>
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={current === tab.href ? "page" : undefined}
          className="rounded-full bg-[#e6e6ea] px-3.5 py-1.5 text-sm whitespace-nowrap text-neutral-600 transition hover:text-neutral-950 aria-[current=page]:bg-neutral-950 aria-[current=page]:text-white"
        >
          {n[tab.key]}
        </Link>
      ))}
    </nav>
  );
}
