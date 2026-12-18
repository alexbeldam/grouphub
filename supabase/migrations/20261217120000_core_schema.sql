create extension if not exists moddatetime with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Passing the dictionary explicitly keeps unaccent working under an empty search_path.
create function public.slugify(input text)
returns text
language sql
stable
set search_path = ''
as $$
  select btrim(
    regexp_replace(
      lower(extensions.unaccent('extensions.unaccent'::regdictionary, input)),
      '[^a-z0-9]+',
      '-',
      'g'
    ),
    '-'
  );
$$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint categories_name_length check (char_length(btrim(name)) between 2 and 50),
  constraint categories_slug_not_empty check (slug <> ''),
  constraint categories_slug_key unique (slug)
);

create function public.categories_prepare()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := btrim(new.name);
  new.slug := public.slugify(new.name);
  return new;
end;
$$;

create function public.categories_append_sort_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.sort_order := coalesce((select max(sort_order) from public.categories), 0) + 1;
  return new;
end;
$$;

create trigger categories_prepare
  before insert or update of name, slug on public.categories
  for each row execute function public.categories_prepare();

create trigger categories_append_sort_order
  before insert on public.categories
  for each row execute function public.categories_append_sort_order();

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'group',
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  description text,
  invite_code text not null,
  status text not null default 'active',
  is_official boolean not null default false,
  listed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint groups_kind_valid check (kind in ('group', 'channel')),
  constraint groups_status_valid check (status in ('active', 'full', 'link_broken', 'soft_deleted')),
  constraint groups_name_length check (char_length(btrim(name)) between 3 and 100),
  constraint groups_description_length
    check (description is null or char_length(btrim(description)) between 10 and 300),
  constraint groups_invite_code_format check (
    (kind = 'group' and invite_code ~ '^[A-Za-z0-9]{15,35}$')
    or (kind = 'channel' and invite_code ~ '^[A-Za-z0-9_-]{15,40}$')
  ),
  constraint groups_channel_never_full check (not (kind = 'channel' and status = 'full')),
  constraint groups_invite_code_key unique (invite_code)
);

create index groups_category_id_idx on public.groups (category_id);

create function public.groups_refresh_listed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.invite_code is distinct from old.invite_code then
    new.listed_at := now();
  end if;
  return new;
end;
$$;

create trigger groups_refresh_listed_at
  before update on public.groups
  for each row execute function public.groups_refresh_listed_at();

create trigger groups_set_updated_at
  before update on public.groups
  for each row execute function extensions.moddatetime(updated_at);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'group',
  category_id uuid references public.categories (id) on delete restrict,
  suggested_category_name text,
  suggestion_type text not null,
  group_name text not null,
  description text,
  invite_code text,
  is_content_attested boolean not null default false,
  contact_whatsapp text,
  is_contact_consented boolean not null default false,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  constraint submissions_kind_valid check (kind in ('group', 'channel')),
  constraint submissions_suggestion_type_valid check (suggestion_type in ('existing_group', 'group_idea')),
  constraint submissions_group_name_length check (char_length(btrim(group_name)) between 3 and 100),
  constraint submissions_suggested_category_name_length check (
    suggested_category_name is null or char_length(btrim(suggested_category_name)) between 2 and 50
  ),
  constraint submissions_category_exclusive check ((category_id is not null) <> (suggested_category_name is not null)),
  constraint submissions_description_by_type check (
    case suggestion_type
      when 'group_idea' then description is not null and char_length(btrim(description)) between 20 and 300
      else description is null or char_length(btrim(description)) between 10 and 300
    end
  ),
  constraint submissions_group_idea_kind check (suggestion_type <> 'group_idea' or kind = 'group'),
  constraint check_invite_code_by_type check (
    case suggestion_type
      when 'existing_group' then
        invite_code is not null
        and (
          (kind = 'group' and invite_code ~ '^[A-Za-z0-9]{15,35}$')
          or (kind = 'channel' and invite_code ~ '^[A-Za-z0-9_-]{15,40}$')
        )
      else invite_code is null
    end
  ),
  constraint check_attestation_by_type check (
    case suggestion_type
      when 'existing_group' then is_content_attested
      else not is_content_attested
    end
  ),
  constraint submissions_existing_group_contact check (
    suggestion_type <> 'existing_group' or contact_whatsapp is not null
  ),
  constraint check_contact_consent check (is_contact_consented = (contact_whatsapp is not null)),
  constraint submissions_contact_whatsapp_e164
    check (contact_whatsapp is null or contact_whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  constraint submissions_invite_code_key unique (invite_code)
);

create index submissions_category_id_idx on public.submissions (category_id);
create index submissions_created_at_idx on public.submissions (created_at);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  reason text not null,
  new_invite_code text,
  is_group_admin boolean not null default false,
  details text,
  contact_whatsapp text,
  is_contact_consented boolean not null default false,
  ip_hash text not null,
  created_at timestamptz not null default now(),
  constraint reports_reason_valid
    check (reason in ('broken_link', 'full', 'not_full', 'abusive', 'admin_takedown')),
  constraint reports_new_invite_code_format
    check (new_invite_code is null or new_invite_code ~ '^[A-Za-z0-9_-]{15,40}$'),
  constraint reports_new_invite_code_only_broken_link
    check (new_invite_code is null or reason = 'broken_link'),
  constraint reports_details_length
    check (details is null or char_length(btrim(details)) between 10 and 300),
  constraint reports_details_required_for_takedown
    check (reason <> 'admin_takedown' or details is not null),
  constraint reports_contact_e164
    check (contact_whatsapp is null or contact_whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  constraint reports_contact_required_for_takedown
    check (reason <> 'admin_takedown' or contact_whatsapp is not null),
  constraint reports_admin_claim check (is_group_admin = (reason = 'admin_takedown')),
  constraint check_contact_consent check (is_contact_consented = (contact_whatsapp is not null))
);

create index reports_group_reason_created_idx on public.reports (group_id, reason, created_at);
create index reports_created_at_idx on public.reports (created_at);
