begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');
insert into public.groups (id, category_id, name, invite_code)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Grupo Teste', repeat('a', 22));
insert into public.groups (id, category_id, name, invite_code)
values ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000c1', 'Grupo Dois', repeat('b', 22));

create function pg_temp.add_submission(ip text, age interval default '0 minutes')
returns void
language sql
as $$
  insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash, created_at)
  values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, ip, now() - age);
$$;

create function pg_temp.add_report(ip text, reason text default 'abusive', age interval default '0 minutes', target uuid default '00000000-0000-0000-0000-0000000000a1')
returns void
language sql
as $$
  insert into public.reports (group_id, reason, ip_hash, created_at)
  values (target, reason, ip, now() - age);
$$;

alter table public.submissions disable trigger submissions_rate_limit;
alter table public.reports disable trigger reports_rate_limit;
alter table public.reports disable trigger reports_duplicate_guard;

select pg_temp.add_submission('ip' || n) from generate_series(1, 15) n;
alter table public.submissions enable trigger submissions_rate_limit;
select throws_ok(
  $$select pg_temp.add_submission('fresh')$$,
  'P0001', 'RATE_LIMITED', 'submissions: the 16th insert in 10 minutes is rejected globally'
);
delete from public.submissions;

alter table public.submissions disable trigger submissions_rate_limit;
select pg_temp.add_submission('ip' || n, interval '30 minutes') from generate_series(1, 50) n;
alter table public.submissions enable trigger submissions_rate_limit;
select throws_ok(
  $$select pg_temp.add_submission('fresh')$$,
  'P0001', 'RATE_LIMITED', 'submissions: the 51st insert in an hour is rejected globally'
);
delete from public.submissions;

alter table public.submissions disable trigger submissions_rate_limit;
select pg_temp.add_submission('same') from generate_series(1, 3);
alter table public.submissions enable trigger submissions_rate_limit;
select throws_ok(
  $$select pg_temp.add_submission('same')$$,
  'P0001', 'RATE_LIMITED', 'submissions: the 4th insert from one source in 10 minutes is rejected'
);
select lives_ok(
  $$select pg_temp.add_submission('other')$$,
  'submissions: another source is unaffected'
);
delete from public.submissions;

alter table public.submissions disable trigger submissions_rate_limit;
select pg_temp.add_submission('same', interval '30 minutes') from generate_series(1, 10);
alter table public.submissions enable trigger submissions_rate_limit;
select throws_ok(
  $$select pg_temp.add_submission('same')$$,
  'P0001', 'RATE_LIMITED', 'submissions: the 11th insert from one source in an hour is rejected'
);
delete from public.submissions;

alter table public.submissions disable trigger submissions_rate_limit;
select pg_temp.add_submission('ip' || n, interval '2 hours') from generate_series(1, 60) n;
alter table public.submissions enable trigger submissions_rate_limit;
select lives_ok(
  $$select pg_temp.add_submission('fresh')$$,
  'submissions: rows older than an hour do not count'
);
delete from public.submissions;

select pg_temp.add_report('ip' || n, 'abusive', '0 minutes', case when n % 2 = 0 then '00000000-0000-0000-0000-0000000000a1'::uuid else '00000000-0000-0000-0000-0000000000a2'::uuid end)
from generate_series(1, 15) n;
select lives_ok(
  $$select pg_temp.add_submission('fresh')$$,
  'submissions and reports keep independent buckets'
);
alter table public.reports enable trigger reports_rate_limit;
select throws_ok(
  $$select pg_temp.add_report('fresh', 'full', '0 minutes', '00000000-0000-0000-0000-0000000000a2')$$,
  'P0001', 'RATE_LIMITED', 'reports: the 16th insert in 10 minutes is rejected globally'
);
delete from public.reports;

alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('ip' || n, 'abusive', interval '30 minutes', case when n % 2 = 0 then '00000000-0000-0000-0000-0000000000a1'::uuid else '00000000-0000-0000-0000-0000000000a2'::uuid end)
from generate_series(1, 50) n;
alter table public.reports enable trigger reports_rate_limit;
select throws_ok(
  $$select pg_temp.add_report('fresh', 'full')$$,
  'P0001', 'RATE_LIMITED', 'reports: the 51st insert in an hour is rejected globally'
);
delete from public.reports;

alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('same', 'abusive', '0 minutes', '00000000-0000-0000-0000-0000000000a1');
select pg_temp.add_report('same', 'abusive', '0 minutes', '00000000-0000-0000-0000-0000000000a2');
select pg_temp.add_report('same', 'full', '0 minutes', '00000000-0000-0000-0000-0000000000a2');
alter table public.reports enable trigger reports_rate_limit;
select throws_ok(
  $$select pg_temp.add_report('same', 'broken_link')$$,
  'P0001', 'RATE_LIMITED', 'reports: the 4th insert from one source in 10 minutes is rejected'
);
delete from public.reports;

alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('same', 'abusive', interval '30 minutes') from generate_series(1, 10);
alter table public.reports enable trigger reports_rate_limit;
select throws_ok(
  $$select pg_temp.add_report('same', 'full')$$,
  'P0001', 'RATE_LIMITED', 'reports: the 11th insert from one source in an hour is rejected'
);
delete from public.reports;

alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('ip' || n, 'abusive', interval '2 hours') from generate_series(1, 60) n;
alter table public.reports enable trigger reports_rate_limit;
select lives_ok(
  $$select pg_temp.add_report('fresh', 'full')$$,
  'reports: rows older than an hour do not count'
);
delete from public.reports;

alter table public.reports enable trigger reports_duplicate_guard;
alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('ip' || n, 'abusive') from generate_series(1, 3) n;
alter table public.reports enable trigger reports_rate_limit;
select throws_ok(
  $$select pg_temp.add_report('fresh', 'abusive')$$,
  'P0001', 'RATE_LIMITED', 'reports: a 4th open report with the same reason on one group is rejected'
);
select lives_ok(
  $$select pg_temp.add_report('fresh', 'broken_link')$$,
  'reports: a different reason on the same group is accepted'
);
select lives_ok(
  $$select pg_temp.add_report('fresh2', 'abusive', '0 minutes', '00000000-0000-0000-0000-0000000000a2')$$,
  'reports: the same reason on another group is accepted'
);
delete from public.reports;

alter table public.reports disable trigger reports_rate_limit;
select pg_temp.add_report('ip' || n, 'abusive', interval '25 hours') from generate_series(1, 3) n;
alter table public.reports enable trigger reports_rate_limit;
select lives_ok(
  $$select pg_temp.add_report('fresh', 'abusive')$$,
  'reports: duplicates older than 24 hours do not count'
);

select * from finish();
rollback;
