create index if not exists approval_steps_request_order_idx
on public.approval_steps(request_id, step_order);

create index if not exists audit_logs_request_created_at_idx
on public.audit_logs(request_id, created_at desc);

create index if not exists comments_request_created_at_idx
on public.comments(request_id, created_at desc);

create index if not exists attachments_request_created_at_idx
on public.attachments(request_id, created_at desc);

create index if not exists change_requests_request_created_at_idx
on public.change_requests(request_id, created_at desc);

create index if not exists change_request_attachments_change_request_idx
on public.change_request_attachments(change_request_id);
