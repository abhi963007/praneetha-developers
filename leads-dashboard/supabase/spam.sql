-- Spam protection for the website forms. Runs after leads.sql and login.sql.
-- The website adds leads through add_lead, which limits floods and drops repeats.
create table if not exists private.form_sends (
  ip_hash text not null,
  at      timestamptz not null default now()
);
create index if not exists form_sends_at_idx on private.form_sends (at);

create or replace function public.add_lead(p_lead jsonb, p_ip text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare l public.leads;
begin
  l := jsonb_populate_record(null::public.leads, p_lead);
  if length(l.name) > 200 or length(l.email) not between 5 and 200 or length(l.phone) > 40
     or length(l.interest) > 200 or length(l.message) > 4000
     or length(concat(l.form_page, l.source_page, l.landing_page, l.referrer, l.utm_source, l.utm_medium, l.utm_campaign)) > 2000
  then return '{"error":"invalid"}'; end if;

  perform pg_advisory_xact_lock(hashtext('add_lead'));
  delete from private.form_sends where at < now() - interval '1 day';
  -- 10 an hour from one connection (offices and mobile networks share one), 200 an hour in total.
  if (select count(*) from private.form_sends where ip_hash = coalesce(p_ip, '') and at > now() - interval '1 hour') >= 10
     or (select count(*) from private.form_sends where at > now() - interval '1 hour') >= 200
  then return '{"error":"limit"}'; end if;
  insert into private.form_sends (ip_hash) values (coalesce(p_ip, ''));

  -- The same form sent twice (double tap, refresh) is kept once.
  if exists (
    select 1 from public.leads x
    where x.created_at > now() - interval '10 minutes' and x.form = l.form
      and lower(x.email) = lower(l.email) and x.phone = l.phone and x.message = l.message
  ) then return '{"ok":true}'; end if;

  l.created_at := now();
  insert into public.leads values (l.*);
  return '{"ok":true}';
end;
$$;
revoke all on function public.add_lead(jsonb, text) from public, authenticated;
grant execute on function public.add_lead(jsonb, text) to anon;
