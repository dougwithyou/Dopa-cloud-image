import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHomeCopy } from "./home-ai-shared.ts";

const copy = { title_es: "Elige tu **sesión**", title_en: "Choose your **session**", lead_es: "Hola.", lead_en: "Hi." };

test("lee el JSON de la IA, con o sin cerco de código", () => {
  assert.deepEqual(parseHomeCopy(JSON.stringify(copy)), copy);
  assert.deepEqual(parseHomeCopy("```json\n" + JSON.stringify(copy) + "\n```"), copy);
  assert.deepEqual(parseHomeCopy("Aquí está:\n" + JSON.stringify(copy)), copy);
});

test("rechaza respuestas incompletas o sin JSON", () => {
  assert.throws(() => parseHomeCopy("no puedo"));
  assert.throws(() => parseHomeCopy(JSON.stringify({ ...copy, lead_en: "" })));
  assert.throws(() => parseHomeCopy(JSON.stringify({ title_es: "x" })));
});
