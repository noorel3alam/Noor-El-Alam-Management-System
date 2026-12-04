# Workspace operations

This release adds the first operational modules on top of the existing Milestone 1 database.

## Navigation and loading

Authenticated pages live under the shared `(workspace)` route-group layout. The sidebar, account controls, locale switch and theme control remain mounted while Next.js navigates between workspace routes. Internal links use client-side navigation and the workspace route loading boundary provides a lightweight skeleton while server data is loading.

## Members

- Create and search member records.
- View and edit a member's profile.
- Track Permanent/Temporary membership independently from Active/Inactive/Suspended/Former Member status.
- Store member number, names, national ID, date of birth, join date, notes and primary phone number.
- Record status changes in `member_status_history`.
- Archive records without deleting member history or attendance references.

## Attendance and activities

- Create Workshop and Rehearsal activities.
- Record or update one member's attendance for an activity.
- Supported statuses: PRESENT, ABSENT, LATE, EXCUSED and LEFT_EARLY.
- The unique `(activity_id, member_id)` constraint prevents duplicate attendance rows; updates use the existing row.
- Changes to an existing attendance status are written to `attendance_history`.

## Insights

- Member totals, active-member count, and Permanent/Temporary mix.
- Activity count.
- Attendance entry count and status breakdown for the latest 30 days.
- Attendance rate counts PRESENT, LATE and LEFT_EARLY as attended; EXCUSED and ABSENT are not included in that numerator.
- All metrics are queried from Supabase; no sample values are generated.

## Security and data handling

- All workspace pages and server actions require an active authenticated system user.
- The existing database RLS policies remain the authorization boundary for reads and writes.
- The application uses the existing two-role model (ADMIN and MODERATOR).
- Member and attendance history is retained. Member archival is a soft archive.
- Timestamps are stored as UTC instants and displayed using Africa/Cairo.

## Remaining modules

Activities have basic creation and attendance workflows in the Attendance area. Dedicated activity management, departments/specializations management, private document upload/viewing, emergency contacts, productions, tasks, evaluations, notifications, messaging, import/export and expanded reporting remain follow-on work. They should use the existing schema and be verified against their detailed business workflows before release.