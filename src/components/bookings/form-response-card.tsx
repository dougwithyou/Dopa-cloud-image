import Link from "next/link";
import type { FormResponseRow } from "@/types/database";
import type { Messages } from "@/i18n/messages";
import { AutoSubmitSelect } from "@/components/bookings/auto-submit-select";
import { setFormResponseStatus } from "@/app/dashboard/bookings/ops-actions";

const BADGE = { new: "bg-dash-yellow-soft", read: "bg-dash-blue-soft", archived: "bg-neutral-100 text-neutral-500" } as const;

/** Un mensaje de contacto o un cuestionario respondido (ficha del cliente y bandeja). */
export function FormResponseCard({
  response,
  f,
  date,
  showContact,
}: {
  response: Pick<FormResponseRow, "id" | "kind" | "source" | "name" | "email" | "phone" | "message" | "answers" | "status" | "booking_id" | "customer_id">;
  f: Messages["bookings"]["forms"];
  date: string;
  /** En la bandeja: nombre, correo y enlace a la ficha. */
  showContact?: boolean;
}) {
  const r = response;
  return (
    <article className="rounded-2xl border border-neutral-200 p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {f.kind[r.kind]} <span className={`badge ml-1 ${BADGE[r.status]}`}>{f.status[r.status]}</span>
          </p>
          <p className="mt-0.5 text-xs text-neutral-500">
            {f.source[r.source]} · {date}
            {r.booking_id ? (
              <>
                {" · "}
                <Link href={`/dashboard/bookings/${r.booking_id}`} className="underline">
                  {f.viewBooking}
                </Link>
              </>
            ) : null}
          </p>
          {showContact ? (
            <p className="mt-1 text-sm">
              {r.customer_id ? (
                <Link href={`/dashboard/bookings/customers/${r.customer_id}`} className="font-medium underline">
                  {r.name || r.email}
                </Link>
              ) : (
                <span className="font-medium">{r.name || r.email}</span>
              )}{" "}
              · <a href={`mailto:${r.email}`} className="underline">{r.email}</a>
              {r.phone ? (
                <>
                  {" "}
                  · <a href={`tel:${r.phone}`} className="underline">{r.phone}</a>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <form action={setFormResponseStatus}>
          <input type="hidden" name="id" value={r.id} />
          <AutoSubmitSelect
            name="status"
            defaultValue={r.status}
            label={f.status[r.status]}
            options={(["new", "read", "archived"] as const).map((s) => ({ value: s, label: f.status[s] }))}
          />
        </form>
      </div>
      {r.kind === "contact" && r.message ? (
        <p className="mt-3 whitespace-pre-wrap rounded-xl bg-neutral-50 p-3 text-sm leading-relaxed">{r.message}</p>
      ) : null}
      {r.answers.length ? (
        <dl className="mt-3 space-y-3 rounded-xl bg-neutral-50 p-3 text-sm">
          {r.answers.map((a, i) => (
            <div key={i}>
              <dt className="font-medium text-neutral-700">{a.q}</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-neutral-900">{a.a}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {r.kind === "contact" ? (
        <a href={`mailto:${r.email}`} className="btn-secondary mt-3 py-1.5 text-xs">
          {f.reply}
        </a>
      ) : null}
    </article>
  );
}
