// npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { LANDING_COPY_FIELDS, pickAiProvider } from "./ai-shared.ts";
import { AiError, DEFAULT_GEMINI_MODEL, FALLBACK_GEMINI_MODEL, generateWithGemini, geminiEndpoint, geminiRequestBody, parseGeminiResponse } from "./gemini.ts";

const params = { brief: "Mini sesiones de Navidad", studioName: "Dopa Studio", templateLabel: "Christmas" };
const fullCopy = {
  ...Object.fromEntries(LANDING_COPY_FIELDS.map((f) => [f, `texto ${f}`])),
  included_items: [{ en: "20-minute session", es: "Sesión de 20 minutos" }],
};
const okResponse = { candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(fullCopy) }] } }] };

test("proveedor: Gemini por defecto, Claude si se elige o es el único", () => {
  assert.equal(pickAiProvider({}), null);
  assert.equal(pickAiProvider({ GEMINI_API_KEY: "g" }), "gemini");
  assert.equal(pickAiProvider({ ANTHROPIC_API_KEY: "a" }), "claude");
  assert.equal(pickAiProvider({ GEMINI_API_KEY: "g", ANTHROPIC_API_KEY: "a" }), "gemini");
  assert.equal(pickAiProvider({ GEMINI_API_KEY: "g", ANTHROPIC_API_KEY: "a", LANDING_AI_PROVIDER: "claude" }), "claude");
  // Si se elige Claude pero no tiene clave, se usa la que haya.
  assert.equal(pickAiProvider({ GEMINI_API_KEY: "g", LANDING_AI_PROVIDER: "claude" }), "gemini");
});

test("petición a Gemini: instrucciones, brief y JSON con los 22 campos obligatorios", () => {
  assert.equal(LANDING_COPY_FIELDS.length, 22);
  const body = geminiRequestBody(params);
  assert.match(body.systemInstruction.parts[0].text, /bilingual/);
  assert.match(body.contents[0].parts[0].text, /Dopa Studio[\s\S]*Mini sesiones de Navidad/);
  assert.equal(body.generationConfig.responseMimeType, "application/json");
  assert.deepEqual(body.generationConfig.responseSchema.required, [...LANDING_COPY_FIELDS, "included_items"]);
  assert.equal(body.generationConfig.responseSchema.properties.included_items.type, "ARRAY");
  assert.deepEqual(body.generationConfig.responseSchema.properties.included_items.items.required, ["en", "es"]);
  assert.match(body.systemInstruction.parts[0].text, /included_items/);
  assert.equal((body.generationConfig.responseSchema.properties as Record<string, { type: string }>).headline_es.type, "STRING");
  assert.equal(geminiEndpoint(DEFAULT_GEMINI_MODEL), "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent");
});

test("respuesta de Gemini: lee el JSON y lo valida", () => {
  assert.equal(parseGeminiResponse(okResponse).headline_es, "texto headline_es");
  assert.throws(() => parseGeminiResponse({ promptFeedback: { blockReason: "SAFETY" } }), AiError);
  assert.throws(() => parseGeminiResponse({ candidates: [{ finishReason: "SAFETY" }] }), AiError);
  assert.throws(() => parseGeminiResponse({ candidates: [{ content: { parts: [{ text: "no es json" }] } }] }), AiError);
  assert.deepEqual(parseGeminiResponse(okResponse).included_items, [{ en: "20-minute session", es: "Sesión de 20 minutos" }]);
  // Más de 8 puntos: se quedan los primeros 8.
  const many = { ...fullCopy, included_items: Array.from({ length: 11 }, (_, i) => ({ en: `item ${i}`, es: `punto ${i}` })) };
  assert.equal(parseGeminiResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(many) }] } }] }).included_items.length, 8);
  const missing = { ...fullCopy } as Record<string, unknown>;
  delete missing.closer_body_es;
  assert.throws(() => parseGeminiResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(missing) }] } }] }), AiError);
});

test("llamada a Gemini: la clave va en el header, nunca en la URL; 429 = límite del plan gratis", async () => {
  let seenUrl = "";
  let seenHeaders: Record<string, string> = {};
  const fakeOk = (async (url: string, init: RequestInit) => {
    seenUrl = url;
    seenHeaders = init.headers as Record<string, string>;
    return new Response(JSON.stringify(okResponse), { status: 200 });
  }) as unknown as typeof fetch;
  const copy = await generateWithGemini(params, { apiKey: "secreta", fetchImpl: fakeOk });
  assert.equal(copy.eyebrow_en, "texto eyebrow_en");
  assert.equal(seenHeaders["x-goog-api-key"], "secreta");
  assert.equal(seenUrl.includes("secreta"), false);

  const fake429 = (async () => new Response("{}", { status: 429 })) as unknown as typeof fetch;
  await assert.rejects(generateWithGemini(params, { apiKey: "k", fetchImpl: fake429 }), (e: unknown) => e instanceof AiError && e.code === "rate_limited");
  const fake400 = (async () => new Response("{}", { status: 400 })) as unknown as typeof fetch;
  await assert.rejects(generateWithGemini(params, { apiKey: "k", fetchImpl: fake400 }), (e: unknown) => e instanceof AiError && e.code === "generation_failed");
  const custom = (async (url: string) => {
    seenUrl = url;
    return new Response(JSON.stringify(okResponse), { status: 200 });
  }) as unknown as typeof fetch;
  await generateWithGemini(params, { apiKey: "k", model: "gemini-otro", fetchImpl: custom });
  assert.match(seenUrl, /models\/gemini-otro:generateContent$/);
});

test("Gemini saturado (503): reintenta, pasa al modelo de respaldo y, si todo falla, pide esperar", async () => {
  const noSleep = async () => {};
  const urls: string[] = [];
  // El principal responde 503 dos veces y luego funciona.
  let calls = 0;
  const flaky = (async (url: string) => {
    urls.push(url);
    calls++;
    return calls <= 2 ? new Response("overloaded", { status: 503 }) : new Response(JSON.stringify(okResponse), { status: 200 });
  }) as unknown as typeof fetch;
  const copy = await generateWithGemini(params, { apiKey: "k", fetchImpl: flaky, sleep: noSleep });
  assert.equal(copy.eyebrow_en, "texto eyebrow_en");
  assert.equal(urls.length, 3);
  assert.ok(urls.every((u) => u.includes(DEFAULT_GEMINI_MODEL)));

  // El principal siempre saturado: responde el de respaldo.
  urls.length = 0;
  const primaryDown = (async (url: string) => {
    urls.push(url);
    return url.includes(`/${FALLBACK_GEMINI_MODEL}:`)
      ? new Response(JSON.stringify(okResponse), { status: 200 })
      : new Response("overloaded", { status: 503 });
  }) as unknown as typeof fetch;
  await generateWithGemini(params, { apiKey: "k", fetchImpl: primaryDown, sleep: noSleep });
  assert.equal(urls.filter((u) => u.includes(`/${DEFAULT_GEMINI_MODEL}:`)).length, 3);
  assert.ok(urls.at(-1)?.includes(`/${FALLBACK_GEMINI_MODEL}:`));

  // Sin cupo (429) en el principal: pasa directo al respaldo, sin reintentar.
  urls.length = 0;
  const noQuota = (async (url: string) => {
    urls.push(url);
    return url.includes(`/${FALLBACK_GEMINI_MODEL}:`)
      ? new Response(JSON.stringify(okResponse), { status: 200 })
      : new Response("{}", { status: 429 });
  }) as unknown as typeof fetch;
  await generateWithGemini(params, { apiKey: "k", fetchImpl: noQuota, sleep: noSleep });
  assert.equal(urls.length, 2);

  // Todo saturado: "intenta en un minuto" (no un error genérico).
  const allDown = (async () => new Response("overloaded", { status: 503 })) as unknown as typeof fetch;
  await assert.rejects(
    generateWithGemini(params, { apiKey: "k", fetchImpl: allDown, sleep: noSleep }),
    (e: unknown) => e instanceof AiError && e.code === "rate_limited",
  );
});
