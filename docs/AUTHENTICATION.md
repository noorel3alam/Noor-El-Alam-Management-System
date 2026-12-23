# Authentication

Supabase Auth owns account identity, password verification, password hashing and session lifecycle. The application never stores readable passwords.

## Staff account creation

- Only an active Admin can create an Admin or Moderator from **Users & permissions**.
- The Admin supplies the display name, unique username, email address, password and role.
- Accounts are created directly through the Supabase Auth Admin API with the email confirmed. No invitation email or public staff-registration route is used.
- The Auth trigger creates the system profile and a fallback username where needed. The management function then assigns the requested application role.
- Passwords are sent only to the trusted Edge Function over HTTPS and are stored/verified by Supabase Auth. They are never written to `system_users`, audit logs or application logs.
- Passwords cannot be viewed again after account creation. To change a password, use a dedicated reset flow.

## Sign-in

The login page accepts either an email address or username plus password. Email/password verification is performed by Supabase Auth. For usernames, the `system-user-login` Edge Function resolves the username to an email server-side, performs the same Supabase Auth password check, and returns a session only for an active system account.

The username-to-email mapping is never returned to the browser. Failed email and username attempts use the same generic response. Supabase Auth's password endpoint provides the underlying authentication rate limits.

## Session handling

- Supabase SSR reads and writes session cookies through the Next.js server client.
- Next.js Proxy refreshes cookies.
- Protected pages independently call `auth.getUser()`.
- Inactive system users are signed out.
- Logout invalidates the Supabase session.

## Recovery

Password recovery and email delivery are not yet implemented. Configure the Supabase Auth email provider, site URL and redirect allowlist before enabling recovery.
