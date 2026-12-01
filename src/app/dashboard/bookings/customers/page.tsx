import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.customers.meta };
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const c = t.bookings.customers;
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);
  let query = supabase.from("customers").select("id, name, email, phone, created_at").order("created_at", { ascending: false }).limit(300);
  if (q) {
    const like = `%${q.replace(/[\\%_,()]/g, "")}%`;
    query = query.or(`name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }
  const [{ data: customers }, { data: bookings }] = await Promise.all([
    query,
    supabase.from("bookings").select("customer_id").neq("status", "cancelled"),
  ]);
  const counts = new Map<string, number>();
  for (const b of bookings ?? []) if (b.customer_id) counts.set(b.customer_id, (counts.get(b.customer_id) ?? 0) + 1);
  const tz = safeTimeZone(creator.timezone);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {c.title}
          {customers?.length && !q ? <sup>({customers.length})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{c.help}</p>
      </div>
      <form className="max-w-md">
        <input className="input" type="search" name="q" defaultValue={q} placeholder={c.search} aria-label={c.search} />
      </form>
      {customers?.length ? (
        <ul className="space-y-2">
          {customers.map((cu) => (
            <li key={cu.id}>
              <Link href={`/dashboard/bookings/customers/${cu.id}`} className="card flex flex-wrap items-center gap-3 p-4 transition hover:-translate-y-0.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-dash-yellow-soft font-semibold">
                  {(cu.name || cu.email).slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{cu.name || cu.email}</span>
                  <span className="block truncate text-sm text-neutral-500">{[cu.name ? cu.email : null, cu.phone].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-sm text-neutral-500">
                  {c.bookings(counts.get(cu.id) ?? 0)} · {c.since(formatStudioDate(cu.created_at, locale, tz))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-500">{q ? c.noResults : c.empty}</p>
      )}
    </div>
  );
}
