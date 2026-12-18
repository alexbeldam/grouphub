begin;
select * from no_plan();

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');
insert into public.groups (id, category_id, name, invite_code, listed_at, updated_at)
values (
  '00000000-0000-0000-0000-0000000000a1',
  '00000000-0000-0000-0000-0000000000c1',
  'Grupo Teste',
  repeat('a', 22),
  now() - interval '10 days',
  now() - interval '10 days'
);

update public.groups set description = 'Uma descricao nova' where id = '00000000-0000-0000-0000-0000000000a1';
select ok(
  (select updated_at > now() - interval '1 day' from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'any edit refreshes updated_at'
);
select ok(
  (select listed_at < now() - interval '9 days' from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'an edit that keeps the invite code leaves listed_at alone'
);

update public.groups set invite_code = repeat('b', 22) where id = '00000000-0000-0000-0000-0000000000a1';
select ok(
  (select listed_at > now() - interval '1 day' from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'changing the invite code resets listed_at'
);

update public.groups set listed_at = now() - interval '10 days', invite_code = repeat('b', 22)
where id = '00000000-0000-0000-0000-0000000000a1';
select ok(
  (select listed_at < now() - interval '9 days' from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'writing the same invite code is not a change'
);

select * from finish();
rollback;
