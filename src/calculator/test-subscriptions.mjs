// Checks the network-free parts of the be-calc function. Run: node src/calculator/test-subscriptions.mjs
import { createHmac } from "node:crypto";
import { forRecord, membershipOf, sha256hex, verifyWebhook, whopOrigin } from "../../supabase/functions/be-calc/logic.js";
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : (fail++, console.log("FAIL", name, JSON.stringify(got), "!==", JSON.stringify(want))); };
const now = 1796200000000, ts = String(now / 1000), id = "msg_abc", body = JSON.stringify({ id, type: "membership.activated", data: { id: "mem_1" } });
const sign = (key, i = id, t = ts, b = body) => "v1," + createHmac("sha256", key).update(i + "." + t + "." + b).digest("base64");
const rawKey = Buffer.from("0123456789abcdef0123456789abcdef");
const secret = "ws_" + rawKey.toString("base64");
// the three readings of one secret, all signed by its holder
eq("secret as issued", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(secret), body, now }), true);
eq("secret decoded (Standard Webhooks)", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(rawKey), body, now }), true);
eq("secret without prefix", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(secret.slice(3)), body, now }), true);
eq("several signatures in the header", await verifyWebhook({ secret, id, timestamp: ts, signature: "v1,AAAA " + sign(secret), body, now }), true);
// everything that must be refused
eq("wrong secret", await verifyWebhook({ secret, id, timestamp: ts, signature: sign("ws_other"), body, now }), false);
eq("body changed", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(secret), body: body + " ", now }), false);
eq("id changed", await verifyWebhook({ secret, id: "msg_x", timestamp: ts, signature: sign(secret), body, now }), false);
eq("six minutes old", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(secret), body, now: now + 6 * 60000 }), false);
eq("from the future", await verifyWebhook({ secret, id, timestamp: ts, signature: sign(secret), body, now: now - 6 * 60000 }), false);
eq("no signature", await verifyWebhook({ secret, id, timestamp: ts, signature: "", body, now }), false);
eq("no secret", await verifyWebhook({ secret: "", id, timestamp: ts, signature: sign(""), body, now }), false);
eq("timestamp not a number", await verifyWebhook({ secret, id, timestamp: "abc", signature: sign(secret, id, "abc"), body, now }), false);
// a membership as the current Whop API sends it
const ev = { id: "msg_1", type: "membership.activated", timestamp: "2026-12-02T09:00:00.000Z", data: { id: "mem_9", status: "active", user_id: "user_7", product_id: "prod_3", variant_id: "plan_30", billing_period_days: 30, renewal_price: { amount: "4.99", currency: "usd" }, cancel_at_period_end: false, cancel_option: null, current_period_start: "2026-12-02T09:00:00Z", current_period_end: "2027-01-01T09:00:00Z", expires_at: null, created_at: "2026-12-02T09:00:00Z", updated_at: "2026-12-02T09:00:01Z", canceled_at: null, phone_number: "+900000000" } };
eq("membership fields", membershipOf(ev), { id: "mem_9", status: "active", user_id: "user_7", product_id: "prod_3", plan_id: "plan_30", billing_days: "30", price: "4.99", currency: "usd", cancel_at_period_end: false, cancel_option: "", period_start: "2026-12-02T09:00:00.000Z", period_end: "2027-01-01T09:00:00.000Z", expires_at: "", created_at: "2026-12-02T09:00:00.000Z", updated_at: "2026-12-02T09:00:01.000Z", canceled_at: "" });
eq("older field names", (m => [m.user_id, m.product_id, m.plan_id, m.period_end])(membershipOf({ type: "membership.updated", data: { id: "mem_2", status: "canceled", user: { id: "user_1" }, product: { id: "prod_1" }, plan: { id: "plan_1" }, renewal_period_end: 1798761600 } })), ["user_1", "prod_1", "plan_1", "2027-01-01T00:00:00.000Z"]);
eq("status from the event name", [membershipOf({ type: "membership.activated", data: { id: "mem_3" } }).status, membershipOf({ type: "membership.deactivated", data: { id: "mem_3" } }).status], ["active", "expired"]);
eq("a payment is not a membership", membershipOf({ type: "payment.succeeded", data: { id: "pay_1" } }), null);
eq("empty event", membershipOf({}), null);
eq("phone number is not kept", "phone_number" in forRecord(ev).data, false);
eq("record does not change the event", ev.data.phone_number, "+900000000");
eq("sha256", await sha256hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
eq("addresses", [whopOrigin("sandbox"), whopOrigin("production"), whopOrigin("x")], ["https://sandbox-api.whop.com", "https://api.whop.com", "https://api.whop.com"]);
console.log(pass + " checks passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
