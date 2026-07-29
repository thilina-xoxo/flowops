alter table public.workflow_rules
  add column if not exists priority integer not null default 100;

alter table public.workflow_rules
  add constraint workflow_rules_priority_positive check (priority > 0);

create index if not exists workflow_rules_active_priority_amount_idx
on public.workflow_rules(is_active, priority, min_amount, max_amount);

update public.workflow_rules
set priority = case
  when min_amount = 0 then 10
  when min_amount = 500 then 20
  else 30
end
where name in (
  'Low-value purchase request',
  'Medium-value purchase request',
  'High-value purchase request'
);

drop policy if exists "Admins can manage workflow rules" on public.workflow_rules;

create or replace function public.workflow_rule_has_duplicate_stages(
  p_required_stages public.approval_stage[]
)
returns boolean
language sql
immutable
as $$
  select coalesce(
    array_length(p_required_stages, 1) <> (
      select count(distinct stage_value)
      from unnest(p_required_stages) as stage_value
    ),
    false
  )
$$;

create or replace function public.validate_workflow_rule()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.min_amount < 0 then
    raise exception 'Minimum amount must be greater than or equal to 0.';
  end if;

  if new.max_amount is not null and new.max_amount <= new.min_amount then
    raise exception 'Maximum amount must be greater than minimum amount.';
  end if;

  if array_length(new.required_stages, 1) is null then
    raise exception 'At least one approval stage is required.';
  end if;

  if public.workflow_rule_has_duplicate_stages(new.required_stages) then
    raise exception 'Duplicate approval stages are not allowed.';
  end if;

  if new.is_active and exists (
    select 1
    from public.workflow_rules existing_rule
    where existing_rule.id <> new.id
      and existing_rule.is_active = true
      and new.min_amount <= coalesce(existing_rule.max_amount, 999999999999.99)
      and existing_rule.min_amount <= coalesce(new.max_amount, 999999999999.99)
  ) then
    raise exception 'Active workflow rule amount ranges cannot overlap.';
  end if;

  return new;
end;
$$;

drop trigger if exists workflow_rules_validate_before_write on public.workflow_rules;

create trigger workflow_rules_validate_before_write
before insert or update on public.workflow_rules
for each row execute function public.validate_workflow_rule();

create or replace function public.assert_admin_profile()
returns public.profiles
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  profile_row public.profiles%rowtype;
begin
  select *
  into profile_row
  from public.profiles
  where id = auth.uid()
    and is_active = true;

  if profile_row.id is null or profile_row.role <> 'administrator' then
    raise exception 'Administrator access is required.';
  end if;

  return profile_row;
end;
$$;

create or replace function public.create_workflow_rule(
  p_name text,
  p_min_amount numeric,
  p_max_amount numeric,
  p_required_stages public.approval_stage[],
  p_is_active boolean,
  p_priority integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_profile public.profiles%rowtype;
  new_rule public.workflow_rules%rowtype;
begin
  actor_profile := public.assert_admin_profile();

  insert into public.workflow_rules (
    name,
    min_amount,
    max_amount,
    required_stages,
    is_active,
    priority
  )
  values (
    nullif(trim(p_name), ''),
    p_min_amount,
    p_max_amount,
    p_required_stages,
    p_is_active,
    p_priority
  )
  returning * into new_rule;

  insert into public.audit_logs (
    actor_id,
    event_type,
    metadata
  )
  values (
    actor_profile.id,
    'workflow_rule_created',
    jsonb_build_object(
      'source', 'admin_workflow_rule_management',
      'rule_id', new_rule.id,
      'new_values', to_jsonb(new_rule)
    )
  );

  return new_rule.id;
end;
$$;

create or replace function public.update_workflow_rule(
  p_rule_id uuid,
  p_name text,
  p_min_amount numeric,
  p_max_amount numeric,
  p_required_stages public.approval_stage[],
  p_is_active boolean,
  p_priority integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_profile public.profiles%rowtype;
  old_rule public.workflow_rules%rowtype;
  new_rule public.workflow_rules%rowtype;
  event_name public.audit_event_type;
begin
  actor_profile := public.assert_admin_profile();

  select *
  into old_rule
  from public.workflow_rules
  where id = p_rule_id
  for update;

  if old_rule.id is null then
    raise exception 'Workflow rule not found.';
  end if;

  update public.workflow_rules
  set
    name = nullif(trim(p_name), ''),
    min_amount = p_min_amount,
    max_amount = p_max_amount,
    required_stages = p_required_stages,
    is_active = p_is_active,
    priority = p_priority
  where id = p_rule_id
  returning * into new_rule;

  event_name := case
    when old_rule.is_active = false and new_rule.is_active = true then 'workflow_rule_activated'::public.audit_event_type
    when old_rule.is_active = true and new_rule.is_active = false then 'workflow_rule_deactivated'::public.audit_event_type
    else 'workflow_rule_updated'::public.audit_event_type
  end;

  insert into public.audit_logs (
    actor_id,
    event_type,
    metadata
  )
  values (
    actor_profile.id,
    event_name,
    jsonb_build_object(
      'source', 'admin_workflow_rule_management',
      'rule_id', new_rule.id,
      'old_values', to_jsonb(old_rule),
      'new_values', to_jsonb(new_rule)
    )
  );

  return new_rule.id;
end;
$$;

create or replace function public.set_workflow_rule_active(
  p_rule_id uuid,
  p_is_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_profile public.profiles%rowtype;
  old_rule public.workflow_rules%rowtype;
  new_rule public.workflow_rules%rowtype;
  event_name public.audit_event_type;
begin
  actor_profile := public.assert_admin_profile();

  select *
  into old_rule
  from public.workflow_rules
  where id = p_rule_id
  for update;

  if old_rule.id is null then
    raise exception 'Workflow rule not found.';
  end if;

  update public.workflow_rules
  set is_active = p_is_active
  where id = p_rule_id
  returning * into new_rule;

  event_name := case
    when p_is_active then 'workflow_rule_activated'::public.audit_event_type
    else 'workflow_rule_deactivated'::public.audit_event_type
  end;

  insert into public.audit_logs (
    actor_id,
    event_type,
    metadata
  )
  values (
    actor_profile.id,
    event_name,
    jsonb_build_object(
      'source', 'admin_workflow_rule_management',
      'rule_id', new_rule.id,
      'old_values', to_jsonb(old_rule),
      'new_values', to_jsonb(new_rule)
    )
  );

  return new_rule.id;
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
  order by priority asc, min_amount desc, created_at asc, id asc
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
      'required_stages', rule_row.required_stages,
      'workflow_rule_priority', rule_row.priority
    )
  );

  return p_request_id;
end;
$$;

revoke execute on function public.create_workflow_rule(text, numeric, numeric, public.approval_stage[], boolean, integer) from public;
revoke execute on function public.update_workflow_rule(uuid, text, numeric, numeric, public.approval_stage[], boolean, integer) from public;
revoke execute on function public.set_workflow_rule_active(uuid, boolean) from public;
grant execute on function public.create_workflow_rule(text, numeric, numeric, public.approval_stage[], boolean, integer) to authenticated;
grant execute on function public.update_workflow_rule(uuid, text, numeric, numeric, public.approval_stage[], boolean, integer) to authenticated;
grant execute on function public.set_workflow_rule_active(uuid, boolean) to authenticated;
