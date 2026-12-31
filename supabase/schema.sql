-- ============================================================
-- NOMISENA · Esquema completo de Supabase
-- Ejecutar TODO este archivo en: Supabase Dashboard > SQL Editor > New query > Run
-- Es idempotente: se puede ejecutar más de una vez sin duplicar nada.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Tabla del estado de la aplicación por usuario
--    Guarda el estado completo (params, empleados, novedades,
--    vacaciones, periodo, pendientes, historial, branding, normas)
--    y los datos del perfil de empresa.
-- ------------------------------------------------------------
create table if not exists public.estado_app (
  user_id uuid primary key references auth.users(id) on delete cascade,
  estado jsonb not null default '{}'::jsonb,
  nombre_empresa text not null default '',
  logo_url text,
  color_fondo text,
  migrado_local boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Permisos de esquema para los roles de Supabase
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.estado_app to authenticated;

-- Actualizar la fecha de modificación automáticamente
create or replace function public.estado_actualizar_fecha()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists estado_toca_fecha on public.estado_app;
create trigger estado_toca_fecha
  before update on public.estado_app
  for each row execute function public.estado_actualizar_fecha();

-- ------------------------------------------------------------
-- 2. Seguridad a nivel de fila (RLS): cada usuario solo ve y
--    edita su propia fila, identificada por auth.uid().
-- ------------------------------------------------------------
alter table public.estado_app enable row level security;

drop policy if exists "estado_lectura_propia" on public.estado_app;
create policy "estado_lectura_propia"
  on public.estado_app for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "estado_ingreso_propio" on public.estado_app;
create policy "estado_ingreso_propio"
  on public.estado_app for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "estado_actualizacion_propia" on public.estado_app;
create policy "estado_actualizacion_propia"
  on public.estado_app for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "estado_eliminacion_propia" on public.estado_app;
create policy "estado_eliminacion_propia"
  on public.estado_app for delete
  to authenticated
  using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3. Bucket de almacenamiento para los logos
--    Público para lectura (<img> del encabezado, resumen y reportes),
--    formatos PNG/JPG/WebP y máximo 2 MB (2097152 bytes).
--    SVG no se admite porque puede contener scripts.
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values (
  'logos-empresa',
  'logos-empresa',
  true,
  array['image/png', 'image/jpeg', 'image/webp'],
  2097152
)
on conflict (id) do update
  set public = excluded.public,
      allowed_mime_types = excluded.allowed_mime_types,
      file_size_limit = excluded.file_size_limit;

-- ------------------------------------------------------------
-- 4. Políticas de almacenamiento: lectura pública; ingreso,
--    actualización y eliminación solo en la carpeta del usuario
--    autenticado (<id_usuario>/<archivo>).
-- ------------------------------------------------------------
drop policy if exists "logos_lectura_publica" on storage.objects;
create policy "logos_lectura_publica"
  on storage.objects for select
  to public
  using (bucket_id = 'logos-empresa');

drop policy if exists "logos_ingreso_propio" on storage.objects;
create policy "logos_ingreso_propio"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'logos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "logos_actualizacion_propia" on storage.objects;
create policy "logos_actualizacion_propia"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'logos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "logos_eliminacion_propia" on storage.objects;
create policy "logos_eliminacion_propia"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'logos-empresa'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
