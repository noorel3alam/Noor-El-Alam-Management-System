alter table public.members
 add column if not exists is_student boolean not null default false,
 add column if not exists university text,
 add column if not exists college text,
 add column if not exists academic_department text,
 add column if not exists residence_governorate text,
 add column if not exists residence_city text,
 add column if not exists residence_address text;
alter table public.member_applications
 add column if not exists national_id text,
 add column if not exists is_student boolean not null default false,
 add column if not exists university text,
 add column if not exists college text,
 add column if not exists academic_department text,
 add column if not exists residence_governorate text,
 add column if not exists residence_city text,
 add column if not exists residence_address text;
create index if not exists member_applications_national_id_pending_idx on public.member_applications(national_id) where status='PENDING' and national_id is not null;
