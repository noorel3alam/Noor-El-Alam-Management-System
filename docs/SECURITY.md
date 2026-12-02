# Security

## Trust boundaries

- Browser: Supabase publishable key only.
- Server: verifies Auth identity, active status and application role.
- PostgreSQL: RLS and constraints enforce data access and integrity.
- Storage: private member-document bucket; downloads must be authorized.
- Secrets: server-only, never committed and never exposed through `NEXT_PUBLIC_`.

## Authentication and authorization

Protected pages call `auth.getUser()` and load the matching `system_users` row and role. Inactive or unassigned accounts are denied. Next.js Proxy session refresh is not authorization.

## Preferences privilege boundary

A whole-row self-update policy on `system_users` would let users modify fields such as `is_active`, `username`, `email` and `linked_member_id`. The additive migrations grant self-service UPDATE only on `preferred_locale` and `preferred_theme`, with an RLS policy limiting the update to the authenticated user's own row.

## Sensitive data

National IDs, contacts, emergency contacts and member documents must not be logged or unnecessarily returned. Audit payloads must exclude secrets and sensitive identity fields. Private files must not use public URLs.

## Production controls to verify

- Supabase Auth site URL and exact redirect URLs.
- Email confirmation, password policy and rate limits.
- Server-only privileged credentials.
- Per-table RLS and Storage policy tests.
- Rate limits for authentication and provisioning.
- Dependency advisories.
- Backup, recovery and incident procedures.

Enabled RLS and a successful build are not proof of a complete security review.
