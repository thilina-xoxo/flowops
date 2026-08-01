create policy "Users can read profiles on permitted invoices"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.is_admin()
  or exists (
    select 1
    from public.requests request
    where request.requested_by = profiles.id
      and public.can_access_request(request)
  )
  or exists (
    select 1
    from public.approval_steps approval_step
    join public.requests request on request.id = approval_step.request_id
    where approval_step.assigned_approver_id = profiles.id
      and public.can_access_request(request)
  )
  or exists (
    select 1
    from public.comments comment
    join public.requests request on request.id = comment.request_id
    where comment.author_id = profiles.id
      and public.can_access_request(request)
  )
);
