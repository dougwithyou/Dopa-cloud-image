import { notFound } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/admin/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n } from "@/i18n/server";
import { intlLocale } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import { AdminGrowthNav } from "@/components/admin/growth-nav";
import { codeFromInstagram, formatCents } from "@/lib/growth/program";
import {
  approveAmbassadorAction,
  markCommissionsPaidAction,
  rejectAmbassadorAction,
  toggleAmbassadorAction,
} from "../growth-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.growth.admin.ambassadors.meta };
}

export default async function AdminAmbassadorsPage({ searchParams }: { searchParams: Promise<{ err?: string; app?: string }> }) {
  const { user } = await requireCreator();
  if (!(await isPlatformAdmin(user.id))) notFound();
  const { t, locale } = await getI18n();
  const a = t.growth.admin.ambassadors;
  const sp = await searchParams;
  const number = new Intl.NumberFormat(intlLocale(locale));

  const admin = createAdminClient();
  const { data: apps } = await admin.from("ambassador_applications").select("*").order("created_at", { ascending: false }).limit(1000);
  const all = apps ?? [];
  const pending = all.filter((x) => x.status === "pending");
  const approved = all.filter((x) => x.status === "approved");
  const rejected = all.filter((x) => x.status === "rejected");

  const creatorIds = approved.map((x) => x.creator_id).filter((id): id is string => Boolean(id));
  const [refsRes, comsRes] = creatorIds.length
    ? await Promise.all([
        admin.from("referrals").select("referrer_creator_id, status").in("referrer_creator_id", creatorIds),
        admin.from("referral_commissions").select("referrer_creator_id, commission_cents, paid_out_at").in("referrer_creator_id", creatorIds),
      ])
    : [{ data: [] }, { data: [] }];
  const statsFor = (creatorId: string | null) => {
    const refs = (refsRes.data ?? []).filter((r) => r.referrer_creator_id === creatorId);
    const coms = (comsRes.data ?? []).filter((c) => c.referrer_creator_id === creatorId);
    return {
      referrals: refs.length,
      paying: refs.filter((r) => r.status === "paying").length,
      owed: coms.filter((c) => !c.paid_out_at).reduce((s, c) => s + c.commission_cents, 0),
    };
  };

  return (
    <div className="space-y-6">
      <AdminGrowthNav current="embajadores" />
      <div>
        <h1 className="dash-title">{a.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">{a.lead}</p>
      </div>
      <p className="rounded-2xl bg-dash-blue-soft px-4 py-3 text-sm">{a.criteria}</p>

      {/* Solicitudes */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{a.applications}</h2>
        {pending.length === 0 ? (
          <p className="card p-6 text-center text-sm text-neutral-500">{a.noApplications}</p>
        ) : (
          pending.map((x) => (
            <article key={x.id} className="card p-4 sm:p-5">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{x.name}</span>
                <a href={`https://instagram.com/${x.instagram}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium underline">
                  @{x.instagram}
                </a>
                <span className="rounded-full bg-dash-bg px-2 py-0.5 text-xs">{a.followers(number.format(x.followers))}</span>
                <span className="rounded-full bg-dash-bg px-2 py-0.5 text-xs">{a.audience[x.audience]}</span>
                {x.teaches ? <span className="rounded-full bg-dash-blue px-2 py-0.5 text-xs text-white">{a.teaches}</span> : null}
              </p>
              <p className="mt-1 text-sm break-all text-neutral-600">
                <a href={`mailto:${x.email}`} className="hover:underline">
                  {x.email}
                </a>
                {x.specialty ? ` · ${x.specialty}` : ""}
                {x.city ? ` · ${x.city}` : ""} · {formatDate(x.created_at, locale)}
              </p>
              {x.links ? <p className="mt-2 text-sm break-words text-neutral-700">🔗 {x.links}</p> : null}
              <p className="mt-2 rounded-xl bg-dash-bg px-3 py-2 text-sm whitespace-pre-line">{x.content_plan}</p>
              {sp.err === "code" && sp.app === x.id ? <p className="mt-3 text-sm text-red-700">{a.errCode}</p> : null}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
                <form action={approveAmbassadorAction} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
                  <input type="hidden" name="id" value={x.id} />
                  <label className="text-xs font-medium text-neutral-500">
                    {a.approveAs}
                    <select name="tier" defaultValue={x.teaches ? "educator" : "ambassador"} className="input mt-1">
                      <option value="ambassador">{a.tiers.ambassador}</option>
                      <option value="educator">{a.tiers.educator}</option>
                    </select>
                  </label>
                  <label className="text-xs font-medium text-neutral-500">
                    {a.code}
                    <input
                      name="code"
                      defaultValue={codeFromInstagram(x.instagram) ?? ""}
                      maxLength={20}
                      className="input mt-1 font-mono uppercase"
                      autoCapitalize="characters"
                    />
                  </label>
                  <button className="btn-primary">{a.approve}</button>
                </form>
                <form action={rejectAmbassadorAction}>
                  <input type="hidden" name="id" value={x.id} />
                  <button className="btn-secondary w-full sm:w-auto">{a.reject}</button>
                </form>
              </div>
            </article>
          ))
        )}
      </section>

      {/* Embajadores aprobados */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{a.active}</h2>
        {approved.length === 0 ? (
          <p className="card p-6 text-center text-sm text-neutral-500">{a.noActive}</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-black/5 text-left text-xs text-neutral-500">
                  <th className="px-4 py-3 font-medium">{a.tiers.ambassador}</th>
                  <th className="px-4 py-3 font-medium">{a.code}</th>
                  <th className="px-4 py-3 text-right font-medium">{a.referrals}</th>
                  <th className="px-4 py-3 text-right font-medium">{a.paying}</th>
                  <th className="px-4 py-3 text-right font-medium">{a.owed}</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {approved.map((x) => {
                  const st = statsFor(x.creator_id);
                  return (
                    <tr key={x.id} className="border-b border-black/5 last:border-0">
                      <td className="px-4 py-3 align-top">
                        <p className="font-medium">{x.name}</p>
                        <p className="text-xs text-neutral-500">
                          {x.tier ? a.tiers[x.tier] : ""} ·{" "}
                          <span className={x.active ? "text-green-700" : "text-amber-700"}>{x.active ? a.activeBadge : a.paused}</span>
                        </p>
                        {!x.creator_id ? <p className="text-xs text-neutral-500">{a.waitingAccount}</p> : null}
                      </td>
                      <td className="px-4 py-3 align-top font-mono">{x.code ?? "—"}</td>
                      <td className="px-4 py-3 text-right align-top">{st.referrals}</td>
                      <td className="px-4 py-3 text-right align-top">{st.paying}</td>
                      <td className="px-4 py-3 text-right align-top font-semibold">{formatCents(st.owed)}</td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap justify-end gap-2">
                          {st.owed > 0 && x.creator_id ? (
                            <form action={markCommissionsPaidAction}>
                              <input type="hidden" name="creator" value={x.creator_id} />
                              <button className="btn-primary whitespace-nowrap">{a.markPaid}</button>
                            </form>
                          ) : null}
                          <form action={toggleAmbassadorAction}>
                            <input type="hidden" name="id" value={x.id} />
                            <input type="hidden" name="active" value={x.active ? "0" : "1"} />
                            <button className="btn-secondary whitespace-nowrap">{x.active ? a.pause : a.resume}</button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rejected.length ? (
        <details className="card p-4">
          <summary className="cursor-pointer text-sm font-medium">
            {a.rejected} ({rejected.length})
          </summary>
          <ul className="mt-3 space-y-1 text-sm text-neutral-600">
            {rejected.map((x) => (
              <li key={x.id}>
                {x.name} · @{x.instagram} · {a.followers(number.format(x.followers))}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
