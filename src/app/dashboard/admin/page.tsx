import { requireAdmin } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { loadAdminDashboard } from "@/lib/admin/data";
import { AdminView } from "@/components/admin/admin-view";
import { AdminGrowthNav } from "@/components/admin/growth-nav";
import { HeldOrders } from "@/components/admin/held-orders";
import { RiskPanel } from "@/components/admin/risk-panel";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.admin.meta };
}

/** Solo para las cuentas de platform_admins; para el resto, 404. */
export default async function AdminPage() {
  await requireAdmin("/dashboard/admin");
  return (
    <div className="space-y-6">
      <AdminGrowthNav current="panel" />
      <HeldOrders />
      <RiskPanel />
      <AdminView dashboard={await loadAdminDashboard()} />
    </div>
  );
}
