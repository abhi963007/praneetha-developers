-- Passcode login for the leads dashboard. Runs after leads.sql.
-- Forgotten passcode: run the two statements at the bottom, then open the dashboard as /#NEW-SETUP-KEY.

-- One passcode, stored only as a bcrypt hash.
create table if not exists private.passcode (
  only_row   boolean primary key default true check (only_row),
  hash       text not null,
  changed_at timestamptz not null default now()
);

create table if not exists private.sessions (
  token_hash bytea primary key,
  expires_at timestamptz not null
);

create table if not exists private.failed_logins (
  ip_hash text not null,
  at      timestamptz not null default now()
);
create index if not exists failed_logins_at_idx on private.failed_logins (at);

-- 5 wrong tries per visitor in 15 minutes, 50 in an hour from everyone together.
create or replace function private.too_many_tries(p_ip text)
returns boolean language sql stable set search_path = ''
as $$
  select (select count(*) from private.failed_logins where ip_hash = p_ip and at > now() - interval '15 minutes') >= 5
      or (select count(*) from private.failed_logins where at > now() - interval '1 hour') >= 50
$$;

create or replace function private.new_session()
returns text language plpgsql volatile set search_path = ''
as $$
declare token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from private.sessions where expires_at < now();
  insert into private.sessions values (sha256(convert_to(token, 'UTF8')), now() + interval '12 hours');
  return token;
end;
$$;

create or replace function public.dashboard_login(p_passcode text, p_ip text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare stored text;
begin
  -- One attempt at a time, so parallel guesses cannot slip past the limit.
  perform pg_advisory_xact_lock(hashtext('dashboard_login'));
  if private.too_many_tries(coalesce(p_ip, '')) then return '{"error":"locked"}'; end if;
  select hash into stored from private.passcode;
  if stored is null then return '{"error":"not-set"}'; end if;
  if p_passcode is null or extensions.crypt(p_passcode, stored) <> stored then
    delete from private.failed_logins where at < now() - interval '1 day';
    insert into private.failed_logins (ip_hash) values (coalesce(p_ip, ''));
    return '{"error":"wrong"}';
  end if;
  delete from private.failed_logins where ip_hash = coalesce(p_ip, '');
  return jsonb_build_object('token', private.new_session());
end;
$$;

-- p_current is the present passcode, or a one-time setup key. Signs every device out.
create or replace function public.dashboard_set_passcode(p_current text, p_new text, p_ip text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare stored text; setup boolean;
begin
  perform pg_advisory_xact_lock(hashtext('dashboard_login'));
  if private.too_many_tries(coalesce(p_ip, '')) then return '{"error":"locked"}'; end if;
  if p_new is null or length(p_new) < 8 or octet_length(p_new) > 72 then return '{"error":"weak"}'; end if;
  select hash into stored from private.passcode;
  select exists (select 1 from private.dashboard_keys where key_hash = sha256(convert_to(p_current, 'UTF8'))) into setup;
  if not setup and (p_current is null or stored is null or extensions.crypt(p_current, stored) <> stored) then
    insert into private.failed_logins (ip_hash) values (coalesce(p_ip, ''));
    return '{"error":"wrong"}';
  end if;
  insert into private.passcode (hash) values (extensions.crypt(p_new, extensions.gen_salt('bf', 11)))
    on conflict (only_row) do update set hash = excluded.hash, changed_at = now();
  delete from private.dashboard_keys where true;
  delete from private.sessions where true;
  return jsonb_build_object('token', private.new_session());
end;
$$;

create or replace function public.dashboard_logout(p_token text)
returns void language sql volatile security definer set search_path = ''
as $$ delete from private.sessions where token_hash = sha256(convert_to(p_token, 'UTF8')) $$;

create or replace function public.dashboard_leads(p_token text, p_offset int default 0, p_limit int default 1000)
returns setof public.leads language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.sessions s
    where s.token_hash = sha256(convert_to(p_token, 'UTF8')) and s.expires_at > now()
  ) then
    raise exception 'signed out' using errcode = '28000';
  end if;
  return query
    select * from public.leads l
    order by l.created_at desc, l.id desc
    offset greatest(p_offset, 0) limit least(greatest(p_limit, 1), 1000);
end;
$$;

revoke all on function private.too_many_tries(text), private.new_session() from public;
revoke all on function
  public.dashboard_login(text, text), public.dashboard_set_passcode(text, text, text),
  public.dashboard_logout(text), public.dashboard_leads(text, int, int)
  from public, authenticated;
grant execute on function
  public.dashboard_login(text, text), public.dashboard_set_passcode(text, text, text),
  public.dashboard_logout(text), public.dashboard_leads(text, int, int)
  to anon;

-- Forgotten passcode:
--   delete from private.passcode where true;
--   insert into private.dashboard_keys (key_hash) values (sha256(convert_to('NEW-SETUP-KEY', 'UTF8')));
