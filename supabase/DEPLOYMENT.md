# Supabase deployment checklist

Apply database migrations in timestamp order after comparing them with the live project's migration history.

Deploy the account-management Edge Function:

```bash
supabase functions deploy manage-system-users
```

The function uses the platform-provided `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables. Do not add either key to Vercel or any `NEXT_PUBLIC_*` variable. Keep JWT verification enabled for this user-authenticated function.

Configure Supabase Auth email templates and SMTP delivery, and add the production website URL to Authentication → URL Configuration → Redirect URLs. Invitation delivery depends on a working email provider.

The `member-photos` bucket is private. Its migration limits uploads to JPEG, PNG and WebP images up to 5 MiB. Storage object policies allow authenticated Admins and Moderators to read, upload, replace and remove member photos. Signed URLs are generated server-side for display.
