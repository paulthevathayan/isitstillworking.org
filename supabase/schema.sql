-- is it still working? — database schema
--
-- Paste this whole file into Supabase: Dashboard › SQL Editor › New query › Run.
-- It is safe to run on a brand-new project. Then run seed.sql for the starter products.
--
-- Plain-English summary
--   profiles       one row per person (created automatically when they first sign in)
--   products       the shared list of makes and models everyone picks from
--   items          the things each person owns (private to them)
--   check_ins      every "is it still working?" answer, never changed or deleted (append-only)
--   checkin_links  one-time codes for the yearly email (ready for later, unused in v1)
--   note_reports   "Report" clicks on public notes, for Paul to look at
--
-- Privacy rules are enforced here in the database (Row Level Security), not only in the website:
-- people can only read and change their own items and answers. Product pages get their numbers
-- from functions that return totals only, and only once 5 or more people own the product.

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  email            text,
  yearly_email     boolean not null default false,       -- opted in to the yearly email?
  consent_at       timestamptz,                          -- when they ticked the box
  consent_wording  text,                                 -- exactly what the box said
  email_month      smallint not null default 12 check (email_month between 1 and 12),
  last_emailed_on  date,                                 -- for the yearly email, later
  created_at       timestamptz not null default now()
);

-- Create a profile automatically for each new sign-in.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table public.products (
  id           uuid primary key default gen_random_uuid(),
  make         text not null check (char_length(make) between 1 and 60),
  model        text not null check (char_length(model) between 1 and 100),
  category     text not null default 'Other' check (char_length(category) between 1 and 40),
  aliases      text not null default '',                 -- other names people search for, e.g. 'Sage'
  slug         text generated always as (
                 trim(both '-' from regexp_replace(translate(lower(make || ' ' || model), 'äåáàâãöóòôõøüúùûéèêëíìîïçñ', 'aaaaaaoooooouuuueeeeiiiicn'), '[^a-z0-9]+', '-', 'g'))
               ) stored unique,
  search_text  text generated always as (
                 lower(make || ' ' || model || ' ' || category || ' ' || aliases)
               ) stored,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create unique index products_make_model_key on public.products (lower(make), lower(model));
create index products_category_idx on public.products (category);

-- ---------------------------------------------------------------------------
-- items
-- ---------------------------------------------------------------------------
create table public.items (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id    uuid not null references public.products (id) on delete restrict,
  year_bought   smallint not null check (year_bought between 1950 and 2100),
  month_bought  smallint check (month_bought between 1 and 12),       -- optional
  bought_new    boolean not null default true,
  year_made     smallint check (year_made between 1900 and 2100),   -- only if bought used, optional
  still_have    boolean not null default true,
  left_how      text check (left_how in ('sold', 'gave_away', 'recycled', 'other')),
  year_left     smallint check (year_left between 1950 and 2100),
  year_stopped  smallint check (year_stopped between 1950 and 2100), -- optional, if it stopped working
  notes         text not null default '' check (char_length(notes) <= 2000),
  notes_public  boolean not null default false,  -- owner ticked "share my notes" (anonymous)
  notes_hidden  boolean not null default false,  -- set by Paul by hand to hide a reported note
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint made_before_bought check (year_made is null or year_made <= year_bought),
  constraint left_after_bought  check (year_left is null or year_left >= year_bought),
  constraint gone_needs_details check (still_have or (left_how is not null and year_left is not null))
);
create index items_owner_idx on public.items (owner_id);
create index items_product_idx on public.items (product_id);

-- People can't un-hide a note Paul hid, or move an item to someone else.
create function public.items_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then          -- a signed-in person (not Paul in the dashboard)
    if tg_op = 'INSERT' then
      new.notes_hidden := false;
    else
      new.notes_hidden := old.notes_hidden;
      new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger items_guard
  before insert or update on public.items
  for each row execute function public.items_guard();

-- ---------------------------------------------------------------------------
-- check_ins: every answer, append-only. The latest one is the item's current status.
-- ---------------------------------------------------------------------------
create table public.check_ins (
  id          bigint generated always as identity primary key,
  item_id     uuid not null references public.items (id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status      text not null check (status in ('yes', 'kind_of', 'no')),
  source      text not null check (source in ('added', 'edited', 'email', 'left')),
  note        text not null default '' check (char_length(note) <= 2000),
  checked_on  date not null default current_date,
  created_at  timestamptz not null default now()
);
create index check_ins_item_idx on public.check_ins (item_id, created_at desc, id desc);

-- ---------------------------------------------------------------------------
-- checkin_links: one per item per yearly email. Ready for later; only the server uses it.
-- ---------------------------------------------------------------------------
create table public.checkin_links (
  code        text primary key,
  item_id     uuid not null references public.items (id) on delete cascade,
  sent_at     timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '60 days',
  used_at     timestamptz
);

-- ---------------------------------------------------------------------------
-- note_reports: someone pressed "Report" on a public note
-- ---------------------------------------------------------------------------
create table public.note_reports (
  id           bigint generated always as identity primary key,
  item_id      uuid not null references public.items (id) on delete cascade,
  reported_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- item_facts: each item with its product, current status and age in years.
-- "security_invoker" means people still only see their own items through it.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.products      enable row level security;
alter table public.items         enable row level security;
alter table public.check_ins     enable row level security;
alter table public.checkin_links enable row level security;  -- no policies: server only
alter table public.note_reports  enable row level security;  -- no policies: Paul reads them in the dashboard

create policy "Read own profile"   on public.profiles for select to authenticated using (id = auth.uid());
create policy "Update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Anyone can read products" on public.products for select to anon, authenticated using (true);
create policy "Signed-in people can add products" on public.products for insert to authenticated
  with check (created_by = auth.uid());

create policy "Read own items"   on public.items for select to authenticated using (owner_id = auth.uid());
create policy "Add own items"    on public.items for insert to authenticated with check (owner_id = auth.uid());
create policy "Update own items" on public.items for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "Delete own items" on public.items for delete to authenticated using (owner_id = auth.uid());

-- Answers can be added and read, never edited or deleted (deleting an item removes its answers).
create policy "Read own check-ins" on public.check_ins for select to authenticated using (owner_id = auth.uid());
create policy "Add check-ins to own items" on public.check_ins for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (select 1 from public.items i where i.id = item_id and i.owner_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Public functions (they run with extra rights, so they only ever return totals)
-- ---------------------------------------------------------------------------

-- Product list with counts, and "% working at 3–5 years" once there are 5+ owners in that group.
create function public.products_overview(p_category text default null, p_limit int default 100)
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
      when count(distinct f.owner_id) filter (where f.age_years between 3 and 5) >= 5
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

-- One product's totals. Nothing but the counts of owners and items until 5+ people own it.
create function public.product_summary(p_product uuid)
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
    'enough', t.owners >= 5,
    'totals', case when t.owners >= 5 then json_build_object(
                'working', t.working, 'kind_of', t.kind_of, 'stopped', t.stopped, 'passed_on', t.passed_on) end,
    'bands', case when t.owners >= 5 then (
                select json_agg(json_build_object(
                  'label', b.label,
                  'enough', b.owners >= 5,
                  'n',       case when b.owners >= 5 then b.n end,
                  'yes',     case when b.owners >= 5 then b.yes end,
                  'kind_of', case when b.owners >= 5 then b.kind_of end,
                  'no',      case when b.owners >= 5 then b.no end
                ) order by b.ord) from bands b) end
  )
  from t;
$$;

-- Shared notes for one product: anonymous, never hidden ones.
create function public.product_notes(p_product uuid)
returns table (item_id uuid, note text, age_years int, status text, still_have boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.notes, f.age_years, f.status, f.still_have
  from public.item_facts f
  where f.product_id = p_product
    and f.notes_public and not f.notes_hidden and f.notes <> ''
  order by f.updated_at desc
  limit 50;
$$;

-- "Report" link on a public note.
create function public.report_note(p_item uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.note_reports (item_id)
  select i.id from public.items i
  where i.id = p_item and i.notes_public and not i.notes_hidden;
$$;

-- Delete my account: removes the person, their profile, items and answers. Products they added stay.
create function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.products_overview(text, int) from public;
revoke execute on function public.product_summary(uuid) from public;
revoke execute on function public.product_notes(uuid) from public;
revoke execute on function public.report_note(uuid) from public;
revoke execute on function public.delete_my_account() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.products_overview(text, int) to anon, authenticated;
grant execute on function public.product_summary(uuid) to anon, authenticated;
grant execute on function public.product_notes(uuid) to anon, authenticated;
grant execute on function public.report_note(uuid) to anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- Anyone who signed in before this file was run gets a profile too.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;
