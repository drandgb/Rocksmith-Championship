-- Security tightening (December 2026). Run once in the Supabase SQL editor, after all the other files.
--   1. The owner's claim can't be changed or removed by anyone else; an admin's claim only by the owner.
--   2. A host can change the forum post and scoreboard sheet only for a week they host, and the week close countdown only
--      for the week before the one they host. Admins can still do all of it. (Ratings for other players are unchanged: the
--      Host tab's "Add ratings for a player" works for any week.)
--   3. Size limits on what players can save, and a cap on how many log rows one login can add in an hour.
-- Safe to run again.

-- ---------- 1. Claims of the owner and of admins ----------
-- Checked on every change to a claim, including the ones made by remove_claim. A player deleting their own login,
-- and changes made in the SQL editor (no login), are let through.
create or replace function public.claims_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare target uuid := old.user_id; caller uuid := auth.uid();
begin
  if caller is null or caller = target then return coalesce(new, old); end if;
  if exists (select 1 from admins where user_id = target and owner) then
    raise exception 'The owner''s claim can''t be changed or removed.';
  end if;
  if exists (select 1 from admins where user_id = target)
     and not exists (select 1 from admins where user_id = caller and owner) then
    raise exception 'Only the owner can change or remove an admin''s claim (%).', old.player;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists claims_guard on public.claims;
create trigger claims_guard before update or delete on public.claims for each row execute function public.claims_guard();

-- ---------- 2. Each week's host ----------
-- The week's host from the Schedule tab. The website fills this in when an admin opens it (from the scoreboard data);
-- a week that isn't in it yet goes by the website sign-up.
create table if not exists public.week_hosts (
  week       int primary key,
  player     text not null check (char_length(player) between 1 and 60),
  updated_at timestamptz not null default now()
);
alter table public.week_hosts enable row level security;
drop policy if exists wh_read on public.week_hosts;
drop policy if exists wh_write on public.week_hosts;
create policy wh_read  on public.week_hosts for select to authenticated using (true);
create policy wh_write on public.week_hosts for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.week_hosts to authenticated;

-- does the logged-in player host week w? (the Schedule tab's host first, else the website sign-up)
create or replace function public.host_of(w int) returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_player() is not null and lower(public.my_player()) = lower(coalesce(
    (select player from week_hosts where week = w),
    (select player from host_signups where week = w), ''))
$$;
grant execute on function public.host_of(int) to authenticated;

-- forum post and scoreboard sheet: that week's host
drop policy if exists wp_insert on public.week_posts;
drop policy if exists wp_update on public.week_posts;
drop policy if exists wp_delete on public.week_posts;
create policy wp_insert on public.week_posts for insert to authenticated with check (public.is_admin() or public.host_of(week));
create policy wp_update on public.week_posts for update to authenticated using (public.is_admin() or public.host_of(week)) with check (public.is_admin() or public.host_of(week));
create policy wp_delete on public.week_posts for delete to authenticated using (public.is_admin() or public.host_of(week));
drop policy if exists ws_insert on public.week_sheets;
drop policy if exists ws_update on public.week_sheets;
drop policy if exists ws_delete on public.week_sheets;
create policy ws_insert on public.week_sheets for insert to authenticated with check (public.is_admin() or public.host_of(week));
create policy ws_update on public.week_sheets for update to authenticated using (public.is_admin() or public.host_of(week)) with check (public.is_admin() or public.host_of(week));
create policy ws_delete on public.week_sheets for delete to authenticated using (public.is_admin() or public.host_of(week));

-- week close countdown: the next week's host decides when this week closes
drop policy if exists wc_insert on public.week_close;
drop policy if exists wc_update on public.week_close;
drop policy if exists wc_delete on public.week_close;
create policy wc_insert on public.week_close for insert to authenticated with check (public.is_admin() or public.host_of(week + 1));
create policy wc_update on public.week_close for update to authenticated using (public.is_admin() or public.host_of(week + 1)) with check (public.is_admin() or public.host_of(week + 1));
create policy wc_delete on public.week_close for delete to authenticated using (public.is_admin() or public.host_of(week + 1));

-- a website sign-up can't take a week the Schedule tab gives to someone else
drop policy if exists hs_insert on public.host_signups;
create policy hs_insert on public.host_signups for insert to authenticated
  with check (user_id = auth.uid() and (player = public.my_player() or public.is_admin())
    and (public.is_admin() or not exists (select 1 from public.week_hosts h where h.week = host_signups.week and lower(h.player) <> lower(host_signups.player))));

-- ---------- 3. Size limits ----------
-- "not valid": checked on every new or changed row, without failing on rows already saved
do $$
declare c record;
begin
  for c in select * from (values
    ('claims',         'player',     'char_length(player) between 1 and 60'),
    ('votes',          'player',     'char_length(player) <= 60'),
    ('votes',          'song',       'char_length(song) <= 300'),
    ('host_signups',   'player',     'char_length(player) <= 60'),
    ('song_tags',      'song',       'char_length(song) <= 300'),
    ('song_tags',      'player',     'char_length(player) <= 60'),
    ('tag_log',        'song',       'char_length(song) <= 300'),
    ('tag_log',        'tag',        'char_length(tag) <= 40'),
    ('tag_log',        'player',     'char_length(player) <= 60'),
    ('learn_goals',    'item',       'char_length(item) <= 100'),
    ('week_maker',     'favs',       'octet_length(favs::text) <= 20000'),
    ('week_maker',     'opts',       'octet_length(opts::text) <= 100000'),
    ('week_maker',     'proposal',   'octet_length(proposal::text) <= 100000'),
    ('host_runs',      'by_player',  'char_length(by_player) <= 80'),
    ('check_dismiss',  'by_player',  'char_length(by_player) <= 80'),
    ('improve_posted', 'item',       'char_length(item) <= 300'),
    ('improve_posted', 'by_player',  'char_length(by_player) <= 80'),
    ('tuning_log',     'song',       'char_length(song) <= 300'),
    ('tuning_log',     'old_tuning', 'char_length(old_tuning) <= 40'),
    ('tuning_log',     'new_tuning', 'char_length(new_tuning) <= 40'),
    ('tuning_log',     'by_player',  'char_length(by_player) <= 80'),
    ('rating_log',     'song',       'char_length(song) <= 300'),
    ('rating_log',     'player',     'char_length(player) <= 80'),
    ('rating_log',     'admin_player','char_length(admin_player) <= 80'),
    ('song_tunings',   'song',       'char_length(song) <= 300'),
    ('song_tunings',   'set_by',     'char_length(set_by) <= 80'),
    ('week_posts',     'url',        'char_length(url) <= 500'),
    ('week_posts',     'set_by',     'char_length(set_by) <= 80'),
    ('week_sheets',    'url',        'char_length(url) <= 500'),
    ('week_sheets',    'set_by',     'char_length(set_by) <= 80'),
    ('week_close',     'set_by',     'char_length(set_by) <= 80')
  ) as t(tbl, col, chk) loop
    execute format('alter table public.%I drop constraint if exists %I', c.tbl, c.tbl || '_' || c.col || '_size');
    execute format('alter table public.%I add constraint %I check (%s) not valid', c.tbl, c.tbl || '_' || c.col || '_size', c.chk);
  end loop;
end $$;

-- how many rows one login can add: per hour (log tables) or in all (saved lists). Admins aren't capped.
-- arguments: the time column, the limit, and 'hour' or 'total'
create or replace function public.row_cap() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; lim int := tg_argv[1]::int;
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if tg_argv[2] = 'hour' then
    execute format('select count(*) from public.%I where user_id = $1 and %I > now() - interval ''1 hour''', tg_table_name, tg_argv[0]) into n using auth.uid();
  else
    execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using auth.uid();
  end if;
  if n >= lim then
    raise exception 'Too many % rows from one login (the limit is % %). Try again later or ask an admin.', tg_table_name, lim,
      case when tg_argv[2] = 'hour' then 'an hour' else 'in all' end;
  end if;
  return new;
end $$;
drop trigger if exists row_cap on public.tag_log;
drop trigger if exists row_cap on public.host_runs;
drop trigger if exists row_cap on public.check_dismiss;
drop trigger if exists row_cap on public.song_tags;
drop trigger if exists row_cap on public.learn_goals;
create trigger row_cap before insert on public.tag_log       for each row execute function public.row_cap('at', '500', 'hour');
create trigger row_cap before insert on public.host_runs     for each row execute function public.row_cap('at', '120', 'hour');
create trigger row_cap before insert on public.check_dismiss for each row execute function public.row_cap('at', '500', 'hour');
create trigger row_cap before insert on public.song_tags     for each row execute function public.row_cap('created_at', '5000', 'total');
create trigger row_cap before insert on public.learn_goals   for each row execute function public.row_cap('done_at', '2000', 'total');

notify pgrst, 'reload schema';
