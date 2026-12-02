# Architecture

Next.js App Router serves localized pages at /en and /ar. Arabic pages set RTL direction. Supabase Auth owns identity and sessions; PostgreSQL stores application profile metadata and roles.

## Request flow
Browser -> middleware refreshes Supabase cookies -> locale route -> server-side auth.getUser() -> profiles lookup -> render or redirect.

## Trust boundaries
1. Browser code receives only the Supabase publishable/anon key.
2. Server components verify identity with auth.getUser().
3. Protected dashboard loads the profile matching the authenticated user ID.
4. PostgreSQL RLS is the final data access boundary.
5. Never trust a role sent by the browser or editable user metadata.

## Roles
ADMIN is assigned only through trusted administrator tooling. MODERATOR is the default role for newly created profiles. Future modules must define per-role permissions and RLS policies before their UI is exposed.

Middleware session refresh is not authorization. Every future server action and API route must independently authenticate and authorize its operation.
