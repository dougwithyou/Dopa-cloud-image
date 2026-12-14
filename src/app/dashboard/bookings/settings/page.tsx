import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { studioRootDomain } from "@/lib/domains/urls";
import { refreshConnectStatus } from "@/lib/connect";
import { safeTimeZone } from "@/lib/bookings/time";
import { BookingSettingsForm } from "@/components/bookings/settings-form";
import { CheckIcon } from "@/components/icons";
import { ProviderSignatureCard } from "@/components/bookings/provider-signature-card";
import { FormsSettingsCard } from "@/components/bookings/forms-settings";
import { parseQuestions, defaultQuestions } from "@/lib/forms/questionnaire";
import { SmsSettingsCard } from "@/components/bookings/sms-settings";
import { smsConfigured } from "@/lib/sms/twilio";
import { limitsFor } from "@/lib/plans";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.settings.meta };
}

export default async function BookingSettingsPage({ searchParams }: { searchParams: Promise<{ connect?: string }> }) {
  const { creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const s = t.bookings.settings;
  const { connect } = await searchParams;

  // Estado de Stripe al día (por si terminó el registro en otra pestaña).
  let ready = creator.connect_payouts_enabled;
  if (creator.stripe_connect_account_id && !ready) ready = await refreshConnectStatus(creator).catch(() => false);
  const fee = Number(creator.booking_platform_fee_percent) || 0;

  return (
    <div className="space-y-8">
      <h1 className="dash-title">{s.title}</h1>

      <section className={`rounded-[26px] p-5 ${creator.booking_direct_charges || ready ? "bg-dash-blue-soft" : "bg-dash-yellow-soft"}`}>
        <h2 className="font-semibold">{s.paymentsTitle}</h2>
        {creator.booking_direct_charges ? (
          <p className="mt-2 flex items-center gap-2 text-sm"><CheckIcon className="h-4 w-4" /> {s.paymentsDirect}</p>
        ) : ready ? (
          <p className="mt-2 flex items-center gap-2 text-sm"><CheckIcon className="h-4 w-4" /> {s.paymentsReady}</p>
        ) : (
          <>
            <p className="mt-2 text-sm">{creator.stripe_connect_account_id ? s.paymentsPending : s.paymentsNone}</p>
            {connect === "error" ? <p className="mt-2 text-sm text-red-700">{t.shop.connectError}</p> : null}
            <a href="/api/store/connect?from=bookings" className="btn-primary mt-4">
              {creator.stripe_connect_account_id ? s.continueConnect : s.connect}
            </a>
          </>
        )}
        {!creator.booking_direct_charges && fee > 0 ? <p className="mt-3 text-xs text-neutral-600">{s.fee(`${fee}%`)}</p> : null}
      </section>

      <BookingSettingsForm
        appOrigin={appUrl("")}
        rootDomain={studioRootDomain()}
        initial={{
          bookingSlug: creator.booking_slug ?? "",
          timezone: safeTimeZone(creator.timezone),
          notificationEmail: creator.booking_notification_email ?? "",
          replyToEmail: creator.booking_reply_to_email ?? "",
          holdMinutes: creator.hold_duration_minutes,
          pixel: creator.meta_pixel_id ?? "",
        }}
      />

      <FormsSettingsCard
        initial={{
          contactForm: creator.contact_form_enabled,
          questionnaire: creator.questionnaire_enabled,
          questions: parseQuestions(creator.questionnaire_questions) ?? defaultQuestions(locale),
          isDefault: !parseQuestions(creator.questionnaire_questions),
          defaults: defaultQuestions(locale),
        }}
      />

      <SmsSettingsCard
        initial={{
          enabled: creator.sms_reminders_enabled,
          included: Boolean(limitsFor(creator.plan).smsReminders),
          live: smsConfigured(),
        }}
      />

      <ProviderSignatureCard
        initial={{ name: creator.provider_signer_name ?? "", signatureUrl: creator.provider_signature_url ?? null }}
      />
    </div>
  );
}
