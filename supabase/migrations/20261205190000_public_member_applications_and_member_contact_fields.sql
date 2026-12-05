alter table public.members
  add column if not exists email text,
  add column if not exists job_title text;

create table if not exists public.member_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 250),
  preferred_name text,
  phone_number text not null check (char_length(btrim(phone_number)) between 6 and 40),
  email text,
  job_title text not null check (char_length(btrim(job_title)) between 2 and 120),
  department_id uuid references public.departments(id) on delete set null,
  team_id uuid references public.teams(id) on delete set null,
  profile_photo_path text,
  status text not null default 'PENDING' check (status in ('PENDING','APPROVED','REJECTED')),
  member_id uuid references public.members(id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text
);

create index if not exists member_applications_status_submitted_idx
  on public.member_applications(status, submitted_at desc);
create index if not exists member_applications_phone_pending_idx
  on public.member_applications(phone_number) where status = 'PENDING';
create index if not exists member_applications_email_pending_idx
  on public.member_applications(lower(email)) where status = 'PENDING' and email is not null;

alter table public.member_applications enable row level security;
drop policy if exists member_applications_staff_read on public.member_applications;
create policy member_applications_staff_read
  on public.member_applications for select to authenticated
  using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
drop policy if exists member_applications_staff_update on public.member_applications;
create policy member_applications_staff_update
  on public.member_applications for update to authenticated
  using (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]))
  with check (private.current_app_role() = any(array['ADMIN'::public.app_role,'MODERATOR'::public.app_role]));
grant select, update on public.member_applications to authenticated;
revoke all on public.member_applications from anon;