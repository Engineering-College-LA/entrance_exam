-- Lock down tables that hold students' personal data.
--
-- Until now the public (anon) key, which ships in every page of the site,
-- could SELECT every row of olympiad_registrations, paid_exam_registrations,
-- open_door_registrations, course_registrations and applicants (names,
-- phones, parents' phones, schools) and DELETE all of them with a single
-- request. It could also rewrite settings (including olympiad_fee_kgs, which
-- finik-create-payment charges) and insert/update/delete exam questions,
-- exams and events. Several of these policies were added out-of-band on the
-- live DB, so every drop is "if exists" and the migration is safe to re-run.
--
-- After this migration anon can only:
--   * INSERT into applicants (Report.tsx) and open_door_registrations
--     (openDoorRegistration.ts) — without reading anything back;
--   * SELECT the public catalogue: events, exams, questions, settings,
--     active courses;
--   * read one payment row by its id via registration_payment_status()
--     (PaymentResult.tsx).
-- The admin dashboard runs as `authenticated` (Supabase Auth) and edge
-- functions use the service role, so neither is affected. Authenticated
-- policies are added below only where the dashboard had none.

------------------------------------------------------------------------------
-- 1. Registration tables: no anon read/update/delete
------------------------------------------------------------------------------

drop policy if exists "Allow anon select olympiad_registrations" on public.olympiad_registrations;
drop policy if exists "Allow anon delete olympiad_registrations" on public.olympiad_registrations;
revoke all on table public.olympiad_registrations from anon;

drop policy if exists "Allow anon select paid_exam_registrations" on public.paid_exam_registrations;
drop policy if exists "Allow anon delete paid_exam_registrations" on public.paid_exam_registrations;
revoke all on table public.paid_exam_registrations from anon;

drop policy if exists "Allow anon select course_registrations" on public.course_registrations;
revoke all on table public.course_registrations from anon;

-- open_door_registrations: the public form inserts; keep only that.
drop policy if exists "Allow anon select open_door_registrations" on public.open_door_registrations;
drop policy if exists "Allow anon delete open_door_registrations" on public.open_door_registrations;
revoke all on table public.open_door_registrations from anon;
grant insert on table public.open_door_registrations to anon;
-- "Allow anon insert open_door_registrations" (insert, to anon) is kept as is.

-- applicants: its policies had no TO clause, so they applied to anon too.
-- Replace them with anon insert-only + authenticated full access.
drop policy if exists "Allow public all on applicants" on public.applicants;
drop policy if exists allow_select on public.applicants;
drop policy if exists allow_insert on public.applicants;
drop policy if exists allow_delete on public.applicants;
revoke all on table public.applicants from anon;
grant insert on table public.applicants to anon;
grant select, insert, update, delete on table public.applicants to authenticated;

drop policy if exists "Allow anon insert applicants" on public.applicants;
create policy "Allow anon insert applicants"
  on public.applicants for insert
  to anon
  with check (true);

drop policy if exists "Allow authenticated all applicants" on public.applicants;
create policy "Allow authenticated all applicants"
  on public.applicants for all
  to authenticated
  using (true)
  with check (true);

------------------------------------------------------------------------------
-- 2. Settings / exams / questions / events: anon read-only
------------------------------------------------------------------------------

drop policy if exists "Allow public all on settings" on public.settings;
drop policy if exists "Allow anon update settings" on public.settings;
drop policy if exists "Allow anon upsert settings" on public.settings;
revoke all on table public.settings from anon;
grant select on table public.settings to anon;
-- "Allow anon select settings" and the authenticated select/insert/update
-- policies (20261023130000) are kept.

drop policy if exists "Allow anon insert events" on public.events;
drop policy if exists "Allow anon update events" on public.events;
drop policy if exists "Allow anon delete events" on public.events;
drop policy if exists "Allow anon insert exams" on public.exams;
drop policy if exists "Allow anon update exams" on public.exams;
drop policy if exists "Allow anon delete exams" on public.exams;
drop policy if exists "Allow anon insert questions" on public.questions;
drop policy if exists "Allow anon update questions" on public.questions;
drop policy if exists "Allow anon delete questions" on public.questions;
revoke all on table public.events, public.exams, public.questions from anon;
grant select on table public.events, public.exams, public.questions to anon;

-- The dashboard edits these as `authenticated`, which had no policy here.
grant select, insert, update, delete on table public.events, public.exams, public.questions to authenticated;

drop policy if exists "Allow authenticated all events" on public.events;
create policy "Allow authenticated all events"
  on public.events for all to authenticated using (true) with check (true);

drop policy if exists "Allow authenticated all exams" on public.exams;
create policy "Allow authenticated all exams"
  on public.exams for all to authenticated using (true) with check (true);

drop policy if exists "Allow authenticated all questions" on public.questions;
create policy "Allow authenticated all questions"
  on public.questions for all to authenticated using (true) with check (true);

------------------------------------------------------------------------------
-- 3. olympiad_results stays function-only (already true; harmless repeat)
------------------------------------------------------------------------------

do $$
begin
  if to_regclass('public.olympiad_results') is not null then
    execute 'revoke all on table public.olympiad_results from anon';
  end if;
end $$;

------------------------------------------------------------------------------
-- 4. Payment result page: read one row by id
------------------------------------------------------------------------------
-- Payment ids are generated server-side by finik-create-payment as
-- "<prefix>_<ms timestamp>_<8 random hex chars>" and only reach the payer via
-- the Finik redirect URL. They cannot be listed or enumerated, so returning
-- the single matching row to whoever holds the id is acceptable — it is what
-- the page already showed. The function never returns more than one row.

create or replace function public.registration_payment_status(p_id text)
returns table (
  id text,
  exam_id text,
  first_name text,
  last_name text,
  phone text,
  grade text,
  parent_phone text,
  parent_name text,
  school text,
  region text,
  class_type text,
  teacher_name text,
  teacher_phone text,
  amount integer,
  currency text,
  payment_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, null::text, o.first_name, o.last_name, o.phone, o.grade,
         o.parent_phone, o.parent_name, o.school, o.region, o.class_type,
         o.teacher_name, o.teacher_phone, o.amount, o.currency, o.payment_status
  from public.olympiad_registrations o
  where p_id like 'oly\_%' and o.id = p_id
  union all
  select p.id, p.exam_id, p.first_name, p.last_name, p.phone, p.grade,
         p.parent_phone, p.parent_name, null, null, null,
         null, null, p.amount, p.currency, p.payment_status
  from public.paid_exam_registrations p
  where p_id not like 'oly\_%' and p.id = p_id
  limit 1
$$;

revoke all on function public.registration_payment_status(text) from public;
grant execute on function public.registration_payment_status(text) to anon, authenticated;
