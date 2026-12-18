create function public.resolve_group_category(target_category_id uuid, new_category_name text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  resolved_id uuid;
begin
  if (target_category_id is null) = (new_category_name is null) then
    perform public.raise_api_error('INVALID_PAYLOAD');
  end if;

  if target_category_id is not null then
    select id into resolved_id from public.categories where id = target_category_id;
    if resolved_id is null then
      perform public.raise_api_error('NOT_FOUND');
    end if;
    return resolved_id;
  end if;

  select id into resolved_id
  from public.categories
  where slug = public.slugify(new_category_name);

  if resolved_id is null then
    insert into public.categories (name) values (new_category_name) returning id into resolved_id;
  end if;
  return resolved_id;
end;
$$;

create function public.create_group(
  group_kind text,
  group_name text,
  code text,
  official boolean,
  group_status text,
  group_description text default null,
  target_category_id uuid default null,
  new_category_name text default null
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  resolved_category_id uuid;
  new_group_id uuid;
  violated_constraint text;
  mapped_code text;
begin
  resolved_category_id := public.resolve_group_category(target_category_id, new_category_name);

  insert into public.groups (kind, category_id, name, description, invite_code, is_official, status)
  values (group_kind, resolved_category_id, group_name, group_description, code, official, group_status)
  returning id into new_group_id;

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

create function public.update_group(
  group_id uuid,
  group_name text,
  code text,
  official boolean,
  group_status text,
  group_description text default null,
  target_category_id uuid default null,
  new_category_name text default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  resolved_category_id uuid;
  violated_constraint text;
  mapped_code text;
begin
  perform 1 from public.groups where id = group_id for update;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;

  resolved_category_id := public.resolve_group_category(target_category_id, new_category_name);

  update public.groups
  set category_id = resolved_category_id,
      name = group_name,
      description = group_description,
      invite_code = code,
      is_official = official,
      status = group_status
  where id = group_id;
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

revoke all on function public.resolve_group_category(uuid, text) from public, anon;
revoke all on function public.create_group(text, text, text, boolean, text, text, uuid, text) from public, anon;
revoke all on function public.update_group(uuid, text, text, boolean, text, text, uuid, text) from public, anon;

grant execute on function public.resolve_group_category(uuid, text) to authenticated;
grant execute on function public.create_group(text, text, text, boolean, text, text, uuid, text) to authenticated;
grant execute on function public.update_group(uuid, text, text, boolean, text, text, uuid, text) to authenticated;
