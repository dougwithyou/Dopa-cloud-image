import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCreator } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/admin/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n } from "@/i18n/server";
import { formatDate } from "@/lib/format";
import { AdminGrowthNav } from "@/components/admin/growth-nav";
import { getRegistrationMode, waitlistStandings } from "@/lib/growth/server";
import type { WaitlistEntryRow, WaitlistStatus } from "@/types/database";
import {
  approveTopAction,
  approveWaitlistAction,
  rejectWaitlistAction,
  restoreWaitlistAction,
  saveWaitlistNotesAction,
  setModeAction,
} from "../growth-actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.growth.admin.waitlist.meta };
}

const FILTERS = ["pending", "approved", "joined", "rejected", "all"] as const;
type Filter = (typeof FILTERS)[number];

export default async function AdminWaitlistPage({ searchParams }: { searchParams: Promise<{ f?: string; sent?: string }> }) {
  const { user } = await requireCreator();
  if (!(await isPlatformAdmin(user.id))) notFound();
  const { t, locale } = await getI18n();
  const w = t.growth.admin.waitlist;
  const sp = await searchParams;
  const filter: Filter = (FILTERS as readonly string[]).includes(sp.f ?? "") ? (sp.f as Filter) : "pending";

  const admin = createAdminClient();
  const [mode, standings, all] = await Promise.all([
    getRegistrationMode(),
    waitlistStandings(),
    admin.from("waitlist_entries").select("*").order("created_at", { ascending: true }).limit(5000),
  ]);
  const entries = all.data ?? [];
  const count = (s: WaitlistStatus) => entries.filter((e) => e.status === s).length;
  const refCounts = new Map<string, number>();
  for (const e of entries) if (e.referred_by) refCounts.set(e.referred_by, (refCounts.get(e.referred_by) ?? 0) + 1);

  let rows: WaitlistEntryRow[] = filter === "all" ? entries : entries.filter((e) => e.status === filter);
  if (filter === "pending") rows = [...rows].sort((a, b) => (standings.positions.get(a.id) ?? 0) - (standings.positions.get(b.id) ?? 0));
  else rows = [...rows].reverse();

  return (
    <div className="space-y-6">
      <AdminGrowthNav current="lista" />
      <div>
        <h1 className="dash-title">{w.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600">{w.lead}</p>
        <p className="mt-2 text-sm font-medium">{w.counts(count("pending"), count("approved"), count("joined"))}</p>
      </div>

      {sp.sent && Number(sp.sent) > 0 ? (
        <p className="rounded-2xl bg-dash-blue-soft px-4 py-3 text-sm">{w.done(Number(sp.sent))}</p>
      ) : null}

      {/* Modo de registro */}
      <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-neutral-500">{w.modeTitle}</p>
          <p className="mt-1 font-semibold">{mode === "open" ? w.modeOpen : w.modeWaitlist}</p>
          <p className="mt-1 text-sm text-neutral-600">{mode === "open" ? w.modeHelpOpen : w.modeHelpWaitlist}</p>
        </div>
        <form action={setModeAction}>
          <input type="hidden" name="f" value={filter} />
          <input type="hidden" name="mode" value={mode === "open" ? "waitlist" : "open"} />
          <button className="btn-secondary whitespace-nowrap">{mode === "open" ? w.switchToWaitlist : w.switchToOpen}</button>
        </form>
      </section>

      {/* Filtros e invitar a los primeros */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={`/dashboard/admin/lista?f=${f}`}
              className={`rounded-full px-3 py-1.5 text-sm ${f === filter ? "bg-neutral-950 text-white" : "bg-white text-neutral-700 hover:bg-neutral-100"}`}
            >
              {w.filters[f]}
            </Link>
          ))}
        </nav>
        {filter === "pending" && rows.length ? (
          <form action={approveTopAction} className="flex items-center gap-2">
            <input type="hidden" name="f" value={filter} />
            <button className="btn-primary order-1 whitespace-nowrap">{w.approveTop}</button>
            <input name="n" type="number" min={1} max={100} defaultValue={Math.min(10, rows.length)} className="input order-2 w-20" aria-label={w.approveTop} />
          </form>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="card p-6 text-center text-sm text-neutral-500">{w.empty}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((e) => {
            const position = standings.positions.get(e.id);
            const refs = refCounts.get(e.share_code) ?? 0;
            return (
              <li key={e.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      {e.status === "pending" && position ? (
                        <span className="rounded-full bg-neutral-950 px-2 py-0.5 text-xs font-semibold text-white">#{position}</span>
                      ) : null}
                      <span className="font-semibold">{e.name}</span>
                      {e.source === "ambassador" ? (
                        <span className="rounded-full bg-dash-yellow px-2 py-0.5 text-xs font-medium">{w.ambassador}</span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-sm break-all text-neutral-600">
                      <a href={`mailto:${e.email}`} className="hover:underline">
                        {e.email}
                      </a>
                    </p>
                    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-neutral-600">
                      <span>{t.growth.specialty[e.specialty]}</span>
                      {e.city ? <span>{e.city}</span> : null}
                      {e.sessions_per_month ? <span>{w.sessions(e.sessions_per_month)}</span> : null}
                      {e.instagram ? (
                        <a href={`https://instagram.com/${e.instagram}`} target="_blank" rel="noopener noreferrer" className="font-medium text-neutral-900 underline">
                          @{e.instagram}
                        </a>
                      ) : null}
                      {e.portfolio_url ? (
                        <a href={e.portfolio_url} target="_blank" rel="noopener noreferrer" className="font-medium text-neutral-900 underline">
                          {new URL(e.portfolio_url).hostname}
                        </a>
                      ) : null}
                      {refs > 0 ? <span className="font-medium">{w.referrals(refs)}</span> : null}
                      {e.referred_by ? <span>{w.referredBy(e.referred_by)}</span> : null}
                    </p>
                    {e.current_tools ? <p className="mt-2 text-sm text-neutral-700">🧰 {e.current_tools}</p> : null}
                    {e.pain ? <p className="mt-1 text-sm text-neutral-700">💬 {e.pain}</p> : null}
                    <p className="mt-2 text-xs text-neutral-500">
                      {formatDate(e.created_at, locale)}
                      {e.invited_at ? ` · ${w.invitedOn(formatDate(e.invited_at, locale))}` : ""}
                      {e.joined_at ? ` · ${w.joinedOn(formatDate(e.joined_at, locale))}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {e.status === "pending" || e.status === "rejected" ? (
                      <form action={approveWaitlistAction}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="f" value={filter} />
                        <button className="btn-primary">{w.approve}</button>
                      </form>
                    ) : null}
                    {e.status === "approved" ? (
                      <form action={approveWaitlistAction}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="f" value={filter} />
                        <button className="btn-secondary">{w.resend}</button>
                      </form>
                    ) : null}
                    {e.status === "pending" || e.status === "approved" ? (
                      <form action={rejectWaitlistAction}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="f" value={filter} />
                        <button className="btn-secondary">{w.reject}</button>
                      </form>
                    ) : null}
                    {e.status === "rejected" ? (
                      <form action={restoreWaitlistAction}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="f" value={filter} />
                        <button className="btn-secondary">{w.restore}</button>
                      </form>
                    ) : null}
                  </div>
                </div>
                <details className="mt-3" open={Boolean(e.admin_notes)}>
                  <summary className="cursor-pointer text-xs font-medium text-neutral-500">{w.notes}</summary>
                  <form action={saveWaitlistNotesAction} className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="f" value={filter} />
                    <textarea name="notes" defaultValue={e.admin_notes ?? ""} maxLength={2000} className="input min-h-16 flex-1" />
                    <button className="btn-secondary self-start">{w.saveNotes}</button>
                  </form>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
