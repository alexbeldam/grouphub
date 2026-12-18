begin;
select * from no_plan();

select is(public.slugify('  Educação  Física! '), 'educacao-fisica', 'slugify removes accents, collapses runs and trims');
select is(public.slugify('Matemática & Lógica'), 'matematica-logica', 'slugify turns symbols into one hyphen');
select is(public.slugify('---A--B---'), 'a-b', 'slugify strips edge hyphens');
select is(public.slugify('CARONAS'), 'caronas', 'slugify lowercases');
select is(public.slugify('!!!'), '', 'slugify of only symbols is empty');
select is(public.slugify(null), null, 'slugify of null is null');

delete from public.submissions;
delete from public.groups;
delete from public.categories;

insert into public.categories (name, slug, sort_order)
values ('Estudos e Provas', 'forged', 99), ('Pets', 'forged-too', 5);

select results_eq(
  $$select name, slug, sort_order from public.categories order by sort_order$$,
  $$values ('Estudos e Provas'::text, 'estudos-e-provas'::text, 1), ('Pets', 'pets', 2)$$,
  'insert ignores supplied slug and sort_order and appends in order'
);

select throws_like(
  $$insert into public.categories (name) values ('ESTUDOS  e provas')$$,
  '%"categories_slug_key"%',
  'a name with the same slug is rejected'
);

insert into public.categories (name) values ('  Moradia  ');
select is(
  (select name from public.categories where slug = 'moradia'),
  'Moradia',
  'insert trims the name'
);

update public.categories set name = 'Animais' where slug = 'pets';
select is(
  (select count(*)::int from public.categories where slug = 'animais'),
  1,
  'renaming regenerates the slug'
);

update public.categories set slug = 'hacked' where slug = 'animais';
select is(
  (select count(*)::int from public.categories where slug = 'animais'),
  1,
  'updating the slug directly is overwritten'
);

update public.categories set sort_order = 42 where slug = 'animais';
select is(
  (select sort_order from public.categories where slug = 'animais'),
  42,
  'updating sort_order does not touch the slug'
);

select throws_like(
  $$insert into public.categories (name) values ('a')$$,
  '%"categories_name_length"%',
  'name shorter than 2 is rejected'
);
select throws_like(
  $$insert into public.categories (name) values (repeat('a', 51))$$,
  '%"categories_name_length"%',
  'name longer than 50 is rejected'
);
select lives_ok(
  $$insert into public.categories (name) values (repeat('b', 50))$$,
  'name of exactly 50 is accepted'
);
select throws_like(
  $$insert into public.categories (name) values ('!!')$$,
  '%"categories_slug_not_empty"%',
  'a name that slugifies to nothing is rejected'
);

select * from finish();
rollback;
