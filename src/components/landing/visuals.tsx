import { CheckIcon, DownloadIcon } from "@/components/icons";

/*
 * Fotos reales de Hi Dopa Studio (en /public/landing/photos, ya optimizadas) y
 * capturas reales de la plataforma para los mockups de la página principal.
 */

const PHOTOS: { src: string; pos: string }[] = [
  { src: "/landing/photos/p0.webp", pos: "center 35%" }, // Familia en Navidad
  { src: "/landing/photos/p1.webp", pos: "center 30%" }, // Boda civil
  { src: "/landing/photos/p2.webp", pos: "center 30%" }, // Mamá e hijo en otoño
  { src: "/landing/photos/p3.webp", pos: "center 30%" }, // Novia
  { src: "/landing/photos/p4.webp", pos: "center 22%" }, // Retrato corporativo
  { src: "/landing/photos/p5.webp", pos: "center 35%" }, // Maternidad
  { src: "/landing/photos/p6.webp", pos: "center 35%" }, // Bebé en Navidad
  { src: "/landing/photos/p7.webp", pos: "center 55%" }, // Familia caminando
  { src: "/landing/photos/p8.webp", pos: "center 30%" }, // Evento
  { src: "/landing/photos/p9.webp", pos: "center 40%" }, // Evento en grupo
];

export function Shot({ n, className = "" }: { n: number; className?: string }) {
  const photo = PHOTOS[n % PHOTOS.length];
  return (
    <span
      className={`block bg-neutral-200 ${className}`}
      style={{ backgroundImage: `url(${photo.src})`, backgroundSize: "cover", backgroundPosition: photo.pos }}
      aria-hidden
    />
  );
}

/** Captura real de la plataforma (en /public/landing/screens), según el idioma. */
export type Screen = { name: string; width: number; height: number };

export const SCREENS = {
  landing: { name: "landing", width: 560, height: 804 },
  slots: { name: "slots", width: 560, height: 912 },
  contract: { name: "contract", width: 560, height: 761 },
  galleryTop: { name: "gallery-top", width: 560, height: 1120 },
  invoice: { name: "invoice", width: 480, height: 751 },
  feedCal: { name: "feed-cal", width: 480, height: 572 },
  booking: { name: "booking", width: 600, height: 1298 },
  aiLanding: { name: "ai-landing", width: 600, height: 1298 },
  aiContract: { name: "ai-contract", width: 600, height: 1298 },
  feed: { name: "feed", width: 600, height: 1298 },
  gallery: { name: "gallery", width: 600, height: 1298 },
} satisfies Record<string, Screen>;

const screenSrc = (screen: Screen, locale: string) => `/landing/screens/${screen.name}-${locale === "es" ? "es" : "en"}.webp`;

/** Teléfono con una captura real de la pantalla completa. */
export function ScreenPhone({ screen, locale, alt, className = "" }: { screen: Screen; locale: string; alt: string; className?: string }) {
  return (
    <div className={`rounded-[40px] bg-neutral-950 p-2 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.5)] ${className}`}>
      <div className="overflow-hidden rounded-[32px] bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={screenSrc(screen, locale)} width={screen.width} height={screen.height} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
      </div>
    </div>
  );
}

/** Tarjeta con un recorte real de una pantalla (una parte del flujo). */
export function ScreenCard({ screen, locale, alt, className = "" }: { screen: Screen; locale: string; alt: string; className?: string }) {
  return (
    <div
      className={`overflow-hidden rounded-[22px] bg-white shadow-[0_30px_60px_-28px_rgb(0_0_0/0.5)] ring-1 ring-black/5 ${className}`}
      style={{ aspectRatio: `${screen.width} / ${screen.height}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={screenSrc(screen, locale)} width={screen.width} height={screen.height} alt={alt} loading="lazy" decoding="async" className="block h-full w-full object-cover object-top" />
    </div>
  );
}

/** Píldora flotante de confirmación (Guardar en Fotos, descargas…). */
export function FloatingChip({ children, tone = "white", className = "" }: { children: React.ReactNode; tone?: "white" | "dark"; className?: string }) {
  return (
    <span
      className={`flex items-center gap-2 rounded-full py-2 pr-4 pl-2 text-sm font-medium whitespace-nowrap shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)] ${
        tone === "dark" ? "bg-neutral-950 text-white" : "bg-white"
      } ${className}`}
      aria-hidden
    >
      {children}
    </span>
  );
}

export function ChipIcon({ kind }: { kind: "check" | "download" }) {
  return (
    <span className={`flex h-7 w-7 items-center justify-center rounded-full ${kind === "check" ? "bg-dash-yellow text-neutral-950" : "bg-dash-blue text-white"}`}>
      {kind === "check" ? <CheckIcon className="h-4 w-4" /> : <DownloadIcon className="h-4 w-4" />}
    </span>
  );
}

/** Línea curva decorativa de fondo (como un trazo continuo). */
export function SquiggleLine({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 400" fill="none" className={`pointer-events-none ${className}`} aria-hidden>
      <path
        d="M-20 330C80 330 120 250 170 190 230 120 330 70 380 120 430 170 360 250 300 220 230 185 290 60 400 40 500 22 560 90 640 60"
        stroke="currentColor"
        strokeWidth="22"
        strokeLinecap="round"
      />
    </svg>
  );
}
