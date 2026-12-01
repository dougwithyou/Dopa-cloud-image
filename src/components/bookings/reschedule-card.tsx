"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { SlotOption } from "@/lib/bookings/dashboard";
import { rescheduleBooking } from "@/app/dashboard/bookings/ops-actions";

/** Mueve una reserva a otro horario libre o a una hora nueva (traído de Dopa Booking). */
export function RescheduleCard({
  bookingId,
  locations,
  slots,
  defaultLocationId,
  minDate,
}: {
  bookingId: string;
  locations: { id: string; name: string }[];
  slots: SlotOption[];
  defaultLocationId: string | null;
  minDate: string;
}) {
  const { t, locale } = useI18n();
  const r = t.bookings.reschedule;
  const router = useRouter();
  const [mode, setMode] = useState<"existing" | "custom">("existing");
  const [locationId, setLocationId] = useState(defaultLocationId ?? locations[0]?.id ?? "");
  const [slotId, setSlotId] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("10:00");
  const [end, setEnd] = useState("11:00");
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const options = slots.filter((s) => s.locationId === locationId);

  function submit() {
    setMessage(null);
    run(async () => {
      const res = await rescheduleBooking(
        mode === "existing"
          ? { bookingId, slotId, notify, locale }
          : { bookingId, custom: { locationId, date, start, end }, notify, locale },
      );
      setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? r.done });
      if (!res?.error) router.refresh();
    });
  }

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{r.title}</h2>
        <p className="mt-0.5 text-sm text-neutral-500">{r.help}</p>
      </div>
      <div className="seg">
        {(["existing", "custom"] as const).map((m) => (
          <button key={m} type="button" aria-current={mode === m ? "page" : undefined} onClick={() => setMode(m)}>
            {m === "existing" ? r.existing : r.custom}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="label">{r.location}</span>
        <select className="input" value={locationId} onChange={(e) => { setLocationId(e.target.value); setSlotId(""); }}>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </label>
      {mode === "existing" ? (
        options.length ? (
          <label className="block">
            <span className="label">{r.choose}</span>
            <select className="input" value={slotId} onChange={(e) => setSlotId(e.target.value)}>
              <option value="">—</option>
              {options.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        ) : (
          <p className="text-sm text-neutral-500">{r.none}</p>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className="col-span-2 block sm:col-span-1"><span className="label">{r.date}</span><input className="input" type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="block"><span className="label">{r.start}</span><input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label className="block"><span className="label">{r.end}</span><input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> {r.notify}</label>
      {message ? <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p> : null}
      <button type="button" className="btn-primary" disabled={pending || (mode === "existing" ? !slotId : !date)} onClick={submit}>
        {pending ? t.auth.processing : r.submit}
      </button>
    </section>
  );
}
