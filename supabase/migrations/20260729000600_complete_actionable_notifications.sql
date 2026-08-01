create or replace function public.complete_change_request_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'open' and new.status <> 'open' then
    update public.notifications
    set read_at = coalesce(read_at, now())
    where recipient_id = old.requested_from
      and change_request_id = old.id
      and read_at is null
      and title in ('Changes requested');
  end if;

  return new;
end;
$$;

drop trigger if exists change_requests_complete_notifications on public.change_requests;

create trigger change_requests_complete_notifications
after update of status
on public.change_requests
for each row execute function public.complete_change_request_notifications();
