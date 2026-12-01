"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import type { CustomerRow, InvoiceRow } from "@/types/database";
import { invoiceTotalCents, subtotalCents } from "@/lib/bookings/pricing";
import type { SlotOption } from "@/lib/bookings/dashboard";
import { createInvoice, updateInvoice, type InvoiceInput } from "@/app/dashboard/bookings/ops-actions";

type Row = { description: string; quantity: string; unit: string };
const toCents = (v: string) => Math.max(0, Math.round((Number.parseFloat(v.replace(",", ".")) || 0) * 100));
const toDollars = (c: number) => (c / 100).toFixed(2).replace(/\.00$/, "");

/** Crear o editar una factura (traído de Dopa Booking, InvoiceForm). */
export function InvoiceForm({
  customers,
  locations,
  slots,
  invoice,
  slotLabel,
}: {
  customers: Pick<CustomerRow, "id" | "name" | "email" | "phone">[];
  locations: { id: string; name: string }[];
  slots: SlotOption[];
  invoice?: InvoiceRow;
  slotLabel?: string | null;
}) {
  const { t, locale: uiLocale } = useI18n();
  const f = t.bookings.invoices;
  const router = useRouter();
  const editing = Boolean(invoice);
  const [clientName, setClientName] = useState(invoice?.client_name ?? "");
  const [clientEmail, setClientEmail] = useState(invoice?.client_email ?? "");
  const [clientPhone, setClientPhone] = useState(invoice?.client_phone ?? "");
  const [title, setTitle] = useState(invoice?.title ?? f.titleDefault);
  const [rows, setRows] = useState<Row[]>(
    invoice?.items.map((i) => ({ description: i.description, quantity: String(i.quantity), unit: toDollars(i.unit_cents) })) ?? [
      { description: f.titleDefault, quantity: "1", unit: "" },
    ],
  );
  const [discount, setDiscount] = useState(invoice?.discount_cents ? toDollars(invoice.discount_cents) : "");
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? "");
  const [locale, setLocale] = useState<"es" | "en">(invoice?.locale ?? (uiLocale === "en" ? "en" : "es"));
  const [notes, setNotes] = useState(invoice?.notes ?? "");
  const [locationId, setLocationId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const items = useMemo(
    () => rows.map((r) => ({ description: r.description, quantity: Math.max(1, Number.parseInt(r.quantity, 10) || 1), unit_cents: toCents(r.unit) })),
    [rows],
  );
  const filled = items.filter((i) => i.description.trim());
  const discountCents = toCents(discount);
  const money = (c: number) => new Intl.NumberFormat(uiLocale === "es" ? "es-US" : "en-US", { style: "currency", currency: "USD" }).format(c / 100);

  function pickCustomer(id: string) {
    const c = customers.find((x) => x.id === id);
    if (!c) return;
    setClientName(c.name ?? "");
    setClientEmail(c.email);
    setClientPhone(c.phone ?? "");
  }

  function submit(send: boolean) {
    const input: InvoiceInput = {
      clientName,
      clientEmail: clientEmail.trim(),
      clientPhone,
      title,
      notes,
      items: filled,
      discountCents,
      dueDate,
      locale,
      slotId: editing ? undefined : slotId,
      send,
    };
    setMessage(null);
    start(async () => {
      if (editing) {
        const res = await updateInvoice(invoice!.id, input);
        setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? "" });
        router.refresh();
      } else {
        const res = await createInvoice(input);
        if (res.error || !res.id) setMessage({ ok: false, text: res.error ?? f.errors.generic });
        else router.push(`/dashboard/bookings/invoices/${res.id}`);
      }
    });
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5">
        {!editing && customers.length ? (
          <label className="block">
            <span className="label">{f.customer}</span>
            <select className="input" defaultValue="" onChange={(e) => pickCustomer(e.target.value)}>
              <option value="">{f.newCustomer}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name ? `${c.name} · ${c.email}` : c.email}</option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">{f.clientName}</span><input className="input" value={clientName} onChange={(e) => setClientName(e.target.value)} /></label>
          <label className="block"><span className="label">{f.clientEmail}</span><input className="input" type="email" required value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} /></label>
          <label className="block"><span className="label">{f.clientPhone}</span><input className="input" type="tel" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} /></label>
        </div>
        <label className="block"><span className="label">{f.invoiceTitle}</span><input className="input" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">{f.items}</h2>
        {rows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-[4.5rem_1fr_auto] items-end gap-2 border-b border-neutral-100 pb-3 last:border-0 sm:grid-cols-[1fr_4.5rem_6.5rem_auto] sm:border-0 sm:pb-0">
            <label className="col-span-3 block min-w-0 sm:col-span-1">
              {idx === 0 ? <span className="label">{f.description}</span> : null}
              <input className="input" value={row.description} onChange={(e) => setRows((r) => r.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} />
            </label>
            <label className="block">
              {idx === 0 ? <span className="label">{f.quantity}</span> : null}
              <input className="input" type="number" min="1" value={row.quantity} onChange={(e) => setRows((r) => r.map((x, i) => (i === idx ? { ...x, quantity: e.target.value } : x)))} />
            </label>
            <label className="block">
              {idx === 0 ? <span className="label">{f.unit}</span> : null}
              <input className="input" type="number" min="0" step="0.01" inputMode="decimal" value={row.unit} onChange={(e) => setRows((r) => r.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x)))} />
            </label>
            <button type="button" className="btn-ghost px-3 text-red-600" aria-label="✕" disabled={rows.length === 1} onClick={() => setRows((r) => r.filter((_, i) => i !== idx))}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-secondary" onClick={() => setRows((r) => [...r, { description: "", quantity: "1", unit: "" }])}>+ {f.addLine}</button>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">{f.discount}</span><input className="input" type="number" min="0" step="0.01" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} /></label>
          <div className="self-end text-sm text-neutral-500 sm:col-span-2 sm:text-right">
            {f.subtotal}: {money(subtotalCents(filled))} · <b className="text-lg text-neutral-950">{f.total}: {money(invoiceTotalCents(filled, discountCents))}</b>
          </div>
        </div>
      </section>

      <section className="card space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block"><span className="label">{f.dueDate}</span><input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
          <label className="block">
            <span className="label">{f.language}</span>
            <select className="input" value={locale} onChange={(e) => setLocale(e.target.value as "es" | "en")}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <label className="block"><span className="label">{f.notes}</span><textarea className="input" rows={3} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        {editing ? (
          slotLabel ? <p className="text-sm text-neutral-600">{f.slotFixed(slotLabel)}</p> : null
        ) : (
          <div>
            <span className="label">{f.slot}</span>
            <div className="grid gap-2 sm:grid-cols-2">
              <select className="input" value={locationId} onChange={(e) => { setLocationId(e.target.value); setSlotId(""); }}>
                <option value="">{f.noSlot}</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              {locationId ? (
                <select className="input" value={slotId} onChange={(e) => setSlotId(e.target.value)}>
                  <option value="">—</option>
                  {slots.filter((s) => s.locationId === locationId).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-neutral-500">{f.slotHelp}</p>
          </div>
        )}
      </section>

      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={pending} onClick={() => submit(true)}>{f.saveAndSend}</button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => submit(false)}>{f.save}</button>
      </div>
    </div>
  );
}
