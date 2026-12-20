-- Sign in with Google for the Scholar Portal and Calculator Pro.
-- Google (through Supabase Auth) proves the email; these functions open the site's own
-- login for that email. A Google session gives no other right: every table policy for
-- `authenticated` still asks be_is_founder().

-- Scholar Portal: the caller's verified Supabase Auth email opens the scholar account with that email.
create or replace function public.be_applicant_login_google() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  e text;
  a public.applicants;
begin
  select lower(u.email) into e from auth.users u
   where u.id = auth.uid() and u.email is not null and u.email_confirmed_at is not null;
  if e is null then return jsonb_build_object('error', 'no_email'); end if;
  select * into a from public.applicants where lower(email) = e
   order by created_at limit 1;
  if a.id is null then return jsonb_build_object('error', 'no_account', 'email', e); end if;
  insert into be_private.login_attempts(email, ok) values (e, true);
  return jsonb_build_object('token', be_private.new_session(a.id), 'row', be_private.own_row(a));
end $$;

revoke all on function public.be_applicant_login_google() from public, anon;
grant execute on function public.be_applicant_login_google() to authenticated;

-- Calculator Pro: called by be-calc after it has checked the Google session itself.
-- An email with a login signs in. An email without one gets a login only when it has a
-- subscription to claim: the payment it just came back with, or a payment made with that email.
create or replace function public.be_calc_signin_google(p_email text, p_hash text, p_payment text default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_email text := be_private.calc_email(p_email);
  v_id uuid;
  v_ok boolean;
begin
  if v_email is null or p_hash is null then return jsonb_build_object('error', 'wrong'); end if;
  select a.id into v_id from be_private.calc_accounts a where a.email = v_email;
  if v_id is null then
    select exists (
      select 1 from be_private.calc_payments p
        join be_private.calc_members m on m.id = p.membership_id and m.env = p.env
       where p.env = be_private.calc_env() and m.product_id = be_private.calc_setting('productId')
         and m.account_id is null and be_private.calc_has_access(m.status)
         and (p.id = p_payment or (p.buyer_email is not null and lower(p.buyer_email) = v_email))
    ) into v_ok;
    if not v_ok then return jsonb_build_object('error', 'no_sub', 'email', v_email); end if;
    begin
      insert into be_private.calc_accounts (email, pass_hash, email_verified)
      values (v_email, extensions.crypt(encode(extensions.gen_random_bytes(24), 'hex'), extensions.gen_salt('bf', 10)), true)
      returning id into v_id;
    exception when unique_violation then
      select a.id into v_id from be_private.calc_accounts a where a.email = v_email;
    end;
  else
    update be_private.calc_accounts set email_verified = true where id = v_id and not email_verified;
  end if;
  if p_payment is not null then perform be_private.calc_link_payment(v_id, p_payment); end if;
  return be_private.calc_session_open(v_id, p_hash);
end $$;

revoke all on function public.be_calc_signin_google(text, text, text) from public, anon, authenticated;
grant execute on function public.be_calc_signin_google(text, text, text) to service_role;

-- Follow-up (applied as google_login_identity_check): only an email proved by Google counts.
create or replace function be_private.google_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(i.identity_data->>'email') from auth.identities i
   where i.user_id = auth.uid() and i.provider = 'google'
     and coalesce(i.identity_data->>'email', '') <> ''
     and coalesce((i.identity_data->>'email_verified')::boolean, false)
   order by i.updated_at desc limit 1;
$$;
revoke all on function be_private.google_email() from public, anon, authenticated;

create or replace function public.be_applicant_login_google() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  e text := be_private.google_email();
  a public.applicants;
begin
  if e is null then return jsonb_build_object('error', 'no_email'); end if;
  select * into a from public.applicants where lower(email) = e order by created_at limit 1;
  if a.id is null then return jsonb_build_object('error', 'no_account', 'email', e); end if;
  insert into be_private.login_attempts(email, ok) values (e, true);
  return jsonb_build_object('token', be_private.new_session(a.id), 'row', be_private.own_row(a));
end $$;
revoke all on function public.be_applicant_login_google() from public, anon;
grant execute on function public.be_applicant_login_google() to authenticated;

-- Follow-up (applied as google_scholar_signup): new applicants may sign up with Google.
-- be_applicant_signup_google(p_name, p_doc): email from be_private.google_email(), consent from the form,
-- random password hash (googleSignup: true); an email that already has an account signs in instead.
-- Full body: see the live function (same checks and rate limit as be_applicant_signup).
