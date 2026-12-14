import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { emphasisParts, pickBi, type BiText } from "@/lib/website/content";
import type { ResolvedImage, WebsiteView } from "@/lib/website/server";
import type { Translator } from "@/lib/public-i18n/core";
import type { ContactLink } from "@/lib/landing/studio-home";
import type { FilterSection } from "./PortfolioFilter";
import { ContactForm } from "./ContactForm";
import { BrandMark, type BrandSurface } from "@/components/public/BrandMark";
import { isDarkColor } from "@/lib/brand-logo";
import { MobileMenu, type MenuItem } from "./MobileMenu";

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

/** Datos que usan todas las plantillas (en el idioma pedido) y qué secciones se ven. */
export function siteData(view: WebsiteView) {
  const c = view.content;
  const tx = (value: BiText) => pickBi(view.locale, value);
  const hero = c.hero.images.map((i) => view.image(i)).filter((v): v is ResolvedImage => v !== null);
  const faq = c.faq.items.filter((i) => tx(i.q) && tx(i.a));
  const testimonials = c.testimonials.items.filter((i) => tx(i.quote));
  const hasPortfolio = view.portfolio.some((s) => s.photos.length > 0);
  return {
    c,
    tx,
    hero,
    aboutImg: view.image(c.about.image),
    faq,
    testimonials,
    show: {
      about: c.about.show,
      sessions: c.sessions.show && view.sessions.length > 0,
      portfolio: c.portfolio.show && hasPortfolio,
      testimonials: c.testimonials.show && testimonials.length > 0,
      faq: c.faq.show && faq.length > 0,
      contact: c.contact.show,
    },
  };
}

/** Iniciales del estudio (monograma cuando no hay logo). */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Preguntas frecuentes plegables (sin JavaScript). */
export function FaqList({
  items,
  tx,
  className,
  itemClass = "border-t border-current/15",
  qClass = "text-[15px] font-medium",
  aClass = "pb-4 text-[14px] leading-relaxed opacity-85",
}: {
  items: { q: BiText; a: BiText }[];
  tx: (v: BiText) => string;
  className?: string;
  itemClass?: string;
  qClass?: string;
  aClass?: string;
}) {
  return (
    <div className={className}>
      {items.map((item, i) => (
        <details key={i} className={cn("group", itemClass)}>
          <summary className={cn("flex cursor-pointer list-none items-start justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden", qClass)}>
            <span>{tx(item.q)}</span>
            <span aria-hidden className="mt-0.5 shrink-0 text-[18px] leading-none font-light transition group-open:rotate-45">+</span>
          </summary>
          <p className={aClass}>{tx(item.a)}</p>
        </details>
      ))}
    </div>
  );
}

/** Carpetas del portafolio para el filtro por pestañas (datos simples, aptos para el cliente). */
export function filterSections(portfolio: WebsiteView["portfolio"]): FilterSection[] {
  return portfolio
    .filter((s) => s.photos.length)
    .map((s) => ({ id: s.id, title: s.title, photos: s.photos.map((p) => ({ id: p.id, src: p.previewUrl, w: p.width, h: p.height })) }));
}

/** Formulario de contacto dentro de la sección "Contacto" de cada plantilla. */
export function WebsiteContactForm({
  view,
  t,
  preview,
  compact,
  tone,
}: TemplateProps & { compact?: boolean; tone?: "light" | "dark" | "accent" }) {
  if (!view.contactForm) return null;
  return (
    <ContactForm
      studio={view.studio.slug}
      source={view.formSource}
      locale={view.locale}
      preview={preview}
      compact={compact}
      tone={tone}
      copy={{
        name: t("formName"),
        email: t("formEmail"),
        phone: t("formPhone"),
        message: t("formMessage"),
        messagePlaceholder: t("formMessagePlaceholder"),
        send: t("formSend"),
        sending: t("formSending"),
        sent: t("formSent"),
        error: t("formError"),
        preview: t("formPreview"),
      }}
    />
  );
}

/**
 * Logo del fotógrafo en el sitio: elige la versión según el fondo (la paleta o
 * una foto) y lleva al inicio del estudio. En la vista previa no enlaza.
 */
export function WBrand({
  view,
  preview,
  surface,
  size = "header",
  className,
}: {
  view: WebsiteView;
  preview?: boolean;
  surface?: BrandSurface;
  size?: "header" | "footer" | "bio";
  className?: string;
}) {
  const s = surface ?? (isDarkColor(view.palette.bg) ? "dark" : "light");
  return (
    <BrandMark
      brand={{ name: view.studio.name, logoUrl: view.studio.logoUrl, logoDarkUrl: view.studio.logoDarkUrl }}
      surface={s}
      size={size}
      href={preview ? null : `/${view.studio.slug}`}
      className={className}
    />
  );
}

/** Menú del celular con las secciones visibles del sitio y el botón de reservar. */
export function WMenu({
  view,
  t,
  preview,
  show,
  className,
}: TemplateProps & {
  show: { about?: boolean; sessions?: boolean; portfolio?: boolean; contact?: boolean };
  className?: string;
}) {
  const items: MenuItem[] = [];
  if (show.about) items.push({ href: "#about", label: t("navAbout") });
  if (show.sessions) items.push({ href: "#sessions", label: t("navSessions") });
  if (show.portfolio) items.push({ href: "#portfolio", label: t("navPortfolio") });
  if (show.contact) items.push({ href: "#contact", label: t("navContact") });
  return (
    <MobileMenu
      items={items}
      cta={{ href: siteLinks(view).sessions, label: t("book") }}
      preview={preview}
      labels={{ open: t("menuOpen"), close: t("menuClose") }}
      className={className}
    />
  );
}
