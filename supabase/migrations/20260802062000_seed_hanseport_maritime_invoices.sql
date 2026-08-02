do $$
declare
  employee_id uuid;
  manager_id uuid;
  finance_id uuid;
  director_id uuid;
  department_id uuid;
  rule_id uuid;
  request_id uuid;
  stage_value public.approval_stage;
  stage_status public.approval_step_status;
  stage_order integer;
  stage_list public.approval_stage[];
  invoice record;
begin
  select id into employee_id
  from public.profiles
  where role = 'employee' and is_active = true
  order by full_name, created_at, id
  limit 1;

  select id into manager_id
  from public.profiles
  where role = 'manager' and is_active = true
  order by full_name, created_at, id
  limit 1;

  select id into finance_id
  from public.profiles
  where role = 'finance' and is_active = true
  order by full_name, created_at, id
  limit 1;

  select id into director_id
  from public.profiles
  where role = 'director' and is_active = true
  order by full_name, created_at, id
  limit 1;

  select id into department_id
  from public.departments
  where name in ('Port Agency', 'Vessel Operations', 'Operations')
  order by case name when 'Port Agency' then 1 when 'Vessel Operations' then 2 else 3 end, id
  limit 1;

  if employee_id is null or manager_id is null or finance_id is null or director_id is null or department_id is null then
    raise notice 'Skipping HansePort invoice seed because required demo profiles or departments are missing.';
    return;
  end if;

  for invoice in
    select *
    from (
      values
        (
          'HPM-2026-00010011',
          'Pilotage launch services for MV Baltic Star',
          'Port agency',
          'Elbe Pilot Launch GmbH',
          420.00::numeric,
          'HAM-110 Port Agency Hamburg',
          'Covers launch coordination and pilot transfer support for MV Baltic Star during Hamburg arrival window.',
          'pending_manager'::public.request_status,
          null::public.approval_stage,
          10
        ),
        (
          'HPM-2026-00010012',
          'Harbour dues settlement for MV Nordlicht',
          'Port agency',
          'Hamburg Port Authority',
          385.75::numeric,
          'HAM-110 Port Agency Hamburg',
          'Port dues for MV Nordlicht call processed through HansePort agency operations.',
          'approved'::public.request_status,
          null::public.approval_stage,
          9
        ),
        (
          'HPM-2026-00010013',
          'Crew transfer van service for MV Alster Trader',
          'Crew logistics',
          'Seafarer Mobility Hamburg GmbH',
          1280.00::numeric,
          'CREW-440 Crew Logistics',
          'Crew transfer from Hamburg Airport to vessel berth for scheduled crew change operations.',
          'pending_finance'::public.request_status,
          null::public.approval_stage,
          8
        ),
        (
          'HPM-2026-00010014',
          'Customs export documentation for container spares',
          'Customs documentation',
          'Hanse Zollservice GmbH',
          2450.50::numeric,
          'DOC-550 Customs & Port Documentation',
          'Customs export documentation and clearance support for urgent containerized vessel spares.',
          'pending_finance'::public.request_status,
          null::public.approval_stage,
          7
        ),
        (
          'HPM-2026-00010015',
          'Marine provisions supply for MV Weser Express',
          'Marine supplies',
          'North Sea Ship Supply GmbH',
          4875.20::numeric,
          'OPS-220 Vessel Operations',
          'Provision delivery for MV Weser Express before departure, including bonded storage handling.',
          'approved'::public.request_status,
          null::public.approval_stage,
          6
        ),
        (
          'HPM-2026-00010016',
          'Main engine inspection attendance for MV Hanse Gate',
          'Vessel maintenance',
          'Kiel Marine Technik GmbH',
          7600.00::numeric,
          'TECH-330 Ship Maintenance',
          'Specialist attendance and inspection report for main engine issue identified during port stay.',
          'pending_director'::public.request_status,
          null::public.approval_stage,
          5
        ),
        (
          'HPM-2026-00010017',
          'Bunker coordination and barge agency fees',
          'Bunker coordination',
          'Baltic Bunker Services GmbH',
          11840.00::numeric,
          'OPS-220 Vessel Operations',
          'Bunker barge coordination, agency attendance, and supplier scheduling for MV Elbe Carrier.',
          'pending_director'::public.request_status,
          null::public.approval_stage,
          4
        ),
        (
          'HPM-2026-00010018',
          'Dry-dock support package for MV Hamburg Trader',
          'Vessel maintenance',
          'Blohm Service Partner GmbH',
          18500.00::numeric,
          'TECH-330 Ship Maintenance',
          'Dry-dock support package covering inspection attendance, technical coordination, and service reporting.',
          'approved'::public.request_status,
          null::public.approval_stage,
          3
        ),
        (
          'HPM-2026-00010019',
          'Reefer technician attendance for cargo temperature alarm',
          'Vessel maintenance',
          'CoolCargo Marine Service GmbH',
          1685.00::numeric,
          'TECH-330 Ship Maintenance',
          'Emergency reefer technician attendance requested after cargo temperature alarm during Hamburg port stay.',
          'rejected'::public.request_status,
          'finance'::public.approval_stage,
          2
        ),
        (
          'HPM-2026-00010020',
          'Emergency tug assistance for berth shifting operation',
          'Port agency',
          'Hamburg Tug & Towage GmbH',
          9250.00::numeric,
          'HAM-110 Port Agency Hamburg',
          'Emergency tug assistance for berth shifting after late terminal berth change for MV Baltic Merchant.',
          'pending_manager'::public.request_status,
          null::public.approval_stage,
          1
        )
    ) as invoices(
      reference_number,
      title,
      category,
      supplier_name,
      amount,
      cost_center,
      business_justification,
      status,
      rejected_stage,
      age_days
    )
  loop
    if exists (
      select 1
      from public.requests
      where reference_number = invoice.reference_number
    ) then
      continue;
    end if;

    select id into rule_id
    from public.workflow_rules
    where invoice.amount >= min_amount
      and (max_amount is null or invoice.amount <= max_amount)
    order by priority asc, min_amount desc, created_at asc, id asc
    limit 1;

    stage_list := case
      when invoice.amount < 500 then array['manager']::public.approval_stage[]
      when invoice.amount <= 5000 then array['manager', 'finance']::public.approval_stage[]
      else array['manager', 'finance', 'director']::public.approval_stage[]
    end;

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
      workflow_rule_id,
      supplier_name,
      cost_center,
      reference_number,
      submitted_at,
      created_at,
      updated_at
    )
    values (
      invoice.title,
      invoice.business_justification,
      invoice.amount,
      'EUR',
      department_id,
      employee_id,
      current_date + (14 + invoice.age_days),
      invoice.category,
      invoice.status,
      rule_id,
      invoice.supplier_name,
      invoice.cost_center,
      invoice.reference_number,
      now() - make_interval(days => invoice.age_days) + interval '1 hour',
      now() - make_interval(days => invoice.age_days),
      now() - make_interval(days => invoice.age_days) + interval '2 hours'
    )
    returning id into request_id;

    stage_order := 1;
    foreach stage_value in array stage_list loop
      stage_status := case
        when invoice.status = 'approved' then 'approved'::public.approval_step_status
        when invoice.status = 'rejected' and invoice.rejected_stage = stage_value then 'rejected'::public.approval_step_status
        when invoice.status = 'rejected' and stage_order < array_position(stage_list, invoice.rejected_stage) then 'approved'::public.approval_step_status
        when invoice.status = 'rejected' then 'cancelled'::public.approval_step_status
        when invoice.status = 'pending_manager' and stage_value = 'manager' then 'active'::public.approval_step_status
        when invoice.status = 'pending_finance' and stage_value = 'manager' then 'approved'::public.approval_step_status
        when invoice.status = 'pending_finance' and stage_value = 'finance' then 'active'::public.approval_step_status
        when invoice.status = 'pending_director' and stage_value in ('manager', 'finance') then 'approved'::public.approval_step_status
        when invoice.status = 'pending_director' and stage_value = 'director' then 'active'::public.approval_step_status
        else 'pending'::public.approval_step_status
      end;

      insert into public.approval_steps (
        request_id,
        stage,
        step_order,
        assigned_approver_id,
        status,
        activated_at,
        acted_at,
        created_at,
        updated_at
      )
      values (
        request_id,
        stage_value,
        stage_order,
        case
          when stage_value = 'manager' then manager_id
          when stage_value = 'finance' then finance_id
          else director_id
        end,
        stage_status,
        case
          when stage_status in ('active', 'approved', 'rejected') then now() - make_interval(days => invoice.age_days) + interval '2 hours'
          else null
        end,
        case
          when stage_status in ('approved', 'rejected') then now() - make_interval(days => invoice.age_days) + interval '6 hours'
          else null
        end,
        now() - make_interval(days => invoice.age_days) + interval '2 hours',
        now() - make_interval(days => invoice.age_days) + interval '2 hours'
      );

      stage_order := stage_order + 1;
    end loop;

    insert into public.audit_logs (
      request_id,
      actor_id,
      event_type,
      old_state,
      new_state,
      metadata,
      created_at
    )
    values (
      request_id,
      employee_id,
      'request_submitted',
      'draft'::public.request_status,
      invoice.status,
      jsonb_build_object(
        'source', 'hanseport_maritime_invoice_seed',
        'reference_number', invoice.reference_number,
        'company', 'HansePort Marine Services GmbH'
      ),
      now() - make_interval(days => invoice.age_days) + interval '1 hour'
    );
  end loop;
end;
$$;
