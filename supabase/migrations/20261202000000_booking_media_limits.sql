-- =============================================================================
-- booking-media: límite de tamaño y tipos permitidos (fotos y música de
-- landings y extras). Las subidas usan enlaces firmados del servidor con la
-- ruta {creator_id}/{carpeta}/...; esto acota además el archivo en sí.
-- (Se omite donde no existe el esquema storage, p. ej. en las pruebas locales.)
-- =============================================================================
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    update storage.buckets
       set file_size_limit = 15728640,
           allowed_mime_types = array[
             'image/jpeg', 'image/png', 'image/webp',
             'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/ogg'
           ]
     where id = 'booking-media';
  end if;
end;
$$;
