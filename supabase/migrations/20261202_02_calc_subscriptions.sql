-- Calculator Pro subscriptions (Whop). Additive: three private tables and the functions around them.
--   calc_members   one row per Whop membership, kept current by the be-calc edge function (webhooks)
--   calc_events    every webhook received, by its webhook-id (so a repeated delivery is ignored)
--   calc_sessions  "Sign in with Whop" sessions of the calculator page (only a hash of the token is stored)
-- No email address or name is stored: a subscriber is known by the Whop user id alone.
create table if not exists be_private.calc_members (
  id text primary key,
  env text not null default 'production',
  user_id text,
  product_id text,
  plan_id text,
  status text not null,
  billing_days integer,
  price numeric,
  currency text,
  cancel_at_period_end boolean not null default false,
  cancel_option text,
  period_start timestamptz,
  period_end timestamptz,
  expires_at timestamptz,
  whop_created_at timestamptz,
  whop_updated_at timestamptz,
  canceled_at timestamptz,
  ended_at timestamptz,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  raw jsonb
);
create index if not exists calc_members_user on be_private.calc_members (user_id, env);
create table if not exists be_private.calc_events (
  id text primary key,
  env text,
  type text,
  membership_id text,
  received_at timestamptz not null default now(),
  note text,
  payload jsonb
);
create index if not exists calc_events_received on be_private.calc_events (received_at desc);
create table if not exists be_private.calc_sessions (
  token_hash text primary key,
  user_id text not null,
  env text not null,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table be_private.calc_members enable row level security;
alter table be_private.calc_events enable row level security;
alter table be_private.calc_sessions enable row level security;

-- Statuses that keep access (Whop: active, trialing and completed keep access; past_due is the grace period).
create or replace function be_private.calc_has_access(p_status text) returns boolean
language sql immutable set search_path to '' as $$
  select p_status in ('active', 'trialing', 'completed', 'past_due');
$$;

-- The product and environment the founder set in the portal (SaaS > Subscriptions).
create or replace function be_private.calc_setting(p_key text) returns text
language sql stable set search_path to '' as $$
  select d.data->'saas'->'whop'->>p_key from public.donations d where d.id = 'SAAS-CONFIG';
$$;

-- One webhook event. p_m is the membership, already reduced to plain fields by the edge function.
create or replace function public.be_calc_member_put(p_event_id text, p_event_type text, p_env text, p_m jsonb, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_rows integer;
  v_id text := nullif(p_m->>'id', '');
  v_status text := coalesce(nullif(p_m->>'status', ''), 'unknown');
  v_upd timestamptz := nullif(p_m->>'updated_at', '')::timestamptz;
  v_old timestamptz;
  v_access boolean;
begin
  insert into be_private.calc_events (id, env, type, membership_id, payload)
  values (p_event_id, p_env, p_event_type, v_id, p_payload) on conflict (id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return jsonb_build_object('duplicate', true); end if;
  if v_id is null then
    update be_private.calc_events set note = 'no membership in this event' where id = p_event_id;
    return jsonb_build_object('ignored', true);
  end if;
  select m.whop_updated_at into v_old from be_private.calc_members m where m.id = v_id for update;
  if found and v_upd is not null and v_old is not null and v_upd < v_old then
    update be_private.calc_events set note = 'older than the stored state' where id = p_event_id;
    return jsonb_build_object('stale', true);
  end if;
  v_access := be_private.calc_has_access(v_status);
  insert into be_private.calc_members as m (id, env, user_id, product_id, plan_id, status, billing_days, price, currency,
      cancel_at_period_end, cancel_option, period_start, period_end, expires_at, whop_created_at, whop_updated_at, canceled_at, ended_at, raw)
  values (v_id, p_env, nullif(p_m->>'user_id', ''), nullif(p_m->>'product_id', ''), nullif(p_m->>'plan_id', ''), v_status,
      nullif(p_m->>'billing_days', '')::integer, nullif(p_m->>'price', '')::numeric, nullif(p_m->>'currency', ''),
      coalesce((p_m->>'cancel_at_period_end')::boolean, false), nullif(p_m->>'cancel_option', ''),
      nullif(p_m->>'period_start', '')::timestamptz, nullif(p_m->>'period_end', '')::timestamptz, nullif(p_m->>'expires_at', '')::timestamptz,
      nullif(p_m->>'created_at', '')::timestamptz, v_upd, nullif(p_m->>'canceled_at', '')::timestamptz,
      case when v_access then null else now() end, p_m)
  on conflict (id) do update set
      env = excluded.env,
      user_id = coalesce(excluded.user_id, m.user_id),
      product_id = coalesce(excluded.product_id, m.product_id),
      plan_id = coalesce(excluded.plan_id, m.plan_id),
      status = excluded.status,
      billing_days = coalesce(excluded.billing_days, m.billing_days),
      price = coalesce(excluded.price, m.price),
      currency = coalesce(excluded.currency, m.currency),
      cancel_at_period_end = excluded.cancel_at_period_end,
      cancel_option = coalesce(excluded.cancel_option, m.cancel_option),
      period_start = coalesce(excluded.period_start, m.period_start),
      period_end = coalesce(excluded.period_end, m.period_end),
      expires_at = excluded.expires_at,
      whop_created_at = coalesce(excluded.whop_created_at, m.whop_created_at),
      whop_updated_at = coalesce(excluded.whop_updated_at, m.whop_updated_at),
      canceled_at = excluded.canceled_at,
      ended_at = case when v_access then null else coalesce(m.ended_at, now()) end,
      updated_at = now(),
      raw = excluded.raw;
  return jsonb_build_object('ok', true, 'status', v_status, 'access', v_access);
end $$;

-- What a signed-in Whop user may open right now.
create or replace function be_private.calc_entitlement(p_user text, p_env text) returns jsonb
language sql stable set search_path to '' as $$
  select coalesce((
    select jsonb_build_object('active', true, 'status', m.status, 'days', m.billing_days, 'until', m.period_end, 'canceling', m.cancel_at_period_end)
      from be_private.calc_members m
     where m.user_id = p_user and m.env = p_env
       and m.product_id = be_private.calc_setting('productId')
       and be_private.calc_has_access(m.status)
       and (m.expires_at is null or m.expires_at > now())
       and (m.period_end is null or m.period_end > now() - interval '7 days')
     order by m.period_end desc nulls first limit 1), jsonb_build_object('active', false));
$$;

create or replace function public.be_calc_session_put(p_hash text, p_user text, p_env text)
returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  delete from be_private.calc_sessions where expires_at < now();
  insert into be_private.calc_sessions (token_hash, user_id, env, expires_at)
  values (p_hash, p_user, p_env, now() + interval '30 days')
  on conflict (token_hash) do update set last_seen = now();
  return be_private.calc_entitlement(p_user, p_env) || jsonb_build_object('signedIn', true);
end $$;

create or replace function public.be_calc_session_get(p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v be_private.calc_sessions;
begin
  update be_private.calc_sessions s set last_seen = now() where s.token_hash = p_hash and s.expires_at > now() returning * into v;
  if not found then return jsonb_build_object('signedIn', false, 'active', false); end if;
  return be_private.calc_entitlement(v.user_id, v.env) || jsonb_build_object('signedIn', true);
end $$;

create or replace function public.be_calc_session_drop(p_hash text)
returns void language sql security definer set search_path to '' as $$
  delete from be_private.calc_sessions where token_hash = p_hash;
$$;

-- Founder Portal > SaaS > Subscriptions: the numbers and the latest records (founder only).
create or replace function public.be_calc_admin()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare
  v_env text := coalesce(nullif(be_private.calc_setting('env'), ''), 'production');
  v_product text := be_private.calc_setting('productId');
  v jsonb;
begin
  if not public.be_is_founder() then raise exception 'founder only'; end if;
  with m as (
    select c.*, be_private.calc_has_access(c.status) as access, coalesce(c.whop_created_at, c.first_seen) as started
      from be_private.calc_members c where c.env = v_env and c.product_id = v_product
  ), cal as (
    select g::date as d from generate_series((now() - interval '89 days')::date, now()::date, interval '1 day') g
  )
  select jsonb_build_object(
    'env', v_env, 'product', v_product,
    'counts', (select jsonb_build_object(
        'access', count(*) filter (where access),
        'renewing', count(*) filter (where access and not cancel_at_period_end and status <> 'past_due'),
        'canceling', count(*) filter (where access and cancel_at_period_end),
        'trialing', count(*) filter (where status = 'trialing'),
        'pastDue', count(*) filter (where status = 'past_due'),
        'ended', count(*) filter (where not access),
        'total', count(*)) from m),
    'mrr', (select coalesce(round(sum(price / nullif(billing_days, 0) * 30) filter (where access and billing_days > 0), 2), 0) from m),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('days', days, 'active', n, 'canceling', c) order by days)
                         from (select coalesce(billing_days, 0) as days, count(*) as n, count(*) filter (where cancel_at_period_end) as c
                                 from m where access group by 1) p), '[]'::jsonb),
    'new30', (select count(*) from m where started > now() - interval '30 days'),
    'ended30', (select count(*) from m where ended_at > now() - interval '30 days'),
    'start30', (select count(*) from m where started <= now() - interval '30 days' and (ended_at is null or ended_at > now() - interval '30 days')),
    'reasons', coalesce((select jsonb_agg(jsonb_build_object('option', o, 'n', n) order by n desc)
                           from (select coalesce(cancel_option, 'not given') as o, count(*) as n from m where cancel_at_period_end or not access group by 1) r), '[]'::jsonb),
    'daily', (select jsonb_agg(jsonb_build_object('d', cal.d,
                 'new', (select count(*) from m where m.started::date = cal.d),
                 'ended', (select count(*) from m where m.ended_at::date = cal.d),
                 'active', (select count(*) from m where m.started::date <= cal.d and (m.ended_at is null or m.ended_at::date > cal.d))) order by cal.d) from cal),
    'members', coalesce((select jsonb_agg(x) from (
                 select jsonb_build_object('id', right(id, 6), 'status', status, 'days', billing_days, 'price', price, 'since', started,
                        'until', period_end, 'canceling', cancel_at_period_end, 'ended', ended_at, 'option', cancel_option) as x
                   from m order by started desc limit 60) s), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(x) from (
                 select jsonb_build_object('type', e.type, 'at', e.received_at, 'membership', right(coalesce(e.membership_id, ''), 6), 'note', e.note) as x
                   from be_private.calc_events e where e.env = v_env order by e.received_at desc limit 20) s), '[]'::jsonb),
    'lastEvent', (select max(e.received_at) from be_private.calc_events e where e.env = v_env)
  ) into v;
  return v;
end $$;

revoke all on function public.be_calc_member_put(text, text, text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.be_calc_session_put(text, text, text) from public, anon, authenticated;
revoke all on function public.be_calc_session_get(text) from public, anon, authenticated;
revoke all on function public.be_calc_session_drop(text) from public, anon, authenticated;
revoke all on function public.be_calc_admin() from public, anon;
grant execute on function public.be_calc_member_put(text, text, text, jsonb, jsonb) to service_role;
grant execute on function public.be_calc_session_put(text, text, text) to service_role;
grant execute on function public.be_calc_session_get(text) to service_role;
grant execute on function public.be_calc_session_drop(text) to service_role;
grant execute on function public.be_calc_admin() to authenticated;
