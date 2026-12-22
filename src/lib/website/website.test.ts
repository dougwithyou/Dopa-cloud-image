import test from "node:test";
import assert from "node:assert/strict";
import { KIND_TEMPLATES, MAX_FAQ, WEBSITE_TEMPLATES, isWebsiteKind, emphasisParts, parseWebsiteContent, pickBi, portfolioImageIds, withDefaultImages } from "./content.ts";
import { DEFAULT_PALETTE, WEBSITE_PALETTES, getWebsitePalette, isWebsitePalette } from "./palettes.ts";
import { WebsiteCopySchema, applyWebsiteCopy, parseWebsiteCopy, websiteUserMessage } from "./ai-shared.ts";
import { RESERVED_LANDING_SLUGS, isLandingSlug } from "../landing/slug.ts";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const D = "44444444-4444-4444-8444-444444444444";

test("el contenido vacío trae todas las secciones", () => {
  const c = parseWebsiteContent({});
  assert.equal(c.hero.title.es, "");
  assert.equal(c.about.show, true);
  assert.deepEqual(c.hero.images, []);
  assert.equal(c.about.image, null);
  assert.equal(c.testimonials.items.length, 0);
});

test("el contenido inválido no rompe: vuelve a empezar", () => {
  const c = parseWebsiteContent({ hero: { title: { es: "x".repeat(500) } } });
  assert.equal(c.hero.title.es, "");
  assert.equal(parseWebsiteContent(null).contact.show, true);
});

test("una foto tiene una sola fuente", () => {
  const bad = parseWebsiteContent({ about: { image: { p: A, u: "https://x.supabase.co/a.jpg" } } });
  assert.equal(bad.about.image, null);
  const good = parseWebsiteContent({ about: { image: { p: A } } });
  assert.deepEqual(good.about.image, { p: A, x: 50, y: 50 });
});

test("pickBi usa el otro idioma si falta", () => {
  assert.equal(pickBi("es", { es: "", en: "Hello" }), "Hello");
  assert.equal(pickBi("en", { es: "Hola", en: "Hello" }), "Hello");
  assert.equal(pickBi("es", { es: "Hola", en: "Hello" }), "Hola");
});

test("las fotos faltantes salen del portafolio sin repetirse", () => {
  const c = parseWebsiteContent({ hero: { images: [{ p: B }] } });
  const filled = withDefaultImages(c, [A, B, C, D]);
  assert.deepEqual(filled.hero.images.map((i) => i.p), [B, A, C]);
  assert.equal(filled.about.image?.p, D);
  assert.deepEqual(portfolioImageIds(filled), [B, A, C, D]);
  const none = withDefaultImages(parseWebsiteContent({}), []);
  assert.equal(none.about.image, null);
});

test("énfasis con **palabra**", () => {
  assert.deepEqual(emphasisParts("Historias **reales** de gente"), [
    { text: "Historias ", em: false },
    { text: "reales", em: true },
    { text: " de gente", em: false },
  ]);
});

test("paletas: claves únicas y una por defecto para cada plantilla", () => {
  const keys = WEBSITE_PALETTES.map((p) => p.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of Object.values(DEFAULT_PALETTE)) assert.ok(isWebsitePalette(key));
  assert.equal(getWebsitePalette("nada", "documental").key, "mono");
  assert.equal(getWebsitePalette("niebla").key, "niebla");
  for (const p of WEBSITE_PALETTES) assert.match(p.key, /^[a-z]{1,30}$/);
});

test("las landings no pueden llamarse como el catálogo de sesiones", () => {
  for (const slug of ["sesiones", "sessions", "portfolio", "bio"]) {
    assert.ok(RESERVED_LANDING_SLUGS.has(slug));
    assert.equal(isLandingSlug(slug), false);
  }
});

const COPY = {
  hero_eyebrow_es: "Bienvenidos", hero_eyebrow_en: "Welcome",
  hero_title_es: "Fotografío **historias** reales", hero_title_en: "I photograph real **stories**",
  hero_lead_es: "Sin poses.", hero_lead_en: "No poses.",
  about_heading_es: "Sobre mí", about_heading_en: "About me",
  about_body_es: "Soy fotógrafo.", about_body_en: "I'm a photographer.",
  stats: [{ value: "12", label_es: "años", label_en: "years" }],
  sessions_heading_es: "Sesiones", sessions_heading_en: "Sessions", sessions_lead_es: "", sessions_lead_en: "",
  portfolio_heading_es: "Trabajo", portfolio_heading_en: "Work", portfolio_lead_es: "", portfolio_lead_en: "",
  contact_heading_es: "Hablemos", contact_heading_en: "Let's talk", contact_body_es: "", contact_body_en: "",
};

test("la respuesta de la IA se lee con o sin cerco de código", () => {
  assert.equal(parseWebsiteCopy("```json\n" + JSON.stringify(COPY) + "\n```").hero_title_en, "I photograph real **stories**");
  assert.throws(() => parseWebsiteCopy("sin json"));
  assert.throws(() => parseWebsiteCopy(JSON.stringify({ ...COPY, hero_title_es: "" })));
  assert.ok(WebsiteCopySchema.safeParse(COPY).success);
});

test("aplicar la IA cambia textos y deja fotos y testimonios", () => {
  const base = parseWebsiteContent({
    hero: { images: [{ p: A }] },
    about: { show: false },
    testimonials: { items: [{ name: "Ana", quote: { es: "Genial", en: "Great" } }] },
  });
  const next = applyWebsiteCopy(base, COPY);
  assert.equal(next.hero.title.es, "Fotografío **historias** reales");
  assert.deepEqual(next.hero.images, base.hero.images);
  assert.equal(next.about.show, false);
  assert.equal(next.about.stats[0].label.en, "years");
  assert.equal(next.testimonials.items[0].name, "Ana");
  assert.ok(parseWebsiteContent(next).hero.title.es, "el resultado sigue siendo contenido válido");
});

test("el mensaje a la IA lleva la guía de la plantilla y las sesiones", () => {
  const msg = websiteUserMessage({ brief: "Fotógrafo en Miami", studioName: "Dopa", template: "retrato", sessions: ["Bodas"], portfolioSections: [] });
  assert.match(msg, /Retrato/);
  assert.match(msg, /Bodas/);
  assert.match(msg, /Fotógrafo en Miami$/);
});

test("preguntas frecuentes: vacías por defecto, con tope y sin romper el resto", () => {
  assert.equal(parseWebsiteContent({}).faq.items.length, 0);
  const ok = parseWebsiteContent({ hero: { title: { es: "Hola" } }, faq: { items: [{ q: { es: "¿Cuánto dura?" }, a: { es: "Una hora." } }] } });
  assert.equal(ok.faq.items[0].a.es, "Una hora.");
  assert.equal(ok.faq.show, true);
  const many = Array.from({ length: MAX_FAQ + 1 }, () => ({ q: { es: "q" }, a: { es: "a" } }));
  assert.equal(parseWebsiteContent({ hero: { title: { es: "Hola" } }, faq: { items: many } }).hero.title.es, "");
});

test("el titular de 'sobre mí' admite una frase larga", () => {
  const long = "a".repeat(280);
  assert.equal(parseWebsiteContent({ about: { heading: { es: long } } }).about.heading.es, long);
});

test("cada plantilla tiene paleta por defecto y guía para la IA", () => {
  assert.equal(WEBSITE_TEMPLATES.length, 11);
  for (const t of WEBSITE_TEMPLATES) {
    assert.ok(isWebsitePalette(DEFAULT_PALETTE[t]), t);
    const msg = websiteUserMessage({ brief: "x", studioName: "Dopa", template: t, sessions: [], portfolioSections: [] });
    assert.doesNotMatch(msg, /undefined/, t);
  }
  assert.equal(getWebsitePalette(null, "sol").key, "sol");
});

test("principal y bio-site ofrecen todas las plantillas, cada una una vez", () => {
  for (const kind of ["main", "bio"] as const) {
    assert.deepEqual([...KIND_TEMPLATES[kind]].sort(), [...WEBSITE_TEMPLATES].sort());
  }
  assert.equal(KIND_TEMPLATES.bio[0], "bio");
  assert.ok(isWebsiteKind("bio") && isWebsiteKind("main") && !isWebsiteKind("blog"));
});

test("el sitio de muestra solo usa fotos de muestra (nunca del estudio)", async () => {
  const { sampleWebsiteView } = await import("./sample.ts");
  for (const tpl of ["editorial", "bio"] as const) {
    const v = sampleWebsiteView(tpl, "es", { slug: "x", name: "Estudio", logoUrl: null, logoDarkUrl: null });
    const srcs = [
      ...v.content.hero.images.map((i) => v.image(i)?.src),
      v.image(v.content.about.image)?.src,
      ...v.sessions.map((s) => s.image?.src),
      ...v.portfolio.flatMap((s) => s.photos.map((p) => p.previewUrl)),
    ];
    assert.ok(srcs.length > 10);
    for (const src of srcs) assert.match(String(src), /^\/template-samples\/[a-z-]+\.webp$/);
  }
});

test("Perla y Carmín: texto oscuro sobre su color de bloque", async () => {
  const { getWebsitePalette } = await import("./palettes.ts");
  for (const key of ["perla", "carmin"]) assert.notEqual(getWebsitePalette(key).onDark.toLowerCase(), "#ffffff");
});

test("plantillas Tiras y Revista: en la lista, con paleta propia", () => {
  for (const tpl of ["tiras", "revista"] as const) {
    assert.ok((WEBSITE_TEMPLATES as readonly string[]).includes(tpl));
    assert.ok(isWebsitePalette(DEFAULT_PALETTE[tpl]));
  }
  assert.equal(DEFAULT_PALETTE.tiras, "mono");
  assert.equal(DEFAULT_PALETTE.revista, "papel");
});

test("fuentes: al menos 10, claves únicas, sans y serif para combinar", async () => {
  const { WEBSITE_FONTS, isWebsiteFont } = await import("./fonts.ts");
  assert.ok(WEBSITE_FONTS.length >= 10);
  assert.equal(new Set(WEBSITE_FONTS.map((f) => f.key)).size, WEBSITE_FONTS.length);
  assert.ok(WEBSITE_FONTS.filter((f) => f.kind === "sans").length >= 5);
  assert.ok(WEBSITE_FONTS.filter((f) => f.kind === "serif").length >= 5);
  for (const f of WEBSITE_FONTS) {
    assert.match(f.key, /^[a-z0-9-]{1,30}$/);
    assert.match(f.css, /^var\(--tf-[a-z-]+\), /);
  }
  assert.ok(isWebsiteFont("inter") && !isWebsiteFont("comic-sans") && !isWebsiteFont(""));
});

test("fuentes: se guardan en el contenido y lo inválido vuelve a la de la plantilla", () => {
  assert.deepEqual(parseWebsiteContent({}).fonts, { heading: "", body: "" });
  assert.deepEqual(parseWebsiteContent({ fonts: { heading: "fraunces", body: "inter" } }).fonts, { heading: "fraunces", body: "inter" });
  assert.deepEqual(parseWebsiteContent({ fonts: { heading: "x;}body{", body: 3 } }).fonts, { heading: "", body: "" });
  // El resto del contenido no se pierde por una fuente mala.
  assert.equal(parseWebsiteContent({ fonts: { heading: "<script>" }, hero: { title: { es: "Hola", en: "" } } }).hero.title.es, "Hola");
});

test("fuentes: variables CSS solo para claves conocidas", async () => {
  const { fontOverrides } = await import("./fonts.ts");
  assert.deepEqual(fontOverrides(null), { style: {}, attrs: {} });
  assert.deepEqual(fontOverrides({ heading: "", body: "nope" }), { style: {}, attrs: {} });
  const o = fontOverrides({ heading: "cormorant", body: "inter" });
  assert.equal(o.attrs["data-hf"], "cormorant");
  assert.equal(o.attrs["data-bf"], "inter");
  assert.match(String((o.style as Record<string, string>)["--w-font-heading"]), /--tf-cormorant/);
  assert.match(String((o.style as Record<string, string>)["--w-font-body"]), /--tf-inter/);
});

test("fuentes: la vista previa prueba sin guardar y vacío vuelve a la de la plantilla", async () => {
  const { withFontsOverride } = await import("./content.ts");
  const c = parseWebsiteContent({ fonts: { heading: "fraunces", body: "inter" } });
  assert.equal(withFontsOverride(c, undefined), c);
  assert.deepEqual(withFontsOverride(c, { heading: "bodoni", body: null }).fonts, { heading: "bodoni", body: "inter" });
  assert.deepEqual(withFontsOverride(c, { heading: "", body: "" }).fonts, { heading: "", body: "" });
  assert.deepEqual(withFontsOverride(c, { heading: "a b;", body: null }).fonts, { heading: "", body: "inter" });
});
