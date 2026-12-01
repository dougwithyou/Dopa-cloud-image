"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/submit-button";
import { useI18n } from "@/i18n/client";
import { createSlot, createSlotsInBulk, deleteSlot } from "@/app/dashboard/bookings/actions";

export function SingleSlotForm({ locationId, minDate }: { locationId: string; minDate: string }) {
  const [state, action] = useActionState(createSlot, null);
  const a = useI18n().t.bookings.availability;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locationId" value={locationId} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <label className="label">{a.date}</label>
          <input className="input" type="date" name="date" min={minDate} required />
        </div>
        <div>
          <label className="label">{a.start}</label>
          <input className="input" type="time" name="start" defaultValue="10:00" required />
        </div>
        <div>
          <label className="label">{a.end}</label>
          <input className="input" type="time" name="end" defaultValue="11:00" required />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{a.addOne}</SubmitButton>
    </form>
  );
}

export function BulkSlotsForm({ locationId, minDate }: { locationId: string; minDate: string }) {
  const [state, action] = useActionState(createSlotsInBulk, null);
  const a = useI18n().t.bookings.availability;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locationId" value={locationId} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">{a.from}</label>
          <input className="input" type="date" name="startDate" min={minDate} required />
        </div>
        <div>
          <label className="label">{a.to}</label>
          <input className="input" type="date" name="endDate" min={minDate} required />
        </div>
      </div>
      <fieldset>
        <legend className="label">{a.days}</legend>
        <div className="flex flex-wrap gap-2">
          {a.weekdays.map((label, day) => (
            <label
              key={label}
              className="cursor-pointer rounded-full bg-[#f4f4f7] px-3.5 py-1.5 text-sm transition has-[:checked]:bg-neutral-950 has-[:checked]:text-white"
            >
              <input type="checkbox" name="weekdays" value={day} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">{a.dayStart}</label>
          <input className="input" type="time" name="dayStart" defaultValue="10:00" required />
        </div>
        <div>
          <label className="label">{a.dayEnd}</label>
          <input className="input" type="time" name="dayEnd" defaultValue="17:00" required />
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label className="label">{a.duration}</label>
          <input className="input" type="number" name="duration" min={5} max={1440} step={5} defaultValue={60} required />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary">{a.generate}</SubmitButton>
    </form>
  );
}

export function DeleteSlotButton({ id, disabled }: { id: string; disabled?: boolean }) {
  const [state, action] = useActionState(deleteSlot, null);
  const a = useI18n().t.bookings.availability;
  return (
    <form action={action} className="contents">
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={disabled ? undefined : a.confirmDelete}>
        {a.delete}
      </SubmitButton>
      {state?.error ? <p className="w-full text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}
