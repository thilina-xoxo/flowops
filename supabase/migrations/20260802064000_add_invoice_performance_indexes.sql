create index if not exists requests_requested_by_updated_at_idx
on public.requests(requested_by, updated_at desc);

create index if not exists requests_status_updated_at_idx
on public.requests(status, updated_at desc);

create index if not exists requests_updated_at_idx
on public.requests(updated_at desc);

create index if not exists approval_steps_approver_stage_status_updated_idx
on public.approval_steps(assigned_approver_id, stage, status, updated_at desc);
