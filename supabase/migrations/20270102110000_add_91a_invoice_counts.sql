-- What a Right-to-Know requestor is charged for: black and white pages and City USB drives.
alter table public.details_91a
  add column if not exists print_pages integer check (print_pages >= 0),
  add column if not exists usb_drives integer check (usb_drives >= 0);
