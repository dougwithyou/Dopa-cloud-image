-- Revisión de seguridad: funciones SECURITY DEFINER que se podían llamar sin
-- iniciar sesión.
--
-- * rls_auto_enable(): función del disparador de eventos que activa RLS en
--   tablas nuevas. Solo la usa Postgres; nadie debe llamarla por la API.
-- * resolve_studio_host(): ahora el proxy la llama con la clave de servidor.
-- * public_slot_availability() se queda abierta a anon a propósito: el paso
--   de fecha y hora de las páginas de reserva la llama desde el navegador.
--   Solo devuelve horarios y si están libres.

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

revoke execute on function public.resolve_studio_host(text, text) from public, anon, authenticated;
grant execute on function public.resolve_studio_host(text, text) to service_role;
