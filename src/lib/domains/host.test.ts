import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyHost, decodeHostStudio, encodeHostStudio, rootDomainFrom, studioOrigin, studioRoute } from "./host.ts";

const ROOT = "hidopacloud.com";

test("dominio raíz desde la URL de la app", () => {
  assert.equal(rootDomainFrom("https://hidopacloud.com"), ROOT);
  assert.equal(rootDomainFrom("https://www.hidopacloud.com/"), ROOT);
  assert.equal(rootDomainFrom("http://localhost:3000"), null);
  assert.equal(rootDomainFrom("https://hi-dopa-cloud-seven.vercel.app"), null);
  assert.equal(rootDomainFrom("http://127.0.0.1:3000"), null);
  assert.equal(rootDomainFrom(undefined), null);
});

test("clasifica el host", () => {
  assert.deepEqual(classifyHost("hidopacloud.com", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("www.hidopacloud.com", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("estudio-ana.hidopacloud.com", ROOT), { kind: "subdomain", label: "estudio-ana" });
  assert.deepEqual(classifyHost("Estudio-Ana.HidopaCloud.com:443", ROOT), { kind: "subdomain", label: "estudio-ana" });
  assert.deepEqual(classifyHost("api.hidopacloud.com", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("dashboard.hidopacloud.com", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("a.b.hidopacloud.com", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("hi-dopa-cloud-seven.vercel.app", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("localhost:3000", ROOT), { kind: "app" });
  assert.deepEqual(classifyHost("galeria.estudioana.com", ROOT), { kind: "custom", domain: "galeria.estudioana.com" });
  assert.deepEqual(classifyHost("estudio-ana.hidopacloud.com", null), { kind: "app" });
  assert.deepEqual(classifyHost("", ROOT), { kind: "app" });
});

test("rutas en la dirección de un estudio", () => {
  assert.deepEqual(studioRoute("/", "ana"), { action: "rewrite", pathname: "/ana" });
  assert.deepEqual(studioRoute("/bodas", "ana"), { action: "rewrite", pathname: "/ana/bodas" });
  assert.deepEqual(studioRoute("/bodas/reservar", "ana"), { action: "rewrite", pathname: "/ana/bodas/reservar" });
  assert.deepEqual(studioRoute("/robots.txt", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/g/abc", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/portal", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/login", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/api/share/x", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/reserva/1", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/_next/data/x.json", "ana"), { action: "pass" });
  assert.deepEqual(studioRoute("/dashboard/projects", "ana"), { action: "app" });
  assert.deepEqual(studioRoute("/signup", "ana"), { action: "app" });
  assert.deepEqual(studioRoute("/ana/bodas", "ana"), { action: "redirect", pathname: "/bodas" });
  assert.deepEqual(studioRoute("/ana", "ana"), { action: "redirect", pathname: "/" });
});

test("origen público del estudio", () => {
  const appBase = "https://hidopacloud.com";
  assert.deepEqual(studioOrigin({ slug: "ana", root: ROOT, appBase }), { origin: "https://ana.hidopacloud.com", onStudioHost: true });
  assert.deepEqual(studioOrigin({ slug: "ana", domain: "galeria.ana.com", root: ROOT, appBase }), {
    origin: "https://galeria.ana.com",
    onStudioHost: true,
  });
  assert.deepEqual(studioOrigin({ slug: null, root: ROOT, appBase }), { origin: appBase, onStudioHost: false });
  assert.deepEqual(studioOrigin({ slug: "ana", root: null, appBase: "http://localhost:3000/" }), {
    origin: "http://localhost:3000",
    onStudioHost: false,
  });
});

test("el estudio del host viaja en un encabezado ASCII", () => {
  const s = { id: "1", slug: "ana", name: "Estudio Peña ✨", logoUrl: null };
  const enc = encodeHostStudio(s);
  assert.match(enc, /^[\x20-\x7e]+$/);
  assert.deepEqual(decodeHostStudio(enc), s);
  assert.equal(decodeHostStudio("basura"), null);
  assert.equal(decodeHostStudio(null), null);
});
