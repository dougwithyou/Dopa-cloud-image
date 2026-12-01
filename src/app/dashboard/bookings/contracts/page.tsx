import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { CONTRACT_BADGE } from "@/components/bookings/contract-badge";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.contracts.meta };
}

export default async function ContractsPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const c = t.bookings.contracts;
  const tz = safeTimeZone(creator.timezone);
  const [{ data: contracts }, { data: customers }] = await Promise.all([
    supabase.from("contracts").select("id, title, status, customer_id, signer_name, created_at, signed_at").order("created_at", { ascending: false }).limit(300),
    supabase.from("customers").select("id, name, email"),
  ]);
  const who = new Map((customers ?? []).map((x) => [x.id, x.name || x.email]));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="dash-title">
            {c.title}
            {contracts?.length ? <sup>({contracts.length})</sup> : null}
          </h1>
          <p className="mt-2 max-w-xl text-neutral-500">{c.help}</p>
        </div>
        <Link href="/dashboard/bookings/contracts/new" className="btn-primary">+ {c.new}</Link>
      </div>
      {contracts?.length ? (
        <ul className="space-y-2">
          {contracts.map((k) => (
            <li key={k.id}>
              <Link href={`/dashboard/bookings/contracts/${k.id}`} className="card flex flex-wrap items-center gap-3 p-4 transition hover:-translate-y-0.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{k.title}</span>
                  <span className="block truncate text-sm text-neutral-500">
                    {[k.signer_name || (k.customer_id ? who.get(k.customer_id) : null), formatStudioDate(k.signed_at ?? k.created_at, locale, tz)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className={`badge ${CONTRACT_BADGE[k.status]}`}>{c.status[k.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-500">{c.empty}</p>
      )}
    </div>
  );
}
