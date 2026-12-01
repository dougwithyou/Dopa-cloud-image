// Tipos usados por los componentes públicos traídos de Dopa Booking, mapeados
// al esquema del SaaS (src/types/database.ts).
import type {
  AvailabilitySlotRow,
  BookingProductRow,
  DiscountCodeRow,
  LandingPageRow,
  LocationRow,
} from "@/types/database";
export type { LandingPageSectionKey } from "@/lib/landing/sections";

export type Locale = "en" | "es";
export type AppLocale = Locale;
export type FocalPoint = { x: number; y: number };
export type Location = LocationRow;
export type Product = BookingProductRow;
export type AvailabilitySlot = AvailabilitySlotRow;
export type DiscountCode = DiscountCodeRow;
export type DiscountType = DiscountCodeRow["type"];
export type LandingPage = LandingPageRow;
export type PublicSlot = { id: string; location_id: string; start_time: string; end_time: string; available: boolean };
