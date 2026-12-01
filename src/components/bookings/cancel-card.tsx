"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** Cancela la reserva (con reembolso y aviso opcionales) vía la API del módulo. */
export function CancelBookingCard({ bookingId, canRefund, currency }: { bookingId: string; canRefund: boolean; currency: string }) {
  const { t, locale } = useI18n();
  const d = t.bookings.detail;
  const router = useRouter();
  const [refund, setRefund] = useState(canRefund);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function cancel() {
    if (!window.confirm(d.confirmCancel)) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch(`/api/bookings/admin/${bookingId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refund: canRefund && refund, notify, locale }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; refundedCents?: number };
      if (!res.ok) {
        const key = data.error as keyof typeof d.errors | undefined;
        setResult({ ok: false, text: (key && d.errors[key]) || d.errors.generic });
        return;
      }
      const amount = new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(
        (data.refundedCents ?? 0) / 100,
      );
      setResult({ ok: true, text: data.refundedCents ? d.cancelledRefund(amount) : d.cancelled });
      router.refresh();
    } catch {
      setResult({ ok: false, text: d.errors.generic });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-semibold">{d.cancelTitle}</h2>
      <p className="mt-1 mb-4 text-sm text-neutral-500">{d.cancelHelp}</p>
      <div className="space-y-2 text-sm">
        {canRefund ? (
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} /> {d.refund}
          </label>
        ) : null}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> {d.notify}
        </label>
      </div>
      {result ? (
        <p role="status" className={`mt-4 rounded-lg px-3 py-2 text-sm ${result.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {result.text}
        </p>
      ) : null}
      <button type="button" className="btn-danger mt-4" disabled={busy} onClick={cancel}>
        {busy ? t.auth.processing : d.cancelButton}
      </button>
    </section>
  );
}
