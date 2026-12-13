import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultQuestions, normalizeAnswers, parseQuestions, questionId, questionsFor } from "./questionnaire.ts";

test("preguntas predeterminadas en el idioma del cliente", () => {
  assert.equal(questionsFor(null, "es")[0].label, "¿Qué te gustaría lograr con esta sesión?");
  assert.equal(questionsFor(null, "en")[0].id, "goal");
  // Datos dañados → predeterminadas.
  assert.equal(questionsFor([{ id: "x" }], "en").length, 4);
});

test("preguntas propias: válidas, sin ids repetidos y con tope", () => {
  const own = [
    { id: "a", label: "Hola", long: false, required: true },
    { id: "a", label: "Repetida", long: false, required: false },
  ];
  assert.deepEqual(parseQuestions(own), [own[0]]);
  assert.equal(parseQuestions([]), null);
  const many = Array.from({ length: 16 }, (_, i) => ({ id: `q${i}`, label: "x", long: false, required: false }));
  assert.equal(parseQuestions(many), null);
});

test("ids de preguntas nuevas", () => {
  assert.equal(questionId("¿Cuál es tu color favorito?", new Set()), "cual-es-tu-color-favorito");
  assert.equal(questionId("Color", new Set(["color"])), "color-2");
  assert.equal(questionId("???", new Set()), "q");
});

test("respuestas: obligatorias, recorte y copia de la pregunta", () => {
  const qs = defaultQuestions("es");
  assert.deepEqual(normalizeAnswers(qs, { people: "Ana" }), { ok: false, missing: ["goal"] });
  const ok = normalizeAnswers(qs, { goal: "  Fotos para la familia  ", people: "", style: 5, notes: "x".repeat(3000) });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.answers.length, 2);
    assert.deepEqual(ok.answers[0], { q: qs[0].label, a: "Fotos para la familia" });
    assert.equal(ok.answers[1].a.length, 2000);
  }
});
