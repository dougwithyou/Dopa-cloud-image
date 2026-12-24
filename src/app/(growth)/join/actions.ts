"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n, getLocale } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { sendWaitlistJoined } from "@/lib/email";
import { notifyPlatformAdmins } from "@/lib/admin/alerts";
import { normalizeEmail, normalizeInstagram, normalizeWebsite } from "@/lib/landing/studio-home";
import { WAITLIST_BOOST_DAYS, normalizeCode, randomCode } from "@/lib/growth/program";
import { findReferralCode, waitlistStandings } from "@/lib/growth/server";
import { overLimit, tooManyText } from "@/lib/security/rate-limit";
import { TURNSTILE_FIELD, captchaText, passesTurnstile } from "@/lib/security/turnstile";
import { headers } from "next/headers";

export type JoinState = { error?: string; message?: string } | null;

const SPECIALTIES = ["family", "weddings", "portraits", "newborn", "events", "boudoir", "commercial", "other"] as const;
const SESSIONS = ["1-4", "5-10", "11-20", "20+"] as const;

function text(value: FormDataEntryValue | null, max: number): string | null {
  const v = typeof value === "string" ? value.trim().slice(0, max) : "";
  return v || null;
}

/** Código válido de otra persona de la lista o de un fotógrafo. */
async function validReferrer(raw: FormDataEntryValue | null): Promise<string | null> {
  const code = normalizeCode(typeof raw === "string" ? raw : null);
  if (!code) return null;
  const { data } = await createAdminClient().from("waitlist_entries").select("share_code").eq("share_code", code).maybeSingle();
  if (data) return code;
  return (await findReferralCode(code)) ? code : null;
}

export async function joinWaitlist(_prev: JoinState, formData: FormData): Promise<JoinState> {
  if (await overLimit("waitlist")) return { error: await tooManyText() };
  if (!(await passesTurnstile(formData.get(TURNSTILE_FIELD), await headers()))) return { error: captchaText(await getLocale()) };
  const { t, locale } = await getI18n();
  const j = t.growth.join;

  // Campo trampa para bots: las personas no lo ven.
  if (text(formData.get("company"), 100)) redirect("/join");

  const name = text(formData.get("name"), 120);
  if (!name) return { error: j.errName };
  const email = normalizeEmail(text(formData.get("email"), 254));
  if (!email) return { error: j.errEmail };
  const igRaw = text(formData.get("instagram"), 200);
  const instagram = igRaw ? normalizeInstagram(igRaw) : null;
  if (igRaw && !instagram) return { error: j.errInstagram };
  const pfRaw = text(formData.get("portfolio"), 300);
  const portfolio = pfRaw ? normalizeWebsite(pfRaw) : null;
  if (pfRaw && !portfolio) return { error: j.errPortfolio };
  const specialty = z.enum(SPECIALTIES).safeParse(formData.get("specialty"));
  if (!specialty.success) return { error: j.errSpecialty };
  const sessions = z.enum(SESSIONS).safeParse(formData.get("sessions"));

  const admin = createAdminClient();
  const { data: existing } = await admin.from("waitlist_entries").select("*").eq("email", email).maybeSingle();
  if (existing) {
    if (existing.status !== "pending") return { message: j.alreadyAccount };
    // Le reenviamos su enlace por correo (no lo mostramos aquí: el correo puede ser de otra persona).
    const { positions } = await waitlistStandings();
    await sendWaitlistJoined({
      to: existing.email,
      name: existing.name,
      position: positions.get(existing.id) ?? 1,
      statusUrl: appUrl(`/join/status/${existing.share_code}`),
      boostDays: WAITLIST_BOOST_DAYS,
      locale: existing.locale,
    }).catch((err) => console.error("[waitlist] correo", err));
    return { message: j.already };
  }

  const referredBy = await validReferrer(formData.get("ref"));
  let shareCode: string | null = null;
  let entryId: string | null = null;
  for (let i = 0; i < 4 && !shareCode; i++) {
    const code = randomCode(8);
    const { data, error } = await admin
      .from("waitlist_entries")
      .insert({
        email,
        name,
        instagram,
        portfolio_url: portfolio,
        specialty: specialty.data,
        city: text(formData.get("city"), 120),
        current_tools: text(formData.get("tools"), 300),
        sessions_per_month: sessions.success ? sessions.data : null,
        pain: text(formData.get("pain"), 1000),
        locale,
        share_code: code,
        referred_by: referredBy,
      })
      .select("id, share_code")
      .single();
    if (data) {
      shareCode = data.share_code;
      entryId = data.id;
      break;
    }
    // Choque con el mismo correo (doble envío): ya quedó guardado.
    if (error?.code === "23505" && /email/.test(error.message)) return { message: j.already };
    if (error?.code !== "23505") {
      console.error("[waitlist] insert", error);
      return { error: j.errGeneric };
    }
  }
  if (!shareCode || !entryId) return { error: j.errGeneric };

  const { positions } = await waitlistStandings();
  const position = positions.get(entryId) ?? 1;
  // Aviso a los administradores (no cambia nada de lo que recibe la persona; nunca lanza).
  await notifyPlatformAdmins({
    subject: `Lista de espera: ${name.replace(/\s+/g, " ").slice(0, 80)}`,
    title: "Alguien se anotó en la lista de espera",
    lines: [
      `${name} · ${email}`,
      `Especialidad: ${t.growth.specialty[specialty.data]}${sessions.success ? ` · Sesiones al mes: ${sessions.data}` : ""}`,
      ...(text(formData.get("city"), 120) ? [`Ciudad: ${text(formData.get("city"), 120)}`] : []),
      ...(instagram ? [`Instagram: @${instagram}`] : []),
      ...(portfolio ? [`Portafolio: ${portfolio}`] : []),
      ...(referredBy ? [`Invitado con el código ${referredBy}`] : []),
      `Puesto en la lista: ${position} · Idioma: ${locale}`,
    ],
    link: { href: appUrl("/dashboard/admin/lista"), label: "Ver la lista de espera" },
  });
  await sendWaitlistJoined({
    to: email,
    name,
    position,
    statusUrl: appUrl(`/join/status/${shareCode}`),
    boostDays: WAITLIST_BOOST_DAYS,
    locale,
  }).catch((err) => console.error("[waitlist] correo", err));

  redirect(`/join/status/${shareCode}?new=1`);
}
