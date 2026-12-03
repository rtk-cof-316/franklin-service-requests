-- The retired CAR module's admin check still named bdemers@franklinnh.gov, a login that has
-- been retired (its Supabase Auth account may still exist). Point it at the City Manager's
-- Office address instead, matching src/carConfig.js. The module itself stays switched off.
create or replace function public.is_car_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.email(), '') in ('cmoffice@franklinnh.gov', 'citymgr@franklinnh.gov');
$$;
