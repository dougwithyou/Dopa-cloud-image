import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { pickAiProvider } from "@/lib/landing/ai-shared";
import { AiError, generateTextWithGemini } from "@/lib/landing/gemini";
import { CONTRACT_SYSTEM_PROMPT, contractUserMessage, stripCodeFence } from "@/lib/contracts/ai-shared";

export { MAX_CONTRACT_PROMPT_LENGTH } from "@/lib/contracts/ai-shared";

let client: Anthropic | null = null;

/** Borrador de contrato a partir de una descripción (Gemini gratis o Claude). */
export async function generateContractDraft(params: { prompt: string; studioName: string }): Promise<string> {
  const provider = pickAiProvider();
  const user = contractUserMessage(params);
  if (provider === "gemini") {
    const text = await generateTextWithGemini(
      { system: CONTRACT_SYSTEM_PROMPT, user },
      { apiKey: process.env.GEMINI_API_KEY!, model: process.env.GEMINI_MODEL },
    );
    return stripCodeFence(text);
  }
  if (provider === "claude") {
    client ??= new Anthropic();
    try {
      const response = await client.beta.messages.create({
        model: "claude-opus-5-5",
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: CONTRACT_SYSTEM_PROMPT,
        messages: [{ role: "user", content: user }],
      });
      if (response.stop_reason === "refusal") throw new AiError("generation_failed", "Claude no escribió el contrato.");
      const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      return stripCodeFence(text);
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) throw new AiError("rate_limited", "Límite de Claude");
      throw err;
    }
  }
  throw new AiError("generation_failed", "IA no configurada");
}
