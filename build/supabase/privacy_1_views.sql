-- Login ids stay private, step 1 of 2: public copies (views) of the claims, ratings, host sign-ups and song tags,
-- without anyone's login id. Safe to run any time: it only adds the views, nothing stops working.
-- Run this BEFORE the website update that reads them; run privacy_2_lock.sql AFTER that update is live.
--
-- The views run as their owner, so they show every row the site needs. Each row says whose it is without the id:
--   mine       the row belongs to the logged-in user
--   own        (ratings) the player gave it themselves: their own login, or a login since deleted
--   by_player  (host sign-ups) the player whose login made the sign-up
-- Claims: only approved ones, plus your own; admins see every claim and its login id (to approve or reject it).

create or replace view public.claims_public with (security_invoker = false) as
  select c.player, c.status, c.created_at,
         coalesce(c.user_id = auth.uid(), false) as mine,
         case when public.is_admin() then c.user_id end as user_id
  from public.claims c
  where c.status = 'approved' or c.user_id = auth.uid() or public.is_admin();

create or replace view public.votes_public with (security_invoker = false) as
  select v.player, v.week, v.path, v.slot, v.song, v.rating, v.updated_at, v.hidden,
         (v.user_id is null or exists (select 1 from public.claims c
            where c.status = 'approved' and lower(c.player) = lower(v.player) and c.user_id = v.user_id)) as own
  from public.votes v
  where not v.hidden or public.is_admin();

create or replace view public.host_signups_public with (security_invoker = false) as
  select s.week, s.player, s.created_at,
         coalesce(s.user_id = auth.uid(), false) as mine,
         (select c.player from public.claims c where c.user_id = s.user_id and c.status = 'approved') as by_player
  from public.host_signups s;

create or replace view public.song_tags_public with (security_invoker = false) as
  select t.id, t.song, t.path, t.tag, t.player, t.created_at,
         coalesce(t.user_id = auth.uid(), false) as mine
  from public.song_tags t;

grant select on public.claims_public, public.votes_public, public.host_signups_public, public.song_tags_public to anon, authenticated;
