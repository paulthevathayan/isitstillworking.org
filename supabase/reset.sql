-- DANGER: deletes every item, answer and product, so you can run schema.sql again from scratch.
-- Accounts (auth.users) are kept. Only use this while testing, before real people sign up.
drop view if exists public.item_facts;
drop table if exists public.note_reports, public.checkin_links, public.check_ins, public.items, public.products, public.profiles cascade;
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user, public.items_guard, public.products_overview,
  public.product_summary, public.product_notes, public.report_note, public.delete_my_account;
