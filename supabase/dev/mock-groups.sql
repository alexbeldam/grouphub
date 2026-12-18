insert into public.groups (kind, category_id, name, description, invite_code, status, is_official, listed_at)
select
  mock.kind,
  category.id,
  mock.name,
  mock.description,
  left(md5('grouphub-mock-' || mock.name), 22),
  mock.status,
  mock.is_official,
  now() - make_interval(days => mock.days_ago)
from (
  values
    ('group', 'Achados e perdidos', 'Achados e Perdidos Campus Central', 'Perdeu ou achou algo no campus? Avise aqui para devolvermos ao dono.', 'active', true, 2),
    ('group', 'Achados e perdidos', 'Achados e Perdidos Biblioteca', 'Itens esquecidos na biblioteca e nas salas de estudo.', 'active', false, 40),
    ('group', 'Classificados e trocas', 'Compra e Venda Universitária', 'Livros, calculadoras, eletrônicos e tudo que sobrou do semestre.', 'active', false, 1),
    ('group', 'Classificados e trocas', 'Troca de Livros Didáticos', 'Troque seus livros usados por outros do próximo período.', 'full', false, 60),
    ('group', 'Moradia', 'Repúblicas e Vagas', 'Vagas em repúblicas e quartos próximos à universidade.', 'active', false, 5),
    ('group', 'Moradia', 'Dividir Apartamento', 'Procura de colegas para dividir apartamento perto do campus.', 'link_broken', false, 90),
    ('group', 'Estágios, freelances e serviços', 'Vagas de Estágio Tecnologia', 'Oportunidades de estágio em tecnologia para estudantes.', 'active', false, 3),
    ('group', 'Estágios, freelances e serviços', 'Freelas e Serviços Acadêmicos', 'Revisão de textos, design, monitoria e outros serviços.', 'active', false, 21),
    ('group', 'Estudos e provas', 'Cálculo 1 Turma Aberta', 'Dúvidas, listas e grupos de estudo para Cálculo 1.', 'active', false, 7),
    ('group', 'Estudos e provas', 'Provas Antigas e Resumos', 'Compartilhamento de provas antigas e resumos por disciplina.', 'full', false, 120),
    ('group', 'Estudos e provas', 'Grupo de Estudos Direito Civil', 'Discussão de casos e preparação para as provas de Direito Civil.', 'active', false, 14),
    ('channel', 'Notícias e canais', 'Avisos da Reitoria', 'Comunicados oficiais, calendário acadêmico e recados importantes.', 'active', true, 4),
    ('channel', 'Notícias e canais', 'Notícias do Campus', 'Resumo semanal de eventos, editais e novidades da universidade.', 'active', false, 30),
    ('channel', 'Notícias e canais', 'Editais e Bolsas', 'Divulgação de editais de bolsas, monitoria e iniciação científica.', 'link_broken', false, 75),
    ('group', 'Caronas e transporte', 'Caronas para o Campus', 'Ofereça ou peça carona nos trajetos para a universidade.', 'active', false, 0),
    ('group', 'Caronas e transporte', 'Caronas Fim de Semana', 'Viagens de ida e volta para a cidade natal nos fins de semana.', 'active', false, 10),
    ('group', 'Doações e comunidade', 'Doações Universitárias', 'Doe e receba móveis, roupas, alimentos e materiais de estudo.', 'active', false, 18),
    ('group', 'Doações e comunidade', 'Voluntariado e Ação Social', 'Organização de ações voluntárias feitas por estudantes.', 'active', false, 50),
    ('group', 'Intercâmbio de idiomas', 'Tandem Inglês e Português', 'Pratique inglês com estrangeiros e ajude-os com o português.', 'active', false, 6),
    ('group', 'Intercâmbio de idiomas', 'Espanhol na Prática', 'Conversação em espanhol entre estudantes de todos os níveis.', 'soft_deleted', false, 200),
    ('group', 'Pets', 'Pets do Campus', 'Fotos, adoção e cuidados com os animais que vivem no campus.', 'active', false, 9),
    ('group', 'Pets', 'Adoção Responsável', 'Divulgação de animais para adoção e lares temporários.', 'active', false, 35),
    ('group', 'Diversão e lazer', 'Rolê Universitário', 'Festas, bares, cinema e programação de fim de semana.', 'active', false, 2),
    ('channel', 'Diversão e lazer', 'Agenda Cultural da Cidade', 'Shows, peças, exposições e eventos gratuitos para estudantes.', 'active', false, 12),
    ('group', 'Diversão e lazer', 'Jogos e Esports', 'Montagem de times e campeonatos entre estudantes.', 'active', false, 25)
) as mock(kind, category_name, name, description, status, is_official, days_ago)
join public.categories category on category.name = mock.category_name
on conflict (invite_code) do nothing;
