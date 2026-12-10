import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/env";
import { CopyButton } from "@/components/copy-button";
import { WAITLIST_BOOST_DAYS, normalizeCode } from "@/lib/growth/program";
import { waitlistStandings } from "@/lib/growth/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.growth.status.meta, robots: { index: false } };
}

export default async function WaitlistStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ new?: string; nuevo?: string }>;
}) {
  const code = normalizeCode((await params).code);
  if (!code) notFound();
  const { data: entry } = await createAdminClient()
    .from("waitlist_entries")
    .select("id, name, share_code, status")
    .eq("share_code", code)
    .maybeSingle();
  if (!entry) notFound();

  const { t } = await getI18n();
  const s = t.growth.status;
  const first = entry.name.split(/\s+/)[0] || entry.name;
  const sp = await searchParams;
  const isNew = sp.new === "1" || sp.nuevo === "1";
  const link = appUrl(`/join?ref=${entry.share_code}`);
  const standings = entry.status === "pending" ? await waitlistStandings() : null;
  const position = standings?.positions.get(entry.id) ?? null;
  const referrals = standings?.referrals.get(entry.id) ?? 0;

  return (
    <div className="space-y-5">
      <section className="card p-6 text-center sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight">{s.title(first)}</h1>
        {entry.status === "pending" && position ? (
          <>
            <p className="mt-6 text-sm font-medium text-neutral-500">{s.position}</p>
            <p className="mt-1 text-7xl font-semibold tracking-[-0.05em]">#{position}</p>
            <p className="mt-2 text-sm text-neutral-500">{s.of(standings?.total ?? position)}</p>
            {referrals > 0 ? (
              <p className="mx-auto mt-4 w-fit rounded-full bg-dash-yellow-soft px-4 py-1.5 text-sm">{s.referrals(referrals)}</p>
            ) : null}
            {isNew ? <p className="mt-4 text-sm text-neutral-500">{s.emailSent}</p> : null}
          </>
        ) : entry.status === "approved" ? (
          <p className="mt-4 rounded-lg bg-dash-blue-soft px-4 py-3 text-sm">{s.invited}</p>
        ) : entry.status === "joined" ? (
          <>
            <p className="mt-4 text-neutral-600">{s.joined}</p>
            <Link href="/dashboard" className="btn-primary mt-6 inline-flex px-6 py-3">
              {s.goDashboard}
            </Link>
          </>
        ) : (
          <p className="mt-4 text-neutral-600">{s.reviewing}</p>
        )}
      </section>

      {entry.status === "pending" ? (
        <section className="card p-6 sm:p-8">
          <h2 className="text-lg font-semibold">{s.shareTitle}</h2>
          <p className="mt-1 text-sm text-neutral-600">{s.shareLead(WAITLIST_BOOST_DAYS)}</p>
          <p className="mt-4 rounded-xl bg-dash-bg px-4 py-3 font-mono text-sm break-all">{link}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <CopyButton text={link} label={s.copy} className="btn-secondary py-3" />
            <a
              href={`https://wa.me/?text=${encodeURIComponent(s.whatsappText(link))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary py-3"
            >
              {s.whatsapp}
            </a>
          </div>
        </section>
      ) : null}
    </div>
  );
}
