import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { signDownloadUrl } from "@/lib/r2";
import { getAiCredits } from "@/lib/ai-credits";
import { parseWebsiteContent } from "@/lib/website/content";
import { getWebsitePalette } from "@/lib/website/palettes";
import { WebsiteEditor } from "@/components/bookings/website-editor";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.website.meta };
}

/** Sitio web del estudio: plantilla, paleta, textos (con IA), fotos, vista previa y publicar. */
export default async function WebsitePage() {
  const { supabase, creator } = await requireCreator();
  const t = (await getI18n()).t.bookings.website;
  const [{ data: row }, { data: sections }, { data: items }, credits, links] = await Promise.all([
    supabase.from("studio_websites").select("*").maybeSingle(),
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
  const template = row?.template ?? "editorial";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="dash-title">{t.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{t.help}</p>
      </div>
      <WebsiteEditor
        initial={{
          template,
          palette: getWebsitePalette(row?.palette, template).key,
          content: parseWebsiteContent(row?.content),
          published: row?.published ?? false,
        }}
        portfolio={photos}
        credits={credits}
        siteUrl={links?.catalog ?? null}
      />
    </div>
  );
}
