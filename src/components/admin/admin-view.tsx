import { getI18n } from "@/i18n/server";
import { intlLocale } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import type { AdminDashboard } from "@/lib/admin/data";
import { ADMIN_PLANS, ADMIN_STATUSES, REVENUE_SOURCES, type RevenueSource } from "@/lib/admin/stats";

// Colores de las series (paleta categórica validada, en orden fijo).
const SERIES: Record<RevenueSource, string> = {
  subscriptions: "#257de0",
  booking_fees: "#f47230",
  store: "#00b894",
};

/** Panel de administrador: números, gráficas y la lista de fotógrafos. */
export async function AdminView({ dashboard }: { dashboard: AdminDashboard }) {
  const { t, locale } = await getI18n();
  const a = t.admin;
  const intl = intlLocale(locale);
  const { stats, creators, stripeError, stripeTestMode } = dashboard;

  const money = (cents: number) =>
    new Intl.NumberFormat(intl, { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
  const monthShort = (m: string) =>
    new Intl.DateTimeFormat(intl, { month: "short", timeZone: "UTC" }).format(new Date(`${m}-15T00:00:00Z`)).replace(".", "");
  const monthLong = (m: string) =>
    new Intl.DateTimeFormat(intl, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T00:00:00Z`));

  const maxSignups = Math.max(1, ...stats.signups.map((s) => s.count));
  const maxRevenue = Math.max(1, ...stats.revenueByMonth.map((r) => r.total));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="dash-title">{a.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">{a.lead}</p>
      </div>

      {stripeTestMode ? <p className="rounded-2xl bg-dash-yellow-soft px-4 py-3 text-sm">{a.testMode}</p> : null}
      {stripeError ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{a.stripeError}</p> : null}

      {/* Números principales */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={a.kpi.creators} value={String(stats.creatorCount)} help={a.kpi.newThisMonth(stats.newThisMonth)} />
        <Kpi
          label={a.kpi.paying}
          value={String(stats.byStatus.active)}
          help={a.kpi.payingHelp(stats.byStatus.trialing, stats.byStatus.past_due)}
        />
        <Kpi label={a.kpi.revenue} value={money(stats.revenueThisMonth)} help={a.kpi.revenue12m(money(stats.revenue12m))} />
        <Kpi label={a.kpi.sales} value={money(stats.salesThisMonth)} help={a.kpi.sales12m(money(stats.sales12m))} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Por plan y estado */}
        <section className="card overflow-x-auto p-5">
          <h2 className="font-semibold">{a.plans.title}</h2>
          <table className="mt-3 w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="py-2 font-medium">{a.plans.plan}</th>
                {ADMIN_STATUSES.map((s) => (
                  <th key={s} className="py-2 text-right font-medium">
                    {t.labels.subscriptionStatus[s]}
                  </th>
                ))}
                <th className="py-2 text-right font-medium">{a.plans.total}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {ADMIN_PLANS.map((p) => {
                const row = stats.byPlan[p];
                const total = ADMIN_STATUSES.reduce((n, s) => n + row[s], 0);
                return (
                  <tr key={p}>
                    <td className="py-2 font-medium">{t.labels.planName[p]}</td>
                    {ADMIN_STATUSES.map((s) => (
                      <td key={s} className={`py-2 text-right tabular-nums ${row[s] ? "" : "text-neutral-300"}`}>
                        {row[s]}
                      </td>
                    ))}
                    <td className="py-2 text-right font-semibold tabular-nums">{total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        {/* Registros por mes (una sola serie: el título la nombra) */}
        <section className="card p-5">
          <h2 className="font-semibold">{a.signups.title}</h2>
          <div className="mt-4 flex h-40 items-end gap-1 border-b border-black/10" role="img" aria-label={a.signups.title}>
            {stats.signups.map((s) => (
              <div key={s.month} className="group relative flex h-full flex-1 items-end" title={a.signups.tooltip(monthLong(s.month), s.count)}>
                <div
                  className="w-full rounded-t-[4px] bg-[#257de0] transition group-hover:opacity-80"
                  style={{ height: s.count ? `${Math.max(4, (s.count / maxSignups) * 100)}%` : 0 }}
                />
                {s.count ? (
                  <span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 text-[11px] font-semibold tabular-nums group-hover:block">
                    {s.count}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          <MonthAxis months={stats.signups.map((s) => monthShort(s.month))} />
        </section>
      </div>

      {/* Ingresos por mes, apilados por fuente */}
      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{a.revenue.title}</h2>
            <p className="text-xs text-neutral-500">{a.revenue.help}</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-700">
            {REVENUE_SOURCES.map((src) => (
              <li key={src} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: SERIES[src] }} />
                {a.revenue.sources[src]} · <span className="tabular-nums">{money(stats.revenueBySource12m[src])}</span>
              </li>
            ))}
          </ul>
        </div>
        {stats.revenue12m === 0 ? (
          <p className="mt-4 rounded-xl bg-neutral-50 px-4 py-6 text-center text-sm text-neutral-500">{a.revenue.empty}</p>
        ) : (
          <>
            <div className="mt-6 flex h-48 items-end gap-1 border-b border-black/10" role="img" aria-label={a.revenue.title}>
              {stats.revenueByMonth.map((r) => (
                <div
                  key={r.month}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={[
                    monthLong(r.month),
                    ...REVENUE_SOURCES.filter((src) => r[src]).map((src) => `${a.revenue.sources[src]}: ${money(r[src])}`),
                    `${a.revenue.total}: ${money(r.total)}`,
                  ].join("\n")}
                >
                  <div className="flex flex-col-reverse gap-[2px] transition group-hover:opacity-80" style={{ height: `${(r.total / maxRevenue) * 100}%` }}>
                    {REVENUE_SOURCES.filter((src) => r[src] > 0).map((src, i, list) => (
                      <div
                        key={src}
                        className={i === list.length - 1 ? "rounded-t-[4px]" : ""}
                        style={{ background: SERIES[src], flexGrow: r[src], minHeight: 2 }}
                      />
                    ))}
                  </div>
                  {r.total ? (
                    <span className="absolute -top-5 left-1/2 hidden -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap tabular-nums group-hover:block">
                      {money(r.total)}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
            <MonthAxis months={stats.revenueByMonth.map((r) => monthShort(r.month))} />
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-xs font-semibold text-neutral-600">{a.revenue.table}</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[480px]">
                  <thead>
                    <tr className="text-left text-xs text-neutral-500">
                      <th className="py-1.5 font-medium">{a.revenue.month}</th>
                      {REVENUE_SOURCES.map((src) => (
                        <th key={src} className="py-1.5 text-right font-medium">
                          {a.revenue.sources[src]}
                        </th>
                      ))}
                      <th className="py-1.5 text-right font-medium">{a.revenue.total}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 tabular-nums">
                    {[...stats.revenueByMonth].reverse().map((r) => (
                      <tr key={r.month}>
                        <td className="py-1.5">{monthLong(r.month)}</td>
                        {REVENUE_SOURCES.map((src) => (
                          <td key={src} className="py-1.5 text-right">
                            {money(r[src])}
                          </td>
                        ))}
                        <td className="py-1.5 text-right font-semibold">{money(r.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </section>

      {/* Lista de fotógrafos */}
      <section className="card p-5">
        <h2 className="font-semibold">
          {a.creators.title} <span className="font-normal text-neutral-400">({creators.length})</span>
        </h2>
        {creators.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">{a.creators.empty}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-500">
                  <th className="py-2 font-medium">{a.creators.name}</th>
                  <th className="py-2 font-medium">{a.creators.plan}</th>
                  <th className="py-2 font-medium">{a.creators.status}</th>
                  <th className="py-2 font-medium">{a.creators.signedUp}</th>
                  <th className="py-2 font-medium">{a.creators.stripe}</th>
                  <th className="py-2 text-right font-medium">{a.creators.sales}</th>
                  <th className="py-2 text-right font-medium">{a.creators.revenue}</th>
                  <th className="py-2 text-right font-medium">{a.creators.ai}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {creators.map((c) => {
                  const money12 = stats.perCreator[c.id] ?? { sales12m: 0, revenue12m: 0 };
                  return (
                    <tr key={c.id} className="align-top">
                      <td className="py-2.5">
                        <p className="font-medium">
                          {c.businessName}
                          {c.isAdmin ? <span className="ml-1.5 rounded-full bg-dash-yellow px-1.5 py-0.5 text-[10px] font-semibold">{a.creators.adminBadge}</span> : null}
                        </p>
                        {c.email ? <p className="text-xs text-neutral-500">{c.email}</p> : null}
                      </td>
                      <td className="py-2.5">{t.labels.planName[c.plan]}</td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs">{t.labels.subscriptionStatus[c.status]}</span>
                        {c.status === "trialing" && c.trialEndsAt ? (
                          <p className="mt-1 text-xs text-neutral-500">{a.creators.trialEnds(formatDate(c.trialEndsAt, locale))}</p>
                        ) : null}
                      </td>
                      <td className="py-2.5 whitespace-nowrap">{formatDate(c.createdAt, locale)}</td>
                      <td className="py-2.5 text-xs">{c.stripeReady ? a.creators.stripeReady : a.creators.stripeMissing}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(money12.sales12m)}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(money12.revenue12m)}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {c.aiUsed}/{c.aiLimit ?? "∞"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-neutral-500">{help}</p>
    </div>
  );
}

function MonthAxis({ months }: { months: string[] }) {
  return (
    <div className="mt-1.5 flex gap-1 text-center text-[10px] text-neutral-500">
      {months.map((m, i) => (
        <span key={i} className={`flex-1 ${i % 2 ? "invisible sm:visible" : ""}`}>
          {m}
        </span>
      ))}
    </div>
  );
}
