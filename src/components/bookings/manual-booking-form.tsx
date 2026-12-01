"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { CustomerRow } from "@/types/database";
import type { SlotOption } from "@/lib/bookings/dashboard";
import { createManualBooking } from "@/app/dashboard/bookings/ops-actions";

/** Reserva hecha por el estudio (WhatsApp, teléfono, en persona). */
export function ManualBookingForm({
  customers,
  landings,
  locations,
  slots,
}: {
  customers: Pick<CustomerRow, "id" | "name" | "email" | "phone">[];
  landings: { id: string; title: string; priceCents: number | null }[];
  locations: { id: string; name: string }[];
  slots: SlotOption[];
}) {
  const { t } = useI18n();
  const m = t.bookings.manual;
  const inv = t.bookings.invoices;
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [landingId, setLandingId] = useState("");
  const [locationId, setLocationId] = useState(locations[0]?.id ?? "");
  const [slotId, setSlotId] = useState("");
  const [amount, setAmount] = useState("");
  const [people, setPeople] = useState("");
  const [payment, setPayment] = useState<"cash" | "other" | "pending">("cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, run] = useTransition();

  function pickCustomer(id: string) {
    const c = customers.find((x) => x.id === id);
    if (!c) return;
    setName(c.name ?? "");
    setEmail(c.email);
    setPhone(c.phone ?? "");
  }

  function pickLanding(id: string) {
    setLandingId(id);
    const price = landings.find((l) => l.id === id)?.priceCents;
    if (price && !amount) setAmount((price / 100).toString());
  }

  function submit() {
    setError(null);
    run(async () => {
      const res = await createManualBooking({
        clientName: name,
        clientEmail: email.trim(),
        clientPhone: phone,
        landingPageId: landingId,
        slotId,
        amountCents: Math.round((Number.parseFloat(amount.replace(",", ".")) || 0) * 100),
        partySize: people ? Number.parseInt(people, 10) || null : null,
        payment,
        note,
      });
      if (res.error || !res.id) setError(res.error ?? m.errors.generic);
      else router.push(`/dashboard/bookings/${res.id}`);
    });
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        {customers.length ? (
          <label className="block">
            <span className="label">{inv.customer}</span>
            <select className="input" defaultValue="" onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">{inv.newCustomer}</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name ? `${c.name} · ${c.email}` : c.email}</option>)}
            </select>
          </label>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">{inv.clientName}</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="label">{inv.clientEmail}</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block"><span className="label">{inv.clientPhone}</span><input className="input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        </div>
      </section>
      <section className="card space-y-4 p-5">
        <label className="block">
          <span className="label">{m.landing}</span>
          <select className="input" value={landingId} onChange={(e) => pickLanding(e.target.value)}>
            <option value="">{m.noLanding}</option>
            {landings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t.bookings.reschedule.location}</span>
            <select className="input" value={locationId} onChange={(e) => { setLocationId(e.target.value); setSlotId(""); }}>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">{m.slot}</span>
            <select className="input" value={slotId} onChange={(e) => setSlotId(e.target.value)}>
              <option value="">—</option>
              {slots.filter((s) => s.locationId === locationId).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">{m.amount}</span><input className="input" type="number" min="0" step="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="block"><span className="label">{m.people}</span><input className="input" type="number" min="1" value={people} onChange={(e) => setPeople(e.target.value)} /></label>
          <label className="block">
            <span className="label">{m.payment}</span>
            <select className="input" value={payment} onChange={(e) => setPayment(e.target.value as typeof payment)}>
              {(["cash", "other", "pending"] as const).map((k) => <option key={k} value={k}>{m.payments[k]}</option>)}
            </select>
          </label>
        </div>
        <label className="block"><span className="label">{m.note}</span><input className="input" maxLength={1000} placeholder={m.notePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </section>
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <button type="button" className="btn-primary" disabled={pending || !email.trim() || !slotId} onClick={submit}>
        {pending ? t.auth.processing : m.create}
      </button>
    </div>
  );
}
