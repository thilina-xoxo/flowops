create or replace function public.approval_stage_label(p_stage public.approval_stage)
returns text
language sql
immutable
as $$
  select case p_stage
    when 'manager' then 'Manager'
    when 'finance' then 'Finance'
    when 'director' then 'Director'
  end
$$;

create or replace function public.sync_approval_step_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  request_row public.requests%rowtype;
  stage_label text;
begin
  if tg_op = 'UPDATE'
    and old.status = 'active'
    and new.status <> 'active' then
    update public.notifications
    set read_at = coalesce(read_at, now())
    where recipient_id = old.assigned_approver_id
      and request_id = old.request_id
      and read_at is null
      and title in ('Approval required', 'Employee response submitted');
  end if;

  if new.status = 'active'
    and (
      tg_op = 'INSERT'
      or old.status is distinct from new.status
      or old.assigned_approver_id is distinct from new.assigned_approver_id
    ) then
    select *
    into request_row
    from public.requests
    where id = new.request_id;

    if request_row.id is not null then
      stage_label := public.approval_stage_label(new.stage);

      insert into public.notifications (
        recipient_id,
        actor_id,
        request_id,
        title,
        message
      )
      select
        new.assigned_approver_id,
        request_row.requested_by,
        request_row.id,
        'Approval required',
        left(
          coalesce(request_row.reference_number, request_row.title, 'Request')
          || ' is ready for '
          || stage_label
          || ' review.',
          500
        )
      where not exists (
        select 1
        from public.notifications existing_notification
        where existing_notification.recipient_id = new.assigned_approver_id
          and existing_notification.request_id = request_row.id
          and existing_notification.title = 'Approval required'
          and existing_notification.read_at is null
      );
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.notify_requester_on_final_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  notification_title text;
  notification_message text;
begin
  if new.status = old.status or new.status not in ('approved', 'rejected') then
    return new;
  end if;

  notification_title := case
    when new.status = 'approved' then 'Request approved'
    else 'Request rejected'
  end;

  notification_message := left(
    coalesce(new.reference_number, new.title, 'Request')
    || case
      when new.status = 'approved' then ' has been approved.'
      else ' has been rejected.'
    end,
    500
  );

  insert into public.notifications (
    recipient_id,
    request_id,
    title,
    message
  )
  values (
    new.requested_by,
    new.id,
    notification_title,
    notification_message
  );

  return new;
end;
$$;

drop trigger if exists approval_steps_sync_notifications on public.approval_steps;

create trigger approval_steps_sync_notifications
after insert or update of status, assigned_approver_id
on public.approval_steps
for each row execute function public.sync_approval_step_notifications();

drop trigger if exists requests_notify_final_status on public.requests;

create trigger requests_notify_final_status
after update of status
on public.requests
for each row execute function public.notify_requester_on_final_status();

insert into public.notifications (
  recipient_id,
  actor_id,
  request_id,
  title,
  message
)
select
  approval_step.assigned_approver_id,
  request_row.requested_by,
  request_row.id,
  'Approval required',
  left(
    coalesce(request_row.reference_number, request_row.title, 'Request')
    || ' is ready for '
    || public.approval_stage_label(approval_step.stage)
    || ' review.',
    500
  )
from public.approval_steps approval_step
join public.requests request_row on request_row.id = approval_step.request_id
where approval_step.status = 'active'
  and not exists (
    select 1
    from public.notifications existing_notification
    where existing_notification.recipient_id = approval_step.assigned_approver_id
      and existing_notification.request_id = request_row.id
      and existing_notification.title = 'Approval required'
      and existing_notification.read_at is null
  );
