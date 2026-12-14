import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { loadFreeSlots } from "@/lib/bookings/dashboard";
import { pickText } from "@/lib/landing/copy";
import { safeTimeZone } from "@/lib/bookings/time";
import { BackLink } from "@/components/back-home";
import { ManualBookingForm } from "@/components/bookings/manual-booking-form";
import { UpgradeNote } from "@/components/bookings/upgrade-note";
import { limitsFor } from "@/lib/plans";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.manual.meta };
}

export default async function NewBookingPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  if (!limitsFor(creator.plan).manualPayments) {
    return (
      <div className="space-y-6">
        <BackLink href="/dashboard/bookings">{t.bookings.nav.calendar}</BackLink>
        <h1 className="dash-title">{t.bookings.manual.title}</h1>
        <UpgradeNote text={t.bookings.plan.manualBlocked} cta={t.bookings.plan.upgrade} />
      </div>
    );
  }
  const [{ data: customers }, { data: pages }, free] = await Promise.all([
    supabase.from("customers").select("id, name, email, phone").order("name"),
    supabase.from("landing_pages").select("id, slug, headline_en, headline_es, base_price_cents").neq("status", "archived").order("created_at"),
    loadFreeSlots(supabase, { timeZone: safeTimeZone(creator.timezone), locale }),
  ]);
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings">{t.bookings.nav.calendar}</BackLink>
      <div>
        <h1 className="dash-title">{t.bookings.manual.title}</h1>
        <p className="mt-2 text-neutral-500">{t.bookings.manual.help}</p>
      </div>
      <ManualBookingForm
        customers={customers ?? []}
        landings={(pages ?? []).map((p) => ({
          id: p.id,
          title: pickText(locale, p.headline_en, p.headline_es).replaceAll("**", "") || p.slug,
          priceCents: p.base_price_cents,
        }))}
        locations={free.locations}
        slots={free.slots}
      />
    </div>
  );
}
