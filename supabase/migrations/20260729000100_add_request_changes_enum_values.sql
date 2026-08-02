alter type public.request_status add value if not exists 'awaiting_employee_response';
alter type public.approval_step_status add value if not exists 'changes_requested';
alter type public.audit_event_type add value if not exists 'changes_requested';
alter type public.audit_event_type add value if not exists 'employee_response_submitted';
alter type public.audit_event_type add value if not exists 'request_returned_to_reviewer';
alter type public.audit_event_type add value if not exists 'workflow_restarted_due_to_material_change';
