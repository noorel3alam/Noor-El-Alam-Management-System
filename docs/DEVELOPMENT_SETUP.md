# Development setup

## Requirements

- Node.js 22.x
- npm
- Supabase project with the compatible schema and Auth configuration

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. Use only the publishable/anon key in browser-visible configuration.

## Validation

```bash
npm run lint
npm run typecheck
npm run build
```

Inspect the live migration history before applying SQL. The existing Supabase project has a full schema not represented by the legacy repository migration. Apply only additive, reviewed migrations. Do not reset production to make local migrations match.
