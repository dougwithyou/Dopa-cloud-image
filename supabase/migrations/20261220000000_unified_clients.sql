-- Una sola lista de clientes: cada cliente con galería (clients) tiene también
-- su ficha en customers (la que usan reservas, contratos y facturas), enlazada
-- por customers.client_id. Así contratos y facturas ofrecen a todos, y la ficha
-- reúne reservas, facturas, contratos y galerías de la misma persona.
--  * El enlace se hace por correo (único por estudio en las dos tablas).
--  * Si la ficha ya existía (porque reservó antes), solo se enlaza y se completa
--    el nombre si faltaba.
--  * Borrar el cliente con galería no borra su ficha (client_id queda en null).

create or replace function public.sync_client_customer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.customers (creator_id, client_id, name, email)
  values (new.creator_id, new.id, new.name, new.email)
  on conflict (creator_id, email) do update
    set client_id = excluded.client_id,
        name = coalesce(public.customers.name, excluded.name);
  return new;
end;
$$;

revoke all on function public.sync_client_customer() from public, anon, authenticated;

drop trigger if exists clients_sync_customer on public.clients;
create trigger clients_sync_customer
  after insert or update of email, name on public.clients
  for each row execute function public.sync_client_customer();

-- Clientes que ya existían.
insert into public.customers (creator_id, client_id, name, email)
select c.creator_id, c.id, c.name, c.email from public.clients c
on conflict (creator_id, email) do update
  set client_id = excluded.client_id,
      name = coalesce(public.customers.name, excluded.name);
