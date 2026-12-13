import { requireCreator } from "@/lib/auth";
import { canUpload } from "@/lib/subscription";
import { CreateProjectForm } from "../../forms";
import { getI18n } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.dash.newProject.meta };
}

export default async function NewProjectPage() {
  const { supabase, creator } = await requireCreator();
  const { data: clients } = await supabase.from("clients").select("id, name, email").order("name");
  const { t } = await getI18n();
  const n = t.dash.newProject;
  const P = t.project;
  const atClientLimit = creator.client_limit !== null && (clients?.length ?? 0) >= creator.client_limit;
  const newClientBlocked = !canUpload(creator)
    ? P.inactiveClients
    : atClientLimit
      ? P.clientLimit(creator.client_limit ?? 0)
      : undefined;
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="dash-title">{n.title}</h1>
        <p className="mt-2 text-neutral-500">{n.lead}</p>
      </div>
      <section className="card p-6">
        <CreateProjectForm clients={clients ?? []} newClientBlocked={newClientBlocked} />
      </section>
    </div>
  );
}
