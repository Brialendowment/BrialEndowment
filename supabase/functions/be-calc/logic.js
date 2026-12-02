// Calculator Pro: the parts of the be-calc function that need no network and no database,
// so they can be tested on their own (node src/calculator/test-subscriptions.mjs).

// Where the calculator may be sent back to after "Sign in with Whop".
export const REDIRECTS = ["https://brialendowment.org/calculator"];
export const whopOrigin = env => (env === "sandbox" ? "https://sandbox-api.whop.com" : "https://api.whop.com");

const enc = new TextEncoder();
const b64 = bytes => { let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); };
function fromB64(s) {
  try { const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/")); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; } catch (e) { return null; }
}
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
export async function sha256hex(text) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
  return Array.from(d, b => b.toString(16).padStart(2, "0")).join("");
}

// Whop signs "{webhook-id}.{webhook-timestamp}.{raw body}" with HMAC-SHA256 and sends "v1,<base64>".
// Its guide says to use the signing secret as issued; the Standard Webhooks spec it follows decodes
// the part after the prefix from base64. Both readings of the SAME secret are accepted, so the check
// holds whichever one Whop uses; a request signed with anything else is refused.
export async function verifyWebhook({ secret, id, timestamp, signature, body, now = Date.now() }) {
  if (!secret || !id || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const sigs = String(signature).split(/\s+/).filter(Boolean).map(s => (s.indexOf(",") >= 0 ? s.slice(s.indexOf(",") + 1) : s));
  const keys = [enc.encode(secret)];
  const tail = secret.replace(/^(whsec_|ws_)/, "");
  if (tail !== secret) { keys.push(enc.encode(tail)); const raw = fromB64(tail); if (raw && raw.length) keys.push(raw); }
  const msg = id + "." + timestamp + "." + body;
  let ok = false;
  for (const key of keys) { const want = b64(await hmac(key, msg)); for (const s of sigs) if (same(want, s)) ok = true; }
  return ok;
}

const str = v => (typeof v === "string" && v ? v : "");
const iso = v => { if (!v) return ""; const d = new Date(typeof v === "number" ? (v < 1e12 ? v * 1000 : v) : v); return isNaN(d) ? "" : d.toISOString(); };
// One Whop membership, reduced to the plain fields the database keeps. Null when the event carries none.
export function membershipOf(event) {
  const d = event && event.data && typeof event.data === "object" ? event.data : null;
  if (!d || !/^mem_/.test(str(d.id))) return null;
  const price = d.renewal_price && typeof d.renewal_price === "object" ? d.renewal_price : (d.initial_price && typeof d.initial_price === "object" ? d.initial_price : null);
  let status = str(d.status);
  if (!status) status = event.type === "membership.activated" ? "active" : event.type === "membership.deactivated" ? "expired" : "";
  const days = Number(d.billing_period_days != null ? d.billing_period_days : d.plan && d.plan.billing_period);
  const amount = price ? Number(price.amount) : NaN;
  return {
    id: d.id, status,
    user_id: str(d.user_id) || str(d.user && d.user.id),
    product_id: str(d.product_id) || str(d.product && d.product.id),
    plan_id: str(d.variant_id) || str(d.plan_id) || str(d.plan && d.plan.id),
    billing_days: Number.isFinite(days) && days > 0 ? String(Math.round(days)) : "",
    price: Number.isFinite(amount) && amount >= 0 ? String(amount) : "",
    currency: price ? str(price.currency) : "",
    cancel_at_period_end: d.cancel_at_period_end === true,
    cancel_option: str(d.cancel_option),
    period_start: iso(d.current_period_start || d.renewal_period_start),
    period_end: iso(d.current_period_end || d.renewal_period_end),
    expires_at: iso(d.expires_at),
    created_at: iso(d.created_at),
    updated_at: iso(d.updated_at) || iso(event.timestamp),
    canceled_at: iso(d.canceled_at),
  };
}
// The event as stored for the record: the buyer's phone number is dropped.
export function forRecord(event) {
  const e = JSON.parse(JSON.stringify(event || {}));
  if (e.data && typeof e.data === "object") delete e.data.phone_number;
  return e;
}
