# Architecture

Next.js 16 App Router is the application boundary. Server Components are the default; Client Components are used for interactive controls.

## Request flow

1. The Next.js Proxy redirects unlocalized paths to `/en` and attaches the resolved locale.
2. Supabase SSR refreshes session cookies when configuration is available.
3. Protected server pages call `requireUser`.
4. `requireUser` verifies identity with `auth.getUser()`, reads `system_users` and assigned roles, checks active status and fails closed without an approved role.
5. PostgreSQL RLS independently enforces data access.

## Identity model

- Supabase Auth owns identity.
- `system_users.id` references the Auth UUID.
- `user_roles` assigns roles from `roles`.
- `members` is a separate organizational entity.
- System users may optionally link to members.

## Decisions

- No separate password store.
- No public Admin registration.
- No fabricated operational data.
- No workflow implementation before business requirements are approved.
- Live Supabase schema and migration history must be reconciled with repository migrations before schema deployment.
