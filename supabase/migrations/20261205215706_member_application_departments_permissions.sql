revoke all on table public.member_application_departments from anon, authenticated;
grant select on table public.member_application_departments to authenticated;
grant all on table public.member_application_departments to service_role;
