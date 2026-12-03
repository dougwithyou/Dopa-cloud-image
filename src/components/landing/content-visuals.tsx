import { CheckIcon } from "@/components/icons";
import { Shot } from "@/components/landing/visuals";

/*
 * Ilustraciones de "Contenido para redes": la carpeta compartida de siempre
 * frente al feed que recibe el cliente. Solo CSS, sin logos de terceros.
 */

function FileGlyph({ kind }: { kind: "img" | "video" | "zip" | "doc" }) {
  const tone = { img: "bg-neutral-300", video: "bg-neutral-400", zip: "bg-neutral-300", doc: "bg-neutral-400" }[kind];
  const label = { img: "JPG", video: "MP4", zip: "ZIP", doc: "DOC" }[kind];
  return (
    <span className={`flex h-7 w-6 shrink-0 items-end justify-center rounded-[4px] pb-0.5 text-[7px] font-bold text-white ${tone}`}>
      {label}
    </span>
  );
}

/** "Antes": una carpeta compartida con archivos sueltos y un documento de copies aparte. */
export function SharedFolderMock({
  title,
  files,
  doubts,
  className = "",
}: {
  title: string;
  files: readonly string[];
  doubts: readonly string[];
  className?: string;
}) {
  const kindOf = (name: string): "img" | "video" | "zip" | "doc" =>
    /\.mp4$/i.test(name) ? "video" : /\.zip$/i.test(name) ? "zip" : /\.docx?$/i.test(name) ? "doc" : "img";
  return (
    <div className={`relative ${className}`} aria-hidden>
      <div className="rounded-[26px] bg-white/80 p-4 text-neutral-500 shadow-[0_24px_50px_-30px_rgb(0_0_0/0.4)]">
        <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
          <span className="relative h-5 w-7 rounded-[4px] bg-neutral-300 before:absolute before:-top-1 before:left-0 before:h-2 before:w-3 before:rounded-t-[3px] before:bg-neutral-300" />
          <span className="text-sm font-semibold text-neutral-600">{title}</span>
          <span className="ml-auto text-[11px]">{files.length}+</span>
        </div>
        <ul className="divide-y divide-neutral-100">
          {files.map((f) => (
            <li key={f} className="flex items-center gap-3 py-2 font-mono text-[12px]">
              <FileGlyph kind={kindOf(f)} />
              <span className="truncate">{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {doubts.map((d) => (
          <span key={d} className="rounded-full bg-neutral-950/80 px-3 py-1.5 text-[12px] font-medium text-white">
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}

/** "Ahora": el post abierto en el teléfono, con carrusel, fecha y copy listo para copiar. */
export function FeedPostPhone({
  account,
  caption,
  copyLabel,
  scheduled,
  tabs,
  className = "",
}: {
  account: string;
  caption: string;
  copyLabel: string;
  scheduled: string;
  tabs: readonly string[];
  className?: string;
}) {
  return (
    <div className={`rounded-[44px] bg-neutral-950 p-2.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.5)] ${className}`} aria-hidden>
      <div className="overflow-hidden rounded-[36px] bg-white text-neutral-950">
        <div className="flex items-center justify-between px-6 pt-3 pb-1.5 text-[11px] font-semibold">
          <span>9:41</span>
          <span className="h-5 w-20 rounded-full bg-neutral-950" />
          <span className="flex gap-0.5">
            <span className="h-2 w-3 rounded-sm bg-neutral-950" />
            <span className="h-2 w-1 rounded-sm bg-neutral-950" />
          </span>
        </div>
        <div className="flex border-b border-neutral-200 text-[10px] font-semibold tracking-[0.08em] uppercase">
          <span className="flex-1 border-b border-neutral-950 py-2 text-center">{tabs[0]}</span>
          <span className="flex-1 py-2 text-center text-neutral-400">{tabs[1]}</span>
        </div>
        <div className="flex items-center gap-2.5 px-3.5 py-2.5">
          <span className="rounded-full bg-gradient-to-tr from-dash-yellow to-dash-blue p-[2px]">
            <Shot n={4} className="h-7 w-7 rounded-full border-2 border-white" />
          </span>
          <span className="text-[12px] font-semibold">{account}</span>
          <span className="ml-auto rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600">1/5</span>
        </div>
        {/* Carrusel: la primera foto y el borde de la siguiente. */}
        <div className="relative flex aspect-[4/5] overflow-hidden">
          <Shot n={0} className="h-full w-[88%] shrink-0" />
          <Shot n={6} className="ml-[2px] h-full w-[12%] shrink-0" />
        </div>
        <div className="flex justify-center gap-1 py-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === 0 ? "bg-dash-blue" : "bg-neutral-300"}`} />
          ))}
        </div>
        <div className="space-y-2 px-3.5 pb-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] text-neutral-700">
            <span className="h-2 w-2 rounded-[2px] border border-neutral-500" />
            {scheduled}
          </span>
          <p className="line-clamp-3 text-[11.5px] leading-snug">
            <b className="mr-1">{account}</b>
            {caption}
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 px-3 py-1.5 text-[11px] font-semibold text-white">
            <CheckIcon className="h-3 w-3" /> {copyLabel}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Mes en miniatura con los posts programados en sus días. */
export function MiniCalendar({ month, weekdays, className = "" }: { month: string; weekdays: readonly string[]; className?: string }) {
  // Diciembre empieza en martes; posts en los días marcados.
  const posts: Record<number, number> = { 2: 0, 5: 5, 9: 1, 12: 4, 16: 6, 19: 2, 23: 3, 24: 0, 30: 7 };
  const cells = [null, ...Array.from({ length: 31 }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return (
    <div className={`rounded-[22px] bg-white p-3 text-neutral-950 shadow-[0_24px_50px_-28px_rgb(0_0_0/0.45)] ${className}`} aria-hidden>
      <p className="px-1 pb-2 text-xs font-semibold capitalize">{month}</p>
      <div className="grid grid-cols-7 gap-[3px] text-center text-[8px] font-semibold text-neutral-400">
        {weekdays.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
        {cells.map((d, i) =>
          d ? (
            <span key={i} className="relative aspect-square overflow-hidden rounded-[4px] bg-neutral-100">
              {d in posts ? <Shot n={posts[d]} className="absolute inset-0" /> : null}
              <span className={`absolute top-0.5 left-1 text-[7px] ${d in posts ? "text-white" : "text-neutral-400"}`}>{d}</span>
            </span>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
    </div>
  );
}
