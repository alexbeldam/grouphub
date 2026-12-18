begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');
insert into public.groups (id, category_id, name, invite_code, status, listed_at)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Quebrado', repeat('a', 22), 'link_broken', now() - interval '10 days'),
  ('00000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000c1', 'Ativo', repeat('b', 22), 'active', now());
insert into public.groups (id, category_id, name, invite_code, kind)
values ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000c1', 'Canal', repeat('c', 22), 'channel');
insert into public.groups (id, category_id, name, invite_code, status)
values ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000c1', 'Removido', repeat('d', 22), 'soft_deleted');

alter table public.submissions disable trigger submissions_rate_limit;
alter table public.reports disable trigger reports_rate_limit;
alter table public.reports disable trigger reports_duplicate_guard;

set local role authenticated;

insert into public.submissions
  (id, kind, category_id, suggestion_type, group_name, description, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e1', 'group', '00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Novo', 'Descricao do grupo novo', repeat('e', 22), true, '+5511912345678', true, 'h');
insert into public.submissions
  (id, kind, category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e2', 'channel', '00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Canal Novo', repeat('f', 22), true, '+5511912345678', true, 'h');
insert into public.submissions
  (id, suggested_category_name, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e3', 'Novo Tema', 'existing_group', 'Grupo Tema', repeat('g', 22), true, '+5511912345678', true, 'h'),
  ('00000000-0000-0000-0000-0000000000e4', 'novo  tema', 'existing_group', 'Grupo Tema Dois', repeat('h', 22), true, '+5511912345678', true, 'h');
insert into public.submissions
  (id, suggested_category_name, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e5', 'Categoria Revertida', 'existing_group', 'Grupo Duplicado', repeat('a', 22), true, '+5511912345678', true, 'h');
insert into public.submissions (id, category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
values ('00000000-0000-0000-0000-0000000000e6', '00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h');

create temp table approved as
select public.approve_submission('00000000-0000-0000-0000-0000000000e1', true) as group_id;

select is(
  (select group_id from approved),
  (select id from public.groups where name = 'Grupo Novo'),
  'approve_submission returns the new group id'
);
select results_eq(
  $$select kind, category_id, description, invite_code, status, is_official from public.groups where name = 'Grupo Novo'$$,
  $$values ('group'::text, '00000000-0000-0000-0000-0000000000c1'::uuid, 'Descricao do grupo novo'::text, repeat('e', 22), 'active'::text, true)$$,
  'approve_submission copies the submitted values and applies is_official'
);
select is((select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e1'), 0, 'approve_submission deletes the submission');

select lives_ok($$select public.approve_submission('00000000-0000-0000-0000-0000000000e2', false)$$, 'approve_submission accepts a channel');
select results_eq(
  $$select kind, is_official, description from public.groups where name = 'Canal Novo'$$,
  $$values ('channel'::text, false, null::text)$$,
  'approve_submission keeps the kind and a null description'
);

select lives_ok($$select public.approve_submission('00000000-0000-0000-0000-0000000000e3', false)$$, 'approve_submission creates a proposed category');
select results_eq(
  $$select name, slug, sort_order from public.categories where slug = 'novo-tema'$$,
  $$values ('Novo Tema'::text, 'novo-tema'::text, 2)$$,
  'the proposed category is appended with a generated slug'
);
select lives_ok($$select public.approve_submission('00000000-0000-0000-0000-0000000000e4', false)$$, 'approve_submission reuses a category with the same slug');
select is((select count(*)::int from public.categories), 2, 'no duplicate category was created');
select is(
  (select count(*)::int from public.groups where name in ('Grupo Tema', 'Grupo Tema Dois') and category_id = (select id from public.categories where slug = 'novo-tema')),
  2,
  'both groups landed in the shared category'
);

select throws_ok(
  $$select public.approve_submission('00000000-0000-0000-0000-0000000000e5', false)$$,
  'PT409', 'INVITE_CODE_IN_USE', 'approve_submission reports a listed invite code as INVITE_CODE_IN_USE'
);
select is((select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e5'), 1, 'a failed approval leaves the submission in place');
select is((select count(*)::int from public.categories where slug = 'categoria-revertida'), 0, 'a failed approval rolls back the category it created');
select throws_ok(
  $$select public.approve_submission('00000000-0000-0000-0000-0000000000e6', false)$$,
  'PT400', 'INVALID_PAYLOAD', 'a group_idea cannot be approved'
);
select is((select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e6'), 1, 'a rejected group_idea stays pending');
select throws_ok(
  $$select public.approve_submission('00000000-0000-0000-0000-0000000000ff', false)$$,
  'PT404', 'NOT_FOUND', 'approving a missing submission is rejected'
);

insert into public.reports (id, group_id, reason, new_invite_code, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'broken_link', repeat('n', 22), 'h'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000a1', 'broken_link', null, 'h'),
  ('00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000a2', 'broken_link', repeat('c', 22), 'h'),
  ('00000000-0000-0000-0000-0000000000b4', '00000000-0000-0000-0000-0000000000a2', 'broken_link', 'abc-def-ghi-jkl-mno', 'h'),
  ('00000000-0000-0000-0000-0000000000b5', '00000000-0000-0000-0000-0000000000a2', 'full', null, 'h'),
  ('00000000-0000-0000-0000-0000000000b6', '00000000-0000-0000-0000-0000000000a3', 'abusive', null, 'h'),
  ('00000000-0000-0000-0000-0000000000b7', '00000000-0000-0000-0000-0000000000a4', 'broken_link', repeat('m', 22), 'h');

select lives_ok($$select public.resolve_report('00000000-0000-0000-0000-0000000000b1', 'apply_new_link', null)$$, 'apply_new_link succeeds');
select results_eq(
  $$select invite_code, status from public.groups where id = '00000000-0000-0000-0000-0000000000a1'$$,
  $$values (repeat('n', 22), 'active'::text)$$,
  'apply_new_link copies the code and reactivates the group'
);
select ok(
  (select listed_at > now() - interval '1 day' and updated_at > now() - interval '1 day' from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'apply_new_link refreshes listed_at and updated_at'
);
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b1'), 0, 'apply_new_link deletes the report');

select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b2', 'apply_new_link', null)$$,
  'PT400', 'INVALID_PAYLOAD', 'apply_new_link needs a new_invite_code'
);
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b2'), 1, 'the report stays after a rejected apply_new_link');

select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b3', 'apply_new_link', null)$$,
  'PT409', 'INVITE_CODE_IN_USE', 'apply_new_link reports a code listed on another group as INVITE_CODE_IN_USE'
);

select throws_like(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b4', 'apply_new_link', null)$$,
  '%"groups_invite_code_format"%', 'apply_new_link rolls back when the code is invalid for the group kind'
);
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b4'), 1, 'the report stays after a constraint failure');
select is((select invite_code from public.groups where id = '00000000-0000-0000-0000-0000000000a2'), repeat('b', 22), 'the group is unchanged after a constraint failure');

select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b7', 'apply_new_link', null)$$,
  'PT404', 'GROUP_NOT_AVAILABLE', 'a soft_deleted group cannot be revived by a report'
);

select lives_ok($$select public.resolve_report('00000000-0000-0000-0000-0000000000b5', 'update_status', 'full')$$, 'update_status succeeds');
select is((select status from public.groups where id = '00000000-0000-0000-0000-0000000000a2'), 'full', 'update_status sets the status');
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b5'), 0, 'update_status deletes the report');

select throws_like(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b6', 'update_status', 'full')$$,
  '%"groups_channel_never_full"%', 'update_status full on a channel is rejected'
);
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b6'), 1, 'the report stays after a rejected channel status');
select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b6', 'update_status', 'archived')$$,
  'PT400', 'INVALID_PAYLOAD', 'update_status rejects an unknown status'
);
select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b6', 'update_status', null)$$,
  'PT400', 'INVALID_PAYLOAD', 'update_status requires a status'
);
select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b6', 'ban', null)$$,
  'PT400', 'INVALID_PAYLOAD', 'an unknown action is rejected'
);
select lives_ok($$select public.resolve_report('00000000-0000-0000-0000-0000000000b6', 'update_status', 'soft_deleted')$$, 'update_status can soft delete');
select is((select status from public.groups where id = '00000000-0000-0000-0000-0000000000a3'), 'soft_deleted', 'the group is soft deleted');

select lives_ok($$select public.resolve_report('00000000-0000-0000-0000-0000000000b2', 'dismiss', null)$$, 'dismiss succeeds');
select is((select count(*)::int from public.reports where id = '00000000-0000-0000-0000-0000000000b2'), 0, 'dismiss deletes the report');
select is((select status from public.groups where id = '00000000-0000-0000-0000-0000000000a1'), 'active', 'dismiss leaves the group alone');
select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000b2', 'dismiss', null)$$,
  'PT404', 'NOT_FOUND', 'resolving a missing report is rejected'
);

insert into public.categories (name) values ('Estudos');

select lives_ok($$select public.rename_category((select id from public.categories where slug = 'estudos'), 'Estudos e Provas')$$, 'rename_category succeeds');
select results_eq(
  $$select name, slug from public.categories where name = 'Estudos e Provas'$$,
  $$values ('Estudos e Provas'::text, 'estudos-e-provas'::text)$$,
  'rename_category regenerates the slug'
);
select lives_ok($$select public.rename_category((select id from public.categories where slug = 'estudos-e-provas'), 'ESTUDOS E PROVAS')$$, 'a case-only rename of the same category is allowed');
select throws_ok(
  $$select public.rename_category((select id from public.categories where slug = 'estudos-e-provas'), 'Teste')$$,
  'PT409', 'CATEGORY_EXISTS', 'rename_category rejects a slug owned by another category'
);
select is((select name from public.categories where slug = 'estudos-e-provas'), 'ESTUDOS E PROVAS', 'a rejected rename changes nothing');
select throws_ok(
  $$select public.rename_category('00000000-0000-0000-0000-0000000000ff', 'Qualquer')$$,
  'PT404', 'NOT_FOUND', 'renaming a missing category is rejected'
);

reset role;
delete from public.submissions;
delete from public.groups;
delete from public.categories;
set local role authenticated;
insert into public.categories (name) values ('Alfa'), ('Beta'), ('Gama'), ('Delta');
update public.categories set sort_order = 10 where slug in ('alfa', 'beta');
update public.categories set sort_order = 40 where slug = 'gama';
update public.categories set sort_order = 70 where slug = 'delta';

select lives_ok($$select public.move_category((select id from public.categories where slug = 'beta'), 'up')$$, 'move_category up succeeds');
select results_eq(
  $$select slug, sort_order from public.categories order by sort_order$$,
  $$values ('beta'::text, 1), ('alfa', 2), ('gama', 3), ('delta', 4)$$,
  'move_category renumbers contiguously then swaps with the previous category'
);
select lives_ok($$select public.move_category((select id from public.categories where slug = 'beta'), 'up')$$, 'moving the first category up is a no-op');
select is((select slug from public.categories where sort_order = 1), 'beta', 'the first category stays first');
select lives_ok($$select public.move_category((select id from public.categories where slug = 'delta'), 'down')$$, 'moving the last category down is a no-op');
select is((select slug from public.categories where sort_order = 4), 'delta', 'the last category stays last');
select lives_ok($$select public.move_category((select id from public.categories where slug = 'alfa'), 'down')$$, 'move_category down succeeds');
select results_eq(
  $$select slug, sort_order from public.categories order by sort_order$$,
  $$values ('beta'::text, 1), ('gama', 2), ('alfa', 3), ('delta', 4)$$,
  'move_category down swaps with the next category'
);
select throws_ok(
  $$select public.move_category((select id from public.categories where slug = 'alfa'), 'sideways')$$,
  'PT400', 'INVALID_PAYLOAD', 'move_category rejects an unknown direction'
);
select throws_ok(
  $$select public.move_category('00000000-0000-0000-0000-0000000000ff', 'up')$$,
  'PT404', 'NOT_FOUND', 'moving a missing category is rejected'
);

reset role;
set local role anon;

select throws_ok(
  $$select public.move_category('00000000-0000-0000-0000-0000000000c1', 'up')$$,
  '42501', null, 'anon cannot execute move_category'
);
select throws_ok(
  $$select public.rename_category('00000000-0000-0000-0000-0000000000c1', 'Novo')$$,
  '42501', null, 'anon cannot execute rename_category'
);
select throws_ok(
  $$select public.approve_submission('00000000-0000-0000-0000-0000000000c1', false)$$,
  '42501', null, 'anon cannot execute approve_submission'
);
select throws_ok(
  $$select public.resolve_report('00000000-0000-0000-0000-0000000000c1', 'dismiss', null)$$,
  '42501', null, 'anon cannot execute resolve_report'
);

select * from finish();
rollback;
