create function public.dismiss_submission(submission_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  pending public.submissions;
begin
  select * into pending from public.submissions where id = submission_id for update;
  if not found then
    perform public.raise_api_error('NOT_FOUND');
  end if;

  delete from public.submissions where id = submission_id;
end;
$$;

revoke all on function public.dismiss_submission(uuid) from public, anon;
grant execute on function public.dismiss_submission(uuid) to authenticated;
