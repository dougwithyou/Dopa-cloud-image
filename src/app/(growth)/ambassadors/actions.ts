"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getI18n, getLocale } from "@/i18n/server";
import { sendAmbassadorReceived } from "@/lib/email";
import { normalizeEmail, normalizeInstagram } from "@/lib/landing/studio-home";
import { overLimit, tooManyText } from "@/lib/security/rate-limit";
import { TURNSTILE_FIELD, captchaText, passesTurnstile } from "@/lib/security/turnstile";
import { headers } from "next/headers";

export type ApplyState = { error?: string; message?: string; done?: boolean } | null;

function text(value: FormDataEntryValue | null, max: number): string | null {
  const v = typeof value === "string" ? value.trim().slice(0, max) : "";
  return v || null;
}

export async function applyAmbassador(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  if (await overLimit("ambassador")) return { error: await tooManyText() };
  if (!(await passesTurnstile(formData.get(TURNSTILE_FIELD), await headers()))) return { error: captchaText(await getLocale()) };
  const { t, locale } = await getI18n();
  const a = t.growth.ambassadors;

  if (text(formData.get("company"), 100)) return { done: true };

  const name = text(formData.get("name"), 120);
  if (!name) return { error: a.errName };
  const email = normalizeEmail(text(formData.get("email"), 254));
  if (!email) return { error: a.errEmail };
  const instagram = normalizeInstagram(text(formData.get("instagram"), 200));
  if (!instagram) return { error: a.errInstagram };
  const followersRaw = String(formData.get("followers") ?? "").replace(/[^\d]/g, "");
  const followers = followersRaw ? Number(followersRaw) : NaN;
  if (!Number.isInteger(followers) || followers < 0 || followers > 100_000_000) return { error: a.errFollowers };
  const audience = z.enum(["photographers", "clients", "both"]).safeParse(formData.get("audience"));
  if (!audience.success) return { error: a.errAudience };
  const contentPlan = text(formData.get("content_plan"), 1500);
  if (!contentPlan) return { error: a.errPlan };

  const { error } = await createAdminClient()
    .from("ambassador_applications")
    .insert({
      name,
      email,
      instagram,
      followers,
      audience: audience.data,
      teaches: formData.get("teaches") === "on",
      specialty: text(formData.get("specialty"), 120),
      city: text(formData.get("city"), 120),
      links: text(formData.get("links"), 500),
      content_plan: contentPlan,
      locale,
    });
  if (error) {
    if (error.code === "23505") return { message: a.already };
    console.error("[ambassadors] insert", error);
    return { error: a.errGeneric };
  }
  await sendAmbassadorReceived({ to: email, name, locale }).catch((err) => console.error("[ambassadors] correo", err));
  return { done: true };
}
