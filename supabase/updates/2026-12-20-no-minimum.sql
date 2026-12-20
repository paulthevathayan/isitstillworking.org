-- Drops the "5 or more owners" minimum, so product pages and lists show numbers from the first owner.
-- Paste into Supabase › SQL Editor › New query › Run. Safe to run more than once.
-- To bring the minimum back later, change "> 0" to ">= 5" in both functions and run it again.

-- Product list with counts, and "% working at 3–5 years" once anyone has one that age.
create or replace function public.products_overview(p_category text default null, p_limit int default 100)
returns table (
  id uuid, slug text, make text, model text, category text,
  logged int, pct_working_3_5 int
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id, p.slug, p.make, p.model, p.category,
    count(f.id)::int as logged,
    case
      when count(f.id) filter (where f.age_years between 3 and 5) > 0
      then round(100.0
             * count(f.id) filter (where f.age_years between 3 and 5 and f.status in ('yes', 'kind_of'))
             / count(f.id) filter (where f.age_years between 3 and 5))::int
    end as pct_working_3_5
  from public.products p
  left join public.item_facts f on f.product_id = p.id
  where p_category is null or p.category = p_category
  group by p.id
  order by count(f.id) desc, p.make, p.model
  limit least(greatest(p_limit, 1), 500);
$$;

-- One product's totals. No minimum number of owners for now (it used to be 5).
create or replace function public.product_summary(p_product uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with f as (
    select * from public.item_facts where product_id = p_product
  ),
  t as (
    select
      count(*)::int                                              as logged,
      count(distinct owner_id)::int                              as owners,
      count(*) filter (where still_have and status = 'yes')::int     as working,
      count(*) filter (where still_have and status = 'kind_of')::int as kind_of,
      count(*) filter (where still_have and status = 'no')::int      as stopped,
      count(*) filter (where not still_have)::int                    as passed_on
    from f
  ),
  bands as (
    select v.ord, v.label,
      count(f.id)::int                                           as n,
      count(distinct f.owner_id)::int                            as owners,
      count(f.id) filter (where f.status = 'yes')::int           as yes,
      count(f.id) filter (where f.status = 'kind_of')::int       as kind_of,
      count(f.id) filter (where f.status = 'no')::int            as no
    from (values (1, '0–2 yrs', 0, 2), (2, '3–5 yrs', 3, 5), (3, '6–9 yrs', 6, 9), (4, '10+ yrs', 10, 1000))
         as v(ord, label, lo, hi)
    left join f on f.age_years between v.lo and v.hi
    group by v.ord, v.label
  )
  select json_build_object(
    'logged', t.logged,
    'owners', t.owners,
    'enough', t.owners > 0,
    'totals', case when t.owners > 0 then json_build_object(
                'working', t.working, 'kind_of', t.kind_of, 'stopped', t.stopped, 'passed_on', t.passed_on) end,
    'bands', case when t.owners > 0 then (
                select json_agg(json_build_object(
                  'label', b.label,
                  'enough', b.owners > 0,
                  'n',       case when b.owners > 0 then b.n end,
                  'yes',     case when b.owners > 0 then b.yes end,
                  'kind_of', case when b.owners > 0 then b.kind_of end,
                  'no',      case when b.owners > 0 then b.no end
                ) order by b.ord) from bands b) end
  )
  from t;
$$;
