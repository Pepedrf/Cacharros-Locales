-- =====================================================================
--  RONDAS · Esquema de base de datos para Supabase
--  Pega este archivo entero en Supabase → SQL Editor → New query → Run
--
--  ⚠️  ANTES DE EJECUTAR: cambia el código de invitación.
--      Busca  CAMBIA-ESTE-CODIGO  (aparece una sola vez, más abajo)
--      y pon el código que vais a usar los 13 para registraros.
-- =====================================================================

-- ---------- Perfiles ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text unique not null check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url   text,
  bio          text not null default '' check (char_length(bio) <= 160),
  created_at   timestamptz not null default now()
);

-- ---------- Consumiciones ----------
create table if not exists public.drinks (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  type        text not null check (type in ('cerveza','copa','vino','coctel','chupito','otro')),
  name        text not null check (char_length(name) between 1 and 80),
  place       text check (char_length(place) <= 80),
  price       numeric(7,2) check (price >= 0),
  quantity    int not null default 1 check (quantity between 1 and 50),
  rating      smallint not null check (rating between 1 and 10),
  note        text check (char_length(note) <= 1000),
  photo_url   text,
  thumb_url   text,
  photo_path  text,
  lat         double precision check (lat between -90 and 90),
  lng         double precision check (lng between -180 and 180),
  drunk_at    timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
-- Ubicación del sitio (añadido después: seguro de ejecutar en una base ya creada)
alter table public.drinks add column if not exists lat double precision check (lat between -90 and 90);
alter table public.drinks add column if not exists lng double precision check (lng between -180 and 180);
create index if not exists drinks_created_idx on public.drinks (created_at desc);
create index if not exists drinks_user_drunk_idx on public.drinks (user_id, drunk_at desc);

-- ---------- Brindis (likes) ----------
create table if not exists public.likes (
  drink_id   bigint not null references public.drinks(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (drink_id, user_id)
);

-- ---------- Comentarios ----------
create table if not exists public.comments (
  id         bigint generated always as identity primary key,
  drink_id   bigint not null references public.drinks(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists comments_drink_idx on public.comments (drink_id, created_at);

-- ---------- Permisos ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.drinks, public.likes, public.comments to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- Seguridad por filas (RLS) ----------
-- Solo los usuarios registrados (la peña) pueden ver nada. Cada uno solo edita lo suyo.
alter table public.profiles enable row level security;
alter table public.drinks   enable row level security;
alter table public.likes    enable row level security;
alter table public.comments enable row level security;

drop policy if exists "profiles_read"   on public.profiles;
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_read"   on public.profiles for select to authenticated using (true);
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "drinks_read"   on public.drinks;
drop policy if exists "drinks_insert" on public.drinks;
drop policy if exists "drinks_update" on public.drinks;
drop policy if exists "drinks_delete" on public.drinks;
create policy "drinks_read"   on public.drinks for select to authenticated using (true);
create policy "drinks_insert" on public.drinks for insert to authenticated with check (user_id = auth.uid());
create policy "drinks_update" on public.drinks for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "drinks_delete" on public.drinks for delete to authenticated using (user_id = auth.uid());

drop policy if exists "likes_read"   on public.likes;
drop policy if exists "likes_insert" on public.likes;
drop policy if exists "likes_delete" on public.likes;
create policy "likes_read"   on public.likes for select to authenticated using (true);
create policy "likes_insert" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes_delete" on public.likes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "comments_read"   on public.comments;
drop policy if exists "comments_insert" on public.comments;
drop policy if exists "comments_delete" on public.comments;
create policy "comments_read"   on public.comments for select to authenticated using (true);
create policy "comments_insert" on public.comments for insert to authenticated with check (user_id = auth.uid());
create policy "comments_delete" on public.comments for delete to authenticated using (user_id = auth.uid());

-- ---------- Alta de usuarios (con código de invitación) ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- 👇👇👇  CAMBIA AQUÍ EL CÓDIGO DE INVITACIÓN  👇👇👇
  if coalesce(new.raw_user_meta_data->>'invite', '') <> 'CAMBIA-ESTE-CODIGO' then
    raise exception 'INVITE_INVALID';
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data->>'username'),
    coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), new.raw_user_meta_data->>'username')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Comprobar si un nombre de usuario está libre (se usa en el registro)
create or replace function public.username_available(u text)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select not exists (select 1 from public.profiles where username = lower(u));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- ---------- Fotos (Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "photos_read"   on storage.objects;
drop policy if exists "photos_insert" on storage.objects;
drop policy if exists "photos_update" on storage.objects;
drop policy if exists "photos_delete" on storage.objects;
create policy "photos_read" on storage.objects for select
  using (bucket_id = 'photos');
create policy "photos_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos_update" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Listo 🍻

-- =====================================================================
--  RONDAS DE BARES (modo tipo Strava) · seguro de ejecutar varias veces
-- =====================================================================
create table if not exists public.outings (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,
  path        jsonb not null default '[]'::jsonb,   -- [[lat, lng, epoch_seg], ...]
  distance_m  integer not null default 0 check (distance_m >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists outings_user_idx  on public.outings (user_id, started_at desc);
create index if not exists outings_ended_idx on public.outings (ended_at desc);

alter table public.drinks add column if not exists outing_id bigint references public.outings(id) on delete set null;
create index if not exists drinks_outing_idx on public.drinks (outing_id);
-- El nombre de la bebida ya no se pide (la foto lo dice todo)
alter table public.drinks alter column name drop not null;

grant select, insert, update, delete on public.outings to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter table public.outings enable row level security;
drop policy if exists "outings_read"   on public.outings;
drop policy if exists "outings_insert" on public.outings;
drop policy if exists "outings_update" on public.outings;
drop policy if exists "outings_delete" on public.outings;
create policy "outings_read"   on public.outings for select to authenticated using (true);
create policy "outings_insert" on public.outings for insert to authenticated with check (user_id = auth.uid());
create policy "outings_update" on public.outings for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "outings_delete" on public.outings for delete to authenticated using (user_id = auth.uid());
notify pgrst, 'reload schema';

-- =====================================================================
--  SITIOS UNIFICADOS · LOGROS · EVENTOS · PANEL DE ADMIN  (seguro de ejecutar varias veces)
-- =====================================================================
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists showcase jsonb not null default '[]'::jsonb
  check (jsonb_typeof(showcase) = 'array' and jsonb_array_length(showcase) <= 5);

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = '' stable as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
grant execute on function public.is_admin() to authenticated;

-- Nadie puede hacerse admin a sí mismo desde la app
create or replace function public.protect_admin_flag() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_admin is distinct from old.is_admin and auth.uid() is not null and not public.is_admin() then
    new.is_admin := old.is_admin;
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_admin on public.profiles;
create trigger profiles_protect_admin before update on public.profiles
  for each row execute function public.protect_admin_flag();

-- Nombre normalizado (sin tildes, minúsculas, espacios simples)
create or replace function public.norm_place(t text) returns text
language sql immutable set search_path = '' as $$
  select trim(regexp_replace(lower(translate(coalesce(t, ''),
    'ÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑÇáàäâéèëêíìïîóòöôúùüûñç',
    'AAAAEEEEIIIIOOOOUUUUNCaaaaeeeeiiiioooouuuunc')), '\s+', ' ', 'g'));
$$;

-- ---------- Sitios (cada bar existe una sola vez) ----------
create table if not exists public.places (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 80),
  lat         double precision check (lat between -90 and 90),
  lng         double precision check (lng between -180 and 180),
  country     text,
  aliases     text[] not null default '{}',
  created_by  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table public.drinks add column if not exists place_id bigint references public.places(id) on delete set null;
create index if not exists drinks_place_idx on public.drinks (place_id);

-- Rellenar con lo que ya hay (una vez): un sitio por nombre distinto
do $$ begin
  if not exists (select 1 from public.places) then
    insert into public.places (name, lat, lng, country, created_by, created_at)
    select mode() within group (order by place), avg(lat), avg(lng),
           case when avg(lat) is not null then 'ES' end,
           (array_agg(user_id order by drunk_at))[1], min(drunk_at)
    from public.drinks where place is not null and trim(place) <> ''
    group by public.norm_place(place);
  end if;
  update public.drinks d set place_id = p.id, place = p.name from public.places p
   where d.place_id is null and d.place is not null and public.norm_place(d.place) = public.norm_place(p.name);
end $$;

-- ---------- Avisos de "Esto está repetido" ----------
create table if not exists public.place_reports (
  id          bigint generated always as identity primary key,
  place_id    bigint not null references public.places(id) on delete cascade,
  target_id   bigint not null references public.places(id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  status      text not null default 'open' check (status in ('open','done','rejected')),
  created_at  timestamptz not null default now()
);

-- ---------- Logros que da el admin (Santificado) ----------
create table if not exists public.awards (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  key         text not null check (char_length(key) between 1 and 40),
  granted_at  timestamptz not null default now(),
  primary key (user_id, key)
);

-- ---------- Ajustes generales (premio del evento, sitio del Escorpión…) ----------
create table if not exists public.settings (
  key         text primary key,
  value       jsonb,
  updated_at  timestamptz not null default now()
);

grant select, insert, update, delete on public.places, public.place_reports, public.awards, public.settings to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter table public.places        enable row level security;
alter table public.place_reports enable row level security;
alter table public.awards        enable row level security;
alter table public.settings      enable row level security;

drop policy if exists "places_read"   on public.places;
drop policy if exists "places_insert" on public.places;
drop policy if exists "places_admin"  on public.places;
drop policy if exists "places_admin_d" on public.places;
create policy "places_read"    on public.places for select to authenticated using (true);
create policy "places_insert"  on public.places for insert to authenticated with check (created_by = auth.uid());
create policy "places_admin"   on public.places for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "places_admin_d" on public.places for delete to authenticated using (public.is_admin());

drop policy if exists "reports_read"   on public.place_reports;
drop policy if exists "reports_insert" on public.place_reports;
drop policy if exists "reports_admin"  on public.place_reports;
drop policy if exists "reports_admin_d" on public.place_reports;
create policy "reports_read"    on public.place_reports for select to authenticated using (true);
create policy "reports_insert"  on public.place_reports for insert to authenticated with check (user_id = auth.uid());
create policy "reports_admin"   on public.place_reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "reports_admin_d" on public.place_reports for delete to authenticated using (public.is_admin());

drop policy if exists "awards_read"  on public.awards;
drop policy if exists "awards_ins"   on public.awards;
drop policy if exists "awards_del"   on public.awards;
create policy "awards_read" on public.awards for select to authenticated using (true);
create policy "awards_ins"  on public.awards for insert to authenticated with check (public.is_admin());
create policy "awards_del"  on public.awards for delete to authenticated using (public.is_admin());

drop policy if exists "settings_read" on public.settings;
drop policy if exists "settings_ins"  on public.settings;
drop policy if exists "settings_upd"  on public.settings;
drop policy if exists "settings_del"  on public.settings;
create policy "settings_read" on public.settings for select to authenticated using (true);
create policy "settings_ins"  on public.settings for insert to authenticated with check (public.is_admin());
create policy "settings_upd"  on public.settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings_del"  on public.settings for delete to authenticated using (public.is_admin());

-- ---------- Unificar y renombrar (solo admin) ----------
create or replace function public.merge_places(target bigint, sources bigint[]) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.places;
begin
  if not public.is_admin() then raise exception 'Solo el admin puede unificar sitios'; end if;
  select * into t from public.places where id = target;
  if t.id is null then raise exception 'Sitio no encontrado'; end if;
  sources := array_remove(sources, target);
  update public.places p set
    aliases = (select coalesce(array_agg(distinct a), '{}') from (
        select unnest(t.aliases) a
        union select name from public.places where id = any(sources)
        union select unnest(aliases) from public.places where id = any(sources)) x
      where public.norm_place(a) <> public.norm_place(t.name)),
    lat = coalesce(p.lat, (select avg(lat) from public.places where id = any(sources))),
    lng = coalesce(p.lng, (select avg(lng) from public.places where id = any(sources))),
    country = coalesce(p.country, (select max(country) from public.places where id = any(sources)))
  where p.id = target;
  update public.drinks set place_id = target, place = t.name where place_id = any(sources);
  delete from public.places where id = any(sources);
end $$;

create or replace function public.rename_place(pid bigint, new_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare old text;
begin
  if not public.is_admin() then raise exception 'Solo el admin puede renombrar sitios'; end if;
  new_name := trim(new_name);
  if char_length(new_name) not between 1 and 80 then raise exception 'Nombre no válido'; end if;
  select name into old from public.places where id = pid;
  if old is null then raise exception 'Sitio no encontrado'; end if;
  update public.places set name = new_name,
    aliases = (select coalesce(array_agg(distinct a), '{}') from (select unnest(aliases) a union select old) x
               where public.norm_place(a) <> public.norm_place(new_name))
  where id = pid;
  update public.drinks set place = new_name where place_id = pid;
end $$;
grant execute on function public.merge_places(bigint, bigint[]) to authenticated;
grant execute on function public.rename_place(bigint, text) to authenticated;
notify pgrst, 'reload schema';

-- Tamaño de la cerveza (quinto, tercio, pinta, litro)
alter table public.drinks add column if not exists size text check (size in ('quinto','tercio','pinta','litro'));
