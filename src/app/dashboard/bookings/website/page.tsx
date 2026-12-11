import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { signDownloadUrl } from "@/lib/r2";
import { getAiCredits } from "@/lib/ai-credits";
import { isWebsiteKind, parseWebsiteContent } from "@/lib/website/content";
import { BackLink } from "@/components/back-home";
import { getWebsitePalette } from "@/lib/website/palettes";
import { WebsiteEditor } from "@/components/bookings/website-editor";

type Search = { searchParams: Promise<{ kind?: string }> };

export async function generateMetadata({ searchParams }: Search) {
  const { t } = await getI18n();
  return { title: (await searchParams).kind === "bio" ? t.bookings.website.bio.meta : t.bookings.website.meta };
}

/** Página principal o bio-site del estudio: plantilla, paleta, textos (con IA), fotos, vista previa y publicar. */
export default async function WebsitePage({ searchParams }: Search) {
  const { supabase, creator } = await requireCreator();
  const all = (await getI18n()).t.bookings;
  const raw = (await searchParams).kind;
  const kind = isWebsiteKind(raw) ? raw : "main";
  const t = kind === "bio" ? { ...all.website, ...all.website.bio } : all.website;
  const [{ data: row }, { data: sections }, { data: items }, credits, links] = await Promise.all([
    supabase.from("studio_websites").select("*").eq("kind", kind).maybeSingle(),
    supabase.from("portfolio_sections").select("id, title").order("position").order("created_at"),
    supabase.from("portfolio_items").select("id, section_id, thumb_key").order("position").order("created_at"),
    getAiCredits(creator),
    creator.booking_slug ? studioLinks(creator) : Promise.resolve(null),
  ]);
  const titles = new Map((sections ?? []).map((s) => [s.id, s.title]));
  const order = new Map((sections ?? []).map((s, i) => [s.id, i]));
  const photos = await Promise.all(
    [...(items ?? [])]
      .sort((a, b) => (order.get(a.section_id) ?? 0) - (order.get(b.section_id) ?? 0))
      .map(async (item) => ({
        id: item.id,
        section: titles.get(item.section_id) ?? "",
        url: await signDownloadUrl(item.thumb_key, { stableForDay: true }),
      })),
  );
  const template = row?.template ?? (kind === "bio" ? "bio" : "editorial");

  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/pages">{all.pages.back}</BackLink>
      <div>
        <h1 className="dash-title">{t.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{t.help}</p>
      </div>
      <WebsiteEditor
        kind={kind}
        initial={{
          template,
          palette: getWebsitePalette(row?.palette, template).key,
          content: parseWebsiteContent(row?.content),
          published: row?.published ?? false,
        }}
        portfolio={photos}
        credits={credits}
        siteUrl={(kind === "bio" ? links?.bio : links?.catalog) ?? null}
      />
    </div>
  );
}
