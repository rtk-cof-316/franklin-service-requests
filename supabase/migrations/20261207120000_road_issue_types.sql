-- Mark which issue types are road issues, instead of matching them by name in the app.
--
-- Road Watch, the public form's map lookup and the admin "Geocode Location" button each had
-- their own hard-coded list of names. Renaming "Signage / Traffic" to
-- "Signage (incl. Message Board) / Traffic" silently dropped signage cases from all three.

alter table public.issue_types add column if not exists is_road boolean not null default false;

update public.issue_types
set is_road = true
where name in ('Pothole', 'Crack / Pavement', 'Drainage', 'Heave', 'Plowing / Sanding',
               'Signage / Traffic', 'Signage (incl. Message Board) / Traffic');
