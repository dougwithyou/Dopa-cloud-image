import { test } from "node:test";
import assert from "node:assert/strict";
import { dnsRecordsFor, domainStatus, normalizeDomain, vercelDomains, VercelDomainError } from "./vercel.ts";

test("normaliza y valida el dominio", () => {
  assert.equal(normalizeDomain(" https://Galeria.EstudioAna.com/ "), "galeria.estudioana.com");
  assert.equal(normalizeDomain("estudioana.com."), "estudioana.com");
  assert.equal(normalizeDomain("www.estudio-ana.co.uk/path?x=1"), "www.estudio-ana.co.uk");
  assert.equal(normalizeDomain("localhost"), null);
  assert.equal(normalizeDomain("ana.hidopacloud.com"), null);
  assert.equal(normalizeDomain("hidopacloud.com"), null);
  assert.equal(normalizeDomain("x.vercel.app"), null);
  assert.equal(normalizeDomain("book.hidopastudio.com"), null);
  assert.equal(normalizeDomain("gallery.hidopastudio.com"), "gallery.hidopastudio.com");
  assert.equal(normalizeDomain("-mal.com"), null);
  assert.equal(normalizeDomain("con espacio.com"), null);
  assert.equal(normalizeDomain("1.2.3.4"), null);
});

test("registros DNS: subdominio con CNAME, raíz con A, TXT si está en otra cuenta", () => {
  assert.deepEqual(
    dnsRecordsFor(
      { name: "galeria.ana.com", apexName: "ana.com", verified: true },
      { misconfigured: true, recommendedCNAME: [{ rank: 2, value: "otro.vercel-dns.com." }, { rank: 1, value: "abc.vercel-dns-017.com." }] },
    ),
    [{ type: "CNAME", name: "galeria", value: "abc.vercel-dns-017.com" }],
  );
  assert.deepEqual(dnsRecordsFor({ name: "ana.com", apexName: "ana.com", verified: true }, null), [
    { type: "A", name: "@", value: "76.76.21.21" },
  ]);
  assert.deepEqual(
    dnsRecordsFor(
      {
        name: "fotos.ana.com",
        apexName: "ana.com",
        verified: false,
        verification: [{ type: "TXT", domain: "_vercel.ana.com", value: "vc-domain-verify=fotos.ana.com,123" }],
      },
      { misconfigured: true, recommendedIPv4: [{ rank: 1, value: ["216.150.1.1"] }] },
    ),
    [
      { type: "CNAME", name: "fotos", value: "cname.vercel-dns.com" },
      { type: "TXT", name: "_vercel", value: "vc-domain-verify=fotos.ana.com,123" },
    ],
  );
});

test("activo solo si está verificado y bien configurado", () => {
  const pd = { name: "g.ana.com", apexName: "ana.com", verified: true };
  assert.equal(domainStatus(pd, { misconfigured: false }).status, "active");
  assert.equal(domainStatus(pd, { misconfigured: true }).status, "pending");
  assert.equal(domainStatus({ ...pd, verified: false }, { misconfigured: false }).status, "pending");
  assert.equal(domainStatus(pd, null).status, "pending");
});

function fakeFetch(routes: Record<string, (body: unknown) => [number, unknown]>) {
  const calls: string[] = [];
  const f = (async (url: string, init?: RequestInit) => {
    const u = new URL(url);
    const key = `${init?.method ?? "GET"} ${u.pathname}`;
    calls.push(`${key}?${u.searchParams.get("teamId")}`);
    const handler = routes[key];
    const [status, body] = handler ? handler(init?.body ? JSON.parse(String(init.body)) : null) : [404, { error: { code: "not_found", message: "no" } }];
    return new Response(JSON.stringify(body), { status });
  }) as typeof fetch;
  return { f, calls };
}

test("agregar: pendiente con su CNAME; comprobar: activo", async () => {
  let configured = false;
  const { f, calls } = fakeFetch({
    "POST /v10/projects/prj_1/domains": (b) => [200, { name: (b as { name: string }).name, apexName: "ana.com", verified: true }],
    "GET /v9/projects/prj_1/domains/galeria.ana.com": () => [200, { name: "galeria.ana.com", apexName: "ana.com", verified: true }],
    "GET /v6/domains/galeria.ana.com/config": () => [200, { misconfigured: !configured, recommendedCNAME: [{ rank: 1, value: "x.vercel-dns.com." }] }],
  });
  const v = vercelDomains({ token: "t", projectId: "prj_1", teamId: "team_1", fetch: f });
  const added = await v.add("galeria.ana.com");
  assert.deepEqual(added, { status: "pending", dns: [{ type: "CNAME", name: "galeria", value: "x.vercel-dns.com" }] });
  configured = true;
  assert.equal((await v.check("galeria.ana.com")).status, "active");
  assert.ok(calls.every((c) => c.endsWith("?team_1")));
});

test("agregar: dominio de otro proyecto falla con su código; quitar ignora 404", async () => {
  const { f } = fakeFetch({
    "POST /v10/projects/prj_1/domains": () => [409, { error: { code: "domain_already_in_use", message: "in use by another project" } }],
  });
  const v = vercelDomains({ token: "t", projectId: "prj_1", fetch: f });
  await assert.rejects(v.add("ana.com"), (e: unknown) => e instanceof VercelDomainError && e.code === "domain_already_in_use");
  await v.remove("ana.com");
});

test("agregar: si ya estaba en este proyecto, sigue con su estado", async () => {
  const { f } = fakeFetch({
    "POST /v10/projects/prj_1/domains": () => [409, { error: { code: "domain_already_in_use_by_project", message: "already in this project" } }],
    "GET /v9/projects/prj_1/domains/ana.com": () => [200, { name: "ana.com", apexName: "ana.com", verified: true }],
    "GET /v6/domains/ana.com/config": () => [200, { misconfigured: false }],
  });
  const v = vercelDomains({ token: "t", projectId: "prj_1", fetch: f });
  assert.equal((await v.add("ana.com")).status, "active");
});
