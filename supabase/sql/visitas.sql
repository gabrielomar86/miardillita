-- ===========================================================
-- Registro de visitas
-- Pegar tal cual en Supabase → SQL Editor → Run.
--
-- La tabla queda CERRADA: con RLS activo y sin políticas, nadie
-- que tenga la llave anon (que está a la vista en el repo público)
-- puede leer ni escribir. Solo la Edge Function, que usa la llave
-- de servicio, puede insertar.
-- ===========================================================

create table if not exists public.visitas (
  id          bigint generated always as identity primary key,
  creada_en   timestamptz not null default now(),
  ip          inet,
  pais        text,
  region      text,
  ciudad      text,
  ruta        text,
  referido    text,
  agente      text,
  idioma      text,
  pantalla    text,
  sesion      text
);

-- Por si la tabla ya existía de una versión anterior del script.
alter table public.visitas add column if not exists region text;
alter table public.visitas add column if not exists ciudad text;

comment on table public.visitas is
  'Una fila por cada carga de página. La escribe la Edge Function "visita".';

create index if not exists visitas_creada_en_idx on public.visitas (creada_en desc);
create index if not exists visitas_ip_idx        on public.visitas (ip);

-- Candado: RLS activo y ninguna política = nadie entra desde el navegador.
alter table public.visitas enable row level security;

-- ===========================================================
-- Vistas para mirar los datos cómodo desde el panel.
--
-- Ojo: una vista normal corre con los permisos de su dueño, así
-- que dejaría leer por la ventana lo que la tabla cierra por la
-- puerta. Por eso van con security_invoker: respetan el RLS de
-- quien consulta. Y además les quitamos el permiso a anon.
-- ===========================================================

-- Se borran primero porque "create or replace view" no admite
-- cambiar las columnas, y este script debe poder correrse de nuevo.
drop view if exists public.visitas_por_dia;
drop view if exists public.visitas_por_ip;
drop view if exists public.visitas_total;

-- Resumen por día
create view public.visitas_por_dia
with (security_invoker = true) as
select
  (creada_en at time zone 'America/Guayaquil')::date as dia,
  count(*)                as visitas,
  count(distinct ip)      as personas,
  count(distinct sesion)  as sesiones
from public.visitas
group by 1
order by 1 desc;

-- Quién viene, agrupado por IP
create view public.visitas_por_ip
with (security_invoker = true) as
select
  ip,
  pais,
  region,
  ciudad,
  count(*)                                              as visitas,
  min(creada_en at time zone 'America/Guayaquil')       as primera,
  max(creada_en at time zone 'America/Guayaquil')       as ultima,
  array_agg(distinct ruta)                              as rutas
from public.visitas
group by ip, pais, region, ciudad
order by ultima desc;

-- Total de siempre
create view public.visitas_total
with (security_invoker = true) as
select
  count(*)               as visitas,
  count(distinct ip)     as personas,
  count(distinct sesion) as sesiones
from public.visitas;

-- Doble candado: ni la tabla ni las vistas quedan al alcance de
-- la llave pública. Desde el panel se ven igual, porque ahí entras
-- como dueño del proyecto.
revoke all on public.visitas          from anon, authenticated;
revoke all on public.visitas_por_dia  from anon, authenticated;
revoke all on public.visitas_por_ip   from anon, authenticated;
revoke all on public.visitas_total    from anon, authenticated;
