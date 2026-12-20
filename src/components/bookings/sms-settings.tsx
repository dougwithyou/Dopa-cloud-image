"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { updateSmsSettings } from "@/app/dashboard/bookings/actions";

/** Recordatorios por SMS: encender o apagar, y en qué estado están. */
export function SmsSettingsCard({
  initial,
}: {
  initial: {
    enabled: boolean;
    /** El plan del fotógrafo los incluye. */
    included: boolean;
    /** Hi Dopa Cloud ya configuró el proveedor (Twilio). */
    live: boolean;
  };
}) {
  const s = useI18n().t.bookings.sms;
  const [state, action] = useActionState(updateSmsSettings, null);
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{s.title}</h2>
        <p className="mt-1 text-sm text-neutral-500">{s.help}</p>
      </div>
      {!initial.included ? (
        <p className="rounded-xl bg-dash-yellow-soft p-3 text-sm">{s.notIncluded}</p>
      ) : !initial.live ? (
        <p className="rounded-xl bg-dash-yellow-soft p-3 text-sm">{s.comingSoon}</p>
      ) : null}
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="smsReminders" defaultChecked={initial.enabled} disabled={!initial.included} className="mt-0.5" />
        <span>
          <span className="font-medium">{s.toggle}</span>
          <span className="mt-0.5 block text-neutral-500">{s.toggleHelp}</span>
        </span>
      </label>
      {initial.included ? (
        <div className="flex items-center gap-3">
          <SubmitButton className="btn-primary" pendingLabel="…">
            {s.save}
          </SubmitButton>
          <FormMessage state={state} />
        </div>
      ) : null}
    </form>
  );
}
