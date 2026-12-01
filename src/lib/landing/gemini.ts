// "Rellenar con IA" con Google Gemini (plan gratis de Google AI Studio), por
// REST y sin SDK. Recibe `fetch` como parámetro para probarlo sin red.
import {
  LANDING_COPY_FIELDS,
  LANDING_SYSTEM_PROMPT,
  LandingCopySchema,
  landingUserMessage,
  type LandingCopy,
} from "./ai-shared.ts";

/** Alias de Google que siempre apunta al Flash estable más reciente. Se cambia con GEMINI_MODEL. */
export const DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
const TIMEOUT_MS = 55_000;

export class AiError extends Error {
  readonly code: "rate_limited" | "generation_failed";
  constructor(code: "rate_limited" | "generation_failed", message: string) {
    super(message);
    this.code = code;
  }
}

export function geminiEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
}

/** Cuerpo de generateContent: instrucciones de sistema, brief y JSON con los 22 campos. */
export function geminiRequestBody(params: { brief: string; studioName: string; templateLabel: string }) {
  return {
    systemInstruction: { parts: [{ text: LANDING_SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: landingUserMessage(params) }] }],
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: Object.fromEntries(LANDING_COPY_FIELDS.map((f) => [f, { type: "STRING" }])),
        required: LANDING_COPY_FIELDS,
        propertyOrdering: LANDING_COPY_FIELDS,
      },
    },
  };
}

type GeminiResponse = {
  promptFeedback?: { blockReason?: string };
  candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[];
};

/** Lee la respuesta: texto del primer candidato, validado con el esquema. */
export function parseGeminiResponse(json: unknown): LandingCopy {
  const res = json as GeminiResponse;
  if (res?.promptFeedback?.blockReason) throw new AiError("generation_failed", `Bloqueado: ${res.promptFeedback.blockReason}`);
  const candidate = res?.candidates?.[0];
  const text = candidate?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new AiError("generation_failed", `Sin texto (finishReason: ${candidate?.finishReason ?? "?"})`);
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AiError("generation_failed", "JSON inválido");
  }
  const parsed = LandingCopySchema.safeParse(data);
  if (!parsed.success) throw new AiError("generation_failed", "Faltan campos en la respuesta");
  return parsed.data;
}

export async function generateWithGemini(
  params: { brief: string; studioName: string; templateLabel: string },
  opts: { apiKey: string; model?: string; fetchImpl?: typeof fetch },
): Promise<LandingCopy> {
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(geminiEndpoint(opts.model || DEFAULT_GEMINI_MODEL), {
      method: "POST",
      // La clave va en el header, nunca en la URL (no queda en registros).
      headers: { "Content-Type": "application/json", "x-goog-api-key": opts.apiKey },
      body: JSON.stringify(geminiRequestBody(params)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new AiError("generation_failed", `Sin respuesta de Gemini: ${(err as Error).name}`);
  }
  // 429 = límite del plan gratis (por minuto o por día).
  if (res.status === 429) throw new AiError("rate_limited", "Límite del plan gratis de Gemini");
  if (!res.ok) throw new AiError("generation_failed", `Gemini respondió ${res.status}`);
  return parseGeminiResponse(await res.json().catch(() => null));
}

/** Texto libre (sin esquema): para borradores como los contratos. */
export async function generateTextWithGemini(
  params: { system: string; user: string },
  opts: { apiKey: string; model?: string; fetchImpl?: typeof fetch },
): Promise<string> {
  const doFetch = opts.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await doFetch(geminiEndpoint(opts.model || DEFAULT_GEMINI_MODEL), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": opts.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.system }] },
        contents: [{ role: "user", parts: [{ text: params.user }] }],
        generationConfig: { temperature: 0.6 },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new AiError("generation_failed", `Sin respuesta de Gemini: ${(err as Error).name}`);
  }
  if (res.status === 429) throw new AiError("rate_limited", "Límite del plan gratis de Gemini");
  if (!res.ok) throw new AiError("generation_failed", `Gemini respondió ${res.status}`);
  const json = (await res.json().catch(() => null)) as GeminiResponse | null;
  if (json?.promptFeedback?.blockReason) throw new AiError("generation_failed", `Bloqueado: ${json.promptFeedback.blockReason}`);
  const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
  if (!text) throw new AiError("generation_failed", "Sin texto");
  return text;
}
