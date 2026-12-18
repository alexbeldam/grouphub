begin;

-- Reports and submissions older than one hour stay clear of the insert rate-limit triggers.
delete from public.reports where ip_hash like 'mock-%';
delete from public.submissions where ip_hash like 'mock-%';

insert into public.groups (kind, category_id, name, description, invite_code, status, is_official, listed_at)
select
  mock.kind,
  category.id,
  mock.name,
  mock.description,
  coalesce(mock.invite_code, left(md5('ufmgrupos-mock-' || mock.name), 22)),
  mock.status,
  mock.is_official,
  now() - make_interval(days => mock.days_ago)
from (
  values
    ('group', 'Achados e perdidos', 'Achados e Perdidos Campus Central', 'Perdeu ou achou algo no campus? Avise aqui para devolvermos ao dono.', 'active', true, 2, null),
    ('group', 'Achados e perdidos', 'Achados e Perdidos Biblioteca', 'Itens esquecidos na biblioteca e nas salas de estudo.', 'active', false, 40, null),
    ('group', 'Classificados e trocas', 'Compra e Venda Universitária', 'Livros, calculadoras, eletrônicos e tudo que sobrou do semestre.', 'active', false, 1, null),
    ('group', 'Classificados e trocas', 'Troca de Livros Didáticos', 'Troque seus livros usados por outros do próximo período.', 'full', false, 60, null),
    ('group', 'Moradia', 'Repúblicas e Vagas', 'Vagas em repúblicas e quartos próximos à universidade.', 'active', false, 5, null),
    ('group', 'Moradia', 'Dividir Apartamento', 'Procura de colegas para dividir apartamento perto do campus.', 'link_broken', false, 90, null),
    ('group', 'Moradia', 'Moradia Estudantil Oficial', 'Canal de dúvidas sobre o processo de alocação na moradia estudantil.', 'full', true, 150, null),
    ('group', 'Estágios, freelances e serviços', 'Vagas de Estágio Tecnologia', 'Oportunidades de estágio em tecnologia para estudantes.', 'active', false, 3, null),
    ('group', 'Estágios, freelances e serviços', 'Freelas e Serviços Acadêmicos', 'Revisão de textos, design, monitoria e outros serviços.', 'active', false, 21, null),
    ('group', 'Estudos e provas', 'Cálculo 1 Turma Aberta', 'Dúvidas, listas e grupos de estudo para Cálculo 1.', 'active', false, 7, null),
    ('group', 'Estudos e provas', 'Provas Antigas e Resumos', 'Compartilhamento de provas antigas e resumos por disciplina.', 'full', false, 120, null),
    ('group', 'Estudos e provas', 'Grupo de Estudos Direito Civil', 'Discussão de casos e preparação para as provas de Direito Civil.', 'active', false, 14, null),
    ('group', 'Estudos e provas', 'Álgebra Linear sem descrição', null, 'active', false, 11, null),
    ('channel', 'Notícias e avisos', 'Avisos da Reitoria', 'Comunicados oficiais, calendário acadêmico e recados importantes.', 'active', true, 4, null),
    ('channel', 'Notícias e avisos', 'Notícias do Campus', 'Resumo semanal de eventos, editais e novidades da universidade.', 'active', false, 30, null),
    ('channel', 'Notícias e avisos', 'Editais e Bolsas', 'Divulgação de editais de bolsas, monitoria e iniciação científica.', 'link_broken', false, 75, null),
    ('channel', 'Notícias e avisos', 'Canal Pedagogia', null, 'active', false, 16, 'Canal_Pedagogia-Avisos2026'),
    ('group', 'Caronas e transporte', 'Caronas para o Campus', 'Ofereça ou peça carona nos trajetos para a universidade.', 'active', false, 0, null),
    ('group', 'Caronas e transporte', 'Caronas Fim de Semana', 'Viagens de ida e volta para a cidade natal nos fins de semana.', 'active', false, 10, null),
    ('group', 'Doações e comunidade', 'Doações Universitárias', 'Doe e receba móveis, roupas, alimentos e materiais de estudo.', 'active', false, 18, null),
    ('group', 'Doações e comunidade', 'Voluntariado e Ação Social', 'Organização de ações voluntárias feitas por estudantes.', 'active', false, 50, null),
    ('channel', 'Doações e comunidade', 'Campanhas Solidárias', 'Campanhas de arrecadação e mutirões organizados pela comunidade.', 'soft_deleted', true, 180, null),
    ('group', 'Intercâmbio de idiomas', 'Tandem Inglês e Português', 'Pratique inglês com estrangeiros e ajude-os com o português.', 'active', false, 6, null),
    ('group', 'Intercâmbio de idiomas', 'Espanhol na Prática', 'Conversação em espanhol entre estudantes de todos os níveis.', 'soft_deleted', false, 200, null),
    ('group', 'Pets', 'Pets do Campus', 'Fotos, adoção e cuidados com os animais que vivem no campus.', 'active', false, 9, null),
    ('group', 'Pets', 'Adoção Responsável', 'Divulgação de animais para adoção e lares temporários.', 'active', false, 35, null),
    ('group', 'Vida universitária', 'Calouros e Veteranos', 'Dicas para quem está chegando e para quem já conhece o campus.', 'active', true, 8, null),
    ('group', 'Vida universitária', 'Atléticas e Centros Acadêmicos', 'Eventos, treinos e chamadas das atléticas e dos centros acadêmicos.', 'full', false, 45, null),
    ('channel', 'Vida universitária', 'Canal da Biblioteca Central', 'Horários, novidades do acervo e avisos de manutenção.', 'link_broken', true, 100, null),
    ('group', 'Lazer e eventos', 'Rolê Universitário', 'Festas, bares, cinema e programação de fim de semana.', 'active', false, 2, null),
    ('channel', 'Lazer e eventos', 'Agenda Cultural da Cidade', 'Shows, peças, exposições e eventos gratuitos para estudantes.', 'active', false, 12, null),
    ('group', 'Lazer e eventos', 'Jogos e Esports', 'Montagem de times e campeonatos entre estudantes.', 'active', false, 25, null),
    (
      'group',
      'Lazer e eventos',
      left(repeat('Grupo com um nome extremamente longo para testar quebra de linha ', 3), 100),
      left(repeat('Descrição bem longa para verificar como o cartão e o detalhe lidam com o limite máximo de caracteres. ', 4), 300),
      'active',
      false,
      13,
      'Abcdefghij0123456789Abcdefghij01234'
    ),
    ('channel', 'Lazer e eventos', 'Canal com código de convite máximo', 'Canal cujo código de convite usa o tamanho máximo permitido.', 'active', false, 400, 'Canal_Longo-Quarenta_Caracteres-Teste001')
) as mock(kind, category_name, name, description, status, is_official, days_ago, invite_code)
join public.categories category on category.name = mock.category_name
on conflict (invite_code) do nothing;

insert into public.reports (
  group_id,
  reason,
  new_invite_code,
  is_group_admin,
  details,
  contact_whatsapp,
  is_contact_consented,
  ip_hash,
  created_at
)
select
  listing.id,
  mock.reason,
  mock.new_invite_code,
  mock.reason = 'admin_takedown',
  mock.details,
  mock.contact_whatsapp,
  mock.contact_whatsapp is not null,
  'mock-' || md5(mock.group_name || mock.reason || mock.hours_ago::text),
  now() - make_interval(hours => mock.hours_ago)
from (
  values
    ('Achados e Perdidos Campus Central', 'broken_link', null, null, null, 3),
    ('Achados e Perdidos Campus Central', 'broken_link', 'NovoCodigoAchados123456', 'O link antigo expirou, segue o novo convite.', '+5511912345678', 5),
    ('Achados e Perdidos Campus Central', 'broken_link', null, 'Aparece que o link foi revogado pelo administrador.', null, 7),
    ('Achados e Perdidos Campus Central', 'full', null, null, null, 4),
    ('Dividir Apartamento', 'broken_link', 'Novo_Convite-Moradia_2026x', null, null, 30),
    ('Troca de Livros Didáticos', 'not_full', null, 'Saí do grupo hoje e vi que há vagas sobrando.', null, 6),
    ('Troca de Livros Didáticos', 'not_full', null, null, null, 10),
    ('Repúblicas e Vagas', 'abusive', null, 'Spam constante de anúncios falsos de vagas.', null, 12),
    ('Repúblicas e Vagas', 'abusive', null, 'Mensagens com golpes de aluguel antecipado.', '+351912345678', 14),
    ('Rolê Universitário', 'admin_takedown', null, 'Sou admin e o grupo foi criado por engano, peço a remoção.', '+5511987001122', 9),
    ('Compra e Venda Universitária', 'admin_takedown', null, 'Quero remover o grupo antigo, vou criar um novo com regras melhores.', '+14155550123', 48),
    ('Avisos da Reitoria', 'broken_link', 'CanalReitoria_Novo-2026abcd', 'O canal foi recriado com um novo endereço.', '+5531955001122', 20),
    ('Avisos da Reitoria', 'abusive', null, null, null, 26),
    ('Espanhol na Prática', 'full', null, null, null, 72),
    ('Tandem Inglês e Português', 'full', null, 'O grupo chegou ao limite de membros.', null, 15),
    ('Notícias do Campus', 'broken_link', null, null, null, 100),
    ('Editais e Bolsas', 'broken_link', 'Editais_Novo-Link-2026abcd', null, null, 200),
    ('Atléticas e Centros Acadêmicos', 'not_full', null, null, null, 18),
    ('Canal da Biblioteca Central', 'broken_link', null, 'Ao clicar no link aparece que o canal não existe mais.', null, 33),
    (
      'Agenda Cultural da Cidade',
      'abusive',
      null,
      left(repeat('Relato longo sobre conteúdo impróprio recorrente neste canal, com vários exemplos. ', 5), 300),
      '+5541999887766',
      52
    ),
    ('Pets do Campus', 'admin_takedown', null, 'Fui o criador do grupo e quero encerrar a comunidade.', '+5551988112233', 80)
) as mock(group_name, reason, new_invite_code, details, contact_whatsapp, hours_ago)
join public.groups listing on listing.name = mock.group_name;

insert into public.submissions (
  kind,
  category_id,
  suggested_category_name,
  suggestion_type,
  group_name,
  description,
  invite_code,
  is_content_attested,
  contact_whatsapp,
  is_contact_consented,
  ip_hash,
  created_at
)
select
  mock.kind,
  category.id,
  mock.suggested_category_name,
  mock.suggestion_type,
  mock.group_name,
  mock.description,
  case
    when mock.suggestion_type = 'existing_group'
      then coalesce(mock.invite_code, left(md5('ufmgrupos-mock-submission-' || mock.group_name), 22))
  end,
  mock.suggestion_type = 'existing_group',
  mock.contact_whatsapp,
  mock.contact_whatsapp is not null,
  'mock-' || md5(mock.group_name),
  now() - make_interval(hours => mock.hours_ago)
from (
  values
    ('group', 'Moradia', null, 'existing_group', 'Vagas em Repúblicas Centro', 'Divulgação de vagas em repúblicas próximas ao centro da cidade.', '+5511987654321', 3, null),
    ('group', 'Estudos e provas', null, 'existing_group', 'Física 2 Turma B', null, '+5521991234567', 8, null),
    ('channel', 'Notícias e avisos', null, 'existing_group', 'Agenda de Eventos DCE', 'Canal com os eventos e assembleias do diretório central.', '+5531988776655', 20, 'Canal_Eventos-DCE_2026xyz'),
    ('group', 'Caronas e transporte', null, 'existing_group', 'Caronas Zona Norte', 'Caronas saindo da zona norte em direção ao campus.', '+351912345678', 27, null),
    ('group', 'Pets', null, 'existing_group', 'Passeadores de Cães', null, '+14155550123', 50, null),
    ('group', 'Lazer e eventos', null, 'existing_group', 'Atlética Futsal Feminino', 'Treinos, jogos e convocações do futsal feminino da atlética.', '+5551988112233', 75, null),
    (
      'group',
      'Vida universitária',
      null,
      'existing_group',
      left(repeat('Nome de grupo sugerido muito longo para teste de layout ', 3), 100),
      left(repeat('Descrição longa para verificar o limite máximo de caracteres em uma sugestão. ', 5), 300),
      '+5511966554433',
      90,
      null
    ),
    ('channel', 'Doações e comunidade', null, 'existing_group', 'Canal Doações Campus', null, '+5541977665544', 100, 'Canal_Longo-Quarenta_Caracteres-Teste002'),
    ('group', null, 'Esportes', 'existing_group', 'Corrida no Campus', 'Grupo de corrida com treinos abertos duas vezes por semana.', '+5511944332211', 40, null),
    ('channel', null, 'Cultura e arte', 'existing_group', 'Mostra de Cinema Universitário', 'Canal com a programação da mostra de cinema e debates com diretores.', '+5531933221100', 150, null),
    ('group', 'Moradia', null, 'existing_group', 'Repúblicas Duplicado', 'Sugestão cujo convite já está listado no diretório.', '+5511955443322', 60, left(md5('ufmgrupos-mock-Repúblicas e Vagas'), 22)),
    ('group', 'Caronas e transporte', null, 'existing_group', 'Caronas Interior', 'Caronas entre o campus e cidades do interior.', '+5519988001122', 120, 'Zyxwvutsrq9876543210Zyxwvutsrq98765'),
    ('group', null, 'TI', 'existing_group', 'Comunidade Dev Universitária', 'Troca de projetos, vagas e eventos para quem programa.', '+5511933004455', 200, null),
    ('group', 'Estágios, freelances e serviços', null, 'group_idea', 'Estágio em Engenharia', 'Um grupo para divulgar vagas de estágio específicas para engenharia civil e mecânica.', null, 5, null),
    ('group', 'Estudos e provas', null, 'group_idea', 'Monitoria de Estatística', 'Grupo para organizar monitorias coletivas e tirar dúvidas de estatística básica.', '+5511966554434', 30, null),
    ('group', 'Doações e comunidade', null, 'group_idea', 'Doação de Marmitas', 'Ideia de rede para doar refeições excedentes do restaurante universitário.', null, 100, null),
    ('group', null, 'Saúde mental', 'group_idea', 'Acolhimento Estudantil', 'Espaço de apoio entre estudantes, com dicas de bem-estar e indicação de serviços do campus.', '+5521955443322', 12, null),
    (
      'group',
      'Vida universitária',
      null,
      'group_idea',
      left(repeat('Ideia com nome longo de grupo para teste de layout ', 3), 100),
      left(repeat('Descrição longa da ideia para verificar o limite máximo de caracteres no cartão. ', 5), 300),
      '+5511922003344',
      130,
      null
    ),
    ('group', null, 'Sustentabilidade', 'group_idea', 'Horta Comunitária do Campus', 'Grupo para organizar mutirões e o cuidado da horta comunitária do campus.', null, 160, null)
) as mock(kind, category_name, suggested_category_name, suggestion_type, group_name, description, contact_whatsapp, hours_ago, invite_code)
left join public.categories category on category.name = mock.category_name;

commit;
