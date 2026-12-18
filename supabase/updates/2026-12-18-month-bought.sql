-- Adds an optional "month you got it" to items.
-- Paste into Supabase › SQL Editor › New query › Run. Safe to run more than once.
alter table public.items
  add column if not exists month_bought smallint check (month_bought between 1 and 12);

-- The item_facts view lists the items columns, so it is rebuilt to include the new one.
drop view if exists public.item_facts;
create view public.item_facts
with (security_invoker = true)
as
select
  i.*,
  p.make,
  p.model,
  p.slug,
  p.category,
  coalesce(c.status, 'yes') as status,
  greatest(0,
    (case
       when not i.still_have then coalesce(i.year_left, extract(year from current_date)::int)
       when c.status = 'no'  then coalesce(i.year_stopped, extract(year from current_date)::int)
       else extract(year from current_date)::int
     end) - coalesce(i.year_made, i.year_bought)
  )::int as age_years
from public.items i
join public.products p on p.id = i.product_id
left join lateral (
  select ci.status
  from public.check_ins ci
  where ci.item_id = i.id
  order by ci.created_at desc, ci.id desc
  limit 1
) c on true;
grant select on public.item_facts to authenticated;
