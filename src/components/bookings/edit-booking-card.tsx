"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { updateBooking } from "@/app/dashboard/bookings/ops-actions";

const toCents = (v: string) => Math.max(0, Math.round((Number.parseFloat(v.replace(",", ".")) || 0) * 100));

/**
 * Editar una reserva (traído de BookingEditForm de Dopa Booking): estado,
 * monto, pago en efectivo u otro, y nota. Si se cobra con tarjeta o ya está
 * cancelada, solo la nota.
 */
export function EditBookingCard({
  booking,
  onlyNote,
  lockedText,
}: {
  booking: {
    id: string;
    status: "pending" | "confirmed" | "cancelled";
    amountCents: number;
    method: "stripe" | "cash" | "other";
    paid: boolean;
    note: string;
  };
  onlyNote: boolean;
  /** Por qué solo se edita la nota (si no es por el pago con tarjeta). */
  lockedText?: string;
}) {
  const { t } = useI18n();
  const d = t.bookings.detail;
  const e = d.edit;
  const router = useRouter();
  const [status, setStatus] = useState<"pending" | "confirmed">(booking.status === "pending" ? "pending" : "confirmed");
  const [amount, setAmount] = useState((booking.amountCents / 100).toFixed(2));
  const [method, setMethod] = useState<"cash" | "other">(booking.method === "cash" ? "cash" : "other");
  const [paid, setPaid] = useState(booking.paid);
  const [note, setNote] = useState(booking.note);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();

  function save() {
    setMessage(null);
    run(async () => {
      const res = await updateBooking({ id: booking.id, status, amountCents: toCents(amount), method, paid, note });
      setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? e.saved });
      router.refresh();
    });
  }

  return (
    <section className="card space-y-4 p-5">
      <h2 className="font-semibold">{e.title}</h2>
      {onlyNote && booking.status !== "cancelled" ? <p className="text-sm text-neutral-500">{lockedText ?? e.stripeLocked}</p> : null}
      {!onlyNote ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="label">{e.status}</span>
            <select className="input" value={paid ? "confirmed" : status} disabled={paid} onChange={(ev) => setStatus(ev.target.value as "pending" | "confirmed")}>
              <option value="pending">{d.status.pending}</option>
              <option value="confirmed">{d.status.confirmed}</option>
            </select>
          </label>
          <label className="block">
            <span className="label">{e.amount}</span>
            <input className="input" inputMode="decimal" value={amount} onChange={(ev) => setAmount(ev.target.value)} />
          </label>
          <label className="block">
            <span className="label">{e.method}</span>
            <select className="input" value={method} onChange={(ev) => setMethod(ev.target.value as "cash" | "other")}>
              <option value="cash">{d.method.cash}</option>
              <option value="other">{d.method.other}</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm sm:col-span-3">
            <input type="checkbox" checked={paid} onChange={(ev) => setPaid(ev.target.checked)} /> {e.paid}
          </label>
        </div>
      ) : null}
      <label className="block">
        <span className="label">{e.note}</span>
        <textarea className="input" rows={3} maxLength={1000} value={note} onChange={(ev) => setNote(ev.target.value)} />
      </label>
      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      ) : null}
      <button type="button" className="btn-primary" disabled={pending} onClick={save}>{e.save}</button>
    </section>
  );
}
