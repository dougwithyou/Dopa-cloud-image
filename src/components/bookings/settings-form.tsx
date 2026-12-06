"use client";

import { useActionState, useMemo } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { updateBookingSettings } from "@/app/dashboard/bookings/actions";

const COMMON_ZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Puerto_Rico",
  "America/Mexico_City",
  "America/Bogota",
  "America/Caracas",
  "America/Lima",
  "America/Santiago",
  "America/Argentina/Buenos_Aires",
  "Europe/Madrid",
];

export function BookingSettingsForm({
  initial,
  appOrigin,
  rootDomain = null,
}: {
  initial: {
    bookingSlug: string;
    timezone: string;
    notificationEmail: string;
    replyToEmail: string;
    holdMinutes: number;
    pixel: string;
  };
  appOrigin: string;
  /** hidopacloud.com: la dirección se muestra como subdominio. */
  rootDomain?: string | null;
}) {
  const [state, action] = useActionState(updateBookingSettings, null);
  const s = useI18n().t.bookings.settings;
  const zones = useMemo(() => {
    const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    const rest = all.filter((z) => !COMMON_ZONES.includes(z));
    return [...new Set([initial.timezone, ...COMMON_ZONES, ...rest])];
  }, [initial.timezone]);

  return (
    <form action={action} className="space-y-8">
      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">{s.publicTitle}</h2>
        <div>
          <label className="label" htmlFor="bookingSlug">{s.slug}</label>
          <div className="flex items-center gap-1 rounded-xl bg-[#f4f4f7] pl-3 text-sm text-neutral-500 focus-within:ring-2 focus-within:ring-neutral-900/10">
            {rootDomain ? null : <span className="shrink-0">{appOrigin.replace(/^https?:\/\//, "")}/</span>}
            <input
              className="input min-w-0 !bg-transparent !px-0"
              id="bookingSlug"
              name="bookingSlug"
              defaultValue={initial.bookingSlug}
              pattern="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]"
              maxLength={40}
              autoCapitalize="none"
              autoCorrect="off"
            />
            {rootDomain ? <span className="shrink-0 pr-3">.{rootDomain}</span> : null}
          </div>
          <p className="mt-1 text-xs text-neutral-500">{s.slugHelp}</p>
          {initial.bookingSlug ? <p className="mt-1 text-xs text-amber-700">{s.slugChangeWarning}</p> : null}
        </div>
        <div>
          <label className="label" htmlFor="timezone">{s.timezone}</label>
          <select className="input" id="timezone" name="timezone" defaultValue={initial.timezone}>
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">{s.timezoneHelp}</p>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">{s.notifyTitle}</h2>
        <div>
          <label className="label" htmlFor="notificationEmail">{s.notificationEmail}</label>
          <input className="input" type="email" id="notificationEmail" name="notificationEmail" defaultValue={initial.notificationEmail} />
          <p className="mt-1 text-xs text-neutral-500">{s.notificationHelp}</p>
        </div>
        <div>
          <label className="label" htmlFor="replyToEmail">{s.replyTo}</label>
          <input className="input" type="email" id="replyToEmail" name="replyToEmail" defaultValue={initial.replyToEmail} />
          <p className="mt-1 text-xs text-neutral-500">{s.replyToHelp}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="holdMinutes">{s.holdMinutes}</label>
            <input className="input" type="number" id="holdMinutes" name="holdMinutes" min={5} max={60} defaultValue={initial.holdMinutes} />
          </div>
          <div>
            <label className="label" htmlFor="pixel">{s.pixel}</label>
            <input className="input" id="pixel" name="pixel" inputMode="numeric" pattern="[0-9]{5,20}" defaultValue={initial.pixel} />
          </div>
        </div>
      </section>

      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{s.save}</SubmitButton>
    </form>
  );
}
