/* Cinta decorativa de la portada y firma de la demo de contratos (solo SVG). */

/** Cinta gruesa con el degradado amarillo → azul, de fondo. */
export function GradientRibbon({ className = "", id = "ribbon" }: { className?: string; id?: string }) {
  return (
    <svg viewBox="0 0 800 600" fill="none" className={`pointer-events-none ${className}`} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="800" y2="600" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f6c143" />
          <stop offset="0.45" stopColor="#fcf1d5" />
          <stop offset="0.6" stopColor="#ddeffd" />
          <stop offset="1" stopColor="#55aef0" />
        </linearGradient>
      </defs>
      <path
        d="M-40 520C120 520 170 380 260 300 380 190 520 260 520 360 520 450 400 470 380 380 350 250 520 80 840 60"
        stroke={`url(#${id})`}
        strokeWidth="70"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Firma a mano alzada (SVG). */
export function SignatureScribble({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 60" fill="none" className={className} aria-hidden>
      <path
        d="M6 44c10-2 16-30 26-30 9 0-4 34 8 34 10 0 12-22 20-22 7 0 2 16 10 16 9 0 13-26 24-26 8 0 3 22 12 22 10 0 18-12 30-14 10-2 20 4 40 0"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

