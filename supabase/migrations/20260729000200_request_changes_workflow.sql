alter table public.approval_steps
  drop constraint if exists approval_steps_request_id_step_order_key;

alter table public.approval_steps
  drop constraint if exists approval_steps_request_id_stage_key;

create unique index if not exists approval_steps_open_request_order_idx
on public.approval_steps(request_id, step_order)
where status in ('pending', 'active', 'changes_requested');

create unique index if not exists approval_steps_open_request_stage_idx
on public.approval_steps(request_id, stage)
where status in ('pending', 'active', 'changes_requested');

create type public.change_request_type as enum (
  'clarification',
  'supporting_document',
  'correct_request_details',
  'additional_information',
  'other'
);

create type public.change_response_mode as enum (
  'reply_only',
  'upload_supporting_document',
  'edit_selected_fields',
  'edit_and_attach_documents'
);

create type public.change_request_status as enum (
  'open',
  'responded',
  'resolved',
  'cancelled'
);

create table public.change_requests (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  approval_step_id uuid not null references public.approval_steps(id) on delete restrict,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  requested_from uuid not null references public.profiles(id) on delete restrict,
  requested_stage public.approval_stage not null,
  request_type public.change_request_type not null,
  message text not null,
  response_mode public.change_response_mode not null,
  allowed_fields text[] not null default '{}'::text[],
  status public.change_request_status not null default 'open',
  response_message text,
  responded_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint change_requests_message_length check (char_length(trim(message)) between 1 and 1000),
  constraint change_requests_response_message_length check (
    response_message is null or char_length(trim(response_message)) between 1 and 1000
  ),
  constraint change_requests_allowed_fields_known check (
    allowed_fields <@ array[
      'title',
      'business_justification',
      'amount',
      'currency',
      'department',
      'required_by',
      'category',
      'supplier_name',
      'cost_center',
      'reference_number'
    ]::text[]
  ),
  constraint change_requests_allowed_fields_required_for_edit check (
    response_mode not in ('edit_selected_fields', 'edit_and_attach_documents')
    or array_length(allowed_fields, 1) > 0
  ),
  constraint change_requests_responded_fields check (
    (status in ('responded', 'resolved') and responded_at is not null)
    or (status not in ('responded', 'resolved'))
  )
);

create unique index change_requests_one_open_per_request_idx
on public.change_requests(request_id)
where status = 'open';

create index change_requests_requested_from_status_idx
on public.change_requests(requested_from, status, created_at desc);

create index change_requests_step_id_idx
on public.change_requests(approval_step_id);

create trigger change_requests_set_updated_at
before update on public.change_requests
for each row execute function public.set_updated_at();

create table public.change_request_attachments (
  change_request_id uuid not null references public.change_requests(id) on delete cascade,
  attachment_id uuid not null references public.attachments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (change_request_id, attachment_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  request_id uuid references public.requests(id) on delete cascade,
  change_request_id uuid references public.change_requests(id) on delete cascade,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_title_length check (char_length(trim(title)) between 1 and 160),
  constraint notifications_message_length check (char_length(trim(message)) between 1 and 500)
);

create index notifications_recipient_unread_idx
on public.notifications(recipient_id, read_at, created_at desc);

alter table public.change_requests enable row level security;
alter table public.change_request_attachments enable row level security;
alter table public.notifications enable row level security;

create policy "Users can read permitted change requests"
on public.change_requests
for select
to authenticated
using (
  requested_by = auth.uid()
  or requested_from = auth.uid()
  or public.is_admin()
);

create policy "Users can read permitted change request attachments"
on public.change_request_attachments
for select
to authenticated
using (
  exists (
    select 1
    from public.change_requests change_request
    where change_request.id = change_request_attachments.change_request_id
      and (
        change_request.requested_by = auth.uid()
        or change_request.requested_from = auth.uid()
        or public.is_admin()
      )
  )
);

create policy "Users can read their notifications"
on public.notifications
for select
to authenticated
using (recipient_id = auth.uid());

create or replace function public.request_status_for_stage(p_stage public.approval_stage)
returns public.request_status
language sql
immutable
as $$
  select case p_stage
    when 'manager' then 'pending_manager'::public.request_status
    when 'finance' then 'pending_finance'::public.request_status
    when 'director' then 'pending_director'::public.request_status
  end
$$;

create or replace function public.resolve_approver_for_stage(
  p_stage public.approval_stage,
  p_requester public.profiles
)
returns uuid
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  approver_id uuid;
begin
  if p_stage = 'manager' then
    approver_id := p_requester.manager_id;
  elsif p_stage = 'finance' then
    select id
    into approver_id
    from public.profiles
    where role = 'finance'
      and is_active = true
    order by full_name, id
    limit 1;
  elsif p_stage = 'director' then
    select id
    into approver_id
    from public.profiles
    where role = 'director'
      and is_active = true
    order by full_name, id
    limit 1;
  end if;

  return approver_id;
end;
$$;

create or replace function public.request_changes_for_approval_step(
  p_approval_step_id uuid,
  p_request_type public.change_request_type,
  p_message text,
  p_response_mode public.change_response_mode,
  p_allowed_fields text[] default '{}'::text[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_profile public.profiles%rowtype;
  step_row public.approval_steps%rowtype;
  request_row public.requests%rowtype;
  requester_profile public.profiles%rowtype;
  change_request_id uuid;
begin
  if nullif(trim(p_message), '') is null then
    raise exception 'A reviewer message is required.';
  end if;

  select *
  into actor_profile
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if actor_profile.id is null or actor_profile.role not in ('manager', 'finance', 'director') then
    raise exception 'Only an active assigned reviewer can request changes.';
  end if;

  select *
  into step_row
  from public.approval_steps
  where id = p_approval_step_id
  for update;

  if step_row.id is null then
    raise exception 'Approval step not found.';
  end if;

  if step_row.assigned_approver_id <> actor_profile.id then
    raise exception 'This approval step is not assigned to the authenticated reviewer.';
  end if;

  if step_row.stage::text <> actor_profile.role::text then
    raise exception 'The authenticated reviewer does not own this approval stage.';
  end if;

  if step_row.status <> 'active' then
    raise exception 'Only active approval steps can request changes.';
  end if;

  select *
  into request_row
  from public.requests
  where id = step_row.request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.status <> public.request_status_for_stage(step_row.stage) then
    raise exception 'The request is not awaiting this reviewer stage.';
  end if;

  select *
  into requester_profile
  from public.profiles
  where id = request_row.requested_by
  for update;

  if requester_profile.id is null then
    raise exception 'Request owner profile not found.';
  end if;

  if exists (
    select 1
    from public.approval_steps later_step
    where later_step.request_id = request_row.id
      and later_step.step_order > step_row.step_order
      and later_step.status = 'active'
  ) then
    raise exception 'Later approval stages cannot be active while requesting changes.';
  end if;

  update public.approval_steps
  set status = 'changes_requested'
  where id = step_row.id;

  update public.requests
  set status = 'awaiting_employee_response'
  where id = request_row.id;

  insert into public.change_requests (
    request_id,
    approval_step_id,
    requested_by,
    requested_from,
    requested_stage,
    request_type,
    message,
    response_mode,
    allowed_fields
  )
  values (
    request_row.id,
    step_row.id,
    actor_profile.id,
    requester_profile.id,
    step_row.stage,
    p_request_type,
    trim(p_message),
    p_response_mode,
    coalesce(p_allowed_fields, '{}'::text[])
  )
  returning id into change_request_id;

  insert into public.notifications (
    recipient_id,
    actor_id,
    request_id,
    change_request_id,
    title,
    message
  )
  values (
    requester_profile.id,
    actor_profile.id,
    request_row.id,
    change_request_id,
    'Changes requested',
    left(coalesce(request_row.reference_number, request_row.title, 'Request') || ': ' || trim(p_message), 500)
  );

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    request_row.id,
    actor_profile.id,
    'changes_requested',
    public.request_status_for_stage(step_row.stage),
    'awaiting_employee_response',
    jsonb_build_object(
      'source', 'request_changes_workflow',
      'change_request_id', change_request_id,
      'approval_step_id', step_row.id,
      'requested_stage', step_row.stage,
      'reviewer_id', actor_profile.id,
      'request_type', p_request_type,
      'response_mode', p_response_mode,
      'allowed_fields', coalesce(p_allowed_fields, '{}'::text[])
    )
  );

  return change_request_id;
end;
$$;

create or replace function public.submit_employee_change_response(
  p_change_request_id uuid,
  p_response_message text default null,
  p_title text default null,
  p_business_justification text default null,
  p_amount numeric default null,
  p_currency text default null,
  p_required_by date default null,
  p_category text default null,
  p_supplier_name text default null,
  p_cost_center text default null,
  p_reference_number text default null,
  p_attachment_ids uuid[] default '{}'::uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_profile public.profiles%rowtype;
  change_row public.change_requests%rowtype;
  request_row public.requests%rowtype;
  step_row public.approval_steps%rowtype;
  rule_row public.workflow_rules%rowtype;
  stage_value public.approval_stage;
  approver_id uuid;
  step_index integer := 1;
  next_status public.request_status;
  corrected_fields text[] := '{}'::text[];
  material_changed boolean := false;
  attachment_id uuid;
begin
  select *
  into actor_profile
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if actor_profile.id is null then
    raise exception 'An active profile is required to respond to changes.';
  end if;

  select *
  into change_row
  from public.change_requests
  where id = p_change_request_id
  for update;

  if change_row.id is null then
    raise exception 'Change request not found.';
  end if;

  if change_row.requested_from <> actor_profile.id then
    raise exception 'Only the request owner can respond to requested changes.';
  end if;

  if change_row.status <> 'open' then
    raise exception 'This change request has already been answered.';
  end if;

  select *
  into request_row
  from public.requests
  where id = change_row.request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.status <> 'awaiting_employee_response' then
    raise exception 'The request is not awaiting an employee response.';
  end if;

  select *
  into step_row
  from public.approval_steps
  where id = change_row.approval_step_id
  for update;

  if step_row.id is null or step_row.status <> 'changes_requested' then
    raise exception 'The requesting approval step is not paused for employee response.';
  end if;

  if change_row.response_mode = 'reply_only' and nullif(trim(coalesce(p_response_message, '')), '') is null then
    raise exception 'A response message is required.';
  end if;

  if array_length(coalesce(p_attachment_ids, '{}'::uuid[]), 1) is not null
    and change_row.response_mode not in ('upload_supporting_document', 'edit_and_attach_documents') then
    raise exception 'Attachments are not permitted for this response.';
  end if;

  if p_title is not null and p_title is distinct from request_row.title then
    corrected_fields := array_append(corrected_fields, 'title');
  end if;
  if p_business_justification is not null and p_business_justification is distinct from request_row.business_justification then
    corrected_fields := array_append(corrected_fields, 'business_justification');
    material_changed := true;
  end if;
  if p_amount is not null and p_amount is distinct from request_row.amount then
    corrected_fields := array_append(corrected_fields, 'amount');
    material_changed := true;
  end if;
  if p_currency is not null and p_currency is distinct from request_row.currency then
    corrected_fields := array_append(corrected_fields, 'currency');
    material_changed := true;
  end if;
  if 'department' = any(change_row.allowed_fields)
    and actor_profile.department_id is not null
    and actor_profile.department_id is distinct from request_row.department_id then
    corrected_fields := array_append(corrected_fields, 'department');
    material_changed := true;
  end if;
  if p_required_by is not null and p_required_by is distinct from request_row.required_by then
    corrected_fields := array_append(corrected_fields, 'required_by');
  end if;
  if p_category is not null and p_category is distinct from request_row.category then
    corrected_fields := array_append(corrected_fields, 'category');
    material_changed := true;
  end if;
  if p_supplier_name is not null and p_supplier_name is distinct from request_row.supplier_name then
    corrected_fields := array_append(corrected_fields, 'supplier_name');
  end if;
  if p_cost_center is not null and p_cost_center is distinct from request_row.cost_center then
    corrected_fields := array_append(corrected_fields, 'cost_center');
  end if;
  if p_reference_number is not null and p_reference_number is distinct from request_row.reference_number then
    corrected_fields := array_append(corrected_fields, 'reference_number');
  end if;

  if array_length(corrected_fields, 1) is not null
    and change_row.response_mode not in ('edit_selected_fields', 'edit_and_attach_documents') then
    raise exception 'Field corrections are not permitted for this response.';
  end if;

  if array_length(corrected_fields, 1) is not null
    and not (corrected_fields <@ change_row.allowed_fields) then
    raise exception 'One or more corrected fields were not approved by the reviewer.';
  end if;

  foreach attachment_id in array coalesce(p_attachment_ids, '{}'::uuid[]) loop
    if not exists (
      select 1
      from public.attachments attachment
      where attachment.id = attachment_id
        and attachment.request_id = request_row.id
        and attachment.uploaded_by = actor_profile.id
    ) then
      raise exception 'One or more attachments are not valid for this response.';
    end if;

    insert into public.change_request_attachments(change_request_id, attachment_id)
    values (change_row.id, attachment_id)
    on conflict do nothing;
  end loop;

  update public.requests
  set
    title = coalesce(nullif(trim(p_title), ''), title),
    business_justification = coalesce(nullif(trim(p_business_justification), ''), business_justification),
    amount = coalesce(p_amount, amount),
    currency = coalesce(nullif(trim(p_currency), ''), currency),
    department_id = case
      when 'department' = any(change_row.allowed_fields) and actor_profile.department_id is not null
        then actor_profile.department_id
      else department_id
    end,
    required_by = coalesce(p_required_by, required_by),
    category = coalesce(nullif(trim(p_category), ''), category),
    supplier_name = coalesce(nullif(trim(p_supplier_name), ''), supplier_name),
    cost_center = coalesce(nullif(trim(p_cost_center), ''), cost_center),
    reference_number = coalesce(nullif(trim(p_reference_number), ''), reference_number)
  where id = request_row.id
  returning * into request_row;

  if request_row.business_justification is null
    or request_row.amount is null
    or request_row.department_id is null
    or request_row.category is null
    or request_row.required_by is null
    or request_row.title is null then
    raise exception 'The request must still contain all required fields after response.';
  end if;

  update public.change_requests
  set
    status = 'responded',
    response_message = nullif(trim(p_response_message), ''),
    responded_at = now()
  where id = change_row.id;

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    request_row.id,
    actor_profile.id,
    'employee_response_submitted',
    'awaiting_employee_response',
    'awaiting_employee_response',
    jsonb_build_object(
      'source', 'request_changes_workflow',
      'change_request_id', change_row.id,
      'requested_stage', change_row.requested_stage,
      'reviewer_id', change_row.requested_by,
      'request_type', change_row.request_type,
      'response_mode', change_row.response_mode,
      'corrected_fields', corrected_fields,
      'workflow_restarted', material_changed
    )
  );

  if material_changed then
    select *
    into rule_row
    from public.workflow_rules
    where is_active = true
      and request_row.amount >= min_amount
      and (max_amount is null or request_row.amount <= max_amount)
    order by priority asc, min_amount desc, created_at asc, id asc
    limit 1;

    if rule_row.id is null then
      raise exception 'No active workflow rule matches the corrected request amount.';
    end if;

    update public.approval_steps
    set status = 'cancelled'
    where request_id = request_row.id
      and status in ('pending', 'active', 'changes_requested');

    foreach stage_value in array rule_row.required_stages loop
      approver_id := public.resolve_approver_for_stage(stage_value, actor_profile);

      if approver_id is null then
        raise exception 'Required approver for % approval could not be resolved.', stage_value;
      end if;

      insert into public.approval_steps (
        request_id,
        stage,
        step_order,
        assigned_approver_id,
        status
      )
      values (
        request_row.id,
        stage_value,
        step_index,
        approver_id,
        case when step_index = 1 then 'active'::public.approval_step_status else 'pending'::public.approval_step_status end
      );

      step_index := step_index + 1;
    end loop;

    next_status := public.request_status_for_stage(rule_row.required_stages[1]);

    update public.requests
    set
      status = next_status,
      workflow_rule_id = rule_row.id
    where id = request_row.id;

    insert into public.audit_logs (
      request_id,
      actor_id,
      event_type,
      old_state,
      new_state,
      metadata
    )
    values (
      request_row.id,
      actor_profile.id,
      'workflow_restarted_due_to_material_change',
      'awaiting_employee_response',
      next_status,
      jsonb_build_object(
        'source', 'request_changes_workflow',
        'change_request_id', change_row.id,
        'corrected_fields', corrected_fields,
        'workflow_rule_id', rule_row.id,
        'required_stages', rule_row.required_stages
      )
    );
  else
    next_status := public.request_status_for_stage(change_row.requested_stage);

    update public.approval_steps
    set status = 'active'
    where id = step_row.id;

    update public.requests
    set status = next_status
    where id = request_row.id;

    insert into public.audit_logs (
      request_id,
      actor_id,
      event_type,
      old_state,
      new_state,
      metadata
    )
    values (
      request_row.id,
      actor_profile.id,
      'request_returned_to_reviewer',
      'awaiting_employee_response',
      next_status,
      jsonb_build_object(
        'source', 'request_changes_workflow',
        'change_request_id', change_row.id,
        'approval_step_id', step_row.id,
        'requested_stage', change_row.requested_stage,
        'reviewer_id', change_row.requested_by,
        'corrected_fields', corrected_fields,
        'workflow_restarted', false
      )
    );
  end if;

  insert into public.notifications (
    recipient_id,
    actor_id,
    request_id,
    change_request_id,
    title,
    message
  )
  values (
    change_row.requested_by,
    actor_profile.id,
    request_row.id,
    change_row.id,
    'Employee response submitted',
    left(coalesce(request_row.reference_number, request_row.title, 'Request') || ' is ready for review.', 500)
  );

  return request_row.id;
end;
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  notification_row public.notifications%rowtype;
begin
  select *
  into notification_row
  from public.notifications
  where id = p_notification_id
  for update;

  if notification_row.id is null then
    raise exception 'Notification not found.';
  end if;

  if notification_row.recipient_id <> auth.uid() then
    raise exception 'You can mark only your own notifications as read.';
  end if;

  update public.notifications
  set read_at = coalesce(read_at, now())
  where id = notification_row.id;

  return notification_row.id;
end;
$$;

revoke execute on function public.request_changes_for_approval_step(uuid, public.change_request_type, text, public.change_response_mode, text[]) from public;
revoke execute on function public.submit_employee_change_response(uuid, text, text, text, numeric, text, date, text, text, text, text, uuid[]) from public;
revoke execute on function public.mark_notification_read(uuid) from public;
grant execute on function public.request_changes_for_approval_step(uuid, public.change_request_type, text, public.change_response_mode, text[]) to authenticated;
grant execute on function public.submit_employee_change_response(uuid, text, text, text, numeric, text, date, text, text, text, text, uuid[]) to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;
