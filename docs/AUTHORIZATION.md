# Authorization

## Approved roles

- ADMIN: system administration, account/role management, settings, audit visibility and permitted record deletion.
- MODERATOR: operational record creation and editing, member information, attendance, productions, tasks and evaluations; no system-user/role management or record deletion.

## Enforcement

1. Server pages and actions authenticate the current user.
2. Server operations verify role and active status.
3. PostgreSQL RLS policies use the database role helper.
4. Storage policies protect private member documents.
5. Frontend navigation is presentation only.

## Current database model

`system_users` stores account metadata. `roles` contains ADMIN and MODERATOR. `user_roles` assigns roles to Auth UUIDs. Member records are separate.

## Required verification

Test direct REST/RPC/Storage calls as anonymous, Moderator and Admin identities. Verify Moderator DELETE is denied, account/role mutation is denied, system settings are denied, and Admin operations work only through approved trusted paths. Never accept a role from a browser payload.
