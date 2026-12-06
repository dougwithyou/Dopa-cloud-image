import { NextResponse } from "next/server";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { AiError, aiConfigured } from "@/lib/landing/ai";
import { generateHomeCopy } from "@/lib/landing/home-ai";
import { MAX_HOME_BRIEF_LENGTH } from "@/lib/landing/home-ai-shared";
import { jsonError, readJson } from "@/lib/bookings/http";
import { consumeAiCredit, refundAiCredit } from "@/lib/ai-credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const body = z.object({ brief: z.string().trim().min(1).max(MAX_HOME_BRIEF_LENGTH) });

/** "Rellenar con IA" de la página principal: devuelve los textos para revisar (no guarda nada). */
export async function POST(req: Request) {
  const ctx = await getCreatorContext();
  if (!ctx) return jsonError(401, "unauthorized");
  if (!aiConfigured()) return jsonError(503, "ai_not_configured");
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(400, "invalid_request");
  const spend = await consumeAiCredit(ctx.creator, "home_copy");
  if (!spend.ok) return NextResponse.json({ error: "no_credits", credits: spend.credits }, { status: 402 });
  try {
    const copy = await generateHomeCopy({ brief: parsed.data.brief, studioName: ctx.creator.business_name });
    return NextResponse.json({ copy, credits: spend.credits });
  } catch (err) {
    await refundAiCredit(spend.usageId);
    if (err instanceof AiError && err.code === "rate_limited") return jsonError(429, "rate_limited");
    console.error("[home/generate] falló la generación", err instanceof Error ? err.message : err);
    return jsonError(502, "generation_failed");
  }
}
