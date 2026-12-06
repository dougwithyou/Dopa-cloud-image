import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { getTemplate } from "@/lib/landing/templates";
import { pickText } from "@/lib/landing/copy";
import { SubmitButton } from "@/components/submit-button";
import { NewLandingForm } from "@/components/bookings/new-landing-form";
import { TemplateThumbnail } from "@/components/bookings/template-picker";
import { CopyButton } from "@/components/copy-button";
import { AutoSubmitSelect } from "@/components/bookings/auto-submit-select";
import { UpgradeNote } from "@/components/bookings/upgrade-note";
import { PLANS, canAddLanding } from "@/lib/plans";
import { deleteLanding, duplicateLanding, moveLanding, setLandingStatus } from "../landing-actions";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.landings.meta };
}

const BADGE = {
  draft: "bg-neutral-100 text-neutral-600",
  published: "bg-green-50 text-green-800",
  archived: "bg-neutral-200 text-neutral-500",
} as const;

export default async function LandingsPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const l = t.bookings.landings;
  const { data: pages } = await supabase
    .from("landing_pages")
    .select("id, slug, template, status, headline_en, headline_es, hero_image_url, hero_focal_x, hero_focal_y, catalog_position, created_at")
    .order("catalog_position", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  const prefix = creator.booking_slug ? (await studioLinks(creator)).catalog : null;
  const list = pages ?? [];
  const plan = PLANS[creator.plan];
  const canAdd = canAddLanding(plan, list.length);
  const limit = plan.landingLimit;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {l.title}
          {list.length ? <sup>({list.length})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{l.help}</p>
      </div>

      {prefix ? (
        <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t.bookings.home.cardTitle}</p>
            <p className="truncate text-sm text-neutral-500">{prefix.replace(/^https?:\/\//, "")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={prefix} label={t.bookings.home.copy} />
            <Link href="/dashboard/bookings/home" className="btn-primary">{t.bookings.home.cardCustomize}</Link>
          </div>
        </section>
      ) : null}

      {list.length > 0 ? (
        <ul className="space-y-3">
          {list.map((page) => {
            const option = getTemplate(page.template) ?? getTemplate("general")!;
            const title = pickText(locale, page.headline_en, page.headline_es).replaceAll("**", "") || l.untitled;
            const link = prefix ? `${prefix}/${page.slug}` : null;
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
                    <TemplateThumbnail option={option} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {title} <span className={`badge ml-1 ${BADGE[page.status]}`}>{l.status[page.status]}</span>
                  </p>
                  {link ? (
                    <div className="mt-1 flex min-w-0 items-center gap-2 text-sm text-neutral-500">
                      <span className="truncate">{link.replace(/^https?:\/\//, "")}</span>
                      <CopyButton text={link} />
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-neutral-500">
                      <Link href="/dashboard/bookings/settings" className="underline">{l.needSlug}</Link>
                    </p>
                  )}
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
        <p className="text-neutral-500">{l.empty}</p>
      )}

      {limit !== null && list.length > limit ? (
        <UpgradeNote text={t.bookings.plan.publishLimit(limit)} cta={t.bookings.plan.upgrade} />
      ) : null}

      {canAdd ? (
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{l.new}</h2>
          <NewLandingForm linkPrefix={prefix?.replace(/^https?:\/\//, "") ?? null} />
        </section>
      ) : (
        <UpgradeNote text={t.bookings.plan.landingLimit(limit ?? 0)} cta={t.bookings.plan.upgrade} />
      )}
    </div>
  );
}
