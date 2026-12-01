import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { LANDING_SYSTEM_PROMPT, LandingCopySchema, landingUserMessage, pickAiProvider, type LandingCopy } from "@/lib/landing/ai-shared";
import { AiError, generateWithGemini } from "@/lib/landing/gemini";

// "Rellenar con IA" del editor de landings. El fotógrafo escribe un brief y la
// IA redacta todos los textos en inglés y español; nada se guarda hasta que el
// fotógrafo revisa y pulsa Guardar.
//
// Proveedor: Google Gemini (plan gratis) por defecto, o Claude si se elige con
// LANDING_AI_PROVIDER=claude o si solo existe ANTHROPIC_API_KEY.

export { MAX_BRIEF_LENGTH, pickAiProvider, type AiProvider, type LandingCopy } from "@/lib/landing/ai-shared";
export { AiError } from "@/lib/landing/gemini";

export function aiConfigured(): boolean {
  return pickAiProvider() !== null;
}

const CLAUDE_MODEL = "claude-opus-5-5";
let client: Anthropic | null = null;

async function generateWithClaude(params: { brief: string; studioName: string; templateLabel: string }): Promise<LandingCopy> {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: CLAUDE_MODEL,
    max_tokens: 16000,
    // Si un clasificador de seguridad rechaza, la API reintenta en un modelo
    // de respaldo dentro de la misma llamada.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: zodOutputFormat(LandingCopySchema) },
    system: LANDING_SYSTEM_PROMPT,
    messages: [{ role: "user", content: landingUserMessage(params) }],
  });
  if (response.stop_reason === "refusal") throw new AiError("generation_failed", "Claude no escribió textos para este brief.");
  if (!response.parsed_output) throw new AiError("generation_failed", `Sin textos estructurados (stop_reason: ${response.stop_reason}).`);
  return response.parsed_output;
}

export async function generateLandingCopy(params: { brief: string; studioName: string; templateLabel: string }): Promise<LandingCopy> {
  const provider = pickAiProvider();
  if (provider === "gemini") {
    return generateWithGemini(params, { apiKey: process.env.GEMINI_API_KEY!, model: process.env.GEMINI_MODEL });
  }
  if (provider === "claude") {
    try {
      return await generateWithClaude(params);
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new AiError("rate_limited", "Límite de Claude");
      throw err;
    }
  }
  throw new AiError("generation_failed", "IA no configurada");
}
