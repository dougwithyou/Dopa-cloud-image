import { NextResponse } from "next/server";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { AiError, aiConfigured } from "@/lib/landing/ai";
import { pickText } from "@/lib/landing/copy";
import { jsonError, readJson } from "@/lib/bookings/http";
import { consumeAiCredit, refundAiCredit } from "@/lib/ai-credits";
import { WEBSITE_TEMPLATES } from "@/lib/website/content";
import { MAX_WEBSITE_BRIEF_LENGTH } from "@/lib/website/ai-shared";
import { generateWebsiteCopy } from "@/lib/website/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const body = z.object({
  brief: z.string().trim().min(1).max(MAX_WEBSITE_BRIEF_LENGTH),
  template: z.enum(WEBSITE_TEMPLATES),
});

/** "Rellenar con IA" del sitio web: devuelve los textos para revisar (no guarda nada). */
export async function POST(req: Request) {
  const ctx = await getCreatorContext();
  if (!ctx) return jsonError(401, "unauthorized");
  if (!aiConfigured()) return jsonError(503, "ai_not_configured");
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const { supabase, creator } = ctx;
  // Contexto para la IA: las sesiones publicadas y las carpetas del portafolio.
  const [{ data: pages }, { data: sections }] = await Promise.all([
    supabase.from("landing_pages").select("headline_en, headline_es, eyebrow_en, eyebrow_es").eq("status", "published").limit(12),
    supabase.from("portfolio_sections").select("title").eq("visible", true).order("position").limit(12),
  ]);
  const sessions = (pages ?? [])
    .map((p) => (pickText("es", p.eyebrow_en, p.eyebrow_es) || pickText("es", p.headline_en, p.headline_es)).replace(/\*\*/g, ""))
    .filter(Boolean);
  const spend = await consumeAiCredit(creator, "website_copy");
  if (!spend.ok) return NextResponse.json({ error: "no_credits", credits: spend.credits }, { status: 402 });
  try {
    const copy = await generateWebsiteCopy({
      brief: parsed.data.brief,
      studioName: creator.business_name,
      template: parsed.data.template,
      sessions,
      portfolioSections: (sections ?? []).map((s) => s.title),
    });
    return NextResponse.json({ copy, credits: spend.credits });
  } catch (err) {
    await refundAiCredit(spend.usageId);
    if (err instanceof AiError && err.code === "rate_limited") return jsonError(429, "rate_limited");
    console.error("[website/generate] falló la generación", err instanceof Error ? err.message : err);
    return jsonError(502, "generation_failed");
  }
}
