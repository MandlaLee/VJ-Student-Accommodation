-- Run only in a dedicated V&J project. Do not use a shared client database.
begin;
create table public.applications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete restrict,
 email text not null check (char_length(email) between 3 and 254),
 full_name text not null check (char_length(trim(full_name)) between 2 and 120),
 phone text not null check (char_length(trim(phone)) between 7 and 24),
 institution text not null check (char_length(trim(institution)) between 2 and 160),
 course text not null check (char_length(trim(course)) between 2 and 160),
 study_year text not null check (study_year in ('First year','Second year','Third year','Fourth year or later','Postgraduate','Other')),
 academic_year text not null check (academic_year in ('2027','2028')),
 room_preference text not null check (room_preference in ('Single','Shared','No preference')),
 move_in date not null,
 funding text not null check (funding in ('NSFAS','Other bursary','Self-funded','Other','Not confirmed')),
 privacy_accepted boolean not null check (privacy_accepted),
 status text not null default 'submitted' check(status in ('submitted','under_review','offered','declined','withdrawn')),
 created_at timestamptz not null default now(),
 unique(user_id,academic_year)
);
alter table public.applications enable row level security;
revoke all on public.applications from public,anon,authenticated;
grant select on public.applications to authenticated;
grant insert (user_id,email,full_name,phone,institution,course,study_year,academic_year,room_preference,move_in,funding,privacy_accepted) on public.applications to authenticated;
grant update(status) on public.applications to authenticated;
create policy applicant_read on public.applications for select to authenticated using ((select auth.uid())=user_id);
create policy applicant_submit on public.applications for insert to authenticated with check ((select auth.uid())=user_id and email=(select auth.jwt()->>'email') and status='submitted' and privacy_accepted);
create policy staff_read on public.applications for select to authenticated using ((select auth.jwt()->'app_metadata'->>'vj_role')='admin');
create policy staff_update on public.applications for update to authenticated using ((select auth.jwt()->'app_metadata'->>'vj_role')='admin') with check ((select auth.jwt()->'app_metadata'->>'vj_role')='admin');
commit;
-- Staff roles must be assigned through the trusted Supabase Auth Admin API, not user_metadata.
-- Test applicant A cannot see applicant B; anon cannot read/insert; applicant cannot change status;
-- staff can view and update status only. Set email OTP template to {{ .Token }}, rate limits and CAPTCHA.
