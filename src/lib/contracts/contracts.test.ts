import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONTRACT_TEMPLATE_ES, renderContractVariables } from "./template.ts";
import { contractMarkdownToHtml } from "./markdown.ts";

test("resuelve las variables conocidas y deja las desconocidas", () => {
  const out = renderContractVariables("{{client.name}} · {{studio.name}} · {{amount}} · {{location}} · {{otra}}", {
    clientName: "Ana",
    studioName: "Dopa Studio",
    amountCents: 15000,
    currency: "usd",
    locale: "es",
  });
  assert.equal(out, "Ana · Dopa Studio · $150.00 · {{location}} · {{otra}}");
});

test("la fecha de la sesión usa la zona horaria del estudio", () => {
  // 02:00 UTC del 21 es todavía el 20 en Nueva York.
  const ny = renderContractVariables("{{date}}", { sessionDate: "2026-12-21T02:00:00Z", timeZone: "America/New_York", locale: "es" });
  assert.match(ny, /20 de diciembre de 2026/);
  const utc = renderContractVariables("{{date}}", { sessionDate: "2026-12-21T02:00:00Z", timeZone: "UTC", locale: "en" });
  assert.match(utc, /December 21, 2026/);
});

test("la plantilla en español queda sin variables con todos los datos", () => {
  const out = renderContractVariables(DEFAULT_CONTRACT_TEMPLATE_ES, {
    clientName: "Ana",
    studioName: "Dopa",
    amountCents: 100,
    currency: "usd",
    sessionDate: "2026-12-20T15:00:00Z",
    sessionType: "Navidad",
    location: "Estudio",
    timeZone: "America/New_York",
    locale: "es",
  });
  assert.doesNotMatch(out, /\{\{/);
});

test("el HTML del contrato escapa lo que escribe el estudio", () => {
  const html = contractMarkdownToHtml('## Título\n\n<script>alert(1)</script> **negrita**\n\n- <img src=x onerror=alert(1)>');
  assert.doesNotMatch(html, /<script|<img/);
  assert.match(html, /<strong>negrita<\/strong>/);
});

test("la firma del estudio solo se acepta desde su propia carpeta de booking-media", async () => {
  const { isOwnMediaUrl } = await import("../bookings/media-rules.ts");
  const sb = "https://abc.supabase.co";
  const id = "11111111-1111-1111-1111-111111111111";
  const ok = `${sb}/storage/v1/object/public/booking-media/${id}/signature/2b1c.png`;
  assert.equal(isOwnMediaUrl(ok, id, sb), true);
  assert.equal(isOwnMediaUrl(ok, "22222222-2222-2222-2222-222222222222", sb), false);
  assert.equal(isOwnMediaUrl("http://169.254.169.254/latest", id, sb), false);
  assert.equal(isOwnMediaUrl(`${sb}/storage/v1/object/public/booking-media/${id}/../x/a.png`, id, sb), false);
  assert.equal(isOwnMediaUrl(`${sb}/storage/v1/object/public/booking-media/${id}/%2e%2e/a.png`, id, sb), false);
  assert.equal(isOwnMediaUrl(ok, id, undefined), false);
});
