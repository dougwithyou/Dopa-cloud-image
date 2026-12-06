"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { UploadButton } from "@/components/bookings/editor/upload-button";
import { StudioBrand } from "@/components/studio-brand";
import { saveBrandLogo } from "@/app/dashboard/brand/actions";

type Variant = "light" | "dark";
type Message = { ok: boolean; text: string } | null;

/** Logos de la marca: uno para fondos claros y otro (opcional) para fondos oscuros. */
export function BrandLogoCard({
  name,
  initialLight,
  initialDark,
}: {
  name: string;
  initialLight: string | null;
  initialDark: string | null;
}) {
  const b = useI18n().t.account.brand;
  const [urls, setUrls] = useState<Record<Variant, string | null>>({ light: initialLight, dark: initialDark });
  const [message, setMessage] = useState<Message>(null);
  const [pending, run] = useTransition();

  function save(variant: Variant, url: string | null) {
    const previous = urls[variant];
    setUrls((u) => ({ ...u, [variant]: url }));
    setMessage(null);
    run(async () => {
      const res = await saveBrandLogo({ logoUrl: url, variant });
      if (res?.error) setUrls((u) => ({ ...u, [variant]: previous }));
      setMessage(res?.error ? { ok: false, text: res.error } : { ok: true, text: res?.message ?? "" });
    });
  }

  const brand = { name, logoUrl: urls.light, logoDarkUrl: urls.dark };
  const slots: { variant: Variant; title: string; help: string }[] = [
    { variant: "light", title: b.logoLight, help: b.logoLightHelp },
    { variant: "dark", title: b.logoDark, help: b.logoDarkHelp },
  ];

  return (
    <section className="card space-y-5 p-6">
      <div>
        <h2 className="font-semibold">{b.logoTitle}</h2>
        <p className="mt-1 text-sm text-neutral-500">{b.logoHelp}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {slots.map(({ variant, title, help }) => {
          const url = urls[variant];
          const dark = variant === "dark";
          return (
            <div key={variant} className="space-y-3">
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-neutral-500">{help}</p>
              </div>
              <div
                className={`flex h-28 items-center justify-center rounded-xl px-4 ${dark ? "bg-neutral-950" : "bg-white ring-1 ring-black/10"}`}
              >
                <StudioBrand brand={brand} tone={variant} className={dark ? "text-white" : "text-neutral-950"} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <UploadButton
                  folder="logo"
                  label={url ? b.replace : b.upload}
                  className="btn-secondary text-sm"
                  onUploaded={(u) => save(variant, u)}
                  onError={(text) => setMessage({ ok: false, text })}
                />
                {url ? (
                  <button type="button" className="btn-ghost text-sm text-red-600" disabled={pending} onClick={() => save(variant, null)}>
                    {b.remove}
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {message ? (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
