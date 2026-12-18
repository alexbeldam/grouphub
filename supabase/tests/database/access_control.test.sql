begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');
insert into public.groups (category_id, name, invite_code, status)
values
  ('00000000-0000-0000-0000-0000000000c1', 'Ativo', repeat('a', 22), 'active'),
  ('00000000-0000-0000-0000-0000000000c1', 'Cheio', repeat('b', 22), 'full'),
  ('00000000-0000-0000-0000-0000000000c1', 'Quebrado', repeat('c', 22), 'link_broken'),
  ('00000000-0000-0000-0000-0000000000c1', 'Removido', repeat('d', 22), 'soft_deleted');
insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h');
insert into public.reports (group_id, reason, ip_hash)
select id, 'abusive', 'h' from public.groups where name = 'Ativo';

select is(
  (select count(*)::int from pg_class
   where oid in ('public.categories'::regclass, 'public.groups'::regclass, 'public.submissions'::regclass, 'public.reports'::regclass)
     and relrowsecurity),
  4,
  'row level security is enabled on all four tables'
);

select is(
  (select bool_or(has_column_privilege('anon', t.rel, c.col, 'select'))
   from (values ('public.submissions'), ('public.reports')) as t(rel),
        (values ('is_contact_consented'), ('contact_whatsapp')) as c(col)),
  false,
  'anon cannot select the contact columns of submissions or reports'
);

set local role anon;

select lives_ok($$select id, kind, category_id, name, description, status, is_official, listed_at, created_at, updated_at from public.groups$$, 'anon reads every public group column');
select throws_ok($$select invite_code from public.groups$$, '42501', null, 'anon cannot read invite_code');
select throws_ok($$select * from public.groups$$, '42501', null, 'anon cannot select * from groups');
select throws_ok($$select id from public.groups where invite_code is not null$$, '42501', null, 'anon cannot filter on invite_code');
select is((select count(*)::int from public.groups), 3, 'anon sees active, full and link_broken only');
select is((select count(*)::int from public.groups where status = 'soft_deleted'), 0, 'anon never sees soft_deleted groups');
select is((select count(*)::int from public.categories), 1, 'anon reads categories');
select throws_ok($$select id from public.submissions$$, '42501', null, 'anon cannot read submissions');
select throws_ok($$select id from public.reports$$, '42501', null, 'anon cannot read reports');
select throws_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '42501', null, 'anon cannot insert submissions'
);
select throws_ok(
  $$insert into public.reports (group_id, reason, ip_hash) select id, 'abusive', 'h' from public.groups$$,
  '42501', null, 'anon cannot insert reports'
);
select throws_ok(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Intruso', repeat('z', 22))$$,
  '42501', null, 'anon cannot insert groups'
);
select throws_ok($$update public.groups set name = 'Hack'$$, '42501', null, 'anon cannot update groups');
select throws_ok($$insert into public.categories (name) values ('Intruso')$$, '42501', null, 'anon cannot insert categories');
select throws_ok($$delete from public.categories$$, '42501', null, 'anon cannot delete categories');

reset role;
set local role authenticated;

select is((select count(*)::int from public.groups), 4, 'authenticated sees every group including soft_deleted');
select is((select count(*)::int from public.groups where invite_code = repeat('a', 22)), 1, 'authenticated reads invite_code');
select is((select count(*)::int from public.submissions), 1, 'authenticated reads submissions');
select is((select count(*)::int from public.reports), 1, 'authenticated reads reports');
select lives_ok(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Novo Grupo', repeat('n', 22))$$,
  'authenticated inserts groups'
);
select lives_ok($$update public.groups set is_official = true where name = 'Novo Grupo'$$, 'authenticated updates groups');
select throws_ok($$delete from public.groups$$, '42501', null, 'authenticated can never delete groups');
select lives_ok($$insert into public.categories (name) values ('Outra')$$, 'authenticated inserts categories');
select lives_ok($$delete from public.categories where slug = 'outra'$$, 'authenticated deletes unused categories');
select lives_ok($$delete from public.reports$$, 'authenticated deletes reports');
select lives_ok($$delete from public.submissions$$, 'authenticated deletes submissions');

reset role;
set local role service_role;

select is((select count(*)::int from public.groups where invite_code is not null), 5, 'service_role reads invite_code');
select lives_ok(
  $$insert into public.reports (group_id, reason, ip_hash) select id, 'full', 'h' from public.groups where name = 'Ativo'$$,
  'service_role inserts reports'
);

select ok(has_table_privilege('service_role', 'public.groups', 'select'), 'service_role is explicitly granted select on groups');
select ok(
  has_table_privilege('service_role', 'public.reports', 'insert')
    and has_table_privilege('service_role', 'public.submissions', 'insert'),
  'service_role is explicitly granted insert on reports and submissions'
);

select * from finish();
rollback;
