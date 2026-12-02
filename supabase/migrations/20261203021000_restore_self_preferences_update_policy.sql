-- Restore self-service preference updates after narrowing SQL column grants.
-- Authenticated users can update their own row, but only the two preference
-- columns granted by the preceding migration.
drop policy if exists system_users_self_preferences_update on public.system_users;
create policy system_users_self_preferences_update
on public.system_users
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));
