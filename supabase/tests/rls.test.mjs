// Ejecuta la migración en PGlite (Postgres en WASM) con un stub mínimo de
// Supabase (roles anon/authenticated/service_role y auth.uid()) y prueba RLS,
// privilegios por columna, límites del plan y periodo de gracia.
//   npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

// Aplica todas las migraciones recibidas como argumentos, en orden.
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
  -- Supabase concede por defecto todo a estos roles en public; lo simulamos para
  -- comprobar que la migración lo revoca correctamente.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);

for (const m of migrations) await db.exec(m);
console.log(`✓ ${migrations.length} migraciones aplicadas sin errores`);

const U = {
  creatorA: "00000000-0000-0000-0000-00000000000a",
  creatorB: "00000000-0000-0000-0000-00000000000b",
  clientA1: "00000000-0000-0000-0000-0000000000a1",
  clientA2: "00000000-0000-0000-0000-0000000000a2",
  stranger: "00000000-0000-0000-0000-0000000000ff",
};
await db.exec(`insert into auth.users (id, email) values
  ('${U.creatorA}','a@x.com'),('${U.creatorB}','b@x.com'),('${U.clientA1}','c1@x.com'),
  ('${U.clientA2}','c2@x.com'),('${U.stranger}','s@x.com');`);

// Datos de prueba (como service role / superusuario)
const GB = 1024 ** 3;
const seed = await db.query(`
  insert into public.creators (user_id, business_name, plan, subscription_status, storage_limit_bytes, client_limit)
  values ('${U.creatorA}','Estudio A','entry','trialing', ${GB}, 2),
         ('${U.creatorB}','Estudio B','medium','active', ${GB}, null)
  returning id, business_name`);
const [cA, cB] = seed.rows.map((r) => r.id);

const cl = await db.query(`
  insert into public.clients (creator_id, name, email, user_id) values
   ('${cA}','Cliente A1','c1@x.com','${U.clientA1}'),
   ('${cA}','Cliente A2','c2@x.com','${U.clientA2}'),
   ('${cB}','Cliente B1','b1@x.com',null)
  returning id`);
const [clA1, clA2, clB1] = cl.rows.map((r) => r.id);

const pr = await db.query(`
  insert into public.projects (creator_id, client_id, title, type, status) values
   ('${cA}','${clA1}','A1 publicado','monthly_content','published'),
   ('${cA}','${clA1}','A1 borrador','photo_session','draft'),
   ('${cA}','${clA2}','A2 publicado','monthly_content','published'),
   ('${cB}','${clB1}','B1 publicado','monthly_content','published')
  returning id`);
const [pA1pub, pA1draft, pA2pub, pB1] = pr.rows.map((r) => r.id);

// Publicaciones: postA1 es un carrusel (foto completa + video pendiente).
const po = await db.query(`
  insert into public.posts (creator_id, project_id, caption, position) values
   ('${cA}','${pA1pub}','Hola',0),
   ('${cA}','${pA1draft}','Borrador',0),
   ('${cB}','${pB1}','De B',0)
  returning id`);
const [postA1, postA1draft, postB] = po.rows.map((r) => r.id);

await db.exec(`
  insert into public.assets (project_id, post_id, creator_id, kind, r2_key, file_name, mime_type, size_bytes, upload_status, position)
  values ('${pA1pub}','${postA1}','${cA}','photo','k1','a.jpg','image/jpeg',100,'complete',0),
         ('${pA1pub}','${postA1}','${cA}','video','k2','b.mp4','video/mp4',200,'pending',1),
         ('${pA1draft}','${postA1draft}','${cA}','photo','k3','c.jpg','image/jpeg',100,'complete',0),
         ('${pB1}','${postB}','${cB}','photo','k4','d.jpg','image/jpeg',100,'complete',0);
`);

let failures = 0;
function check(name, cond, detail = "") {
  if (cond) console.log(`✓ ${name}`);
  else {
    failures++;
    console.log(`✗ ${name} ${detail}`);
  }
}

async function as(userId, fn) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${userId ?? ""}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role;`);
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

// ---------- Aislamiento entre creadores ----------
await as(U.creatorA, async () => {
  const creators = await db.query(`select id from public.creators`);
  check("Creador A solo ve su fila de creators", creators.rows.length === 1 && creators.rows[0].id === cA);
  const clients = await db.query(`select id from public.clients`);
  check("Creador A ve solo sus 2 clientes", clients.rows.length === 2);
  const projects = await db.query(`select id from public.projects`);
  check("Creador A ve solo sus 3 proyectos", projects.rows.length === 3);
  const assets = await db.query(`select id from public.assets`);
  check("Creador A ve sus 3 archivos (incl. pending y borrador)", assets.rows.length === 3);
  const posts = await db.query(`select id from public.posts`);
  check("Creador A ve solo sus 2 publicaciones", posts.rows.length === 2);
  const other = await db.query(`select id from public.assets where creator_id = '${cB}'`);
  check("Creador A no ve assets de B", other.rows.length === 0);

  check(
    "Creador A no puede crear cliente para B",
    (await fails(`insert into public.clients (creator_id, name, email) values ('${cB}','x','x@y.com')`)) !== null,
  );
  check(
    "Creador A no puede crear proyecto con cliente de B (FK compuesta / RLS)",
    (await fails(
      `insert into public.projects (creator_id, client_id, title, type) values ('${cA}','${clB1}','x','photo_session')`,
    )) !== null,
  );
  check(
    "Creador A no puede cambiar su storage_limit_bytes",
    /permission denied/.test(await fails(`update public.creators set storage_limit_bytes = 999999999999`)),
  );
  check(
    "Creador A no puede cambiar subscription_status",
    /permission denied/.test(await fails(`update public.creators set subscription_status = 'active'`)),
  );
  const logo = await db.query(
    `update public.creators set brand_logo_url = 'https://x.supabase.co/storage/v1/object/public/booking-media/a/logo/l.png' returning id`,
  );
  check("Creador puede poner el logo de su marca", logo.rows.length === 1);
  const dark = await db.query(
    `update public.creators set brand_logo_dark_url = 'https://x.supabase.co/storage/v1/object/public/booking-media/a/logo/d.png' returning id`,
  );
  check("Creador puede poner el logo para fondos oscuros", dark.rows.length === 1);
  check(
    "El logo debe ser una URL https",
    /violates check constraint/.test(await fails(`update public.creators set brand_logo_url = 'javascript:alert(1)'`)),
  );
  const upd = await db.query(`update public.creators set business_name = 'Nuevo' returning id`);
  check("Creador A sí puede cambiar business_name", upd.rows.length === 1);
  check(
    "Creador A no puede insertar archivos directamente (solo vía reserve)",
    /permission denied/.test(
      await fails(
        `insert into public.assets (project_id, post_id, creator_id, kind, r2_key, file_name, mime_type) values ('${pA1pub}','${postA1}','${cA}','photo','x','x.jpg','image/jpeg')`,
      ),
    ),
  );
  const newPost = await db.query(
    `insert into public.posts (creator_id, project_id, caption) values ('${cA}','${pA1pub}','Copy nuevo') returning id`,
  );
  check("Creador A puede crear una publicación con su copy", newPost.rows.length === 1);
  const edited = await db.query(`update public.posts set caption = 'Editado' where id = '${newPost.rows[0].id}' returning caption`);
  check("Creador A puede editar el copy de su publicación", edited.rows[0]?.caption === "Editado");
  const scheduled = await db.query(
    `update public.posts set scheduled_date = '2026-12-24', scheduled_time = '10:30' where id = '${newPost.rows[0].id}' returning scheduled_date::text as d, scheduled_time::text as t`,
  );
  check(
    "Creador A puede programar la fecha y hora de su publicación",
    scheduled.rows[0]?.d === "2026-12-24" && scheduled.rows[0]?.t === "10:30:00",
    JSON.stringify(scheduled.rows),
  );
  check(
    "La hora sin fecha no se acepta",
    /posts_time_needs_date/.test(await fails(`update public.posts set scheduled_date = null where id = '${newPost.rows[0].id}'`)),
  );
  await db.query(`delete from public.posts where id = '${newPost.rows[0].id}'`);
  check(
    "Creador A no puede crear publicaciones en proyectos de B",
    (await fails(`insert into public.posts (creator_id, project_id) values ('${cA}','${pB1}')`)) !== null,
  );
  check(
    "Creador A no puede editar publicaciones de B",
    (await db.query(`update public.posts set caption = 'hack' where id = '${postB}' returning id`)).rows.length === 0,
  );
  check(
    "Creador A no puede marcar upload_status = complete",
    /permission denied/.test(await fails(`update public.assets set upload_status = 'complete'`)),
  );
  check(
    "Creador A no puede cambiar size_bytes",
    /permission denied/.test(await fails(`update public.assets set size_bytes = 0`)),
  );
  check(
    "Creador A no puede fijar user_id de un cliente",
    /permission denied/.test(await fails(`update public.clients set user_id = '${U.stranger}'`)),
  );
  check(
    "Creador A no puede llamar reserve_asset_upload",
    /permission denied/.test(
      await fails(
        `select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','kx','x.jpg','image/jpeg',1)`,
      ),
    ),
  );
  check("stripe_events inaccesible", /permission denied/.test(await fails(`select * from public.stripe_events`)));
  const used = await db.query(`select public.my_storage_used() as used`);
  check("my_storage_used = 400 (incluye pending)", Number(used.rows[0].used) === 400, JSON.stringify(used.rows));

  // Límite de clientes (plan con 2 clientes)
  check(
    "Trigger client_limit bloquea el 3er cliente",
    /client_limit_exceeded/.test(
      await fails(`insert into public.clients (creator_id, name, email) values ('${cA}','C3','c3@x.com')`),
    ),
  );
});

// ---------- Cliente final ----------
await as(U.clientA1, async () => {
  const projects = await db.query(`select id, title from public.projects`);
  check(
    "Cliente A1 ve solo su proyecto publicado",
    projects.rows.length === 1 && projects.rows[0].id === pA1pub,
    JSON.stringify(projects.rows),
  );
  const assets = await db.query(`select id, kind, upload_status from public.assets`);
  check(
    "Cliente A1 ve solo archivos complete de su proyecto publicado",
    assets.rows.length === 1 && assets.rows[0].upload_status === "complete",
    JSON.stringify(assets.rows),
  );
  const posts = await db.query(`select id, caption from public.posts`);
  check(
    "Cliente A1 ve solo la publicación de su proyecto publicado, con su copy",
    posts.rows.length === 1 && posts.rows[0].id === postA1 && posts.rows[0].caption === "Hola",
    JSON.stringify(posts.rows),
  );
  check(
    "Cliente no puede editar el copy",
    (await db.query(`update public.posts set caption = 'hack' returning id`)).rows.length === 0,
  );
  const creators = await db.query(`select * from public.creators`);
  check("Cliente no lee la tabla creators (datos de facturación)", creators.rows.length === 0);
  const mine = await db.query(`select * from public.my_creators()`);
  check(
    "my_creators() devuelve el nombre y el logo de su creador",
    mine.rows.length === 1 &&
      mine.rows[0].id === cA &&
      mine.rows[0].brand_logo_url?.endsWith("/logo/l.png") &&
      mine.rows[0].brand_logo_dark_url?.endsWith("/logo/d.png"),
    JSON.stringify(mine.rows),
  );
  const clients = await db.query(`select id from public.clients`);
  check("Cliente ve solo su ficha", clients.rows.length === 1 && clients.rows[0].id === clA1);
  check(
    "Cliente no puede modificar proyectos",
    (await db.query(`update public.projects set title = 'hack' returning id`)).rows.length === 0,
  );
  check(
    "Cliente no puede borrar assets",
    (await db.query(`delete from public.assets returning id`)).rows.length === 0,
  );
});

await as(U.clientA2, async () => {
  const projects = await db.query(`select id from public.projects`);
  check("Cliente A2 no ve proyectos de A1", projects.rows.length === 1 && projects.rows[0].id === pA2pub);
});

await as(U.stranger, async () => {
  const counts = await db.query(
    `select (select count(*) from public.creators) c, (select count(*) from public.clients) cl,
            (select count(*) from public.projects) p, (select count(*) from public.assets) a`,
  );
  const r = counts.rows[0];
  check("Usuario ajeno no ve nada", [r.c, r.cl, r.p, r.a].every((n) => Number(n) === 0), JSON.stringify(r));
});

// anon
await db.exec(`set role anon;`);
check("anon no puede leer assets", /permission denied/.test(await fails(`select * from public.assets`)));
await db.exec(`reset role;`);

// ---------- Proyectos sin cliente / agregar cliente al proyecto ----------
await as(U.creatorA, async () => {
  const noClient = await db.query(
    `insert into public.projects (creator_id, title, type) values ('${cA}','Sin cliente','photo_session') returning id, client_id`,
  );
  check("Creador puede crear un proyecto sin cliente", noClient.rows.length === 1 && noClient.rows[0].client_id === null);
  const pNoClient = noClient.rows[0].id;

  const assigned = await db.query(
    `update public.projects set client_id = '${clA2}' where id = '${pNoClient}' returning client_id`,
  );
  check("Creador puede agregar su cliente al proyecto", assigned.rows[0]?.client_id === clA2);
  check(
    "Creador no puede agregar un cliente de otro creador",
    (await fails(`update public.projects set client_id = '${clB1}' where id = '${pNoClient}'`)) !== null,
  );
  await db.query(`update public.projects set client_id = null where id = '${pNoClient}'`);
  const removed = await db.query(`select client_id from public.projects where id = '${pNoClient}'`);
  check("Creador puede quitar el cliente del proyecto", removed.rows[0].client_id === null);
});

// Eliminar un cliente conserva sus proyectos (client_id -> NULL)
{
  const tmp = await db.query(
    `insert into public.clients (creator_id, name, email) values ('${cB}','Temporal','tmp@x.com') returning id`,
  );
  const tmpClient = tmp.rows[0].id;
  const tmpProj = await db.query(
    `insert into public.projects (creator_id, client_id, title, type) values ('${cB}','${tmpClient}','Del temporal','photo_session') returning id`,
  );
  await db.query(`delete from public.clients where id = '${tmpClient}'`);
  const after = await db.query(`select creator_id, client_id from public.projects where id = '${tmpProj.rows[0].id}'`);
  check(
    "Eliminar un cliente conserva sus proyectos sin cliente",
    after.rows.length === 1 && after.rows[0].client_id === null && after.rows[0].creator_id === cB,
  );
}

// ---------- Periodo de gracia ----------
await db.exec(`update public.creators set subscription_status = 'canceled', portal_access_until = now() + interval '14 days' where id = '${cA}'`);
await as(U.clientA1, async () => {
  const p = await db.query(`select id from public.projects`);
  check("Cancelado dentro de gracia: el cliente sigue viendo su portal", p.rows.length === 1);
});
await db.exec(`update public.creators set portal_access_until = now() - interval '1 day' where id = '${cA}'`);
await as(U.clientA1, async () => {
  const p = await db.query(`select id from public.projects`);
  const a = await db.query(`select id from public.assets`);
  check("Gracia vencida: el cliente ya no ve proyectos ni assets", p.rows.length === 0 && a.rows.length === 0);
});
await as(U.creatorA, async () => {
  const p = await db.query(`select id from public.projects`);
  check("Gracia vencida: el creador sigue viendo sus datos", p.rows.length === 4);
});

// ---------- reserve_asset_upload (service role) ----------
await db.exec(`set role service_role;`);
check(
  "reserve: bloquea con suscripción cancelada",
  /subscription_inactive/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','r1','x.jpg','image/jpeg',10)`),
  ),
);
await db.exec(`reset role; update public.creators set subscription_status = 'active', portal_access_until = null where id = '${cA}'; set role service_role;`);
const ok = await db.query(
  `select * from public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','r2','x.jpg','image/jpeg',1000,'${postA1}')`,
);
check(
  "reserve: crea archivo pending al final del carrusel",
  ok.rows[0]?.upload_status === "pending" && ok.rows[0]?.position === 2 && ok.rows[0]?.project_id === pA1pub,
  JSON.stringify(ok.rows[0]),
);
check(
  "reserve: bloquea al superar storage_limit_bytes",
  /storage_limit_exceeded/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','video','r3','x.mp4','video/mp4',${GB})`),
  ),
);
check(
  "reserve: bloquea proyecto de otro creador",
  /project_not_found/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pB1}','photo','r4','x.jpg','image/jpeg',1)`),
  ),
);
check(
  "reserve: bloquea publicación de otro creador",
  /post_not_found/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','r4b','x.jpg','image/jpeg',1,'${postB}')`),
  ),
);
await db.exec(`reset role; update public.creators set client_limit = 1 where id = '${cA}'; set role service_role;`);
check(
  "reserve: bloquea si el creador excede client_limit (tras bajar de plan)",
  /client_limit_exceeded/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','r5','x.jpg','image/jpeg',1)`),
  ),
);
await db.exec(`reset role;`);

// Límite de carrusel (20) — se llena una publicación como superusuario.
await db.exec(`update public.creators set client_limit = null where id = '${cA}'`);
const full = await db.query(`insert into public.posts (creator_id, project_id) values ('${cA}','${pA1pub}') returning id`);
const fullPost = full.rows[0].id;
await db.exec(`
  insert into public.assets (project_id, post_id, creator_id, kind, r2_key, file_name, mime_type, size_bytes, upload_status, position)
  select '${pA1pub}','${fullPost}','${cA}','photo','full-'||g,'f.jpg','image/jpeg',1,'complete',g from generate_series(1,20) g;
`);
await db.exec(`set role service_role;`);
check(
  "reserve: bloquea el elemento 21 de un carrusel",
  /carousel_limit_exceeded/.test(
    await fails(`select public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','r6','x.jpg','image/jpeg',1,'${fullPost}')`),
  ),
);
await db.exec(`reset role;`);

// Integridad: un archivo no puede apuntar a una publicación de otro proyecto.
check(
  "FK: archivo y publicación deben ser del mismo proyecto",
  (await fails(
    `insert into public.assets (project_id, post_id, creator_id, kind, r2_key, file_name, mime_type) values ('${pA2pub}','${postA1}','${cA}','photo','k9','x.jpg','image/jpeg')`,
  )) !== null,
);
check(
  "CHECK: ya no existen archivos de tipo 'copy'",
  (await fails(
    `insert into public.assets (project_id, post_id, creator_id, kind, r2_key, file_name, mime_type) values ('${pA1pub}','${postA1}','${cA}','copy','k10','x','text/plain')`,
  )) !== null,
);
// Borrar la publicación borra sus archivos.
await db.exec(`delete from public.posts where id = '${fullPost}'`);
const back = await db.query(`select count(*)::int n from public.assets where r2_key like 'full-%' and post_id is null`);
check("Eliminar una publicación devuelve sus archivos a la biblioteca", back.rows[0].n === 20, JSON.stringify(back.rows));

// ---------- Biblioteca: subir sin publicación y armar publicaciones ----------
await db.exec(`set role service_role;`);
const lib = await db.query(
  `select * from public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','lib1','l.jpg','image/jpeg',1)`,
);
check("reserve: sube a la biblioteca sin publicación", lib.rows[0]?.post_id === null);
await db.exec(`reset role; update public.assets set upload_status = 'complete' where r2_key = 'lib1';`);
const libId = lib.rows[0].id;

await as(U.creatorA, async () => {
  const p = await db.query(`insert into public.posts (creator_id, project_id, caption) values ('${cA}','${pA1pub}','Nuevo') returning id`);
  const newPost = p.rows[0].id;
  const assigned = await db.query(`update public.assets set post_id = '${newPost}', position = 0 where id = '${libId}' returning post_id`);
  check("Creador puede asignar un archivo de la biblioteca a una publicación", assigned.rows[0]?.post_id === newPost);
  check(
    "No se puede asignar un archivo a una publicación de otro proyecto",
    (await fails(`update public.assets set post_id = '${postB}' where id = '${libId}'`)) !== null,
  );
  await db.query(`update public.assets set post_id = null where id = '${libId}'`);
  check(
    "Trigger: no se pueden asignar más de 20 archivos a un carrusel",
    /carousel_limit_exceeded/.test(
      await fails(`update public.assets set post_id = '${newPost}' where r2_key like 'full-%' or id = '${libId}'`),
    ),
  );
  await db.query(`delete from public.posts where id = '${newPost}'`);
});

// El cliente no ve la biblioteca en un feed; sí en una galería de fotos.
await as(U.clientA1, async () => {
  const r = await db.query(`select id from public.assets where id = '${libId}'`);
  check("Cliente (feed) no ve archivos de la biblioteca sin publicar", r.rows.length === 0);
});
await db.exec(`update public.projects set type = 'photo_session' where id = '${pA1pub}'`);
await as(U.clientA1, async () => {
  const r = await db.query(`select id from public.assets where id = '${libId}'`);
  check("Cliente (galería) ve toda la biblioteca", r.rows.length === 1);
});
await db.exec(`update public.projects set type = 'monthly_content' where id = '${pA1pub}'`);

// ---------- Diseño de galería y escenas ----------
await as(U.creatorA, async () => {
  const d = await db.query(
    `update public.projects set design = '{"style":"editorial"}' where id = '${pA1draft}' returning design`,
  );
  check("Creador puede guardar el diseño de su galería", d.rows[0]?.design?.style === "editorial");
  check(
    "Creador no puede cambiar el diseño de proyectos de B",
    (await db.query(`update public.projects set design = '{}' where id = '${pB1}' returning id`)).rows.length === 0,
  );
});
await as(U.clientA1, async () => {
  check(
    "Cliente no puede cambiar el diseño",
    (await db.query(`update public.projects set design = '{}' returning id`)).rows.length === 0,
  );
});
{
  // Una escena de galería admite más de 20 archivos.
  await db.exec(`update public.projects set type = 'photo_session' where id = '${pA1pub}'`);
  const scene = await db.query(`insert into public.posts (creator_id, project_id, caption) values ('${cA}','${pA1pub}','Ceremonia') returning id`);
  const sceneId = scene.rows[0].id;
  const err = await fails(`update public.assets set post_id = '${sceneId}' where r2_key like 'full-%' or r2_key = 'lib1'`);
  const n = await db.query(`select count(*)::int n from public.assets where post_id = '${sceneId}'`);
  check("Escena de galería admite más de 20 archivos", err === null && n.rows[0].n === 21, err ?? "");
  await db.exec(`delete from public.posts where id = '${sceneId}'; update public.projects set type = 'monthly_content' where id = '${pA1pub}'`);
}

// ---------- Enlace público y contactos ----------
await db.exec(`update public.projects set type = 'photo_session', share_enabled = true, share_token = 'tok-a' where id = '${pA2pub}'`);
await db.exec(`set role service_role;`);
const lead1 = await db.query(`select * from public.register_gallery_lead('tok-a','Ana','Pérez','Ana@Mail.com ', true)`);
const lead2 = await db.query(`select * from public.register_gallery_lead('tok-a','Ana','Pérez','ana@mail.com', false)`);
check("Registro con enlace activo crea el contacto", lead1.rows.length === 1 && lead1.rows[0].project_id === pA2pub);
check("Segunda visita del mismo correo no duplica", lead1.rows[0].lead_id === lead2.rows[0].lead_id);
const leadRow = await db.query(`select email, visits, marketing_consent from public.gallery_leads where id = '${lead1.rows[0].lead_id}'`);
check(
  "Correo normalizado, visitas contadas y consentimiento conservado",
  leadRow.rows[0].email === "ana@mail.com" && leadRow.rows[0].visits === 2 && leadRow.rows[0].marketing_consent === true,
  JSON.stringify(leadRow.rows),
);
check(
  "Token inexistente no registra",
  /share_link_not_found/.test(await fails(`select * from public.register_gallery_lead('nope','A','B','a@b.com', false)`)),
);
await db.exec(`reset role; update public.projects set share_enabled = false where id = '${pA2pub}'; set role service_role;`);
check(
  "Enlace desactivado no registra",
  /share_link_not_found/.test(await fails(`select * from public.register_gallery_lead('tok-a','A','B','a@b.com', false)`)),
);
await db.exec(`reset role;`);
await as(U.creatorA, async () => {
  const r = await db.query(`select id from public.gallery_leads`);
  check("Creador ve sus contactos", r.rows.length === 1);
  check(
    "Creador no puede insertar contactos directamente",
    /permission denied/.test(await fails(`insert into public.gallery_leads (creator_id, first_name, last_name, email) values ('${cA}','x','y','x@y.com')`)),
  );
});
await as(U.creatorB, async () => {
  check("Otro creador no ve esos contactos", (await db.query(`select id from public.gallery_leads`)).rows.length === 0);
});
await as(U.clientA2, async () => {
  check("Cliente no ve contactos", (await db.query(`select id from public.gallery_leads`)).rows.length === 0);
});
await db.exec(`set role anon;`);
check("anon no puede leer contactos", /permission denied/.test(await fails(`select * from public.gallery_leads`)));
check(
  "anon no puede llamar register_gallery_lead",
  /permission denied/.test(await fails(`select * from public.register_gallery_lead('tok-a','A','B','a@b.com', false)`)),
);
await db.exec(`reset role; update public.projects set type = 'monthly_content', share_token = null where id = '${pA2pub}'`);

// ---------- Tienda de impresiones ----------
{
  const prod = await db.query(`
    insert into public.print_products (lab, product_ref, product_name, category_ref, category_name, size_id, size_label, selections, cost_cents)
    values ('whcc','photo-print','Photo Print','prints','Prints','8x10','8×10','{"size":"8x10"}', 450),
           ('whcc','metal-print','Metal Print','wall-art','Wall Art','8x10','8×10','{"size":"8x10"}', 2900)
    returning id`);
  const [prodPrint, prodMetal] = prod.rows.map((r) => r.id);
  const order = await db.query(`
    insert into public.print_orders (reference, creator_id, project_id, buyer_email, buyer_name, shipping_address,
      subtotal_cents, shipping_cents, lab_cost_cents, platform_fee_percent, lab)
    values ('HDC-TEST1','${cA}','${pA2pub}','x@y.com','X Y','{}', 1000, 995, 450, 15, 'whcc')
    returning id`);
  const orderA = order.rows[0].id;
  await db.exec(`
    insert into public.print_order_items (order_id, creator_id, product_id, product_name, size_label, file_name, selections, quantity, unit_price_cents, unit_cost_cents)
    values ('${orderA}','${cA}','${prodPrint}','Photo Print','8×10','a.jpg','{}',1,1000,450)`);

  await as(U.creatorA, async () => {
    check("Creador lee el catálogo", (await db.query(`select id from public.print_products`)).rows.length === 2);
    check(
      "Creador no puede cambiar costos del catálogo",
      /permission denied/.test(await fails(`update public.print_products set cost_cents = 1`)),
    );
    check(
      "Creador no puede insertar productos",
      /permission denied/.test(
        await fails(`insert into public.print_products (lab, product_ref, product_name, category_ref, category_name, size_id, size_label, cost_cents) values ('x','x','x','x','x','x','x',1)`),
      ),
    );
    const own = await db.query(
      `insert into public.creator_product_prices (creator_id, product_id, markup_percent) values ('${cA}','${prodPrint}', 150) returning product_id`,
    );
    check("Creador fija su margen por producto", own.rows.length === 1);
    check(
      "Margen por debajo del mínimo rechazado",
      (await fails(`update public.creator_product_prices set markup_percent = 5 where product_id = '${prodPrint}'`)) !== null,
    );
    check(
      "Creador no puede fijar precios de otro creador",
      (await fails(`insert into public.creator_product_prices (creator_id, product_id) values ('${cB}','${prodMetal}')`)) !== null,
    );
    check("Creador cambia su margen por defecto", (await db.query(`update public.creators set store_markup_percent = 120 returning id`)).rows.length === 1);
    check(
      "Creador no puede fijar su cuenta de cobros",
      /permission denied/.test(await fails(`update public.creators set connect_payouts_enabled = true`)),
    );
    check(
      "Creador puede activar la tienda de su galería",
      (await db.query(`update public.projects set store_enabled = true where id = '${pA2pub}' returning id`)).rows.length === 1,
    );
    check("Creador ve sus pedidos", (await db.query(`select id from public.print_orders`)).rows.length === 1);
    check("Creador ve las líneas de sus pedidos", (await db.query(`select id from public.print_order_items`)).rows.length === 1);
    check(
      "Creador no puede modificar pedidos",
      /permission denied/.test(await fails(`update public.print_orders set creator_earnings_cents = 999999`)),
    );
    check(
      "Creador no puede crear pedidos",
      /permission denied/.test(
        await fails(`insert into public.print_orders (reference, creator_id, buyer_email, buyer_name, shipping_address, subtotal_cents, shipping_cents, lab_cost_cents, platform_fee_percent, lab) values ('x','${cA}','a','b','{}',1,1,1,1,'whcc')`),
      ),
    );
    check("lab_events inaccesible", /permission denied/.test(await fails(`select * from public.lab_events`)));
  });
  await as(U.creatorB, async () => {
    check("Otro creador no ve esos pedidos", (await db.query(`select id from public.print_orders`)).rows.length === 0);
    check("Otro creador no ve esas líneas", (await db.query(`select id from public.print_order_items`)).rows.length === 0);
    check("Otro creador no ve márgenes ajenos", (await db.query(`select * from public.creator_product_prices`)).rows.length === 0);
  });
  await as(U.clientA2, async () => {
    check("Cliente no ve pedidos del creador", (await db.query(`select id from public.print_orders`)).rows.length === 0);
    check("Cliente no ve el catálogo con costos", (await db.query(`select id from public.print_products`)).rows.length === 0);
  });
  await db.exec(`set role anon;`);
  check("anon no lee el catálogo", /permission denied/.test(await fails(`select * from public.print_products`)));
  check("anon no lee pedidos", /permission denied/.test(await fails(`select * from public.print_orders`)));
  await db.exec(`reset role;`);
  await db.exec(`update public.projects set store_enabled = false where id = '${pA2pub}'`);
}

// ---------- Diseños del editor (photobooks y tarjetas) ----------
{
  const prod = await db.query(`
    insert into public.print_products (lab, product_ref, product_name, category_ref, category_name, size_id, size_label, cost_cents, completion, kind, min_quantity, quantity_step)
    values ('whcc','5x7-vertical-flat-card','Tarjeta','press-printed-cards','Tarjetas','5x7','5×7', 112, 'editor', 'card', 25, 5)
    returning id`);
  const cardId = prod.rows[0].id;
  await db.exec(`insert into public.print_editor_items (creator_id, project_id, product_id, configured_product_id, return_token)
                 values ('${cA}','${pA2pub}','${cardId}','CF_test_1','tok')`);
  check(
    "Tarjetas: cantidad mínima inválida rechazada",
    (await fails(`update public.print_products set min_quantity = 0 where id = '${cardId}'`)) !== null,
  );
  check(
    "Tipo de producto inválido rechazado",
    (await fails(`update public.print_products set kind = 'mug' where id = '${cardId}'`)) !== null,
  );
  {
    const o = await db.query(`select id from public.print_orders limit 1`);
    const ok = await fails(`insert into public.print_order_items (order_id, creator_id, product_name, size_label, file_name, selections, quantity, unit_price_cents, unit_cost_cents)
      values ('${o.rows[0].id}','${cA}','Tarjeta','5×7','x','{}', 250, 199, 112)`);
    check("Pedido de 250 tarjetas permitido", ok === null, ok ?? "");
    check(
      "Cantidad fuera de rango rechazada",
      (await fails(`insert into public.print_order_items (order_id, creator_id, product_name, size_label, file_name, selections, quantity, unit_price_cents, unit_cost_cents)
        values ('${o.rows[0].id}','${cA}','x','x','x','{}', 6000, 1, 1)`)) !== null,
    );
  }
  await as(U.creatorA, async () => {
    check("Creador ve sus diseños del editor", (await db.query(`select id from public.print_editor_items`)).rows.length === 1);
    check(
      "Creador no puede marcar un diseño como terminado",
      /permission denied/.test(await fails(`update public.print_editor_items set finished = true`)),
    );
    check(
      "Creador no puede crear diseños directamente",
      /permission denied/.test(
        await fails(`insert into public.print_editor_items (creator_id, project_id, product_id, configured_product_id) values ('${cA}','${pA2pub}','${cardId}','x')`),
      ),
    );
  });
  await as(U.creatorB, async () => {
    check("Otro creador no ve esos diseños", (await db.query(`select id from public.print_editor_items`)).rows.length === 0);
  });
  await as(U.clientA2, async () => {
    check("Cliente no ve diseños (ni tokens)", (await db.query(`select id from public.print_editor_items`)).rows.length === 0);
  });
  await db.exec(`set role anon;`);
  check("anon no lee diseños", /permission denied/.test(await fails(`select * from public.print_editor_items`)));
  await db.exec(`reset role;`);
}

// ---------- Créditos de IA y administradores ----------
{
  const since = "2000-01-01T00:00:00Z";
  const spend = (creator, limit) =>
    db.query(`select * from public.consume_ai_credit('${creator}', 'landing_copy', ${limit}, '${since}')`);
  const first = await spend(cA, 2);
  check("IA: primer crédito gastado", first.rows[0].usage_id !== null && first.rows[0].used === 1);
  const second = await spend(cA, 2);
  check("IA: segundo crédito gastado", second.rows[0].usage_id !== null && second.rows[0].used === 2);
  const third = await spend(cA, 2);
  check("IA: sin créditos no se gasta más", third.rows[0].usage_id === null && third.rows[0].used === 2);
  await spend(cB, 5);
  await as(U.creatorA, async () => {
    check("IA: el creador ve solo sus usos", (await db.query(`select id from public.ai_usage`)).rows.length === 2);
    check(
      "IA: el creador no puede gastar créditos directamente",
      /permission denied/.test(await fails(`select * from public.consume_ai_credit('${cA}', 'landing_copy', 100, '${since}')`)),
    );
    check(
      "IA: el creador no puede insertar ni borrar usos",
      /permission denied/.test(await fails(`insert into public.ai_usage (creator_id, feature) values ('${cA}', 'landing_copy')`)) &&
        /permission denied/.test(await fails(`delete from public.ai_usage`)),
    );
    check("Admins: un creador no lee la lista", /permission denied/.test(await fails(`select * from public.platform_admins`)));
  });
  await db.exec(`set role anon;`);
  check("IA: anon no lee usos", /permission denied/.test(await fails(`select * from public.ai_usage`)));
  check("Admins: anon no lee la lista", /permission denied/.test(await fails(`select * from public.platform_admins`)));
  await db.exec(`reset role;`);
}

// ---------- Miniaturas y vistas previas ----------
{
  await db.exec(`set role service_role;`);
  const up = await db.query(
    `select * from public.reserve_asset_upload(gen_random_uuid(),'${cA}','${pA1pub}','photo','var1','v.jpg','image/jpeg',1)`,
  );
  const varId = up.rows[0].id;
  const claim = () => db.query(`select * from public.claim_asset_variants('${varId}')`);
  check("Versiones: una foto pendiente de subir no se procesa", (await claim()).rows.length === 0);
  await db.exec(`reset role; update public.assets set upload_status = 'complete' where id = '${varId}'; set role service_role;`);
  const first = await claim();
  check("Versiones: el servidor toma la foto", first.rows.length === 1 && first.rows[0].r2_key === "var1");
  check("Versiones: no se toma dos veces a la vez", (await claim()).rows.length === 0);
  await db.exec(`reset role; update public.assets set variants_at = now(), variants_claimed_at = null where id = '${varId}'; set role service_role;`);
  check("Versiones: una foto al día no se vuelve a procesar", (await claim()).rows.length === 0);
  const upgrade = await db.query(`select * from public.claim_asset_variants('${varId}', 2)`);
  check("Versiones: una foto con versiones viejas se completa (versión para redes)", upgrade.rows.length === 1);
  await db.exec(`reset role; update public.assets set variants_version = 2, variants_claimed_at = null where id = '${varId}'; set role service_role;`);
  check("Versiones: con la versión nueva ya no se procesa", (await db.query(`select * from public.claim_asset_variants('${varId}', 2)`)).rows.length === 0);
  await db.exec(`reset role;`);
  await as(U.creatorA, async () => {
    check(
      "Versiones: un creador no puede tomar fotos para procesar",
      /permission denied/.test(await fails(`select * from public.claim_asset_variants('${varId}')`)),
    );
  });
  await db.exec(`set role anon;`);
  check("Versiones: anon tampoco", /permission denied/.test(await fails(`select * from public.claim_asset_variants('${varId}')`)));
  await db.exec(`reset role;`);
}

// Dirección propia del estudio ({booking_slug}.hidopacloud.com)
{
  await db.exec(`reset role; update public.creators set booking_slug = 'estudio-a' where id = '${cA}';`);
  await db.exec(`set role service_role;`);
  const host = await db.query(`select * from public.resolve_studio_host('Estudio-A')`);
  check(
    "Host: el servidor resuelve el estudio por su subdominio (solo datos públicos)",
    host.rows.length === 1 && host.rows[0].id === cA && Object.keys(host.rows[0]).sort().join() === "booking_slug,brand_logo_url,business_name,domain_allowed,id",
    JSON.stringify(host.rows),
  );
  check("Host: subdominio desconocido no resuelve", (await db.query(`select * from public.resolve_studio_host('nadie')`)).rows.length === 0);
  check("Host: sin subdominio no resuelve", (await db.query(`select * from public.resolve_studio_host(null, 'x.com')`)).rows.length === 0);
  await db.exec(`reset role; set role anon;`);
  check("Host: anon ya no puede llamar a resolve_studio_host", /permission denied/.test(await fails(`select * from public.resolve_studio_host('estudio-a')`)));
  await db.exec(`reset role; set role authenticated;`);
  check("Host: un usuario con sesión tampoco", /permission denied/.test(await fails(`select * from public.resolve_studio_host('estudio-a')`)));
  await db.exec(`reset role;`);

  // Dominio propio
  await db.exec(`insert into public.creator_domains (creator_id, domain, status) values ('${cA}', 'galeria.estudioa.com', 'pending')`);
  await db.exec(`set role service_role;`);
  check(
    "Dominio: pendiente no resuelve",
    (await db.query(`select * from public.resolve_studio_host(null, 'galeria.estudioa.com')`)).rows.length === 0,
  );
  await db.exec(`reset role; update public.creator_domains set status = 'active' where creator_id = '${cA}'; set role service_role;`);
  await db.exec(`reset role; update public.creators set plan = 'medium' where id = '${cA}'; set role service_role;`);
  const active = await db.query(`select * from public.resolve_studio_host(null, 'Galeria.EstudioA.com')`);
  check(
    "Dominio: activo resuelve al estudio (Pro)",
    active.rows.length === 1 && active.rows[0].id === cA && active.rows[0].domain_allowed === true,
    JSON.stringify(active.rows),
  );
  await db.exec(`reset role; update public.creators set plan = 'entry' where id = '${cA}'; set role service_role;`);
  const starter = await db.query(`select * from public.resolve_studio_host(null, 'galeria.estudioa.com')`);
  check(
    "Dominio: en Starter resuelve pero no está permitido (va al subdominio)",
    starter.rows.length === 1 && starter.rows[0].domain_allowed === false,
    JSON.stringify(starter.rows),
  );
  await db.exec(`reset role; update public.creators set plan = 'free' where id = '${cA}'; set role service_role;`);
  const freeHost = await db.query(`select * from public.resolve_studio_host(null, 'galeria.estudioa.com')`);
  check(
    "Dominio: en Gratis tampoco está permitido",
    freeHost.rows.length === 1 && freeHost.rows[0].domain_allowed === false,
    JSON.stringify(freeHost.rows),
  );
  await db.exec(`reset role; update public.creators set plan = 'entry' where id = '${cA}'; set role service_role;`);
  await db.exec(`reset role; set role anon;`);
  check("Dominio: anon no lee la tabla", /permission denied/.test(await fails(`select * from public.creator_domains`)));
  await db.exec(`reset role;`);
  await as(U.creatorA, async () => {
    const mine = await db.query(`select domain from public.creator_domains`);
    check("Dominio: el creador lee el suyo", mine.rows.length === 1 && mine.rows[0].domain === "galeria.estudioa.com");
    check(
      "Dominio: el creador no lo puede cambiar directamente",
      /permission denied/.test(await fails(`update public.creator_domains set status = 'active'`)),
    );
    check(
      "Dominio: el creador no puede insertar uno",
      /permission denied/.test(await fails(`insert into public.creator_domains (creator_id, domain) values ('${cA}', 'x.com')`)),
    );
  });
  await as(U.creatorB, async () => {
    check("Dominio: otro creador no lo ve", (await db.query(`select * from public.creator_domains`)).rows.length === 0);
  });
  await db.exec(`reset role;`);
}

// ---------------------------------------------------------------------------
// Favoritos y actividad de la galería
// ---------------------------------------------------------------------------
{
  await db.exec(`reset role;`);
  const asset = (await db.query(`select id from public.assets where r2_key = 'k1'`)).rows[0].id;
  const lead = (
    await db.query(
      `insert into public.gallery_leads (creator_id, project_id, first_name, last_name, email) values ('${cA}','${pA1pub}','Vi','Sita','vi@x.com') returning id`,
    )
  ).rows[0].id;
  await db.exec(`
    insert into public.gallery_favorites (creator_id, project_id, asset_id, client_id) values ('${cA}','${pA1pub}','${asset}','${clA1}');
    insert into public.gallery_favorites (creator_id, project_id, asset_id, lead_id) values ('${cA}','${pA1pub}','${asset}','${lead}');
    insert into public.gallery_activity (creator_id, project_id, lead_id, kind, scope, quality, method, asset_ids, file_count)
      values ('${cA}','${pA1pub}','${lead}','download','all','print','zip', array['${asset}']::uuid[], 1);
    insert into public.gallery_activity (creator_id, project_id, client_id, kind) values ('${cA}','${pA1pub}','${clA1}','view');
  `);
  check(
    "Favoritos: no se repite la misma foto para la misma persona",
    /duplicate key/.test(
      await fails(`insert into public.gallery_favorites (creator_id, project_id, asset_id, client_id) values ('${cA}','${pA1pub}','${asset}','${clA1}')`),
    ),
  );
  check(
    "Favoritos: exactamente una persona (cliente o visitante)",
    /gallery_favorites_one_person/.test(
      await fails(
        `insert into public.gallery_favorites (creator_id, project_id, asset_id, client_id, lead_id) values ('${cA}','${pA1pub}','${asset}','${clA2}','${lead}')`,
      ),
    ),
  );
  check(
    "Actividad: una descarga necesita alcance, calidad y método",
    /gallery_activity_download_fields/.test(
      await fails(`insert into public.gallery_activity (creator_id, project_id, client_id, kind) values ('${cA}','${pA1pub}','${clA1}','download')`),
    ),
  );

  await as(U.creatorA, async () => {
    check("Favoritos: el fotógrafo lee los de su galería", (await db.query(`select * from public.gallery_favorites`)).rows.length === 2);
    check("Actividad: el fotógrafo lee la de su galería", (await db.query(`select * from public.gallery_activity`)).rows.length === 2);
    check(
      "Favoritos: el fotógrafo no escribe directamente",
      /permission denied/.test(await fails(`delete from public.gallery_favorites`)),
    );
  });
  await as(U.creatorB, async () => {
    check("Favoritos: otro fotógrafo no ve nada", (await db.query(`select * from public.gallery_favorites`)).rows.length === 0);
    check("Actividad: otro fotógrafo no ve nada", (await db.query(`select * from public.gallery_activity`)).rows.length === 0);
  });
  await as(U.clientA1, async () => {
    check("Favoritos: el cliente no lee la tabla directamente", (await db.query(`select * from public.gallery_favorites`)).rows.length === 0);
    check(
      "Favoritos: el cliente no inserta directamente",
      /permission denied/.test(
        await fails(`insert into public.gallery_favorites (creator_id, project_id, asset_id, client_id) values ('${cA}','${pA1pub}','${asset}','${clA1}')`),
      ),
    );
    check(
      "Actividad: el cliente no inserta directamente",
      /permission denied/.test(
        await fails(`insert into public.gallery_activity (creator_id, project_id, client_id, kind) values ('${cA}','${pA1pub}','${clA1}','view')`),
      ),
    );
  });
  await db.exec(`set role anon;`);
  check("Favoritos: anon no lee", /permission denied/.test(await fails(`select * from public.gallery_favorites`)));
  check("Actividad: anon no lee", /permission denied/.test(await fails(`select * from public.gallery_activity`)));
  await db.exec(`reset role;`);

  // Al borrar el contacto se borra su actividad.
  await db.exec(`delete from public.gallery_leads where id = '${lead}'`);
  const left = await db.query(`select (select count(*) from public.gallery_favorites)::int f, (select count(*) from public.gallery_activity)::int a`);
  check("Borrar el contacto borra sus favoritos y descargas", left.rows[0].f === 1 && left.rows[0].a === 1, JSON.stringify(left.rows));
  // Al borrar la foto se borra el favorito.
  await db.exec(`delete from public.assets where id = '${asset}'`);
  check(
    "Borrar la foto borra sus favoritos",
    (await db.query(`select count(*)::int n from public.gallery_favorites`)).rows[0].n === 0,
  );
}

// ---------------------------------------------------------------------------
// Página principal del estudio
// ---------------------------------------------------------------------------
{
  await db.exec(`reset role;`);
  await as(U.creatorA, async () => {
    await db.query(
      `update public.creators set home_title_es = 'Hola', home_instagram = 'hi.dopa_studio', home_whatsapp = '17865551234',
         home_website = 'https://estudio.com', home_show_request = false, home_cover_focal_x = 30 where id = '${cA}'`,
    );
    const r = await db.query(`select home_title_es, home_instagram, home_show_request from public.creators where id = '${cA}'`);
    check(
      "Página principal: el fotógrafo edita sus textos y contacto",
      r.rows[0]?.home_title_es === "Hola" && r.rows[0]?.home_instagram === "hi.dopa_studio" && r.rows[0]?.home_show_request === false,
      JSON.stringify(r.rows),
    );
    check(
      "Página principal: Instagram con espacios se rechaza",
      /home_instagram/.test(await fails(`update public.creators set home_instagram = 'hi dopa' where id = '${cA}'`)),
    );
    check(
      "Página principal: sitio web sin https se rechaza",
      /home_website/.test(await fails(`update public.creators set home_website = 'http://estudio.com' where id = '${cA}'`)),
    );
    check(
      "Página principal: WhatsApp solo dígitos",
      /home_whatsapp/.test(await fails(`update public.creators set home_whatsapp = '+1 786' where id = '${cA}'`)),
    );
  });
  await as(U.creatorB, async () => {
    await db.query(`update public.creators set home_title_es = 'Intruso' where id = '${cA}'`);
  });
  const still = await db.query(`select home_title_es from public.creators where id = '${cA}'`);
  check("Página principal: otro fotógrafo no la cambia", still.rows[0].home_title_es === "Hola");
  const def = await db.query(
    `select column_default from information_schema.columns where table_schema = 'public' and table_name = 'landing_pages' and column_name = 'show_in_catalog'`,
  );
  check("Página principal: las sesiones aparecen por defecto", def.rows[0]?.column_default === "true", JSON.stringify(def.rows));
  check(
    "Créditos de IA: se acepta home_copy",
    (await fails(`insert into public.ai_usage (creator_id, feature) values ('${cA}', 'home_copy')`)) === null,
  );
}

// ---------------------------------------------------------------------------
// Crecimiento: lista de espera, embajadores y referidos
// ---------------------------------------------------------------------------
{
  await db.exec(`reset role;`);
  await db.query(`insert into public.referral_codes (code, creator_id, kind, commission_percent) values ('ANAPHOTO', '${cA}', 'ambassador', 20)`);
  await db.query(`insert into public.referral_codes (code, creator_id) values ('BETO22', '${cB}')`);
  const rf = await db.query(
    `insert into public.referrals (code, referrer_creator_id, referred_creator_id) values ('ANAPHOTO', '${cA}', '${cB}') returning id`,
  );
  await db.query(
    `insert into public.referral_commissions (referral_id, referrer_creator_id, stripe_invoice_id, amount_paid_cents, percent, commission_cents)
       values ('${rf.rows[0].id}', '${cA}', 'in_1', 1799, 20, 360)`,
  );
  await db.query(
    `insert into public.waitlist_entries (email, name, specialty, share_code) values ('foto@mail.com', 'Foto', 'family', 'ABC123')`,
  );
  check(
    "Lista de espera: el mismo correo no entra dos veces",
    /waitlist_entries_email_key/.test(
      await fails(`insert into public.waitlist_entries (email, name, specialty, share_code) values ('FOTO@mail.com', 'Otra', 'family', 'ABC124')`),
    ),
  );
  check(
    "Lista de espera: Instagram inválido se rechaza",
    /instagram/.test(
      await fails(`insert into public.waitlist_entries (email, name, specialty, share_code, instagram) values ('b@mail.com', 'B', 'family', 'ABC125', 'mi cuenta')`),
    ),
  );
  check(
    "Referidos: nadie se refiere a sí mismo",
    /referrals_not_self/.test(
      await fails(`insert into public.referrals (code, referrer_creator_id, referred_creator_id) values ('BETO22', '${cA}', '${cA}')`),
    ),
  );
  await db.query(
    `insert into public.ambassador_applications (name, email, instagram, followers, audience, content_plan) values ('Ana', 'ana@mail.com', 'ana.foto', 12000, 'photographers', 'Reels')`,
  );
  check(
    "Embajadores: aprobar exige nivel",
    /ambassador_applications_tier/.test(await fails(`update public.ambassador_applications set status = 'approved'`)),
  );

  await as(U.creatorA, async () => {
    const codes = await db.query(`select code from public.referral_codes`);
    check("Referidos: el fotógrafo ve solo su código", codes.rows.length === 1 && codes.rows[0].code === "ANAPHOTO", JSON.stringify(codes.rows));
    const refs = await db.query(`select id from public.referrals`);
    check("Referidos: quien invita ve a sus referidos", refs.rows.length === 1);
    const com = await db.query(`select commission_cents from public.referral_commissions`);
    check("Referidos: quien invita ve sus comisiones", com.rows.length === 1 && com.rows[0].commission_cents === 360);
    check("Referidos: el fotógrafo no crea códigos", (await fails(`insert into public.referral_codes (code, creator_id) values ('OTRO11', '${cA}')`)) !== null);
    check("Referidos: el fotógrafo no se suma comisiones",
      (await fails(`update public.referral_commissions set commission_cents = 99999`)) !== null);
    check("Fundadores: el fotógrafo no se marca fundador", (await fails(`update public.creators set founder = true where id = '${cA}'`)) !== null);
    check("Embajadores: el fotógrafo no se activa solo",
      (await fails(`update public.creators set ambassador_active = true where id = '${cA}'`)) !== null);
    check("Lista de espera: el fotógrafo no la lee", (await fails(`select * from public.waitlist_entries`)) !== null);
    check("Embajadores: el fotógrafo no lee solicitudes", (await fails(`select * from public.ambassador_applications`)) !== null);
    check("Ajustes: el fotógrafo no los lee", (await fails(`select * from public.platform_settings`)) !== null);
  });
  await as(U.creatorB, async () => {
    const refs = await db.query(`select id from public.referrals`);
    check("Referidos: el referido no ve el registro de quien lo invitó", refs.rows.length === 0);
    const com = await db.query(`select id from public.referral_commissions`);
    check("Referidos: otro fotógrafo no ve comisiones ajenas", com.rows.length === 0);
  });
  const mode = await db.query(`select value from public.platform_settings where key = 'registration_mode'`);
  check("Ajustes: el registro empieza con lista de espera", mode.rows[0]?.value === "waitlist", JSON.stringify(mode.rows));
}

// ---------------------------------------------------------------------------
// Portafolio: carpetas y fotos del estudio
// ---------------------------------------------------------------------------
{
  await db.exec(`reset role;`);
  const asset = (
    await db.query(
      `insert into public.assets (project_id, creator_id, kind, r2_key, file_name, mime_type, size_bytes, upload_status) values ('${pA1pub}','${cA}','photo','kp1','p.jpg','image/jpeg',100,'complete') returning id`,
    )
  ).rows[0].id;
  let secId = null;
  await as(U.creatorA, async () => {
    const sec = await db.query(`insert into public.portfolio_sections (creator_id, title, slug) values ('${cA}', 'Bodas', 'bodas') returning id`);
    secId = sec.rows[0].id;
    check("Portafolio: el dueño crea una carpeta", Boolean(secId));
    check(
      "Portafolio: el slug no se repite en el estudio",
      /portfolio_sections_slug_key/.test(await fails(`insert into public.portfolio_sections (creator_id, title, slug) values ('${cA}', 'Bodas 2', 'bodas')`)),
    );
    check(
      "Portafolio: no crea carpetas para otro estudio",
      (await fails(`insert into public.portfolio_sections (creator_id, title, slug) values ('${cB}', 'X', 'x')`)) !== null,
    );
    await db.query(
      `insert into public.portfolio_items (creator_id, section_id, source_asset_id, thumb_key, preview_key, width, height) values ('${cA}', '${secId}', '${asset}', 'portfolio/a/1-thumb.webp', 'portfolio/a/1-preview.webp', 800, 1200)`,
    );
    check(
      "Portafolio: la misma foto no entra dos veces en la carpeta",
      /portfolio_items_source_key/.test(
        await fails(
          `insert into public.portfolio_items (creator_id, section_id, source_asset_id, thumb_key, preview_key, width, height) values ('${cA}', '${secId}', '${asset}', 'portfolio/a/2-thumb.webp', 'portfolio/a/2-preview.webp', 800, 1200)`,
        ),
      ),
    );
    check(
      "Portafolio: las claves deben ser del portafolio",
      (await fails(
        `insert into public.portfolio_items (creator_id, section_id, thumb_key, preview_key, width, height) values ('${cA}', '${secId}', 'k1', 'k1', 800, 1200)`,
      )) !== null,
    );
    await db.query(`update public.portfolio_sections set title = 'Bodas y civiles', visible = false where id = '${secId}'`);
    check("Portafolio: el dueño edita su carpeta", (await db.query(`select title from public.portfolio_sections`)).rows[0]?.title === "Bodas y civiles");
  });
  await as(U.creatorB, async () => {
    check("Portafolio: otro estudio no ve carpetas", (await db.query(`select * from public.portfolio_sections`)).rows.length === 0);
    check("Portafolio: otro estudio no ve fotos", (await db.query(`select * from public.portfolio_items`)).rows.length === 0);
    await db.query(`delete from public.portfolio_sections`);
  });
  check("Portafolio: otro estudio no puede borrar", (await db.query(`select count(*)::int n from public.portfolio_sections`)).rows[0].n === 1);
  await db.exec(`set role anon;`);
  check("Portafolio: anon no lee", /permission denied/.test(await fails(`select * from public.portfolio_items`)));
  await db.exec(`reset role;`);
  await db.query(`delete from public.assets where id = '${asset}'`);
  check(
    "Portafolio: la foto sigue si se borra la original",
    (await db.query(`select source_asset_id from public.portfolio_items`)).rows[0]?.source_asset_id === null,
  );
  await as(U.creatorA, async () => {
    await db.query(`delete from public.portfolio_sections where id = '${secId}'`);
  });
  check("Portafolio: borrar la carpeta borra sus fotos", (await db.query(`select count(*)::int n from public.portfolio_items`)).rows[0].n === 0);
}

// ---------------------------------------------------------------------------
// Una sola lista de clientes (clients con galería ↔ customers)
// ---------------------------------------------------------------------------
{
  const linked = await db.query(`select client_id from public.customers where creator_id = '${cA}' and email = 'c1@x.com'`);
  check("Clientes: el cliente con galería tiene su ficha", linked.rows[0]?.client_id === clA1);
  await as(U.creatorB, async () => {
    await db.query(`insert into public.customers (creator_id, name, email, phone) values ('${cB}', 'Reservó antes', 'antes@x.com', '555')`);
    await db.query(`insert into public.clients (creator_id, name, email) values ('${cB}', 'Nombre de galería', 'antes@x.com')`);
    const rows = (await db.query(`select name, phone, client_id from public.customers where email = 'antes@x.com'`)).rows;
    check("Clientes: una ficha por persona aunque reservara antes", rows.length === 1 && rows[0].client_id !== null);
    check("Clientes: se conserva el nombre y teléfono de la ficha", rows[0]?.name === "Reservó antes" && rows[0]?.phone === "555");
    check("Clientes: otro estudio no ve las fichas", (await db.query(`select count(*)::int n from public.customers where creator_id = '${cA}'`)).rows[0].n === 0);
    await db.query(`delete from public.clients where email = 'antes@x.com'`);
    check("Clientes: quitar la galería conserva la ficha", (await db.query(`select client_id from public.customers where email = 'antes@x.com'`)).rows[0]?.client_id === null);
    await db.query(`delete from public.customers where email = 'antes@x.com'`);
  });
}

// ---------------------------------------------------------------------------
// Sitio web del estudio
// ---------------------------------------------------------------------------
{
  await as(U.creatorA, async () => {
    await db.query(`insert into public.studio_websites (creator_id, template, palette, content) values ('${cA}', 'documental', 'mono', '{"hero":{}}')`);
    check("Sitio web: el dueño crea su sitio", (await db.query(`select template from public.studio_websites`)).rows[0]?.template === "documental");
    check(
      "Sitio web: plantilla desconocida no entra",
      (await fails(`update public.studio_websites set template = 'otra' where creator_id = '${cA}'`)) !== null,
    );
    for (const t of ["galeria", "bio", "tarjetas", "clasica", "romantica", "sol"]) {
      await db.query(`update public.studio_websites set template = '${t}' where creator_id = '${cA}'`);
    }
    check("Sitio web: las plantillas nuevas se aceptan", (await db.query(`select template from public.studio_websites`)).rows[0]?.template === "sol");
    await db.query(`update public.studio_websites set template = 'documental' where creator_id = '${cA}'`);
    check("Sitio web: lo creado sin tipo es la página principal", (await db.query(`select kind from public.studio_websites`)).rows[0]?.kind === "main");
    await db.query(`insert into public.studio_websites (creator_id, kind, template) values ('${cA}', 'bio', 'bio')`);
    check("Sitio web: el bio-site convive con la principal", (await db.query(`select kind from public.studio_websites order by kind`)).rows.map((r) => r.kind).join() === "bio,main");
    check(
      "Sitio web: solo una página de cada tipo",
      (await fails(`insert into public.studio_websites (creator_id, kind) values ('${cA}', 'bio')`)) !== null,
    );
    check(
      "Sitio web: tipo desconocido no entra",
      (await fails(`insert into public.studio_websites (creator_id, kind) values ('${cA}', 'blog')`)) !== null,
    );
    await db.query(`delete from public.studio_websites where kind = 'bio'`);
    check(
      "Sitio web: el contenido debe ser un objeto",
      (await fails(`update public.studio_websites set content = '[]' where creator_id = '${cA}'`)) !== null,
    );
    check(
      "Sitio web: el contenido tiene un tamaño máximo",
      (await fails(`update public.studio_websites set content = jsonb_build_object('x', repeat('a', 70000)) where creator_id = '${cA}'`)) !== null,
    );
    check(
      "Sitio web: no crea el sitio de otro estudio",
      (await fails(`insert into public.studio_websites (creator_id) values ('${cB}')`)) !== null,
    );
    await db.query(`update public.studio_websites set published = true, published_at = now() where creator_id = '${cA}'`);
    check("Sitio web: el dueño lo publica", (await db.query(`select published from public.studio_websites`)).rows[0]?.published === true);
  });
  await as(U.creatorB, async () => {
    check("Sitio web: otro estudio no lo ve", (await db.query(`select * from public.studio_websites`)).rows.length === 0);
    await db.query(`update public.studio_websites set published = false`);
    await db.query(`delete from public.studio_websites`);
  });
  check(
    "Sitio web: otro estudio no lo cambia ni lo borra",
    (await db.query(`select published from public.studio_websites where creator_id = '${cA}'`)).rows[0]?.published === true,
  );
  await db.exec(`set role anon;`);
  check("Sitio web: anon no lee", /permission denied/.test(await fails(`select * from public.studio_websites`)));
  await db.exec(`reset role;`);
  check("Créditos de IA: se acepta website_copy", (await fails(`insert into public.ai_usage (creator_id, feature) values ('${cA}', 'website_copy')`)) === null);
}

// Límite de intentos (formularios y pagos públicos)
{
  await db.exec(`set role service_role;`);
  const hits = [];
  for (let i = 0; i < 4; i++) hits.push((await db.query(`select public.rate_limit_hit('test:600', 'k1', 3, 600) as ok`)).rows[0].ok);
  check("Límite: deja pasar hasta el tope y frena el siguiente", hits.join() === "true,true,true,false", hits.join());
  check("Límite: otra clave tiene su propio contador", (await db.query(`select public.rate_limit_hit('test:600', 'k2', 3, 600) as ok`)).rows[0].ok === true);
  await db.exec(`reset role; set role anon;`);
  check("Límite: anon no puede llamar a la función", /permission denied/.test(await fails(`select public.rate_limit_hit('test:600', 'k3', 3, 600)`)));
  check("Límite: anon no lee la tabla", /permission denied/.test(await fails(`select * from public.rate_limits`)));
  await db.exec(`reset role; set role authenticated;`);
  check("Límite: un usuario con sesión tampoco la llama", /permission denied/.test(await fails(`select public.rate_limit_hit('test:600', 'k3', 3, 600)`)));
  await db.exec(`reset role;`);
}

// Verificación en dos pasos: con una app activada, la sesión aal1 no ve nada.
{
  const aal = (level) => db.exec(`select set_config('request.jwt.claims', '{"aal":"${level}"}', false);`);
  const ownRow = () => db.query(`select id from public.creators where user_id = '${U.creatorA}'`);
  await as(U.creatorA, async () => {
    await aal("aal1");
    check("2FA: sin app activada, aal1 ve sus datos", (await ownRow()).rows.length === 1);
  });
  await db.exec(`insert into auth.mfa_factors (user_id) values ('${U.creatorA}')`);
  await as(U.creatorA, async () => {
    await aal("aal1");
    check("2FA: con app activada, aal1 no ve nada", (await ownRow()).rows.length === 0);
    await db.query(`update public.creators set business_name = 'hack' where user_id = '${U.creatorA}'`);
  });
  check(
    "2FA: con app activada, aal1 no cambia nada",
    (await db.query(`select business_name from public.creators where user_id = '${U.creatorA}'`)).rows[0]?.business_name !== "hack",
  );
  await as(U.creatorA, async () => {
    await aal("aal2");
    check("2FA: con el código (aal2) ve lo de siempre", (await ownRow()).rows.length === 1);
    await aal("aal1");
  });
  await as(U.creatorB, async () => {
    check("2FA: no afecta a otros usuarios sin app", (await db.query(`select id from public.creators where user_id = '${U.creatorB}'`)).rows.length === 1);
  });
  await db.exec(`delete from auth.mfa_factors where user_id = '${U.creatorA}'`);
  await as(U.creatorA, async () => {
    check("2FA: al desactivarla vuelve a ver sus datos", (await ownRow()).rows.length === 1);
  });
  await db.exec(`select set_config('request.jwt.claims', '', false);`);
  const missing = (
    await db.query(`
      select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
        and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname and p.policyname = 'mfa_required')`)
  ).rows.map((r) => r.relname);
  check("2FA: todas las tablas con RLS tienen la política", missing.length === 0, missing.join());
}

// Disputas y pausa de cobros: solo el servidor.
{
  const creatorA = (await db.query(`select id from public.creators where user_id = '${U.creatorA}'`)).rows[0].id;
  await db.exec(`
    insert into public.payment_disputes (kind, stripe_object_id, stripe_charge_id, creator_id, source, amount_cents, currency, status)
    values ('dispute', 'dp_test', 'ch_test', '${creatorA}', 'booking', 10000, 'usd', 'needs_response');
    update public.creators set charges_paused_at = now(), charges_paused_reason = '2 disputas' where id = '${creatorA}';`);
  await as(U.creatorA, async () => {
    check("Disputas: el fotógrafo no ve sus disputas", (await db.query(`select id from public.payment_disputes`)).rows.length === 0);
    check(
      "Disputas: el fotógrafo no puede quitarse la pausa",
      /permission denied/.test(await fails(`update public.creators set charges_paused_at = null where id = '${creatorA}'`)),
    );
    check(
      "Disputas: el fotógrafo no puede crear disputas",
      /permission denied|row-level security/.test(
        await fails(`insert into public.payment_disputes (kind, stripe_object_id, stripe_charge_id, source, amount_cents, currency, status) values ('dispute', 'dp_x', 'ch_x', 'booking', 1, 'usd', 'lost')`),
      ),
    );
  });
  await db.exec(`reset role; set role anon;`);
  check("Disputas: anon no lee", /permission denied/.test(await fails(`select * from public.payment_disputes`)) || (await db.query(`select id from public.payment_disputes`)).rows.length === 0);
  await db.exec(`reset role;`);
  check(
    "Disputas: tipo y origen desconocidos no entran",
    /violates check constraint/.test(
      await fails(`insert into public.payment_disputes (kind, stripe_object_id, stripe_charge_id, source, amount_cents, currency, status) values ('chargeback', 'dp_y', 'ch_y', 'shop', 1, 'usd', 'lost')`),
    ),
  );
  check("Disputas: la pausa sigue puesta", (await db.query(`select charges_paused_at from public.creators where id = '${creatorA}'`)).rows[0].charges_paused_at !== null);
  await db.exec(`update public.creators set charges_paused_at = null, charges_paused_reason = null where id = '${creatorA}'; delete from public.payment_disputes;`);
}

console.log(failures === 0 ? "\nTODAS LAS PRUEBAS PASARON" : `\n${failures} PRUEBAS FALLARON`);
process.exit(failures === 0 ? 0 : 1);
