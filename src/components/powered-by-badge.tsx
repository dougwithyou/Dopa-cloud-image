import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { limitsFor } from "@/lib/plans";
import { getI18n } from "@/i18n/server";
import { APP_NAME } from "@/lib/env";

const showsBadge = cache(async (creatorId: string | undefined, slug: string | undefined): Promise<boolean> => {
  const q = createAdminClient().from("creators").select("plan");
  const { data } = creatorId
    ? await q.eq("id", creatorId).maybeSingle()
    : slug
      ? await q.eq("booking_slug", slug).maybeSingle()
      : { data: null };
  return Boolean(data && limitsFor(data.plan).poweredBy);
});

/**
 * Sello "Hecho con Hi Dopa Cloud" al pie de las páginas públicas de las
 * cuentas en el plan Gratis. En los planes de pago no se muestra.
 */
export async function PoweredByBadge({ creatorId, slug, className = "" }: { creatorId?: string; slug?: string; className?: string }) {
  if (!(await showsBadge(creatorId, slug))) return null;
  const { t } = await getI18n();
  return (
    <div className={`flex justify-center px-4 py-6 ${className}`}>
      <a
        href="https://hidopacloud.com/?ref=badge"
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white/90 px-3 py-1.5 font-sans text-xs text-neutral-600 shadow-sm transition hover:text-neutral-900"
      >
        {t.common.madeWith} <span className="font-semibold text-neutral-900">{APP_NAME}</span>
      </a>
    </div>
  );
}
