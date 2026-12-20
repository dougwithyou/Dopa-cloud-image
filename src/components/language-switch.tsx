"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALES } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";
import { useI18n } from "@/i18n/client";
import { localizedPath, splitLocalePath } from "@/lib/seo";

/** ¿Estamos en hidopacloud.com (y no en la dirección de un estudio)? */
function onAppHost(): boolean {
  let appHost = "";
  try {
    appHost = new URL(process.env.NEXT_PUBLIC_APP_URL ?? "").host;
  } catch {
    return true;
  }
  const here = window.location.host;
  return here === appHost || here === `www.${appHost}`;
}

/**
 * Selector de idioma "EN · ES". En las páginas públicas de la plataforma
 * (`localizedUrls`) cambia también la dirección: "/join" ↔ "/es/join".
 */
export function LanguageSwitch({ className = "", localizedUrls = false }: { className?: string; localizedUrls?: boolean }) {
  const { locale } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className={`inline-flex items-center gap-1 text-xs font-semibold tracking-wide ${pending ? "opacity-60" : ""} ${className}`} role="group" aria-label="Language / Idioma">
      {LOCALES.map((l, i) => (
        <span key={l} className="inline-flex items-center gap-1">
          {i > 0 ? <span className="opacity-40">·</span> : null}
          <button
            type="button"
            lang={l}
            aria-pressed={l === locale}
            disabled={pending || l === locale}
            onClick={() => start(async () => {
              await setLocale(l);
              // Páginas públicas con dirección por idioma ("/es/join"): ir a la del otro idioma.
              const here = localizedUrls && onAppHost() ? splitLocalePath(window.location.pathname) : null;
              // Carga completa: el idioma vive en el layout raíz (<html lang> y los textos), que no se rehace al navegar.
              if (here) window.location.assign(`${localizedPath(here.path, l)}${window.location.search}${window.location.hash}`);
              else router.refresh();
            })}
            className={`rounded px-1 py-0.5 uppercase ${l === locale ? "" : "opacity-50 hover:opacity-100"}`}
          >
            {l}
          </button>
        </span>
      ))}
    </div>
  );
}
