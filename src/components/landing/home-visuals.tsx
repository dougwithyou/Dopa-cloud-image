import { CalendarIcon, CheckIcon, ClockIcon, DownloadIcon, LockIcon, MapPinIcon } from "@/components/icons";
import { Shot, type Photo } from "@/components/landing/visuals";

const GALLERY_SHOTS: Photo[] = ["family-autumn-480x600", "swing-480x600", "shoulders-480x600", "forest-480x600", "baby-santa-480x600", "family-tree-480x600"];

/*
 * Cinta decorativa de la portada, firma de la demo de contratos y las
 * pantallas de "Cómo funciona": maquetas hechas en código con fotos reales,
 * con el aspecto de lo que ven los clientes de un estudio.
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


export type StepMockText = {
  studio: string;
  session: string;
  dates: string;
  location: string;
  book: string;
  pickTime: string;
  day: string;
  times: readonly string[];
  taken: string;
  deposit: string;
  secure: string;
  contract: string;
  client: string;
  clauses: readonly { title: string; text: string }[];
  signed: string;
  gallery: string;
  photos: string;
  favorites: string;
  downloadAll: string;
};

const TERRA = "bg-[#b4532f] text-white";
const CARD = "w-[262px] overflow-hidden rounded-[24px] bg-[#f6f1ea] text-[#2b211c] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.6)] ring-1 ring-white/10";

function StudioBar({ name, dark = false }: { name: string; dark?: boolean }) {
  return (
    <p className={`text-[9px] font-semibold tracking-[0.22em] uppercase ${dark ? "text-white/85" : "text-[#8a7a6e]"}`}>{name}</p>
  );
}

/** Paso 1: la página de la sesión publicada. */
export function LandingStepMock({ text }: { text: StepMockText }) {
  return (
    <div className={CARD} aria-hidden>
      <div className="relative">
        <Shot p="family-tree-640x512" className="aspect-[5/4]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/30" />
        <div className="absolute inset-x-0 top-0 p-3">
          <StudioBar name={text.studio} dark />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
          <p className="text-[9px] font-semibold tracking-[0.18em] text-[#f3c9a8] uppercase">{text.dates}</p>
          <p className="mt-0.5 text-[22px] leading-[1.05] font-bold tracking-tight">{text.session}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-3.5 py-3">
        <span className="flex items-center gap-1 text-[11px] text-[#6f625a]">
          <MapPinIcon className="h-3.5 w-3.5" /> {text.location}
        </span>
        <span className={`rounded-md px-3 py-1.5 text-[10px] font-semibold tracking-[0.08em] uppercase ${TERRA}`}>
          {text.book} · $150
        </span>
      </div>
    </div>
  );
}

/** Paso 2: el cliente elige horario y paga. */
export function SlotsStepMock({ text }: { text: StepMockText }) {
  return (
    <div className={`${CARD} p-3.5`} aria-hidden>
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-bold tracking-tight">{text.pickTime}</p>
        <span className="flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-medium">
          <CalendarIcon className="h-3 w-3" /> {text.day}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {text.times.map((time, i) => {
          const taken = i === 0 || i === 1 || i === 3;
          const chosen = i === 4;
          return (
            <span
              key={time}
              className={`rounded-md border py-1.5 text-center text-[11px] leading-tight font-medium ${
                chosen ? `border-transparent ${TERRA}` : taken ? "border-[#e4dbd0] text-[#b3a79d]" : "border-[#dcd1c5] bg-white"
              }`}
            >
              <span className={taken ? "line-through" : ""}>{time}</span>
              {taken ? <span className="block text-[8px] tracking-[0.1em] uppercase">{text.taken}</span> : null}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-white px-3 py-2">
        <span className="text-[11px] leading-tight">
          <b className="block text-[12px]">{text.session}</b>
          <span className="flex items-center gap-1 text-[#6f625a]">
            <ClockIcon className="h-3 w-3" /> 11:00 · 20 min
          </span>
        </span>
        <span className="text-[15px] font-bold">$150</span>
      </div>
      <span className={`mt-2 block rounded-md py-2 text-center text-[11px] font-semibold tracking-[0.06em] uppercase ${TERRA}`}>{text.deposit}</span>
      <p className="mt-1.5 flex items-center justify-center gap-1 text-[9px] text-[#8a7a6e]">
        <LockIcon className="h-2.5 w-2.5" /> {text.secure}
      </p>
    </div>
  );
}

/** Paso 3: contrato firmado con el dedo. */
export function ContractStepMock({ text }: { text: StepMockText }) {
  return (
    <div className={`${CARD} bg-white p-4`} aria-hidden>
      <StudioBar name={text.studio} />
      <p className="mt-1.5 text-[14px] leading-tight font-bold tracking-tight">{text.contract}</p>
      <p className="mt-0.5 text-[10px] text-[#8a7a6e]">{text.client}</p>
      <div className="mt-2.5 space-y-1.5 border-t border-black/[0.07] pt-2.5">
        {text.clauses.map((c) => (
          <p key={c.title} className="text-[10px] leading-snug text-[#5c514a]">
            <b className="text-[#2b211c]">{c.title}</b> {c.text}
          </p>
        ))}
      </div>
      <div className="mt-2.5 rounded-xl border border-dashed border-[#d9cfc4] bg-[#fbf8f4] px-3 pt-1 pb-1.5">
        <SignatureScribble className="h-9 w-40 text-[#1f3b8f]" />
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-[#2f7a4a]">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2f7a4a] text-white">
          <CheckIcon className="h-2.5 w-2.5" />
        </span>
        {text.signed}
      </p>
    </div>
  );
}

function Heart({ on }: { on: boolean }) {
  return (
    <span className="absolute bottom-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-white/90">
      <svg viewBox="0 0 24 24" className={`h-3 w-3 ${on ? "fill-[#e0245e] text-[#e0245e]" : "fill-none text-neutral-700"}`} stroke="currentColor" strokeWidth="2">
        <path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3.3 5 6.8 5c2 0 3.4 1.1 4.2 2.4h2C13.8 6.1 15.2 5 17.2 5c3.5 0 5.6 3.6 4.3 6.8C19.5 16.4 12 21 12 21z" />
      </svg>
    </span>
  );
}

/** Paso 4: la galería entregada, con favoritas. */
export function GalleryStepMock({ text }: { text: StepMockText }) {
  return (
    <div className={`${CARD} bg-white p-2.5`} aria-hidden>
      <div className="px-1 pt-1 pb-2">
        <p className="font-serif text-[13px] tracking-[0.14em] uppercase">{text.gallery}</p>
        <p className="text-[9px] text-[#8a7a6e]">
          {text.photos} · {text.studio}
        </p>
        <div className="mt-2 flex gap-1.5">
          <span className="rounded-sm border border-neutral-900 px-2 py-1 text-[8px] font-semibold tracking-[0.12em] uppercase">♥ {text.favorites}</span>
          <span className="flex items-center gap-1 rounded-sm bg-neutral-900 px-2 py-1 text-[8px] font-semibold tracking-[0.12em] text-white uppercase">
            <DownloadIcon className="h-2.5 w-2.5" /> {text.downloadAll}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {GALLERY_SHOTS.map((p, i) => (
          <span key={p} className="relative">
            <Shot p={p} className="aspect-[4/5] rounded-[3px]" />
            <Heart on={i === 0 || i === 2 || i === 4} />
          </span>
        ))}
      </div>
    </div>
  );
}
