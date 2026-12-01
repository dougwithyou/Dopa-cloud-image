import Link from "next/link";
import { requireCreator } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { pickText } from "@/lib/landing/copy";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.bookings.stats.meta };
}

const PERIODS = [7, 30, 90] as const;

/** Embudo por landing (traído de Dopa Booking, FunnelCard). */
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { supabase } = await requireCreator();
  const { t, locale } = await getI18n();
  const s = t.bookings.stats;
  const requested = Number((await searchParams).days);
  const days = PERIODS.includes(requested as (typeof PERIODS)[number]) ? requested : 30;
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const [{ data: rows }, { data: pages }] = await Promise.all([
    supabase.rpc("admin_booking_funnel", { p_since: since }),
    supabase.from("landing_pages").select("id, slug, headline_en, headline_es"),
  ]);
  const title = new Map((pages ?? []).map((p) => [p.id, pickText(locale, p.headline_en, p.headline_es).replaceAll("**", "") || p.slug]));
  const visible = (rows ?? []).filter((r) => Number(r.views) + Number(r.book_clicks) + Number(r.bookings) > 0);
  const total = visible.reduce(
    (acc, r) => ({
      views: acc.views + Number(r.views),
      visitors: acc.visitors + Number(r.unique_visitors),
      clicks: acc.clicks + Number(r.book_clicks),
      checkouts: acc.checkouts + Number(r.checkouts_started),
      bookings: acc.bookings + Number(r.bookings),
    }),
    { views: 0, visitors: 0, clicks: 0, checkouts: 0, bookings: 0 },
  );
  const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "—");
  const cards = [
    [s.visitors, total.visitors],
    [s.clicks, total.clicks],
    [s.checkouts, total.checkouts],
    [s.bookings, total.bookings],
  ] as const;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="dash-title">{s.title}</h1>
        <p className="mt-2 max-w-xl text-neutral-500">{s.help}</p>
      </div>
      <nav className="seg" aria-label={s.title}>
        {PERIODS.map((p) => (
          <Link key={p} href={`/dashboard/bookings/stats?days=${p}`} aria-current={p === days ? "page" : undefined}>{s.period(p)}</Link>
        ))}
      </nav>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([label, value], i) => (
          <div key={label} className={`rounded-[22px] p-4 ${i % 2 ? "bg-dash-blue-soft" : "bg-dash-yellow-soft"}`}>
            <p className="text-sm text-neutral-600">{label}</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-neutral-600">
        {s.conversion}: <b>{pct(total.bookings, total.visitors)}</b>
      </p>
      {visible.length ? (
        <div className="card overflow-x-auto p-2">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-neutral-500">
              <tr>
                <th className="p-3 font-medium">Landing</th>
                <th className="p-3 text-right font-medium">{s.views}</th>
                <th className="p-3 text-right font-medium">{s.visitors}</th>
                <th className="p-3 text-right font-medium">{s.clicks}</th>
                <th className="p-3 text-right font-medium">{s.checkouts}</th>
                <th className="p-3 text-right font-medium">{s.bookings}</th>
                <th className="p-3 text-right font-medium">{s.conversion}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {visible.map((r) => (
                <tr key={r.landing_page_id}>
                  <td className="p-3 font-medium">{title.get(r.landing_page_id) ?? "—"}</td>
                  <td className="p-3 text-right">{Number(r.views)}</td>
                  <td className="p-3 text-right">{Number(r.unique_visitors)}</td>
                  <td className="p-3 text-right">{Number(r.book_clicks)}</td>
                  <td className="p-3 text-right">{Number(r.checkouts_started)}</td>
                  <td className="p-3 text-right">{Number(r.bookings)}</td>
                  <td className="p-3 text-right">{pct(Number(r.bookings), Number(r.unique_visitors))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-neutral-500">{s.empty}</p>
      )}
    </div>
  );
}
