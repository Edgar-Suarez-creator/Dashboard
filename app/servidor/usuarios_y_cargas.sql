-- Usuarios con rol y carga de datos por tablero. Se pega completo en el editor SQL de Supabase y se corre una vez.
-- Se puede repetir: no borra usuarios, claves, movimientos ni cargas. Si algo falla, no queda nada a medias (una sola transacción).
-- Este archivo NO lleva claves. La cuenta `rutina` la crea recibir_cargas.py --crear-cuenta y los encargados se crean en la pantalla «Usuarios».
-- Requiere que ya exista public.schedule_editores (el SQL de usuarios del Schedule).

begin;
set local lock_timeout = '15s';

-- ---------- 0. Comprobaciones previas ----------
do $$
begin
  if to_regclass('public.schedule_editores') is null then
    raise exception 'Falta la tabla schedule_editores: corra primero el SQL de usuarios del Schedule'; end if;
  if to_regprocedure('extensions.crypt(text,text)') is null or to_regprocedure('extensions.gen_salt(text,integer)') is null then
    raise exception 'Falta la extensión pgcrypto en el esquema extensions'; end if;
  if to_regclass('storage.objects') is null or to_regclass('storage.buckets') is null then
    raise exception 'Este proyecto no tiene activado el almacenamiento (Storage)'; end if;
  if not (select c.relrowsecurity from pg_class c where c.oid = to_regclass('storage.objects')) then
    raise exception 'storage.objects no tiene la seguridad por filas encendida: no se sigue'; end if;
  if not exists (select 1 from public.schedule_editores where admin) then
    raise exception 'No hay ningún administrador en schedule_editores: no se sigue'; end if;
end $$;

-- ---------- 1. Columnas nuevas de los usuarios ----------
alter table public.schedule_editores add column if not exists rol text;
alter table public.schedule_editores add column if not exists fuentes text[] not null default '{}';
alter table public.schedule_editores add column if not exists activo boolean not null default true;
update public.schedule_editores set rol = case when admin then 'administrador' else 'editor' end where rol is null;
-- `sello`: se renueva al cambiar la clave o el rol y al desactivar; con eso la página cierra las sesiones que ya estaban abiertas.
alter table public.schedule_editores add column if not exists sello uuid not null default gen_random_uuid();
alter table public.schedule_editores add column if not exists ultimo_ingreso timestamptz;
alter table public.schedule_editores add column if not exists clave_cambiada timestamptz;
alter table public.schedule_editores alter column rol set default 'consulta';   -- lo que entre sin rol, entra con lo mínimo
alter table public.schedule_editores alter column rol set not null;
alter table public.schedule_editores drop constraint if exists schedule_editores_rol_valido;
alter table public.schedule_editores add constraint schedule_editores_rol_valido
  check (rol in ('administrador', 'editor', 'encargado', 'consulta', 'rutina'));
alter table public.schedule_editores enable row level security;   -- sin políticas: nadie la lee directo
revoke all on table public.schedule_editores from public, anon, authenticated;

-- ---------- 2. Tabla de cargas ----------
create table if not exists public.cargas (
  id          uuid primary key default gen_random_uuid(),
  fuente      text not null,
  nombre      text not null,
  tamano      bigint not null check (tamano between 1 and 52428800),
  corte       date,
  huella      text not null check (huella ~ '^[0-9a-f]{64}$'),
  ruta        text not null unique,
  usuario     text not null,
  por         text not null,
  creada      timestamptz not null default now(),
  vence       timestamptz not null default now() + interval '30 minutes',
  bajar_hasta timestamptz,
  estado      text not null default 'abierta' check (estado in ('abierta', 'recibida', 'en_buzon', 'publicada', 'rechazada', 'anulada')),
  detalle     text not null default '',
  cambiada    timestamptz not null default now()
);
create index if not exists cargas_creada on public.cargas (creada desc);
create index if not exists cargas_estado on public.cargas (estado);
alter table public.cargas enable row level security;   -- sin políticas: solo se llega por las funciones
revoke all on table public.cargas from public, anon, authenticated;

-- Registro de actividad: quién ingresó y quién cambió usuarios, perfiles o claves. Nunca guarda claves.
create table if not exists public.plataforma_registro (
  id      bigint generated always as identity primary key,
  ts      timestamptz not null default now(),
  usuario text not null,
  nombre  text not null,
  accion  text not null,
  detalle text not null default ''
);
create index if not exists plataforma_registro_ts on public.plataforma_registro (ts desc);
alter table public.plataforma_registro enable row level security;   -- sin políticas: solo se llega por las funciones
revoke all on table public.plataforma_registro from public, anon, authenticated;

-- ---------- 3. Piezas internas (esquema que la API no publica) ----------
create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;
grant usage on schema interno to anon;   -- solo para que las políticas del depósito puedan llamar a puede_subir y puede_bajar

-- Freno a la prueba masiva de claves. Una excepción deshace lo escrito en tablas, pero no el valor de una secuencia
-- (setval no se devuelve), así que el conteo de fallos vive en 32 secuencias; a cada dirección de origen le toca una.
do $$
begin
  for i in 0..31 loop
    execute format('create sequence if not exists interno.freno_%s as bigint minvalue 0 start 0', i);
    execute format('revoke all on sequence interno.freno_%s from public, anon, authenticated', i);
  end loop;
end $$;

-- Se quitan todas las versiones anteriores de las funciones nuevas (por si cambian argumentos o lo que devuelven) y se crean otra vez.
-- Ninguna de estas la usa la página publicada de Schedule. Las que sí usa NO se borran.
drop policy if exists "cargas: subir lo abierto" on storage.objects;
drop policy if exists "cargas: bajar lo autorizado" on storage.objects;
drop policy if exists "cargas: borrar lo autorizado" on storage.objects;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
    where (p.pronamespace = 'public'::regnamespace and p.proname = any (array['_usuario', 'mi_usuario', 'usuarios_lista', 'usuario_guardar', 'entrar', 'pase_vigente', 'clave_cambiar', 'actividad_ver',
             'carga_abrir', 'carga_cerrar', 'cargas_ver', 'carga_anular', 'cargas_pendientes', 'carga_bajar', 'carga_resultado']))
       or (p.pronamespace = 'interno'::regnamespace and p.proname = any (array['fuentes', 'puede_subir', 'puede_bajar', 'objeto', 'anotar', 'huella']))
  loop execute 'drop function ' || f::text; end loop;
end $$;

-- fuentes que existen: las mismas claves de config.json, más `ida`
create function interno.fuentes() returns text[] language sql immutable security definer set search_path = '' as $$
  select array['taladro', 'taladro_ruta', 'estaciones', 'tracking', 'inventarios', 'preservacion',
               'dossieres_ext', 'dossieres_fac', 'consolidado_qa', 'garantias', 'ida']
$$;
revoke all on function interno.fuentes() from public, anon, authenticated;

-- dueño ACTIVO de una clave, o nada. Aquí está el freno: 10 fallos seguidos desde un mismo origen lo detienen;
-- después recupera un intento cada 30 segundos. Los aciertos no cuentan.
create or replace function interno.dueno(p_clave text) returns public.schedule_editores
language plpgsql volatile security definer set search_path = '' as $$
declare e public.schedule_editores; h jsonb; origen text := ''; sec regclass; ahora bigint; tope bigint;
begin
  -- Por GET la API abre la transacción en solo lectura: ahí no se podrían contar los fallos y el freno no serviría. La página usa POST.
  if current_setting('transaction_read_only') = 'on' then raise exception 'Llamada no permitida'; end if;
  if coalesce(p_clave, '') = '' or octet_length(p_clave) > 200 then return e; end if;
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
    origen := coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '');
  exception when others then origen := ''; end;
  sec := to_regclass('interno.freno_' || mod(abs(hashtext(origen)::bigint), 32));
  ahora := floor(extract(epoch from clock_timestamp()) * 1000);
  if sec is not null then
    execute format('select last_value from %s', sec) into tope;
    if tope - ahora >= 300000 then raise exception 'Demasiados intentos fallidos. Espere unos minutos.'; end if;
  end if;
  select s.* into e from public.schedule_editores s where s.activo and s.clave_hash = extensions.crypt(p_clave, s.clave_hash) limit 1;
  if found then return e; end if;
  if sec is not null then perform setval(sec, greatest(tope, ahora) + 30000); end if;
  return e;   -- vacío: nadie tiene esa clave
end $$;
revoke all on function interno.dueno(text) from public, anon, authenticated;

-- Deja una línea en el registro de actividad.
create function interno.anotar(p_quien public.schedule_editores, p_accion text, p_detalle text) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.plataforma_registro (usuario, nombre, accion, detalle)
    values (p_quien.usuario, p_quien.nombre, p_accion, left(coalesce(p_detalle, ''), 500))
$$;
revoke all on function interno.anotar(public.schedule_editores, text, text) from public, anon, authenticated;

-- Revisa una clave nueva y devuelve su huella, que es lo único que se guarda.
create function interno.huella(p_nueva text, p_usuario text) returns text
language plpgsql volatile security definer set search_path = '' as $$
begin
  if p_nueva is null or length(p_nueva) < 10 then raise exception 'La clave debe tener mínimo 10 caracteres'; end if;
  if octet_length(p_nueva) > 72 then raise exception 'La clave es demasiado larga (máximo 72)'; end if;
  if p_nueva <> btrim(p_nueva) or p_nueva ~ '[[:cntrl:]]' then raise exception 'La clave no puede empezar ni terminar con espacios'; end if;
  if exists (select 1 from public.schedule_editores s where s.usuario <> p_usuario and s.clave_hash = extensions.crypt(p_nueva, s.clave_hash)) then
    raise exception 'Esa clave no se puede usar: elija otra'; end if;
  return extensions.crypt(p_nueva, extensions.gen_salt('bf', 8));
end $$;
revoke all on function interno.huella(text, text) from public, anon, authenticated;

-- ¿está el objeto en el depósito, y cuánto pesa? (null = no está; -1 = está, pero sin tamaño registrado)
create function interno.objeto(p_ruta text) returns bigint language sql stable security definer set search_path = '' as $$
  select (select coalesce((o.metadata ->> 'size')::bigint, -1) from storage.objects o where o.bucket_id = 'cargas' and o.name = p_ruta limit 1)
$$;
revoke all on function interno.objeto(text) from public, anon, authenticated;

-- Las dos que consultan las políticas. Necesitan permiso de anon, pero no salen en la API porque el esquema no está publicado.
create function interno.puede_subir(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cargas c where c.ruta = p_ruta and c.estado = 'abierta' and c.vence > now())
$$;
-- Durante los 10 minutos de bajada solo sirven bajar y borrar: no listar el depósito ni firmar enlaces.
create function interno.puede_bajar(p_ruta text) returns boolean language sql stable security definer set search_path = '' as $$
  select regexp_replace(coalesce(current_setting('storage.operation', true), ''), '^storage\.', '')
           in ('object.get_authenticated', 'object.get_authenticated_info', 'object.delete', 'object.delete_many')
     and exists (select 1 from public.cargas c where c.ruta = p_ruta and c.bajar_hasta > now())
$$;
revoke all on function interno.puede_subir(text) from public, anon, authenticated;
revoke all on function interno.puede_bajar(text) from public, anon, authenticated;
grant execute on function interno.puede_subir(text) to anon;
grant execute on function interno.puede_bajar(text) to anon;

-- quién es, con el rol exigido (p_roles null = cualquiera)
create function public._usuario(p_clave text, p_roles text[]) returns public.schedule_editores
language plpgsql volatile security definer set search_path = '' as $$
declare e public.schedule_editores;
begin
  e := interno.dueno(p_clave);
  if e.usuario is null then raise exception 'Clave incorrecta'; end if;
  if p_roles is not null and not (e.rol = any (p_roles)) then raise exception 'Su usuario no tiene permiso para esto'; end if;
  return e;
end $$;
revoke all on function public._usuario(text, text[]) from public, anon, authenticated;

-- ---------- 4. El ingreso que ya usa la página publicada de Schedule ----------
-- Misma firma y mismo mensaje. Ahora solo acepta administrador y editor activos.
create or replace function public._editor(p_clave text)
returns public.schedule_editores language plpgsql security definer set search_path = '' as $$
declare e public.schedule_editores;
begin
  e := interno.dueno(p_clave);
  if e.usuario is null or e.rol not in ('administrador', 'editor') then raise exception 'Clave de edición incorrecta'; end if;
  e.admin := (e.rol = 'administrador');
  return e;
end $$;
revoke all on function public._editor(text) from public, anon, authenticated;

-- ---------- 5. Usuarios ----------
create function public.mi_usuario(p_clave text)
returns table (usuario text, nombre text, rol text, fuentes text[])
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare e public.schedule_editores;
begin
  e := public._usuario(p_clave, null);
  return query select e.usuario, e.nombre, e.rol, e.fuentes;
end $$;

-- Ingreso desde la entrada de la página: usuario y clave tienen que ser de la misma persona. Devuelve el sello con el que se arma el pase.
create function public.entrar(p_usuario text, p_clave text)
returns table (usuario text, nombre text, rol text, sello uuid)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare e public.schedule_editores;
begin
  e := interno.dueno(p_clave);
  if e.usuario is null or e.rol = 'rutina' or lower(e.usuario) <> lower(btrim(coalesce(p_usuario, ''))) then raise exception 'Clave incorrecta'; end if;
  update public.schedule_editores s set ultimo_ingreso = now() where s.usuario = e.usuario;
  perform interno.anotar(e, 'Ingreso', '');
  return query select e.usuario, e.nombre, e.rol, e.sello;
end $$;

-- ¿Sigue sirviendo el pase? Deja de servir al cambiar la clave o el perfil, o al desactivar a la persona.
create function public.pase_vigente(p_sello uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.schedule_editores s where s.sello = p_sello and s.activo and s.rol <> 'rutina')
$$;

-- Cada persona cambia su propia clave. Las demás sesiones abiertas con la anterior se cierran.
create function public.clave_cambiar(p_clave text, p_clave_nueva text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare e public.schedule_editores; v_hash text;
begin
  e := public._usuario(p_clave, array['administrador', 'editor', 'encargado', 'consulta']);
  if p_clave_nueva = p_clave then raise exception 'La clave nueva debe ser distinta de la actual'; end if;
  v_hash := interno.huella(p_clave_nueva, e.usuario);
  update public.schedule_editores s set clave_hash = v_hash, sello = gen_random_uuid(), clave_cambiada = now() where s.usuario = e.usuario;
  perform interno.anotar(e, 'Cambio de clave propia', '');
  return true;
end $$;

-- Registro de actividad: ingresos, cambios de usuarios, cargas de datos y movimientos del Schedule, de lo más reciente a lo más antiguo.
create function public.actividad_ver(p_clave text, p_limite integer default 100)
returns table (ts timestamptz, por text, accion text, detalle text)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare v_lim integer := least(greatest(coalesce(p_limite, 100), 1), 500);
begin
  perform public._usuario(p_clave, array['administrador']);
  return query
    select a.t, a.p, a.x, a.d from (
      (select r.ts as t, r.nombre as p, r.accion as x, r.detalle as d from public.plataforma_registro r order by r.ts desc limit v_lim)
      union all
      (select c.cambiada, c.por, 'Carga ' || replace(c.estado, '_', ' '), c.fuente || ' · ' || c.nombre from public.cargas c order by c.cambiada desc limit v_lim)
      union all
      (select m.ts::timestamptz, m.por::text, 'Schedule · ' || m.tipo::text, m.txt::text from public.schedule_movimientos m order by m.ts desc limit v_lim)
    ) a order by a.t desc limit v_lim;
end $$;

create function public.usuarios_lista(p_clave text)
returns table (usuario text, nombre text, rol text, fuentes text[], activo boolean, ultimo_ingreso timestamptz, clave_cambiada timestamptz)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public._usuario(p_clave, array['administrador']);
  return query select s.usuario, s.nombre, s.rol, s.fuentes, s.activo, s.ultimo_ingreso, s.clave_cambiada from public.schedule_editores s
    order by s.activo desc, s.admin desc, s.nombre;
end $$;

create function public.usuario_guardar(p_clave text, p_usuario text, p_nombre text, p_rol text, p_fuentes text[], p_activo boolean, p_clave_nueva text)
returns table (usuario text, nombre text, rol text, fuentes text[], activo boolean)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  yo public.schedule_editores; v public.schedule_editores; nuevo boolean; v_id text := btrim(coalesce(p_usuario, '')); v_nombre text; v_rol text;
  v_fuentes text[]; v_activo boolean; v_clave text := nullif(p_clave_nueva, ''); v_hash text;
begin
  yo := public._usuario(p_clave, array['administrador']);
  lock table public.schedule_editores in share row exclusive mode;   -- dos cambios a la vez no pueden dejar el sistema sin administrador
  select s.* into v from public.schedule_editores s where lower(s.usuario) = lower(v_id) order by (s.usuario = v_id) desc limit 1;
  nuevo := not found;
  if nuevo then
    v_id := lower(v_id);
    if v_id !~ '^[a-z0-9][a-z0-9._-]{1,39}$' then raise exception 'Usuario no válido: de 2 a 40 letras sin tilde, números, punto o guion'; end if;
    if v_clave is null then raise exception 'Un usuario nuevo necesita clave'; end if;
  else v_id := v.usuario; end if;
  v_nombre := btrim(coalesce(p_nombre, v.nombre, ''));
  v_rol := coalesce(p_rol, v.rol);
  v_activo := coalesce(p_activo, v.activo, true);
  if v_nombre = '' or length(v_nombre) > 80 or v_nombre ~ '[[:cntrl:]]' then raise exception 'Escriba el nombre (máximo 80 letras)'; end if;
  if v_rol is null or v_rol not in ('administrador', 'editor', 'encargado', 'consulta', 'rutina') then raise exception 'Rol no válido'; end if;
  if v_rol in ('editor', 'encargado') then
    select coalesce(array_agg(distinct x order by x), '{}') into v_fuentes from unnest(coalesce(p_fuentes, v.fuentes, '{}')) x;
    if array_position(v_fuentes, null) is not null or not (v_fuentes <@ interno.fuentes()) then raise exception 'Fuente no válida'; end if;
  else v_fuentes := '{}'; end if;   -- el administrador sube a todas; consulta y rutina, a ninguna
  if v_clave is not null then
    v_hash := interno.huella(v_clave, v_id);
  end if;
  if nuevo then
    insert into public.schedule_editores (usuario, nombre, admin, clave_hash, rol, fuentes, activo, clave_cambiada)
      values (v_id, v_nombre, v_rol = 'administrador', v_hash, v_rol, v_fuentes, v_activo, now());
    perform interno.anotar(yo, 'Usuario creado', v_id || ' · ' || v_rol);
  else
    update public.schedule_editores s set nombre = v_nombre, admin = (v_rol = 'administrador'), clave_hash = coalesce(v_hash, s.clave_hash),
      rol = v_rol, fuentes = v_fuentes, activo = v_activo,
      sello = case when v_hash is not null or v_rol <> v.rol or not v_activo then gen_random_uuid() else s.sello end,
      clave_cambiada = case when v_hash is not null then now() else s.clave_cambiada end where s.usuario = v_id;
    perform interno.anotar(yo, 'Usuario modificado', concat_ws(' · ', v_id, case when v_hash is not null then 'clave nueva' end,
      case when v_rol <> v.rol then 'perfil ' || v.rol || ' → ' || v_rol end, case when v_fuentes <> v.fuentes then 'fuentes: ' || coalesce(nullif(array_to_string(v_fuentes, ', '), ''), 'ninguna') end,
      case when v_nombre <> v.nombre then 'nombre' end, case when v_activo <> v.activo then case when v_activo then 'activado' else 'desactivado' end end));
  end if;
  if not exists (select 1 from public.schedule_editores s where s.activo and s.rol = 'administrador') then
    raise exception 'Debe quedar al menos un administrador activo'; end if;
  return query select s.usuario, s.nombre, s.rol, s.fuentes, s.activo from public.schedule_editores s where s.usuario = v_id;
end $$;

-- ---------- 6. Cargas: lo que llama la página ----------
create function public.carga_abrir(p_clave text, p_fuente text, p_nombre text, p_tamano bigint, p_corte date, p_huella text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  e public.schedule_editores; v_id uuid := gen_random_uuid(); v_nombre text := btrim(normalize(coalesce(p_nombre, ''), NFC)); v_ext text;
  v_huella text := lower(btrim(coalesce(p_huella, ''))); v_ruta text; v_hoy date := (now() at time zone 'America/Bogota')::date;
begin
  e := public._usuario(p_clave, array['administrador', 'editor', 'encargado']);
  if p_fuente is null or not (p_fuente = any (interno.fuentes())) then raise exception 'Fuente no válida'; end if;
  if e.rol <> 'administrador' and not (p_fuente = any (e.fuentes)) then raise exception 'No tiene asignada esta fuente'; end if;
  v_ext := lower(substring(v_nombre from '\.([A-Za-z]{4})$'));
  if v_ext is null or v_ext not in ('xlsx', 'xlsm', 'xlsb') then raise exception 'Solo se reciben archivos de Excel: .xlsx, .xlsm o .xlsb'; end if;
  if length(v_nombre) > 150 then raise exception 'El nombre del archivo es demasiado largo (máximo 150 letras)'; end if;
  if v_nombre ~ '[[:cntrl:]\\/:*?"<>|]' or v_nombre ~ '^[.~]'
     or v_nombre <> translate(v_nombre, U&'\200B\200C\200D\200E\200F\202A\202B\202C\202D\202E\2066\2067\2068\2069\FEFF', '') then
    raise exception 'El nombre del archivo tiene caracteres que no se permiten'; end if;
  if p_tamano is null or p_tamano < 1 then raise exception 'El archivo está vacío'; end if;
  if p_tamano > 52428800 then raise exception 'El archivo pasa de 50 MB'; end if;
  if v_huella !~ '^[0-9a-f]{64}$' then raise exception 'Falta la huella del archivo'; end if;
  if p_corte is not null and (p_corte > v_hoy + 1 or p_corte < date '2020-01-01') then raise exception 'La fecha de corte no es válida'; end if;
  if exists (select 1 from public.cargas c where c.fuente = p_fuente and c.huella = v_huella and c.estado = 'recibida') then
    raise exception 'Ese mismo archivo ya se recibió y está en espera'; end if;
  if (select count(*) from public.cargas c where c.usuario = e.usuario and c.estado = 'abierta' and c.vence > now()) >= 10 then
    raise exception 'Tiene varias cargas sin terminar: anúlelas o espere 30 minutos'; end if;
  if (select coalesce(sum(c.tamano), 0) from public.cargas c where c.estado = 'recibida' or (c.estado = 'abierta' and c.vence > now())) + p_tamano > 524288000 then
    raise exception 'El depósito está lleno: espere a que se recojan los archivos anteriores'; end if;
  -- el nombre original no entra en la ruta: queda solo en la tabla
  v_ruta := p_fuente || '/' || v_id::text || '.' || v_ext;
  insert into public.cargas (id, fuente, nombre, tamano, corte, huella, ruta, usuario, por)
    values (v_id, p_fuente, v_nombre, p_tamano, p_corte, v_huella, v_ruta, e.usuario, e.nombre);
  return jsonb_build_object('id', v_id, 'ruta', v_ruta);
end $$;

create function public.carga_cerrar(p_clave text, p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e public.schedule_editores; c public.cargas; pesa bigint;
begin
  e := public._usuario(p_clave, array['administrador', 'editor', 'encargado']);
  select x.* into c from public.cargas x where x.id = p_id for update;
  if c.id is null or (c.usuario <> e.usuario and e.rol <> 'administrador') then raise exception 'No se encontró esa carga'; end if;
  if c.estado = 'recibida' then return jsonb_build_object('id', c.id, 'estado', c.estado); end if;   -- repetir la llamada no daña
  if c.estado <> 'abierta' then raise exception 'La carga ya está %', replace(c.estado, '_', ' '); end if;
  pesa := interno.objeto(c.ruta);
  if pesa is null then raise exception 'El archivo no llegó completo: súbalo de nuevo'; end if;
  if pesa >= 0 and pesa <> c.tamano then raise exception 'El archivo llegó con otro tamaño: anule la carga y súbalo de nuevo'; end if;
  update public.cargas x set estado = 'recibida', detalle = 'En espera de que el computador la recoja', cambiada = now() where x.id = c.id;
  return jsonb_build_object('id', c.id, 'estado', 'recibida');
end $$;

create function public.carga_anular(p_clave text, p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare e public.schedule_editores; c public.cargas;
begin
  e := public._usuario(p_clave, array['administrador', 'editor', 'encargado']);
  select x.* into c from public.cargas x where x.id = p_id for update;
  if c.id is null or (c.usuario <> e.usuario and e.rol <> 'administrador') then raise exception 'No se encontró esa carga'; end if;
  if c.estado not in ('abierta', 'recibida') then raise exception 'La carga ya está %: no se puede anular', replace(c.estado, '_', ' '); end if;
  update public.cargas x set estado = 'anulada', detalle = 'Anulada por ' || e.nombre, cambiada = now() where x.id = c.id;
  return jsonb_build_object('id', c.id, 'estado', 'anulada');   -- el archivo lo borra la rutina en su siguiente pasada
end $$;

create function public.cargas_ver(p_clave text, p_fuente text default null, p_limite integer default 50)
returns table (id uuid, fuente text, nombre text, tamano bigint, corte date, por text, creada timestamptz, estado text, detalle text, mia boolean)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare e public.schedule_editores;
begin
  e := public._usuario(p_clave, array['administrador', 'editor', 'encargado', 'consulta']);
  return query
    select c.id, c.fuente, c.nombre, c.tamano, c.corte, c.por, c.creada,
           case when c.estado = 'abierta' and c.vence < now() - interval '30 minutes' then 'anulada' else c.estado end,
           case when c.estado = 'abierta' and c.vence < now() - interval '30 minutes' then 'Venció sin terminar de subirse' else c.detalle end,
           c.usuario = e.usuario
    from public.cargas c where p_fuente is null or c.fuente = p_fuente
    order by c.creada desc limit least(greatest(coalesce(p_limite, 50), 1), 200);
end $$;

-- ---------- 7. Cargas: lo que llama la rutina del computador ----------
-- Devuelve lo que espera en el depósito, lo que está en el buzón sin resultado, y los archivos que sobran en el depósito.
create function public.cargas_pendientes(p_clave text)
returns table (id uuid, fuente text, nombre text, ruta text, tamano bigint, corte date, huella text, creada timestamptz,
               estado text, detalle text, cambiada timestamptz, en_deposito boolean)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public._usuario(p_clave, array['rutina']);
  update public.cargas c set estado = 'anulada', detalle = 'Venció sin terminar de subirse', cambiada = now()
    where c.estado = 'abierta' and c.vence < now() - interval '30 minutes';
  return query
    select q.id, q.fuente, q.nombre, q.ruta, q.tamano, q.corte, q.huella, q.creada, q.estado, q.detalle, q.cambiada, q.hay
    from (select c.*, interno.objeto(c.ruta) is not null as hay from public.cargas c where c.estado <> 'abierta') q
    where q.estado = 'recibida' or q.hay or (q.estado = 'en_buzon' and q.creada > now() - interval '120 days')
    order by q.creada;
end $$;

create function public.carga_bajar(p_clave text, p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c public.cargas;
begin
  perform public._usuario(p_clave, array['rutina']);
  update public.cargas x set bajar_hasta = now() + interval '10 minutes' where x.id = p_id and x.estado <> 'abierta' returning x.* into c;
  if c.id is null then raise exception 'No se encontró esa carga'; end if;
  return jsonb_build_object('id', c.id, 'ruta', c.ruta, 'estado', c.estado);
end $$;

create function public.carga_resultado(p_clave text, p_id uuid, p_estado text, p_detalle text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c public.cargas;
begin
  perform public._usuario(p_clave, array['rutina']);
  if p_estado is null or p_estado not in ('en_buzon', 'publicada', 'rechazada') then raise exception 'Estado no válido'; end if;
  select x.* into c from public.cargas x where x.id = p_id for update;
  if c.id is null then raise exception 'No se encontró esa carga'; end if;
  if not (c.estado = p_estado or (c.estado = 'recibida' and p_estado in ('en_buzon', 'rechazada')) or (c.estado = 'en_buzon')) then
    raise exception 'La carga ya está %', replace(c.estado, '_', ' '); end if;
  update public.cargas x set estado = p_estado, detalle = left(coalesce(p_detalle, ''), 500),
    cambiada = case when x.estado = p_estado then x.cambiada else now() end where x.id = c.id;
  return jsonb_build_object('id', c.id, 'estado', p_estado);
end $$;

-- ---------- 8. Permisos: solo anon, y solo a las que se llaman desde afuera ----------
revoke all on function public.mi_usuario(text) from public, anon, authenticated;
revoke all on function public.usuarios_lista(text) from public, anon, authenticated;
revoke all on function public.entrar(text, text) from public, anon, authenticated;
revoke all on function public.pase_vigente(uuid) from public, anon, authenticated;
revoke all on function public.clave_cambiar(text, text) from public, anon, authenticated;
revoke all on function public.actividad_ver(text, integer) from public, anon, authenticated;
revoke all on function public.usuario_guardar(text, text, text, text, text[], boolean, text) from public, anon, authenticated;
revoke all on function public.carga_abrir(text, text, text, bigint, date, text) from public, anon, authenticated;
revoke all on function public.carga_cerrar(text, uuid) from public, anon, authenticated;
revoke all on function public.carga_anular(text, uuid) from public, anon, authenticated;
revoke all on function public.cargas_ver(text, text, integer) from public, anon, authenticated;
revoke all on function public.cargas_pendientes(text) from public, anon, authenticated;
revoke all on function public.carga_bajar(text, uuid) from public, anon, authenticated;
revoke all on function public.carga_resultado(text, uuid, text, text) from public, anon, authenticated;
grant execute on function public.mi_usuario(text) to anon;
grant execute on function public.usuarios_lista(text) to anon;
grant execute on function public.entrar(text, text) to anon;
grant execute on function public.pase_vigente(uuid) to anon;
grant execute on function public.clave_cambiar(text, text) to anon;
grant execute on function public.actividad_ver(text, integer) to anon;
grant execute on function public.usuario_guardar(text, text, text, text, text[], boolean, text) to anon;
grant execute on function public.carga_abrir(text, text, text, bigint, date, text) to anon;
grant execute on function public.carga_cerrar(text, uuid) to anon;
grant execute on function public.carga_anular(text, uuid) to anon;
grant execute on function public.cargas_ver(text, text, integer) to anon;
grant execute on function public.cargas_pendientes(text) to anon;
grant execute on function public.carga_bajar(text, uuid) to anon;
grant execute on function public.carga_resultado(text, uuid, text, text) to anon;

-- ---------- 9. Depósito privado y sus políticas ----------
insert into storage.buckets (id, name, public) values ('cargas', 'cargas', false) on conflict (id) do update set public = false;
do $$   -- límite de 50 MB del depósito; si esta versión de Storage no deja ponerlo por SQL, se sigue y la consulta final lo avisa
begin
  execute 'update storage.buckets set file_size_limit = 52428800 where id = ''cargas''';
exception when others then raise notice 'Ponga a mano el límite de 50 MB del depósito cargas (Storage > cargas > Edit bucket)';
end $$;

-- Subir: solo la ruta exacta de una carga abierta y vigente. No hay política de UPDATE: no se puede sobrescribir.
create policy "cargas: subir lo abierto" on storage.objects for insert to anon
  with check (bucket_id = 'cargas' and interno.puede_subir(name));
-- Bajar y borrar: solo la ruta que la rutina abrió, y por 10 minutos.
create policy "cargas: bajar lo autorizado" on storage.objects for select to anon
  using (bucket_id = 'cargas' and interno.puede_bajar(name));
create policy "cargas: borrar lo autorizado" on storage.objects for delete to anon
  using (bucket_id = 'cargas' and interno.puede_bajar(name));

notify pgrst, 'reload schema';
commit;

-- ---------- 10. Comprobación (no muestra claves). Todo debe decir «bien» ----------
select orden, que, resultado from (
  select 1 as orden, 'Funciones para la página y la rutina (14)' as que,
    case when count(*) = 14 and bool_and(p.prosecdef and has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute'))
      then 'bien' else 'REVISAR: ' || count(*) end as resultado
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('mi_usuario', 'usuarios_lista', 'usuario_guardar', 'entrar', 'pase_vigente', 'clave_cambiar', 'actividad_ver', 'carga_abrir',
    'carga_cerrar', 'carga_anular', 'cargas_ver', 'cargas_pendientes', 'carga_bajar', 'carga_resultado')
  union all
  select 2, 'Funciones internas cerradas', case when count(*) = 7 and not bool_or(has_function_privilege('anon', p.oid, 'execute')) then 'bien' else 'REVISAR' end
  from pg_proc p where (p.pronamespace = 'public'::regnamespace and p.proname in ('_usuario', '_editor'))
    or (p.pronamespace = 'interno'::regnamespace and p.proname in ('dueno', 'fuentes', 'objeto', 'anotar', 'huella'))
  union all
  select 3, 'Funciones del Schedule publicado', case when to_regprocedure('public.quien_soy(text)') is not null
    and to_regprocedure('public.registrar_movimiento(text,text,text,text,jsonb)') is not null
    and to_regprocedure('public.borrar_movimientos(text,bigint[])') is not null then 'bien' else 'REVISAR' end
  union all
  select 4, 'Tablas cerradas a la lectura directa', case when bool_and(c.relrowsecurity)
      and not bool_or(has_table_privilege('anon', c.oid, 'select')) and not exists (select 1 from pg_policies p where p.schemaname = 'public'
      and p.tablename in ('cargas', 'schedule_editores', 'plataforma_registro')) then 'bien' else 'REVISAR' end
  from pg_class c where c.oid in ('public.cargas'::regclass, 'public.schedule_editores'::regclass, 'public.plataforma_registro'::regclass)
  union all
  select 5, 'Depósito privado', case when count(*) = 1 and not bool_or(b.public) then 'bien' else 'REVISAR' end from storage.buckets b where b.id = 'cargas'
  union all
  select 6, 'Límite de 50 MB del depósito', case when bool_or(to_jsonb(b) ->> 'file_size_limit' = '52428800') then 'bien'
    else 'REVISAR: póngalo a mano en Storage > cargas > Edit bucket' end from storage.buckets b where b.id = 'cargas'
  union all
  select 7, 'Políticas del depósito (3)', case when count(*) = 3 then 'bien' else 'REVISAR: ' || count(*) end
  from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname like 'cargas: %'
  union all
  select 8, 'Otras políticas que podrían abrir este depósito', case when count(*) = 0 then 'bien' else 'REVISAR: ' || string_agg(p.policyname::text, ', ') end
  from pg_policies p where p.schemaname = 'storage' and p.tablename = 'objects' and p.policyname not like 'cargas: %'
    and coalesce(p.qual, '') || coalesce(p.with_check, '') not like '%bucket_id%'
  union all
  select 9, 'Quien corre este archivo puede leer el depósito', case when r.rolbypassrls or r.rolsuper then 'bien' else 'REVISAR' end from pg_roles r where r.rolname = current_user
  union all
  select 10, 'Usuario ' || s.usuario, s.rol || case when s.activo then '' else ' (inactivo)' end from public.schedule_editores s
) t order by orden, que;

/* ---------- CÓMO VOLVER ATRÁS ----------
   La página publicada de Schedule sigue funcionando igual con lo de arriba, así que casi nunca hará falta.
   Primero desactive o cambie de rol a quien no deba editar el Schedule: el _editor de antes acepta CUALQUIER clave de la tabla.
   El bloque se detiene solo si todavía hay alguien así. No borra usuarios, claves, movimientos ni el historial de cargas.
   El depósito `cargas` se borra a mano en Storage (vaciar y eliminar).

begin;
do $x$ begin
  if exists (select 1 from public.schedule_editores where not activo or rol not in ('administrador', 'editor')) then
    raise exception 'Hay usuarios inactivos o sin permiso de edición: con el _editor de antes podrían editar. Quítelos primero de schedule_editores'; end if;
end $x$;
drop policy if exists "cargas: subir lo abierto" on storage.objects;
drop policy if exists "cargas: bajar lo autorizado" on storage.objects;
drop policy if exists "cargas: borrar lo autorizado" on storage.objects;
create or replace function public._editor(p_clave text)
returns public.schedule_editores language plpgsql security definer set search_path = public, extensions as $f$
declare e public.schedule_editores;
begin
  select * into e from schedule_editores where clave_hash = crypt(coalesce(p_clave,''), clave_hash) limit 1;
  if e.usuario is null then raise exception 'Clave de edición incorrecta'; end if;
  return e;
end $f$;
revoke all on function public._editor(text) from public, anon, authenticated;
drop function if exists public.entrar(text, text), public.pase_vigente(uuid), public.clave_cambiar(text, text), public.actividad_ver(text, integer),
  public.mi_usuario(text), public.usuarios_lista(text), public.usuario_guardar(text, text, text, text, text[], boolean, text),
  public.carga_abrir(text, text, text, bigint, date, text), public.carga_cerrar(text, uuid), public.carga_anular(text, uuid),
  public.cargas_ver(text, text, integer), public.cargas_pendientes(text), public.carga_bajar(text, uuid),
  public.carga_resultado(text, uuid, text, text), public._usuario(text, text[]);
drop schema if exists interno cascade;
notify pgrst, 'reload schema';
commit;
-- Las columnas nuevas (rol, fuentes, activo, sello, ultimo_ingreso, clave_cambiada) y las tablas cargas y plataforma_registro no estorban y se pueden dejar.
*/
