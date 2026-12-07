-- Remember what departments used to be called.
--
-- case_audit_log stores department names as text ("PZ status changed from ..."), and two
-- reports read that text: department-performance (resolution times) and the Escalated Cases
-- Report. Renaming a department silently dropped its older history from both. This table maps
-- each former name back to its department id, with the moment the name stopped being used --
-- needed because "City Manager" meant the Office (id 10) until 2026-11-08 and has meant the
-- City Manager (id 12) since. The audit log itself is never edited.
--
-- A trigger records every future rename automatically.

create table if not exists public.department_former_names (
  id bigint generated always as identity primary key,
  department_id bigint not null references public.departments (id) on delete cascade,
  former_name text not null,
  used_until timestamptz not null default now()
);
create index if not exists department_former_names_name_idx on public.department_former_names (former_name, used_until);

alter table public.department_former_names enable row level security;
revoke all on public.department_former_names from anon, authenticated;
grant select on public.department_former_names to authenticated;
create policy "staff can read former department names"
  on public.department_former_names for select to authenticated using (true);

create or replace function public.record_department_rename()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.name is distinct from old.name then
    insert into public.department_former_names (department_id, former_name) values (old.id, old.name);
  end if;
  return new;
end;
$$;
revoke all on function public.record_department_rename() from public, anon, authenticated;

drop trigger if exists trg_record_department_rename on public.departments;
create trigger trg_record_department_rename
  after update of name on public.departments
  for each row execute function public.record_department_rename();

-- Renames that happened before the trigger existed. Looked up by the CURRENT name; times are
-- when each old name stopped appearing (City Manager times are the migration apply time).
insert into public.department_former_names (department_id, former_name, used_until)
select d.id, v.former_name, v.used_until
from (values
  ('Planning & Zoning',   'PZA',                  timestamptz '2026-09-18 00:00:00+00'),
  ('Planning & Zoning',   'PZ',                   timestamptz '2026-12-04 00:00:00+00'),
  ('City Manager''s Office', 'City Manager',      timestamptz '2026-11-08 19:01:37+00'),
  ('City Manager',        'City Manager (Direct)', timestamptz '2026-11-08 19:01:37+00')
) as v(current_name, former_name, used_until)
join public.departments d on d.name = v.current_name
where not exists (
  select 1 from public.department_former_names f where f.department_id = d.id and f.former_name = v.former_name
);
