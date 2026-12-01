"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** Abre Stripe Checkout para pagar la factura. */
export function InvoicePayButton({ token, label }: { token: string; label: string }) {
  const p = useI18n().t.bookings.invoices.public;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/invoices/${token}/checkout`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error === "stripe_not_connected" ? p.notConnected : p.error);
        setBusy(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError(p.error);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="w-full bg-clay px-8 py-4 font-body text-xs font-semibold tracking-[0.14em] text-parchment uppercase transition-colors hover:bg-wine disabled:opacity-60"
      >
        {busy ? p.paying : label}
      </button>
      {error ? <p role="alert" className="font-body text-sm text-wine">{error}</p> : null}
      <p className="text-center font-body text-[11px] text-ink/50">{p.secure}</p>
    </div>
  );
}
