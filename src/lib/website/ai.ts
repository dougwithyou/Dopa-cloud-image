import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { pickAiProvider } from "@/lib/landing/ai-shared";
import { AiError, generateTextWithGemini } from "@/lib/landing/gemini";
import { WEBSITE_SYSTEM_PROMPT, WebsiteCopySchema, parseWebsiteCopy, websiteUserMessage, type WebsiteCopy } from "./ai-shared";

let client: Anthropic | null = null;

/** Textos del sitio web en español e inglés (Gemini gratis o Claude). */
export async function generateWebsiteCopy(params: Parameters<typeof websiteUserMessage>[0]): Promise<WebsiteCopy> {
  const provider = pickAiProvider();
  const user = websiteUserMessage(params);
  if (provider === "gemini") {
    const text = await generateTextWithGemini(
      { system: WEBSITE_SYSTEM_PROMPT, user },
      { apiKey: process.env.GEMINI_API_KEY!, model: process.env.GEMINI_MODEL },
    );
    try {
      return parseWebsiteCopy(text);
    } catch {
      throw new AiError("generation_failed", "Respuesta sin los textos del sitio");
    }
  }
  if (provider === "claude") {
    client ??= new Anthropic();
    try {
      const response = await client.beta.messages.parse({
        model: "claude-opus-5-5",
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: zodOutputFormat(WebsiteCopySchema) },
        system: WEBSITE_SYSTEM_PROMPT,
        messages: [{ role: "user", content: user }],
      });
      if (response.stop_reason === "refusal" || !response.parsed_output) {
        throw new AiError("generation_failed", "Claude no escribió los textos.");
      }
      return response.parsed_output;
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new AiError("rate_limited", "Límite de Claude");
      throw err;
    }
  }
  throw new AiError("generation_failed", "IA no configurada");
}
