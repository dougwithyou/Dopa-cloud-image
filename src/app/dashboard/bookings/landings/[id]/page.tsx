import { z } from "zod";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { BackLink } from "@/components/back-home";
import { LandingEditor } from "@/components/bookings/editor/landing-editor";
import { getAiCredits } from "@/lib/ai-credits";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.editor.meta };
}

export default async function LandingEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t } = await getI18n();
  const { id } = await params;
  const { data: page } = z.uuid().safeParse(id).success
    ? await supabase.from("landing_pages").select("*").eq("id", id).maybeSingle()
    : { data: null };
  if (!page) {
    return (
      <div className="space-y-4">
        <BackLink href="/dashboard/bookings/pages">{t.bookings.editor.back}</BackLink>
        <p className="text-neutral-500">{t.bookings.detail.notFound}</p>
      </div>
    );
  }
  const [{ data: locations }, { data: products }, { data: codes }, { data: pageLocs }, { data: pageProds }, aiCredits] = await Promise.all([
    supabase.from("locations").select("id, name, is_active").order("created_at"),
    supabase.from("booking_products").select("id, name, name_es, price_cents, currency, is_active, images").order("created_at"),
    supabase.from("discount_codes").select("id, code").eq("is_active", true).order("code"),
    supabase.from("landing_page_locations").select("location_id").eq("landing_page_id", page.id),
    supabase.from("landing_page_products").select("product_id").eq("landing_page_id", page.id),
    getAiCredits(creator),
  ]);
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/pages">{t.bookings.editor.back}</BackLink>
      <LandingEditor
        page={page}
        locations={locations ?? []}
        products={products ?? []}
        discountCodes={codes ?? []}
        initialLocationIds={(pageLocs ?? []).map((l) => l.location_id)}
        initialProductIds={(pageProds ?? []).map((p) => p.product_id)}
        aiCredits={aiCredits}
        brand={{ name: creator.business_name, logoUrl: creator.brand_logo_url, logoDarkUrl: creator.brand_logo_dark_url }}
        publicLink={creator.booking_slug ? (await studioLinks(creator)).catalog.replace(/^https?:\/\//, "") : null}
      />
    </div>
  );
}
