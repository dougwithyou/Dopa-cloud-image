"use server";

import { randomBytes } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCreator } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/admin/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { appUrl } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { getMessages } from "@/i18n/messages";
import { sendAmbassadorApproved, sendWaitlistInvite } from "@/lib/email";
import { setAmbassadorDiscount } from "@/lib/billing";
import {
  FOUNDER_TRIAL_DAYS,
  TIER_COMMISSION,
  TIER_PLAN,
  codeFromInstagram,
  isAmbassadorTier,
  normalizeCode,
  randomCode,
} from "@/lib/growth/program";
import { createReferralCode, setRegistrationMode, waitlistStandings } from "@/lib/growth/server";
import type { WaitlistEntryRow } from "@/types/database";

const WAITLIST = "/dashboard/admin/lista";
const AMBASSADORS = "/dashboard/admin/embajadores";

async function requireAdmin(): Promise<void> {
  const { user } = await requireCreator();
  if (!(await isPlatformAdmin(user.id))) notFound();
}

function str(formData: FormData, key: string): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function back(path: string, formData: FormData, extra?: Record<string, string>): never {
  const f = str(formData, "f");
  const q = new URLSearchParams({ ...(f ? { f } : {}), ...extra });
  redirect(q.size ? `${path}?${q}` : path);
}

// ---------------------------------------------------------------------------
// Modo de registro
// ---------------------------------------------------------------------------

export async function setModeAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await setRegistrationMode(str(formData, "mode") === "open" ? "open" : "waitlist");
  revalidatePath("/", "layout");
  back(WAITLIST, formData);
}

// ---------------------------------------------------------------------------
// Lista de espera
// ---------------------------------------------------------------------------

/** Aprueba (o reenvía) la invitación y manda el correo. */
async function invite(entry: WaitlistEntryRow): Promise<boolean> {
  if (entry.status === "joined") return false;
  const token = entry.status === "approved" && entry.invite_token ? entry.invite_token : randomBytes(24).toString("base64url");
  const { data, error } = await createAdminClient()
    .from("waitlist_entries")
    .update({ status: "approved", invite_token: token, invited_at: new Date().toISOString() })
    .eq("id", entry.id)
    .neq("status", "joined")
    .select("*")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[admin] invitar", error);
    return false;
  }
  await sendWaitlistInvite({
    to: data.email,
    name: data.name.split(/\s+/)[0] || data.name,
    link: appUrl(`/signup?invite=${token}`),
    trialDays: FOUNDER_TRIAL_DAYS,
    locale: data.locale,
  }).catch((err) => console.error("[admin] correo de invitación", err));
  return true;
}

async function entryById(id: string): Promise<WaitlistEntryRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await createAdminClient().from("waitlist_entries").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function approveWaitlistAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const entry = await entryById(str(formData, "id"));
  const ok = entry ? await invite(entry) : false;
  revalidatePath(WAITLIST);
  back(WAITLIST, formData, { sent: ok ? "1" : "0" });
}

export async function approveTopAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const n = Math.min(100, Math.max(1, Math.floor(Number(str(formData, "n")) || 0)));
  const { positions } = await waitlistStandings();
  const ids = [...positions.entries()].sort((a, b) => a[1] - b[1]).slice(0, n).map(([id]) => id);
  let sent = 0;
  if (ids.length) {
    const { data } = await createAdminClient().from("waitlist_entries").select("*").in("id", ids).eq("status", "pending");
    for (const entry of data ?? []) if (await invite(entry)) sent++;
  }
  revalidatePath(WAITLIST);
  back(WAITLIST, formData, { sent: String(sent) });
}

export async function rejectWaitlistAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = str(formData, "id");
  await createAdminClient()
    .from("waitlist_entries")
    .update({ status: "rejected", invite_token: null })
    .eq("id", id)
    .in("status", ["pending", "approved"]);
  revalidatePath(WAITLIST);
  back(WAITLIST, formData);
}

export async function restoreWaitlistAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await createAdminClient()
    .from("waitlist_entries")
    .update({ status: "pending", invite_token: null, invited_at: null })
    .eq("id", str(formData, "id"))
    .in("status", ["rejected", "approved"]);
  revalidatePath(WAITLIST);
  back(WAITLIST, formData);
}

export async function saveWaitlistNotesAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const notes = str(formData, "notes").slice(0, 2000) || null;
  await createAdminClient().from("waitlist_entries").update({ admin_notes: notes }).eq("id", str(formData, "id"));
  revalidatePath(WAITLIST);
  back(WAITLIST, formData);
}

// ---------------------------------------------------------------------------
// Embajadores
// ---------------------------------------------------------------------------

async function creatorByEmail(email: string) {
  const admin = createAdminClient();
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data?.users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
  if (!user) return null;
  const { data: creator } = await admin.from("creators").select("*").eq("user_id", user.id).maybeSingle();
  return creator;
}

export async function approveAmbassadorAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: app } = await admin.from("ambassador_applications").select("*").eq("id", str(formData, "id")).maybeSingle();
  const tier = str(formData, "tier");
  if (!app || app.status === "approved" || !isAmbassadorTier(tier)) back(AMBASSADORS, formData);

  const code = normalizeCode(str(formData, "code")) ?? codeFromInstagram(app.instagram);
  const creator = await creatorByEmail(app.email);
  const { data: taken } = code ? await admin.from("referral_codes").select("creator_id").eq("code", code).maybeSingle() : { data: null };
  if (!code || (taken && taken.creator_id !== creator?.id)) back(AMBASSADORS, formData, { err: "code", app: app.id });

  const percent = TIER_COMMISSION[tier];
  const m = getMessages(app.locale).growth.admin.ambassadors;
  const planName = PLANS[TIER_PLAN[tier]].name;

  if (creator) {
    const ref = await createReferralCode(creator, { kind: tier, percent, preferred: code });
    const { data: updated } = await admin
      .from("creators")
      .update({ ambassador_tier: tier, ambassador_active: true })
      .eq("id", creator.id)
      .select("*")
      .single();
    await admin
      .from("ambassador_applications")
      .update({ status: "approved", tier, code: ref.code, active: true, creator_id: creator.id, reviewed_at: new Date().toISOString() })
      .eq("id", app.id);
    if (updated) await setAmbassadorDiscount(updated, true).catch((err) => console.error("[admin] cupón de embajador", err));
    await sendAmbassadorApproved({
      to: app.email,
      name: app.name.split(/\s+/)[0] || app.name,
      tierLabel: m.tiers[tier],
      planName,
      code: ref.code,
      percent,
      hasAccount: true,
      locale: app.locale,
    }).catch((err) => console.error("[admin] correo de embajador", err));
  } else {
    await admin
      .from("ambassador_applications")
      .update({ status: "approved", tier, code, active: true, reviewed_at: new Date().toISOString() })
      .eq("id", app.id);
    // Sin cuenta: entra por la lista de espera ya invitado (fundador + embajador al crear su cuenta).
    const email = app.email.toLowerCase();
    let { data: entry } = await admin.from("waitlist_entries").select("*").eq("email", email).maybeSingle();
    if (entry) {
      if (entry.source !== "ambassador") {
        await admin.from("waitlist_entries").update({ source: "ambassador" }).eq("id", entry.id);
        entry = { ...entry, source: "ambassador" };
      }
    } else {
      for (let i = 0; i < 4 && !entry; i++) {
        const { data, error } = await admin
          .from("waitlist_entries")
          .insert({
            email,
            name: app.name,
            instagram: app.instagram,
            specialty: "other",
            city: app.city,
            locale: app.locale,
            share_code: randomCode(8),
            source: "ambassador",
          })
          .select("*")
          .single();
        entry = data;
        if (error && error.code !== "23505") throw error;
      }
    }
    await sendAmbassadorApproved({
      to: app.email,
      name: app.name.split(/\s+/)[0] || app.name,
      tierLabel: m.tiers[tier],
      planName,
      code,
      percent,
      hasAccount: false,
      locale: app.locale,
    }).catch((err) => console.error("[admin] correo de embajador", err));
    if (entry) await invite(entry);
  }
  revalidatePath(AMBASSADORS);
  back(AMBASSADORS, formData);
}

export async function rejectAmbassadorAction(formData: FormData): Promise<void> {
  await requireAdmin();
  await createAdminClient()
    .from("ambassador_applications")
    .update({ status: "rejected", reviewed_at: new Date().toISOString() })
    .eq("id", str(formData, "id"))
    .eq("status", "pending");
  revalidatePath(AMBASSADORS);
  back(AMBASSADORS, formData);
}

/** Pausa o reactiva el plan gratis (las comisiones siguen contando). */
export async function toggleAmbassadorAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const active = str(formData, "active") === "1";
  const admin = createAdminClient();
  const { data: app } = await admin
    .from("ambassador_applications")
    .update({ active })
    .eq("id", str(formData, "id"))
    .eq("status", "approved")
    .select("*")
    .maybeSingle();
  if (app?.creator_id) {
    const { data: creator } = await admin
      .from("creators")
      .update({ ambassador_active: active })
      .eq("id", app.creator_id)
      .select("*")
      .single();
    if (creator) await setAmbassadorDiscount(creator, active).catch((err) => console.error("[admin] cupón de embajador", err));
  }
  revalidatePath(AMBASSADORS);
  back(AMBASSADORS, formData);
}

export async function markCommissionsPaidAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const creatorId = str(formData, "creator");
  if (/^[0-9a-f-]{36}$/i.test(creatorId)) {
    await createAdminClient()
      .from("referral_commissions")
      .update({ paid_out_at: new Date().toISOString() })
      .eq("referrer_creator_id", creatorId)
      .is("paid_out_at", null);
  }
  revalidatePath(AMBASSADORS);
  back(AMBASSADORS, formData);
}
