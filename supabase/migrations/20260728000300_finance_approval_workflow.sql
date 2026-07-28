create or replace function public.approve_finance_step(
  p_approval_step_id uuid,
  p_comment text default null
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
  next_step_row public.approval_steps%rowtype;
  next_request_status public.request_status;
  approval_comment_id uuid;
begin
  select *
  into actor_profile
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if actor_profile.id is null or actor_profile.role <> 'finance' then
    raise exception 'Only an active finance user can approve finance steps.';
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
    raise exception 'This approval step is not assigned to the authenticated finance user.';
  end if;

  if step_row.stage <> 'finance' then
    raise exception 'Only finance approval steps can be handled here.';
  end if;

  if step_row.status <> 'active' then
    raise exception 'Only active approval steps can be approved.';
  end if;

  select *
  into request_row
  from public.requests
  where id = step_row.request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.status <> 'pending_finance' then
    raise exception 'The request is not awaiting finance approval.';
  end if;

  if request_row.requested_by = actor_profile.id then
    raise exception 'Requesters cannot approve their own requests.';
  end if;

  if exists (
    select 1
    from public.approval_steps previous_step
    where previous_step.request_id = request_row.id
      and previous_step.step_order < step_row.step_order
      and previous_step.status <> 'approved'
  ) then
    raise exception 'Finance cannot approve before earlier stages are approved.';
  end if;

  if nullif(trim(p_comment), '') is not null then
    insert into public.comments (
      request_id,
      author_id,
      approval_step_id,
      body
    )
    values (
      request_row.id,
      actor_profile.id,
      step_row.id,
      trim(p_comment)
    )
    returning id into approval_comment_id;
  end if;

  update public.approval_steps
  set
    status = 'approved',
    acted_at = now(),
    comment_id = approval_comment_id
  where id = step_row.id;

  select *
  into next_step_row
  from public.approval_steps
  where request_id = request_row.id
    and step_order > step_row.step_order
    and status = 'pending'
  order by step_order
  limit 1
  for update;

  if next_step_row.id is null then
    next_request_status := 'approved';
  else
    if next_step_row.stage <> 'director' then
      raise exception 'Invalid next approval stage after finance: %', next_step_row.stage;
    end if;

    next_request_status := 'pending_director';

    update public.approval_steps
    set status = 'active'
    where id = next_step_row.id;
  end if;

  update public.requests
  set status = next_request_status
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
    'approved',
    'pending_finance',
    next_request_status,
    jsonb_build_object(
      'source', 'finance_approval_workflow',
      'approval_step_id', step_row.id,
      'approved_stage', step_row.stage,
      'comment_id', approval_comment_id
    )
  );

  return request_row.id;
end;
$$;

create or replace function public.reject_finance_step(
  p_approval_step_id uuid,
  p_reason text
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
  rejection_comment_id uuid;
begin
  if nullif(trim(p_reason), '') is null then
    raise exception 'A rejection reason is required.';
  end if;

  select *
  into actor_profile
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if actor_profile.id is null or actor_profile.role <> 'finance' then
    raise exception 'Only an active finance user can reject finance steps.';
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
    raise exception 'This approval step is not assigned to the authenticated finance user.';
  end if;

  if step_row.stage <> 'finance' then
    raise exception 'Only finance approval steps can be handled here.';
  end if;

  if step_row.status <> 'active' then
    raise exception 'Only active approval steps can be rejected.';
  end if;

  select *
  into request_row
  from public.requests
  where id = step_row.request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.status <> 'pending_finance' then
    raise exception 'The request is not awaiting finance approval.';
  end if;

  if request_row.requested_by = actor_profile.id then
    raise exception 'Requesters cannot reject their own requests.';
  end if;

  if exists (
    select 1
    from public.approval_steps previous_step
    where previous_step.request_id = request_row.id
      and previous_step.step_order < step_row.step_order
      and previous_step.status <> 'approved'
  ) then
    raise exception 'Finance cannot reject before earlier stages are approved.';
  end if;

  insert into public.comments (
    request_id,
    author_id,
    approval_step_id,
    body
  )
  values (
    request_row.id,
    actor_profile.id,
    step_row.id,
    trim(p_reason)
  )
  returning id into rejection_comment_id;

  update public.approval_steps
  set
    status = 'rejected',
    acted_at = now(),
    comment_id = rejection_comment_id
  where id = step_row.id;

  update public.approval_steps
  set status = 'cancelled'
  where request_id = request_row.id
    and step_order > step_row.step_order
    and status = 'pending';

  update public.requests
  set status = 'rejected'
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
    'rejected',
    'pending_finance',
    'rejected',
    jsonb_build_object(
      'source', 'finance_approval_workflow',
      'approval_step_id', step_row.id,
      'rejected_stage', step_row.stage,
      'comment_id', rejection_comment_id
    )
  );

  return request_row.id;
end;
$$;

grant execute on function public.approve_finance_step(uuid, text) to authenticated;
grant execute on function public.reject_finance_step(uuid, text) to authenticated;
