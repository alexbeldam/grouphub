create function public.raise_api_error(code text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using
    message = code,
    errcode = case code
      when 'NOT_FOUND' then 'PT404'
      when 'GROUP_NOT_AVAILABLE' then 'PT404'
      when 'INVITE_CODE_IN_USE' then 'PT409'
      when 'CATEGORY_EXISTS' then 'PT409'
      else 'PT400'
    end;
end;
$$;

create function public.unique_violation_code(violated_constraint text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case violated_constraint
    when 'groups_invite_code_key' then 'INVITE_CODE_IN_USE'
    when 'categories_slug_key' then 'CATEGORY_EXISTS'
  end;
$$;

create function public.approve_submission(submission_id uuid, is_official boolean)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  pending public.submissions;
  target_category_id uuid;
  new_group_id uuid;
  violated_constraint text;
  mapped_code text;
begin
  select * into pending from public.submissions where id = submission_id for update;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;
  if pending.suggestion_type <> 'existing_group' then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;

  if pending.category_id is not null then
    target_category_id := pending.category_id;
  else
    select id into target_category_id
    from public.categories
    where slug = public.slugify(pending.suggested_category_name);

    if target_category_id is null then
      insert into public.categories (name)
      values (pending.suggested_category_name)
      returning id into target_category_id;
    end if;
  end if;

  insert into public.groups (kind, category_id, name, description, invite_code, is_official)
  values (
    pending.kind,
    target_category_id,
    pending.group_name,
    pending.description,
    pending.invite_code,
    is_official
  )
  returning id into new_group_id;

  delete from public.submissions where id = submission_id;
  return new_group_id;
exception
  when unique_violation then
    get stacked diagnostics violated_constraint = constraint_name;
    mapped_code := public.unique_violation_code(violated_constraint);
    if mapped_code is null then
      raise;
    end if;
    perform public.raise_api_error(mapped_code);
end;
$$;

create function public.resolve_report(report_id uuid, action text, new_status text default null)
returns void
language plpgsql
set search_path = ''
as $$
declare
  handled public.reports;
  target_status text;
  violated_constraint text;
  mapped_code text;
begin
  if action not in ('apply_new_link', 'update_status', 'dismiss') then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;

  select * into handled from public.reports where id = report_id for update;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;

  if action = 'dismiss' then
    delete from public.reports where id = report_id;
    return;
  end if;

  if action = 'apply_new_link' and handled.new_invite_code is null then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;
  if action = 'update_status'
    and (new_status is null or new_status not in ('active', 'full', 'link_broken', 'soft_deleted')) then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;

  select status into target_status from public.groups where id = handled.group_id for update;
  if target_status is null or target_status = 'soft_deleted' then
    perform public.raise_api_error('GROUP_NOT_AVAILABLE');
  end if;

  if action = 'apply_new_link' then
    update public.groups
    set invite_code = handled.new_invite_code, status = 'active'
    where id = handled.group_id;
  else
    update public.groups set status = new_status where id = handled.group_id;
  end if;

  delete from public.reports where id = report_id;
exception
  when unique_violation then
    get stacked diagnostics violated_constraint = constraint_name;
    mapped_code := public.unique_violation_code(violated_constraint);
    if mapped_code is null then
      raise;
    end if;
    perform public.raise_api_error(mapped_code);
end;
$$;

create function public.rename_category(category_id uuid, new_name text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  violated_constraint text;
  mapped_code text;
begin
  update public.categories set name = new_name where id = category_id;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;
exception
  when unique_violation then
    get stacked diagnostics violated_constraint = constraint_name;
    mapped_code := public.unique_violation_code(violated_constraint);
    if mapped_code is null then
      raise;
    end if;
    perform public.raise_api_error(mapped_code);
end;
$$;

create function public.move_category(category_id uuid, direction text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  current_position integer;
  neighbor_id uuid;
  step integer;
begin
  if direction not in ('up', 'down') then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;
  step := case direction when 'up' then -1 else 1 end;

  lock table public.categories in share row exclusive mode;

  update public.categories as target
  set sort_order = ranked.new_position
  from (
    select id, row_number() over (order by sort_order, name) as new_position
    from public.categories
  ) as ranked
  where target.id = ranked.id;

  select sort_order into current_position from public.categories where id = category_id;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;

  select id into neighbor_id from public.categories where sort_order = current_position + step;
  if neighbor_id is null then
    return;
  end if;

  update public.categories set sort_order = current_position + step where id = category_id;
  update public.categories set sort_order = current_position where id = neighbor_id;
end;
$$;

revoke all on function public.raise_api_error(text) from public, anon;
revoke all on function public.unique_violation_code(text) from public, anon;
revoke all on function public.approve_submission(uuid, boolean) from public, anon;
revoke all on function public.resolve_report(uuid, text, text) from public, anon;
revoke all on function public.rename_category(uuid, text) from public, anon;
revoke all on function public.move_category(uuid, text) from public, anon;

grant execute on function public.raise_api_error(text) to authenticated;
grant execute on function public.unique_violation_code(text) to authenticated;
grant execute on function public.approve_submission(uuid, boolean) to authenticated;
grant execute on function public.resolve_report(uuid, text, text) to authenticated;
grant execute on function public.rename_category(uuid, text) to authenticated;
grant execute on function public.move_category(uuid, text) to authenticated;
