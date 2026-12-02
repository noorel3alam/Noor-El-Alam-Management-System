# Deployment

## Vercel

- Framework: Next.js
- Node.js: 22.x
- Build command: `npm run build`
- Output directory: automatic Next.js detection

## Required environment variables

Configure for Production, Preview and Development as appropriate:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

These are public Supabase client configuration values. Never place a service-role or secret API key in a `NEXT_PUBLIC_` variable.

## Post-deployment smoke checks

1. Open `/en` and `/ar`.
2. Confirm login pages render.
3. Confirm middleware no longer fails on public routes.
4. Test sign-in with a provisioned account.
5. Confirm inactive and unassigned accounts are denied.
6. Confirm protected dashboard and profile routes.
7. Save preferences and verify persistence.
8. Inspect runtime logs.
9. Test production domain and Auth redirect allowlist.

A deployment marked READY means deployment completed; it does not prove authentication or runtime routes work.
