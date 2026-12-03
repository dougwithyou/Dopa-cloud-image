// "Rellenar con IA" con Google Gemini (plan gratis de Google AI Studio), por
// REST y sin SDK. Recibe `fetch` como parámetro para probarlo sin red.
import {
  LANDING_COPY_FIELDS,
  LANDING_SYSTEM_PROMPT,
  MAX_INCLUDED_ITEMS,
  LandingCopySchema,
  landingUserMessage,
  type LandingCopy,
} from "./ai-shared.ts";

/** Alias de Google que siempre apunta al Flash estable más reciente. Se cambia con GEMINI_MODEL. */
export const DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
/** Respaldo si el principal está saturado (503) o sin cupo (429): Flash-Lite tiene su propio cupo. */
export const FALLBACK_GEMINI_MODEL = "gemini-flash-lite-latest";
/** Tiempo máximo por intento y para todos los intentos juntos (la ruta tiene 60 s). */
const ATTEMPT_TIMEOUT_MS = 25_000;
const TOTAL_BUDGET_MS = 50_000;
/** Pausas antes de reintentar el mismo modelo cuando Google responde 500/503. */
const RETRY_DELAYS_MS = [1_000, 2_500];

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

/** Cuerpo de generateContent: instrucciones de sistema, brief y JSON con los 22 textos y "Qué incluye". */
export function geminiRequestBody(params: { brief: string; studioName: string; templateLabel: string }) {
  return {
    systemInstruction: { parts: [{ text: LANDING_SYSTEM_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: landingUserMessage(params) }] }],
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          ...Object.fromEntries(LANDING_COPY_FIELDS.map((f) => [f, { type: "STRING" }])),
          included_items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { en: { type: "STRING" }, es: { type: "STRING" } },
              required: ["en", "es"],
              propertyOrdering: ["en", "es"],
            },
          },
        },
        required: [...LANDING_COPY_FIELDS, "included_items"],
        propertyOrdering: [...LANDING_COPY_FIELDS, "included_items"],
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
  // Si un modelo devuelve más puntos de la cuenta, se quedan los primeros.
  if (data && typeof data === "object" && Array.isArray((data as { included_items?: unknown }).included_items)) {
    const d = data as { included_items: unknown[] };
    d.included_items = d.included_items.slice(0, MAX_INCLUDED_ITEMS);
  }
  const parsed = LandingCopySchema.safeParse(data);
  if (!parsed.success) throw new AiError("generation_failed", "Faltan campos en la respuesta");
  return parsed.data;
}

type CallOpts = {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
  /** Para las pruebas: pausa entre reintentos (por defecto, espera de verdad). */
  sleep?: (ms: number) => Promise<void>;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Llama a generateContent con reintentos: si Google está saturado (500/503)
 * reintenta el mismo modelo un par de veces y luego pasa al modelo de
 * respaldo; si el modelo no tiene cupo (429), pasa directo al respaldo.
 */
export async function callGemini(body: unknown, opts: CallOpts): Promise<GeminiResponse | null> {
  const doFetch = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? wait;
  const primary = opts.model || DEFAULT_GEMINI_MODEL;
  const models = primary === FALLBACK_GEMINI_MODEL ? [primary] : [primary, FALLBACK_GEMINI_MODEL];
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let lastStatus = 0;
  let sawRateLimit = false;

  for (const model of models) {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      const left = deadline - Date.now();
      if (left < 3_000) break;
      let res: Response;
      try {
        res = await doFetch(geminiEndpoint(model), {
          method: "POST",
          // La clave va en el header, nunca en la URL (no queda en registros).
          headers: { "Content-Type": "application/json", "x-goog-api-key": opts.apiKey },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, left)),
        });
      } catch (err) {
        console.warn(`[gemini] ${model}: sin respuesta (${(err as Error).name})`);
        lastStatus = 0;
        break; // tiempo agotado: probar el respaldo
      }
      if (res.ok) return (await res.json().catch(() => null)) as GeminiResponse | null;
      lastStatus = res.status;
      const detail = await res.text().catch(() => "");
      console.warn(`[gemini] ${model} respondió ${res.status}: ${detail.slice(0, 300)}`);
      if (res.status === 429) {
        sawRateLimit = true;
        break; // sin cupo en este modelo: probar el respaldo
      }
      if (res.status !== 500 && res.status !== 503) {
        throw new AiError("generation_failed", `Gemini respondió ${res.status}`);
      }
      if (attempt < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
  // Saturado o sin cupo en todos los modelos: el usuario ve "intenta en un minuto".
  if (sawRateLimit || lastStatus === 500 || lastStatus === 503) {
    throw new AiError("rate_limited", `Gemini no disponible (último ${lastStatus})`);
  }
  throw new AiError("generation_failed", `Sin respuesta de Gemini (último ${lastStatus})`);
}

export async function generateWithGemini(
  params: { brief: string; studioName: string; templateLabel: string },
  opts: CallOpts,
): Promise<LandingCopy> {
  return parseGeminiResponse(await callGemini(geminiRequestBody(params), opts));
}

/** Texto libre (sin esquema): para borradores como los contratos. */
export async function generateTextWithGemini(params: { system: string; user: string }, opts: CallOpts): Promise<string> {
  const json = await callGemini(
    {
      systemInstruction: { parts: [{ text: params.system }] },
      contents: [{ role: "user", parts: [{ text: params.user }] }],
      generationConfig: { temperature: 0.6 },
    },
    opts,
  );
  if (json?.promptFeedback?.blockReason) throw new AiError("generation_failed", `Bloqueado: ${json.promptFeedback.blockReason}`);
  const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
  if (!text) throw new AiError("generation_failed", "Sin texto");
  return text;
}
