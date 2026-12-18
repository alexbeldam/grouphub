begin;
select * from no_plan();

alter table public.submissions disable trigger user;
alter table public.reports disable trigger user;

delete from public.submissions;
delete from public.groups;
delete from public.categories;
insert into public.categories (id, name) values ('00000000-0000-0000-0000-0000000000c1', 'Teste');

select lives_ok(
  $$insert into public.groups (id, category_id, name, invite_code)
    values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000c1', 'Grupo Teste', repeat('a', 22))$$,
  'a minimal valid group is accepted'
);
select is(
  (select status || '/' || kind || '/' || is_official::text from public.groups),
  'active/group/false',
  'group defaults are active, group, not official'
);
select lives_ok(
  $$insert into public.groups (category_id, name, invite_code, kind)
    values ('00000000-0000-0000-0000-0000000000c1', 'Canal Teste', '0029Vb9FtJq4dTnCd3LygR2W', 'channel')$$,
  'a channel code with digits is accepted'
);
select lives_ok(
  $$insert into public.groups (category_id, name, invite_code, kind)
    values ('00000000-0000-0000-0000-0000000000c1', 'Canal Hifen', 'abc_def-ghi_jkl-mnop', 'channel')$$,
  'a channel code may contain underscore and hyphen'
);

select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'ab', repeat('b', 22))$$,
  '%"groups_name_length"%', 'group name shorter than 3 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', '  ab  ', repeat('b', 22))$$,
  '%"groups_name_length"%', 'group name length is measured after trimming'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', repeat('n', 101), repeat('b', 22))$$,
  '%"groups_name_length"%', 'group name longer than 100 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, description) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 22), 'curta')$$,
  '%"groups_description_length"%', 'a description shorter than 10 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, description) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 22), '')$$,
  '%"groups_description_length"%', 'an empty description must be null, not empty'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, description) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 22), repeat('d', 301))$$,
  '%"groups_description_length"%', 'a description longer than 300 is rejected'
);
select lives_ok(
  $$insert into public.groups (category_id, name, invite_code, description) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo Desc', repeat('c', 22), repeat('d', 10))$$,
  'a description of 10 is accepted'
);
select throws_ok(
  $$insert into public.groups (category_id, name, invite_code, kind) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 22), 'broadcast')$$,
  '23514', null, 'an unknown kind is rejected'
);
select throws_ok(
  $$insert into public.groups (category_id, name, invite_code, status) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 22), 'archived')$$,
  '23514', null, 'an unknown status is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 14))$$,
  '%"groups_invite_code_format"%', 'a group code shorter than 15 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', repeat('b', 36))$$,
  '%"groups_invite_code_format"%', 'a group code longer than 35 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', 'abc-def-ghi-jkl-mno')$$,
  '%"groups_invite_code_format"%', 'a group code with a hyphen is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, kind) values ('00000000-0000-0000-0000-0000000000c1', 'Canal X', repeat('b', 41), 'channel')$$,
  '%"groups_invite_code_format"%', 'a channel code longer than 40 is rejected'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, kind, status) values ('00000000-0000-0000-0000-0000000000c1', 'Canal X', repeat('e', 22), 'channel', 'full')$$,
  '%"groups_channel_never_full"%', 'a channel can never be full'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, status) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo Sd', repeat('a', 22), 'soft_deleted')$$,
  '%"groups_invite_code_key"%', 'invite codes are unique across all statuses'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code, kind) values ('00000000-0000-0000-0000-0000000000c1', 'Canal Dup', repeat('a', 22), 'channel')$$,
  '%"groups_invite_code_key"%', 'invite codes are unique across kinds'
);
select throws_like(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000c1', 'Grupo X', null)$$,
  '%"invite_code"%not-null%', 'invite_code is required'
);
select throws_ok(
  $$insert into public.groups (category_id, name, invite_code) values ('00000000-0000-0000-0000-0000000000d1', 'Grupo X', repeat('b', 22))$$,
  '23503', null, 'category must exist'
);
select throws_ok(
  $$delete from public.categories where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '23503', null, 'a category in use cannot be deleted'
);

select lives_ok(
  $$insert into public.submissions
      (kind, category_id, suggestion_type, group_name, description, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('group', '00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', 'Descricao valida', repeat('s', 22), true, '+5511912345678', true, 'h')$$,
  'a valid existing_group submission is accepted'
);
select lives_ok(
  $$insert into public.submissions
      (kind, suggested_category_name, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('channel', 'Nova Categoria', 'existing_group', 'Canal Sub', 'abc_def-ghi_jkl-mnop', true, '+14155552671', true, 'h')$$,
  'a channel submission proposing a new category with no description is accepted'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  'a valid group_idea is accepted'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia 2', repeat('p', 20), '+5511912345678', true, 'h')$$,
  'many group_ideas can share a null invite code'
);

select throws_like(
  $$insert into public.submissions (suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '%"submissions_category_exclusive"%', 'a category choice is required'
);
select throws_like(
  $$insert into public.submissions (category_id, suggested_category_name, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'Outra', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '%"submissions_category_exclusive"%', 'an existing and a new category together are rejected'
);
select throws_like(
  $$insert into public.submissions (suggested_category_name, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('a', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '%"submissions_suggested_category_name_length"%', 'a suggested category name shorter than 2 is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'ab', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '%"submissions_group_name_length"%', 'a submission group name shorter than 3 is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 19), '+5511912345678', true, 'h')$$,
  '%"submissions_description_by_type"%', 'a group_idea pitch shorter than 20 is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', '+5511912345678', true, 'h')$$,
  '%"submissions_description_by_type"%', 'a group_idea pitch is required'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, description, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', 'curta', repeat('t', 22), true, '+5511912345678', true, 'h')$$,
  '%"submissions_description_by_type"%', 'an existing_group description shorter than 10 is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, invite_code, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), repeat('t', 22), '+5511912345678', true, 'h')$$,
  '%"check_invite_code_by_type"%', 'a group_idea cannot carry an invite code'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', true, '+5511912345678', true, 'h')$$,
  '%"check_invite_code_by_type"%', 'an existing_group needs an invite code'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', 'abc_def-ghi_jkl-mnop', true, '+5511912345678', true, 'h')$$,
  '%"check_invite_code_by_type"%', 'a group code follows the group alphabet'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', repeat('u', 22), false, '+5511912345678', true, 'h')$$,
  '%"check_attestation_by_type"%', 'an existing_group must be attested'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', repeat('u', 22), true, '+5511912345678', false, 'h')$$,
  '%"check_contact_consent"%', 'a number without consent is rejected on submissions'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', repeat('u', 22), true, true, 'h')$$,
  '%"check_contact_consent"%', 'consent without a number is rejected on submissions'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested,  ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', repeat('u', 22), true,  'h')$$,
  '%"submissions_existing_group_contact"%', 'an existing_group needs a contact'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, is_content_attested, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), true, 'h')$$,
  '%"check_attestation_by_type"%', 'a group_idea cannot be attested'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description,  ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20),  'h')$$,
  'a group_idea without contact is accepted'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  'a group_idea with contact and consent is accepted'
);
select throws_like(
  $$insert into public.submissions (kind, category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('channel', '00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '%"submissions_group_idea_kind"%', 'channel ideas are not supported'
);
select throws_ok(
  $$insert into public.submissions (kind, category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('x', '00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '23514', null, 'an unknown submission kind is rejected'
);
select throws_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'poll', 'Ideia', repeat('p', 20), '+5511912345678', true, 'h')$$,
  '23514', null, 'an unknown suggestion type is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '11912345678', true, 'h')$$,
  '%"submissions_contact_whatsapp_e164"%', 'a local phone number is rejected'
);
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+12345678901234567', true, 'h')$$,
  '%"submissions_contact_whatsapp_e164"%', 'a phone number over 15 digits is rejected'
);
select hasnt_column('public', 'submissions', 'is_group_admin', 'the role column is gone from submissions');
select has_column('public', 'reports', 'is_group_admin', 'reports keep the admin claim');
select throws_like(
  $$insert into public.submissions (category_id, suggestion_type, group_name, description, contact_whatsapp, is_contact_consented)
    values ('00000000-0000-0000-0000-0000000000c1', 'group_idea', 'Ideia', repeat('p', 20), '+5511912345678', true)$$,
  '%"ip_hash"%not-null%', 'ip_hash is required on submissions'
);
select throws_like(
  $$insert into public.submissions
      (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Grupo Sub', repeat('s', 22), true, '+5511912345678', true, 'h')$$,
  '%"submissions_invite_code_key"%', 'a pending invite code cannot be submitted twice'
);

select lives_ok(
  $$insert into public.reports (group_id, reason, ip_hash) values ('00000000-0000-0000-0000-0000000000a1', 'abusive', 'h')$$,
  'a minimal report is accepted'
);
select lives_ok(
  $$insert into public.reports (group_id, reason, new_invite_code, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'broken_link', repeat('r', 22), '+5511912345678', true, 'h')$$,
  'a broken_link report with a new code is accepted'
);
select lives_ok(
  $$insert into public.reports (group_id, reason, is_group_admin, details, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'admin_takedown', true, 'Sou administrador do grupo', '+5511912345678', true, 'h')$$,
  'a complete admin_takedown report is accepted'
);
select throws_ok(
  $$insert into public.reports (group_id, reason, ip_hash) values ('00000000-0000-0000-0000-0000000000a1', 'spam', 'h')$$,
  '23514', null, 'an unknown reason is rejected'
);
select throws_like(
  $$insert into public.reports (group_id, reason, new_invite_code, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', repeat('r', 22), 'h')$$,
  '%"reports_new_invite_code_only_broken_link"%', 'a new code is only allowed for broken_link'
);
select throws_like(
  $$insert into public.reports (group_id, reason, new_invite_code, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'broken_link', 'short', 'h')$$,
  '%"reports_new_invite_code_format"%', 'a malformed new code is rejected'
);
select throws_like(
  $$insert into public.reports (group_id, reason, details, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', 'curta', 'h')$$,
  '%"reports_details_length"%', 'report details shorter than 10 are rejected'
);
select throws_like(
  $$insert into public.reports (group_id, reason, details, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', '', 'h')$$,
  '%"reports_details_length"%', 'empty report details must be null'
);
select throws_like(
  $$insert into public.reports (group_id, reason, is_group_admin, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'admin_takedown', true, '+5511912345678', true, 'h')$$,
  '%"reports_details_required_for_takedown"%', 'an admin_takedown needs details'
);
select throws_like(
  $$insert into public.reports (group_id, reason, is_group_admin, details, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'admin_takedown', true, 'Sou administrador do grupo', 'h')$$,
  '%"reports_contact_required_for_takedown"%', 'an admin_takedown needs a contact'
);
select throws_like(
  $$insert into public.reports (group_id, reason, is_group_admin, details, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'admin_takedown', false, 'Sou administrador do grupo', '+5511912345678', true, 'h')$$,
  '%"reports_admin_claim"%', 'an admin_takedown must claim admin'
);
select throws_like(
  $$insert into public.reports (group_id, reason, is_group_admin, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', true, 'h')$$,
  '%"reports_admin_claim"%', 'only an admin_takedown may claim admin'
);
select throws_like(
  $$insert into public.reports (group_id, reason, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', '+0123', true, 'h')$$,
  '%"reports_contact_e164"%', 'a malformed report contact is rejected'
);
select throws_like(
  $$insert into public.reports (group_id, reason) values ('00000000-0000-0000-0000-0000000000a1', 'abusive')$$,
  '%"ip_hash"%not-null%', 'ip_hash is required on reports'
);
select throws_ok(
  $$insert into public.reports (group_id, reason, ip_hash) values ('00000000-0000-0000-0000-0000000000b1', 'abusive', 'h')$$,
  '23503', null, 'the reported group must exist'
);
select is(
  (select status from public.groups where id = '00000000-0000-0000-0000-0000000000a1'),
  'active',
  'reports never change a group status'
);
delete from public.groups where id = '00000000-0000-0000-0000-0000000000a1';
select is(
  (select count(*)::int from public.reports),
  0,
  'deleting a group cascades to its reports'
);

select throws_like(
  $$insert into public.reports (group_id, reason, contact_whatsapp, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', '+5511912345678', 'h')$$,
  '%"check_contact_consent"%', 'a report number without consent is rejected'
);
select throws_like(
  $$insert into public.reports (group_id, reason, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'abusive', true, 'h')$$,
  '%"check_contact_consent"%', 'report consent without a number is rejected'
);

select throws_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Fixo Teste', repeat('q', 22), true, '+553133334444', true, 'h')$$,
  '23514', null, 'a Brazilian landline contact is rejected on submissions'
);
select throws_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Sem Nove', repeat('r', 22), true, '+553199998888', true, 'h')$$,
  '23514', null, 'a Brazilian mobile without the 9 is rejected on submissions'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Com Nove', repeat('v', 22), true, '+5531999998888', true, 'h')$$,
  'a Brazilian mobile with the 9 is accepted on submissions'
);
select lives_ok(
  $$insert into public.submissions (category_id, suggestion_type, group_name, invite_code, is_content_attested, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000c1', 'existing_group', 'Portugal', repeat('t', 22), true, '+351912345678', true, 'h')$$,
  'a foreign number is not affected by the Brazilian rule'
);
select throws_ok(
  $$insert into public.reports (group_id, reason, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'broken_link', '+553133334444', true, 'h')$$,
  '23514', null, 'a Brazilian landline contact is rejected on reports'
);
select throws_ok(
  $$insert into public.reports (group_id, reason, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a1', 'broken_link', '+553199998888', true, 'h')$$,
  '23514', null, 'a Brazilian mobile without the 9 is rejected on reports'
);
insert into public.groups (id, category_id, name, invite_code)
values ('00000000-0000-0000-0000-0000000000a9', '00000000-0000-0000-0000-0000000000c1', 'Grupo Relatado', repeat('x', 22));
select lives_ok(
  $$insert into public.reports (group_id, reason, new_invite_code, contact_whatsapp, is_contact_consented, ip_hash)
    values ('00000000-0000-0000-0000-0000000000a9', 'broken_link', repeat('w', 22), '+5531999998888', true, 'h')$$,
  'a Brazilian mobile with the 9 is accepted on reports'
);

select * from finish();
rollback;
