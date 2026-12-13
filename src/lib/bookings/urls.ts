import type { StudioLinks } from "@/lib/domains/urls";

// Direcciones públicas del módulo de Reservas, en la dirección del estudio
// ({slug}.hidopacloud.com o su dominio). El idioma lo elige el sitio según el
// dispositivo (sin prefijo /en o /es en la URL).

/** Landing pública de una sesión. */
export function landingUrl(links: StudioLinks, landingSlug: string): string {
  return links.landing(landingSlug);
}

/** Confirmación de una reserva (y oferta de extras después de pagar). */
export function bookingConfirmationUrl(links: StudioLinks, bookingId: string): string {
  return links.url(`/reserva/${bookingId}`);
}

/** Cuestionario después de reservar. */
export function bookingQuestionnaireUrl(links: StudioLinks, bookingId: string): string {
  return links.url(`/reserva/${bookingId}/cuestionario`);
}

export function bookingExtrasUrl(links: StudioLinks, bookingId: string): string {
  return links.url(`/reserva/${bookingId}/extras`);
}

/** Factura para ver y pagar. */
export function invoicePayUrl(links: StudioLinks, token: string): string {
  return links.url(`/factura/${token}`);
}
