import { cn } from "@/lib/cn";

/** Marca del fotógrafo: su logo principal y, si lo subió, el de fondos oscuros. */
export type BrandInfo = { name: string; logoUrl: string | null; logoDarkUrl?: string | null };

/** Fondo sobre el que va el logo: claro, oscuro liso o una foto. */
export type BrandSurface = "light" | "dark" | "photo";

const IMG: Record<"header" | "footer" | "bio", { plain: string; pill: string; name: string }> = {
  header: {
    plain: "h-8 max-w-[140px] md:h-9 lg:h-10 lg:max-w-[180px]",
    pill: "h-6 max-w-[120px] lg:h-7 lg:max-w-[160px]",
    name: "text-[18px] lg:text-[20px]",
  },
  footer: { plain: "h-7 max-w-[160px]", pill: "h-5 max-w-[140px]", name: "text-[17px]" },
  bio: { plain: "h-16 max-w-[220px]", pill: "h-12 max-w-[200px]", name: "text-[22px]" },
};

/**
 * Logo del fotógrafo para todas las plantillas públicas. En fondo claro usa el
 * principal; en fondo oscuro, el de fondo oscuro; sobre foto (o si falta el de
 * fondo oscuro), el principal dentro de una pastilla blanca. Sin logo, el nombre del estudio en Inter
 * Tight, sin efectos. Tocarlo lleva al inicio del estudio.
 */
export function BrandMark({
  brand,
  surface = "light",
  size = "header",
  href,
  className,
}: {
  brand: BrandInfo;
  surface?: BrandSurface;
  size?: "header" | "footer" | "bio";
  /** Inicio del estudio; null para no enlazar (vistas previas). */
  href?: string | null;
  className?: string;
}) {
  const s = IMG[size];
  let inner: React.ReactNode;
  // Sobre foto, la pastilla blanca con el logo principal se lee con cualquier foto;
  // el logo para fondo oscuro queda para fondos oscuros lisos (o si no hay principal).
  if (surface === "dark" && brand.logoDarkUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- logo subido por el fotógrafo
    inner = <img src={brand.logoDarkUrl} alt={brand.name} className={cn("block w-auto object-contain", s.plain)} />;
  } else if (surface === "photo" && brand.logoDarkUrl && !brand.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- logo subido por el fotógrafo
    inner = <img src={brand.logoDarkUrl} alt={brand.name} className={cn("block w-auto object-contain", s.plain)} />;
  } else if (brand.logoUrl && surface === "light") {
    // eslint-disable-next-line @next/next/no-img-element -- logo subido por el fotógrafo
    inner = <img src={brand.logoUrl} alt={brand.name} className={cn("block w-auto object-contain", s.plain)} />;
  } else if (brand.logoUrl) {
    inner = (
      <span className="inline-flex items-center rounded-full bg-white px-3 py-2 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo subido por el fotógrafo */}
        <img src={brand.logoUrl} alt={brand.name} className={cn("block w-auto object-contain", s.pill)} />
      </span>
    );
  } else {
    inner = (
      <span className={cn("block max-w-[60vw] truncate whitespace-nowrap font-semibold tracking-[-0.01em] [font-family:var(--tf-inter-tight),system-ui,sans-serif]", s.name)}>
        {brand.name}
      </span>
    );
  }
  if (!href) return <span className={cn("inline-flex items-center", className)}>{inner}</span>;
  return (
    <a href={href} className={cn("inline-flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4", className)}>
      {inner}
    </a>
  );
}
