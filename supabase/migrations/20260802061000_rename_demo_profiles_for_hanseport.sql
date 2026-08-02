with ranked_demo_profiles as (
  select
    id,
    role,
    row_number() over (partition by role order by created_at, id) as role_index
  from public.profiles
  where full_name ilike 'demo%'
    or full_name ilike '% demo'
    or full_name ilike '%demo %'
    or full_name in (
      'Employee',
      'Manager',
      'Finance',
      'Director',
      'Administrator',
      'Purchasing Officer'
    )
),
replacement_names as (
  select *
  from (
    values
      ('employee'::public.user_role, 1, 'Klara Hoffmann'),
      ('employee'::public.user_role, 2, 'Jonas Petersen'),
      ('employee'::public.user_role, 3, 'Mira Schulte'),
      ('manager'::public.user_role, 1, 'Markus Vogel'),
      ('manager'::public.user_role, 2, 'Sabine Kruger'),
      ('finance'::public.user_role, 1, 'Anja Becker'),
      ('finance'::public.user_role, 2, 'Felix Neumann'),
      ('director'::public.user_role, 1, 'Dr. Lena Hartmann'),
      ('director'::public.user_role, 2, 'Thomas Brandt'),
      ('administrator'::public.user_role, 1, 'Stefan Richter')
  ) as names(role, role_index, full_name)
)
update public.profiles profile
set full_name = replacement_names.full_name
from ranked_demo_profiles
join replacement_names
  on replacement_names.role = ranked_demo_profiles.role
  and replacement_names.role_index = ranked_demo_profiles.role_index
where profile.id = ranked_demo_profiles.id;

update public.departments
set name = case name
  when 'Operations' then 'Port Agency'
  when 'Engineering' then 'Technical Services'
  when 'People' then 'Crew Logistics'
  when 'Sales' then 'Vessel Operations'
  else name
end
where name in ('Operations', 'Engineering', 'People', 'Sales');

update public.workflow_rules
set name = case name
  when 'Low-value purchase request' then 'Low-value maritime invoice'
  when 'Medium-value purchase request' then 'Medium-value maritime invoice'
  when 'High-value purchase request' then 'High-value maritime invoice'
  else name
end
where name in (
  'Low-value purchase request',
  'Medium-value purchase request',
  'High-value purchase request'
);
