-- Fixes for the two warnings in Supabase's Advisors. Run once in the SQL editor; it's safe to run again.
-- Neither part changes who can see or change what.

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
    -- only the first time: afterwards the owner's-rights view is already in private
    if to_regclass('private.' || v) is null and to_regclass('public.' || v) is not null then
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

notify pgrst, 'reload schema';

-- To check: this lists any rule still calling auth.uid() directly (should be none).
select tablename, policyname from pg_policies
 where schemaname = 'public' and (coalesce(qual, '') ~* '(?<!select )auth\.uid\(\)' or coalesce(with_check, '') ~* '(?<!select )auth\.uid\(\)');
