// The Calculator Pro lock and login, driven in a real browser (Playwright + Chrome) against the local build,
// with a stand-in for the be-calc function. Run: python3 scripts/dev-server.py 8788 & node src/calculator/test-login.mjs
// (the Playwright path below is the one of the build machine; change it to yours)
import { createRequire } from "module";
const require = createRequire("/opt/npm-tools/node_modules/");
const { chromium } = require("playwright");
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = []; let pass = 0, fail = 0;
const ok = (name, cond, extra) => { cond ? pass++ : (fail++, console.log("FAIL", name, extra === undefined ? "" : JSON.stringify(extra))); };
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();
page.on("pageerror", e => errors.push(e.message));
await ctx.route("https://brialendowment.org/**", async r => { const u = new URL(r.request().url()); const res = await fetch("http://127.0.0.1:8788" + u.pathname); r.fulfill({ status: res.status, contentType: res.headers.get("content-type") || "text/html", body: Buffer.from(await res.arrayBuffer()) }); });

// ---- stand-in server ----
const S = { cfgAccess: "open", calls: [], accounts: {}, sessions: {}, pays: {}, links: {}, mails: [], n: 0 };
const tok = () => (++S.n).toString(16).padStart(64, "0");
const ent = email => { const active = Object.values(S.pays).some(p => p.account === email && p.member === "active"); return active ? { signedIn: true, active: true, status: "active", days: 30, until: "2027-01-01T09:00:00Z", canceling: false, email } : { signedIn: true, active: false, email }; };
const open_ = email => { const t = tok(); S.sessions[t] = email; return { token: t, ...ent(email) }; };
function serve(b) {
  S.calls.push(b.action);
  const p = b.payment ? S.pays[b.payment] : null;
  switch (b.action) {
    case "config": return [200, { env: "sandbox", ready: true }];
    case "session": return [200, S.sessions[b.token] ? ent(S.sessions[b.token]) : { signedIn: false, active: false }];
    case "signout": delete S.sessions[b.token]; return [200, { signedIn: false, active: false }];
    case "claim": {
      if (!p || p.member === "pending") return [200, { state: "pending" }];
      if (b.token && S.sessions[b.token] && !p.account && p.member === "active") { p.account = S.sessions[b.token]; return [200, { state: "attached", ...ent(p.account) }]; }
      if (p.member !== "active") return [200, { state: "inactive" }];
      if (p.account) return [200, { state: "claimed", hint: p.account[0] + "***" + p.account.slice(p.account.indexOf("@")) }];
      return [200, { state: p.email && S.accounts[p.email] ? "login" : "new", email: p.email || null, days: 30 }];
    }
    case "signup": {
      if ((b.password || "").length < 8) return [400, { error: "weak_password" }];
      if (!p || p.member !== "active") return [400, { error: "not_ready" }];
      if (p.account) return [400, { error: "claimed" }];
      const email = p.email || (b.email || "").toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return [400, { error: "bad_email" }];
      if (S.accounts[email]) return [400, { error: "has_login", email }];
      S.accounts[email] = b.password; p.account = email; S.mails.push("welcome:" + email);
      return [200, { ...open_(email), created: true }];
    }
    case "signin": {
      const email = (b.email || "").trim().toLowerCase();
      if (S.accounts[email] !== b.password) return [400, { error: "wrong" }];
      if (p && !p.account && p.member === "active") p.account = email;
      return [200, open_(email)];
    }
    case "recover": { const email = (b.email || "").trim().toLowerCase(); if (S.accounts[email]) { const k = tok(); S.links[k] = { kind: "reset", email }; S.mails.push("reset:" + k); } return [200, { ok: true }]; }
    case "link": { const l = S.links[b.key]; return [200, l ? { kind: l.kind, email: l.email } : { kind: null }]; }
    case "finish": {
      const l = S.links[b.key]; if (!l) return [400, { error: "expired" }];
      if ((b.password || "").length < 8) return [400, { error: "weak_password" }];
      delete S.links[b.key]; S.accounts[l.email] = b.password;
      for (const t of Object.keys(S.sessions)) if (S.sessions[t] === l.email) delete S.sessions[t];
      if (l.pay) S.pays[l.pay].account = l.email;
      return [200, { ...open_(l.email), kind: l.kind }];
    }
  }
  return [400, { error: "unknown_action" }];
}
await ctx.route("**/rest/v1/rpc/be_calc_config", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ access: S.cfgAccess, support: "hello@brialendowment.org", plans: [{ id: "a", name: "1 month", days: 30, price: 4.99, url: "https://sandbox.whop.com/checkout/plan_1/", shown: true }] }) }));
await ctx.route("**/functions/v1/be-calc", r => { const [code, out] = serve(JSON.parse(r.request().postData() || "{}")); r.fulfill({ status: code, contentType: "application/json", body: JSON.stringify(out) }); });

const look = () => page.evaluate(() => { const d = document.getElementById("login"), vis = id => !document.getElementById(id).hidden; return {
  hash: location.hash, search: location.search, wall: vis("paywall"), ctiShown: vis("app-cti"), gpcShown: vis("app-gpc"), note: vis("pro-note"),
  acct: document.getElementById("acct").hidden ? null : document.getElementById("acct").innerText.replace(/\n/g, " | "),
  wallText: document.getElementById("pw-text").textContent, sub: document.querySelectorAll("#pw-plans a.sub").length, subTarget: (document.querySelector("#pw-plans a.sub") || {}).target || "",
  signinBtn: vis("pw-signin") ? document.getElementById("pw-signin").textContent : "", checkBtn: vis("pw-check"),
  dlg: d.open ? document.getElementById("lg-h").textContent : "", dlgText: d.open ? document.getElementById("lg-text").textContent : "", msg: document.getElementById("lg-msg").textContent,
  email: vis("lg-email-row") ? document.getElementById("lg-email").value : null, emailLocked: document.getElementById("lg-email").readOnly, pass: vis("lg-pass-row"), go: vis("lg-go") ? document.getElementById("lg-go").textContent : "",
  list: vis("lg-list") ? document.getElementById("lg-list").innerText.replace(/\n/g, " | ") : "", close: document.getElementById("lg-close").textContent, alt: vis("lg-alt"),
  token: localStorage.getItem("be-calc-session"), pay: sessionStorage.getItem("be-calc-pay") }; });
const open = async (url, wait = 700) => { await page.goto("about:blank"); await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(wait); };
const tool = async k => { await page.click(`#tools .tool[data-k="${k}"]`); await page.waitForTimeout(150); };
const type = async (email, password) => { if (email != null) await page.fill("#lg-email", email); if (password != null) await page.fill("#lg-pass", password); await page.click("#lg-go"); await page.waitForTimeout(350); };
const wipe = () => page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
const U = "https://brialendowment.org/calculator";
let s;

// A) open mode: nothing is locked, no call to the subscription service
await open(U); await tool("cti-3");
s = await look(); ok("open: pro tool opens with the preview note, sign in on offer", !s.wall && s.ctiShown && s.note && s.acct === "Sign in", s); ok("open: no subscription calls", S.calls.length === 0, S.calls);
// B) the locked test view
await open(U + "?lock=1"); await tool("cti-3");
s = await look(); ok("locked: pro tool shows the wall", s.wall && !s.ctiShown && !s.note && s.sub === 1 && s.subTarget === "" && s.signinBtn === "Sign in" && !s.checkBtn && /Already subscribed/.test(s.wallText), s);
await tool("cti-1"); s = await look(); ok("locked: free tool stays open", !s.wall && s.ctiShown, s);
await tool("gpc-2"); s = await look(); ok("locked: geopolymer pro tool walled", s.wall && !s.gpcShown, s);

// C) sign in with email and password
S.accounts["ana@lab.edu"] = "correct horse"; S.pays.pay_OLD = { email: "ana@lab.edu", member: "active", account: "ana@lab.edu" };
await page.click("#pw-signin"); await page.waitForTimeout(200);
s = await look(); ok("sign in window", s.dlg === "Sign in" && s.email === "" && s.pass && s.go === "Sign in" && s.alt, s);

await type("not-an-email", "x"); s = await look(); ok("bad email is caught before any call", /valid email/.test(s.msg) && !S.calls.includes("signin"), s);
await type("ana@lab.edu", "wrong one"); s = await look(); ok("wrong password", /do not match/.test(s.msg) && s.dlg === "Sign in" && s.token === null, s);
await type(" Ana@Lab.edu ", "correct horse"); s = await look();
ok("signed in: window closes, tool opens", s.dlg === "" && !s.wall && s.gpcShown && s.hash === "#gpc-2" && /^[0-9a-f]{64}$/.test(s.token || ""), s);
ok("account box", /Calculator Pro is active/.test(s.acct || "") && /Renews on 1 January 2027/.test(s.acct) && /ana@lab\.edu/.test(s.acct) && /Manage subscription/.test(s.acct) && /Sign out/.test(s.acct), s.acct);

// D) reload: still signed in
await open(U + "#cti-5"); s = await look(); ok("reload keeps access", !s.wall && s.ctiShown && s.dlg === "", s);
// E) the subscription ends, then comes back
S.pays.pay_OLD.member = "inactive"; await open(U + "#cti-5"); s = await look(); ok("ended subscription: wall with check again", s.wall && s.checkBtn && !s.signinBtn && /signed in, but/.test(s.wallText) && /No active subscription/.test(s.acct), s);
S.pays.pay_OLD.member = "active"; await page.click("#pw-check"); await page.waitForTimeout(400); s = await look(); ok("check again opens it", !s.wall && s.ctiShown, s);
// F) sign out
await page.click('#acct [data-act="signout"]'); await page.waitForTimeout(300); s = await look(); ok("sign out: wall back, token gone", s.wall && s.token === null && /Sign in/.test(s.acct), s);
// G) a session the server no longer knows
await page.evaluate(() => localStorage.setItem("be-calc-session", "f".repeat(64))); await open(U + "#cti-5"); s = await look(); ok("unknown session is forgotten", s.wall && s.token === null && s.signinBtn === "Sign in", s);
// H) a new buyer comes back from the Whop checkout
await wipe(); S.pays.pay_NEW1 = { email: "buyer@uni.ac.id", member: "active", account: null }; S.calls.length = 0;
await open(U + "?lock=1&paid=1&receipt_id=pay_NEW1&payment_id=pay_NEW1&checkout_status=success&status=success&state_id=chs_1");
s = await look(); ok("paid return: create the login", s.dlg === "Payment received" && s.email === "buyer@uni.ac.id" && s.emailLocked && s.pass && s.go === "Activate Calculator Pro" && s.search === "" && s.pay === "pay_NEW1", s);

await type(null, "short"); s = await look(); ok("short password refused in the page", /8 characters/.test(s.msg) && !S.calls.includes("signup"), s);
await type(null, "a good password"); s = await look();
ok("congratulations", s.dlg === "Congratulations" && /account is active/.test(s.dlgText) && /buyer@uni\.ac\.id/.test(s.list) && /share this login/.test(s.list) && /Renews by itself on 1 January 2027/.test(s.list) && s.close === "Open the Pro tools" && !s.go && s.pay === null && !!s.token, s);
ok("welcome email asked for", S.mails.includes("welcome:buyer@uni.ac.id"), S.mails);

await page.click("#lg-close"); await tool("cti-3"); s = await look(); ok("pro tool open after the welcome", s.dlg === "" && !s.wall && s.ctiShown && /buyer@uni\.ac\.id/.test(s.acct), s);
// I) Whop's messages arrive a few seconds after the buyer
await wipe(); S.pays.pay_SLOW = { email: "slow@lab.edu", member: "pending", account: null }; setTimeout(() => { S.pays.pay_SLOW.member = "active"; }, 4000);
await open(U + "?lock=1&paid=1&payment_id=pay_SLOW"); s = await look(); ok("waiting for the confirmation", s.dlg === "Payment received" && /Waiting/.test(s.dlgText) && s.email === null && !s.pass && !s.go, s);
await page.waitForTimeout(6000); s = await look(); ok("then the login can be created", s.go === "Activate Calculator Pro" && s.email === "slow@lab.edu", s);
// L) the page is reloaded before the login is created
await open(U + "#cti-3"); s = await look(); ok("reload brings the unfinished step back", s.dlg === "Payment received" && s.go === "Activate Calculator Pro" && s.pay === "pay_SLOW", s);
await page.click("#lg-close"); await page.waitForTimeout(200); s = await look(); ok("closed: the wall offers to finish", s.wall && s.signinBtn === "Finish activating Calculator Pro", s);
await page.click("#pw-signin"); await page.waitForTimeout(500); await type(null, "password-for-slow"); s = await look(); ok("finished from the wall", s.dlg === "Congratulations" && /slow@lab\.edu/.test(s.list), s);
// J) a buyer whose email already has a login pays again (signed out)
await page.click("#lg-close"); await wipe(); S.pays.pay_OLD.member = "inactive"; S.pays.pay_AGAIN = { email: "ana@lab.edu", member: "active", account: null };
await open(U + "?lock=1&paid=1&payment_id=pay_AGAIN"); s = await look(); ok("paid return, email has a login: sign in", s.dlg === "Payment received" && /already has a Calculator Pro login/.test(s.dlgText) && s.email === "ana@lab.edu" && s.go === "Sign in", s);
await type(null, "correct horse"); s = await look(); ok("new subscription joins the login", s.dlg === "Congratulations" && S.pays.pay_AGAIN.account === "ana@lab.edu", s);
// K) a signed-in subscriber pays again: nothing to type
await page.click("#lg-close"); S.pays.pay_AGAIN.member = "inactive"; S.pays.pay_KKKK = { email: "other@x.org", member: "active", account: null };
await open(U + "?lock=1&paid=1&payment_id=pay_KKKK", 1200); s = await look(); ok("paid return while signed in: attached", s.dlg === "Congratulations" && S.pays.pay_KKKK.account === "ana@lab.edu" && s.pay === null, s);
// M) a payment whose subscription already has a login
await page.click("#lg-close"); await wipe();
await open(U + "?lock=1&paid=1&payment_id=pay_NEW1"); s = await look(); ok("claimed payment: sign in with a hint", s.dlg === "Sign in" && /b\*\*\*@uni\.ac\.id/.test(s.dlgText) && s.pay === null, s);
// N) forgot the password
await page.fill("#lg-email", "buyer@uni.ac.id"); await page.click('#lg-alt [data-act="recover"]'); await page.waitForTimeout(200);
s = await look(); ok("ask for a link", s.dlg === "Get a link by email" && s.email === "buyer@uni.ac.id" && !s.pass && s.go === "Email me a link", s);
await page.click("#lg-go"); await page.waitForTimeout(400); s = await look(); ok("link sent", s.dlg === "Check your email" && !s.go && S.mails.some(m => m.startsWith("reset:")), s);
// O) the link from the email
const key = S.mails.find(m => m.startsWith("reset:")).slice(6);
await open(U + "?key=" + key + "&lock=1"); s = await look(); ok("reset link", s.dlg === "Choose a new password" && s.email === "buyer@uni.ac.id" && s.emailLocked && s.go === "Save password" && s.search === "", s);
await type(null, "brand new password"); s = await look(); ok("password changed and signed in", s.dlg === "Congratulations" && S.accounts["buyer@uni.ac.id"] === "brand new password" && !!s.token, s);
await page.click("#lg-close"); await open(U + "?key=" + key + "&lock=1"); s = await look(); ok("a used link is refused", s.dlg === "This link no longer works" && s.go === "Get a new link", s);
await page.click("#lg-go"); await page.waitForTimeout(200); s = await look(); ok("and leads to a new one", s.dlg === "Get a link by email", s);
// P) a sign in finished in another tab opens this one
await page.click("#lg-close"); await page.click('#acct [data-act="signout"]'); await page.waitForTimeout(300); await tool("cti-3"); s = await look(); ok("other tab: walled first", s.wall && s.token === null, s);
const t2 = tok(); S.sessions[t2] = "buyer@uni.ac.id";
const page2 = await ctx.newPage(); await page2.goto(U + "?lock=1", { waitUntil: "load" }); await page2.evaluate(t => localStorage.setItem("be-calc-session", t), t2); await page.waitForTimeout(900);
s = await look(); ok("other tab: this tab opens too", !s.wall && s.ctiShown, s); await page2.close();
// Q) Whop sent the buyer back without a payment id
await wipe(); await open(U + "?lock=1&paid=1"); s = await look(); ok("paid without an id: sign in or ask for a link", s.dlg === "Sign in" && /Thank you for your payment/.test(s.dlgText) && s.alt && s.search === "", s);
// R) ?paid=1 while nothing is locked is left alone
await wipe(); S.calls.length = 0; await open(U + "?lock=0&paid=1&payment_id=pay_NEW1"); s = await look(); ok("paid=1 without a lock does nothing", S.calls.length === 0 && !s.wall && s.dlg === "", { s, calls: S.calls });
// S) Whop adds its part after a second question mark
S.pays.pay_QQ22 = { email: "q2@lab.edu", member: "active", account: null };
await open(U + "?lock=1&paid=1?receipt_id=pay_QQ22&checkout_status=success"); s = await look(); ok("second question mark still read", s.dlg === "Payment received" && s.email === "q2@lab.edu", s);
// T) a payment with no access; an email Whop did not give
await wipe(); S.pays.pay_DEAD = { email: "d@lab.edu", member: "inactive", account: null }; await open(U + "?lock=1&paid=1&payment_id=pay_DEAD"); s = await look(); ok("inactive payment", s.dlg === "No active subscription" && /hello@brialendowment\.org/.test(s.dlgText) && !s.go, s);
await wipe(); S.pays.pay_NOMAIL = { email: "", member: "active", account: null }; await open(U + "?lock=1&paid=1&payment_id=pay_NOMAIL"); s = await look(); ok("no email from Whop: the buyer types one", s.dlg === "Payment received" && s.email === "" && !s.emailLocked, s);
await type("nope", "password12"); s = await look(); ok("typed email checked", /valid email/.test(s.msg), s);
await type("typed@lab.edu", "password12"); s = await look(); ok("typed email accepted", s.dlg === "Congratulations" && /typed@lab\.edu/.test(s.list), s);
// U) the real lock from the portal, and leaving the test view
await page.click("#lg-close"); await wipe(); await open(U + "?lock=0"); await tool("cti-3"); s = await look(); ok("lock=0 ends the test view", !s.wall && s.ctiShown, s);
S.cfgAccess = "locked"; await open(U + "#cti-3"); s = await look(); ok("portal lock applies", s.wall && !s.ctiShown && s.signinBtn === "Sign in", s);
// V) phone
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const m = await mctx.newPage(); m.on("pageerror", e => errors.push("m:" + e.message));
await mctx.route("https://brialendowment.org/**", async r => { const u = new URL(r.request().url()); const res = await fetch("http://127.0.0.1:8788" + u.pathname); r.fulfill({ status: res.status, contentType: res.headers.get("content-type") || "text/html", body: Buffer.from(await res.arrayBuffer()) }); });
await mctx.route("**/rest/v1/rpc/be_calc_config", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ access: "locked", plans: [{ id: "a", name: "1 month", days: 30, price: 4.99, url: "https://sandbox.whop.com/checkout/plan_1/", shown: true }] }) }));
await mctx.route("**/functions/v1/be-calc", r => { const [code, out] = serve(JSON.parse(r.request().postData() || "{}")); r.fulfill({ status: code, contentType: "application/json", body: JSON.stringify(out) }); });
S.pays.pay_MMMM = { email: "phone@lab.edu", member: "active", account: null };
await m.goto(U + "?paid=1&payment_id=pay_MMMM", { waitUntil: "load" }); await m.waitForTimeout(900);
const box = await m.evaluate(() => { const r = document.getElementById("login").getBoundingClientRect(); return { open: document.getElementById("login").open, left: r.left, right: r.right, w: innerWidth, sw: document.documentElement.scrollWidth }; });
ok("phone: the window fits", box.open && box.left >= 0 && box.right <= box.w && box.sw <= box.w, box);


// W) the account window: who is signed in, sign out, another login, new password
const win = (pg = page) => pg.evaluate(() => { const d = document.getElementById("account"); return { open: d.open, text: d.open ? document.getElementById("ac-body").innerText.replace(/\n+/g, " | ") : "", acts: [...d.querySelectorAll("#ac-body [data-act]")].map(b => b.dataset.act), links: [...d.querySelectorAll("#ac-body a.close")].map(a => a.textContent), btn: !document.getElementById("acct-b").hidden, wallAcct: !document.getElementById("pw-acct").hidden }; });
let w;
S.accounts["lab@uni.edu"] = "password12"; S.pays.pay_LAB1 = { email: "lab@uni.edu", member: "active", account: "lab@uni.edu" }; S.accounts["two@uni.edu"] = "password34";
await wipe(); S.cfgAccess = "locked"; await open(U + "#cti-3");
await page.click('#acct [data-act="signin"]'); await type("lab@uni.edu", "password12"); s = await look(); ok("account: signed in from the rail", s.dlg === "" && !s.wall && /Account/.test(s.acct) && /Sign out/.test(s.acct), s);
await page.click('#acct [data-act="account"]'); await page.waitForTimeout(150); w = await win();
ok("account window: who and what", w.open && /lab@uni\.edu/.test(w.text) && /renews by itself on 1 January 2027/.test(w.text) && /share this login/.test(w.text) && /hello@brialendowment\.org/.test(w.text), w);
ok("account window: the choices", w.acts.join() === "signout,switch,newpass" && w.links.join() === "Manage subscription", w);
await page.click('#account [data-act="signout"]'); await page.waitForTimeout(300); w = await win(); s = await look();
ok("account window: sign out stays open and says so", w.open && /You are signed out on this device/.test(w.text) && /not signed in/.test(w.text) && w.acts.join() === "signin,recover,plans" && s.token === null && s.wall, { w, s });
await page.click('#account [data-act="signin"]'); await page.waitForTimeout(150); w = await win(); s = await look(); ok("account window: sign in from it", !w.open && s.dlg === "Sign in", { w, s });
await type("lab@uni.edu", "password12"); s = await look(); ok("account: back in", s.dlg === "" && !s.wall && !!s.token, s);
await page.click('#acct [data-act="account"]'); await page.waitForTimeout(150); await page.click('#account [data-act="switch"]'); await page.waitForTimeout(300); w = await win(); s = await look();
ok("another login: signed out, sign-in window empty", !w.open && s.dlg === "Sign in" && s.email === "" && /other Calculator Pro login/.test(s.dlgText) && s.token === null, { w, s });
await type("two@uni.edu", "password34"); s = await look(); ok("another login: signed in, no subscription", s.dlg === "Signed in" && !!s.token, s);
await page.click("#lg-close"); await page.waitForTimeout(150); w = await win(); s = await look(); ok("wall offers the account", s.wall && s.checkBtn && w.wallAcct, { w, s });
await page.click("#pw-acct"); await page.waitForTimeout(150); w = await win(); ok("account window without a subscription", w.open && /two@uni\.edu/.test(w.text) && /no active Calculator Pro subscription/.test(w.text) && w.links.length === 0 && w.acts.join() === "signout,switch,newpass", w);
S.mails.length = 0; await page.click('#account [data-act="newpass"]'); await page.waitForTimeout(150); w = await win(); s = await look();
ok("change password: link by email, address filled in", !w.open && s.dlg === "Get a link by email" && s.email === "two@uni.edu" && /signs out every device/.test(s.dlgText), { w, s });
await page.click("#lg-go"); await page.waitForTimeout(350); s = await look(); ok("change password: sent", s.dlg === "Check your email" && S.mails.length === 1 && /^reset:/.test(S.mails[0]), { s, mails: S.mails });
// a stored login is also shown while Pro is open to everyone, so that it can be signed out
await page.click("#lg-close"); S.cfgAccess = "open"; S.calls.length = 0; await open(U + "#cti-3"); s = await look(); w = await win();
ok("open mode with a stored login: account shown", !s.wall && s.ctiShown && /two@uni\.edu/.test(s.acct || "") && /Sign out/.test(s.acct) && S.calls.join() === "session", { s, calls: S.calls });
await page.click('#acct [data-act="signout"]'); await page.waitForTimeout(300); s = await look(); ok("open mode: signed out, sign in still on offer", s.acct === "Sign in" && s.token === null && !s.wall, s);
await page.evaluate(() => document.getElementById("account").open && document.getElementById("account").close());
// the test view stays on in the browser, shows that it is one, and can be left
const tn = () => page.evaluate(() => ({ note: !document.getElementById("test-note").hidden, flag: localStorage.getItem("be-calc-lock"), search: location.search }));
await wipe(); await open(U + "?lock=1"); await open(U + "#cti-3"); s = await look(); let t = await tn();
ok("test view: still locked on the next visit, and labelled", s.wall && !s.ctiShown && t.note && t.flag === "1", { s, t });
const tab2 = await ctx.newPage(); await tab2.goto(U + "#cti-3", { waitUntil: "load" }); await tab2.waitForTimeout(600);
ok("test view: a new tab is locked too", await tab2.evaluate(() => !document.getElementById("paywall").hidden), null); await tab2.close();
await page.click('#test-note [data-act="unlock"]'); await page.waitForTimeout(800); s = await look(); t = await tn();
ok("test view: left with its button", !s.wall && s.ctiShown && !t.note && t.flag === null && s.hash === "#cti-3", { s, t });
S.cfgAccess = "locked"; await open(U + "?lock=1#cti-3"); t = await tn(); ok("real lock: no test label", !t.note, t); S.cfgAccess = "open"; await wipe();
// a visitor without a login is told how one is made, and led to the plans
await wipe(); S.cfgAccess = "locked"; await open(U + "#cti-3"); await page.click('#acct [data-act="signin"]'); await page.waitForTimeout(150);
let nw = await page.evaluate(() => ({ shown: !document.getElementById("lg-new").hidden, text: document.getElementById("lg-new").innerText }));
ok("sign in: says how a login is made", nw.shown && /right after the payment/.test(nw.text), nw);
await type("nobody@lab.edu", "password99"); s = await look(); ok("sign in with an email that never subscribed", s.dlg === "Sign in" && /only after it has subscribed/.test(s.msg) && s.token === null, s);
await page.click('#lg-new [data-act="plans"]'); await page.waitForTimeout(200);
nw = await page.evaluate(() => ({ login: document.getElementById("login").open, pro: document.getElementById("pro").open, subs: document.querySelectorAll("#pro-body a.sub").length }));
ok("see the plans: plans window with Subscribe", !nw.login && nw.pro && nw.subs === 1, nw);
await page.evaluate(() => document.getElementById("pro").close()); await page.click('#acct [data-act="signin"]'); await page.waitForTimeout(150); await page.click('#lg-alt [data-act="recover"]'); await page.waitForTimeout(150);
ok("other faces do not show the note", await page.evaluate(() => document.getElementById("lg-new").hidden), null); await page.click("#lg-close");
await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "account"; b.id = "t-open"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(150); w = await win();
ok("account window, signed out: plans on offer", w.open && w.acts.join() === "signin,recover,plans", w); await page.evaluate(() => document.getElementById("account").close());
S.cfgAccess = "open"; await wipe();
// prices are shown before tax, and the page says so wherever the plans are
await wipe(); S.cfgAccess = "locked"; await open(U + "#cti-3");
let tx = await page.evaluate(() => { document.querySelector("[data-pro]").click(); const r = { wall: document.getElementById("pw-fine").innerText, pro: document.getElementById("pro-body").innerText }; document.getElementById("pro").close(); return r; });
ok("prices before tax: said on the locked tool and in the Pro window", /do not include tax/.test(tx.wall) && /do not include tax/.test(tx.pro), tx);
S.cfgAccess = "open"; await wipe();
// X) phone: the Account button next to the tool picker
await m.fill("#lg-pass", "password56"); await m.click("#lg-go"); await m.waitForTimeout(400); await m.click("#lg-close"); await m.waitForTimeout(200);
const mb = await m.evaluate(() => { const b = document.getElementById("acct-b"), r = b.getBoundingClientRect(), p = document.getElementById("picker").getBoundingClientRect(); return { hidden: b.hidden, shown: getComputedStyle(b).display !== "none", left: r.left, right: r.right, h: r.height, pw: p.width, w: innerWidth, sw: document.documentElement.scrollWidth, token: !!localStorage.getItem("be-calc-session") }; });
ok("phone: Account button visible beside the picker", !mb.hidden && mb.shown && mb.right <= mb.w && mb.h >= 44 && mb.pw >= 200 && mb.sw <= mb.w && mb.token, mb);
await m.click("#acct-b"); await m.waitForTimeout(200);
const mw = await m.evaluate(() => { const d = document.getElementById("account"), r = d.getBoundingClientRect(); return { open: d.open, left: r.left, right: r.right, bottom: r.bottom, w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, text: document.getElementById("ac-body").innerText }; });
ok("phone: the account window fits", mw.open && mw.left >= 0 && mw.right <= mw.w && mw.sw <= mw.w && /phone@lab\.edu/.test(mw.text), mw);
await m.click('#account [data-act="signout"]'); await m.waitForTimeout(300);
const mo = await m.evaluate(() => ({ token: localStorage.getItem("be-calc-session"), text: document.getElementById("ac-body").innerText }));
ok("phone: sign out", mo.token === null && /signed out on this device/.test(mo.text), mo);

console.log(pass + " passed, " + fail + " failed; page errors: " + JSON.stringify(errors));
await browser.close();
