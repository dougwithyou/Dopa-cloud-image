import { test } from "node:test";
import assert from "node:assert/strict";
import { contactLinks, normalizeEmail, normalizeInstagram, normalizeWebsite, normalizeWhatsapp } from "./studio-home.ts";

test("Instagram: arroba, enlace o usuario", () => {
  assert.equal(normalizeInstagram("@hi.dopa_studio"), "hi.dopa_studio");
  assert.equal(normalizeInstagram("https://www.instagram.com/hi.dopa/?hl=es"), "hi.dopa");
  assert.equal(normalizeInstagram("instagram.com/hidopa/"), "hidopa");
  assert.equal(normalizeInstagram("  "), null);
  assert.equal(normalizeInstagram("hi dopa"), null);
  assert.equal(normalizeInstagram("a".repeat(31)), null);
});

test("WhatsApp: solo dígitos con código de país", () => {
  assert.equal(normalizeWhatsapp("+1 (786) 555-1234"), "17865551234");
  assert.equal(normalizeWhatsapp("0058 412 555 1234"), "584125551234");
  assert.equal(normalizeWhatsapp("https://wa.me/17865551234?text=hola"), "17865551234");
  assert.equal(normalizeWhatsapp("12345"), null);
  assert.equal(normalizeWhatsapp(""), null);
});

test("Sitio web: siempre https", () => {
  assert.equal(normalizeWebsite("estudio.com"), "https://estudio.com");
  assert.equal(normalizeWebsite("http://www.estudio.com/"), "https://www.estudio.com");
  assert.equal(normalizeWebsite("https://estudio.com/sobre-mi"), "https://estudio.com/sobre-mi");
  assert.equal(normalizeWebsite("no es web"), null);
  assert.equal(normalizeWebsite("localhost"), null);
  assert.equal(normalizeWebsite(""), null);
});

test("Correo", () => {
  assert.equal(normalizeEmail(" Hola@Estudio.com "), "hola@estudio.com");
  assert.equal(normalizeEmail("hola@"), null);
});

test("Enlaces de contacto en orden fijo", () => {
  const links = contactLinks({ home_instagram: "hidopa", home_whatsapp: "17865551234", home_email: null, home_website: "https://www.estudio.com" });
  assert.deepEqual(
    links.map((l) => [l.kind, l.href, l.label]),
    [
      ["instagram", "https://instagram.com/hidopa", "@hidopa"],
      ["whatsapp", "https://wa.me/17865551234", "+17865551234"],
      ["website", "https://www.estudio.com", "estudio.com"],
    ],
  );
  assert.deepEqual(contactLinks({ home_instagram: null, home_whatsapp: null, home_email: null, home_website: null }), []);
});
