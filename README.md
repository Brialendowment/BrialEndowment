# The Brial Endowment — website (V3)

Situs statis brialendowment.org. Tidak ada build step: Cloudflare Pages langsung menerbitkan folder `site/`
setiap ada push ke `main` (header keamanan di `site/_headers`, redirect di `site/_redirects`).

## Isi
- `site/` — file website. Setiap halaman (`index.html`, `donate.html`, …) memuat file terpisah: script situs di `site/*.js`,
  pustaka pihak ketiga di `site/vendor/`, font di `site/fonts/`. Tidak ada lagi bundel, CDN, atau Google Fonts.
  Founder Portal (`admin.compiled.js`) baru diunduh saat dibuka.
- **Setelah mengedit file apa pun di `site/`, jalankan `python scripts/stamp-assets.py`.** Halaman memuat file dengan
  cap versi (`/store.js?v=1a2b3c4d`); tanpa langkah ini browser pengunjung bisa tetap memakai salinan lama.
  `python scripts/stamp-assets.py --check` hanya melaporkan. Pratinjau lokal: `python scripts/dev-server.py` (http://localhost:8788).
- `supabase/migrations/` — perubahan database keamanan, dijalankan **berurutan**.

## V3 vs V2 — perbaikan keamanan data
Hanya `site/store.js` (dan salinannya di dalam `site/index.html`) yang berubah. Semua file lain identik dengan V2.

- Pengunjung hanya menerima data publik (nama, kampus, negara, foto showcase, angka penyaluran)
  lewat RPC `be_public_snapshot` — tidak ada NIK, HP, alamat, tanggal lahir, dokumen, email donatur.
- Login penerima beasiswa diverifikasi di server (`be_applicant_login`), password disimpan sebagai hash bcrypt,
  sesi memakai token. Penerima hanya bisa membaca/menyimpan datanya sendiri (`be_applicant_save`);
  status, Scholar ID, dan pembayaran semester tetap dikendalikan founder.
- Founder (asifbrial@gmail.com) membaca/menulis tabel langsung lewat sesi Supabase Auth; RLS hanya
  mengizinkan akun yang ada di `be_private.founders`.
- Donasi publik lewat `be_submit_donation` (selalu unverified, tidak bisa menyentuh PAYMENT-CONFIG).
- Penyimpanan diantrikan agar versi lama tidak menimpa versi baru; kegagalan simpan ditampilkan.
- Cache lama berisi data pribadi di browser pengunjung dihapus otomatis.

## Urutan penerapan (WAJIB)
1. Jalankan `supabase/migrations/20261011_01_secure_rpcs_additive.sql` (aman; situs V2 tetap jalan).
2. Deploy V3 (push ke `main` → Cloudflare Pages). **Jangan deploy V3 sebelum langkah 1** — V3 memanggil fungsi
   database yang dibuat di langkah 1.
3. Setelah V3 live dan dicek, jalankan `supabase/migrations/20261011_02_lockdown.sql`
   (menutup akses langsung anon ke tabel dan listing storage).

Backup data sebelum perubahan: skema privat `backup_20261011` di Supabase.

## Dashboard Supabase (manual)
- Authentication → matikan *Allow new users to sign up*.
- Authentication → Password security → nyalakan *Leaked password protection*.

## Private documents (11 Oct 2026, migration 03)
- Scholar documents live in the **private** bucket `brial-private` (paths `docs/…`, random 128-bit names).
  They have no public link. The founder console signs links with the founder's Supabase login;
  a scholar gets links for her own files only, through the edge function `be-files`
  (`supabase/functions/be-files`), which checks her session token on the server.
- Public pictures (showcase selfies, e-book covers, programme photos, og-cover) stay in `brial-files`.
  In code: `BrialFiles.put(file)` = private, `BrialFiles.put(file, { public: true })` = public.
- The 45 old files (16 used by scholar records + 29 unused uploads) were copied to the private bucket
  under new names, the records were re-pointed, and the old public copies were deleted.
  Bookkeeping: `be_private.file_moves`. Unused uploads are kept under `docs/orphans/` (founder-only).

## Impact Report on a schedule (18 Nov 2026, migration 20261118_01)
- **20 December 09:00 WIB**: the edge function `be-impact` (hourly via pg_cron `be-impact-tick`) prepares that
  year's report (status `review`), writes the first words from the numbers, and emails the founder.
- The founder reads it in Founder Console → Impact Report, edits anything, and presses **Approve**.
- **1 January 08:00 WIB**: an approved report is published with the final numbers to 31 December and the
  donor letter is queued (verified donors + donors added by hand, minus unsubscribes). Not approved yet:
  nothing is published, the founder gets a reminder every three days for a month.
- The numbers live in `src/impact-core.js`, shared by the portal and `be-impact` (the build script copies it),
  so the figures approved are the figures published. Edit that file, then run `scripts/build-founder-desk.py`.
- Every write to the reports goes through `be_impact_save` / `be_impact_server_put`, which refuse a write
  from an out-of-date copy, so the schedule and the founder's screen never overwrite each other.
- Emails use the existing outbox: founder notes as `message`, donor letters as `announcement` (sent by `be-mail`).

## Geopolymer & Concrete Calculator (2 Dec 2026)
- `site/calculator.html` is BUILT. Do not edit it by hand: edit `src/calculator/` and run
  `python scripts/build-calculator.py`, then `node src/calculator/test-cti.mjs`, `node src/calculator/test-gpc.mjs`
  (the numbers printed in the books) and `python scripts/stamp-assets.py`.
- One page holds every book's module set. Each set (`<name>-core.js` + `<name>-app.js`, as delivered by book
  production with its test file) runs inside its own shadow root; `shell.html` lists the tools (`GROUPS`, `TOOLS`)
  and marks which are Pro. `/geopolymer-calculator/` (printed in Alternative Materials 2027) is served by the same
  page (`site/_redirects`) and opens the geopolymer tools.
- Pro tools are still open to everyone (`PRO_OPEN = true` in `shell.html`). Locking them needs the subscription
  backend first; until then the code of every tool is public.
- The tools, their default Free or Pro label and the default plans and texts live in `src/calculator/tools.json`
  (the build copies it into the page and into `site/store.js`, between the CALC REGISTRY markers).
- Founder Portal > Foundation office > **SaaS** (`SaasView` in `src/founder-desk.jsx`) changes them without a deploy:
  Free, Pro or hidden per tool, plans and prices, announcement and Pro texts, policy and support. It saves the row
  `SAAS-CONFIG` (public settings only, never a key), which the calculator reads through `be_calc_config()`
  (migration `20261202_01_calc_config.sql`). If that cannot be read the page uses the defaults.

## Calculator Pro subscriptions (2 Dec 2026, migrations 20261202_02 and 20261202_03)
- Whop only takes the payment. The login (email and password) belongs to the site.
- `supabase/functions/be-calc` (deployed with JWT verification off, it checks its own callers): receives Whop
  webhooks (signature checked, repeated deliveries ignored). `membership.*` keeps `be_private.calc_members`
  current; `payment.succeeded` ties the payment id to its membership in `be_private.calc_payments`.
  `logic.js` holds the parts without network or database; test them with `node src/calculator/test-subscriptions.mjs`.
- The buyer's path: Subscribe on `/calculator` > Whop checkout > Whop sends the buyer back to
  `/calculator?paid=1` with `payment_id=pay_...` (the product's Checkout redirect) > the page asks the server where
  that payment stands (`claim`) > the buyer chooses a password (`signup`) > "Congratulations". The login email is the
  one paid with on Whop. Later purchases with that email join the login by themselves.
- Logins: `be_private.calc_accounts` (bcrypt hash), sessions in `calc_sessions` (only a hash of the token; 60 days,
  renewed on use; ten devices per login, so a lab can share one), one-time email links in `calc_links`
  (new password, or create the login after paying), throttling in `calc_attempts`. Emails go out through Resend
  with the site's `RESEND_API_KEY`.
- Secrets live only in Supabase (Edge Functions > Secrets), pasted by the founder: `WHOP_WEBHOOK_SECRET`
  (production) and `WHOP_SANDBOX_WEBHOOK_SECRET` (testing). Product id and environment are public settings in the
  portal (SaaS > Subscriptions), stored in `SAAS-CONFIG`.
- On Whop: one product with the plans; a webhook to the function with the events membership.activated,
  membership.deactivated, membership.updated, membership.cancel_at_period_end_changed and payment.succeeded;
  Product settings > Checkout redirect = `https://brialendowment.org/calculator?paid=1`.
- The account: an "Account" button (rail on desktop, beside the tool picker on a phone) opens a window with the
  signed-in email, the state of the subscription, Sign out, Use another login, Change password (a link by email)
  and Manage subscription. It is always shown, also while Pro is open to everyone, so a login can always be
  used and signed out. Browser test: `node src/calculator/test-login.mjs`.
- Pro is locked only when the founder switches it on in the portal (production connection required).
  `/calculator?lock=1` shows the locked view to that browser only, for testing. It stays on in that browser
  (every tab, every visit) with a "Test view" notice, until its "Leave the test view" button or `?lock=0`.
- The lock is enforced by the page after the server confirms the subscription of the signed-in login. The code of the existing tools
  is still part of the page, so this is a paywall, not secrecy: a tool whose code must stay private has to be
  delivered by the server and is not built yet.
- Founder numbers and charts: `be_calc_admin()` (founder only), shown in SaaS > Subscriptions.
