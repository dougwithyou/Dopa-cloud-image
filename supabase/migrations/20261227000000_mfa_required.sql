-- Verificación en dos pasos obligatoria en la base de datos.
--
-- Quien activó una app de códigos (TOTP) y entra solo con la contraseña tiene
-- una sesión "aal1": con esta política no ve ni cambia nada de ninguna tabla
-- hasta escribir el código (sesión "aal2"). Así la contraseña sola no sirve ni
-- desde la app ni llamando directo a la API de Supabase. Quien no activó la
-- verificación sigue igual que antes.

create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status::text = 'verified'
      );
$$;

revoke all on function public.mfa_satisfied() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated, service_role;

-- Política restrictiva (se suma con AND a las que ya tiene cada tabla) en todas
-- las tablas de public con RLS. service_role la salta (bypassrls) y anon no la
-- tiene: solo afecta a usuarios con sesión. Las tablas nuevas deben agregarla.
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  loop
    execute format('drop policy if exists mfa_required on public.%I', r.relname);
    execute format(
      'create policy mfa_required on public.%I as restrictive for all to authenticated '
      'using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      r.relname
    );
  end loop;
end
$$;
