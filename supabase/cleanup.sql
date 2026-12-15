-- Supprime tout ce que l'app « Londres » a créé dans le projet Supabase.
-- (Vider d'abord l'espace de stockage « londres-photos » depuis le tableau de bord.)
drop table if exists public.londres_members, public.londres_messages, public.londres_photos, public.londres_days, public.londres_tickets;
drop function if exists public.londres_ok();
drop policy if exists londres_photos_upload on storage.objects;
delete from storage.buckets where id = 'londres-photos';
-- Flash (notifications photo)
select cron.unschedule('londres-flash') where exists (select 1 from cron.job where jobname = 'londres-flash');
drop function if exists public.londres_plan_reals();
drop table if exists public.londres_push, public.londres_reals;
-- + supprimer la fonction « londres-push » dans Edge Functions
