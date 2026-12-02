#!/usr/bin/env python3
"""Compile src/founder-desk.jsx and inject it into site/admin.compiled.js.

  * src/impact-core.js (the Impact Report numbers) is placed in front of it, and copied
    to supabase/functions/be-impact/impact-core.js for the scheduled worker.

Usage:  python3 scripts/build-founder-desk.py /path/to/esbuild [--bundle]

  * The compiled block sits between the START/END markers just before the
    MAIN PORTAL section (re-running replaces it).
  * AdminPortalGated hands every pillar (after the chooser) to it.
  * Afterwards the per-view pages are regenerated and the ?v= stamps refreshed
    (shared code in build-scholar-home.py).
  * --bundle is accepted and ignored: the self-unpacking bundle no longer exists.
"""
import importlib.util, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
START = "// >>> FOUNDER DESK (generated from src/founder-desk.jsx — edit that file, then run scripts/build-founder-desk.py)"
END = "// <<< FOUNDER DESK"
ANCHOR = "// ============================================================\n// MAIN PORTAL"
HOOK = "  const worshipCount = store.getPillarGrants().filter(g => g.pillar === \"Houses of Worship\").length;\n"
HOOK_NEW = HOOK + ("  if (pillar && typeof FD === \"function\") return /*#__PURE__*/React.createElement(FD, {\n"
                   "    pillar: pillar,\n    store: store,\n    onBack: () => setPillar(null),\n    onExit: onExit,\n"
                   "    founderEmail: founderEmail,\n    onLogout: async () => {\n      await store.signOutFounder();\n    }\n  });\n")


def compile_jsx(esbuild):
    return subprocess.check_output([
        esbuild, str(ROOT / "src" / "founder-desk.jsx"), "--loader:.jsx=jsx",
        "--jsx-factory=React.createElement", "--jsx-fragment=React.Fragment",
        "--target=es2018", "--charset=utf8"]).decode("utf-8")


# Pillar choice is a history entry, so Back returns from a pillar to the chooser.
PILLAR_STATE = "  const [pillar, setPillar] = useState(null); // null = chooser\n"
PILLAR_STATE_NEW = "  const [pillar, setPillar] = window.useBrialNav ? window.useBrialNav(\"fd-pillar\", null) : useState(null); // null = chooser\n"
# Site settings tile on the chooser (before Vault Backup)
TILE_ANCHOR = "  }, {\n    id: \"backup\",\n"
TILE = ("  }, {\n    id: \"site\",\n    label: \"Site Settings\",\n    sub: \"Contact & social\",\n    accent: \"#9FB4D9\",\n"
        "    d: \"The contact details and social links shown at the bottom of the public site. Each one can be shown or hidden.\",\n"
        "    meta: (n => n + \" item\" + (n === 1 ? \"\" : \"s\") + \" shown\")(store && store.publicContacts ? store.publicContacts().length : 0),\n"
        "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
        "/*#__PURE__*/React.createElement(\"rect\", { x: \"10\", y: \"16\", width: \"44\", height: \"32\", rx: \"3\" }), "
        "/*#__PURE__*/React.createElement(\"path\", { d: \"M11 18 L32 34 L53 18\" }), "
        "/*#__PURE__*/React.createElement(\"circle\", { cx: \"50\", cy: \"48\", r: \"7\", fill: \"#0A1628\" }), "
        "/*#__PURE__*/React.createElement(\"path\", { d: \"M47 48 h6 M50 45 v6\" }))\n")

# ---- Founder home: chooser split into "Pillars" and "Foundation office" (FD.Home) ----
CHOOSER_PATCHES = [
    ('  salesCount\n}) => {\n  const cards = [{\n    id: "scholarships",',
     '  salesCount,\n  bare,\n  only\n}) => {\n  const cards = [{\n    id: "scholarships",'),
    ('  return /*#__PURE__*/React.createElement("div", {\n    style: {\n      maxWidth: 1000,\n      margin: "0 auto",\n      padding: "80px clamp(20px, 4vw, 56px) 100px"\n    }\n  }, /*#__PURE__*/React.createElement("div", {\n    style: {\n      fontFamily: "\'JetBrains Mono\', monospace",',
     '  return /*#__PURE__*/React.createElement("div", {\n    style: bare ? {} : {\n      maxWidth: 1000,\n      margin: "0 auto",\n      padding: "80px clamp(20px, 4vw, 56px) 100px"\n    }\n  }, !bare && /*#__PURE__*/React.createElement("div", {\n    style: {\n      fontFamily: "\'JetBrains Mono\', monospace",'),
    ('}, "Founder Console"), /*#__PURE__*/React.createElement("h1", {',
     '}, "Founder Console"), !bare && /*#__PURE__*/React.createElement("h1", {'),
    ('}, "Which pillar are you managing?"), /*#__PURE__*/React.createElement("p", {',
     '}, "Which pillar are you managing?"), !bare && /*#__PURE__*/React.createElement("p", {'),
    ('      gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",\n      gap: 20\n    }\n  }, cards.map(c => /*#__PURE__*/React.createElement("button", {',
     '      gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))",\n      gap: 20\n    }\n  }, (only ? cards.filter(c => only.indexOf(c.id) >= 0) : cards).map(c => /*#__PURE__*/React.createElement("button", {'),
    ('}), /*#__PURE__*/React.createElement(PillarChooser, {\n    onPick: id => {',
     '}), /*#__PURE__*/React.createElement(typeof FD === "function" && FD.Home ? FD.Home : PillarChooser, {\n    Chooser: PillarChooser,\n    onPick: id => {'),
    ('if (!authed) return /*#__PURE__*/React.createElement(FounderLogin, {',
     'if (!authed) return /*#__PURE__*/React.createElement(typeof FD === "function" && FD.Login ? FD.Login : FounderLogin, {'),
]
# Impact Report tile (Foundation office), placed after Treasury
IMPACT_TILE = ("  }, {\n    id: \"impact\",\n    label: \"Impact Report\",\n    sub: \"Once a year\",\n    accent: \"#E2C98E\",\n"
    "    d: \"The yearly report to donors and the world. The numbers come from your records, the words come from you. Published on the website and as a PDF.\",\n"
    "    meta: (() => { const r = store && store.getImpactReports ? store.getImpactReports() : []; const pub = r.filter(x => x.status === \"published\").length; return r.length ? (pub + \" published, \" + (r.length - pub) + \" draft\" + (r.length - pub === 1 ? \"\" : \"s\")) : \"No report yet\"; })(),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M16 8 H40 L50 18 V56 H16 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M40 8 V18 H50\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M24 46 V38 M32 46 V30 M40 46 V34\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M32 14 l1.6 3.4 3.6.4 -2.7 2.4 .8 3.6 -3.3-1.9 -3.3 1.9 .8-3.6 -2.7-2.4 3.6-.4z\" }))\n")
# Email tile (Foundation office), its own console since Oct 2026
EMAIL_TILE = ("  }, {\n    id: \"email\",\n    label: \"Email\",\n    sub: \"Letters & receipts\",\n    accent: \"#9FC3E2\",\n"
    "    d: \"Write letters, send receipts and acknowledgements, and look after the notices and reminders that go out on their own.\",\n"
    "    meta: \"Sent from brialendowment.org\",\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M56 10 L28 38\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M56 10 L38 56 L28 38 L8 28 Z\" }))\n")
# Security tile (Foundation office): two-step verification and activity log
SECURITY_TILE = ("  }, {\n    id: \"security\",\n    label: \"Security\",\n    sub: \"Two-step & activity\",\n    accent: \"#C8B6F0\",\n"
    "    d: \"Two-step verification with Google Authenticator, recovery codes for emergencies, and a record of every change made in this console.\",\n"
    "    meta: \"Sign in and activity\",\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M32 8 L52 16 V30 C52 42 43 52 32 56 C21 52 12 42 12 30 V16 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M24 32 L30 38 L41 26\" }))\n")
# SaaS tile (Foundation office): the calculator as a service (tools, plans, messages, subscriptions)
SAAS_TILE = ("  }, {\n    id: \"saas\",\n    label: \"SaaS\",\n    sub: \"Calculator & Pro\",\n    accent: \"#E9B872\",\n"
    "    d: \"The Geopolymer & Concrete Calculator as a service: which tools are free or Pro, the plans and prices, the words visitors read, and the subscriptions.\",\n"
    "    meta: (() => { if (!(store && store.getSaasConfig)) return \"\"; const t = store.getSaasConfig().tools, k = Object.keys(t).filter(x => !t[x].hidden), p = k.filter(x => t[x].pro).length; return (k.length - p) + \" free, \" + p + \" Pro tools\"; })(),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"rect\", { x: \"14\", y: \"8\", width: \"36\", height: \"48\", rx: \"3\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M21 16 H43 V25 H21 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M22 34 h4 M30 34 h4 M38 34 h4 M22 42 h4 M30 42 h4 M38 42 h4 M22 50 h4 M30 50 h12\" }))\n")
# Transportation tile (Pillars): the enterprise pillar, go2rent contributions
TRANSPORT_TILE = ("  }, {\n    id: \"transport\",\n    label: \"Transportation\",\n    sub: \"Transportasi\",\n    accent: \"#E8834A\",\n"
    "    d: \"The enterprise pillar. Record what you give the endowment from your go2rent returns, and curate the public Transportation page and its Rent with go2rent button.\",\n"
    "    meta: (n => n + \" contribution\" + (n === 1 ? \"\" : \"s\") + \" recorded\")(store && store.listEnterpriseIncome ? store.listEnterpriseIncome(\"go2rent\").length : 0),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M10 40 L10 32 L16 22 Q18 19 22 19 L42 19 Q46 19 48 22 L54 32 L54 40 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M14 32 L50 32 M20 19 L17 32 M44 19 L47 32\" }), "
    "/*#__PURE__*/React.createElement(\"circle\", { cx: \"20\", cy: \"42\", r: \"5\" }), "
    "/*#__PURE__*/React.createElement(\"circle\", { cx: \"44\", cy: \"42\", r: \"5\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M6 50 H58\" }))\n")
# The Venture tile (Pillars): the endowment's e-commerce products, a share of the profit given back
VENTURE_TILE = ("  }, {\n    id: \"venture\",\n    label: \"The Venture\",\n    sub: \"Usaha\",\n    accent: \"#B9A3E3\",\n"
    "    d: \"The endowment's e-commerce products. Keep the product list, record the share of profit given back, and curate the public page and its Visit the store button.\",\n"
    "    meta: (n => n + \" product\" + (n === 1 ? \"\" : \"s\") + \" shown\")(store && store.getPillarContent ? (store.getPillarContent(\"venture\").products || []).filter(p => p && p.shown).length : 0),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M14 22 H50 L47 52 Q46.6 55 43.6 55 H20.4 Q17.4 55 17 52 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M24 22 V17 Q24 9 32 9 Q40 9 40 17 V22\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M25 37 L30 42 L39 32\" }))\n")
# Food & Clothing tile (Pillars), placed after Reforestation & Land: counts of food and clothing shared
FOODCLOTHING_ANCHOR = "  }, {\n    id: \"water\",\n"
FOODCLOTHING_TILE = ("  }, {\n    id: \"foodclothing\",\n    label: \"Food\",\n    sub: \"Pangan\",\n    accent: \"#D9A97A\",\n"
    "    d: \"Count the food shared, by year, with plus and minus. Record each day of giving and what it cost, and curate the public Food page.\",\n"
    "    meta: (n => (n.kg || 0).toLocaleString(\"en-US\", { maximumFractionDigits: 1 }) + \" kg of food shared\")(store && store.getFoodClothingCounts ? store.getFoodClothingCounts() : { kg: 0 }),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M10 34 H54 Q52 50 32 52 Q12 50 10 34 Z\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M25 27 Q22 23 25 19 Q28 15 25 11 M32 27 Q29 23 32 19 Q35 15 32 11 M39 27 Q36 23 39 19 Q42 15 39 11\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M20 57 H44\" }))\n")
# Founder gate: a session that still needs the authenticator code is not "signed in"
GATE_PATCHES = [
    ("const [authed, setAuthed] = useState(() => !!store.founderSessionSync());",
     "const [authed, setAuthed] = useState(() => store.founderReadySync ? store.founderReadySync() : !!store.founderSessionSync());"),
]
READY_OLD = "store.getFounderSession().then(s => {"
READY_NEW = "(store.founderReady ? store.founderReady() : store.getFounderSession()).then(s => {"
# Tiles that are offices, not pillars: no public on/off switch
NOT_PILLARS = ["backup", "site", "treasury", "impact", "email", "security", "saas"]
TOGGLE_RE = re.compile(r'store && store\.getPillarActive && (?:c\.id !== "[a-z]+"(?: && )?)+ \? ')
TREASURY_ANCHOR = "  }, {\n    id: \"site\",\n"
TREASURY_TILE = ("  }, {\n    id: \"treasury\",\n    label: \"Treasury\",\n    sub: \"Money in & out\",\n    accent: \"#7FC9A8\",\n"
    "    d: \"Every gift received and every payment made: verify donations, pay tuition bills, and keep a ledger your accountant can read.\",\n"
    "    meta: (() => { const n = store && store.listDonations ? store.listDonations().filter(d => !(store.isInternalDonation && store.isInternalDonation(d)) && !d.verified).length : 0; return n ? n + \" to verify\" : \"all gifts verified\"; })(),\n"
    "    icon: /*#__PURE__*/React.createElement(\"svg\", { viewBox: \"0 0 64 64\", width: \"52\", height: \"52\", fill: \"none\", stroke: \"currentColor\", strokeWidth: \"1.1\" }, "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M8 24 L32 10 L56 24\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M14 26 V46 M24 26 V46 M40 26 V46 M50 26 V46\" }), "
    "/*#__PURE__*/React.createElement(\"path\", { d: \"M8 50 H56 M6 55 H58\" }))\n")

# ---- PortalNav (chooser header): class hooks so it fits on a phone ----
PN_PATCHES = [
    ('}) => /*#__PURE__*/React.createElement("header", {\n  style: {', '}) => /*#__PURE__*/React.createElement("header", {\n  className: "pn",\n  style: {'),
    ('/*#__PURE__*/React.createElement("button", {\n  onClick: onExit,\n  style: {', '/*#__PURE__*/React.createElement("button", {\n  onClick: onExit,\n  className: "pn-exit",\n  style: {'),
    ('/*#__PURE__*/React.createElement("div", {\n  style: {\n    fontFamily: "\'JetBrains Mono\', monospace",\n    fontSize: 9,', '/*#__PURE__*/React.createElement("div", {\n  className: "pn-sub",\n  style: {\n    fontFamily: "\'JetBrains Mono\', monospace",\n    fontSize: 9,'),
    ('/*#__PURE__*/React.createElement("span", {\n  style: {\n    fontFamily: "\'JetBrains Mono\', monospace",\n    fontSize: 11,\n    color: "rgba(232,228,220,0.5)",', '/*#__PURE__*/React.createElement("span", {\n  className: "pn-email",\n  style: {\n    fontFamily: "\'JetBrains Mono\', monospace",\n    fontSize: 11,\n    color: "rgba(232,228,220,0.5)",'),
    ('/*#__PURE__*/React.createElement("div", {\n  style: {\n    width: 32,\n    height: 32,\n    borderRadius: "50%",', '/*#__PURE__*/React.createElement("div", {\n  className: "pn-avatar",\n  style: {\n    width: 32,\n    height: 32,\n    borderRadius: "50%",'),
]


def patch_portal_nav(s):
    a = s.index("const PortalNav = (")
    b = s.index("\nconst ", a + 10)
    seg = s[a:b]
    for x, y in PN_PATCHES:
        if y in seg:
            continue
        assert seg.count(x) == 1, "PortalNav patch anchor not found: " + x[:50]
        seg = seg.replace(x, y)
    return s[:a] + seg + s[b:]


def inject(code):
    p = SITE / "admin.compiled.js"
    s = p.read_text(encoding="utf-8")
    # every Sign out button asks first (store.signOutFounder shows the dialog)
    s = s.replace("await store.clearFounderSession();", "await store.signOutFounder();")
    block = START + "\n" + code.strip() + "\n" + END + "\n\n"
    if START in s:
        s = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n\n", lambda m: block, s, flags=re.S)
    else:
        assert s.count(ANCHOR) == 1, "MAIN PORTAL anchor not found"
        s = s.replace(ANCHOR, block + ANCHOR)
    if HOOK_NEW not in s:
        assert s.count(HOOK) == 1, "AdminPortalGated hook not found"
        s = s.replace(HOOK, HOOK_NEW)
    if PILLAR_STATE_NEW not in s:
        assert s.count(PILLAR_STATE) == 1, "pillar state not found"
        s = s.replace(PILLAR_STATE, PILLAR_STATE_NEW)
    if "id: \"site\"," not in s:
        assert s.count(TILE_ANCHOR) == 1, "chooser tile anchor not found"
        s = s.replace(TILE_ANCHOR, TILE + TILE_ANCHOR)
    TOGGLE = 'store && store.getPillarActive && c.id !== "backup" ? '
    if TOGGLE in s:  # Site Settings is not a pillar: no public on/off switch on its tile
        s = s.replace(TOGGLE, 'store && store.getPillarActive && c.id !== "backup" && c.id !== "site" ? ')
    if "id: \"treasury\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "treasury tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, TREASURY_TILE + TREASURY_ANCHOR)
    if "id: \"impact\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "impact tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, IMPACT_TILE + TREASURY_ANCHOR)
    if "id: \"security\",\n    label: \"Security\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "security tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, SECURITY_TILE + TREASURY_ANCHOR)
    if "id: \"saas\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "saas tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, SAAS_TILE + TREASURY_ANCHOR)
    for a, z in GATE_PATCHES:
        if z not in s:
            assert s.count(a) == 1, "gate patch anchor not found: " + a[:50]
            s = s.replace(a, z)
    if READY_NEW not in s:
        assert s.count(READY_OLD) == 2, "founder session check not found"
        s = s.replace(READY_OLD, READY_NEW)
    if "id: \"email\",\n    label: \"Email\"," not in s:  # the desk itself also has id: "email"
        assert s.count(TREASURY_ANCHOR) == 1, "email tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, EMAIL_TILE + TREASURY_ANCHOR)
    if "id: \"foodclothing\"," not in s:
        assert s.count(FOODCLOTHING_ANCHOR) == 1, "food & clothing tile anchor not found"
        s = s.replace(FOODCLOTHING_ANCHOR, FOODCLOTHING_TILE + FOODCLOTHING_ANCHOR)
    if "id: \"transport\",\n    label: \"Transportation\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "transport tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, TRANSPORT_TILE + TREASURY_ANCHOR)
    if "id: \"venture\",\n    label: \"The Venture\"," not in s:
        assert s.count(TREASURY_ANCHOR) == 1, "venture tile anchor not found"
        s = s.replace(TREASURY_ANCHOR, VENTURE_TILE + TREASURY_ANCHOR)
    assert len(TOGGLE_RE.findall(s)) == 1, "pillar switch condition not found"
    s = TOGGLE_RE.sub(lambda m: "store && store.getPillarActive && " + " && ".join('c.id !== "%s"' % x for x in NOT_PILLARS) + " ? ", s)
    s = patch_portal_nav(s)
    for a, b in CHOOSER_PATCHES:
        if b in s:
            continue
        assert s.count(a) == 1, "chooser patch anchor not found: " + a[:60]
        s = s.replace(a, b)
    p.write_text(s, encoding="utf-8")


if __name__ == "__main__":
    # The Impact Report numbers live in one file shared with the email worker
    core = (ROOT / "src" / "impact-core.js").read_text(encoding="utf-8")
    (ROOT / "supabase" / "functions" / "be-impact" / "impact-core.js").write_text(
        "// GENERATED from src/impact-core.js by scripts/build-founder-desk.py. Do not edit here.\n" + core, encoding="utf-8")
    inject(core.strip() + "\n" + compile_jsx(sys.argv[1]))
    print("injected founder desk")
    if "--bundle" in sys.argv:
        print("--bundle ignored: bundles no longer exist")
    spec = importlib.util.spec_from_file_location("bsh", ROOT / "scripts" / "build-scholar-home.py")
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    m.finish()
