create or replace function public.normalize_invoice_notification_language()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.title := case new.title
    when 'Request approved' then 'Invoice approved for payment'
    when 'Request rejected' then 'Invoice rejected'
    when 'Employee response submitted' then 'Purchasing Officer response submitted'
    else new.title
  end;

  new.message := replace(new.message, 'Request', 'Invoice');
  new.message := replace(new.message, 'request', 'invoice');
  new.message := replace(new.message, 'Employee', 'Purchasing Officer');
  new.message := replace(new.message, 'employee', 'Purchasing Officer');

  return new;
end;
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
      and title in (
        'Approval required',
        'Employee response submitted',
        'Purchasing Officer response submitted'
      );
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
          coalesce(request_row.reference_number, request_row.title, 'Invoice')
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
    when new.status = 'approved' then 'Invoice approved for payment'
    else 'Invoice rejected'
  end;

  notification_message := left(
    coalesce(new.reference_number, new.title, 'Invoice')
    || case
      when new.status = 'approved' then ' has been approved for payment.'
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

drop trigger if exists notifications_normalize_invoice_language on public.notifications;

create trigger notifications_normalize_invoice_language
before insert or update of title, message
on public.notifications
for each row execute function public.normalize_invoice_notification_language();

update public.notifications
set
  title = case title
    when 'Request approved' then 'Invoice approved for payment'
    when 'Request rejected' then 'Invoice rejected'
    when 'Employee response submitted' then 'Purchasing Officer response submitted'
    else title
  end,
  message = replace(
    replace(
      replace(
        replace(message, 'Request', 'Invoice'),
        'request',
        'invoice'
      ),
      'Employee',
      'Purchasing Officer'
    ),
    'employee',
    'Purchasing Officer'
  )
where title in ('Request approved', 'Request rejected', 'Employee response submitted')
  or message like '%request%'
  or message like '%Request%'
  or message like '%employee%'
  or message like '%Employee%';
