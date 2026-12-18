-- Hosted projects may not apply default privileges to service_role, so the Edge Functions need explicit grants.
grant select on public.groups to service_role;
grant insert on public.reports, public.submissions to service_role;
