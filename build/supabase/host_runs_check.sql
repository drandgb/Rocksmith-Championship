-- Fetch & update log: also log "Check scores against the Score Assistant" (check). The script and the website
-- already try to save these runs, but the database refused them because check wasn't on the list. Run once in the
-- Supabase SQL editor.
alter table public.host_runs drop constraint if exists host_runs_action_check;
alter table public.host_runs add constraint host_runs_action_check check (action in ('fetch','add','update','rescan','correct','manual','players','setclass','ssl','check'));

notify pgrst, 'reload schema';
