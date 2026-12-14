import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { studioLinks } from "@/lib/domains/urls";
import { BackLink } from "@/components/back-home";
import { NewPageFlow, type PageKind } from "@/components/bookings/new-page-flow";
import { canAddLanding, limitsFor } from "@/lib/plans";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.pages.newMeta };
}

type Search = { searchParams: Promise<{ kind?: string }> };

const KINDS: PageKind[] = ["main", "booking", "bio"];

/** Nueva página: elegir el tipo (principal, reserva o bio-site) y su plantilla. */
export default async function NewPage({ searchParams }: Search) {
  const { supabase, creator } = await requireCreator();
  const { t } = await getI18n();
  const p = t.bookings.pages;
  const raw = (await searchParams).kind;
  const [{ count }, { data: sites }, links] = await Promise.all([
    supabase.from("landing_pages").select("id", { count: "exact", head: true }),
    supabase.from("studio_websites").select("kind, template"),
    creator.booking_slug ? studioLinks(creator) : Promise.resolve(null),
  ]);
  const plan = limitsFor(creator.plan);
  const find = (kind: "main" | "bio") => (sites ?? []).find((s) => s.kind === kind)?.template ?? null;
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/pages">{p.back}</BackLink>
      <div>
        <h1 className="dash-title">{p.newMeta}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{p.newHelp}</p>
      </div>
      <NewPageFlow
        initialKind={KINDS.find((k) => k === raw) ?? "main"}
        existing={{ main: find("main"), bio: find("bio") }}
        canAddBooking={canAddLanding(plan, count ?? 0)}
        bookingLimit={plan.landingLimit}
        linkPrefix={links ? links.catalog.replace(/^https?:\/\//, "") : null}
        brand={{ name: creator.business_name, logoUrl: creator.brand_logo_url, logoDarkUrl: creator.brand_logo_dark_url }}
      />
    </div>
  );
}
