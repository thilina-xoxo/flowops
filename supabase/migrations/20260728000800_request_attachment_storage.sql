insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'request-attachments',
  'request-attachments',
  false,
  5242880,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

alter table public.attachments
  add constraint attachments_storage_bucket_request_attachments
  check (storage_bucket = 'request-attachments');

alter table public.attachments
  add constraint attachments_original_file_name_length
  check (char_length(original_file_name) between 1 and 255);

alter table public.attachments
  add constraint attachments_generated_storage_path
  check (
    storage_path ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|jpeg|doc|docx)$'
  );

drop policy if exists "Users can create attachments on permitted requests" on public.attachments;

create or replace function public.request_id_from_attachment_path(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  request_id_text text;
begin
  request_id_text := split_part(p_name, '/', 1);

  if request_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;

  return request_id_text::uuid;
end;
$$;

create or replace function public.can_access_request_id(p_request_id uuid)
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
        and public.can_access_request(request)
    ),
    false
  )
$$;

create or replace function public.can_delete_request_attachment_path(p_storage_path text)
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
      where request.id = public.request_id_from_attachment_path(p_storage_path)
        and request.status = 'draft'
        and request.requested_by = auth.uid()
    ),
    false
  )
$$;

create policy "Permitted users can read request attachment objects"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'request-attachments'
  and public.can_access_request_id(public.request_id_from_attachment_path(name))
);

create policy "Permitted users can upload generated request attachment objects"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'request-attachments'
  and name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|jpeg|doc|docx)$'
  and public.can_access_request_id(public.request_id_from_attachment_path(name))
);

create policy "Draft owners can delete request attachment objects"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'request-attachments'
  and public.can_delete_request_attachment_path(name)
);

create or replace function public.register_request_attachment(
  p_request_id uuid,
  p_storage_path text,
  p_original_file_name text,
  p_mime_type text,
  p_file_size_bytes integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid;
  request_row public.requests%rowtype;
  new_attachment_id uuid;
begin
  actor_id := auth.uid();

  if actor_id is null then
    raise exception 'Authentication is required to upload an attachment.';
  end if;

  select *
  into request_row
  from public.requests
  where id = p_request_id;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if not public.can_access_request(request_row) then
    raise exception 'You are not allowed to upload attachments to this request.';
  end if;

  if p_storage_path !~* ('^' || p_request_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|jpeg|doc|docx)$') then
    raise exception 'Attachment storage path is invalid.';
  end if;

  if char_length(trim(p_original_file_name)) = 0 or char_length(trim(p_original_file_name)) > 255 then
    raise exception 'Attachment filename is invalid.';
  end if;

  if p_file_size_bytes <= 0 or p_file_size_bytes > 5242880 then
    raise exception 'Attachment file size is invalid.';
  end if;

  if p_mime_type not in (
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) then
    raise exception 'Attachment file type is not supported.';
  end if;

  insert into public.attachments (
    request_id,
    uploaded_by,
    storage_bucket,
    storage_path,
    original_file_name,
    mime_type,
    file_size_bytes
  )
  values (
    request_row.id,
    actor_id,
    'request-attachments',
    p_storage_path,
    trim(p_original_file_name),
    p_mime_type,
    p_file_size_bytes
  )
  returning id into new_attachment_id;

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
    'attachment_uploaded',
    request_row.status,
    request_row.status,
    jsonb_build_object(
      'source', 'attachments_ui',
      'attachment_id', new_attachment_id,
      'original_file_name', trim(p_original_file_name),
      'mime_type', p_mime_type,
      'file_size_bytes', p_file_size_bytes
    )
  );

  return new_attachment_id;
end;
$$;

create or replace function public.delete_request_attachment(
  p_attachment_id uuid
)
returns table (
  request_id uuid,
  storage_bucket text,
  storage_path text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid;
  attachment_row public.attachments%rowtype;
  request_row public.requests%rowtype;
begin
  actor_id := auth.uid();

  if actor_id is null then
    raise exception 'Authentication is required to delete an attachment.';
  end if;

  select *
  into attachment_row
  from public.attachments
  where id = p_attachment_id
  for update;

  if attachment_row.id is null then
    raise exception 'Attachment not found.';
  end if;

  select *
  into request_row
  from public.requests
  where id = attachment_row.request_id
  for update;

  if request_row.id is null then
    raise exception 'Request not found.';
  end if;

  if request_row.status <> 'draft' or request_row.requested_by <> actor_id then
    raise exception 'Only the request owner can delete attachments from draft requests.';
  end if;

  delete from public.attachments
  where id = attachment_row.id;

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
    'attachment_deleted',
    request_row.status,
    request_row.status,
    jsonb_build_object(
      'source', 'attachments_ui',
      'attachment_id', attachment_row.id,
      'original_file_name', attachment_row.original_file_name,
      'mime_type', attachment_row.mime_type,
      'file_size_bytes', attachment_row.file_size_bytes,
      'storage_path', attachment_row.storage_path
    )
  );

  return query select request_row.id, attachment_row.storage_bucket, attachment_row.storage_path;
end;
$$;

revoke execute on function public.register_request_attachment(uuid, text, text, text, integer) from public;
revoke execute on function public.delete_request_attachment(uuid) from public;
grant execute on function public.register_request_attachment(uuid, text, text, text, integer) to authenticated;
grant execute on function public.delete_request_attachment(uuid) to authenticated;
