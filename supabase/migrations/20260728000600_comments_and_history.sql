alter table public.approval_steps
  add column if not exists activated_at timestamptz;

update public.approval_steps
set activated_at = created_at
where activated_at is null
  and status <> 'pending';

create or replace function public.set_approval_step_activated_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'active'
    and new.activated_at is null
    and (tg_op = 'INSERT' or old.status <> 'active') then
    new.activated_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists approval_steps_set_activated_at on public.approval_steps;

create trigger approval_steps_set_activated_at
before insert or update on public.approval_steps
for each row execute function public.set_approval_step_activated_at();

alter table public.comments
  drop constraint if exists comments_body_length;

alter table public.comments
  add constraint comments_body_length check (char_length(body) between 1 and 1000);

drop policy if exists "Users can create comments on permitted requests" on public.comments;

create or replace function public.can_comment_on_request(p_request_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    exists (
      select 1
      from public.requests request
      where request.id = p_request_id
        and request.requested_by = auth.uid()
    )
    or public.is_admin()
    or exists (
      select 1
      from public.approval_steps approval_step
      where approval_step.request_id = p_request_id
        and approval_step.assigned_approver_id = auth.uid()
    ),
    false
  )
$$;

create or replace function public.add_request_comment(
  p_request_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid;
  request_row public.requests%rowtype;
  cleaned_body text;
  new_comment_id uuid;
begin
  actor_id := auth.uid();

  if actor_id is null then
    raise exception 'Authentication is required to add a comment.';
  end if;

  cleaned_body := trim(p_body);

  if cleaned_body is null or char_length(cleaned_body) = 0 then
    raise exception 'Comment text is required.';
  end if;

  if char_length(cleaned_body) > 1000 then
    raise exception 'Comment text must be 1,000 characters or fewer.';
  end if;

  select *
  into request_row
  from public.requests
  where id = p_request_id;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if not public.can_comment_on_request(request_row.id) then
    raise exception 'You are not allowed to comment on this request.';
  end if;

  insert into public.comments (
    request_id,
    author_id,
    body
  )
  values (
    request_row.id,
    actor_id,
    cleaned_body
  )
  returning id into new_comment_id;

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
    actor_id,
    'comment_added',
    request_row.status,
    request_row.status,
    jsonb_build_object(
      'source', 'comments_ui',
      'comment_id', new_comment_id
    )
  );

  return new_comment_id;
end;
$$;

revoke execute on function public.add_request_comment(uuid, text) from public;
grant execute on function public.add_request_comment(uuid, text) to authenticated;
