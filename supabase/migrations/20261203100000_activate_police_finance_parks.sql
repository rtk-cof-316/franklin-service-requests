-- 2026-12-03: more departments now use the system.
--
-- Police/Prosecutor, Finance, and Parks & Rec were retired on 2026-10-30 (is_active = false)
-- and are now active again, each with its own login(s). Library, Welfare, and City Clerks &
-- Tax Collector were added by hand in the Supabase dashboard the same day; the inserts below
-- only record them here so a rebuilt database matches production (no-ops if they exist).
-- Legal, Human Resources, and IT stay retired.

update public.departments set is_active = true
where name in ('Police/Prosecutor', 'Finance', 'Parks & Rec');

insert into public.departments (name, is_active)
select v.name, true
from (values ('Library'), ('Welfare'), ('City Clerks & Tax Collector')) as v(name)
where not exists (select 1 from public.departments d where d.name = v.name);

-- Noise / Nuisance / Animal / Crime used to be blocked on the public form (residents were told
-- to call the police instead). It now routes to Police/Prosecutor like any other issue type.
-- Finance and Parks & Rec get no issue type: they only receive cases by referral or Add department.
update public.issue_types
set default_department_id = (select id from public.departments where name = 'Police/Prosecutor')
where name = 'Noise / Nuisance / Animal / Crime';
