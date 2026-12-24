-- Deleting leads and account settings. Runs after login.sql and spam.sql.
-- A deleted lead waits in the trash for 30 days, because the free plan has no backups.
alter table public.leads add column if not exists deleted_at timestamptz;

create or replace function private.require_session(p_token text)
returns void language plpgsql stable set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.sessions s
    where s.token_hash = sha256(convert_to(p_token, 'UTF8')) and s.expires_at > now()
  ) then
    raise exception 'signed out' using errcode = '28000';
  end if;
end;
$$;
revoke all on function private.require_session(text) from public;

-- p_deleted true moves leads to the trash, false restores them.
create or replace function public.dashboard_trash(p_token text, p_ids uuid[], p_deleted boolean)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare n int;
begin
  perform private.require_session(p_token);
  update public.leads set deleted_at = case when p_deleted then now() end where id = any (p_ids);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Only leads already in the trash can be deleted for good.
create or replace function public.dashboard_erase(p_token text, p_ids uuid[])
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare n int;
begin
  perform private.require_session(p_token);
  delete from public.leads where id = any (p_ids) and deleted_at is not null;
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function public.dashboard_account(p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_session(p_token);
  return jsonb_build_object(
    'passcodeChangedAt', (select changed_at from private.passcode),
    'devices', (select count(*) from private.sessions where expires_at > now())
  );
end;
$$;

create or replace function public.dashboard_sign_out_others(p_token text)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare n int;
begin
  perform private.require_session(p_token);
  delete from private.sessions where token_hash <> sha256(convert_to(p_token, 'UTF8'));
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke all on function
  public.dashboard_trash(text, uuid[], boolean), public.dashboard_erase(text, uuid[]),
  public.dashboard_account(text), public.dashboard_sign_out_others(text)
  from public, authenticated;
grant execute on function
  public.dashboard_trash(text, uuid[], boolean), public.dashboard_erase(text, uuid[]),
  public.dashboard_account(text), public.dashboard_sign_out_others(text)
  to anon;

-- The daily job also empties the trash of leads deleted more than 30 days ago.
create or replace function public.leads_ping()
returns boolean language sql volatile security definer set search_path = ''
as $$
  delete from public.leads where deleted_at < now() - interval '30 days';
  select true;
$$;
