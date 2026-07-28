drop policy if exists "Users can create their own draft requests" on public.requests;
drop policy if exists "Users can update their own draft requests" on public.requests;
drop policy if exists "Users can delete their own draft requests" on public.requests;

create or replace function public.create_draft_request(
  p_title text default null,
  p_business_justification text default null,
  p_amount numeric default null,
  p_currency text default 'USD',
  p_required_by date default null,
  p_category text default null,
  p_supplier_name text default null,
  p_cost_center text default null,
  p_reference_number text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles%rowtype;
  new_request_id uuid;
begin
  select *
  into profile_row
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if profile_row.id is null then
    raise exception 'An active profile is required to create a request.';
  end if;

  if profile_row.department_id is null then
    raise exception 'Your profile must have a department before creating a request.';
  end if;

  insert into public.requests (
    title,
    business_justification,
    amount,
    currency,
    department_id,
    requested_by,
    required_by,
    category,
    status,
    supplier_name,
    cost_center,
    reference_number
  )
  values (
    nullif(trim(p_title), ''),
    nullif(trim(p_business_justification), ''),
    p_amount,
    coalesce(nullif(trim(p_currency), ''), 'USD'),
    profile_row.department_id,
    profile_row.id,
    p_required_by,
    nullif(trim(p_category), ''),
    'draft',
    nullif(trim(p_supplier_name), ''),
    nullif(trim(p_cost_center), ''),
    nullif(trim(p_reference_number), '')
  )
  returning id into new_request_id;

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    new_request_id,
    profile_row.id,
    'draft_created',
    null,
    'draft',
    jsonb_build_object('source', 'employee_request_workflow')
  );

  return new_request_id;
end;
$$;

create or replace function public.update_draft_request(
  p_request_id uuid,
  p_title text default null,
  p_business_justification text default null,
  p_amount numeric default null,
  p_currency text default 'USD',
  p_required_by date default null,
  p_category text default null,
  p_supplier_name text default null,
  p_cost_center text default null,
  p_reference_number text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles%rowtype;
  request_row public.requests%rowtype;
begin
  select *
  into profile_row
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if profile_row.id is null then
    raise exception 'An active profile is required to update a request.';
  end if;

  select *
  into request_row
  from public.requests
  where id = p_request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.requested_by <> profile_row.id then
    raise exception 'You can edit only your own draft requests.';
  end if;

  if request_row.status <> 'draft' then
    raise exception 'Submitted requests cannot be edited.';
  end if;

  update public.requests
  set
    title = nullif(trim(p_title), ''),
    business_justification = nullif(trim(p_business_justification), ''),
    amount = p_amount,
    currency = coalesce(nullif(trim(p_currency), ''), 'USD'),
    department_id = profile_row.department_id,
    required_by = p_required_by,
    category = nullif(trim(p_category), ''),
    supplier_name = nullif(trim(p_supplier_name), ''),
    cost_center = nullif(trim(p_cost_center), ''),
    reference_number = nullif(trim(p_reference_number), '')
  where id = p_request_id;

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    p_request_id,
    profile_row.id,
    'draft_updated',
    'draft',
    'draft',
    jsonb_build_object('source', 'employee_request_workflow')
  );

  return p_request_id;
end;
$$;

create or replace function public.delete_draft_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles%rowtype;
  request_row public.requests%rowtype;
begin
  select *
  into profile_row
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if profile_row.id is null then
    raise exception 'An active profile is required to delete a request.';
  end if;

  select *
  into request_row
  from public.requests
  where id = p_request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.requested_by <> profile_row.id then
    raise exception 'You can delete only your own draft requests.';
  end if;

  if request_row.status <> 'draft' then
    raise exception 'Submitted requests cannot be deleted.';
  end if;

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    p_request_id,
    profile_row.id,
    'draft_deleted',
    'draft',
    'cancelled',
    jsonb_build_object(
      'source', 'employee_request_workflow',
      'delete_mode', 'soft_delete'
    )
  );

  update public.requests
  set status = 'cancelled'
  where id = p_request_id;
end;
$$;

create or replace function public.submit_purchase_request(p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_row public.profiles%rowtype;
  request_row public.requests%rowtype;
  rule_row public.workflow_rules%rowtype;
  stage_value public.approval_stage;
  next_status public.request_status;
  approver_id uuid;
  step_index integer := 1;
begin
  select *
  into profile_row
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if profile_row.id is null then
    raise exception 'An active profile is required to submit a request.';
  end if;

  select *
  into request_row
  from public.requests
  where id = p_request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.requested_by <> profile_row.id then
    raise exception 'You can submit only your own draft requests.';
  end if;

  if request_row.status <> 'draft' then
    raise exception 'Only draft requests can be submitted.';
  end if;

  if request_row.title is null
    or request_row.business_justification is null
    or request_row.amount is null
    or request_row.department_id is null
    or request_row.required_by is null
    or request_row.category is null then
    raise exception 'Submitted requests must include all required fields.';
  end if;

  if request_row.required_by < current_date then
    raise exception 'Required-by date cannot be earlier than today.';
  end if;

  if profile_row.manager_id is null then
    raise exception 'Your profile must have a configured manager before submission.';
  end if;

  select *
  into rule_row
  from public.workflow_rules
  where is_active = true
    and request_row.amount >= min_amount
    and (max_amount is null or request_row.amount <= max_amount)
  order by min_amount desc
  limit 1;

  if rule_row.id is null then
    raise exception 'No active workflow rule matches the request amount.';
  end if;

  if array_length(rule_row.required_stages, 1) is null then
    raise exception 'The matched workflow rule has no approval stages.';
  end if;

  next_status := case rule_row.required_stages[1]
    when 'manager' then 'pending_manager'::public.request_status
    when 'finance' then 'pending_finance'::public.request_status
    when 'director' then 'pending_director'::public.request_status
  end;

  foreach stage_value in array rule_row.required_stages loop
    approver_id := null;

    if stage_value = 'manager' then
      approver_id := profile_row.manager_id;
    elsif stage_value = 'finance' then
      select id
      into approver_id
      from public.profiles
      where role = 'finance'
        and is_active = true
      order by full_name, id
      limit 1;
    elsif stage_value = 'director' then
      select id
      into approver_id
      from public.profiles
      where role = 'director'
        and is_active = true
      order by full_name, id
      limit 1;
    end if;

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
      p_request_id,
      stage_value,
      step_index,
      approver_id,
      case when step_index = 1 then 'active'::public.approval_step_status else 'pending'::public.approval_step_status end
    );

    step_index := step_index + 1;
  end loop;

  update public.requests
  set
    status = next_status,
    workflow_rule_id = rule_row.id,
    submitted_at = now()
  where id = p_request_id;

  insert into public.audit_logs (
    request_id,
    actor_id,
    event_type,
    old_state,
    new_state,
    metadata
  )
  values (
    p_request_id,
    profile_row.id,
    'request_submitted',
    'draft',
    next_status,
    jsonb_build_object(
      'source', 'employee_request_workflow',
      'workflow_rule_id', rule_row.id,
      'required_stages', rule_row.required_stages
    )
  );

  return p_request_id;
end;
$$;

create or replace function public.create_and_submit_purchase_request(
  p_title text,
  p_business_justification text,
  p_amount numeric,
  p_currency text default 'USD',
  p_required_by date default null,
  p_category text default null,
  p_supplier_name text default null,
  p_cost_center text default null,
  p_reference_number text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_request_id uuid;
begin
  new_request_id := public.create_draft_request(
    p_title,
    p_business_justification,
    p_amount,
    p_currency,
    p_required_by,
    p_category,
    p_supplier_name,
    p_cost_center,
    p_reference_number
  );

  perform public.submit_purchase_request(new_request_id);

  return new_request_id;
end;
$$;

grant execute on function public.create_draft_request(
  text,
  text,
  numeric,
  text,
  date,
  text,
  text,
  text,
  text
) to authenticated;

grant execute on function public.update_draft_request(
  uuid,
  text,
  text,
  numeric,
  text,
  date,
  text,
  text,
  text,
  text
) to authenticated;

grant execute on function public.delete_draft_request(uuid) to authenticated;
grant execute on function public.submit_purchase_request(uuid) to authenticated;

grant execute on function public.create_and_submit_purchase_request(
  text,
  text,
  numeric,
  text,
  date,
  text,
  text,
  text,
  text
) to authenticated;
