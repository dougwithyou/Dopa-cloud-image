import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { loadAgenda } from "@/lib/bookings/dashboard";
import { formatSlotDateTime, safeTimeZone } from "@/lib/bookings/time";
import { BackLink } from "@/components/back-home";
import { ContractEditor } from "@/components/bookings/contract-editor";
import { getAiCredits } from "@/lib/ai-credits";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.contracts.new };
}

export default async function NewContractPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const tz = safeTimeZone(creator.timezone);
  const [agenda, { data: customers }, aiCredits] = await Promise.all([
    loadAgenda(supabase, { sinceIso: new Date(Date.now() - 30 * 86_400_000).toISOString() }),
    supabase.from("customers").select("id, name, email").order("name"),
    getAiCredits(creator),
  ]);
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/contracts">{t.bookings.contracts.title}</BackLink>
      <h1 className="dash-title">{t.bookings.contracts.new}</h1>
      <ContractEditor
        aiCredits={aiCredits}
        bookings={agenda.map((b) => ({
          id: b.id,
          label: [b.clientName, b.pageTitle?.replaceAll("**", ""), b.startTime ? formatSlotDateTime(b.startTime, locale, tz) : null].filter(Boolean).join(" — "),
        }))}
        customers={(customers ?? []).map((x) => ({ id: x.id, label: x.name ? `${x.name} · ${x.email}` : x.email }))}
      />
    </div>
  );
}
