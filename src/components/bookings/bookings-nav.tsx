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
  { href: "/dashboard/bookings/home", key: "home" },
  { href: "/dashboard/bookings/website", key: "website" },
  { href: "/dashboard/bookings/portfolio", key: "portfolio" },
  { href: "/dashboard/bookings/landings", key: "landings" },
  { href: "/dashboard/bookings/extras", key: "extras" },
  { href: "/dashboard/bookings/discounts", key: "discounts" },
  { href: "/dashboard/bookings/availability", key: "availability" },
  { href: "/dashboard/bookings/locations", key: "locations" },
  { href: "/dashboard/bookings/stats", key: "stats" },
  { href: "/dashboard/bookings/settings", key: "settings" },
] as const;

/** Pestañas del módulo de Reservas (en varias filas en el teléfono). */
export function BookingsNav() {
  const pathname = usePathname();
  const n = useI18n().t.bookings.nav;
  // El detalle de una reserva y la reserva manual cuentan como Calendario.
  const current =
    TABS.find((tab) => tab.href !== "/dashboard/bookings" && pathname.startsWith(tab.href))?.href ?? "/dashboard/bookings";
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
