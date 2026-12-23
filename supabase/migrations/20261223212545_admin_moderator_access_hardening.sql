alter table public.system_user_audit_logs
 drop constraint if exists system_user_audit_logs_action_check;
alter table public.system_user_audit_logs
 add constraint system_user_audit_logs_action_check
 check (action in ('ACCOUNT_INVITED','ACCOUNT_ROLE_CHANGED','ACCOUNT_ACTIVATED','ACCOUNT_SUSPENDED','ACCOUNT_DELETED'));
