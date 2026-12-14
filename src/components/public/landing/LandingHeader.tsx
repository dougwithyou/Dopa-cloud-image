'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type HeaderLink = { href: string; label: string };

/**
 * Encabezado de la página de reserva: el logo del fotógrafo a la izquierda y,
 * a la derecha, el idioma y "Reservar". En celular, un menú (hamburguesa) con
 * las secciones, el idioma y el botón de reservar.
 */
export function LandingHeader({
  logo,
  links,
  cta,
  localeSwitch,
  tone,
  overlay = false,
  labels,
}: {
  logo: ReactNode;
  links: HeaderLink[];
  cta: HeaderLink | null;
  localeSwitch: ReactNode;
  /** Color del texto: oscuro sobre fondo claro; claro sobre fondo oscuro o foto. */
  tone: 'light' | 'dark' | 'photo';
  /** Encima de la foto (con sombra arriba para que se lean el logo y el menú). */
  overlay?: boolean;
  labels: { menu: string; close: string };
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const onDark = tone !== 'light';
  return (
    <header
      className={cn(
        'z-30 w-full',
        overlay ? 'absolute inset-x-0 top-0' : 'relative',
        onDark ? 'text-white' : 'text-ink',
      )}
    >
      {overlay && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[120px] bg-gradient-to-b from-black/35 to-transparent" />
      )}
      <div className="relative flex items-center justify-between gap-4 py-3.5 pl-5 pr-3 md:px-8 lg:px-12 lg:py-5">
        {logo}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="font-body text-[15px] font-semibold opacity-90 hover:opacity-100">
              {l.label}
            </a>
          ))}
          <span className={cn('rounded-full px-3 py-1.5', onDark ? 'bg-black/40 text-white' : 'bg-parchment-dim text-ink')}>
            {localeSwitch}
          </span>
          {cta && (
            <a
              href={cta.href}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full px-5 font-body text-sm font-semibold transition hover:opacity-90',
                onDark ? 'bg-white text-[#1c1b19]' : 'bg-clay text-white',
              )}
            >
              {cta.label}
            </a>
          )}
        </nav>
        <button
          type="button"
          aria-label={open ? labels.close : labels.menu}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-full md:hidden"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <div className="relative mx-3 mb-3 rounded-2xl bg-white p-2 text-[#1c1b19] shadow-xl md:hidden">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-xl px-4 font-body text-base font-semibold hover:bg-black/5">
              {l.label}
            </a>
          ))}
          <div className="flex min-h-12 items-center px-4">{localeSwitch}</div>
          {cta && (
            <a href={cta.href} className="mt-1 flex min-h-12 items-center justify-center rounded-full bg-clay font-body text-base font-semibold text-white">
              {cta.label}
            </a>
          )}
        </div>
      )}
    </header>
  );
}
