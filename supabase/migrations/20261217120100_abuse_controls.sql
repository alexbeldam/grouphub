-- Handled rows are hard deleted (TR-4.5), so these caps count rows still pending.
create function public.enforce_insert_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  global_recent integer;
  global_hourly integer;
  source_recent integer;
  source_hourly integer;
begin
  execute format(
    $query$
      select
        count(*) filter (where created_at > now() - interval '10 minutes'),
        count(*),
        count(*) filter (where created_at > now() - interval '10 minutes' and ip_hash = $1),
        count(*) filter (where ip_hash = $1)
      from public.%I
      where created_at > now() - interval '1 hour'
    $query$,
    tg_table_name
  )
  into global_recent, global_hourly, source_recent, source_hourly
  using new.ip_hash;

  if global_recent >= 15 or global_hourly >= 50 or source_recent >= 3 or source_hourly >= 10 then
    raise exception 'RATE_LIMITED';
  end if;
  return new;
end;
$$;

create function public.enforce_report_duplicate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*)
    from public.reports
    where group_id = new.group_id
      and reason = new.reason
      and created_at > now() - interval '24 hours'
  ) >= 3 then
    raise exception 'RATE_LIMITED';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_insert_rate_limit() from public, anon, authenticated;
revoke all on function public.enforce_report_duplicate_limit() from public, anon, authenticated;

create trigger submissions_rate_limit
  before insert on public.submissions
  for each row execute function public.enforce_insert_rate_limit();

create trigger reports_rate_limit
  before insert on public.reports
  for each row execute function public.enforce_insert_rate_limit();

create trigger reports_duplicate_guard
  before insert on public.reports
  for each row execute function public.enforce_report_duplicate_limit();
