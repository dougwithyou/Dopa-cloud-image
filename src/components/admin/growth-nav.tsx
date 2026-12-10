import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Pestañas del administrador: panel, lista de espera y embajadores (con pendientes). */
export async function AdminGrowthNav({ current }: { current: "panel" | "lista" | "embajadores" }) {
  const { t } = await getI18n();
  const admin = createAdminClient();
  const [waiting, apps] = await Promise.all([
    admin.from("waitlist_entries").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("ambassador_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const tabs = [
    { key: "panel", href: "/dashboard/admin", label: t.admin.link, count: 0 },
    { key: "lista", href: "/dashboard/admin/lista", label: t.growth.admin.navWaitlist, count: waiting.count ?? 0 },
    { key: "embajadores", href: "/dashboard/admin/embajadores", label: t.growth.admin.navAmbassadors, count: apps.count ?? 0 },
  ] as const;
  return (
    <nav className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
            tab.key === current ? "bg-neutral-950 text-white" : "bg-white text-neutral-700 hover:bg-neutral-100"
          }`}
        >
          {tab.label}
          {tab.count > 0 ? (
            <span className="rounded-full bg-dash-yellow px-2 py-0.5 text-xs font-semibold text-neutral-950">{tab.count}</span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
