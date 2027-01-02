-- Statuses requested by MSD. Run at the same time as the code that handles them goes live.
insert into public.statuses (name, is_closing, is_91a_only)
select v.name, v.is_closing, false
from (values
  ('In Review', false),
  ('On Hold', false),
  ('Completed', true),
  ('More Info Needed', false),
  ('Not Municipally Maintained', true)
) as v (name, is_closing)
where not exists (select 1 from public.statuses s where s.name = v.name);
