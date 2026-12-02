# Authentication

Supabase Auth owns account identity, password verification and session lifecycle. The application does not store passwords.

## Sign-in

The current sign-in screen uses email and password through `signInWithPassword`. Username-based sign-in is not enabled: safely resolving a username to an email requires a server-side resolver with privacy protections and abuse controls. Do not expose a public RPC that returns account email addresses.

## Session handling

- Supabase SSR reads and writes session cookies through the Next.js server client.
- Next.js Proxy refreshes cookies.
- Protected pages independently call `auth.getUser()`.
- Inactive system users are signed out.
- Logout invalidates the Supabase session.

## Provisioning

There is no public registration or Admin sign-up page. Provision accounts through trusted Supabase administration. The Auth trigger creates a `system_users` row and assigns MODERATOR by default. Promote the first Admin through trusted SQL as documented in the README.

## Recovery

Password recovery and email delivery are not yet implemented. Configure the Supabase Auth email provider, site URL and redirect allowlist before enabling recovery.
