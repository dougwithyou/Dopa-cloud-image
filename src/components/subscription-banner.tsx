import Link from "next/link";
import type { CreatorRow } from "@/types/database";
import { formatBytes, formatDate } from "@/lib/format";
import { getI18n } from "@/i18n/server";
import { purgeDate } from "@/lib/free-plan";
import { getUsage } from "@/lib/limits";

export async function SubscriptionBanner({ creator }: { creator: CreatorRow }) {
  // Solo se avisa de problemas de pago (bloquean las subidas) y de una cuenta
  // que pasó a Gratis por encima de 5 GB. La información de la prueba y del
  // plan vive en Configuración.
  const status = creator.subscription_status;

  if (status === "past_due" || status === "canceled" || status === "incomplete") {
    const { t, locale } = await getI18n();
    const b = t.dash.banner;
    const message = b[status];
    return (
      <div className="bg-red-600 px-4 py-2 text-center text-sm text-white">
        {message}
        {creator.portal_access_until ? b.portalUntil(formatDate(creator.portal_access_until, locale)) : ""}{" "}
        <Link href="/dashboard/billing" className="font-semibold underline">{b.fix}</Link>
      </div>
    );
  }

  if (creator.plan === "free" && creator.downgraded_at) {
    const usage = await getUsage(creator.id);
    if (usage.storageUsedBytes <= creator.storage_limit_bytes) return null;
    const { t, locale } = await getI18n();
    const b = t.dash.banner;
    const purgeOn = purgeDate(creator.downgraded_at, creator.storage_purge_warned_at).toISOString();
    return (
      <div className="bg-amber-400 px-4 py-2 text-center text-sm text-neutral-900">
        {b.freeOver(formatBytes(usage.storageUsedBytes), formatBytes(creator.storage_limit_bytes), formatDate(purgeOn, locale))}{" "}
        <Link href="/dashboard/billing" className="font-semibold underline">{b.freeFix}</Link>
      </div>
    );
  }
  return null;
}
