drop policy if exists "Admins can manage requests" on public.requests;
drop policy if exists "Users can create their own draft requests" on public.requests;

create or replace function public.is_purchasing_officer()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(public.current_user_role() = 'employee', false)
$$;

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
    raise exception 'An active profile is required to create an invoice.';
  end if;

  if profile_row.role <> 'employee' then
    raise exception 'Only Purchasing Officers can create invoice submissions.';
  end if;

  if profile_row.department_id is null then
    raise exception 'Your profile must have a department before creating an invoice.';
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
    jsonb_build_object('source', 'invoice_creation')
  );

  return new_request_id;
end;
$$;
