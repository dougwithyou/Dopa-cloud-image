"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { UploadButton } from "@/components/bookings/editor/upload-button";
import { saveProviderSignature } from "@/app/dashboard/bookings/contract-actions";

/** Nombre e imagen de la firma del estudio, para los contratos. */
export function ProviderSignatureCard({ initial }: { initial: { name: string; signatureUrl: string | null } }) {
  const p = useI18n().t.bookings.contracts.provider;
  const [name, setName] = useState(initial.name);
  const [url, setUrl] = useState(initial.signatureUrl);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="font-semibold">{p.title}</h2>
        <p className="mt-1 text-sm text-neutral-500">{p.help}</p>
      </div>
      <label className="block">
        <span className="label">{p.name}</span>
        <input className="input" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-16 max-w-[220px] rounded-lg bg-white object-contain p-1 ring-1 ring-black/10" />
        ) : null}
        <UploadButton
          folder="signature"
          label={url ? p.replace : p.upload}
          onUploaded={(u) => setUrl(u)}
          onError={(text) => setMessage({ ok: false, text })}
        />
        {url ? (
          <button type="button" className="btn-ghost text-sm text-red-600" onClick={() => setUrl(null)}>{p.remove}</button>
        ) : null}
      </div>
      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>
      ) : null}
      <button
        type="button"
        className="btn-primary"
        disabled={pending}
        onClick={() =>
          run(async () => {
            const res = await saveProviderSignature({ name, signatureUrl: url });
            setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? "" });
          })
        }
      >
        {p.save}
      </button>
    </section>
  );
}
