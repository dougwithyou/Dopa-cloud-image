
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
