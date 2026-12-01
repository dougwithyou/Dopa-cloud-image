"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { saveCustomerNotes } from "@/app/dashboard/bookings/ops-actions";

export function CustomerNotesForm({ id, notes }: { id: string; notes: string }) {
  const [state, action] = useActionState(saveCustomerNotes, null);
  const c = useI18n().t.bookings.customers;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <textarea className="input" name="notes" rows={5} maxLength={10000} defaultValue={notes} aria-label={c.notes} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{c.save}</SubmitButton>
    </form>
  );
}
