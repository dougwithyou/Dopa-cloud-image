import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { safeNextPath } from "@/lib/env";
import { mfaStatus } from "@/lib/mfa";
import { SecurityPanel } from "./panel";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.security.meta };
}

/** Seguridad: activar o desactivar la verificación en dos pasos. */
export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ required?: string; next?: string }> }) {
  const { supabase } = await requireCreator();
  const { required, next } = await searchParams;
  const s = (await getI18n()).t.security;
  const mfa = await mfaStatus(supabase);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {required === "admin" && !mfa.enrolled ? (
        <p role="status" className="rounded-2xl bg-dash-yellow-soft px-4 py-3 text-sm text-neutral-900">
          {s.adminRequired}
        </p>
      ) : null}
      <section className="card p-6 sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{s.title}</h1>
        <p className="mt-2 text-sm text-neutral-600">{s.lead}</p>
        <SecurityPanel enrolled={mfa.enrolled} factorId={mfa.factorId} next={next ? safeNextPath(next) : undefined} />
      </section>
    </div>
  );
}
