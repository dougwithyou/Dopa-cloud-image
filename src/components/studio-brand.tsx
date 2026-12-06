/**
 * Marca del fotógrafo en lo que ve su cliente: el logo si lo subió; si no, el
 * nombre del negocio. Nunca la de Hi Dopa Cloud. Puede tener un logo para
 * fondos claros (logoUrl) y otro para fondos oscuros (logoDarkUrl).
 */
export type StudioBrandInfo = { name: string; logoUrl: string | null; logoDarkUrl?: string | null };

import { pickLogo, type BrandTone } from "@/lib/brand-logo";

export { isDarkColor, pickLogo, type BrandTone } from "@/lib/brand-logo";

export function StudioBrand({
  brand,
  size = "md",
  tone = "light",
  className = "",
}: {
  brand: StudioBrandInfo;
  size?: "sm" | "md" | "lg";
  /** Fondo sobre el que va la marca. */
  tone?: BrandTone;
  className?: string;
}) {
  const logoH = size === "sm" ? "h-7 max-w-[140px]" : size === "lg" ? "h-14 max-w-[260px]" : "h-9 max-w-[180px]";
  const text = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  const logo = pickLogo(brand, tone);
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt={brand.name} className={`${logoH} w-auto object-contain ${className}`} />
    );
  }
  return <span className={`${text} font-semibold tracking-tight ${className}`}>{brand.name}</span>;
}
