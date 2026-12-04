-- Keep enum additions in their own migration so later migrations can use the values after commit.
alter type public.app_role add value if not exists 'MEMBER';
alter type public.member_status add value if not exists 'PENDING';
