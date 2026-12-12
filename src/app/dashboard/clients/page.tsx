import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { SubmitButton } from "@/components/submit-button";
import { canUpload } from "@/lib/subscription";
import { CreateClientForm } from "../forms";
import { deleteClient, grantGalleryAccess, resendAccess } from "../actions";
import { getI18n } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.account.clients.meta };
}

/**
 * Una sola lista de clientes. Cada persona es una ficha en `customers`
 * (reservas, contratos, facturas). Si además tiene galerías, su fila de
 * `clients` está enlazada por `customers.client_id` (trigger
 * `clients_sync_customer`).
 */
export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const c = t.account.clients;
  const q = ((await searchParams).q ?? "").trim().slice(0, 80);

  let query = supabase
    .from("customers")
    .select("id, name, email, phone, client_id, created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (q) {
    const like = `%${q.replace(/[\\%_,()]/g, "")}%`;
    query = query.or(`name.ilike.${like},email.ilike.${like},phone.ilike.${like}`);
  }
  const [{ data: customers }, { data: clients }, { data: bookings }] = await Promise.all([
    query,
    supabase.from("clients").select("id, name, user_id, invited_at, accepted_at, projects(count)"),
    supabase.from("bookings").select("customer_id").neq("status", "cancelled"),
  ]);

  const clientById = new Map((clients ?? []).map((cl) => [cl.id, cl]));
  const bookingCount = new Map<string, number>();
  for (const b of bookings ?? []) if (b.customer_id) bookingCount.set(b.customer_id, (bookingCount.get(b.customer_id) ?? 0) + 1);

  const galleryCount = clients?.length ?? 0;
  const atLimit = creator.client_limit !== null && galleryCount >= creator.client_limit;
  const disabledReason = !canUpload(creator) ? c.inactive : atLimit ? c.atLimit(creator.client_limit ?? 0) : undefined;
  const total = customers?.length ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {c.title}
          {total && !q ? <sup>({total})</sup> : null}
        </h1>
        <p className="mt-2 max-w-2xl text-neutral-500">{c.help}</p>
        <p className="mt-1 text-sm text-neutral-500">{c.count(galleryCount, creator.client_limit)}</p>
      </div>

      <details className="card p-5" open={total === 0 && !q}>
        <summary className="cursor-pointer font-semibold">+ {c.add}</summary>
        <p className="mb-4 mt-2 text-sm text-neutral-500">
          {c.assignA}
          <Link href="/dashboard/projects" className="font-semibold text-neutral-900">
            {c.assignLink}
          </Link>
          {c.assignB}
        </p>
        <CreateClientForm disabledReason={disabledReason} />
      </details>

      <form className="max-w-md">
        <input className="input" type="search" name="q" defaultValue={q} placeholder={c.search} aria-label={c.search} />
      </form>

      {customers?.length ? (
        <ul className="space-y-2">
          {customers.map((cu) => {
            const client = cu.client_id ? clientById.get(cu.client_id) : undefined;
            const name = cu.name || client?.name || cu.email;
            const projectCount = (client?.projects as unknown as { count: number }[] | null)?.[0]?.count ?? 0;
            const nBookings = bookingCount.get(cu.id) ?? 0;
            return (
              <li key={cu.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <Link href={`/dashboard/bookings/customers/${cu.id}`} className="flex min-w-0 flex-1 items-start gap-3 hover:underline">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-dash-yellow-soft font-semibold no-underline">
                    {name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{name}</span>
                    <span className="block truncate text-sm text-neutral-500">
                      {[cu.email, cu.phone].filter(Boolean).join(" · ")}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                      {client ? (
                        client.user_id ? (
                          <span className="badge bg-green-50 text-green-700">{c.hasAccess(formatDate(client.accepted_at, locale))}</span>
                        ) : client.invited_at ? (
                          <span className="badge bg-amber-50 text-amber-700">{c.invited(formatDate(client.invited_at, locale))}</span>
                        ) : (
                          <span className="badge bg-neutral-100 text-neutral-700">{c.noAccess}</span>
                        )
                      ) : (
                        <span className="badge bg-neutral-100 text-neutral-500">{c.noGallery}</span>
                      )}
                      {nBookings ? <span>{c.bookings(nBookings)}</span> : null}
                      {client ? <span>{c.projects(projectCount)}</span> : null}
                    </span>
                  </span>
                </Link>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {client ? (
                    <>
                      {!client.user_id ? (
                        <form action={resendAccess}>
                          <input type="hidden" name="clientId" value={client.id} />
                          <SubmitButton className="btn-secondary px-3 py-1.5 text-xs" pendingLabel={c.sending}>
                            {client.invited_at ? c.resend : c.send}
                          </SubmitButton>
                        </form>
                      ) : null}
                      <form action={deleteClient}>
                        <input type="hidden" name="clientId" value={client.id} />
                        <SubmitButton
                          className="btn-secondary px-3 py-1.5 text-xs text-red-700"
                          pendingLabel={c.deleting}
                          confirm={c.confirmRemove(name)}
                        >
                          {c.removeGallery}
                        </SubmitButton>
                      </form>
                    </>
                  ) : disabledReason ? null : (
                    <form action={grantGalleryAccess}>
                      <input type="hidden" name="customerId" value={cu.id} />
                      <SubmitButton className="btn-secondary px-3 py-1.5 text-xs" pendingLabel={c.granting}>
                        {c.grant}
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card p-8 text-center text-sm text-neutral-500">{q ? c.noResults : c.empty}</div>
      )}
    </div>
  );
}
