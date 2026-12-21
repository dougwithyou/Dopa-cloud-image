// Parámetros de las sesiones de Stripe Checkout del módulo de Reservas.
// Funciones puras (se prueban con node --test).
import type Stripe from "stripe";
import type { BookingProductRow, InvoiceRow, LandingPageRow } from "../../types/database.ts";
import { paymentIntentData, sessionMetadata, type ChargeTarget } from "./charge.ts";
import { invoiceNumberLabel, lineTotalCents, productCopy, subtotalCents, type BookingQuote } from "./pricing.ts";

/** Vida mínima que permite Stripe (30 min): luego checkout.session.expired libera el horario. */
export const CHECKOUT_SESSION_TTL_SECONDS = 30 * 60;

/** Pide 3D Secure siempre que la tarjeta lo admita: el banco confirma al titular y la
 *  responsabilidad por fraude pasa al banco emisor. */
export const CARD_3DS: Stripe.Checkout.SessionCreateParams.PaymentMethodOptions = {
  card: { request_three_d_secure: "any" },
};

export type ExtraLine = { product: BookingProductRow; quantity: number; amountCents: number };

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 3)}...` : value;
}

function extraLineItems(lines: ExtraLine[], currency: string, locale: string): Stripe.Checkout.SessionCreateParams.LineItem[] {
  return lines.map((line) => {
    const copy = productCopy(line.product, locale);
    return {
      quantity: line.quantity,
      price_data: {
        currency,
        unit_amount: line.product.price_cents,
        product_data: {
          name: truncate(copy.name, 250),
          ...(copy.description ? { description: truncate(copy.description, 250) } : {}),
        },
      },
    };
  });
}

export function sessionLineName(page: Pick<LandingPageRow, "headline_en" | "headline_es">, locale: string): string {
  const headline = (locale === "es" ? page.headline_es : page.headline_en) || "";
  return truncate(headline.trim() || (locale === "es" ? "Sesión de fotos" : "Photo session"), 250);
}

export function bookingSessionParams(params: {
  target: ChargeTarget;
  bookingId: string;
  creatorId: string;
  locale: "en" | "es";
  customerEmail: string;
  page: Pick<LandingPageRow, "headline_en" | "headline_es" | "included_people" | "extra_person_price_cents">;
  /** "Jardín Botánico — sábado, 14 de noviembre, 2:00 p. m." */
  whenWhere: string;
  currency: string;
  quote: BookingQuote;
  extras: ExtraLine[];
  orderIds: string[];
  successUrl: string;
  cancelUrl: string;
  now?: number;
}): Stripe.Checkout.SessionCreateParams {
  const { quote, currency, locale } = params;
  const lines: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  // Stripe no acepta líneas de 0: una sesión 100 % gratis solo cobra lo demás.
  if (quote.sessionCents > 0) {
    lines.push({
      quantity: 1,
      price_data: {
        currency,
        unit_amount: quote.sessionCents,
        product_data: { name: sessionLineName(params.page, locale), description: truncate(params.whenWhere, 250) },
      },
    });
  }
  if (quote.extraPeopleCents > 0) {
    lines.push({
      quantity: quote.extraPeopleCount,
      price_data: {
        currency,
        unit_amount: params.page.extra_person_price_cents,
        product_data: {
          name:
            locale === "es"
              ? `Persona adicional (más de ${params.page.included_people})`
              : `Additional person (over ${params.page.included_people})`,
        },
      },
    });
  }
  lines.push(...extraLineItems(params.extras, currency, locale));

  const joined = params.orderIds.join(",");
  const metadata = sessionMetadata("booking", {
    bookingId: params.bookingId,
    creatorId: params.creatorId,
    locale,
    // Respaldo por si no se pudo guardar el id de la sesión en los extras.
    upsellOrderIds: joined.length <= 450 ? joined : null,
  });

  return {
    mode: "payment",
    locale,
    client_reference_id: params.bookingId,
    customer_email: params.customerEmail,
    line_items: lines,
    metadata,
    payment_method_options: CARD_3DS,
    payment_intent_data: paymentIntentData(params.target, quote.totalCents, {
      metadata: sessionMetadata("booking", { bookingId: params.bookingId }),
    }),
    success_url: `${params.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: params.cancelUrl,
    expires_at: Math.floor((params.now ?? Date.now()) / 1000) + CHECKOUT_SESSION_TTL_SECONDS,
  };
}

export function upsellSessionParams(params: {
  target: ChargeTarget;
  bookingId: string;
  creatorId: string;
  locale: "en" | "es";
  currency: string;
  extras: ExtraLine[];
  orderIds: string[];
  successUrl: string;
  cancelUrl: string;
}): Stripe.Checkout.SessionCreateParams {
  const total = params.extras.reduce((sum, l) => sum + l.amountCents, 0);
  const joined = params.orderIds.join(",");
  return {
    mode: "payment",
    locale: params.locale,
    client_reference_id: params.bookingId,
    line_items: extraLineItems(params.extras, params.currency, params.locale),
    metadata: sessionMetadata("booking_upsell", {
      bookingId: params.bookingId,
      creatorId: params.creatorId,
      locale: params.locale,
      upsellOrderIds: joined.length <= 450 ? joined : null,
    }),
    payment_method_options: CARD_3DS,
    payment_intent_data: paymentIntentData(params.target, total, {
      metadata: sessionMetadata("booking_upsell", { bookingId: params.bookingId }),
    }),
    success_url: `${params.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: params.cancelUrl,
  };
}

export function invoiceSessionParams(params: {
  target: ChargeTarget;
  invoice: Pick<
    InvoiceRow,
    "id" | "creator_id" | "number" | "title" | "items" | "discount_cents" | "total_cents" | "currency" | "locale" | "client_email" | "booking_id"
  >;
  payUrl: string;
}): Stripe.Checkout.SessionCreateParams {
  const { invoice } = params;
  const es = invoice.locale === "es";
  const label = `${es ? "Factura" : "Invoice"} ${invoiceNumberLabel(invoice.number)} — ${invoice.title}`;
  const hasDiscount = invoice.discount_cents > 0 && subtotalCents(invoice.items) > invoice.total_cents;
  // Con descuento se cobra una sola línea por el total (Stripe no tiene líneas negativas).
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = hasDiscount
    ? [
        {
          quantity: 1,
          price_data: {
            currency: invoice.currency,
            unit_amount: invoice.total_cents,
            product_data: {
              name: truncate(label, 250),
              description: truncate(
                invoice.items.map((i) => (i.quantity > 1 ? `${i.description} × ${i.quantity}` : i.description)).join(", ") || label,
                250,
              ),
            },
          },
        },
      ]
    : invoice.items
        .filter((i) => lineTotalCents(i) > 0)
        .map((i) => ({
          quantity: i.quantity,
          price_data: { currency: invoice.currency, unit_amount: i.unit_cents, product_data: { name: truncate(i.description, 250) } },
        }));
  return {
    mode: "payment",
    locale: invoice.locale,
    customer_email: invoice.client_email,
    client_reference_id: invoice.id,
    line_items: lineItems,
    metadata: sessionMetadata("invoice", {
      invoiceId: invoice.id,
      creatorId: invoice.creator_id,
      bookingId: invoice.booking_id,
    }),
    payment_method_options: CARD_3DS,
    payment_intent_data: paymentIntentData(params.target, invoice.total_cents, {
      description: label,
      metadata: sessionMetadata("invoice", { invoiceId: invoice.id }),
    }),
    success_url: `${params.payUrl}?paid=1`,
    cancel_url: params.payUrl,
  };
}
