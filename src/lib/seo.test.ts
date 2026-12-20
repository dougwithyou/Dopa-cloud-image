import { test } from "node:test";
import assert from "node:assert/strict";
import { localizedPath, splitLocalePath } from "./seo.ts";

test("localizedPath: inglés sin prefijo, español con /es", () => {
  assert.equal(localizedPath("/", "en"), "/");
  assert.equal(localizedPath("/", "es"), "/es");
  assert.equal(localizedPath("/join", "es"), "/es/join");
});

test("splitLocalePath: solo páginas públicas con versión en dos idiomas", () => {
  assert.deepEqual(splitLocalePath("/es"), { locale: "es", path: "/" });
  assert.deepEqual(splitLocalePath("/es/"), { locale: "es", path: "/" });
  assert.deepEqual(splitLocalePath("/es/join"), { locale: "es", path: "/join" });
  assert.deepEqual(splitLocalePath("/join"), { locale: null, path: "/join" });
  assert.deepEqual(splitLocalePath("/"), { locale: null, path: "/" });
  assert.equal(splitLocalePath("/es/dashboard"), null);
  assert.equal(splitLocalePath("/es/es"), null);
  assert.equal(splitLocalePath("/dashboard"), null);
  assert.equal(splitLocalePath("/espresso"), null);
});
