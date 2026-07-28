create extension if not exists pgcrypto;

create type public.user_role as enum (
  'employee',
  'manager',
  'finance',
  'director',
  'administrator'
);

create type public.request_status as enum (
  'draft',
  'submitted',
  'pending_manager',
  'pending_finance',
  'pending_director',
  'approved',
  'rejected',
  'cancelled'
);

create type public.approval_stage as enum (
  'manager',
  'finance',
  'director'
);

create type public.approval_step_status as enum (
  'pending',
  'active',
  'approved',
  'rejected',
  'skipped',
  'cancelled'
);

create type public.audit_event_type as enum (
  'draft_created',
  'draft_updated',
  'submitted',
  'approved',
  'rejected',
  'cancelled',
  'attachment_uploaded',
  'rule_activated',
  'rule_deactivated'
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint departments_name_length check (char_length(name) between 2 and 120)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'employee',
  department_id uuid references public.departments(id) on delete set null,
  manager_id uuid references public.profiles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length check (char_length(full_name) between 2 and 160),
  constraint profiles_manager_not_self check (manager_id is null or manager_id <> id)
);

create table public.workflow_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  min_amount numeric(12, 2) not null,
  max_amount numeric(12, 2),
  required_stages public.approval_stage[] not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workflow_rules_name_length check (char_length(name) between 2 and 120),
  constraint workflow_rules_min_amount_non_negative check (min_amount >= 0),
  constraint workflow_rules_amount_range check (max_amount is null or max_amount >= min_amount),
  constraint workflow_rules_required_stages_not_empty check (array_length(required_stages, 1) > 0)
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  title text,
  business_justification text,
  amount numeric(12, 2),
  currency text not null default 'USD',
  department_id uuid references public.departments(id) on delete restrict,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  required_by date,
  category text,
  status public.request_status not null default 'draft',
  workflow_rule_id uuid references public.workflow_rules(id) on delete restrict,
  supplier_name text,
  employee_comment text,
  cost_center text,
  reference_number text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requests_title_length check (title is null or char_length(title) between 5 and 120),
  constraint requests_justification_length check (
    business_justification is null
    or char_length(business_justification) between 20 and 2000
  ),
  constraint requests_amount_positive check (amount is null or amount > 0),
  constraint requests_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint requests_submitted_fields_required check (
    status = 'draft'
    or (
      title is not null
      and business_justification is not null
      and amount is not null
      and department_id is not null
      and required_by is not null
      and category is not null
    )
  )
);

create table public.approval_steps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  stage public.approval_stage not null,
  step_order integer not null,
  assigned_approver_id uuid not null references public.profiles(id) on delete restrict,
  status public.approval_step_status not null default 'pending',
  acted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint approval_steps_step_order_positive check (step_order > 0),
  constraint approval_steps_acted_at_matches_status check (
    (status in ('approved', 'rejected') and acted_at is not null)
    or (status not in ('approved', 'rejected') and acted_at is null)
  ),
  unique (request_id, step_order),
  unique (request_id, stage)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete restrict,
  approval_step_id uuid references public.approval_steps(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint comments_body_length check (char_length(body) between 1 and 2000)
);

alter table public.approval_steps
  add column comment_id uuid references public.comments(id) on delete set null;

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  storage_bucket text not null,
  storage_path text not null unique,
  original_file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null,
  created_at timestamptz not null default now(),
  constraint attachments_file_size_positive check (file_size_bytes > 0),
  constraint attachments_file_size_max_demo check (file_size_bytes <= 5242880),
  constraint attachments_allowed_mime_type check (
    mime_type in (
      'application/pdf',
      'image/png',
      'image/jpeg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  )
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type public.audit_event_type not null,
  old_state public.request_status,
  new_state public.request_status,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger departments_set_updated_at
before update on public.departments
for each row execute function public.set_updated_at();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger workflow_rules_set_updated_at
before update on public.workflow_rules
for each row execute function public.set_updated_at();

create trigger requests_set_updated_at
before update on public.requests
for each row execute function public.set_updated_at();

create trigger approval_steps_set_updated_at
before update on public.approval_steps
for each row execute function public.set_updated_at();

create index profiles_department_id_idx on public.profiles(department_id);
create index profiles_manager_id_idx on public.profiles(manager_id);
create index profiles_role_idx on public.profiles(role);
create index workflow_rules_active_amount_idx on public.workflow_rules(is_active, min_amount, max_amount);
create index requests_requested_by_idx on public.requests(requested_by);
create index requests_status_idx on public.requests(status);
create index requests_department_id_idx on public.requests(department_id);
create index requests_created_at_idx on public.requests(created_at desc);
create index requests_workflow_rule_id_idx on public.requests(workflow_rule_id);
create index approval_steps_request_order_idx on public.approval_steps(request_id, step_order);
create index approval_steps_assigned_status_idx on public.approval_steps(assigned_approver_id, status);
create index comments_request_created_at_idx on public.comments(request_id, created_at desc);
create index comments_author_id_idx on public.comments(author_id);
create index attachments_request_id_idx on public.attachments(request_id);
create index attachments_uploaded_by_idx on public.attachments(uploaded_by);
create index audit_logs_request_created_at_idx on public.audit_logs(request_id, created_at desc);
create index audit_logs_actor_id_idx on public.audit_logs(actor_id);
create index audit_logs_event_type_idx on public.audit_logs(event_type);

alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.workflow_rules enable row level security;
alter table public.requests enable row level security;
alter table public.approval_steps enable row level security;
alter table public.comments enable row level security;
alter table public.attachments enable row level security;
alter table public.audit_logs enable row level security;

create function public.current_user_role()
returns public.user_role
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid() and is_active = true
$$;

create function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(public.current_user_role() = 'administrator', false)
$$;

create function public.can_access_request(request_row public.requests)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    request_row.requested_by = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.approval_steps approval_step
      where approval_step.request_id = request_row.id
        and approval_step.assigned_approver_id = auth.uid()
    ),
    false
  )
$$;

create policy "Authenticated users can read departments"
on public.departments
for select
to authenticated
using (true);

create policy "Admins can manage departments"
on public.departments
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy "Admins can read profiles"
on public.profiles
for select
to authenticated
using (public.is_admin());

create policy "Admins can manage profiles"
on public.profiles
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Authenticated users can read active workflow rules"
on public.workflow_rules
for select
to authenticated
using (is_active = true or public.is_admin());

create policy "Admins can manage workflow rules"
on public.workflow_rules
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Users can read permitted requests"
on public.requests
for select
to authenticated
using (public.can_access_request(requests));

create policy "Users can create their own draft requests"
on public.requests
for insert
to authenticated
with check (requested_by = auth.uid() and status = 'draft');

create policy "Users can update their own draft requests"
on public.requests
for update
to authenticated
using (requested_by = auth.uid() and status = 'draft')
with check (requested_by = auth.uid() and status = 'draft');

create policy "Users can delete their own draft requests"
on public.requests
for delete
to authenticated
using (requested_by = auth.uid() and status = 'draft');

create policy "Admins can manage requests"
on public.requests
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Users can read permitted approval steps"
on public.approval_steps
for select
to authenticated
using (
  assigned_approver_id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.requests request
    where request.id = approval_steps.request_id
      and request.requested_by = auth.uid()
  )
);

create policy "Users can read permitted comments"
on public.comments
for select
to authenticated
using (
  exists (
    select 1
    from public.requests request
    where request.id = comments.request_id
      and public.can_access_request(request)
  )
);

create policy "Users can create comments on permitted requests"
on public.comments
for insert
to authenticated
with check (
  author_id = auth.uid()
  and exists (
    select 1
    from public.requests request
    where request.id = comments.request_id
      and public.can_access_request(request)
  )
);

create policy "Users can read permitted attachments"
on public.attachments
for select
to authenticated
using (
  exists (
    select 1
    from public.requests request
    where request.id = attachments.request_id
      and public.can_access_request(request)
  )
);

create policy "Users can create attachments on permitted requests"
on public.attachments
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and exists (
    select 1
    from public.requests request
    where request.id = attachments.request_id
      and public.can_access_request(request)
  )
);

create policy "Users can read permitted audit logs"
on public.audit_logs
for select
to authenticated
using (
  public.is_admin()
  or actor_id = auth.uid()
  or exists (
    select 1
    from public.requests request
    where request.id = audit_logs.request_id
      and public.can_access_request(request)
  )
);
