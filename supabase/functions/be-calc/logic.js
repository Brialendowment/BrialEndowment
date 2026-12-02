// Calculator Pro: the parts of the be-calc function that need no network and no database,
// so they can be tested on their own (node src/calculator/test-subscriptions.mjs).

// The calculator page, and the one-time links sent by email (reset a password, create a login).
export const SITE = "https://brialendowment.org/calculator";
// while the connection is on sandbox the link also opens the locked test view
export const linkUrl = (token, env) => SITE + "?key=" + token + (env === "sandbox" ? "&lock=1" : "");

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
// One paid Whop payment, reduced to what ties a buyer to the membership just bought. The buyer comes
// back from the checkout with this payment id in the address; the email becomes the login.
export function paymentOf(event) {
  const d = event && event.data && typeof event.data === "object" ? event.data : null;
  if (!d || !/^pay_/.test(str(d.id))) return null;
  return {
    id: d.id, status: str(d.status),
    membership_id: str(d.membership_id) || str(d.membership && d.membership.id),
    product_id: str(d.product_id) || str(d.product && d.product.id),
    email: str(d.customer_email) || str(d.user && d.user.email),
    reason: str(d.billing_reason),
    paid_at: iso(d.paid_at || d.created_at),
  };
}
// The event as stored for the record. A membership loses the buyer's phone number. A payment keeps
// only ids, status, dates and amounts: no name, email, card, address or device details.
export function forRecord(event) {
  const e = JSON.parse(JSON.stringify(event || {}));
  const d = e.data && typeof e.data === "object" ? e.data : null;
  if (!d) return e;
  if (!/^pay_/.test(str(d.id))) { delete d.phone_number; return e; }
  const keep = {};
  for (const k of ["id", "status", "substatus", "membership_id", "member_id", "product_id", "variant_id", "billing_reason", "currency", "paid_at", "created_at", "refunded_at"]) if (k in d) keep[k] = d[k];
  for (const k of ["total", "subtotal", "usd_total", "tax_amount", "refunded_amount"]) if (d[k] && typeof d[k] === "object") keep[k] = { amount: d[k].amount, currency: d[k].currency };
  if (d.user && d.user.id) keep.user_id = d.user.id;
  e.data = keep;
  return e;
}

// ---- the three emails of a Calculator Pro login ----
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dayOf = v => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); };
function page(title, paras, button) {
  const p = paras.map(t => `<p style="margin:0 0 14px;font:16px/1.6 Georgia,serif;color:#1b2740">${t}</p>`).join("");
  const b = button ? `<p style="margin:22px 0"><a href="${esc(button.url)}" style="display:inline-block;background:#C9A961;color:#0A1628;text-decoration:none;font:bold 14px Arial,sans-serif;letter-spacing:.06em;padding:13px 22px;border-radius:3px">${esc(button.label)}</a></p><p style="margin:0 0 14px;font:13px/1.5 Arial,sans-serif;color:#5b6780">If the button does not open, copy this address into your browser:<br>${esc(button.url)}</p>` : "";
  return `<!doctype html><html><body style="margin:0;background:#f3f1ea;padding:28px 12px"><div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:4px solid #C9A961;padding:30px 28px"><p style="margin:0 0 18px;font:13px Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a7335">The Brial Endowment</p><h1 style="margin:0 0 18px;font:normal 26px/1.2 Georgia,serif;color:#0A1628">${esc(title)}</h1>${p}${b}<p style="margin:24px 0 0;font:13px/1.5 Arial,sans-serif;color:#5b6780">Geopolymer &amp; Concrete Calculator, brialendowment.org/calculator<br>Questions: hello@brialendowment.org</p></div></body></html>`;
}
export function mailFor(kind, { email, url, until } = {}) {
  if (kind === "reset") {
    const lines = ["A new password was asked for the Calculator Pro login of this address.", "The link works once, for two hours. If you did not ask for it, ignore this email: nothing changes."];
    return { subject: "Choose a new Calculator Pro password", text: lines[0] + "\n\nChoose a new password: " + url + "\n\n" + lines[1], html: page("Choose a new password", lines.map(esc), { url, label: "Choose a new password" }) };
  }
  if (kind === "claim") {
    const lines = ["Thank you for subscribing to Calculator Pro. One step is left: create the password of your login.", "You will sign in with " + email + " on any device. The link works once, for 24 hours."];
    return { subject: "Finish setting up Calculator Pro", text: lines[0] + "\n\nCreate your password: " + url + "\n\n" + lines[1], html: page("Finish setting up Calculator Pro", lines.map(esc), { url, label: "Create my password" }) };
  }
  const when = dayOf(until);
  const lines = [
    "Your Calculator Pro account is active. Thank you: every subscription supports the work of The Brial Endowment.",
    "Sign in with " + email + " and your password on any device. You stay signed in, and you never pay twice for the same period.",
    "You may share this login with the colleagues in your lab.",
    (when ? "The subscription renews by itself on " + when + ". " : "") + "You can cancel at any time from Manage subscription in the calculator.",
  ];
  return { subject: "Your Calculator Pro account is active", text: lines.join("\n\n") + "\n\nOpen the calculator: " + SITE, html: page("Your Calculator Pro account is active", lines.map(esc), { url: SITE, label: "Open the calculator" }) };
}
