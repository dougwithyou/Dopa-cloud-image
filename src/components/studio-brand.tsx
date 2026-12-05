/**
 * Marca del fotógrafo en lo que ve su cliente: el logo si lo subió; si no, el
 * nombre del negocio. Nunca la de Hi Dopa Cloud.
 */
export type StudioBrandInfo = { name: string; logoUrl: string | null };

export function StudioBrand({
  brand,
  size = "md",
  className = "",
}: {
  brand: StudioBrandInfo;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const logoH = size === "sm" ? "h-7 max-w-[140px]" : size === "lg" ? "h-14 max-w-[260px]" : "h-9 max-w-[180px]";
  const text = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";
  if (brand.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={brand.logoUrl} alt={brand.name} className={`${logoH} w-auto object-contain ${className}`} />
    );
  }
  return <span className={`${text} font-semibold tracking-tight ${className}`}>{brand.name}</span>;
}
