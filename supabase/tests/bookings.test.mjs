// Pruebas del módulo de Reservas: aislamiento entre creadores, FKs compuestas,
// privilegios por columna y disponibilidad pública de horarios.
//   npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const migrations = process.argv.slice(2).map((f) => readFileSync(f, "utf8"));
const db = new PGlite();

await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Claims del JWT (aal1/aal2) y factores de la verificación en dos pasos.
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant execute on function auth.jwt() to anon, authenticated, service_role;
  create table auth.mfa_factors (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null,
    status text not null default 'verified',
    factor_type text not null default 'totp'
  );
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);
for (const m of migrations) await db.exec(m);

const U = {
  a: "00000000-0000-0000-0000-00000000000a",
  b: "00000000-0000-0000-0000-00000000000b",
  c: "00000000-0000-0000-0000-00000000000c",
};
await db.exec(`insert into auth.users (id, email) values ('${U.a}','a@x.com'),('${U.b}','b@x.com'),('${U.c}','c@x.com');`);

const one = async (sql) => (await db.query(sql)).rows[0];
const { id: cA } = await one(`insert into public.creators (user_id, business_name, subscription_status, booking_slug)
  values ('${U.a}','Estudio A','active','estudio-a') returning id`);
const { id: cB } = await one(`insert into public.creators (user_id, business_name, subscription_status, booking_slug)
  values ('${U.b}','Estudio B','trialing','estudio-b') returning id`);
// C: suscripción cancelada y sin periodo de gracia.
const { id: cC } = await one(`insert into public.creators (user_id, business_name, subscription_status)
  values ('${U.c}','Estudio C','canceled') returning id`);

// Las pruebas generales usan Pro: los límites de Starter se prueban al final.
await db.exec(`update public.creators set plan = 'medium'`);

const { id: locA } = await one(`insert into public.locations (creator_id, name) values ('${cA}','Jardín A') returning id`);
const { id: locB } = await one(`insert into public.locations (creator_id, name) values ('${cB}','Jardín B') returning id`);
const { id: locC } = await one(`insert into public.locations (creator_id, name) values ('${cC}','Jardín C') returning id`);
const { id: pageA } = await one(`insert into public.landing_pages (creator_id, slug, headline_en, status)
  values ('${cA}','xmas','Xmas','published') returning id`);
const { id: pageB } = await one(`insert into public.landing_pages (creator_id, slug, headline_en, status)
  values ('${cB}','xmas','Xmas B','published') returning id`);

const slot = async (creator, loc, hours, blocked = false) =>
  (await one(`insert into public.availability_slots (creator_id, location_id, start_time, end_time, is_blocked)
    values ('${creator}','${loc}', now() + interval '${hours} hours', now() + interval '${hours + 1} hours', ${blocked})
    returning id`)).id;
const sA1 = await slot(cA, locA, 24);
const sA2 = await slot(cA, locA, 48);
const sA3 = await slot(cA, locA, 72, true);
const sA4 = await slot(cA, locA, 96);
const sB1 = await slot(cB, locB, 24);
await slot(cC, locC, 24);

const { id: custA } = await one(`insert into public.customers (creator_id, name, email) values ('${cA}','Ana','ana@x.com') returning id`);
const { id: custB } = await one(`insert into public.customers (creator_id, name, email) values ('${cB}','Bea','bea@x.com') returning id`);
const { id: bookA } = await one(`insert into public.bookings (creator_id, landing_page_id, location_id, slot_id, customer_id, status, amount_cents)
  values ('${cA}','${pageA}','${locA}','${sA1}','${custA}','confirmed',15000) returning id`);
await db.exec(`insert into public.bookings (creator_id, slot_id, customer_id, status) values ('${cB}','${sB1}','${custB}','confirmed');`);
await db.exec(`insert into public.holds (creator_id, slot_id, landing_page_id, client_email, expires_at)
  values ('${cA}','${sA2}','${pageA}','h@x.com', now() + interval '10 minutes');`);
await db.exec(`insert into public.page_views (creator_id, landing_page_id, event, visitor_id) values
  ('${cA}','${pageA}','view','v1'),('${cA}','${pageA}','view','v2'),('${cA}','${pageA}','book_click','v1'),
  ('${cB}','${pageB}','view','v9');`);
const { id: invA } = await one(`insert into public.invoices (creator_id, number, client_email, title, total_cents)
  values ('${cA}', 1001, 'ana@x.com', 'Sesión', 20000) returning id`);

let failures = 0;
function check(name, cond, detail = "") {
  if (cond) console.log(`✓ ${name}`);
  else {
    failures++;
    console.log(`✗ ${name} ${detail}`);
  }
}
async function fails(sql) {
  try {
    await db.query(sql);
    return null;
  } catch (e) {
    return e.message;
  }
}
async function as(userId, fn) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${userId}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role;`);
  }
}
const count = async (sql) => (await db.query(sql)).rows.length;

// ---------- Aislamiento ----------
await as(U.a, async () => {
  check("A ve solo su locación", (await count(`select id from public.locations`)) === 1);
  check("A ve solo su landing", (await count(`select id from public.landing_pages`)) === 1);
  check("A ve solo sus 4 horarios", (await count(`select id from public.availability_slots`)) === 4);
  check("A ve solo su reserva", (await count(`select id from public.bookings`)) === 1);
  check("A ve solo su cliente", (await count(`select id from public.customers`)) === 1);
  check("A ve su hold (solo lectura)", (await count(`select id from public.holds`)) === 1);
  check("A ve solo sus visitas", (await count(`select id from public.page_views`)) === 3);

  check(
    "A no puede reservar un horario de B (FK compuesta)",
    (await fails(`insert into public.bookings (creator_id, slot_id) values ('${cA}','${sB1}')`)) !== null,
  );
  check(
    "A no puede crear reservas a nombre de B (RLS)",
    (await fails(`insert into public.bookings (creator_id, slot_id) values ('${cB}','${sB1}')`)) !== null,
  );
  check(
    "A no puede crear horarios en la locación de B",
    (await fails(`insert into public.availability_slots (creator_id, location_id, start_time, end_time)
      values ('${cA}','${locB}', now(), now() + interval '1 hour')`)) !== null,
  );
  check(
    "A no puede vincular la landing de B a su locación",
    (await fails(`insert into public.landing_page_locations (creator_id, landing_page_id, location_id)
      values ('${cA}','${pageB}','${locA}')`)) !== null,
  );
  check(
    "A no puede usar un cliente de B en una factura",
    (await fails(`update public.invoices set customer_id = '${custB}' where id = '${invA}'`)) !== null,
  );
  check(
    "A no puede crear holds",
    /permission denied/.test(await fails(`insert into public.holds (creator_id, slot_id, expires_at) values ('${cA}','${sA4}', now())`)),
  );
  check(
    "A no puede registrar visitas falsas",
    /permission denied/.test(await fails(`insert into public.page_views (creator_id, landing_page_id) values ('${cA}','${pageA}')`)),
  );
  check(
    "A no puede fijar la sesión de Stripe de una reserva",
    /permission denied/.test(await fails(`update public.bookings set stripe_checkout_session_id = 'cs_x'`)),
  );
  check(
    "A no puede marcar una factura como pagada directamente",
    /permission denied/.test(await fails(`update public.invoices set status = 'paid'`)),
  );
  check(
    "A no puede cambiar el token de una factura",
    /permission denied/.test(await fails(`update public.invoices set token = 'x'`)),
  );
  check(
    "A no puede activar el cobro directo de la plataforma",
    /permission denied/.test(await fails(`update public.creators set booking_direct_charges = true`)),
  );
  check(
    "A no puede cambiar su comisión de plataforma",
    /permission denied/.test(await fails(`update public.creators set booking_platform_fee_percent = 0`)),
  );
  check(
    "A no puede numerar facturas (solo servidor)",
    /permission denied/.test(await fails(`select public.next_invoice_number('${cA}')`)),
  );
  const upd = await db.query(`update public.creators set timezone = 'America/Chicago', booking_slug = 'mi-estudio' returning id`);
  check("A puede cambiar su zona horaria y su dirección", upd.rows.length === 1);
  check(
    "Dirección pública inválida rechazada",
    (await fails(`update public.creators set booking_slug = 'Con Espacios'`)) !== null,
  );
  const st = await db.query(`update public.bookings set status = 'cancelled', admin_note = 'x' where id = '${bookA}' returning status`);
  check("A puede cancelar su reserva", st.rows[0]?.status === "cancelled");
  await db.query(`update public.bookings set status = 'confirmed' where id = '${bookA}'`);
  const manual = await fails(`insert into public.bookings (creator_id, slot_id, customer_id, status, payment_method, created_by_admin)
    values ('${cA}','${sA4}','${custA}','confirmed','cash',true)`);
  check("A puede crear una reserva manual (efectivo)", manual === null, manual ?? "");
  check(
    "Doble reserva del mismo horario rechazada",
    (await fails(`insert into public.bookings (creator_id, slot_id, status) values ('${cA}','${sA4}','pending')`)) !== null,
  );
  const funnel = await db.query(`select * from public.admin_booking_funnel(now() - interval '1 day')`);
  check(
    "Embudo: solo las landings de A, con 2 visitas únicas y 1 clic",
    funnel.rows.length === 1 && Number(funnel.rows[0].unique_visitors) === 2 && Number(funnel.rows[0].book_clicks) === 1,
    JSON.stringify(funnel.rows),
  );
});

await as(U.b, async () => {
  check("B no ve reservas de A", (await count(`select id from public.bookings where creator_id = '${cA}'`)) === 0);
  check(
    "B no puede editar la landing de A",
    (await db.query(`update public.landing_pages set headline_en = 'hack' where id = '${pageA}' returning id`)).rows.length === 0,
  );
  check(
    "B no puede borrar horarios de A",
    (await db.query(`delete from public.availability_slots where id = '${sA2}' returning id`)).rows.length === 0,
  );
});

// ---------- Público (anon) ----------
await db.exec(`set role anon;`);
check("anon no lee landings directamente", /permission denied/.test(await fails(`select * from public.landing_pages`)));
check("anon no lee reservas", /permission denied/.test(await fails(`select * from public.bookings`)));
check("anon no lee clientes", /permission denied/.test(await fails(`select * from public.customers`)));
{
  const r = await db.query(`select id, available from public.public_slot_availability('${locA}', now(), now() + interval '30 days')`);
  const av = Object.fromEntries(r.rows.map((x) => [x.id, x.available]));
  check("Público: ve los 4 horarios de A", r.rows.length === 4, JSON.stringify(r.rows));
  check("Público: horario reservado = Ocupado", av[sA1] === false);
  check("Público: horario con hold vigente = Ocupado", av[sA2] === false);
  check("Público: horario bloqueado = Ocupado", av[sA3] === false);
  check("Público: horario con reserva manual = Ocupado", av[sA4] === false);
  const c = await db.query(`select id from public.public_slot_availability('${locC}', now(), now() + interval '30 days')`);
  check("Público: creador con suscripción cancelada no recibe reservas", c.rows.length === 0);
}
await db.exec(`reset role;`);

// ---------- Hold atómico (servidor) ----------
await db.exec(`insert into public.landing_page_locations (creator_id, landing_page_id, location_id) values ('${cA}','${pageA}','${locA}')`);
{
  const sFree = await slot(cA, locA, 120);
  const h = await one(`select * from public.create_booking_hold('${sFree}','${pageA}','Ana','ANA@X.com',null,'es')`);
  check("create_booking_hold aparta el horario", h.slot_id === sFree && h.client_email === "ana@x.com" && h.creator_id === cA);
  const mins = (Date.parse(h.expires_at) - Date.now()) / 60000;
  check("El hold dura lo configurado (15 min)", mins > 14 && mins <= 15.1, String(mins));
  check(
    "Un segundo hold sobre el mismo horario se rechaza",
    /slot_unavailable/.test(await fails(`select public.create_booking_hold('${sFree}','${pageA}','Otro','o@x.com',null,'en')`)),
  );
  check(
    "Hold sobre horario bloqueado rechazado",
    /slot_unavailable/.test(await fails(`select public.create_booking_hold('${sA3}','${pageA}','x','x@x.com',null,'en')`)),
  );
  const sOther = await slot(cA, locA, 130);
  check(
    "Hold con la landing de otro creador rechazado",
    /landing_page_not_found/.test(await fails(`select public.create_booking_hold('${sOther}','${pageB}','x','x@x.com',null,'en')`)),
  );
  const locA2 = (await one(`insert into public.locations (creator_id, name) values ('${cA}','Otra') returning id`)).id;
  const sUnlinked = await slot(cA, locA2, 140);
  check(
    "Hold en una locación que la landing no ofrece rechazado",
    /landing_page_not_found/.test(await fails(`select public.create_booking_hold('${sUnlinked}','${pageA}','x','x@x.com',null,'en')`)),
  );
  await as(U.a, async () => {
    check(
      "El creador no puede llamar create_booking_hold directamente",
      /permission denied/.test(await fails(`select public.create_booking_hold('${sOther}','${pageA}','x','x@x.com',null,'en')`)),
    );
  });
  await db.exec(`set role anon;`);
  check(
    "anon no puede llamar create_booking_hold",
    /permission denied/.test(await fails(`select public.create_booking_hold('${sOther}','${pageA}','x','x@x.com',null,'en')`)),
  );
  await db.exec(`reset role;`);
  const dc = (await one(`insert into public.discount_codes (creator_id, code, type, value) values ('${cA}','XMAS50','percent',50) returning id`)).id;
  await db.exec(`select public.increment_discount_use('${dc}'); select public.increment_discount_use('${dc}');`);
  check("increment_discount_use suma usos", (await one(`select times_used from public.discount_codes where id = '${dc}'`)).times_used === 2);
}

// ---------- Integridad al borrar ----------
await db.exec(`delete from public.availability_slots where id = '${sA1}'`);
{
  const b = await one(`select creator_id, slot_id from public.bookings where id = '${bookA}'`);
  check("Borrar un horario conserva la reserva (slot_id = null, creator_id intacto)", b.slot_id === null && b.creator_id === cA);
}
await db.exec(`delete from public.customers where id = '${custA}'`);
{
  const b = await one(`select customer_id from public.bookings where id = '${bookA}'`);
  check("Borrar un cliente conserva la reserva", b.customer_id === null);
}

// ---------- Límites del plan Starter (entry) ----------
await db.exec(`update public.creators set plan = 'entry' where id = '${cB}'`);
await as(U.b, async () => {
  check(
    "Starter no puede crear una segunda página de reserva",
    /landing_limit_exceeded/.test(
      (await fails(`insert into public.landing_pages (creator_id, slug, headline_en) values ('${cB}','otra','Otra')`)) ?? "",
    ),
  );
  check(
    "Starter no puede crear una reserva manual",
    /manual_payments_not_in_plan/.test(
      (await fails(`insert into public.bookings (creator_id, location_id, slot_id, status, amount_cents, payment_method, paid_at, created_by_admin)
        values ('${cB}','${locB}','${sB1}','confirmed',1000,'cash',now(),true)`)) ?? "",
    ),
  );
  check(
    "Starter puede editar sus textos de la página",
    (await fails(`update public.landing_pages set headline_en = 'Xmas B 2' where id = '${pageB}'`)) === null,
  );
});
{
  // Una reserva pendiente creada por el servidor (p. ej. checkout con tarjeta).
  const sB9 = await slot(cB, locB, 240);
  const pend = (await one(`insert into public.bookings (creator_id, location_id, slot_id, status, amount_cents, payment_method)
    values ('${cB}','${locB}','${sB9}','pending',1000,'stripe') returning id`)).id;
  await as(U.b, async () => {
    check(
      "Starter no puede marcar una reserva como pagada a mano",
      /manual_payments_not_in_plan/.test(
        (await fails(`update public.bookings set paid_at = now(), payment_method = 'cash' where id = '${pend}'`)) ?? "",
      ),
    );
    check(
      "Starter sí puede escribir la nota interna",
      (await fails(`update public.bookings set admin_note = 'Llamar' where id = '${pend}'`)) === null,
    );
  });
  await db.exec(`update public.bookings set paid_at = now(), status = 'confirmed' where id = '${pend}'`);
  check("El servidor sí confirma el pago en Starter", (await one(`select status from public.bookings where id = '${pend}'`)).status === "confirmed");
}
// ---------- Plan Gratis: mismos límites que Starter ----------
await db.exec(`update public.creators set plan = 'free' where id = '${cB}'`);
await as(U.b, async () => {
  check(
    "Gratis no puede crear una segunda página de reserva",
    /landing_limit_exceeded/.test(
      (await fails(`insert into public.landing_pages (creator_id, slug, headline_en) values ('${cB}','otra-free','Otra')`)) ?? "",
    ),
  );
  check(
    "Gratis no puede crear una reserva manual",
    /manual_payments_not_in_plan/.test(
      (await fails(`insert into public.bookings (creator_id, location_id, slot_id, status, amount_cents, payment_method, paid_at, created_by_admin)
        values ('${cB}','${locB}','${sB1}','confirmed',1000,'cash',now(),true)`)) ?? "",
    ),
  );
  check(
    "Gratis no puede cambiar su plan ni el plazo de borrado",
    /permission denied/.test((await fails(`update public.creators set plan = 'high' where id = '${cB}'`)) ?? "") &&
      /permission denied/.test((await fails(`update public.creators set downgraded_at = null where id = '${cB}'`)) ?? ""),
  );
});
{
  const c = await one(`select plan from public.creators where id = '${cB}'`);
  check("El plan Gratis existe en la restricción de planes", c.plan === "free");
  check(
    "Un plan desconocido sigue rechazado",
    /creators_plan_check/.test((await fails(`update public.creators set plan = 'gold' where id = '${cB}'`)) ?? ""),
  );
}
await db.exec(`update public.creators set plan = 'medium' where id = '${cB}'`);
await as(U.b, async () => {
  check(
    "Pro sí puede crear más páginas de reserva",
    (await fails(`insert into public.landing_pages (creator_id, slug, headline_en) values ('${cB}','otra-pro','Otra')`)) === null,
  );
});

// ---------- Formularios y cuestionarios ----------
{
  const { id: custF } = await one(`insert into public.customers (creator_id, name, email) values ('${cA}','Flor','flor@x.com') returning id`);
  // Solo el servidor inserta (rutas con service role).
  const { id: msgA } = await one(`insert into public.form_responses (creator_id, customer_id, kind, source, name, email, message)
    values ('${cA}','${custF}','contact','website','Flor','flor@x.com','Hola, quiero una sesión') returning id`);
  await db.exec(`insert into public.form_responses (creator_id, customer_id, booking_id, kind, source, email, answers)
    values ('${cA}','${custF}','${bookA}','questionnaire','booking','flor@x.com','[{"q":"¿Qué buscas?","a":"Fotos familiares"}]')`);
  check(
    "Formularios: un solo cuestionario por reserva",
    (await fails(`insert into public.form_responses (creator_id, booking_id, kind, source, email) values ('${cA}','${bookA}','questionnaire','booking','x@x.com')`)) !== null,
  );
  check(
    "Formularios: no se enlaza a la reserva de otro estudio",
    (await fails(`insert into public.form_responses (creator_id, booking_id, kind, source, email) values ('${cB}','${bookA}','questionnaire','booking','x@x.com')`)) !== null,
  );
  check(
    "Formularios: tipo desconocido no entra",
    (await fails(`insert into public.form_responses (creator_id, kind, source, email) values ('${cA}','spam','website','x@x.com')`)) !== null,
  );
  await as(U.a, async () => {
    check("Formularios: el estudio ve sus respuestas", (await count(`select id from public.form_responses`)) === 2);
    check(
      "Formularios: el estudio marca como leído",
      (await fails(`update public.form_responses set status = 'read' where id = '${msgA}'`)) === null,
    );
    check(
      "Formularios: el estudio no cambia lo que escribió el cliente",
      /permission denied/.test((await fails(`update public.form_responses set message = 'otro' where id = '${msgA}'`)) ?? ""),
    );
    check(
      "Formularios: el estudio no inserta directo",
      /permission denied/.test(
        (await fails(`insert into public.form_responses (creator_id, kind, source, email) values ('${cA}','contact','website','x@x.com')`)) ?? "",
      ),
    );
    check(
      "Formularios: el estudio activa o desactiva y edita sus preguntas",
      (await fails(
        `update public.creators set contact_form_enabled = false, questionnaire_questions = '[{"id":"a","label":"Hola","long":false,"required":true}]' where id = '${cA}'`,
      )) === null,
    );
  });
  await as(U.b, async () => {
    check("Formularios: otro estudio no ve las respuestas", (await count(`select id from public.form_responses`)) === 0);
    await db.query(`delete from public.form_responses`);
  });
  check("Formularios: otro estudio no las borra", (await count(`select id from public.form_responses where creator_id = '${cA}'`)) === 2);
  await db.exec(`set role anon;`);
  check("Formularios: anon no lee", /permission denied/.test((await fails(`select * from public.form_responses`)) ?? ""));
  check(
    "Formularios: anon no inserta",
    /permission denied/.test((await fails(`insert into public.form_responses (creator_id, kind, source, email) values ('${cA}','contact','website','x@x.com')`)) ?? ""),
  );
  await db.exec(`reset role;`);
  check(
    "Formularios: las preguntas deben ser una lista",
    (await fails(`update public.creators set questionnaire_questions = '{"a":1}' where id = '${cA}'`)) !== null,
  );
  await db.exec(`delete from public.customers where id = '${custF}'`);
  check(
    "Formularios: borrar la ficha conserva las respuestas sin enlace",
    (await one(`select count(*)::int n from public.form_responses where creator_id = '${cA}' and customer_id is null`)).n === 2,
  );
  await db.exec(`update public.creators set contact_form_enabled = true, questionnaire_questions = null where id = '${cA}'`);
}

// ---------------------------------------------------------------------------
// SMS: el registro de envíos solo lo escribe el servidor; el estudio lo lee.
// ---------------------------------------------------------------------------
{
  await db.exec(
    `insert into public.sms_messages (creator_id, kind, booking_id, to_phone, body, status) values ('${cA}','session_reminder','${bookA}','+15555550100','Hola','sent')`,
  );
  check(
    "SMS: tipo desconocido no entra",
    (await fails(`insert into public.sms_messages (creator_id, kind, to_phone, body, status) values ('${cA}','promo','+1','x','sent')`)) !== null,
  );
  await as(U.a, async () => {
    check("SMS: el estudio ve sus envíos", (await count(`select id from public.sms_messages`)) === 1);
    check(
      "SMS: el estudio no inserta envíos",
      /permission denied/.test(
        (await fails(`insert into public.sms_messages (creator_id, kind, to_phone, body, status) values ('${cA}','session_reminder','+1','x','sent')`)) ?? "",
      ),
    );
    check(
      "SMS: el estudio enciende o apaga sus recordatorios",
      (await fails(`update public.creators set sms_reminders_enabled = false where id = '${cA}'`)) === null,
    );
  });
  await as(U.b, async () => {
    check("SMS: otro estudio no ve los envíos", (await count(`select id from public.sms_messages`)) === 0);
  });
  await db.exec(`set role anon;`);
  check("SMS: anon no lee", /permission denied/.test((await fails(`select * from public.sms_messages`)) ?? ""));
  await db.exec(`reset role;`);
  await db.exec(`update public.creators set sms_reminders_enabled = true where id = '${cA}'`);
}

console.log(failures === 0 ? "\nTODAS LAS PRUEBAS DE RESERVAS PASARON" : `\n${failures} PRUEBAS DE RESERVAS FALLARON`);
process.exit(failures === 0 ? 0 : 1);
