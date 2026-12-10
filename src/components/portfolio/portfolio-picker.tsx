"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { CheckIcon } from "@/components/icons";
import { PORTFOLIO_BATCH, PORTFOLIO_SECTION_TITLE_MAX } from "@/lib/portfolio/portfolio";
import { addToPortfolio } from "@/app/dashboard/bookings/portfolio/actions";

export type PickerPhoto = { id: string; url: string; name: string };
const NEW = "__new__";

/**
 * Botón "Añadir al portafolio" de una galería: elige fotos y la carpeta (o
 * crea una), y las copia al portafolio en tandas pequeñas con progreso.
 */
export function PortfolioPicker({
  photos,
  sections,
  inPortfolio,
}: {
  photos: PickerPhoto[];
  sections: { id: string; title: string }[];
  inPortfolio: string[];
}) {
  const t = useI18n().t.bookings.portfolio;
  const p = t.picker;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [section, setSection] = useState(sections[0]?.id ?? NEW);
  const [newTitle, setNewTitle] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const already = new Set(inPortfolio);
  const busy = progress !== null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, busy]);

  function toggle(id: string) {
    setResult(null);
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit() {
    setError(null);
    setResult(null);
    if (selected.length === 0) return setError(t.errors.pick);
    if (section === NEW && !newTitle.trim()) return setError(t.errors.folder);
    let sectionId: string | null = section === NEW ? null : section;
    let added = 0;
    let skipped = 0;
    setProgress({ done: 0, total: selected.length });
    for (let i = 0; i < selected.length; i += PORTFOLIO_BATCH) {
      const batch = selected.slice(i, i + PORTFOLIO_BATCH);
      const res = await addToPortfolio({ assetIds: batch, sectionId, newTitle: sectionId ? null : newTitle });
      if (res.error) {
        setError(res.error);
        break;
      }
      sectionId = res.sectionId ?? sectionId;
      added += res.added ?? 0;
      skipped += res.skipped ?? 0;
      setProgress({ done: Math.min(i + batch.length, selected.length), total: selected.length });
    }
    setProgress(null);
    if (sectionId) setSection(sectionId);
    setNewTitle("");
    setSelected([]);
    setResult({ added, skipped });
    router.refresh();
  }

  return (
    <>
      <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>
        <span aria-hidden>★</span> {p.button}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={p.title}>
          <div className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] bg-white sm:rounded-[28px]">
            <div className="flex items-start justify-between gap-4 border-b border-black/5 p-5">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{p.title}</h2>
                <p className="mt-1 text-sm text-neutral-500">{p.lead}</p>
              </div>
              <button type="button" className="btn-secondary shrink-0 px-4" onClick={() => setOpen(false)} disabled={busy}>
                {p.close}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {photos.length === 0 ? (
                <p className="py-10 text-center text-sm text-neutral-500">{p.noPhotos}</p>
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                    <button type="button" className="rounded-full bg-neutral-100 px-3 py-1.5 font-medium hover:bg-neutral-200" onClick={() => setSelected(photos.map((x) => x.id))}>
                      {p.selectAll}
                    </button>
                    {selected.length > 0 ? (
                      <button type="button" className="rounded-full px-3 py-1.5 text-neutral-500 hover:text-neutral-950" onClick={() => setSelected([])}>
                        {p.clear}
                      </button>
                    ) : null}
                    <span className="ml-auto text-neutral-500">{p.selected(selected.length)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                    {photos.map((photo) => {
                      const on = selected.includes(photo.id);
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => toggle(photo.id)}
                          aria-pressed={on}
                          className={`relative aspect-square overflow-hidden rounded-xl bg-neutral-100 transition ${on ? "ring-4 ring-dash-blue" : ""}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 */}
                          <img src={photo.url} alt={photo.name} loading="lazy" className={`h-full w-full object-cover transition ${on ? "scale-95 rounded-lg" : ""}`} />
                          {on ? (
                            <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-dash-blue text-white">
                              <CheckIcon className="h-3.5 w-3.5" />
                            </span>
                          ) : null}
                          {already.has(photo.id) ? (
                            <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">★ {p.inPortfolio}</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="space-y-3 border-t border-black/5 p-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex-1">
                  <span className="mb-1 block text-xs font-medium text-neutral-500">{p.folder}</span>
                  <select className="input w-full" value={section} onChange={(e) => setSection(e.target.value)} disabled={busy}>
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                    <option value={NEW}>{p.newFolderOption}</option>
                  </select>
                </label>
                {section === NEW ? (
                  <label className="flex-1">
                    <span className="mb-1 block text-xs font-medium text-neutral-500">{p.newFolderName}</span>
                    <input
                      className="input w-full"
                      value={newTitle}
                      maxLength={PORTFOLIO_SECTION_TITLE_MAX}
                      placeholder={t.newFolderPlaceholder}
                      onChange={(e) => setNewTitle(e.target.value)}
                      disabled={busy}
                    />
                  </label>
                ) : null}
              </div>
              {error ? <p className="text-sm text-red-600">{error}</p> : null}
              {result ? (
                <p className="text-sm text-green-700">
                  {p.done(result.added)} {result.skipped > 0 ? p.skipped(result.skipped) : ""}{" "}
                  <Link href="/dashboard/bookings/portfolio" className="font-semibold underline">
                    {p.view}
                  </Link>
                </p>
              ) : null}
              <button type="button" className="btn-primary w-full" onClick={submit} disabled={busy || selected.length === 0}>
                {progress ? p.adding(progress.done, progress.total) : p.add(selected.length)}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
