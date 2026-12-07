-- Login ids stay private, step 2 of 2. Run it only AFTER the website update that reads the *_public views is live
-- (and privacy_1_views.sql has been run): the tables themselves stop being readable by visitors who aren't logged in,
-- and a logged-in user only reads the rows they need to change. Everyone else reads the views, which have no login ids.
--
-- To undo: run the read policies and grants from schema.sql, claim_remove.sql, host_signups.sql and song_tags.sql again.

-- claims: your own claim; admins every claim (pending claims are no longer visible to everyone)
revoke select on public.claims from anon;
drop policy if exists claims_read on public.claims;
create policy claims_read on public.claims for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ratings: the rows you can change (your own, your player's, and for hosts and admins the ones they give for players)
revoke select on public.votes from anon;
drop policy if exists votes_read on public.votes;
create policy votes_read on public.votes for select to authenticated
  using ((not hidden or public.is_admin())
         and (user_id = auth.uid() or player = public.my_player() or public.is_admin() or public.is_host()));

-- host sign-ups: your own and your player's; admins all
revoke select on public.host_signups from anon;
drop policy if exists hs_read on public.host_signups;
create policy hs_read on public.host_signups for select to authenticated
  using (user_id = auth.uid() or player = public.my_player() or public.is_admin());

-- song tags: your own; admins all
revoke select on public.song_tags from anon;
drop policy if exists sgt_read on public.song_tags;
create policy sgt_read on public.song_tags for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
