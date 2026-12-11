import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { emphasisParts } from "@/lib/website/content";
import type { ResolvedImage, WebsiteView } from "@/lib/website/server";
import type { Translator } from "@/lib/public-i18n/core";
import type { ContactLink } from "@/lib/landing/studio-home";

/** Lo que recibe cada plantilla. `preview`: vista previa del panel (sin enlaces vivos a otras páginas). */
export type TemplateProps = { view: WebsiteView; t: Translator; preview?: boolean };

/** Foto recortada (cubre su caja) con su punto de enfoque; sin foto, un bloque del color de la paleta. */
export function WImg({ img, alt, className, eager }: { img: ResolvedImage | null; alt: string; className?: string; eager?: boolean }) {
  if (!img) return <div aria-hidden className={cn("bg-[var(--w-surface)]", className)} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 o del bucket del estudio
    <img
      src={img.src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={cn("object-cover", className)}
      style={{ objectPosition: img.position }}
    />
  );
}

/** Texto con **énfasis**: el énfasis toma la clase `emClass`. */
export function Emph({ value, emClass }: { value: string; emClass: string }) {
  return (
    <>
      {emphasisParts(value).map((part, i) =>
        part.em ? (
          <span key={i} className={emClass}>
            {part.text}
          </span>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/** Quita los ** del énfasis (para textos que no lo muestran). */
export const plain = (value: string) => value.replace(/\*\*/g, "");

/** Rutas del estudio (el proxy las acorta en su dirección propia). */
export function siteLinks(view: WebsiteView) {
  const base = `/${view.studio.slug}`;
  return {
    sessions: `${base}/sesiones`,
    portfolio: `${base}/portfolio`,
    portfolioSection: (slug: string) => `${base}/portfolio/${slug}`,
    landing: (slug: string) => `${base}/${slug}`,
  };
}

/** Enlace a otra página del estudio; en la vista previa no navega fuera del panel. */
export function WLink({ href, preview, className, children }: { href: string; preview?: boolean; className?: string; children: ReactNode }) {
  if (preview) return <span className={className}>{children}</span>;
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

const ICON_PATHS: Record<ContactLink["kind"], ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </>
  ),
  whatsapp: <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z" />,
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  website: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
};

export function ContactIcon({ kind, className = "h-4 w-4" }: { kind: ContactLink["kind"]; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICON_PATHS[kind]}
    </svg>
  );
}

/** Flecha en círculo (↘ o ↗). */
export function ArrowDot({ dir = "down", className }: { dir?: "down" | "up" | "right"; className?: string }) {
  const d = dir === "down" ? "M8 8l8 8M16 9v7H9" : dir === "up" ? "M8 16l8-8M9 8h7v7" : "M6 12h12M13 7l5 5-5 5";
  return (
    <span className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border", className)} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        <path d={d} />
      </svg>
    </span>
  );
}

/** Primeras fotos del portafolio, intercaladas entre carpetas. */
export function portfolioPhotos(view: WebsiteView, max: number) {
  const out: { id: string; src: string; section: string; w: number; h: number }[] = [];
  for (let i = 0; out.length < max; i++) {
    const row = view.portfolio.filter((s) => s.photos[i]);
    if (!row.length) break;
    for (const s of row) {
      if (out.length >= max) break;
      const p = s.photos[i];
      out.push({ id: p.id, src: p.previewUrl, section: s.title, w: p.width, h: p.height });
    }
  }
  return out;
}
