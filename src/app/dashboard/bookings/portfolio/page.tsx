import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { signDownloadUrl } from "@/lib/r2";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import {
  createPortfolioSection,
  deletePortfolioSection,
  movePortfolioItem,
  movePortfolioItemToSection,
  movePortfolioSection,
  removePortfolioItem,
  renamePortfolioSection,
  togglePortfolioSection,
} from "./actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.portfolio.meta };
}

/** Portafolio del estudio: el enlace, las carpetas y sus fotos. */
export default async function PortfolioPage() {
  const { supabase, creator } = await requireCreator();
  const t = (await getI18n()).t.bookings.portfolio;
  const [{ data: sections }, { data: items }, links] = await Promise.all([
    supabase.from("portfolio_sections").select("*").order("position").order("created_at"),
    supabase.from("portfolio_items").select("id, section_id, thumb_key, position, created_at").order("position").order("created_at"),
    creator.booking_slug ? studioLinks(creator) : Promise.resolve(null),
  ]);
  const url = links ? links.landing("portfolio") : null;
  const photos = await Promise.all(
    (items ?? []).map(async (item) => ({ ...item, url: await signDownloadUrl(item.thumb_key, { stableForDay: true }) })),
  );
  const list = sections ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="dash-title">{t.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{t.help}</p>
      </div>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">{t.linkTitle}</h2>
        {url ? (
          <>
            <p className="rounded-xl bg-neutral-100 px-4 py-3 font-semibold break-all">{url.replace(/^https?:\/\//, "")}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={url} label={t.copy} className="btn-primary" />
              <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                {t.open} ↗
              </a>
            </div>
            <p className="text-sm text-neutral-500">{t.hiddenHint}</p>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-800">{t.noLink}</p>
            <Link href="/dashboard/bookings/settings" className="btn-secondary">
              {t.chooseLink}
            </Link>
          </div>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-semibold">{t.foldersTitle}</h2>
          <form action={createPortfolioSection} className="flex w-full gap-2 sm:w-auto">
            <input name="title" required maxLength={60} placeholder={t.newFolderPlaceholder} aria-label={t.newFolder} className="input min-w-0 flex-1 sm:w-64" />
            <SubmitButton className="btn-primary shrink-0">{t.create}</SubmitButton>
          </form>
        </div>

        {list.length === 0 ? (
          <div className="rounded-2xl bg-neutral-50 p-6 text-center">
            <p className="font-semibold">{t.emptyTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-neutral-500">{t.emptyText}</p>
            <Link href="/dashboard/projects" className="btn-secondary mt-4">
              {t.goProjects}
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {list.map((section, si) => {
              const own = photos.filter((p) => p.section_id === section.id);
              const others = list.filter((s) => s.id !== section.id);
              return (
                <li key={section.id} className={`rounded-2xl border border-black/5 p-4 ${section.visible ? "" : "bg-neutral-50"}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action={renamePortfolioSection} className="flex min-w-0 flex-1 gap-2">
                      <input type="hidden" name="id" value={section.id} />
                      <input name="title" defaultValue={section.title} required maxLength={60} aria-label={t.newFolder} className="input min-w-0 flex-1 font-semibold" />
                      <SubmitButton className="btn-ghost shrink-0 px-3 text-sm">{t.rename}</SubmitButton>
                    </form>
                    <span className="text-sm text-neutral-500">
                      {t.photos(own.length)}
                      {section.visible ? "" : ` · ${t.hidden}`}
                    </span>
                    <div className="flex items-center">
                      {si > 0 ? (
                        <form action={movePortfolioSection}>
                          <input type="hidden" name="id" value={section.id} />
                          <input type="hidden" name="dir" value="up" />
                          <SubmitButton className="btn-ghost px-3 text-sm">
                            <span aria-label={t.up} title={t.up}>↑</span>
                          </SubmitButton>
                        </form>
                      ) : null}
                      {si < list.length - 1 ? (
                        <form action={movePortfolioSection}>
                          <input type="hidden" name="id" value={section.id} />
                          <input type="hidden" name="dir" value="down" />
                          <SubmitButton className="btn-ghost px-3 text-sm">
                            <span aria-label={t.down} title={t.down}>↓</span>
                          </SubmitButton>
                        </form>
                      ) : null}
                      <form action={togglePortfolioSection}>
                        <input type="hidden" name="id" value={section.id} />
                        <input type="hidden" name="visible" value={section.visible ? "false" : "true"} />
                        <SubmitButton className="btn-ghost px-3 text-sm">{section.visible ? t.hide : t.show}</SubmitButton>
                      </form>
                      <form action={deletePortfolioSection}>
                        <input type="hidden" name="id" value={section.id} />
                        <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={t.confirmDelete(section.title, own.length)}>
                          {t.delete}
                        </SubmitButton>
                      </form>
                    </div>
                  </div>

                  {own.length === 0 ? (
                    <p className="mt-3 text-sm text-neutral-500">{t.emptyFolder}</p>
                  ) : (
                    <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                      {own.map((photo, pi) => (
                        <li key={photo.id} className="space-y-1.5">
                          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-neutral-100">
                            {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de R2 */}
                            <img src={photo.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                            {pi === 0 ? (
                              <span className="absolute top-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">{t.cover}</span>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="flex">
                              {pi > 0 ? (
                                <form action={movePortfolioItem}>
                                  <input type="hidden" name="id" value={photo.id} />
                                  <input type="hidden" name="dir" value="up" />
                                  <SubmitButton className="btn-ghost px-2 text-sm">
                                    <span aria-label={t.left} title={t.left}>←</span>
                                  </SubmitButton>
                                </form>
                              ) : null}
                              {pi < own.length - 1 ? (
                                <form action={movePortfolioItem}>
                                  <input type="hidden" name="id" value={photo.id} />
                                  <input type="hidden" name="dir" value="down" />
                                  <SubmitButton className="btn-ghost px-2 text-sm">
                                    <span aria-label={t.right} title={t.right}>→</span>
                                  </SubmitButton>
                                </form>
                              ) : null}
                            </span>
                            <form action={removePortfolioItem}>
                              <input type="hidden" name="id" value={photo.id} />
                              <SubmitButton className="btn-ghost px-2 text-sm text-red-600">{t.remove}</SubmitButton>
                            </form>
                          </div>
                          {others.length ? (
                            <form action={movePortfolioItemToSection} className="flex gap-1">
                              <input type="hidden" name="id" value={photo.id} />
                              <select name="sectionId" aria-label={t.moveTo} className="input min-w-0 flex-1 px-2 py-1 text-xs" defaultValue="">
                                <option value="" disabled>
                                  {t.moveTo}
                                </option>
                                {others.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.title}
                                  </option>
                                ))}
                              </select>
                              <SubmitButton className="btn-ghost px-2 text-xs">OK</SubmitButton>
                            </form>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
