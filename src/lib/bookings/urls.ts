import { appUrl } from "@/lib/env";

// Direcciones públicas del módulo de Reservas. El idioma lo elige el sitio según
// el dispositivo (sin prefijo /en o /es en la URL).

/** Landing pública de una sesión: /{estudio}/{landing}. */
export function landingUrl(studioSlug: string | null, landingSlug: string): string {
  return appUrl(`/${studioSlug ?? "_"}/${landingSlug}`);
}

/** Confirmación de una reserva (y oferta de extras después de pagar). */
export function bookingConfirmationUrl(bookingId: string): string {
  return appUrl(`/reserva/${bookingId}`);
}

export function bookingExtrasUrl(bookingId: string): string {
  return appUrl(`/reserva/${bookingId}/extras`);
}

/** Factura para ver y pagar. */
export function invoicePayUrl(token: string): string {
  return appUrl(`/factura/${token}`);
}
