// Brial Endowment: Calculator Pro subscriptions. Whop takes the payment; the login is ours.
//
// 1. Whop webhook (POST with webhook-id / webhook-timestamp / webhook-signature headers):
//    the signature is checked, a repeated delivery is ignored, then
//      membership.*        the membership is recorded (active, cancelling, ended)
//      payment.succeeded   the payment id is tied to its membership, so a buyer who comes back
//                          from the checkout can be matched to what was just bought
// 2. Calls from the calculator page (POST JSON { action }):
//    config   is the subscription service set up
//    claim    { payment, token? }: where a payment stands (create the login, sign in, wait)
//    signup   { payment, password, email? }: creates the login of a paid subscription
//    signin   { email, password, payment? }
//    google   { access_token, payment? }: Sign in with Google (the email is proved by Supabase Auth)
//    session  { token }: is this session signed in, and does it have an active subscription
//    signout  { token }
//    recover  { email }: emails a one-time link (new password, or create the login after paying)
//    link     { key }: what a one-time link is for
//    finish   { key, password }: uses the link
//    status   (founder only) which secrets are present, never their values
//
// Secrets (Supabase > Edge Functions > Secrets), set by the founder, never stored anywhere else:
//    WHOP_WEBHOOK_SECRET           signing secret of the production webhook
//    WHOP_SANDBOX_WEBHOOK_SECRET   signing secret of the sandbox webhook (only while testing)
//    RESEND_API_KEY                the site's sending key, used for the login emails
// The product id and environment are public settings from the Founder Portal (SaaS).
// Passwords are hashed in the database (bcrypt); only a hash of a session or link token is stored.
import { createClient } from "npm:@supabase/supabase-js@2";
import { forRecord, linkUrl, mailFor, membershipOf, paymentOf, sha256hex, verifyWebhook } from "./logic.js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const SECRETS: Record<string, string | undefined> = {
  production: Deno.env.get("WHOP_WEBHOOK_SECRET"),
  sandbox: Deno.env.get("WHOP_SANDBOX_WEBHOOK_SECRET"),
};
const RESEND_KEY = Deno.env.get("RESEND_API_KEY") || "";
const FROM = "The Brial Endowment <hello@brialendowment.org>";

async function settings() {
  const { data } = await admin.rpc("be_calc_config");
  const w = data && typeof data === "object" && data.whop && typeof data.whop === "object" ? data.whop : {};
  const env = w.env === "sandbox" ? "sandbox" : "production";
  return { env, productId: /^prod_\w+$/.test(w.productId || "") ? w.productId : "" };
}

async function webhook(req: Request) {
  const body = await req.text();
  const h = { id: req.headers.get("webhook-id") || "", timestamp: req.headers.get("webhook-timestamp") || "", signature: req.headers.get("webhook-signature") || "" };
  if (!SECRETS.production && !SECRETS.sandbox) return json({ error: "not_configured" }, 503);
  let env = "";
  for (const e of ["production", "sandbox"]) {
    if (SECRETS[e] && await verifyWebhook({ secret: SECRETS[e]!, ...h, body })) { env = e; break; }
  }
  if (!env) return json({ error: "bad_signature" }, 401);
  let event: any;
  try { event = JSON.parse(body); } catch { return json({ error: "bad_json" }, 400); }
  const type = String(event?.type || "").slice(0, 80);
  if (type.startsWith("payment.")) {
    const p = type === "payment.succeeded" ? paymentOf(event) : null;
    const { data, error } = await admin.rpc("be_calc_payment_put", { p_event_id: h.id, p_event_type: type, p_env: env, p_p: p || {}, p_payload: forRecord(event) });
    if (error) return json({ error: "store_failed" }, 500);   // Whop will deliver it again
    return json({ received: true, ...(data || {}) });
  }
  const m = membershipOf(event);
  const { data, error } = await admin.rpc("be_calc_member_put", { p_event_id: h.id, p_event_type: type, p_env: env, p_m: m || {}, p_payload: forRecord(event) });
  if (error) return json({ error: "store_failed" }, 500);
  return json({ received: true, ...(data || {}) });
}

function newToken() {
  const raw = new Uint8Array(32); crypto.getRandomValues(raw);
  return Array.from(raw, b => b.toString(16).padStart(2, "0")).join("");
}
// A login email. A failure is reported to the log, never to the visitor.
async function send(to: string, m: { subject: string; html: string; text: string }) {
  if (!RESEND_KEY) { console.error("be-calc: RESEND_API_KEY is not set, email not sent"); return false; }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: "hello@brialendowment.org", subject: m.subject, html: m.html, text: m.text }),
    });
    if (!r.ok) console.error("be-calc: email refused", r.status);
    return r.ok;
  } catch { console.error("be-calc: email could not be sent"); return false; }
}
// A database answer: { error } becomes a 400 the page can read, anything else passes through.
const reply = (data: any, error: unknown, extra: Record<string, unknown> = {}) =>
  error || !data ? json({ error: "server_error" }, 500) : data.error ? json(data, 400) : json({ ...data, ...extra });

async function isFounder(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+\.\S+\.\S+$/.test(auth)) return false;
  const asUser = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await asUser.rpc("be_is_founder");
  return !error && data === true;
}

const text = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    if (req.headers.get("webhook-id")) return await webhook(req);
    let body: any;
    try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
    const token = typeof body?.token === "string" && /^[0-9a-f]{64}$/.test(body.token) ? body.token : "";
    const payment = typeof body?.payment === "string" && /^pay_\w{4,60}$/.test(body.payment) ? body.payment : "";
    const key = typeof body?.key === "string" && /^[0-9a-f]{64}$/.test(body.key) ? body.key : "";
    const email = text(body?.email, 254), password = text(body?.password, 200);
    switch (body?.action) {
      case "config": {
        const s = await settings();
        return json({ env: s.env, ready: !!(s.productId && SECRETS[s.env]) });
      }
      case "claim": {
        if (!payment) return json({ error: "bad_request" }, 400);
        if (token) {   // already signed in: the new subscription joins the login in use
          const a = await admin.rpc("be_calc_attach", { p_hash: await sha256hex(token), p_payment: payment });
          if (!a.error && a.data?.signedIn && a.data?.active) return json({ state: "attached", ...a.data });
        }
        const { data, error } = await admin.rpc("be_calc_claim_info", { p_payment: payment });
        return reply(data, error);
      }
      case "signup": {
        if (!payment || !password) return json({ error: payment ? "weak_password" : "bad_request" }, 400);
        const t = newToken();
        const { data, error } = await admin.rpc("be_calc_signup", { p_payment: payment, p_email: email, p_password: password, p_hash: await sha256hex(t) });
        if (!error && data && !data.error && data.email) await send(data.email, mailFor("welcome", { email: data.email, until: data.until }));
        return reply(data, error, { token: t });
      }
      case "signin": {
        if (!email || !password) return json({ error: "wrong" }, 400);
        const t = newToken();
        const { data, error } = await admin.rpc("be_calc_signin", { p_email: email, p_password: password, p_hash: await sha256hex(t), p_payment: payment || null });
        return reply(data, error, { token: t });
      }
      case "google": {
        // Sign in with Google: the Supabase Auth session proves the email, then it is ended.
        const access = typeof body?.access_token === "string" && body.access_token.length < 4000 ? body.access_token : "";
        if (!access) return json({ error: "wrong" }, 400);
        const { data: who, error: werr } = await admin.auth.getUser(access);
        // only an email proved by Google counts, never an email/password sign-up
        const g = (who?.user?.identities || []).find((i: any) => i.provider === "google" && i.identity_data?.email && i.identity_data?.email_verified === true);
        const gEmail = g ? String(g.identity_data.email) : "";
        if (werr || !gEmail) return json({ error: "google_failed" }, 400);
        try { await admin.auth.admin.signOut(access, "local"); } catch { /* the session expires by itself */ }
        const t = newToken();
        const { data, error } = await admin.rpc("be_calc_signin_google", { p_email: gEmail, p_hash: await sha256hex(t), p_payment: payment || null });
        return reply(data, error, { token: t });
      }
      case "session": {
        if (!token) return json({ signedIn: false, active: false });
        const { data, error } = await admin.rpc("be_calc_session_get", { p_hash: await sha256hex(token) });
        return reply(data, error);
      }
      case "signout": {
        if (token) await admin.rpc("be_calc_session_drop", { p_hash: await sha256hex(token) });
        return json({ signedIn: false, active: false });
      }
      case "recover": {
        // the answer is the same whether or not the address is known
        if (email) {
          const t = newToken();
          const { data, error } = await admin.rpc("be_calc_recover", { p_email: email, p_hash: await sha256hex(t) });
          if (!error && data?.kind) { const s = await settings(); await send(data.email, mailFor(data.kind, { email: data.email, url: linkUrl(t, s.env) })); }
        }
        return json({ ok: true });
      }
      case "link": {
        if (!key) return json({ kind: null });
        const { data, error } = await admin.rpc("be_calc_link_info", { p_hash: await sha256hex(key) });
        return reply(data, error);
      }
      case "finish": {
        if (!key) return json({ error: "expired" }, 400);
        if (!password) return json({ error: "weak_password" }, 400);
        const t = newToken();
        const { data, error } = await admin.rpc("be_calc_link_use", { p_link: await sha256hex(key), p_password: password, p_hash: await sha256hex(t) });
        return reply(data, error, { token: t });
      }
      case "status": {
        if (!(await isFounder(req))) return json({ error: "forbidden" }, 403);
        return json({ production: { webhook: !!SECRETS.production }, sandbox: { webhook: !!SECRETS.sandbox }, mail: !!RESEND_KEY });
      }
      default: return json({ error: "unknown_action" }, 400);
    }
  } catch {
    return json({ error: "server_error" }, 500);
  }
});
