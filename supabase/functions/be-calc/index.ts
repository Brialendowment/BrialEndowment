// Brial Endowment: Calculator Pro subscriptions (Whop).
//
// 1. Whop webhook (POST with webhook-id / webhook-timestamp / webhook-signature headers):
//    the signature is checked, a repeated delivery is ignored, the membership is recorded.
// 2. Calls from the calculator page (POST JSON { action }):
//    config   public sign-in settings (environment, OAuth client id, addresses)
//    oauth    { code, verifier, redirect_uri }: finishes "Sign in with Whop", returns a session token
//    session  { token }: is this session still signed in, and does it have an active subscription
//    signout  { token }
//    status   (founder only) which signing secrets are present, never their values
//
// Secrets (Supabase > Edge Functions > Secrets), set by the founder, never stored anywhere else:
//    WHOP_WEBHOOK_SECRET           signing secret of the production webhook
//    WHOP_SANDBOX_WEBHOOK_SECRET   signing secret of the sandbox webhook (only while testing)
// The product id, OAuth client id and environment are public settings from the Founder Portal (SaaS).
import { createClient } from "npm:@supabase/supabase-js@2";
import { forRecord, membershipOf, REDIRECTS, sha256hex, verifyWebhook, whopOrigin } from "./logic.js";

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

async function settings() {
  const { data } = await admin.rpc("be_calc_config");
  const w = data && typeof data === "object" && data.whop && typeof data.whop === "object" ? data.whop : {};
  const env = w.env === "sandbox" ? "sandbox" : "production";
  return { env, clientId: /^app_\w+$/.test(w.clientId || "") ? w.clientId : "", productId: /^prod_\w+$/.test(w.productId || "") ? w.productId : "" };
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
  const m = membershipOf(event);
  const { data, error } = await admin.rpc("be_calc_member_put", {
    p_event_id: h.id, p_event_type: String(event?.type || "").slice(0, 80), p_env: env, p_m: m || {}, p_payload: forRecord(event),
  });
  if (error) return json({ error: "store_failed" }, 500);   // Whop will deliver it again
  return json({ received: true, ...(data || {}) });
}

async function oauth(body: any) {
  const s = await settings();
  if (!s.clientId) return json({ error: "not_configured" }, 503);
  const { code, verifier, redirect_uri } = body || {};
  if (typeof code !== "string" || typeof verifier !== "string" || code.length > 2000 || verifier.length < 43 || verifier.length > 128 || !REDIRECTS.includes(redirect_uri)) {
    return json({ error: "bad_request" }, 400);
  }
  const origin = whopOrigin(s.env);
  const t = await fetch(origin + "/oauth/token", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code", code, redirect_uri, client_id: s.clientId, code_verifier: verifier }),
  });
  if (!t.ok) return json({ error: "sign_in_failed" }, 401);
  const tok = await t.json().catch(() => null);
  if (!tok?.access_token) return json({ error: "sign_in_failed" }, 401);
  const u = await fetch(origin + "/oauth/userinfo", { headers: { Authorization: "Bearer " + tok.access_token, Accept: "application/json" } });
  const info = u.ok ? await u.json().catch(() => null) : null;
  if (!info?.sub || !/^user_\w+$/.test(info.sub)) return json({ error: "sign_in_failed" }, 401);
  const raw = new Uint8Array(32); crypto.getRandomValues(raw);
  const token = Array.from(raw, b => b.toString(16).padStart(2, "0")).join("");
  const { data, error } = await admin.rpc("be_calc_session_put", { p_hash: await sha256hex(token), p_user: info.sub, p_env: s.env });
  if (error) return json({ error: "server_error" }, 500);
  return json({ token, ...(data || {}) });
}

async function isFounder(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+\.\S+\.\S+$/.test(auth)) return false;
  const asUser = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await asUser.rpc("be_is_founder");
  return !error && data === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    if (req.headers.get("webhook-id")) return await webhook(req);
    let body: any;
    try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
    const token = typeof body?.token === "string" && /^[0-9a-f]{64}$/.test(body.token) ? body.token : "";
    switch (body?.action) {
      case "config": {
        const s = await settings();
        return json({ env: s.env, clientId: s.clientId, ready: !!(s.clientId && s.productId && SECRETS[s.env]), authorize: whopOrigin(s.env) + "/oauth/authorize" });
      }
      case "oauth": return await oauth(body);
      case "session": {
        if (!token) return json({ signedIn: false, active: false });
        const { data, error } = await admin.rpc("be_calc_session_get", { p_hash: await sha256hex(token) });
        return error ? json({ error: "server_error" }, 500) : json(data);
      }
      case "signout": {
        if (token) await admin.rpc("be_calc_session_drop", { p_hash: await sha256hex(token) });
        return json({ signedIn: false, active: false });
      }
      case "status": {
        if (!(await isFounder(req))) return json({ error: "forbidden" }, 403);
        return json({ production: { webhook: !!SECRETS.production }, sandbox: { webhook: !!SECRETS.sandbox } });
      }
      default: return json({ error: "unknown_action" }, 400);
    }
  } catch {
    return json({ error: "server_error" }, 500);
  }
});
