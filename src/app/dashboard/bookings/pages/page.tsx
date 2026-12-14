import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { getTemplate } from "@/lib/landing/templates";
import { pickText } from "@/lib/landing/copy";
import { SubmitButton } from "@/components/submit-button";
import { TemplateThumbnail } from "@/components/bookings/template-picker";
import { CopyButton } from "@/components/copy-button";
import { AutoSubmitSelect } from "@/components/bookings/auto-submit-select";
import { UpgradeNote } from "@/components/bookings/upgrade-note";
import { canAddLanding, limitsFor } from "@/lib/plans";
import type { WebsiteKind } from "@/lib/website/content";
import { landingGaps } from "@/lib/landing/readiness";
import { deleteLanding, duplicateLanding, moveLanding, setLandingStatus } from "../landing-actions";
import { deleteWebsitePage } from "../website/actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.pages.meta };
}

const BADGE = {
  draft: "bg-neutral-100 text-neutral-600",
  published: "bg-green-50 text-green-800",
  archived: "bg-neutral-200 text-neutral-500",
} as const;

const KIND_BADGE = {
  main: "bg-neutral-950 text-white",
  bio: "bg-violet-100 text-violet-800",
  booking: "bg-sky-50 text-sky-800",
  catalog: "bg-amber-50 text-amber-800",
} as const;

/** Todas las páginas del estudio: principal, bio-site, catálogo automático y páginas de reserva. */
export default async function PagesPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const p = t.bookings.pages;
  const l = t.bookings.landings;
  const [{ data: pages }, { data: sites }, links] = await Promise.all([
    supabase
      .from("landing_pages")
      .select("id, slug, template, status, headline_en, headline_es, hero_image_url, hero_focal_x, hero_focal_y, catalog_position, created_at, gallery, base_price_cents, subheadline_en, subheadline_es, about_body_en, about_body_es")
      .order("catalog_position", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase.from("studio_websites").select("kind, template, published"),
    creator.booking_slug ? studioLinks(creator) : Promise.resolve(null),
  ]);
  const list = pages ?? [];
  const site = (kind: WebsiteKind) => (sites ?? []).find((s) => s.kind === kind) ?? null;
  const main = site("main");
  const bio = site("bio");
  const plan = limitsFor(creator.plan);
  const canAdd = canAddLanding(plan, list.length);
  const limit = plan.landingLimit;
  const short = (url: string) => url.replace(/^https?:\/\//, "");

  const websiteRow = (kind: WebsiteKind) => {
    const row = kind === "main" ? main : bio;
    const name = kind === "main" ? p.mainName : p.bioName;
    const url = links ? (kind === "main" ? links.catalog : links.bio) : null;
    const editHref = kind === "bio" ? "/dashboard/bookings/website?kind=bio" : "/dashboard/bookings/website";
    if (!row) {
      return (
        <li className="flex flex-col gap-3 rounded-2xl border border-dashed border-black/15 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {name} <span className={`badge ml-1 ${KIND_BADGE[kind]}`}>{p.kinds[kind]}</span>
            </p>
            <p className="mt-1 text-sm text-neutral-500">{kind === "main" ? p.missingMain : p.missingBio}</p>
          </div>
          <Link href={`/dashboard/bookings/pages/new?kind=${kind}`} className="btn-secondary text-sm">
            + {p.create}
          </Link>
        </li>
      );
    }
    return (
      <li className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        {/* Miniatura en vivo de su propia página (1280 px achicados a 80 px). */}
        <div className="pointer-events-none relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-black/5 bg-neutral-100">
          <iframe
            title={name}
            src={`/preview/website?kind=${kind}`}
            loading="lazy"
            tabIndex={-1}
            aria-hidden
            className="origin-top-left border-0"
            style={{ width: 1280, height: 1707, transform: "scale(0.0625)" }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {name} <span className={`badge ml-1 ${KIND_BADGE[kind]}`}>{p.kinds[kind]}</span>{" "}
            <span className={`badge ${row.published ? BADGE.published : BADGE.draft}`}>{row.published ? p.live : p.draft}</span>
          </p>
          {url ? (
            <div className="mt-1 flex min-w-0 items-center gap-2 text-sm text-neutral-500">
              <span className="truncate">{short(url)}</span>
              {row.published ? <CopyButton text={url} /> : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <Link href={editHref} className="btn-primary text-sm">{p.edit}</Link>
          {url && row.published ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="btn-ghost px-3 text-sm">{p.open} ↗</a>
          ) : null}
          <form action={deleteWebsitePage}>
            <input type="hidden" name="kind" value={kind} />
            <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={kind === "main" ? p.confirmDeleteMain : p.confirmDeleteBio}>
              {p.delete}
            </SubmitButton>
          </form>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="dash-title">{p.title}</h1>
          <p className="mt-2 max-w-xl text-neutral-500">{p.help}</p>
        </div>
        <Link href="/dashboard/bookings/pages/new" className="btn-primary">+ {p.new}</Link>
      </div>

      {links ? (
        <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-neutral-500">{p.address}</p>
            <p className="truncate font-semibold">{short(links.catalog)}</p>
            <p className="mt-0.5 text-sm text-neutral-500">{p.rootShows(main?.published ? p.mainName : p.catalogName)}</p>
          </div>
          <CopyButton text={links.catalog} label={t.bookings.home.copy} />
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-800">{t.bookings.home.noAddress}</p>
          <Link href="/dashboard/bookings/settings" className="btn-secondary">{t.bookings.home.chooseAddress}</Link>
        </div>
      )}

      <ul className="space-y-3">
        {websiteRow("main")}
        {websiteRow("bio")}
        <li className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {p.catalogName} <span className={`badge ml-1 ${KIND_BADGE.catalog}`}>{p.kinds.catalog}</span>
            </p>
            <p className="mt-1 text-sm text-neutral-500">{p.catalogDesc}</p>
            {links ? <p className="mt-0.5 truncate text-sm text-neutral-500">{short(main?.published ? links.sessions : links.catalog)}</p> : null}
          </div>
          <Link href="/dashboard/bookings/home" className="btn-secondary text-sm">{p.edit}</Link>
        </li>
      </ul>

      <section className="space-y-3">
        <h2 className="font-semibold">
          {p.bookingTitle}
          {list.length ? <span className="ml-1 text-neutral-400">({list.length})</span> : null}
        </h2>
        {list.length > 0 ? (
          <ul className="space-y-3">
            {list.map((page) => {
              const option = getTemplate(page.template) ?? getTemplate("general")!;
              const title = pickText(locale, page.headline_en, page.headline_es).replaceAll("**", "") || l.untitled;
              const link = links ? links.landing(page.slug) : null;
              const gaps = page.status === "archived" ? [] : landingGaps({ ...page, gallery: page.gallery as { url?: string }[] });
              return (
                <li key={page.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="w-20 shrink-0">
                    {page.hero_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={page.hero_image_url}
                        alt=""
                        className="aspect-[3/4] w-full rounded-lg object-cover"
                        style={{ objectPosition: `${page.hero_focal_x}% ${page.hero_focal_y}%` }}
                      />
                    ) : (
                      <TemplateThumbnail option={option} brand={{ name: creator.business_name, logoUrl: creator.brand_logo_url, logoDarkUrl: creator.brand_logo_dark_url }} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {title} <span className={`badge ml-1 ${KIND_BADGE.booking}`}>{p.kinds.booking}</span>{" "}
                      <span className={`badge ${BADGE[page.status]}`}>{l.status[page.status]}</span>
                    </p>
                    {link ? (
                      <div className="mt-1 flex min-w-0 items-center gap-2 text-sm text-neutral-500">
                        <span className="truncate">{short(link)}</span>
                        <CopyButton text={link} />
                      </div>
                    ) : (
                      <p className="mt-1 text-sm text-neutral-500">
                        <Link href="/dashboard/bookings/settings" className="underline">{l.needSlug}</Link>
                      </p>
                    )}
                    {gaps.length ? (
                      <p className="mt-1 text-sm text-amber-800">
                        {l.gaps.title} {gaps.map((g) => l.gaps[g]).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <Link href={`/dashboard/bookings/landings/${page.id}`} className="btn-primary text-sm">{l.edit}</Link>
                    <form action={setLandingStatus}>
                      <input type="hidden" name="id" value={page.id} />
                      <AutoSubmitSelect
                        name="status"
                        defaultValue={page.status}
                        label={l.status[page.status]}
                        options={(["draft", "published", "archived"] as const).map((s) => ({ value: s, label: l.status[s] }))}
                      />
                    </form>
                    <form action={moveLanding}>
                      <input type="hidden" name="id" value={page.id} />
                      <input type="hidden" name="dir" value="up" />
                      <SubmitButton className="btn-ghost px-3 text-sm">
                        <span aria-label={l.moveUp} title={l.moveUp}>↑</span>
                      </SubmitButton>
                    </form>
                    <form action={moveLanding}>
                      <input type="hidden" name="id" value={page.id} />
                      <input type="hidden" name="dir" value="down" />
                      <SubmitButton className="btn-ghost px-3 text-sm">
                        <span aria-label={l.moveDown} title={l.moveDown}>↓</span>
                      </SubmitButton>
                    </form>
                    {canAdd ? (
                      <form action={duplicateLanding}>
                        <input type="hidden" name="id" value={page.id} />
                        <SubmitButton className="btn-ghost px-3 text-sm">{l.duplicate}</SubmitButton>
                      </form>
                    ) : null}
                    <form action={deleteLanding}>
                      <input type="hidden" name="id" value={page.id} />
                      <SubmitButton className="btn-ghost px-3 text-sm text-red-600" confirm={l.confirmDelete}>{l.delete}</SubmitButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-neutral-500">{p.bookingEmpty}</p>
        )}
        {limit !== null && list.length > limit ? <UpgradeNote text={t.bookings.plan.publishLimit(limit)} cta={t.bookings.plan.upgrade} /> : null}
      </section>
    </div>
  );
}
