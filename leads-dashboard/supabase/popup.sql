-- Lets leads from the website's timed popup be saved. For a database created before the popup existed.
alter table public.leads drop constraint if exists leads_form_check;
alter table public.leads add constraint leads_form_check check (form in ('enquiry', 'partner', 'popup', 'newsletter'));
