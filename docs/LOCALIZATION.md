# Localization

Supported locales are English (`en`) and Arabic (`ar`).

- Middleware routes unprefixed URLs to `/en`.
- Locale dictionaries live in `src/lib/i18n.ts`.
- The root document receives `lang` and `dir` from the middleware locale header.
- Arabic uses RTL and Noto Sans Arabic; English uses LTR and DM Sans.
- User language preference is stored as `system_users.preferred_locale`.
- Theme preference is stored as `system_users.preferred_theme`.

Use logical CSS properties in future feature components. Keep emails, IDs, phone numbers and mixed-direction values readable. Do not translate database enum values or stored identifiers.
