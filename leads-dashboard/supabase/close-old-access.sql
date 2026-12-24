-- Run after the login and spam protection are deployed: removes the earlier, weaker ways in.
drop policy if exists "website can add leads" on public.leads;
revoke all on public.leads from anon;
drop function if exists public.list_leads(text, int, int);
