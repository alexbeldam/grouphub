begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name)
values
  ('00000000-0000-0000-0000-0000000000c1', 'Usada'),
  ('00000000-0000-0000-0000-0000000000c2', 'Livre');
insert into public.groups (category_id, name, invite_code, status)
values
  ('00000000-0000-0000-0000-0000000000c1', 'Ativo', repeat('a', 22), 'active'),
  ('00000000-0000-0000-0000-0000000000c1', 'Removido', repeat('b', 22), 'soft_deleted');
insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h');

set local role authenticated;

select is(
  (select group_count from public.category_usage where category_id = '00000000-0000-0000-0000-0000000000c1'),
  2::bigint,
  'group_count includes soft deleted groups'
);
select is(
  (select pending_submission_count from public.category_usage where category_id = '00000000-0000-0000-0000-0000000000c1'),
  1::bigint,
  'pending_submission_count counts submissions referencing the category'
);
select results_eq(
  $$select group_count, pending_submission_count from public.category_usage where category_id = '00000000-0000-0000-0000-0000000000c2'$$,
  $$values (0::bigint, 0::bigint)$$,
  'an unused category reports zero for both counts'
);

reset role;
set local role anon;

select throws_ok($$select * from public.category_usage$$, '42501', null, 'anon cannot read category_usage');

select * from finish();
rollback;
