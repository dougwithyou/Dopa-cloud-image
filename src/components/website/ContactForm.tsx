"use client";

import { useState } from "react";
import { Turnstile, turnstileToken } from "@/components/security/Turnstile";

export interface ContactFormCopy {
  name: string;
  email: string;
  phone: string;
  message: string;
  messagePlaceholder: string;
  send: string;
  sending: string;
  sent: string;
  error: string;
  preview: string;
}

// Los colores salen de la sección donde va (texto actual), así sirve sobre
// fondos claros y oscuros de cualquier plantilla.
const line = { borderColor: "color-mix(in srgb, currentColor 28%, transparent)" } as const;
const field = "w-full rounded-[10px] border bg-transparent px-3.5 py-3 text-[14px] text-current placeholder:opacity-50 focus:outline-none";
const label = "mb-1.5 block text-left text-[11px] font-semibold uppercase tracking-[0.12em] opacity-70";

const BUTTON = {
  light: "bg-[var(--w-accent)] text-[var(--w-on-accent)]",
  dark: "bg-[var(--w-on-dark)] text-[var(--w-dark)]",
  accent: "bg-[var(--w-on-accent)] text-[var(--w-accent)]",
} as const;

/** Formulario de contacto del sitio web y del bio-site. */
export function ContactForm({
  studio,
  source,
  locale,
  copy,
  preview,
  compact,
  tone = "light",
}: {
  studio: string;
  source: "website" | "bio";
  locale: "es" | "en";
  copy: ContactFormCopy;
  preview?: boolean;
  compact?: boolean;
  /** Fondo de la sección: el botón contrasta con él. */
  tone?: "light" | "dark" | "accent";
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (preview) return;
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/forms/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio,
          source,
          locale,
          name: form.get("name"),
          email: form.get("email"),
          phone: form.get("phone") || null,
          message: form.get("message"),
          website: form.get("website"),
          turnstileToken: turnstileToken(form),
        }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <p className="mx-auto mt-8 max-w-xl rounded-[12px] border px-5 py-4 text-[14px]" style={line} role="status">
        {copy.sent}
      </p>
    );
  }

  const two = compact ? "" : "sm:grid-cols-2";
  return (
    <form onSubmit={onSubmit} className={`mx-auto mt-8 grid w-full max-w-xl grid-cols-1 gap-3.5 ${two}`}>
      <div>
        <label className={label} htmlFor="cf-name">
          {copy.name}
        </label>
        <input id="cf-name" name="name" required maxLength={160} autoComplete="name" className={field} style={line} />
      </div>
      <div>
        <label className={label} htmlFor="cf-email">
          {copy.email}
        </label>
        <input id="cf-email" name="email" type="email" required maxLength={254} autoComplete="email" className={field} style={line} />
      </div>
      <div className={compact ? "" : "sm:col-span-2"}>
        <label className={label} htmlFor="cf-phone">
          {copy.phone}
        </label>
        <input id="cf-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className={field} style={line} />
      </div>
      <div className={compact ? "" : "sm:col-span-2"}>
        <label className={label} htmlFor="cf-message">
          {copy.message}
        </label>
        <textarea
          id="cf-message"
          name="message"
          required
          minLength={2}
          maxLength={4000}
          rows={compact ? 4 : 5}
          placeholder={copy.messagePlaceholder}
          className={`${field} resize-y`}
          style={line}
        />
      </div>
      {/* Trampa para bots: invisible para personas. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <div className={`${compact ? "" : "sm:col-span-2"} text-left`}>
        <Turnstile locale={locale} />
        <button
          type="submit"
          disabled={state === "sending" || preview}
          className={`w-full rounded-full px-7 py-3.5 text-[13px] font-semibold transition hover:opacity-90 disabled:opacity-60 sm:w-auto ${BUTTON[tone]}`}
        >
          {state === "sending" ? copy.sending : copy.send}
        </button>
        {preview ? <p className="mt-2 text-[12px] opacity-60">{copy.preview}</p> : null}
        {state === "error" ? <p className="mt-2 text-[13px] text-[#b42318]">{copy.error}</p> : null}
      </div>
    </form>
  );
}
