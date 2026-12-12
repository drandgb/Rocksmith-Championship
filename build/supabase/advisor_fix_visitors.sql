-- Puts back visitors' access to the ratings and claimed names (votes_public, claims_public) that advisor_fixes.sql
-- took away: those views use is_admin(), and a view's functions run as whoever reads it. Run once.
grant execute on function public.is_admin() to anon;
notify pgrst, 'reload schema';
