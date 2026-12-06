"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { saveStudioAddress } from "@/app/dashboard/brand/actions";

/** Dirección del estudio ({slug}.hidopacloud.com), con aviso si se cambia. */
export function StudioAddressCard({
  initialSlug,
  rootDomain,
  appOrigin,
}: {
  initialSlug: string | null;
  /** hidopacloud.com (null en local: se muestra como ruta de la app). */
  rootDomain: string | null;
  appOrigin: string;
}) {
  const b = useI18n().t.account.brand;
  const [slug, setSlug] = useState(initialSlug ?? "");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, run] = useTransition();
  const clean = slug.trim().toLowerCase();
  const changed = clean !== (initialSlug ?? "");
  const current = initialSlug ? (rootDomain ? `https://${initialSlug}.${rootDomain}` : `${appOrigin}/${initialSlug}`) : null;

  return (
    <section className="card space-y-4 p-6">
      <div>
        <h2 className="font-semibold">{b.addressTitle}</h2>
        <p className="mt-1 text-sm text-neutral-500">{b.addressHelp}</p>
      </div>
      {current ? (
        <a href={current} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-sm font-semibold break-all">
          {current.replace(/^https?:\/\//, "")} <span className="text-neutral-400">↗</span>
        </a>
      ) : (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{b.addressNone}</p>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const res = await saveStudioAddress({ slug: clean });
            setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? "" });
          });
        }}
      >
        <div className="flex items-center gap-1 rounded-xl bg-[#f4f4f7] px-3 text-sm text-neutral-500 focus-within:ring-2 focus-within:ring-neutral-900/10">
          {rootDomain ? null : <span className="shrink-0">{appOrigin.replace(/^https?:\/\//, "")}/</span>}
          <input
            className="input min-w-0 !bg-transparent !px-0"
            aria-label={b.addressTitle}
            value={slug}
            placeholder={b.addressPlaceholder}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
            pattern="[a-z0-9][a-z0-9-]{1,38}[a-z0-9]"
            maxLength={40}
            autoCapitalize="none"
            autoCorrect="off"
            required
          />
          {rootDomain ? <span className="shrink-0">.{rootDomain}</span> : null}
        </div>
        {changed && initialSlug ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{b.addressChangeWarning}</p> : null}
        {changed ? (
          <button type="submit" className="btn-primary" disabled={pending || clean.length < 3}>
            {b.addressSave}
          </button>
        ) : null}
      </form>
      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
