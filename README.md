# Noor El Alam Management System

A bilingual (Arabic/English), RTL-aware management workspace built with Next.js 16, React 19, TypeScript, Supabase Auth and PostgreSQL.

## Milestone 1

This repository contains the foundation: authentication, role-aware access, localized application shell, account preferences, database security foundations and deployment documentation. Operational workflows remain out of scope until their business rules are approved.

## Technology

- Next.js 16 App Router and React Server Components
- TypeScript (strict)
- Supabase Auth and PostgreSQL
- Supabase SSR cookie integration
- Tailwind CSS with a product-specific tokenized CSS system
- Vercel deployment

## Local development

1. Use Node.js 22.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Reconcile migrations with the live Supabase migration history before applying SQL.
6. Run `npm run dev` and open `http://localhost:3000`.

Only the Supabase publishable/anon key belongs in browser-visible configuration. Never expose a service-role or secret key in a `NEXT_PUBLIC_` variable.

## Initial administrator provisioning

There is no public Admin registration. Create the first Auth account through trusted Supabase administration. The Auth trigger creates a system-user record and assigns MODERATOR by default. Promote the intended first administrator using trusted SQL:

```sql
begin;
delete from public.user_roles where user_id = '<AUTH_USER_UUID>';
insert into public.user_roles (user_id,role_id)
select '<AUTH_USER_UUID>'::uuid,id from public.roles where code='ADMIN';
commit;
```

Verify the assignment before granting access. Never expose this operation through a public endpoint.

## Commands

- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `npm audit`

## Important implementation notes

- Supabase Auth owns identity and password verification.
- `public.system_users` stores account metadata.
- `public.user_roles` and `public.roles` store role assignments.
- Members are separate from system users.
- Next.js Proxy refreshes sessions; protected server pages independently verify identity, active status and role.
- RLS is the final data-access boundary.
- Member documents use the private `member-documents` Storage bucket.
- No sample member records or fabricated dashboard metrics are included.

This milestone does not implement member, attendance, activity, production, task, evaluation, messaging, import/export or analytics workflows.
