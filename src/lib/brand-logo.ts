// Elección del logo del fotógrafo según el fondo (funciones puras).

export type BrandTone = "light" | "dark";

/**
 * Logo para un fondo: en claro, el de fondo claro; en oscuro, el de fondo
 * oscuro o, si no hay, el principal. Null: se muestra el nombre.
 */
export function pickLogo(brand: { logoUrl: string | null; logoDarkUrl?: string | null }, tone: BrandTone = "light"): string | null {
  return tone === "dark" ? (brand.logoDarkUrl ?? brand.logoUrl ?? null) : (brand.logoUrl ?? null);
}

/** ¿El color (#rrggbb) es oscuro? Para elegir el logo según el fondo. */
export function isDarkColor(hex: string): boolean {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!m) return false;
  const [r, g, b] = m.slice(1).map((v) => parseInt(v, 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
}

