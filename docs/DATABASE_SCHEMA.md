# Database schema

The live Supabase database already contains the following tables. This documents observed schema names; it does not claim every workflow is implemented in the application.

## Identity and access
`system_users`, `roles`, `user_roles`, `system_settings`, `audit_logs`.

## Members
`members`, `member_phones`, `departments`, `specializations`, `member_departments`, `member_specializations`, `member_documents`, `member_emergency_contacts`, `member_status_history`.

## Activities and attendance
`activities`, `activity_members`, `activity_notes`, `activity_reminders`, `attendance_records`, `attendance_history`.

## Productions, tasks and evaluations
`productions`, `production_members`, `tasks`, `task_assignees`, `task_updates`, `evaluation_criteria`, `member_evaluations`, `evaluation_scores`, `evaluation_history`.

## Notifications and data operations
`message_templates`, `reminder_rules`, `scheduled_messages`, `message_logs`, `notification_settings`, `member_notification_preferences`, `whatsapp_consent_records`, `import_jobs`, `import_job_rows`, `export_jobs`.

## Observed controls

RLS is enabled on the listed public tables. The schema includes role-aware policies, foreign keys, unique attendance constraints and a private `member-documents` Storage bucket. RLS being enabled does not prove every policy matches the final business requirements; policy and Storage tests remain required.

## Migration reconciliation

The live migration history contains `milestone_1_foundation` and `user_preferences_self_update`. The repository initially contained only an older `profiles` migration, which does not describe the live `system_users`/role model. Do not replay that legacy migration against the existing database. Keep future migrations additive and reconcile repository migration history with the live database before using `supabase db push`.
