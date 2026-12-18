-- Contacts are WhatsApp numbers: Brazilian mobiles always have 9 digits after the area code.
alter table public.submissions
  add constraint submissions_contact_whatsapp_brazil_mobile
  check (contact_whatsapp is null or contact_whatsapp !~ '^\+55[0-9]{2}[2-9][0-9]{7}$');

alter table public.reports
  add constraint reports_contact_whatsapp_brazil_mobile
  check (contact_whatsapp is null or contact_whatsapp !~ '^\+55[0-9]{2}[2-9][0-9]{7}$');
