import "server-only";
import { Resend } from "resend";
import { APP_NAME } from "@/lib/env";
import { creatorEmail } from "@/lib/billing";
import type {
  AvailabilitySlotRow,
  BookingLocale,
  BookingRow,
  CreatorRow,
  CustomerRow,
  InvoiceRow,
  LandingPageRow,
  LocationRow,
} from "@/types/database";
import { escapeHtml } from "./layout";
import { resolveLocale, withStudioTimeZone } from "./format";
import {
  type BookingEmailExtra,
  type EmailContent,
  buildAbandonedCartEmail,
  buildAdminBookingNotificationEmail,
  buildAdminInvoicePaidEmail,
  buildAdminFormResponseEmail,
  buildAdminSessionRequestEmail,
  buildBookingCancellationEmail,
  buildBookingConfirmationEmail,
  buildBookingRescheduledEmail,
  buildContractSignedNotificationEmail,
  buildInvoiceEmail,
  buildInvoicePaidEmail,
  buildSessionRequestAckEmail,
} from "./templates";

// Correos del módulo de Reservas. Salen del remitente de la plataforma
// (EMAIL_FROM) con el nombre del estudio y su correo de respuesta. Nunca lanzan:
// una reserva pagada se confirma aunque el correo falle.

type Studio = Pick<CreatorRow, "id" | "user_id" | "business_name" | "timezone" | "booking_reply_to_email" | "booking_notification_email"> &
  Partial<Pick<CreatorRow, "brand_logo_url" | "brand_logo_dark_url">>;

let resendClient: Resend | null = null;
function resend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  resendClient ??= new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

/** "Estudio X <reservas@...>": nombre del estudio con la dirección de la plataforma. */
function fromFor(studio: Studio): string {
  const platform = process.env.EMAIL_FROM || `${APP_NAME} <hola@cloud.hidopastudio.com>`;
  const address = platform.match(/<([^>]+)>/)?.[1] ?? platform;
  const name = studio.business_name.replace(/["<>\r\n]/g, "").trim() || APP_NAME;
  return `"${name}" <${address}>`;
}

/** Encabezado (sobre fondo oscuro): el logo del estudio si lo subió, o su nombre. */
function studioHeaderHtml(studio: Studio, name: string): string {
  // El logo para fondos oscuros va directo; el de fondos claros, sobre una placa blanca.
  const dark = studio.brand_logo_dark_url;
  if (dark && /^https:\/\//.test(dark)) {
    return `<img src="${escapeHtml(dark)}" alt="${escapeHtml(name)}" height="40" style="display:block;height:40px;max-width:220px;width:auto;border:0;" />`;
  }
  const logo = studio.brand_logo_url;
  if (logo && /^https:\/\//.test(logo)) {
    return `<span style="display:inline-block;background:#ffffff;border-radius:6px;padding:6px 10px;"><img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" height="36" style="display:block;height:36px;max-width:200px;width:auto;border:0;" /></span>`;
  }
  return `<span style="color:#ffffff;font-size:18px;letter-spacing:0.04em;font-weight:bold;">${escapeHtml(name)}</span>`;
}

function brand(content: EmailContent, studio: Studio): EmailContent {
  const name = studio.business_name.trim() || APP_NAME;
  return {
    subject: content.subject.replaceAll("{{STUDIO}}", name),
    text: content.text.replaceAll("{{STUDIO}}", name),
    html: content.html.replaceAll("{{STUDIO_HEADER}}", studioHeaderHtml(studio, name)).replaceAll("{{STUDIO}}", escapeHtml(name)),
  };
}

async function sendSafe(studio: Studio, to: string | null | undefined, build: () => EmailContent): Promise<boolean> {
  if (!to) return false;
  const client = resend();
  if (!client) {
    console.error("[bookings/email] RESEND_API_KEY no está configurada; no se envía", { to });
    return false;
  }
  try {
    const content = brand(withStudioTimeZone(studio.timezone, build), studio);
    const { error } = await client.emails.send({
      from: fromFor(studio),
      to,
      subject: content.subject,
      html: content.html,
      text: content.text,
      ...(studio.booking_reply_to_email ? { replyTo: studio.booking_reply_to_email } : {}),
    });
    if (error) {
      console.error("[bookings/email] Resend devolvió un error", { to, error });
      return false;
    }
    return true;
  } catch (err) {
    console.error("[bookings/email] fallo al enviar", { to, err });
    return false;
  }
}

/** Correo del estudio para avisos internos (nueva reserva, factura pagada...). */
async function studioInbox(studio: Studio): Promise<string | null> {
  if (studio.booking_notification_email) return studio.booking_notification_email;
  return creatorEmail(studio as CreatorRow).catch(() => null);
}

export async function sendBookingConfirmedEmails(params: {
  studio: Studio;
  booking: BookingRow;
  customer: CustomerRow;
  landingPage: LandingPageRow;
  location: LocationRow | null;
  slot: AvailabilitySlotRow | null;
  locale: BookingLocale;
  extras: BookingEmailExtra[];
  /** Enlace al cuestionario (si el estudio lo tiene activo). */
  questionnaireUrl?: string;
}): Promise<void> {
  const { studio, customer, locale, questionnaireUrl, ...rest } = params;
  const ctx = { ...rest, client: customer };
  await sendSafe(studio, customer.email, () =>
    buildBookingConfirmationEmail({ ...ctx, questionnaireUrl, locale: resolveLocale(locale) }),
  );
  await sendSafe(studio, await studioInbox(studio), () => buildAdminBookingNotificationEmail(ctx));
}

export async function sendBookingCancellationEmail(params: {
  studio: Studio;
  customer: CustomerRow;
  landingPage: LandingPageRow | null;
  location: LocationRow | null;
  slot: AvailabilitySlotRow | null;
  locale: BookingLocale;
  refund: { amountCents: number; currency: string } | null;
}): Promise<boolean> {
  const { studio, customer, locale, ...rest } = params;
  return sendSafe(studio, customer.email, () =>
    buildBookingCancellationEmail({ ...rest, client: customer, locale: resolveLocale(locale) }),
  );
}

export async function sendBookingRescheduledEmail(params: {
  studio: Studio;
  to: string;
  clientName: string | null;
  location: LocationRow | null;
  slot: AvailabilitySlotRow;
  previousSlot: AvailabilitySlotRow | null;
  locale: BookingLocale;
}): Promise<boolean> {
  const { studio, to, locale, ...rest } = params;
  return sendSafe(studio, to, () => buildBookingRescheduledEmail({ ...rest, locale: resolveLocale(locale) }));
}

export async function sendAbandonedCartEmail(params: {
  studio: Studio;
  to: string;
  clientName: string | null;
  landingPage: LandingPageRow;
  location: LocationRow | null;
  slot: AvailabilitySlotRow | null;
  locale: BookingLocale;
  bookUrl: string;
  discountCode: string | null;
}): Promise<boolean> {
  const { studio, to, locale, ...rest } = params;
  return sendSafe(studio, to, () => buildAbandonedCartEmail({ ...rest, locale: resolveLocale(locale) }));
}

export async function sendInvoiceEmail(params: {
  studio: Studio;
  invoice: InvoiceRow;
  location: LocationRow | null;
  slot: AvailabilitySlotRow | null;
  payUrl: string;
}): Promise<boolean> {
  const { studio, ...rest } = params;
  return sendSafe(studio, rest.invoice.client_email, () => buildInvoiceEmail(rest));
}

export async function sendInvoicePaidEmails(params: {
  studio: Studio;
  invoice: InvoiceRow;
  location: LocationRow | null;
  slot: AvailabilitySlotRow | null;
}): Promise<void> {
  const { studio, ...rest } = params;
  await sendSafe(studio, rest.invoice.client_email, () => buildInvoicePaidEmail(rest));
  await sendSafe(studio, await studioInbox(studio), () => buildAdminInvoicePaidEmail(rest));
}

export async function sendSessionRequestEmails(params: {
  studio: Studio;
  sessionType: string;
  preferredDate: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  locale: BookingLocale;
}): Promise<void> {
  const { studio, ...rest } = params;
  await sendSafe(studio, await studioInbox(studio), () => buildAdminSessionRequestEmail(rest));
  await sendSafe(studio, rest.email, () => buildSessionRequestAckEmail({ ...rest, locale: resolveLocale(rest.locale) }));
}


/** Aviso al estudio cuando un cliente firma un contrato. */
export async function sendContractSignedEmail(params: {
  studio: Studio;
  contractTitle: string;
  signerName: string;
  clientEmail: string | null;
  signedAtIso: string;
  pdfUrl: string | null;
}): Promise<void> {
  const { studio, ...rest } = params;
  await sendSafe(studio, await studioInbox(studio), () => buildContractSignedNotificationEmail(rest));
}

/**
 * Aviso al estudio de un mensaje de contacto o un cuestionario respondido.
 * El "responder" del correo va directo al cliente.
 */
export async function sendFormResponseEmail(params: {
  studio: Studio;
  kind: "contact" | "questionnaire";
  source: "website" | "bio" | "booking";
  name: string | null;
  email: string;
  phone: string | null;
  message: string | null;
  answers: { q: string; a: string }[];
  locale: BookingLocale;
}): Promise<boolean> {
  const { studio, ...rest } = params;
  // El estudio responde al cliente con "Responder".
  const withReply: Studio = { ...studio, booking_reply_to_email: rest.email };
  return sendSafe(withReply, await studioInbox(studio), () =>
    buildAdminFormResponseEmail({ ...rest, locale: resolveLocale(rest.locale) }),
  );
}
