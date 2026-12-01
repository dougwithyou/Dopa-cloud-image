import { NextResponse } from "next/server";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { AiError, aiConfigured, generateLandingCopy, MAX_BRIEF_LENGTH } from "@/lib/landing/ai";
import { getTemplate } from "@/lib/landing/templates";
import { jsonError, readJson } from "@/lib/bookings/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const body = z.object({
  brief: z.string().trim().min(1).max(MAX_BRIEF_LENGTH),
  template: z.string().max(64).optional(),
});

/** "Rellenar con IA": devuelve los textos para revisar (no guarda nada). */
export async function POST(req: Request) {
  const ctx = await getCreatorContext();
  if (!ctx) return jsonError(401, "unauthorized");
  if (!aiConfigured()) return jsonError(503, "ai_not_configured");
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  try {
    const copy = await generateLandingCopy({
      brief: parsed.data.brief,
      studioName: ctx.creator.business_name,
      templateLabel: getTemplate(parsed.data.template)?.label ?? "General",
    });
    return NextResponse.json({ copy });
  } catch (err) {
    if (err instanceof AiError && err.code === "rate_limited") return jsonError(429, "rate_limited");
    console.error("[landings/generate] falló la generación", err instanceof Error ? err.message : err);
    return jsonError(502, "generation_failed");
  }
}
