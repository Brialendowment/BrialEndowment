// ============================================================
// SIGN IN WITH GOOGLE: one helper for the three logins of the site
// (Founder Portal, Scholar Portal, Calculator Pro).
//
// Google proves the email; each login then decides what that email may open:
//   admin    the founder's own Supabase session (the authenticator code is still asked)
//   scholar  the scholar account with that email (be_applicant_login_google)
//   calc     the Calculator Pro login with that email (be-calc, action "google")
// The exchange uses Supabase Auth with PKCE and plain fetch, so it needs no library.
// Load this file before supabase-client.js: it reads and cleans the address at once.
// ============================================================
(function () {
  var BASE = "https://sdlrjqdbxxzddgivnjws.supabase.co";
  var KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbHJqcWRieHh6ZGRnaXZuandzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5OTA5MDAsImV4cCI6MjA5NTU2NjkwMH0.QZOgo2_R7VrjAFbRBU33YJE8xnwRdni_T65uLeP4Nps";
  var SK = "be-google";

  function read() { try { return JSON.parse(sessionStorage.getItem(SK) || "null"); } catch (e) { return null; } }
  function b64url(bytes) {
    var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  // Back from Google: take the code out of the address before anything else reads it.
  var back = null;
  try {
    var q = new URLSearchParams(location.search);
    if (q.get("gauth") === "1") {
      var hq = new URLSearchParams((location.hash || "").replace(/^#[^?]*\?|^#/, ""));
      back = { code: q.get("code") || "", error: q.get("error_description") || q.get("error") || hq.get("error_description") || "" };
      ["gauth", "code", "error", "error_code", "error_description", "state"].forEach(function (k) { q.delete(k); });
      var h = /^#(error|access_token)=/.test(location.hash || "") ? "" : location.hash;
      var qs = q.toString();
      history.replaceState(history.state, "", location.pathname + (qs ? "?" + qs : "") + h);
    }
  } catch (e) { back = null; }

  var result = (function () {
    if (!back) return Promise.resolve(null);
    var st = read();
    try { sessionStorage.removeItem(SK); } catch (e) {}
    if (!st || !st.v) return Promise.resolve(null);
    var base = { purpose: st.purpose, extra: st.extra || null };
    if (!back.code) return Promise.resolve(Object.assign(base, { error: back.error ? "google" : "cancelled", detail: back.error }));
    return fetch(BASE + "/auth/v1/token?grant_type=pkce", {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: back.code, code_verifier: st.v }),
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        return r.ok && j.access_token ? Object.assign(base, { session: j }) : Object.assign(base, { error: "exchange" });
      });
    }, function () { return Object.assign(base, { error: "offline" }); });
  })();

  var enabledP = null;
  window.BrialGoogle = {
    // Is Sign in with Google switched on in Supabase? (public settings, cached for the page)
    enabled: function () {
      if (!enabledP) enabledP = fetch(BASE + "/auth/v1/settings", { headers: { apikey: KEY } })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .then(function (s) { return !!(s && s.external && s.external.google); }, function () { return false; });
      return enabledP;
    },
    // Leave for Google. `purpose` is admin | scholar | calc; `extra` comes back untouched.
    start: function (purpose, extra) {
      var raw = new Uint8Array(32); crypto.getRandomValues(raw);
      var v = b64url(raw);
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)).then(function (d) {
        try { sessionStorage.setItem(SK, JSON.stringify({ purpose: purpose, extra: extra || null, v: v })); } catch (e) {}
        var q = new URLSearchParams(location.search); q.set("gauth", "1");
        var ret = location.origin + location.pathname + "?" + q.toString() + (location.hash || "");
        location.href = BASE + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(ret) +
          "&code_challenge=" + b64url(new Uint8Array(d)) + "&code_challenge_method=s256";
      });
    },
    // What came back from Google for this page, once: null, { purpose, session } or { purpose, error }.
    result: function (purpose) {
      return result.then(function (r) { return r && (!purpose || r.purpose === purpose) ? r : null; });
    },
    // End the Supabase session made for the exchange (the site's own login takes over).
    drop: function (session) {
      if (!session || !session.access_token) return Promise.resolve();
      return fetch(BASE + "/auth/v1/logout?scope=local", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + session.access_token } })
        .then(function () {}, function () {});
    },
    rpc: function (fn, args, session) {
      return fetch(BASE + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: { apikey: KEY, Authorization: "Bearer " + session.access_token, "Content-Type": "application/json" },
        body: JSON.stringify(args || {}),
      }).then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { if (!r.ok) throw (j || { message: "rpc" }); return j; }); });
    },
    message: function (r) {
      if (!r || !r.error) return "";
      if (r.error === "cancelled") return "Google sign-in was cancelled.";
      if (r.error === "offline") return "We could not reach the server. Check your connection and try again.";
      return "Google sign-in did not finish. Please try again.";
    },
    icon: '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>',
  };
})();
