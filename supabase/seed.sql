insert into public.categories (name)
values
  ('Achados e perdidos'),
  ('Classificados e trocas'),
  ('Moradia'),
  ('Estágios, freelances e serviços'),
  ('Estudos e provas'),
  ('Notícias e avisos'),
  ('Caronas e transporte'),
  ('Doações e comunidade'),
  ('Intercâmbio de idiomas'),
  ('Pets'),
  ('Vida universitária'),
  ('Lazer e eventos')
on conflict do nothing;
