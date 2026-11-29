// Cálculos del módulo de Reservas. Funciones puras, en centavos, sin
// dependencias (se prueban con node --test). Traídas de Dopa Booking.
import type { BookingProductRow, DiscountCodeRow, InvoiceItem, LandingPageRow } from "../../types/database.ts";

// ---------------------------------------------------------------------------
// Códigos de descuento
// ---------------------------------------------------------------------------

export type DiscountLike = Pick<DiscountCodeRow, "type" | "value" | "currency">;

export function isDiscountUsable(
  code: Pick<DiscountCodeRow, "is_active" | "expires_at" | "max_uses" | "times_used">,
  at: number = Date.now(),
): boolean {
  if (!code.is_active) return false;
  if (code.expires_at && Date.parse(code.expires_at) <= at) return false;
  if (code.max_uses !== null && code.times_used >= code.max_uses) return false;
  return true;
}

/** Aplica el descuento a un monto en centavos. Nunca devuelve negativo. */
export function applyDiscount(baseCents: number, code: DiscountLike | null): number {
  const base = Math.max(0, Math.round(baseCents));
  if (!code) return base;
  if (code.type === "percent") {
    const pct = Math.min(100, Math.max(0, Number(code.value)));
    return Math.max(0, base - Math.round((base * pct) / 100));
  }
  return Math.max(0, base - Math.max(0, Math.round(Number(code.value))));
}

/** "15%" o "$20" (para el ticket de la landing). */
export function formatDiscountValue(code: DiscountLike): string {
  if (code.type === "percent") return `${code.value}%`;
  const amount = Number(code.value) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: (code.currency || "usd").toUpperCase(),
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Número de personas
// ---------------------------------------------------------------------------

export type PartySizeRule = Pick<LandingPageRow, "included_people" | "extra_person_price_cents" | "max_people">;

/** Personas por encima de las incluidas en el precio. */
export function extraPeople(partySize: number, rule: PartySizeRule): number {
  return Math.max(0, partySize - rule.included_people);
}

/** Recargo por personas adicionales (0 si no se pasa de las incluidas). */
export function extraPeopleCents(partySize: number, rule: PartySizeRule): number {
  return extraPeople(partySize, rule) * Math.max(0, rule.extra_person_price_cents);
}

// ---------------------------------------------------------------------------
// Total de una reserva
// ---------------------------------------------------------------------------

export type BookingQuote = {
  /** Sesión con descuento (el descuento solo aplica a la sesión). */
  sessionCents: number;
  extraPeopleCount: number;
  extraPeopleCents: number;
  /** Lo que cuesta la reserva: sesión + personas adicionales. */
  bookingCents: number;
  extrasCents: number;
  totalCents: number;
};

export function quoteBooking(params: {
  basePriceCents: number;
  discount: DiscountLike | null;
  partySize: number;
  rule: PartySizeRule;
  extrasCents?: number;
}): BookingQuote {
  const sessionCents = applyDiscount(params.basePriceCents, params.discount);
  const count = extraPeople(params.partySize, params.rule);
  const peopleCents = extraPeopleCents(params.partySize, params.rule);
  const extrasCents = Math.max(0, Math.round(params.extrasCents ?? 0));
  const bookingCents = sessionCents + peopleCents;
  return {
    sessionCents,
    extraPeopleCount: count,
    extraPeopleCents: peopleCents,
    bookingCents,
    extrasCents,
    totalCents: bookingCents + extrasCents,
  };
}

/** Comisión de la plataforma en centavos (redondeada hacia abajo, nunca más que el total). */
export function platformFeeCents(totalCents: number, feePercent: number): number {
  const pct = Math.min(30, Math.max(0, Number(feePercent) || 0));
  return Math.min(totalCents, Math.max(0, Math.floor((totalCents * pct) / 100)));
}

// ---------------------------------------------------------------------------
// Extras (productos)
// ---------------------------------------------------------------------------

/** Nombre/descripción según idioma (español cae al inglés si está vacío). */
export function productCopy(
  product: Pick<BookingProductRow, "name" | "description" | "name_es" | "description_es">,
  locale: string,
): { name: string; description: string | null } {
  if (locale === "es") {
    return {
      name: product.name_es?.trim() || product.name,
      description: product.description_es?.trim() || product.description,
    };
  }
  return { name: product.name, description: product.description };
}

// ---------------------------------------------------------------------------
// Facturas
// ---------------------------------------------------------------------------

export const MAX_INVOICE_ITEMS = 30;

/** "#0042" */
export function invoiceNumberLabel(number: number): string {
  return `#${String(number).padStart(4, "0")}`;
}

export function lineTotalCents(item: InvoiceItem): number {
  return Math.max(0, Math.round(item.quantity)) * Math.max(0, Math.round(item.unit_cents));
}

export function subtotalCents(items: InvoiceItem[]): number {
  return items.reduce((sum, item) => sum + lineTotalCents(item), 0);
}

/** Subtotal menos descuento, nunca negativo. */
export function invoiceTotalCents(items: InvoiceItem[], discountCents: number): number {
  return Math.max(0, subtotalCents(items) - Math.max(0, Math.round(discountCents)));
}

/** Quita líneas vacías y normaliza números. */
export function cleanItems(items: InvoiceItem[]): InvoiceItem[] {
  return items
    .map((item) => ({
      description: item.description.trim(),
      quantity: Math.max(1, Math.round(item.quantity) || 1),
      unit_cents: Math.max(0, Math.round(item.unit_cents) || 0),
    }))
    .filter((item) => item.description !== "");
}
