"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { LocaleSwitch } from "@/components/public/landing/LocaleSwitch";

export type MenuItem = { href: string; label: string };

/**
 * Menú del celular (botón de 44 px): abre un panel con las secciones, el
 * cambio de idioma y el botón de reservar. Se oculta desde `md`. Cierra con
 * Escape o al tocar un enlace.
 */
export function MobileMenu({
  items,
  cta,
  preview,
  labels,
  className,
}: {
  items: MenuItem[];
  cta?: MenuItem | null;
  preview?: boolean;
  labels: { open: string; close: string };
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={labels.open}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn("inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full md:hidden", className)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-6 w-6" aria-hidden>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] flex flex-col bg-[var(--w-bg)] text-left font-normal normal-case tracking-normal px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(16px,env(safe-area-inset-top))] font-[family-name:var(--font-w-sans)] text-[var(--w-ink)] md:hidden"
        >
          <div className="flex justify-end">
            <button
              type="button"
              aria-label={labels.close}
              onClick={() => setOpen(false)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--w-surface)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <nav className="mt-6 flex flex-col">
            {items.map((it) => (
              <a key={it.href} href={it.href} onClick={() => setOpen(false)} className="border-b border-[var(--w-line)] py-4 text-[22px] font-medium tracking-[-0.01em]">
                {it.label}
              </a>
            ))}
          </nav>
          <div className="mt-6 text-[14px] uppercase tracking-[0.1em]">
            <span className="inline-flex rounded-full bg-[var(--w-surface)] px-4 py-2">
              <LocaleSwitch />
            </span>
          </div>
          {cta ? (
            preview ? (
              <span className="mt-auto inline-flex min-h-[52px] items-center justify-center rounded-full bg-[var(--w-accent)] px-6 text-[16px] font-medium text-[var(--w-on-accent)]">
                {cta.label}
              </span>
            ) : (
              <Link
                href={cta.href}
                onClick={() => setOpen(false)}
                className="mt-auto inline-flex min-h-[52px] items-center justify-center rounded-full bg-[var(--w-accent)] px-6 text-[16px] font-medium text-[var(--w-on-accent)]"
              >
                {cta.label}
              </Link>
            )
          ) : null}
        </div>
      ) : null}
    </>
  );
}
