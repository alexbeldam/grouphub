begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Existente');
insert into public.groups (id, category_id, name, invite_code, listed_at)
values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Grupo Base', repeat('a', 22), now() - interval '10 days');

set local role authenticated;

select lives_ok(
  $$select public.create_group('group', 'Grupo Novo', repeat('b', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  'create_group works with an existing category'
);
select is(
  (select category_id from public.groups where name = 'Grupo Novo'),
  '00000000-0000-0000-0000-0000000000c1'::uuid,
  'the group lands in the chosen category'
);

select lives_ok(
  $$select public.create_group('channel', 'Canal Novo', repeat('c', 22), true, 'active', 'Descricao do canal', null, 'Tema Novo')$$,
  'create_group creates the category from a new name'
);
select is((select count(*)::int from public.categories where slug = 'tema-novo'), 1, 'the new category exists once');
select is(
  (select is_official from public.groups where name = 'Canal Novo'),
  true,
  'is_official is stored'
);

select lives_ok(
  $$select public.create_group('group', 'Grupo Tema', repeat('d', 22), false, 'active', null, null, 'tema  NOVO')$$,
  'create_group reuses a category whose slug matches'
);
select is((select count(*)::int from public.categories where slug = 'tema-novo'), 1, 'no duplicate category is created');
select is(
  (select sort_order from public.categories where slug = 'tema-novo'),
  (select max(sort_order) from public.categories),
  'a created category is appended at the end'
);

select throws_ok(
  $$select public.create_group('group', 'Outro Grupo', repeat('b', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  'PT409', 'INVITE_CODE_IN_USE', 'a duplicate invite code is INVITE_CODE_IN_USE'
);
select throws_ok(
  $$select public.create_group('group', 'Sem Categoria', repeat('e', 22), false, 'active', null, null, null)$$,
  'PT400', 'INVALID_PAYLOAD', 'a category choice is required'
);
select throws_ok(
  $$select public.create_group('group', 'Duas Categorias', repeat('e', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', 'Tema Dois')$$,
  'PT400', 'INVALID_PAYLOAD', 'both category choices together are rejected'
);
select throws_ok(
  $$select public.create_group('group', 'Categoria Fantasma', repeat('e', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000ff', null)$$,
  'PT404', 'NOT_FOUND', 'an unknown category is NOT_FOUND'
);
select throws_ok(
  $$select public.create_group('group', 'ab', repeat('f', 22), false, 'active', null, null, 'Categoria Revertida')$$,
  '23514', null, 'a failing group insert is rejected'
);
select is(
  (select count(*)::int from public.categories where slug = 'categoria-revertida'),
  0,
  'the category created for a failed group is rolled back'
);
select throws_ok(
  $$select public.create_group('channel', 'Canal Lotado', repeat('g', 22), false, 'full', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  '23514', null, 'a channel can never be created as full'
);

select lives_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000a1', 'Grupo Editado', repeat('a', 22), true, 'full', 'Descricao editada', null, 'Categoria Editada')$$,
  'update_group works with a new category'
);
select results_eq(
  $$select name, description, is_official, status, kind from public.groups where id = '00000000-0000-0000-0000-0000000000a1'$$,
  $$values ('Grupo Editado'::text, 'Descricao editada'::text, true, 'full'::text, 'group'::text)$$,
  'update_group writes the editable fields and never changes the kind'
);
select is(
  (select slug from public.categories where id = (select category_id from public.groups where id = '00000000-0000-0000-0000-0000000000a1')),
  'categoria-editada',
  'the group moved to the new category'
);
select cmp_ok(
  (select listed_at from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  '<',
  now() - interval '9 days',
  'listed_at is untouched while the invite code stays'
);

select lives_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000a1', 'Grupo Editado', repeat('h', 22), true, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  'update_group changes the invite code'
);
select cmp_ok(
  (select listed_at from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  '>=',
  now() - interval '1 minute',
  'listed_at moves when the invite code changes'
);
select is(
  (select description from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  null,
  'a null description is stored as null'
);

select throws_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000a1', 'Grupo Editado', repeat('b', 22), true, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  'PT409', 'INVITE_CODE_IN_USE', 'update_group rejects a code used by another group'
);
select throws_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000ff', 'Nada Aqui', repeat('i', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  'PT404', 'NOT_FOUND', 'updating a missing group is NOT_FOUND'
);
select throws_ok(
  $$select public.update_group((select id from public.groups where name = 'Canal Novo'), 'Canal Novo', repeat('c', 22), true, 'full', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  '23514', null, 'a channel cannot be updated to full'
);
select throws_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000a1', 'ab', repeat('h', 22), true, 'active', null, null, 'Categoria Fantasma Dois')$$,
  '23514', null, 'a failing update is rejected'
);
select is(
  (select count(*)::int from public.categories where slug = 'categoria-fantasma-dois'),
  0,
  'the category created for a failed update is rolled back'
);

select throws_ok(
  $$delete from public.groups where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501', null, 'authenticated cannot delete groups'
);

reset role;
set local role anon;

select throws_ok(
  $$select public.create_group('group', 'Anon Grupo', repeat('z', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  '42501', null, 'anon cannot execute create_group'
);
select throws_ok(
  $$select public.update_group('00000000-0000-0000-0000-0000000000a1', 'Anon', repeat('z', 22), false, 'active', null, '00000000-0000-0000-0000-0000000000c1', null)$$,
  '42501', null, 'anon cannot execute update_group'
);

select * from finish();
rollback;
