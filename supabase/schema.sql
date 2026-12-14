-- Base de données de l'app « Londres » (Supabase)
-- Toutes les tables commencent par londres_ pour rester isolées du reste du projet.
-- Remplacer __FAMILY_CODE__ par le code famille avant d'exécuter (ne pas le committer).
-- Pour tout supprimer après le voyage : voir supabase/cleanup.sql

-- Le code famille est envoyé par l'app dans l'en-tête HTTP « x-famille »
create or replace function public.londres_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(current_setting('request.headers', true)::json->>'x-famille', '') = '__FAMILY_CODE__'
$$;
grant execute on function public.londres_ok() to anon;

create table if not exists public.londres_members (
  id text primary key,
  name text not null,
  avatar text,
  updated_at timestamptz default now()
);

create table if not exists public.londres_messages (
  id uuid primary key,
  author text not null,
  body text,
  photo_url text,
  created_at timestamptz default now()
);

create table if not exists public.londres_photos (
  id uuid primary key,
  author text not null,
  day date not null,
  url text not null,
  lat double precision,
  lng double precision,
  caption text,
  taken_at timestamptz default now(),
  created_at timestamptz default now()
);
create index if not exists londres_photos_day on public.londres_photos(day);

create table if not exists public.londres_days (
  author text not null,
  day date not null,
  points jsonb,
  distance_m integer,
  walk_m integer,
  steps integer,
  visited jsonb,
  updated_at timestamptz default now(),
  primary key (author, day)
);

create table if not exists public.londres_tickets (
  event_id text not null,
  member_id text not null,
  type text not null,          -- 'qr' ou 'image'
  value text not null,         -- texte du QR code ou URL de l'image
  label text,
  primary key (event_id, member_id)
);

alter table public.londres_members  enable row level security;
alter table public.londres_messages enable row level security;
alter table public.londres_photos   enable row level security;
alter table public.londres_days     enable row level security;
alter table public.londres_tickets  enable row level security;

drop policy if exists londres_famille on public.londres_members;
drop policy if exists londres_famille on public.londres_messages;
drop policy if exists londres_famille on public.londres_photos;
drop policy if exists londres_famille on public.londres_days;
drop policy if exists londres_lecture on public.londres_tickets;
create policy londres_famille on public.londres_members  for all to anon using (public.londres_ok()) with check (public.londres_ok());
create policy londres_famille on public.londres_messages for all to anon using (public.londres_ok()) with check (public.londres_ok());
create policy londres_famille on public.londres_photos   for all to anon using (public.londres_ok()) with check (public.londres_ok());
create policy londres_famille on public.londres_days     for all to anon using (public.londres_ok()) with check (public.londres_ok());
create policy londres_lecture on public.londres_tickets  for select to anon using (public.londres_ok());

grant select, insert, update, delete on public.londres_members, public.londres_messages, public.londres_photos, public.londres_days to anon;
grant select on public.londres_tickets to anon;

-- Photos : espace de stockage public (noms aléatoires, non listables)
insert into storage.buckets (id, name, public) values ('londres-photos', 'londres-photos', true)
on conflict (id) do nothing;
drop policy if exists londres_photos_upload on storage.objects;
create policy londres_photos_upload on storage.objects for insert to anon with check (bucket_id = 'londres-photos');
