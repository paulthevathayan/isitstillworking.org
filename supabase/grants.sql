-- Table access for the website. Supabase projects made after mid-2026 no longer give
-- the website's keys access to new tables automatically, so we grant it here.
-- Row Level Security still decides which rows each person can see or change.
-- Safe to run more than once.
grant usage on schema public to anon, authenticated;

grant select                         on public.products  to anon, authenticated;
grant insert                         on public.products  to authenticated;
grant select, update                 on public.profiles  to authenticated;
grant select, insert, update, delete on public.items     to authenticated;
grant select, insert                 on public.check_ins to authenticated;
grant select                         on public.item_facts to authenticated;
grant usage on all sequences in schema public to authenticated;
