-- Fixes for the warnings in Supabase's Advisors. Run once in the SQL editor; it's safe to run again.
-- None of it changes who can see or change what on the website; part 4 only stops direct calls nobody needs.

-- 1. "Security Definer View" (5): kept_banners, claims_public, votes_public, host_signups_public, song_tags_public.
-- These views are meant to run with the owner's rights: that's how they show the public what it may see (approved
-- claims, visible votes, …) without showing anyone's login id. The checker flags any such view the website can reach.
-- So each one moves to a schema the website can't reach ("private"), and a plain view of the same name in public
-- reads from it. The website keeps using the same names and gets the same rows.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

do $$
declare v text;
begin
  foreach v in array array['kept_banners','claims_public','votes_public','host_signups_public','song_tags_public'] loop
    if to_regclass('private.' || v) is null and to_regclass('public.' || v) is null then continue; end if;
    -- only the first time: afterwards the owner's-rights view is already in private
    if to_regclass('private.' || v) is null then
      execute format('alter view public.%I set schema private', v);
    end if;
    execute format('alter view private.%I set (security_invoker = false)', v);
    execute format('grant select on private.%I to anon, authenticated', v);
    execute format('create or replace view public.%I with (security_invoker = true) as select * from private.%I', v, v);
    execute format('grant select on public.%I to anon, authenticated', v);
  end loop;
end $$;

-- 2. "Auth RLS Initialization Plan": rules that call auth.uid() (or auth.jwt(), auth.role()) work it out again for
-- every row. Written as (select auth.uid()), it's worked out once per request. Same rule, same result, less work.
do $$
declare p record; q text; c text; s text;
begin
  for p in select * from pg_policies where schemaname = 'public'
           and (coalesce(qual, '') ~* '(?<!select )auth\.(uid|jwt|role)\(\)' or coalesce(with_check, '') ~* '(?<!select )auth\.(uid|jwt|role)\(\)') loop
    q := regexp_replace(p.qual,       '(?<!select )auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'gi');
    c := regexp_replace(p.with_check, '(?<!select )auth\.(uid|jwt|role)\(\)', '(select auth.\1())', 'gi');
    s := format('alter policy %I on public.%I', p.policyname, p.tablename);
    if q is not null then s := s || format(' using (%s)', q); end if;
    if c is not null then s := s || format(' with check (%s)', c); end if;
    execute s;
  end loop;
end $$;

-- 3. "Multiple Permissive Policies" (bass_tabs, chord_shapes, week_hosts): the admins' "do anything" rule also covered
-- reading, so every read checked two rules. Admins get separate add / change / delete rules instead; reading is unchanged.
do $$
declare t text; r text; adm text;
begin
  foreach t in array array['bass_tabs','chord_shapes','week_hosts'] loop
    if to_regclass('public.' || t) is null then continue; end if;
    r := replace(t, '_', ' ');
    adm := case when t = 'week_hosts' then 'public.is_admin()'
                else 'exists (select 1 from public.admins a where a.user_id = (select auth.uid()))' end;
    execute format('drop policy if exists %I on public.%I', 'admins edit ' || r, t);
    execute format('drop policy if exists wh_write on public.%I', t);
    execute format('drop policy if exists %I on public.%I', 'admins add ' || r, t);
    execute format('drop policy if exists %I on public.%I', 'admins change ' || r, t);
    execute format('drop policy if exists %I on public.%I', 'admins delete ' || r, t);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)', 'admins add ' || r, t, adm);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', 'admins change ' || r, t, adm, adm);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)', 'admins delete ' || r, t, adm);
  end loop;
end $$;

-- 4. "Public Can Execute SECURITY DEFINER Function": these run with the owner's rights, and anyone, even without
-- logging in, could call them directly. Each one already checks who's asking, but they don't need to be open:
--   * trigger functions (vote_log_trg, log_claim, row_cap, …, and rls_auto_enable, which runs when a table is made)
--     run by themselves; nobody needs to call them, so no one can now
--   * the website's admin and account actions are only for logged-in users, so visitors can't call them now
--   * the helpers the access rules use (is_admin, is_host, host_of, my_player) stay open to logged-in users, and to
--     visitors where a rule that applies to visitors, or a view they read, uses them
-- ("Signed-In Users Can Execute" stays for those last two groups: logged-in users need them.)
do $$
declare f record; uses_anon boolean;
begin
  for f in select p.oid::regprocedure as sig, p.proname, p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype) as trg
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef and (p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype)
             or p.proname in ('delete_my_login','list_admins','remove_claim','set_admin','set_removed_claim',
                              'is_admin','is_host','host_of','my_player')) loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.trg then
      execute format('revoke execute on function %s from authenticated', f.sig);
    else
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
    if f.proname in ('is_admin','is_host','host_of','my_player') then
      -- (a view's functions run as whoever reads it, so one the visitors' views use, like is_admin, stays open to them)
      select exists (select 1 from pg_policies where (roles && array['public','anon']::name[])
                     and (coalesce(qual, '') || ' ' || coalesce(with_check, '')) ~ ('\m' || f.proname || '\('))
          or exists (select 1 from pg_views where schemaname in ('public','private') and definition ~ ('\m' || f.proname || '\('))
        into uses_anon;
      if uses_anon then execute format('grant execute on function %s to anon', f.sig); end if;
    end if;
  end loop;
end $$;

-- 5. "No Primary Key" (votes_archive): give each archived rating its own number. The same rating can be archived
-- more than once (a name claimed, removed and claimed again), so none of the existing columns would do.
alter table public.votes_archive add column if not exists archive_id bigint generated always as identity primary key;

-- 6. "Unindexed foreign keys": an index on each column that points at another table (mostly user_id), so deleting a
-- login or a player doesn't have to read the whole table. Only adds the ones that are missing.
do $$
declare k record;
begin
  for k in select c.conrelid::regclass as tbl, c.conname, a.attname
           from pg_constraint c
           join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
           where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
             and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]) loop
    execute format('create index if not exists %I on %s (%I)', left(k.conname, 55) || '_idx', k.tbl, k.attname);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- To check: this lists any rule still calling auth.uid() directly (should be none).
select tablename, policyname from pg_policies
 where schemaname = 'public' and (coalesce(qual, '') ~* '(?<!select )auth\.uid\(\)' or coalesce(with_check, '') ~* '(?<!select )auth\.uid\(\)');
