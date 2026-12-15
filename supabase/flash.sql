-- « Flash » : une photo surprise par personne et par jour, à une heure différente pour chacun.
-- Remplacer __FAMILY_CODE__ n'est pas nécessaire ici ; remplacer __PROJECT_REF__ et __CRON_SECRET__ avant d'exécuter
-- (ne pas committer les vraies valeurs).

-- Abonnements aux notifications (un par téléphone)
create table if not exists public.londres_push (
  endpoint text primary key,
  member_id text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);
alter table public.londres_push enable row level security;
drop policy if exists londres_famille on public.londres_push;
create policy londres_famille on public.londres_push for all to anon using (public.londres_ok()) with check (public.londres_ok());
grant select, insert, update, delete on public.londres_push to anon;

-- Planning des Flash (l'heure reste secrète tant que la notification n'est pas partie)
create table if not exists public.londres_reals (
  id uuid primary key default gen_random_uuid(),
  member_id text not null,
  day date not null,
  at timestamptz not null,
  sent_at timestamptz,
  answered_at timestamptz,
  photo_url text,
  unique (member_id, day)
);
alter table public.londres_reals enable row level security;
drop policy if exists londres_lecture on public.londres_reals;
drop policy if exists londres_reponse on public.londres_reals;
create policy londres_lecture on public.londres_reals for select to anon using (public.londres_ok() and sent_at is not null);
create policy londres_reponse on public.londres_reals for update to anon using (public.londres_ok() and sent_at is not null) with check (public.londres_ok());
grant select on public.londres_reals to anon;
grant update (answered_at, photo_url) on public.londres_reals to anon;

-- Tirage au sort des heures : entre 9h30 et 21h (heure de Londres), au moins 40 min d'écart entre deux personnes.
-- Vendredi 18 : à partir de midi (arrivée de Simon et Léa). Lundi 21 : le matin seulement (départ).
create or replace function public.londres_plan_reals() returns void language plpgsql as $$
declare
  d date; m text; t timestamptz; lo time; hi time; tries int;
begin
  foreach d in array array['2026-12-18','2026-12-19','2026-12-20','2026-12-21']::date[] loop
    lo := case when d = '2026-12-18' then '12:00' else '09:30' end;
    hi := case when d = '2026-12-21' then '12:00' else '21:00' end;
    foreach m in array array['simon','lea','marc','francoise'] loop
      continue when exists (select 1 from public.londres_reals where member_id = m and day = d);
      tries := 0;
      loop
        t := ((d + lo + (random() * (hi - lo))) at time zone 'Europe/London');
        tries := tries + 1;
        exit when tries > 200 or not exists (
          select 1 from public.londres_reals where day = d and abs(extract(epoch from (at - t))) < 40 * 60);
      end loop;
      insert into public.londres_reals (member_id, day, at) values (m, d, date_trunc('minute', t));
    end loop;
  end loop;
end $$;
revoke all on function public.londres_plan_reals() from public, anon, authenticated;
select public.londres_plan_reals();

-- Toutes les minutes du 18 au 21 décembre, de 9h à 21h59 (heure de Londres = UTC en hiver) : on envoie ce qui est dû.
create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.unschedule('londres-flash') where exists (select 1 from cron.job where jobname = 'londres-flash');
select cron.schedule('londres-flash', '* 9-21 18-21 12 *', $cron$
  select net.http_post(
    url := 'https://__PROJECT_REF__.supabase.co/functions/v1/londres-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '__CRON_SECRET__'),
    body := '{}'::jsonb)
$cron$);
