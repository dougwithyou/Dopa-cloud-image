import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { pickText } from "@/lib/landing/copy";
import { getAiCredits } from "@/lib/ai-credits";
import { publicMessages } from "@/lib/public-i18n/messages";
import { CopyButton } from "@/components/copy-button";
import { SubmitButton } from "@/components/submit-button";
import { CatalogToggle, HomeEditor } from "@/components/bookings/home-editor";
import { moveLanding } from "../landing-actions";
import { BackLink } from "@/components/back-home";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.home.meta };
}

export default async function StudioHomePage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const h = t.bookings.home;
  const l = t.bookings.landings;
  const [{ data: pages }, credits, links] = await Promise.all([
    supabase
      .from("landing_pages")
      .select("id, slug, status, headline_en, headline_es, hero_image_url, hero_focal_x, hero_focal_y, show_in_catalog")
      .order("catalog_position", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
    getAiCredits(creator),
    creator.booking_slug ? studioLinks(creator) : Promise.resolve(null),
  ]);
  // Con el sitio web publicado, la portada es el sitio y el catálogo queda en /sesiones.
  const { data: site } = await supabase.from("studio_websites").select("published").eq("kind", "main").maybeSingle();
  const url = (site?.published ? links?.sessions : links?.catalog) ?? null;
  const list = pages ?? [];
  const defaults = {
    title_es: publicMessages.es.home.title,
    title_en: publicMessages.en.home.title,
    lead_es: publicMessages.es.home.lead,
    lead_en: publicMessages.en.home.lead,
  };

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/pages">{t.bookings.pages.back}</BackLink>
      <div>
        <h1 className="dash-title">{h.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{h.help}</p>
      </div>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold">{h.linkTitle}</h2>
        {url ? (
          <>
            <p className="rounded-xl bg-neutral-100 px-4 py-3 font-semibold break-all">{url.replace(/^https?:\/\//, "")}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={url} label={h.copy} className="btn-primary" />
              <a href={url} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                {h.open} ↗
              </a>
            </div>
            <p className="text-sm text-neutral-500">{h.shareHint}</p>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3">
            <p className="text-sm text-amber-800">{h.noAddress}</p>
            <Link href="/dashboard/bookings/settings" className="btn-secondary">{h.chooseAddress}</Link>
          </div>
        )}
      </section>

      <section className="card space-y-4 p-5">
        <div>
          <h2 className="font-semibold">{h.sessionsTitle}</h2>
          <p className="mt-1 text-sm text-neutral-500">{h.sessionsHelp}</p>
        </div>
        {list.length ? (
          <ul className="divide-y divide-neutral-100">
            {list.map((page) => {
              const title = pickText(locale, page.headline_en, page.headline_es).replaceAll("**", "") || l.untitled;
              const published = page.status === "published";
              return (
                <li key={page.id} className={`flex flex-wrap items-center gap-3 py-3 ${published ? "" : "opacity-60"}`}>
                  {page.hero_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={page.hero_image_url}
                      alt=""
                      className="h-14 w-11 shrink-0 rounded-lg object-cover"
                      style={{ objectPosition: `${page.hero_focal_x}% ${page.hero_focal_y}%` }}
                    />
                  ) : (
                    <div className="h-14 w-11 shrink-0 rounded-lg bg-neutral-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{title}</p>
                    {published ? (
                      <CatalogToggle id={page.id} initial={page.show_in_catalog} label={h.showInHome} />
                    ) : (
                      <p className="text-sm text-neutral-500">{h.notPublished}</p>
                    )}
                  </div>
                  <div className="flex items-center">
                    <form action={moveLanding}>
                      <input type="hidden" name="id" value={page.id} />
                      <input type="hidden" name="dir" value="up" />
                      <SubmitButton className="btn-ghost px-3 text-sm">
                        <span aria-label={h.moveUp} title={h.moveUp}>↑</span>
                      </SubmitButton>
                    </form>
                    <form action={moveLanding}>
                      <input type="hidden" name="id" value={page.id} />
                      <input type="hidden" name="dir" value="down" />
                      <SubmitButton className="btn-ghost px-3 text-sm">
                        <span aria-label={h.moveDown} title={h.moveDown}>↓</span>
                      </SubmitButton>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-neutral-500">{h.noLandings}</p>
            <Link href="/dashboard/bookings/pages/new?kind=booking" className="btn-secondary">{h.newLanding}</Link>
          </div>
        )}
      </section>

      <HomeEditor
        defaults={defaults}
        credits={credits}
        initial={{
          title_es: creator.home_title_es ?? "",
          title_en: creator.home_title_en ?? "",
          lead_es: creator.home_lead_es ?? "",
          lead_en: creator.home_lead_en ?? "",
          cover_url: creator.home_cover_url,
          focal_x: Number(creator.home_cover_focal_x ?? 50),
          focal_y: Number(creator.home_cover_focal_y ?? 50),
          show_request: creator.home_show_request ?? true,
          instagram: creator.home_instagram ? `@${creator.home_instagram}` : "",
          whatsapp: creator.home_whatsapp ? `+${creator.home_whatsapp}` : "",
          email: creator.home_email ?? "",
          website: creator.home_website ?? "",
        }}
      />
    </div>
  );
}
