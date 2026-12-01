"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { createLocation, updateLocation } from "@/app/dashboard/bookings/actions";
import type { LocationRow } from "@/types/database";

function Fields({ location }: { location?: Pick<LocationRow, "name" | "address" | "city" | "state"> }) {
  const l = useI18n().t.bookings.locations;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label">{l.name}</label>
        <input className="input" name="name" required maxLength={160} placeholder={l.namePlaceholder} defaultValue={location?.name ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">{l.address}</label>
        <input className="input" name="address" maxLength={240} defaultValue={location?.address ?? ""} />
      </div>
      <div>
        <label className="label">{l.city}</label>
        <input className="input" name="city" maxLength={120} defaultValue={location?.city ?? ""} />
      </div>
      <div>
        <label className="label">{l.state}</label>
        <input className="input" name="state" maxLength={60} defaultValue={location?.state ?? ""} />
      </div>
    </div>
  );
}

export function CreateLocationForm() {
  const [state, action] = useActionState(createLocation, null);
  const l = useI18n().t.bookings.locations;
  return (
    <form key={state?.message ?? "new"} action={action} className="space-y-4">
      <Fields />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{l.create}</SubmitButton>
    </form>
  );
}

export function EditLocation({ location }: { location: LocationRow }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateLocation, null);
  const l = useI18n().t.bookings.locations;
  if (!open) {
    return (
      <button type="button" className="btn-ghost text-sm" onClick={() => setOpen(true)}>
        {l.edit}
      </button>
    );
  }
  return (
    <form action={action} className="mt-4 w-full space-y-4">
      <input type="hidden" name="id" value={location.id} />
      <Fields location={location} />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton className="btn-primary">{l.save}</SubmitButton>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
          {l.cancel}
        </button>
      </div>
    </form>
  );
}
