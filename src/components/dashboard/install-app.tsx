"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "hd-install-dismissed";

function dismissed(): boolean {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * App instalable: registra el service worker (solo en producción) y, en el
 * teléfono, invita una vez a agregar Hi Dopa a la pantalla de inicio. En
 * Android/Chrome con el botón del navegador; en el iPhone (Safari no lo tiene)
 * explicando Compartir → Agregar a pantalla de inicio. No aparece si ya está
 * instalada o si se descartó.
 */
export function InstallApp() {
  const { t } = useI18n();
  const copy = t.dash.install;
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");
  const [evt, setEvt] = useState<InstallEvent | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const phone = window.matchMedia("(max-width: 1023px)").matches;
    if (standalone || !phone || dismissed()) return;

    const ua = navigator.userAgent;
    const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
    if (iOS && safari) {
      setMode("ios");
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      setMode("prompt");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (mode === "none") return null;

  const close = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
    setMode("none");
  };

  return (
    <aside className="mx-auto mt-4 max-w-6xl px-4 lg:hidden" aria-label={copy.title}>
      <div className="flex items-start gap-3 rounded-2xl border border-black/10 bg-white p-4 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element -- ícono estático de la app */}
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{copy.title}</p>
          <p className="mt-0.5 text-sm text-neutral-600">{mode === "ios" ? copy.ios : copy.body}</p>
          <p className="mt-1.5 text-xs text-neutral-500">{copy.uploads}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {mode === "prompt" && evt ? (
              <button
                type="button"
                onClick={async () => {
                  await evt.prompt();
                  await evt.userChoice.catch(() => null);
                  close();
                }}
                className="btn-primary min-h-11 text-sm"
              >
                {copy.cta}
              </button>
            ) : null}
            <button type="button" onClick={close} className="btn-secondary min-h-11 text-sm">
              {copy.dismiss}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
