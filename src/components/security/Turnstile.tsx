"use client";

import { useEffect, useRef } from "react";

/*
 * Captcha invisible de Cloudflare Turnstile. Va dentro de un <form>: deja el
 * token en un campo oculto "cf-turnstile-response" que el formulario envía.
 * Solo aparece si Cloudflare necesita que la persona toque algo. Sin la clave
 * pública (NEXT_PUBLIC_TURNSTILE_SITE_KEY) no hace nada.
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let loading: Promise<TurnstileApi | null> | null = null;
function loadTurnstile(): Promise<TurnstileApi | null> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve(window.turnstile ?? null);
    s.onerror = () => {
      loading = null;
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function Turnstile({ locale }: { locale?: "es" | "en" }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    const el = box.current;
    let id: string | null = null;
    let cancelled = false;
    // Cada token sirve una sola vez: después de enviar, se pide uno nuevo.
    const form = el.closest("form");
    const onSubmit = () => setTimeout(() => id && window.turnstile?.reset(id), 0);
    form?.addEventListener("submit", onSubmit);
    loadTurnstile().then((api) => {
      if (!api || cancelled) return;
      id = api.render(el, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        language: locale ?? "auto",
        "refresh-expired": "auto",
      });
    });
    return () => {
      cancelled = true;
      form?.removeEventListener("submit", onSubmit);
      if (id) window.turnstile?.remove(id);
    };
  }, [locale]);

  if (!SITE_KEY) return null;
  return <div ref={box} className="empty:hidden" />;
}

/** Token actual del formulario (vacío si Turnstile está apagado). */
export function turnstileToken(form: FormData): string | null {
  const v = form.get("cf-turnstile-response");
  return typeof v === "string" && v ? v : null;
}
