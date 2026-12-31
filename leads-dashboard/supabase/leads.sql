-- Schema of the "praneeta-leads" Supabase project. Already applied there; kept here to rebuild it elsewhere.
create table if not exists public.leads (
  id            uuid primary key,
  created_at    timestamptz not null default now(),
  form          text not null check (form in ('enquiry', 'partner', 'popup', 'newsletter')),
  name          text not null default '',
  email         text not null,
  phone         text not null default '',
  interest      text not null default '',
  message       text not null default '',
  form_page     text not null default '',
  source_page   text not null default '',
  landing_page  text not null default '',
  referrer      text not null default '',
  utm_source    text not null default '',
  utm_medium    text not null default '',
  utm_campaign  text not null default ''
);

create index if not exists leads_created_at_idx on public.leads (created_at desc, id desc);

-- Locked by default; the rules below open exactly two doors.
alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select, insert on public.leads to service_role;

-- Door 1: the website may add a lead, and nothing else.
grant insert on public.leads to anon;
create policy "website can add leads" on public.leads for insert to anon
  with check (
    length(name) <= 200 and length(email) between 5 and 200 and length(phone) <= 40
    and length(interest) <= 200 and length(message) <= 4000
    and length(form_page) <= 300 and length(source_page) <= 300 and length(landing_page) <= 300
    and length(referrer) <= 300 and length(utm_source) <= 100 and length(utm_medium) <= 100
    and length(utm_campaign) <= 150
    and created_at between now() - interval '1 hour' and now() + interval '1 hour'
  );

-- Door 2: reading needs the private dashboard key. Only its SHA-256 hash is stored.
-- New key:  insert into private.dashboard_keys (key_hash) values (sha256(convert_to('THE-KEY', 'UTF8')));
-- Cancel every existing link:  delete from private.dashboard_keys;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.dashboard_keys (
  key_hash   bytea primary key,
  created_at timestamptz not null default now()
);

create or replace function public.list_leads(p_key text, p_offset int default 0, p_limit int default 1000)
returns setof public.leads
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.dashboard_keys k where k.key_hash = sha256(convert_to(p_key, 'UTF8'))
  ) then
    raise exception 'bad key' using errcode = '28000';
  end if;
  return query
    select * from public.leads l
    order by l.created_at desc, l.id desc
    offset greatest(p_offset, 0) limit least(greatest(p_limit, 1), 1000);
end;
$$;
revoke all on function public.list_leads(text, int, int) from public, authenticated;
grant execute on function public.list_leads(text, int, int) to anon;

-- Daily activity so a free project is not paused. Returns nothing about the leads.
create or replace function public.leads_ping()
returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.leads) is not null $$;
revoke all on function public.leads_ping() from public, authenticated;
grant execute on function public.leads_ping() to anon;
