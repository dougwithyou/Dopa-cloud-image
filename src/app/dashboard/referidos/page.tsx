import { requireCreator } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n } from "@/i18n/server";
import { formatDate } from "@/lib/format";
import { appUrl } from "@/lib/env";
import { CopyButton } from "@/components/copy-button";
import { CheckIcon } from "@/components/icons";
import { COMMISSION_MONTHS, REFERRED_TRIAL_DAYS, TIER_PLAN, formatCents } from "@/lib/growth/program";
import { createReferralCode } from "@/lib/growth/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.growth.referrals.meta };
}

export default async function ReferralsPage() {
  const { creator, supabase } = await requireCreator();
  const { t, locale } = await getI18n();
  const r = t.growth.referrals;

  // El código se crea la primera vez que el fotógrafo entra aquí.
  const code = await createReferralCode(creator);
  const link = appUrl(`/r/${code.code}`);
  const [refsRes, comsRes] = await Promise.all([
    supabase.from("referrals").select("*").order("created_at", { ascending: false }),
    supabase.from("referral_commissions").select("*").order("created_at", { ascending: false }).limit(200),
  ]);
  const referrals = refsRes.data ?? [];
  const commissions = comsRes.data ?? [];

  // Nombres de sus referidos (solo los suyos; RLS no deja leer otras cuentas).
  const ids = referrals.map((x) => x.referred_creator_id);
  const { data: names } = ids.length
    ? await createAdminClient().from("creators").select("id, business_name").in("id", ids)
    : { data: [] };
  const nameOf = new Map((names ?? []).map((n) => [n.id, n.business_name]));

  const tier = creator.ambassador_tier;
  const isAmbassador = Boolean(tier) && code.kind !== "member";
  const owed = commissions.filter((c) => !c.paid_out_at).reduce((s, c) => s + c.commission_cents, 0);
  const paidOut = commissions.filter((c) => c.paid_out_at).reduce((s, c) => s + c.commission_cents, 0);
  const stats = isAmbassador
    ? [
        { label: r.stats.invited, value: String(referrals.length) },
        { label: r.stats.paying, value: String(referrals.filter((x) => x.status === "paying").length) },
        { label: r.stats.owed, value: formatCents(owed) },
        { label: r.stats.paidOut, value: formatCents(paidOut) },
      ]
    : [
        { label: r.stats.invited, value: String(referrals.length) },
        { label: r.stats.paying, value: String(referrals.filter((x) => x.status === "paying").length) },
        { label: r.stats.rewards, value: String(referrals.filter((x) => x.reward_granted_at).length) },
      ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="dash-title">{r.title}</h1>
        <p className="mt-2 text-sm text-neutral-600">
          {isAmbassador ? r.leadAmbassador(Number(code.commission_percent), COMMISSION_MONTHS) : r.lead(REFERRED_TRIAL_DAYS)}
        </p>
      </div>

      <section className="card p-5 sm:p-6">
        <p className="text-xs font-medium text-neutral-500">{r.linkTitle}</p>
        <p className="mt-2 rounded-xl bg-dash-bg px-4 py-3 font-mono text-sm break-all">{link}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CopyButton text={link} label={r.copy} className="btn-primary" />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(r.whatsappText(link))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary"
          >
            {r.whatsapp}
          </a>
          <span className="ml-auto text-sm text-neutral-500">
            {r.code}: <span className="font-mono font-semibold text-neutral-900">{code.code}</span>
          </span>
        </div>
      </section>

      <div className={`grid gap-3 ${stats.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-xs text-neutral-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">{s.value}</p>
          </div>
        ))}
      </div>

      {isAmbassador && tier ? (
        <section className="card space-y-4 p-5 sm:p-6">
          <h2 className="font-semibold">{r.ambassadorTitle(t.growth.admin.ambassadors.tiers[tier])}</h2>
          {creator.ambassador_active ? (
            <p className="text-sm text-neutral-700">{r.ambassadorActive(t.labels.planName[TIER_PLAN[tier]])}</p>
          ) : (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{r.ambassadorPaused}</p>
          )}
          <div className="rounded-xl bg-dash-yellow-soft p-4">
            <p className="text-sm font-semibold">{r.reminderTitle}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {r.reminders.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">{r.commissionsTitle}</h3>
            <p className="mt-1 text-xs text-neutral-500">{r.commissionsHelp}</p>
            {commissions.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500">{r.commissionsEmpty}</p>
            ) : (
              <ul className="mt-3 divide-y divide-black/5 text-sm">
                {commissions.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-neutral-600">{formatDate(c.created_at, locale)}</span>
                    <span className="text-neutral-500">
                      {formatCents(c.amount_paid_cents)} × {Number(c.percent)} %
                    </span>
                    <span className="font-semibold">{formatCents(c.commission_cents)}</span>
                    <span className={`text-xs ${c.paid_out_at ? "text-green-700" : "text-neutral-500"}`}>{c.paid_out_at ? r.paid : r.pending}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : (
        <section className="card p-5 sm:p-6">
          <h2 className="font-semibold">{r.howTitle}</h2>
          <ol className="mt-3 space-y-2 text-sm text-neutral-700">
            {r.how.map((x, i) => (
              <li key={x} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xs font-semibold text-white">{i + 1}</span>
                {x}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="card p-5 sm:p-6">
        <h2 className="font-semibold">{r.listTitle}</h2>
        {referrals.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">{r.empty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-black/5">
            {referrals.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-medium">{nameOf.get(x.referred_creator_id) ?? "—"}</p>
                  <p className="text-xs text-neutral-500">{r.since(formatDate(x.created_at, locale))}</p>
                </div>
                <div className="flex items-center gap-2">
                  {x.reward_granted_at ? (
                    <span className="inline-flex items-center gap-1 text-xs text-green-700">
                      <CheckIcon className="h-3.5 w-3.5" />
                      {r.rewardGranted}
                    </span>
                  ) : null}
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${x.status === "paying" ? "bg-dash-yellow" : "bg-dash-bg"}`}>
                    {r.status[x.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
