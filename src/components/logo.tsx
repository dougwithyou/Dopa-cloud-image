import { APP_NAME } from "@/lib/env";

/**
 * Marca: el Sello DP en blanco y negro. Un cuadrado redondeado con la D (de
 * Douglas) en contorno y la P (de Paola) rellena, compartiendo el mismo trazo.
 * `inverted`: sello blanco con la DP negra, para fondos oscuros.
 * `bare`: solo las letras, sin el cuadro (toman el color del texto).
 */
export function LogoMark({
  className = "h-9 w-9",
  inverted = false,
  bare = false,
}: {
  className?: string;
  inverted?: boolean;
  bare?: boolean;
}) {
  const tile = inverted ? "#ffffff" : "#0a0a0a";
  const ink = bare ? "currentColor" : inverted ? "#0a0a0a" : "#ffffff";
  return (
    <svg viewBox={bare ? "9 9 48 48" : "0 0 64 64"} className={`shrink-0 ${className}`} aria-hidden="true">
      {bare ? null : <rect width="64" height="64" rx="15" fill={tile} />}
      <path d="M22 13.5 H33 A19 19 0 0 1 33 51.5 H22" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <path d="M22 21 H30 A7.5 7.5 0 0 1 30 36 H22 Z" fill={ink} />
      <rect x="13" y="11" width="10" height="43" rx="2.5" fill={ink} />
    </svg>
  );
}

export function Logo({ markClassName, inverted, bare }: { markClassName?: string; inverted?: boolean; bare?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <LogoMark className={markClassName} inverted={inverted} bare={bare} />
      {APP_NAME}
    </span>
  );
}
