-- "What's new" system update pop-up: who has acknowledged which update.
--
-- The updates themselves are defined in code (src/systemUpdates.js), each with a stable
-- `key`. A staff member sees an update once; clicking "Got it" writes a row here and it never
-- shows for that login again (on any computer or browser, unlike localStorage).
--
-- Users can read and insert only their own rows; there is no update or delete. The system
-- superuser can read everyone's rows, to see who has acknowledged an update.

create table if not exists public.system_update_acks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  update_key text not null check (char_length(update_key) between 1 and 100),
  acknowledged_at timestamptz not null default now(),
  primary key (user_id, update_key)
);

alter table public.system_update_acks enable row level security;

revoke all on public.system_update_acks from anon, authenticated;
grant select, insert on public.system_update_acks to authenticated;

create policy "read own update acks"
  on public.system_update_acks for select to authenticated
  using (user_id = auth.uid() or public.is_system_superuser());

create policy "acknowledge updates as yourself"
  on public.system_update_acks for insert to authenticated
  with check (user_id = auth.uid());
