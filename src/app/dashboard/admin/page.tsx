import { notFound } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { isPlatformAdmin, loadAdminDashboard } from "@/lib/admin/data";
import { AdminView } from "@/components/admin/admin-view";
import { AdminGrowthNav } from "@/components/admin/growth-nav";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.admin.meta };
}

/** Solo para las cuentas de platform_admins; para el resto, 404. */
export default async function AdminPage() {
  const { user } = await requireCreator();
  if (!(await isPlatformAdmin(user.id))) notFound();
  return (
    <div className="space-y-6">
      <AdminGrowthNav current="panel" />
      <AdminView dashboard={await loadAdminDashboard()} />
    </div>
  );
}
