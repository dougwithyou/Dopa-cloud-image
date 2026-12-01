import { CheckIcon, MapPinIcon } from "@/components/icons";
import { Shot } from "@/components/landing/visuals";

/*
 * Ilustraciones de la portada nueva (solo CSS y SVG, sin fotos de stock):
 * abanico de fotos, cinta con el degradado de la marca, teléfono con una
 * página de reserva y tarjetas pequeñas de contrato, factura y galería.
 */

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

const FAN = [
  { n: 1, off: -3 },
  { n: 5, off: -2 },
  { n: 0, off: -1 },
  { n: 4, off: 0 },
  { n: 3, off: 1 },
  { n: 6, off: 2 },
  { n: 2, off: 3 },
];

/** Abanico de fotos inclinadas, en arco (como una entrega recién publicada). */
export function PhotoFan({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      {FAN.map(({ n, off }) => (
        <span
          key={off}
          className="absolute top-0 block w-[30%] max-w-[210px] rounded-[20px] bg-white p-1.5 shadow-[0_30px_60px_-25px_rgb(0_0_0/0.6)] sm:p-2"
          style={{
            left: `calc(50% + ${off * 15.5}%)`,
            transform: `translateX(-50%) translateY(${off * off * 9}%) rotate(${off * 7}deg)`,
            zIndex: 10 - Math.abs(off),
          }}
        >
          <Shot n={n} className="aspect-[4/5] rounded-[15px]" />
        </span>
      ))}
    </div>
  );
}

type MockText = {
  session: string;
  location: string;
  day: string;
  times: readonly string[];
  people: string;
  pay: string;
};

/** Teléfono con una página de reserva: portada, horarios y botón de pago. */
export function BookingPhone({ text, className = "" }: { text: MockText; className?: string }) {
  return (
    <div className={`rounded-[46px] bg-neutral-950 p-2.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)] ring-1 ring-white/10 ${className}`} aria-hidden>
      <div className="overflow-hidden rounded-[38px] bg-white text-neutral-950">
        <div className="relative">
          <Shot n={0} className="aspect-[4/3.4]" />
          <span className="absolute top-3 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-neutral-950" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-white">
            <p className="text-[15px] leading-tight font-semibold">{text.session}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/80">
              <MapPinIcon className="h-3 w-3" /> {text.location}
            </p>
          </div>
        </div>
        <div className="space-y-3 p-4">
          <p className="text-xs font-semibold">{text.day}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {text.times.map((time, i) => (
              <span
                key={time}
                className={`rounded-full py-1.5 text-center text-[11px] font-medium ${
                  i === 2 ? "bg-dash-yellow" : i === 4 ? "bg-[#f4f4f7] text-neutral-300 line-through" : "bg-[#f4f4f7]"
                }`}
              >
                {time}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-neutral-500">{text.people}</p>
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-dash-bg p-1.5 pl-3">
            <span className="text-lg font-semibold tracking-tight">$150</span>
            <span className="rounded-full bg-neutral-950 px-3 py-2 text-[11px] font-semibold text-white">{text.pay}</span>
          </div>
        </div>
      </div>
    </div>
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

/** Contrato firmado en miniatura. */
export function ContractMini({ title, signedBy, className = "" }: { title: string; signedBy: string; className?: string }) {
  return (
    <div className={`rounded-[22px] bg-white p-4 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <p className="text-sm font-semibold">{title}</p>
      <div className="mt-2 space-y-1.5">
        <span className="block h-1.5 w-full rounded-full bg-neutral-200" />
        <span className="block h-1.5 w-11/12 rounded-full bg-neutral-200" />
        <span className="block h-1.5 w-4/5 rounded-full bg-neutral-200" />
        <span className="block h-1.5 w-2/3 rounded-full bg-neutral-200" />
      </div>
      <SignatureScribble className="mt-3 h-8 w-36 text-dash-blue" />
      <div className="mt-1 flex items-center gap-1.5 border-t border-black/10 pt-2 text-[11px] text-neutral-500">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-dash-yellow text-neutral-950">
          <CheckIcon className="h-2.5 w-2.5" />
        </span>
        {signedBy}
      </div>
    </div>
  );
}

/** Factura pagada en miniatura. */
export function InvoiceMini({
  title,
  lines,
  paid,
  className = "",
}: {
  title: string;
  lines: readonly string[];
  paid: string;
  className?: string;
}) {
  return (
    <div className={`rounded-[22px] bg-white p-4 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{title}</p>
        <span className="rounded-full bg-dash-blue-soft px-2 py-0.5 text-[10px] font-semibold">{paid}</span>
      </div>
      <div className="mt-3 space-y-1.5 text-[11px]">
        <p className="flex justify-between">
          <span>{lines[0]}</span>
          <span>$150</span>
        </p>
        <p className="flex justify-between">
          <span>{lines[1]}</span>
          <span>$90</span>
        </p>
      </div>
      <p className="mt-2 flex justify-between border-t border-black/10 pt-2 text-sm font-semibold">
        <span>Total</span>
        <span>$240</span>
      </p>
    </div>
  );
}

/** Galería entregada en miniatura. */
export function GalleryMini({ title, count, className = "" }: { title: string; count: string; className?: string }) {
  return (
    <div className={`rounded-[22px] bg-white p-2 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <div className="grid grid-cols-3 gap-1">
        {[4, 0, 5, 2, 3, 1].map((n) => (
          <Shot key={n} n={n} className="aspect-square rounded-lg" />
        ))}
      </div>
      <p className="mt-2 px-1 text-xs font-semibold">{title}</p>
      <p className="px-1 pb-1 text-[11px] text-neutral-500">{count}</p>
    </div>
  );
}

/** Horarios en miniatura (paso "reserva y paga"). */
export function SlotsMini({ day, times, className = "" }: { day: string; times: readonly string[]; className?: string }) {
  return (
    <div className={`rounded-[22px] bg-white p-4 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <p className="text-xs font-semibold">{day}</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {times.map((time, i) => (
          <span key={time} className={`rounded-full py-1.5 text-center text-[11px] font-medium ${i === 2 ? "bg-dash-yellow" : "bg-[#f4f4f7]"}`}>
            {time}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Página de la sesión en miniatura (paso "publica"). */
export function LandingMini({ title, className = "" }: { title: string; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[22px] bg-white text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <Shot n={0} className="aspect-[16/9]" />
      <div className="flex items-center justify-between gap-2 p-3">
        <p className="text-xs leading-tight font-semibold">{title}</p>
        <span className="shrink-0 rounded-full bg-neutral-950 px-2.5 py-1 text-[10px] font-semibold text-white">$150</span>
      </div>
    </div>
  );
}
