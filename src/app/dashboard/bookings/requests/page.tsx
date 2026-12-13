import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { formatStudioDate, safeTimeZone } from "@/lib/bookings/time";
import { AutoSubmitSelect } from "@/components/bookings/auto-submit-select";
import { setRequestStatus } from "../ops-actions";
import { FormResponseCard } from "@/components/bookings/form-response-card";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.requests.meta };
}

const BADGE = { new: "bg-dash-yellow-soft", contacted: "bg-dash-blue-soft", closed: "bg-neutral-100 text-neutral-500" } as const;

export default async function RequestsPage() {
  const { supabase, creator } = await requireCreator();
  const { t, locale } = await getI18n();
  const r = t.bookings.requests;
  const tz = safeTimeZone(creator.timezone);
  const [{ data: requests }, { data: messages }] = await Promise.all([
    supabase.from("session_requests").select("*").order("created_at", { ascending: false }).limit(300),
    supabase
      .from("form_responses")
      .select("id, kind, source, name, email, phone, message, answers, status, booking_id, customer_id, created_at")
      .eq("kind", "contact")
      .neq("status", "archived")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const open = (requests ?? []).filter((x) => x.status === "new").length;
  const f = t.bookings.forms;
  const unread = (messages ?? []).filter((m) => m.status === "new").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">
          {r.title}
          {open ? <sup>({open})</sup> : null}
        </h1>
        <p className="mt-2 max-w-xl text-neutral-500">{r.help}</p>
      </div>
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold">
            {f.messagesTitle}
            {unread ? <sup className="ml-0.5">({unread})</sup> : null}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-neutral-500">{f.messagesHelp}</p>
        </div>
        {messages?.length ? (
          messages.map((m) => (
            <FormResponseCard key={m.id} response={m} f={f} date={formatStudioDate(m.created_at, locale, tz)} showContact />
          ))
        ) : (
          <p className="text-sm text-neutral-500">{f.messagesEmpty}</p>
        )}
      </section>
      <h2 className="text-lg font-semibold">{r.title}</h2>
      {requests?.length ? (
        <ul className="space-y-3">
          {requests.map((x) => (
            <li key={x.id} className="card flex flex-wrap items-start gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {x.session_type} <span className={`badge ml-1 ${BADGE[x.status]}`}>{r.status[x.status]}</span>
                </p>
                <p className="mt-1 text-sm">
                  {x.customer_id ? (
                    <Link href={`/dashboard/bookings/customers/${x.customer_id}`} className="font-medium underline">{x.first_name} {x.last_name}</Link>
                  ) : (
                    <span className="font-medium">{x.first_name} {x.last_name}</span>
                  )}{" "}
                  · <a href={`mailto:${x.email}`} className="underline">{x.email}</a>
                  {x.phone ? <> · <a href={`tel:${x.phone}`} className="underline">{x.phone}</a></> : null}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  {[x.preferred_date ? r.preferredDate(x.preferred_date) : null, r.received(formatStudioDate(x.created_at, locale, tz))].filter(Boolean).join(" · ")}
                </p>
              </div>
              <form action={setRequestStatus}>
                <input type="hidden" name="id" value={x.id} />
                <AutoSubmitSelect
                  name="status"
                  defaultValue={x.status}
                  label={r.status[x.status]}
                  options={(["new", "contacted", "closed"] as const).map((s) => ({ value: s, label: r.status[s] }))}
                />
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-neutral-500">{r.empty}</p>
      )}
    </div>
  );
}
