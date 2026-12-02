# Security checklist

- [ ] Configure Supabase Auth site URL and exact redirect URLs.
- [ ] Decide email confirmation and password policy.
- [ ] Configure authentication rate limits.
- [ ] Keep service-role secrets out of client bundles and Git.
- [ ] Enable RLS on every future business table.
- [ ] Add explicit per-role policies for every CRUD operation.
- [ ] Validate server action and API inputs.
- [ ] Add audit events for role changes and sensitive operations.
- [ ] Configure production HTTPS and security headers.
- [ ] Review dependency advisories before release.

The initial migration exposes profile SELECT only. Do not assume future business tables are protected until their policies are implemented and tested.
