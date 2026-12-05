"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { UploadButton } from "@/components/bookings/editor/upload-button";
import { StudioBrand } from "@/components/studio-brand";
import { saveBrandLogo } from "@/app/dashboard/brand/actions";

/** Subir, cambiar o quitar el logo, con vista previa sobre fondo claro y oscuro. */
export function BrandLogoCard({ name, initialUrl }: { name: string; initialUrl: string | null }) {
  const b = useI18n().t.account.brand;
  const [url, setUrl] = useState(initialUrl);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const dirty = url !== initialUrl;

  function save(next: string | null) {
    run(async () => {
      const res = await saveBrandLogo({ logoUrl: next });
      setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? "" });
    });
  }

  return (
    <section className="card space-y-4 p-6">
      <div>
        <h2 className="font-semibold">{b.logoTitle}</h2>
        <p className="mt-1 text-sm text-neutral-500">{b.logoHelp}</p>
      </div>

      <div>
        <p className="label">{b.preview}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex h-24 items-center justify-center rounded-xl bg-white px-4 ring-1 ring-black/10">
            <StudioBrand brand={{ name, logoUrl: url }} className="text-neutral-950" />
          </div>
          <div className="flex h-24 items-center justify-center rounded-xl bg-neutral-950 px-4">
            <StudioBrand brand={{ name, logoUrl: url }} className="text-white" />
          </div>
        </div>
        <div className="mt-1 grid gap-2 text-center text-xs text-neutral-500 sm:grid-cols-2">
          <span className="hidden sm:block">{b.onLight}</span>
          <span className="hidden sm:block">{b.onDark}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <UploadButton
          folder="logo"
          label={url ? b.replace : b.upload}
          onUploaded={(u) => {
            setMessage(null);
            setUrl(u);
          }}
          onError={(text) => setMessage({ ok: false, text })}
        />
        {url ? (
          <button
            type="button"
            className="btn-ghost text-sm text-red-600"
            disabled={pending}
            onClick={() => {
              setUrl(null);
              if (initialUrl) save(null);
            }}
          >
            {b.remove}
          </button>
        ) : null}
        {dirty && url ? (
          <button type="button" className="btn-primary" disabled={pending} onClick={() => save(url)}>
            {b.save}
          </button>
        ) : null}
      </div>

      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
