begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');

alter table public.submissions disable trigger submissions_rate_limit;

set local role authenticated;

insert into public.submissions
  (id, category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Rejeitado', repeat('e', 22), true, '+5511912345678', true, 'h');
insert into public.submissions (id, category_id, suggestion_type, group_name, description, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia Antiga', repeat('p', 20), 'h');
insert into public.submissions (id, category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
values
  ('00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Mantido', repeat('f', 22), true, '+5511912345678', true, 'h');

select lives_ok(
  $$select public.dismiss_submission('00000000-0000-0000-0000-0000000000e1')$$,
  'dismiss_submission accepts an existing_group'
);
select is(
  (select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e1'),
  0,
  'dismissing an existing_group deletes the row with its number and ip_hash'
);
select lives_ok(
  $$select public.dismiss_submission('00000000-0000-0000-0000-0000000000e2')$$,
  'dismiss_submission accepts a group_idea'
);
select is(
  (select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e2'),
  0,
  'dismissing a group_idea deletes the row'
);
select is(
  (select count(*)::int from public.submissions where id = '00000000-0000-0000-0000-0000000000e3'),
  1,
  'dismiss_submission leaves other submissions alone'
);
select is((select count(*)::int from public.groups), 0, 'dismiss_submission never creates a group');
select throws_ok(
  $$select public.dismiss_submission('00000000-0000-0000-0000-0000000000ff')$$,
  'PT404', 'NOT_FOUND', 'dismissing a missing submission is rejected'
);

reset role;
set local role anon;

select throws_ok(
  $$select public.dismiss_submission('00000000-0000-0000-0000-0000000000e3')$$,
  '42501', null, 'anon cannot execute dismiss_submission'
);

select * from finish();
rollback;
