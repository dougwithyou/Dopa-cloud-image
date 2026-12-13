import "server-only";
import type { BookingLocale, BookingRow } from "@/types/database";
import { sendBookingConfirmedEmails } from "@/lib/bookings/email/send";
import { studioLinks } from "@/lib/domains/urls";
import { bookingQuestionnaireUrl } from "@/lib/bookings/urls";
import {
  asLocale,
  fetchCreator,
  fetchCustomer,
  fetchLandingPage,
  fetchLocation,
  fetchPaidExtras,
  fetchSlot,
  type AdminDb,
} from "@/lib/bookings/server";

/**
 * Correos de una reserva recién confirmada (cliente + estudio). Va después de
 * marcar pagados los extras, para que el correo los incluya. Nunca lanza.
 */
export async function notifyBookingConfirmed(db: AdminDb, booking: BookingRow, locale?: BookingLocale): Promise<void> {
  try {
    // Idioma del cliente para los recordatorios por SMS.
    if (locale && !booking.locale) {
      const { error } = await db.from("bookings").update({ locale }).eq("id", booking.id).is("locale", null);
      if (error) console.error("[bookings] guardar idioma", error);
    }
    const [studio, customer, landingPage, location, slot] = await Promise.all([
      fetchCreator(db, booking.creator_id),
      booking.customer_id ? fetchCustomer(db, booking.customer_id) : null,
      booking.landing_page_id ? fetchLandingPage(db, booking.landing_page_id) : null,
      booking.location_id ? fetchLocation(db, booking.location_id) : null,
      booking.slot_id ? fetchSlot(db, booking.slot_id) : null,
    ]);
    if (!studio || !customer || !landingPage) {
      console.error("[bookings] sin correos: falta estudio, cliente o landing", { bookingId: booking.id });
      return;
    }
    const lang = locale ?? asLocale(studio.locale);
    const questionnaireUrl = studio.questionnaire_enabled
      ? bookingQuestionnaireUrl(await studioLinks(studio), booking.id)
      : undefined;
    await sendBookingConfirmedEmails({
      questionnaireUrl,
      studio,
      booking,
      customer,
      landingPage,
      location,
      slot,
      locale: lang,
      extras: await fetchPaidExtras(db, booking.id, lang),
    });
  } catch (err) {
    console.error("[bookings] fallo al enviar los correos de confirmación", { bookingId: booking.id, err });
  }
}
