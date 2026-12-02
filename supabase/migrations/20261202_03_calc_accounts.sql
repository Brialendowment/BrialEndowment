-- Calculator Pro logins. Whop only takes the payment; the login belongs to The Brial Endowment.
--   calc_accounts  one login (email + password hash); it may be shared inside a lab
--   calc_payments  each paid Whop payment, by its pay_ id: this is how a buyer who comes back from the
--                  checkout (the address carries the payment id) is matched to the membership just bought
--   calc_links     one-time links sent by email: reset a password, or create the login after paying
--   calc_attempts  recent failed sign-ins and link requests, to slow down guessing
-- A membership belongs to at most one login (calc_members.account_id); a session belongs to a login.
create table if not exists be_private.calc_accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  pass_hash text not null,
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  last_login timestamptz
);
create table if not exists be_private.calc_payments (
  id text primary key,
  env text not null,
  membership_id text,
  product_id text,
  buyer_email text,
  reason text,
  paid_at timestamptz,
  received_at timestamptz not null default now()
);
create index if not exists calc_payments_member on be_private.calc_payments (membership_id);
create index if not exists calc_payments_email on be_private.calc_payments (lower(buyer_email));
create table if not exists be_private.calc_links (
  token_hash text primary key,
  kind text not null check (kind in ('reset', 'claim')),
  account_id uuid references be_private.calc_accounts (id) on delete cascade,
  membership_id text,
  email text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz
);
create table if not exists be_private.calc_attempts (
  key text not null,
  at timestamptz not null default now()
);
create index if not exists calc_attempts_key on be_private.calc_attempts (key, at);
alter table be_private.calc_accounts enable row level security;
alter table be_private.calc_payments enable row level security;
alter table be_private.calc_links enable row level security;
alter table be_private.calc_attempts enable row level security;

alter table be_private.calc_members add column if not exists account_id uuid references be_private.calc_accounts (id) on delete set null;
create index if not exists calc_members_account on be_private.calc_members (account_id);
alter table be_private.calc_sessions add column if not exists account_id uuid references be_private.calc_accounts (id) on delete cascade;
create index if not exists calc_sessions_account on be_private.calc_sessions (account_id);

-- "Sign in with Whop" is retired: its session function stays in place but nothing may call it any more
revoke all on function public.be_calc_session_put(text, text, text) from public, anon, authenticated, service_role;

create or replace function be_private.calc_env() returns text
language sql stable set search_path to '' as $$
  select coalesce(nullif(be_private.calc_setting('env'), ''), 'production');
$$;

create or replace function be_private.calc_email(p text) returns text
language sql immutable set search_path to '' as $$
  select case when length(trim(p)) <= 254 and lower(trim(p)) ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then lower(trim(p)) end;
$$;

-- b***@example.org, for a hint that does not give the address away
create or replace function be_private.calc_mask(p text) returns text
language sql immutable set search_path to '' as $$
  select left(p, 1) || '***' || substr(p, position('@' in p));
$$;

-- What a login may open right now.
create or replace function be_private.calc_entitlement_of(p_account uuid) returns jsonb
language sql stable set search_path to '' as $$
  select coalesce((
    select jsonb_build_object('active', true, 'status', m.status, 'days', m.billing_days, 'until', m.period_end, 'canceling', m.cancel_at_period_end)
      from be_private.calc_members m
     where m.account_id = p_account and m.env = be_private.calc_env()
       and m.product_id = be_private.calc_setting('productId')
       and be_private.calc_has_access(m.status)
       and (m.expires_at is null or m.expires_at > now())
       and (m.period_end is null or m.period_end > now() - interval '7 days')
     order by m.period_end desc nulls first limit 1), jsonb_build_object('active', false));
$$;

-- A later purchase paid with the email of a login joins that login by itself. Only logins whose
-- email is proven (it came from the payment, or from a link sent to it) take part.
create or replace function be_private.calc_adopt(p_account uuid) returns void
language sql set search_path to '' as $$
  update be_private.calc_members m set account_id = p_account where m.account_id is null
     and exists (select 1 from be_private.calc_payments p join be_private.calc_accounts a on a.id = p_account
                  where p.membership_id = m.id and a.email_verified and p.buyer_email is not null and lower(p.buyer_email) = a.email);
$$;

create or replace function be_private.calc_throttled(p_key text, p_max integer, p_window interval) returns boolean
language plpgsql set search_path to '' as $$
begin
  delete from be_private.calc_attempts where at < now() - interval '1 day';
  return (select count(*) from be_private.calc_attempts a where a.key = p_key and a.at > now() - p_window) >= p_max;
end $$;

-- Opens a session for a login. A login may be shared with lab colleagues: the ten devices used
-- most recently stay signed in, an eleventh signs the oldest one out (its session is ended, not erased).
create or replace function be_private.calc_session_open(p_account uuid, p_hash text) returns jsonb
language plpgsql set search_path to '' as $$
declare v_email text;
begin
  -- user_id and env are columns of the retired Whop sign in; they are filled so the old constraints hold
  insert into be_private.calc_sessions (token_hash, user_id, env, account_id, expires_at)
  values (p_hash, 'login', be_private.calc_env(), p_account, now() + interval '60 days') on conflict (token_hash) do nothing;
  update be_private.calc_sessions set expires_at = now() where account_id = p_account and expires_at > now() and token_hash <> p_hash and token_hash not in (select k.token_hash from be_private.calc_sessions k where k.account_id = p_account and k.expires_at > now() and k.token_hash <> p_hash order by k.last_seen desc, k.created_at desc limit 9);
  update be_private.calc_accounts set last_login = now() where id = p_account returning email into v_email;
  perform be_private.calc_adopt(p_account);
  return be_private.calc_entitlement_of(p_account) || jsonb_build_object('signedIn', true, 'email', v_email);
end $$;

-- Links the membership a payment opened to a login, when it is ours and has no login yet.
create or replace function be_private.calc_link_payment(p_account uuid, p_payment text) returns void
language sql set search_path to '' as $$
  update be_private.calc_members m set account_id = p_account from be_private.calc_payments p where p.id = p_payment
     and p.env = be_private.calc_env() and m.id = p.membership_id and m.env = p.env
     and m.account_id is null and m.product_id = be_private.calc_setting('productId');
$$;

-- One paid payment from the webhook. p_p is already reduced to plain fields by the edge function.
create or replace function public.be_calc_payment_put(p_event_id text, p_event_type text, p_env text, p_p jsonb, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_rows integer;
  v_id text := nullif(p_p->>'id', '');
  v_mem text := nullif(p_p->>'membership_id', '');
  v_email text := be_private.calc_email(p_p->>'email');
begin
  insert into be_private.calc_events (id, env, type, membership_id, payload)
  values (p_event_id, p_env, p_event_type, v_mem, p_payload) on conflict (id) do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return jsonb_build_object('duplicate', true); end if;
  if v_id is null or v_mem is null then
    update be_private.calc_events set note = 'payment without a membership' where id = p_event_id;
    return jsonb_build_object('ignored', true);
  end if;
  insert into be_private.calc_payments as p (id, env, membership_id, product_id, buyer_email, reason, paid_at)
  values (v_id, p_env, v_mem, nullif(p_p->>'product_id', ''), v_email, nullif(p_p->>'reason', ''), nullif(p_p->>'paid_at', '')::timestamptz)
  on conflict (id) do update set membership_id = coalesce(excluded.membership_id, p.membership_id), product_id = coalesce(excluded.product_id, p.product_id), buyer_email = coalesce(excluded.buyer_email, p.buyer_email), paid_at = coalesce(excluded.paid_at, p.paid_at) where p.id = excluded.id;
  if v_email is not null then
    update be_private.calc_members m set account_id = a.id from be_private.calc_accounts a where m.id = v_mem
       and m.account_id is null and a.email = v_email and a.email_verified;
  end if;
  return jsonb_build_object('ok', true, 'payment', true);
end $$;

-- A buyer is back from the checkout with a payment id: where does that payment stand?
--   pending   Whop's messages have not arrived yet (the page asks again)
--   inactive  the payment is known but its subscription gives no access
--   claimed   the subscription already has a login
--   login     the buyer's email already has a login: sign in and it is added
--   new       create the login now
create or replace function public.be_calc_claim_info(p_payment text)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare
  p be_private.calc_payments;
  m be_private.calc_members;
  v_email text;
begin
  select * into p from be_private.calc_payments x where x.id = p_payment and x.env = be_private.calc_env();
  if not found then return jsonb_build_object('state', 'pending'); end if;
  select * into m from be_private.calc_members x where x.id = p.membership_id and x.env = p.env and x.product_id = be_private.calc_setting('productId');
  if not found then return jsonb_build_object('state', 'pending'); end if;
  if not be_private.calc_has_access(m.status) then return jsonb_build_object('state', 'inactive'); end if;
  if m.account_id is not null then
    return jsonb_build_object('state', 'claimed', 'hint', (select be_private.calc_mask(a.email) from be_private.calc_accounts a where a.id = m.account_id));
  end if;
  v_email := be_private.calc_email(p.buyer_email);
  return jsonb_build_object('state', case when v_email is not null and exists (select 1 from be_private.calc_accounts a where a.email = v_email) then 'login' else 'new' end,
                            'email', v_email, 'days', m.billing_days, 'until', m.period_end);
end $$;

-- Creates the login of a paid subscription. The email is the one the buyer paid with whenever Whop
-- gave it; only when it did not is the typed address used.
create or replace function public.be_calc_signup(p_payment text, p_email text, p_password text, p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  p be_private.calc_payments;
  m be_private.calc_members;
  v_email text;
  v_id uuid;
begin
  if p_password is null or length(p_password) < 8 or length(p_password) > 200 then return jsonb_build_object('error', 'weak_password'); end if;
  select * into p from be_private.calc_payments x where x.id = p_payment and x.env = be_private.calc_env();
  if not found then return jsonb_build_object('error', 'not_ready'); end if;
  select * into m from be_private.calc_members x where x.id = p.membership_id and x.env = p.env and x.product_id = be_private.calc_setting('productId') for update;
  if not found or not be_private.calc_has_access(m.status) then return jsonb_build_object('error', 'not_ready'); end if;
  if m.account_id is not null then return jsonb_build_object('error', 'claimed'); end if;
  v_email := coalesce(be_private.calc_email(p.buyer_email), be_private.calc_email(p_email));
  if v_email is null then return jsonb_build_object('error', 'bad_email'); end if;
  if exists (select 1 from be_private.calc_accounts a where a.email = v_email) then return jsonb_build_object('error', 'has_login', 'email', v_email); end if;
  begin
    insert into be_private.calc_accounts (email, pass_hash, email_verified)
    values (v_email, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), be_private.calc_email(p.buyer_email) is not null)
    returning id into v_id;
  exception when unique_violation then
    return jsonb_build_object('error', 'has_login', 'email', v_email);
  end;
  update be_private.calc_members set account_id = v_id where id = m.id;
  return be_private.calc_session_open(v_id, p_hash) || jsonb_build_object('created', true);
end $$;

-- Email and password. With a payment id (back from the checkout) the new subscription joins this login.
create or replace function public.be_calc_signin(p_email text, p_password text, p_hash text, p_payment text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_email text := be_private.calc_email(p_email);
  a be_private.calc_accounts;
  v_ok boolean := false;
begin
  if v_email is null or p_password is null or length(p_password) > 200 then return jsonb_build_object('error', 'wrong'); end if;
  if be_private.calc_throttled('in:' || v_email, 8, interval '15 minutes') then return jsonb_build_object('error', 'too_many'); end if;
  select * into a from be_private.calc_accounts x where x.email = v_email;
  if found then v_ok := extensions.crypt(p_password, a.pass_hash) = a.pass_hash;
  else perform extensions.crypt(p_password, extensions.gen_salt('bf', 10)); end if;   -- same work either way
  if not v_ok then
    insert into be_private.calc_attempts (key) values ('in:' || v_email);
    return jsonb_build_object('error', 'wrong');
  end if;
  if p_payment is not null then perform be_private.calc_link_payment(a.id, p_payment); end if;
  return be_private.calc_session_open(a.id, p_hash);
end $$;

create or replace function public.be_calc_session_get(p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_account uuid;
begin
  update be_private.calc_sessions s set last_seen = now(), expires_at = now() + interval '60 days' where s.token_hash = p_hash
     and s.expires_at > now() and s.account_id is not null returning s.account_id into v_account;
  if not found then return jsonb_build_object('signedIn', false, 'active', false); end if;
  perform be_private.calc_adopt(v_account);
  return be_private.calc_entitlement_of(v_account)
      || jsonb_build_object('signedIn', true, 'email', (select a.email from be_private.calc_accounts a where a.id = v_account));
end $$;

-- A signed-in subscriber is back from the checkout: the new subscription joins the login in use.
create or replace function public.be_calc_attach(p_hash text, p_payment text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_account uuid;
begin
  select s.account_id into v_account from be_private.calc_sessions s where s.token_hash = p_hash and s.expires_at > now() and s.account_id is not null;
  if not found then return jsonb_build_object('signedIn', false, 'active', false); end if;
  perform be_private.calc_link_payment(v_account, p_payment);
  return public.be_calc_session_get(p_hash);
end $$;

-- "Email me a link": a reset link for an existing login, or, for a buyer who paid but never
-- created the login, a link to create it. Says nothing about whether the address is known.
create or replace function public.be_calc_recover(p_email text, p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_email text := be_private.calc_email(p_email);
  v_account uuid;
  v_mem text;
begin
  if v_email is null then return jsonb_build_object('kind', null); end if;
  if be_private.calc_throttled('rc:' || v_email, 3, interval '1 hour') then return jsonb_build_object('kind', null); end if;
  insert into be_private.calc_attempts (key) values ('rc:' || v_email);
  select a.id into v_account from be_private.calc_accounts a where a.email = v_email;
  if found then
    insert into be_private.calc_links (token_hash, kind, account_id, email, expires_at) values (p_hash, 'reset', v_account, v_email, now() + interval '2 hours');
    return jsonb_build_object('kind', 'reset', 'email', v_email);
  end if;
  select m.id into v_mem
    from be_private.calc_payments p join be_private.calc_members m on m.id = p.membership_id and m.env = p.env
   where lower(p.buyer_email) = v_email and p.env = be_private.calc_env() and m.account_id is null
     and m.product_id = be_private.calc_setting('productId') and be_private.calc_has_access(m.status)
   order by p.received_at desc limit 1;
  if found then
    insert into be_private.calc_links (token_hash, kind, membership_id, email, expires_at) values (p_hash, 'claim', v_mem, v_email, now() + interval '24 hours');
    return jsonb_build_object('kind', 'claim', 'email', v_email);
  end if;
  return jsonb_build_object('kind', null);
end $$;

create or replace function public.be_calc_link_info(p_hash text)
returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce((select jsonb_build_object('kind', l.kind, 'email', l.email) from be_private.calc_links l
                    where l.token_hash = p_hash and l.used_at is null and l.expires_at > now()), jsonb_build_object('kind', null));
$$;

-- Uses a link once: sets the password (and, for a buyer without a login, creates it), then signs in.
-- A changed password signs every device out, which is what a shared login needs after a leak.
create or replace function public.be_calc_link_use(p_link text, p_password text, p_hash text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  l be_private.calc_links;
  v_id uuid;
begin
  if p_password is null or length(p_password) < 8 or length(p_password) > 200 then return jsonb_build_object('error', 'weak_password'); end if;
  select * into l from be_private.calc_links x where x.token_hash = p_link and x.used_at is null and x.expires_at > now() for update;
  if not found then return jsonb_build_object('error', 'expired'); end if;
  if l.kind = 'reset' then
    v_id := l.account_id;
  else
    select a.id into v_id from be_private.calc_accounts a where a.email = l.email;
  end if;
  if v_id is null then
    insert into be_private.calc_accounts (email, pass_hash, email_verified)
    values (l.email, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), true) returning id into v_id;
  else
    update be_private.calc_accounts set pass_hash = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), email_verified = true where id = v_id;
    update be_private.calc_sessions set expires_at = now() where account_id = v_id and expires_at > now();
  end if;
  if l.kind = 'claim' then
    update be_private.calc_members set account_id = v_id where id = l.membership_id and account_id is null;
  end if;
  update be_private.calc_links set used_at = now() where token_hash = p_link;
  update be_private.calc_attempts set key = 'ok:' || key where key = 'in:' || l.email;
  return be_private.calc_session_open(v_id, p_hash) || jsonb_build_object('kind', l.kind);
end $$;

-- Founder Portal > SaaS > Subscriptions: the numbers and the latest records (founder only).
create or replace function public.be_calc_admin()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare
  v_env text := be_private.calc_env();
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
        'logins', count(*) filter (where access and account_id is not null),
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
                        'until', period_end, 'canceling', cancel_at_period_end, 'ended', ended_at, 'option', cancel_option,
                        'login', (select a.email from be_private.calc_accounts a where a.id = m.account_id),
                        'devices', (select count(*) from be_private.calc_sessions s where s.account_id = m.account_id and s.expires_at > now())) as x
                   from m order by started desc limit 60) s), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(x) from (
                 select jsonb_build_object('type', e.type, 'at', e.received_at, 'membership', right(coalesce(e.membership_id, ''), 6), 'note', e.note) as x
                   from be_private.calc_events e where e.env = v_env order by e.received_at desc limit 20) s), '[]'::jsonb),
    'lastEvent', (select max(e.received_at) from be_private.calc_events e where e.env = v_env)
  ) into v;
  return v;
end $$;

revoke all on function public.be_calc_payment_put(text, text, text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.be_calc_claim_info(text) from public, anon, authenticated;
revoke all on function public.be_calc_signup(text, text, text, text) from public, anon, authenticated;
revoke all on function public.be_calc_signin(text, text, text, text) from public, anon, authenticated;
revoke all on function public.be_calc_session_get(text) from public, anon, authenticated;
revoke all on function public.be_calc_attach(text, text) from public, anon, authenticated;
revoke all on function public.be_calc_recover(text, text) from public, anon, authenticated;
revoke all on function public.be_calc_link_info(text) from public, anon, authenticated;
revoke all on function public.be_calc_link_use(text, text, text) from public, anon, authenticated;
revoke all on function public.be_calc_admin() from public, anon;
grant execute on function public.be_calc_payment_put(text, text, text, jsonb, jsonb) to service_role;
grant execute on function public.be_calc_claim_info(text) to service_role;
grant execute on function public.be_calc_signup(text, text, text, text) to service_role;
grant execute on function public.be_calc_signin(text, text, text, text) to service_role;
grant execute on function public.be_calc_session_get(text) to service_role;
grant execute on function public.be_calc_attach(text, text) to service_role;
grant execute on function public.be_calc_recover(text, text) to service_role;
grant execute on function public.be_calc_link_info(text) to service_role;
grant execute on function public.be_calc_link_use(text, text, text) to service_role;
grant execute on function public.be_calc_admin() to authenticated;
