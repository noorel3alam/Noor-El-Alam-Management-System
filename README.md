# Noor El Alam Management System

Bilingual (Arabic/English), RTL-aware management foundation built with Next.js 15, React 19, TypeScript and Supabase.

## Included
- Next.js App Router with /en and /ar locales.
- Supabase SSR session refresh and browser/server clients.
- Email/password sign-in and sign-out.
- Server-side protected dashboard and ADMIN/MODERATOR profile roles.
- PostgreSQL profile table, signup trigger and Row Level Security.
- TypeScript, ESLint and CI validation.

Business modules such as customers, inventory, orders, finance and reporting are not invented in this foundation. Define their workflows and permissions before adding their data models.

## Setup
1. Install Node.js 20.9+.
2. Run npm install.
3. Copy .env.example to .env.local.
4. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
5. Apply supabase/migrations/0001_profiles_and_roles.sql in Supabase.
6. Run npm run dev and open http://localhost:3000.

## First administrator
Create your account, find its UUID under Supabase Authentication > Users, then run this trusted SQL statement:

    update public.profiles set role = 'ADMIN' where id = '<YOUR_AUTH_USER_UUID>';

Never allow users to assign themselves ADMIN through a public endpoint.

## Commands
- npm run dev
- npm run build
- npm run start
- npm run lint
- npm run typecheck

## Security
The browser uses only the Supabase publishable/anon key. RLS is enabled on profiles. There is no client-side profile update policy, so users cannot change their own role through the public API. Every future business table needs explicit RLS policies before use.

This is the initial application foundation. It has not yet been connected to a real Supabase project, tested against project credentials or deployed.
