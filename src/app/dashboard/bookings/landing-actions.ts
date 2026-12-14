"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCreatorContext } from "@/lib/auth";
import { getI18n } from "@/i18n/server";
import { getTemplate } from "@/lib/landing/templates";
import { DEFAULT_SECTION_ORDER } from "@/lib/landing/sections";
import { LANDING_SLUG as SLUG, RESERVED_LANDING_SLUGS, slugify } from "@/lib/landing/slug";
import { studioDateTimeToIso } from "@/lib/bookings/time";
import { canAddLanding, limitsFor } from "@/lib/plans";
import { blocksPublishing, landingGaps } from "@/lib/landing/readiness";

// Acciones de landings, extras y códigos de descuento. Escriben con el cliente
// de la sesión: RLS garantiza que cada creador solo toca sus filas.

export type ActionState = { error?: string; message?: string } | null;

async function ctxOrLogin() {
  const ctx = await getCreatorContext();
  if (!ctx) redirect("/login");
  return ctx;
}

async function texts() {
  return (await getI18n()).t;
}

const Id = z.uuid();

function refresh() {
  revalidatePath("/dashboard/bookings", "layout");
}

// ---------------------------------------------------------------------------
// Landings
// ---------------------------------------------------------------------------

export async function createLanding(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const template = String(formData.get("template") ?? "general");
  const tpl = getTemplate(template);
  const headline = String(formData.get("headline") ?? "").trim().slice(0, 200);
  const base = slugify(String(formData.get("slug") ?? "") || headline || tpl?.value || "sesion");
  // "portfolio" es la página del portafolio del estudio.
  const slug = RESERVED_LANDING_SLUGS.has(base) ? `${base}-session` : base;
  if (!SLUG.test(slug)) return { error: t.bookings.editor.errors.slug };

  const { count } = await supabase.from("landing_pages").select("id", { count: "exact", head: true });
  const plan = limitsFor(creator.plan);
  if (!canAddLanding(plan, count ?? 0)) return { error: t.bookings.plan.landingLimit(plan.landingLimit ?? 0) };
  const { data, error } = await supabase
    .from("landing_pages")
    .insert({
      creator_id: creator.id,
      slug,
      template: tpl?.value ?? "general",
      status: "draft",
      ...(tpl?.starterCopy ?? {}),
      ...(tpl?.theme ? { theme: tpl.theme } : {}),
      headline_en: headline || tpl?.starterCopy?.headline_en || "",
      headline_es: headline || tpl?.starterCopy?.headline_es || "",
      section_order: DEFAULT_SECTION_ORDER,
      catalog_position: (count ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error || !data) return { error: error?.code === "23505" ? t.bookings.landings.slugTaken : t.errors.couldNotSave };

  // La landing nueva ofrece todas las locaciones activas (se puede cambiar).
  const { data: locations } = await supabase.from("locations").select("id").eq("is_active", true);
  if (locations?.length) {
    await supabase
      .from("landing_page_locations")
      .insert(locations.map((l) => ({ creator_id: creator.id, landing_page_id: data.id, location_id: l.id })));
  }
  refresh();
  redirect(`/dashboard/bookings/landings/${data.id}`);
}

export async function setLandingStatus(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  const status = z.enum(["draft", "published", "archived"]).safeParse(formData.get("status"));
  if (!id.success || !status.success) return;
  if (status.data === "published") {
    // Sin portada la página pública es un bloque de color vacío: no se publica.
    const { data: page } = await supabase
      .from("landing_pages")
      .select("hero_image_url, gallery, base_price_cents, subheadline_en, subheadline_es, about_body_en, about_body_es")
      .eq("id", id.data)
      .maybeSingle();
    if (!page || blocksPublishing(landingGaps({ ...page, gallery: page.gallery as { url?: string }[] }))) {
      refresh();
      return;
    }
  }
  const limit = limitsFor(creator.plan).landingLimit;
  if (status.data === "published" && limit !== null) {
    // Starter: solo `limit` páginas publicadas a la vez.
    const { count } = await supabase
      .from("landing_pages")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .neq("id", id.data);
    if ((count ?? 0) >= limit) {
      refresh();
      return;
    }
  }
  await supabase.from("landing_pages").update({ status: status.data }).eq("id", id.data);
  refresh();
}

/** Mueve una landing una posición arriba o abajo en el catálogo. */
export async function moveLanding(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  const dir = formData.get("dir") === "up" ? -1 : 1;
  if (!id.success) return;
  const { data: pages } = await supabase
    .from("landing_pages")
    .select("id, catalog_position, created_at")
    .order("catalog_position", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  const list = [...(pages ?? [])];
  const i = list.findIndex((p) => p.id === id.data);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(
    list.map((p, idx) =>
      p.catalog_position === idx + 1 ? null : supabase.from("landing_pages").update({ catalog_position: idx + 1 }).eq("id", p.id),
    ),
  );
  refresh();
}

export async function duplicateLanding(formData: FormData): Promise<void> {
  const { supabase, creator } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  const { data: page } = await supabase.from("landing_pages").select("*").eq("id", id.data).maybeSingle();
  if (!page) return;
  const { count } = await supabase.from("landing_pages").select("id", { count: "exact", head: true });
  if (!canAddLanding(limitsFor(creator.plan), count ?? 0)) return; // la lista ya muestra el aviso del plan
  const suffix = (await texts()).bookings.landings.copySuffix;
  const { id: _id, created_at: _c, updated_at: _u, slug, ...rest } = page;
  let copy: { id: string } | null = null;
  for (let n = 1; n <= 20 && !copy; n++) {
    const candidate = `${slug.slice(0, 70)}-${slugify(suffix)}${n > 1 ? `-${n}` : ""}`;
    const { data, error } = await supabase
      .from("landing_pages")
      .insert({ ...rest, creator_id: creator.id, slug: candidate, status: "draft", catalog_position: null })
      .select("id")
      .single();
    if (data) copy = data;
    else if (error?.code !== "23505") return;
  }
  if (!copy) return;
  const [{ data: locs }, { data: prods }] = await Promise.all([
    supabase.from("landing_page_locations").select("location_id").eq("landing_page_id", page.id),
    supabase.from("landing_page_products").select("product_id").eq("landing_page_id", page.id),
  ]);
  if (locs?.length) {
    await supabase
      .from("landing_page_locations")
      .insert(locs.map((l) => ({ creator_id: creator.id, landing_page_id: copy.id, location_id: l.location_id })));
  }
  if (prods?.length) {
    await supabase
      .from("landing_page_products")
      .insert(prods.map((p) => ({ creator_id: creator.id, landing_page_id: copy.id, product_id: p.product_id })));
  }
  refresh();
  redirect(`/dashboard/bookings/landings/${copy.id}`);
}

export async function deleteLanding(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("landing_pages").delete().eq("id", id.data);
  refresh();
}

// Lo que envía el editor. Todos los textos son opcionales; vacío = null.
const text = (max: number) => z.string().max(max).transform((v) => v.trim());
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const url = z.url().max(1000).nullable();

const LandingInput = z.object({
  id: Id,
  slug: z.string().regex(SLUG).refine((v) => !RESERVED_LANDING_SLUGS.has(v)),
  template: z.string().max(40),
  status: z.enum(["draft", "published", "archived"]),
  copy: z.record(
    z.enum([
      "eyebrow_en", "eyebrow_es", "headline_en", "headline_es", "subheadline_en", "subheadline_es",
      "cta_primary_en", "cta_primary_es", "cta_secondary_en", "cta_secondary_es",
      "gallery_eyebrow_en", "gallery_eyebrow_es", "gallery_heading_en", "gallery_heading_es",
      "about_heading_en", "about_heading_es", "about_body_en", "about_body_es",
      "closer_heading_en", "closer_heading_es", "closer_body_en", "closer_body_es",
    ]),
    text(4000),
  ),
  hero_image_url: url,
  hero_focal_x: z.number().min(0).max(100),
  hero_focal_y: z.number().min(0).max(100),
  about_image_url: url,
  background_music_url: url,
  gallery: z
    .array(
      z.object({
        url: z.url().max(1000),
        tag_en: text(120),
        tag_es: text(120),
        order: z.number().int().min(0),
        focal_x: z.number().min(0).max(100),
        focal_y: z.number().min(0).max(100),
      }),
    )
    .max(12),
  included_items: z.array(z.object({ en: text(200), es: text(200) })).max(20),
  base_price_cents: z.number().int().min(0).max(10_000_000).nullable(),
  show_price: z.boolean(),
  included_people: z.number().int().min(1).max(100),
  extra_person_price_cents: z.number().int().min(0).max(1_000_000),
  max_people: z.number().int().min(1).max(200),
  meta_pixel_id: z.union([z.literal(""), z.string().regex(/^\d{5,20}$/)]),
  discount_code_id: z.union([z.literal(""), Id]),
  theme: z.record(z.enum(["ink", "parchment", "parchment_dim", "clay", "moss", "gold", "wine"]), color),
  section_order: z.array(z.enum(["gallery", "testimonials", "about", "extras", "closer"])).max(5),
  locationIds: z.array(Id).max(100),
  productIds: z.array(Id).max(100),
});

export type LandingInput = z.input<typeof LandingInput>;

/** Guarda la landing y sincroniza sus locaciones y extras. */
export async function saveLanding(input: LandingInput): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const parsed = LandingInput.safeParse(input);
  if (!parsed.success) {
    const slugIssue = parsed.error.issues.some((i) => i.path[0] === "slug");
    return { error: slugIssue ? t.bookings.editor.errors.slug : t.bookings.editor.errors.save };
  }
  const p = parsed.data;
  if (
    p.status === "published" &&
    blocksPublishing(
      landingGaps({
        hero_image_url: p.hero_image_url,
        gallery: p.gallery,
        base_price_cents: p.base_price_cents,
        subheadline_en: p.copy.subheadline_en,
        subheadline_es: p.copy.subheadline_es,
        about_body_en: p.copy.about_body_en,
        about_body_es: p.copy.about_body_es,
      }),
    )
  ) {
    return { error: t.bookings.editor.errors.needsCover };
  }
  const copy = Object.fromEntries(Object.entries(p.copy).map(([k, v]) => [k, v || null])) as Record<string, string | null>;

  const { error } = await supabase
    .from("landing_pages")
    .update({
      ...copy,
      headline_en: p.copy.headline_en ?? "",
      headline_es: p.copy.headline_es ?? "",
      slug: p.slug,
      template: p.template || "general",
      status: p.status,
      hero_image_url: p.hero_image_url,
      hero_focal_x: Math.round(p.hero_focal_x),
      hero_focal_y: Math.round(p.hero_focal_y),
      about_image_url: p.about_image_url,
      background_music_url: p.background_music_url,
      gallery: p.gallery.map((g, i) => ({ ...g, order: i })),
      included_items: p.included_items.filter((item) => item.en || item.es),
      base_price_cents: p.base_price_cents,
      show_price: p.show_price,
      included_people: p.included_people,
      extra_person_price_cents: p.extra_person_price_cents,
      max_people: Math.max(p.included_people, p.max_people),
      meta_pixel_id: p.meta_pixel_id || null,
      discount_code_id: p.discount_code_id || null,
      theme: p.theme,
      section_order: p.section_order,
    })
    .eq("id", p.id);
  if (error) return { error: error.code === "23505" ? t.bookings.editor.errors.slugTaken : t.bookings.editor.errors.save };

  // Sincronizar relaciones: borrar lo que ya no está e insertar lo nuevo.
  const [{ data: curLocs }, { data: curProds }] = await Promise.all([
    supabase.from("landing_page_locations").select("location_id").eq("landing_page_id", p.id),
    supabase.from("landing_page_products").select("product_id").eq("landing_page_id", p.id),
  ]);
  const haveLocs = new Set((curLocs ?? []).map((l) => l.location_id));
  const haveProds = new Set((curProds ?? []).map((x) => x.product_id));
  const wantLocs = new Set(p.locationIds);
  const wantProds = new Set(p.productIds);
  const ops: PromiseLike<unknown>[] = [];
  const dropLocs = [...haveLocs].filter((id) => !wantLocs.has(id));
  const addLocs = [...wantLocs].filter((id) => !haveLocs.has(id));
  const dropProds = [...haveProds].filter((id) => !wantProds.has(id));
  const addProds = [...wantProds].filter((id) => !haveProds.has(id));
  if (dropLocs.length) ops.push(supabase.from("landing_page_locations").delete().eq("landing_page_id", p.id).in("location_id", dropLocs));
  if (addLocs.length)
    ops.push(supabase.from("landing_page_locations").insert(addLocs.map((location_id) => ({ creator_id: creator.id, landing_page_id: p.id, location_id }))));
  if (dropProds.length) ops.push(supabase.from("landing_page_products").delete().eq("landing_page_id", p.id).in("product_id", dropProds));
  if (addProds.length)
    ops.push(supabase.from("landing_page_products").insert(addProds.map((product_id) => ({ creator_id: creator.id, landing_page_id: p.id, product_id }))));
  await Promise.all(ops);

  refresh();
  return { message: t.bookings.editor.saved };
}

// ---------------------------------------------------------------------------
// Extras
// ---------------------------------------------------------------------------

const ProductForm = z.object({
  name: z.string().trim().min(1).max(160),
  name_es: z.string().trim().max(160),
  description: z.string().trim().max(1000),
  description_es: z.string().trim().max(1000),
  price: z.coerce.number().min(0).max(100_000),
  image: z.union([z.literal(""), z.url().max(1000)]),
});

function productFields(formData: FormData) {
  const parsed = ProductForm.safeParse({
    name: formData.get("name") ?? "",
    name_es: formData.get("name_es") ?? "",
    description: formData.get("description") ?? "",
    description_es: formData.get("description_es") ?? "",
    price: formData.get("price") ?? "",
    image: formData.get("image") ?? "",
  });
  if (!parsed.success) return null;
  const p = parsed.data;
  return {
    name: p.name,
    name_es: p.name_es || null,
    description: p.description || null,
    description_es: p.description_es || null,
    price_cents: Math.round(p.price * 100),
    images: p.image ? [{ url: p.image }] : [],
  };
}

export async function createProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const fields = productFields(formData);
  if (!fields) return { error: t.errors.invalidData };
  const { error } = await supabase.from("booking_products").insert({ creator_id: creator.id, ...fields });
  if (error) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.common.saved };
}

export async function updateProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await ctxOrLogin();
  const t = await texts();
  const id = Id.safeParse(formData.get("id"));
  const fields = productFields(formData);
  if (!id.success || !fields) return { error: t.errors.invalidData };
  const { error } = await supabase.from("booking_products").update(fields).eq("id", id.data);
  if (error) return { error: t.errors.couldNotSave };
  refresh();
  return { message: t.common.saved };
}

export async function setProductActive(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("booking_products").update({ is_active: formData.get("active") === "true" }).eq("id", id.data);
  refresh();
}

export async function deleteProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await ctxOrLogin();
  const t = await texts();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return { error: t.errors.invalidData };
  const { error } = await supabase.from("booking_products").delete().eq("id", id.data);
  // 23503: ya tiene compras (upsell_orders) que lo referencian.
  if (error) return { error: error.code === "23503" ? t.bookings.extras.cantDelete : t.errors.couldNotSave };
  refresh();
  return null;
}

// ---------------------------------------------------------------------------
// Códigos de descuento
// ---------------------------------------------------------------------------

export async function createDiscount(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, creator } = await ctxOrLogin();
  const t = await texts();
  const parsed = z
    .object({
      code: z.string().trim().min(1).max(40),
      type: z.enum(["percent", "fixed"]),
      value: z.coerce.number().min(0).max(100_000),
      expires: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
      maxUses: z.union([z.literal(""), z.coerce.number().int().min(1).max(1_000_000)]),
      promoParam: z.string().trim().max(60),
      landingId: z.union([z.literal(""), Id]),
    })
    .safeParse({
      code: formData.get("code") ?? "",
      type: formData.get("type"),
      value: formData.get("value") ?? "",
      expires: formData.get("expires") ?? "",
      maxUses: formData.get("maxUses") ?? "",
      promoParam: formData.get("promoParam") ?? "",
      landingId: formData.get("landingId") ?? "",
    });
  if (!parsed.success) return { error: t.errors.invalidData };
  const d = parsed.data;
  if (d.type === "percent" && d.value > 100) return { error: t.errors.invalidData };
  // Vence al final del día elegido, en la zona horaria del estudio.
  const { error } = await supabase.from("discount_codes").insert({
    creator_id: creator.id,
    code: d.code.toUpperCase(),
    type: d.type,
    value: d.type === "percent" ? d.value : Math.round(d.value * 100),
    expires_at: d.expires ? studioDateTimeToIso(d.expires, "23:59", creator.timezone) : null,
    max_uses: d.maxUses === "" ? null : d.maxUses,
    promo_param: d.promoParam || null,
    landing_page_id: d.landingId || null,
  });
  if (error) return { error: error.code === "23505" ? t.bookings.discounts.taken : t.errors.couldNotSave };
  refresh();
  return { message: t.common.saved };
}

export async function setDiscountActive(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("discount_codes").update({ is_active: formData.get("active") === "true" }).eq("id", id.data);
  refresh();
}

export async function deleteDiscount(formData: FormData): Promise<void> {
  const { supabase } = await ctxOrLogin();
  const id = Id.safeParse(formData.get("id"));
  if (!id.success) return;
  await supabase.from("discount_codes").delete().eq("id", id.data);
  refresh();
}
