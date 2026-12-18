create view public.category_usage
with (security_invoker = true)
as
select
  c.id as category_id,
  (select count(*) from public.groups g where g.category_id = c.id) as group_count,
  (select count(*) from public.submissions s where s.category_id = c.id) as pending_submission_count
from public.categories c;

revoke all on public.category_usage from public, anon, authenticated;
grant select on public.category_usage to authenticated;
