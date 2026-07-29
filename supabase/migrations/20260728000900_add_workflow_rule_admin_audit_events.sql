alter type public.audit_event_type add value if not exists 'workflow_rule_created';
alter type public.audit_event_type add value if not exists 'workflow_rule_updated';
alter type public.audit_event_type add value if not exists 'workflow_rule_activated';
alter type public.audit_event_type add value if not exists 'workflow_rule_deactivated';
