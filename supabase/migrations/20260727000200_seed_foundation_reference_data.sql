insert into public.departments (name)
values
  ('Port Agency'),
  ('Finance'),
  ('Technical Services'),
  ('Crew Logistics'),
  ('Vessel Operations')
on conflict (name) do nothing;

insert into public.workflow_rules (name, min_amount, max_amount, required_stages, is_active)
values
  ('Low-value maritime invoice', 0.00, 499.99, array['manager']::public.approval_stage[], true),
  ('Medium-value maritime invoice', 500.00, 5000.00, array['manager', 'finance']::public.approval_stage[], true),
  ('High-value maritime invoice', 5000.01, null, array['manager', 'finance', 'director']::public.approval_stage[], true)
on conflict (name) do update
set
  min_amount = excluded.min_amount,
  max_amount = excluded.max_amount,
  required_stages = excluded.required_stages,
  is_active = excluded.is_active;
