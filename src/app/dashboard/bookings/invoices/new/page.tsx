import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { loadFreeSlots } from "@/lib/bookings/dashboard";
import { safeTimeZone } from "@/lib/bookings/time";
import { BackLink } from "@/components/back-home";
import { InvoiceForm } from "@/components/bookings/invoice-form";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.invoices.new };
}

export default async function NewInvoicePage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const [{ data: customers }, free] = await Promise.all([
    supabase.from("customers").select("id, name, email, phone").order("name"),
    loadFreeSlots(supabase, { timeZone: safeTimeZone(creator.timezone), locale }),
  ]);
  return (
    <div className="space-y-6">
      <BackLink href="/dashboard/bookings/invoices">{t.bookings.invoices.title}</BackLink>
      <h1 className="dash-title">{t.bookings.invoices.new}</h1>
      <InvoiceForm customers={customers ?? []} locations={free.locations} slots={free.slots} />
    </div>
  );
}
