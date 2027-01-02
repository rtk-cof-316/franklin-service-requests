-- Each department's shortlist of statuses for its own dropdown. This only filters what the
-- department is offered: no status is removed, and no case or report is affected.
create table public.department_status_choices (
  department_id bigint primary key references public.departments (id) on delete cascade,
  status_ids bigint[] not null,
  updated_by text,
  updated_at timestamptz not null default now()
);

alter table public.department_status_choices enable row level security;
revoke all on public.department_status_choices from anon;

create policy "staff can read status choices" on public.department_status_choices
  for select to authenticated using (true);

create policy "department adds its own status choices" on public.department_status_choices
  for insert to authenticated
  with check (public.get_my_role() = 'admin' or department_id = public.get_my_department_id());

create policy "department changes its own status choices" on public.department_status_choices
  for update to authenticated
  using (public.get_my_role() = 'admin' or department_id = public.get_my_department_id())
  with check (public.get_my_role() = 'admin' or department_id = public.get_my_department_id());
