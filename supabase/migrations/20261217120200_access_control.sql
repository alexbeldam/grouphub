alter table public.categories enable row level security;
alter table public.groups enable row level security;
alter table public.submissions enable row level security;
alter table public.reports enable row level security;

revoke all on public.categories, public.groups, public.submissions, public.reports
  from public, anon, authenticated;

grant select on public.categories to anon;
grant select (id, kind, category_id, name, description, status, is_official, listed_at, created_at, updated_at)
  on public.groups to anon;

grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update on public.groups to authenticated;
grant select, insert, update, delete on public.submissions to authenticated;
grant select, insert, update, delete on public.reports to authenticated;

create policy categories_public_read on public.categories
  for select to anon
  using (true);

create policy categories_admin_all on public.categories
  for all to authenticated
  using (true) with check (true);

create policy groups_public_read on public.groups
  for select to anon
  using (status <> 'soft_deleted');

create policy groups_admin_all on public.groups
  for all to authenticated
  using (true) with check (true);

create policy submissions_admin_all on public.submissions
  for all to authenticated
  using (true) with check (true);

create policy reports_admin_all on public.reports
  for all to authenticated
  using (true) with check (true);
