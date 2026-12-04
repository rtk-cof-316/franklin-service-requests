-- Per-department follow-up due dates.
--
-- The follow-up date used to live on the case (cases.followup_due_date), shared by every
-- department on it. Closing a department's side required clearing that date, which wiped
-- the pause for every other department still working the case (e.g. #448-26: MSD closing
-- its side cleared the City Manager's Office's Dec 8 date). Each department's assignment
-- now carries its own date, next to its own status.
--
-- `date` (not timestamptz) on purpose: it's a calendar day, and a timestamptz saved as
-- midnight UTC displays as the previous day in Eastern time.
--
-- cases.followup_due_date is no longer read or written by the app. It's left in place
-- (with its last values) only as a record of what was there before this change.

alter table public.case_departments
  add column if not exists followup_due_date date;

comment on column public.case_departments.followup_due_date is
  'This department''s own follow-up due date for the case. While it is today or later, this department''s silence reminders, 14-day escalation, Needs Update flag and Silent 7+ Days count are paused. Cleared automatically when the department closes its side.';

comment on column public.cases.followup_due_date is
  'DEPRECATED 2026-12-03: replaced by case_departments.followup_due_date (per department). No longer read or written by the app; kept as a historical record.';

-- Carry each case's current date onto the departments still open on it. Rows that already
-- have their own date are left alone, so this is safe to re-run.
update public.case_departments cd
set followup_due_date = c.followup_due_date::date
from public.cases c
where c.id = cd.case_id
  and c.followup_due_date is not null
  and cd.followup_due_date is null
  and not coalesce((select s.is_closing from public.statuses s where s.id = cd.status_id), false);
