-- Fetch & update log: also log the Host tab's newer actions: Add a score (manual), Add new players (players),
-- Change a player's class / Change starting class (setclass) and the Week Maker's Rate / comment (ssl).
-- Run once in the Supabase SQL editor (after host_runs.sql and host_runs_correct.sql).
alter table public.host_runs drop constraint if exists host_runs_action_check;
alter table public.host_runs add constraint host_runs_action_check check (action in ('fetch','add','update','rescan','correct','manual','players','setclass','ssl'));
notify pgrst, 'reload schema';
