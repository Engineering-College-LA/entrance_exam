-- Olympiad results imported from the olympiad platform's export
-- ("Results - <date>.xlsx") and the student-portal access to them.
--
-- The platform export has no phone numbers, so each result row is linked to
-- its olympiad_registrations row by normalized first + last name (either
-- order, since some students swapped them when registering). See
-- the generated olympiad_results_import.sql for the matching step and
-- scripts/olympiad_results_to_sql.py for turning a new export into SQL.
--
-- Students log in with their phone number only (no SMS). They never read
-- these tables directly: the two security-definer functions below return
-- only the rows that belong to the given phone number.

create table if not exists public.olympiad_results (
  result_id bigint primary key,            -- "Result id" from the platform
  registration_id text references public.olympiad_registrations(id) on delete set null,
  phone text,                              -- copied from the matched registration
  platform_participant_id bigint,
  platform_login text,
  first_name text not null,
  last_name text not null,
  school text,
  grade text,
  competition text,
  actual_points numeric not null,
  total_points numeric not null,
  true_answers int,
  false_answers int,
  empty_answers int,
  score_pct numeric,
  passed boolean,
  award text,
  rank int,
  rank_total int,
  duration_sec int,
  started_at timestamptz,
  finished_at timestamptz,
  answers jsonb not null default '[]'::jsonb,  -- [{n, title, answer, points}]
  imported_at timestamptz not null default now()
);

create index if not exists olympiad_results_registration_id_idx
  on public.olympiad_results (registration_id);

alter table public.olympiad_results enable row level security;

-- Staff (admin dashboard) can read everything; the public (anon) role gets
-- no direct access at all.
grant select on table public.olympiad_results to authenticated;

drop policy if exists "Allow authenticated select olympiad_results" on public.olympiad_results;
create policy "Allow authenticated select olympiad_results"
  on public.olympiad_results for select
  to authenticated
  using (true);

-- Helpers ------------------------------------------------------------------

-- Last 9 digits of a Kyrgyz number: "0700 123 456", "+996700123456" and
-- "996 700 123 456" all become "700123456".
create or replace function public.olympiad_phone_key(p text)
returns text
language sql
immutable
as $$
  select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9)
$$;

create or replace function public.olympiad_name_key(p text)
returns text
language sql
immutable
as $$
  select replace(lower(regexp_replace(coalesce(p, ''), '\s', '', 'g')), 'ё', 'е')
$$;

-- Portal: log in by phone ---------------------------------------------------
-- Returns the student's registration (paid one first, newest first) or no
-- row when the number is not registered.

create or replace function public.olympiad_portal_login(p_phone text)
returns table (
  id text,
  first_name text,
  last_name text,
  phone text,
  school text,
  grade text,
  region text,
  class_type text,
  parent_name text,
  parent_phone text,
  teacher_name text,
  teacher_phone text,
  payment_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, o.first_name, o.last_name, o.phone, o.school, o.grade,
         o.region, o.class_type, o.parent_name, o.parent_phone,
         o.teacher_name, o.teacher_phone, o.payment_status
  from public.olympiad_registrations o
  where length(public.olympiad_phone_key(p_phone)) = 9
    and public.olympiad_phone_key(o.phone) = public.olympiad_phone_key(p_phone)
  order by (o.payment_status = 'paid') desc, o.registered_at desc
  limit 1
$$;

-- Portal: results for a phone ------------------------------------------------
-- Matches a result if it was linked to any registration with this phone, or
-- if a registration with this phone has the same name (covers students who
-- registered several times with different numbers).

create or replace function public.olympiad_portal_results(p_phone text)
returns table (
  result_id bigint,
  first_name text,
  last_name text,
  competition text,
  actual_points numeric,
  total_points numeric,
  true_answers int,
  false_answers int,
  empty_answers int,
  score_pct numeric,
  passed boolean,
  award text,
  rank int,
  rank_total int,
  duration_sec int,
  started_at timestamptz,
  finished_at timestamptz,
  answers jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  with regs as (
    select o.id, public.olympiad_name_key(o.first_name) as fn,
           public.olympiad_name_key(o.last_name) as ln
    from public.olympiad_registrations o
    where length(public.olympiad_phone_key(p_phone)) = 9
      and public.olympiad_phone_key(o.phone) = public.olympiad_phone_key(p_phone)
  )
  select r.result_id, r.first_name, r.last_name, r.competition,
         r.actual_points, r.total_points, r.true_answers, r.false_answers,
         r.empty_answers, r.score_pct, r.passed, r.award, r.rank, r.rank_total,
         r.duration_sec, r.started_at, r.finished_at, r.answers
  from public.olympiad_results r
  where r.registration_id in (select id from regs)
     or exists (
       select 1 from regs g
       where (g.fn = public.olympiad_name_key(r.first_name) and g.ln = public.olympiad_name_key(r.last_name))
          or (g.fn = public.olympiad_name_key(r.last_name) and g.ln = public.olympiad_name_key(r.first_name))
     )
  order by r.finished_at desc nulls last
$$;

revoke all on function public.olympiad_portal_login(text) from public;
revoke all on function public.olympiad_portal_results(text) from public;
grant execute on function public.olympiad_portal_login(text) to anon, authenticated;
grant execute on function public.olympiad_portal_results(text) to anon, authenticated;

-- Supabase grants all privileges on new tables to anon/authenticated by default; keep this table function-only.
revoke all on public.olympiad_results from anon;
revoke insert, update, delete, truncate, references, trigger on public.olympiad_results from authenticated;
