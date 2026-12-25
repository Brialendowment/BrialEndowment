#!/usr/bin/env python3
"""Compile src/scholar-home.jsx and inject it into site/student.compiled.js.

Usage:  python3 scripts/build-scholar-home.py /path/to/esbuild [--bundle]

  * The compiled block sits between the START/END markers inside the
    student.compiled.js IIFE (re-running replaces it).
  * PortalHome hands accepted scholars to it.
  * Afterwards the per-view pages (site/scholars.html, donate.html, ...) are
    regenerated from site/index.html and the ?v= asset stamps are refreshed
    (scripts/stamp-assets.py).
  * --bundle is accepted and ignored: the self-unpacking bundle no longer exists.
"""
import re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
START = "// >>> SCHOLAR HOME (generated from src/scholar-home.jsx — edit that file, then run scripts/build-scholar-home.py)"
END = "// <<< SCHOLAR HOME"
HOOK = "  const status = applicant.status;\n  const greeting = applicant.name.split(\" \")[0];\n"
HOOK_NEW = ("  const status = applicant.status;\n"
            "  if (status === \"accepted\" && typeof SH === \"function\") return /*#__PURE__*/React.createElement(SH, {\n"
            "    applicant: applicant,\n    store: store,\n    onLogout: onLogout,\n    onExit: onExit\n  });\n"
            "  const greeting = applicant.name.split(\" \")[0];\n")


def compile_jsx(esbuild):
    out = subprocess.check_output([
        esbuild, str(ROOT / "src" / "scholar-home.jsx"), "--loader:.jsx=jsx",
        "--jsx-factory=React.createElement", "--jsx-fragment=React.Fragment",
        "--target=es2018", "--charset=utf8"])
    return out.decode("utf-8")


def inject(code):
    p = SITE / "student.compiled.js"
    s = p.read_text(encoding="utf-8")
    block = START + "\n" + code.strip() + "\n" + END + "\n\n"
    if START in s:
        s = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n\n", lambda m: block, s, flags=re.S)
    else:
        anchor = "// ============================================================\n// PORTAL HOME"
        assert s.count(anchor) == 1, "PortalHome anchor not found"
        s = s.replace(anchor, block + anchor)
    if HOOK_NEW not in s:
        assert s.count(HOOK) == 1, "PortalHome hook not found"
        s = s.replace(HOOK, HOOK_NEW)
    p.write_text(s, encoding="utf-8")


# ---- Clean addresses with their own preview (title, description, image) ----
# Each public view is also served as site/<slug>.html (Cloudflare serves it at /<slug>):
# the same app, with a head that Google and link previews can read.
# The words after the colon are also in VIEW_PHRASE in site/app.compiled.js (the tab title): change both.
SEO_PAGES = {
    "scholars": ("Scholars: Students We Support", "Meet the scholars of the Brial Endowment: students whose tuition is paid directly to their institution, semester by semester, and recorded on a public ledger.", None),
    "donate": ("Give: Donate to a Perpetual Endowment", "Give to a perpetual endowment. Every gift is recorded on the open ledger and serves scholarships, clean water, houses of worship, olive groves and more.", None),
    "ebooks": ("Library: Concrete, Geopolymer and English Grammar Books", "Books by The Brial Endowment: concrete and geopolymer textbooks with solved problems, open access research, English grammar courses and scholarship guides in six languages. Every copy sold supports the endowment.", None),
    "foodland": ("Reforestation: Olive Trees in Palestine", "Trees planted where the land needs them most, beginning with olive groves on Palestinian family land through Zaytoun's Trees for Life programme.", None),
    "foodclothing": ("Food: Staple Food for Orphanages and Families", "Staple food shared with orphanages, families and people in need, at Ramadan and through the year. Every kilogram is weighed and counted in the open.", None),
    "worship": ("Sanctuaries: Building Mosques and Houses of Worship", "Mosques raised as waqf with local builders: places that gather a community and endure long after their builders.", None),
    "water": ("Wells of Life: Clean Water Wells for Villages", "Wells and water systems built with local partners, so clean water is close to home for the villages that need it.", None),
    "transport": ("Mobility: go2rent Car Rental and Nusakiye Jastip", "The enterprise pillar. go2rent cars on the road across Türkiye and Northern Cyprus, Nusakiye parcels carried between Türkiye and Indonesia, and a share of the founder's returns given to the endowment.", "https://brialendowment.org/partners/go2rent/og.jpg"),
    "venture": ("Venture: A Curated Shop That Supports the Endowment", "The pillar that trades: products made and sold under the endowment's name, with a share of the profit returned to support its programmes.", None),
    "hospitals": ("Hospital: Free Clinics, in Preparation", "Care for those who cannot afford to be sick: clinics funded from the endowment, free at the point of need. A pillar in preparation.", None),
    "schools": ("Education: Village Schools, in Preparation", "Classrooms raised where distance decides who learns, built once and teaching for generations. A pillar in preparation.", None),
    "livestock": ("Livestock: Family Enterprise, in Preparation", "Herds and small enterprise placed as productive capital in family hands. A pillar in preparation.", None),
    "infra": ("Infrastructure: Bridges and Power, in Preparation", "Bridges, power and public works: the quiet foundations that let a community stand on its own. A pillar in preparation.", None),
    "proof": ("The Open Ledger: Every Gift and Grant in Public", "Every gift received and every grant made by the Brial Endowment, dated, named and totalled in public.", None),
}


# ---- The same pages without JavaScript ----
# Every public view also carries a short plain copy inside #root, under the opening screen. The app replaces
# it when it starts. Search engines, AI assistants and visitors without JavaScript read it and, above all,
# find real links to the other pages in it. Keep it true to what the page itself says.
NAV = [("/", "Home"), ("/scholars", "Scholars"), ("/apply", "Apply for a scholarship"), ("/donate", "Donate"), ("/ebooks", "Library"),
       ("/calculator", "Geopolymer & Concrete Calculator"), ("/worship", "Houses of worship"), ("/water", "Clean water"),
       ("/foodland", "Reforestation"), ("/foodclothing", "Food"), ("/transport", "Mobility"), ("/venture", "Venture"),
       ("/hospitals", "Hospitals (in preparation)"), ("/schools", "Schools (in preparation)"), ("/livestock", "Livestock (in preparation)"),
       ("/infra", "Infrastructure (in preparation)"), ("/proof", "Open ledger"), ("/impact", "Annual report"),
       ("/privacy", "Privacy Policy"), ("/terms", "Terms")]
# The Library list, in the order of the page (the catalogue itself is the EBOOKS-CATALOG row in Supabase): group, title, subtitle, Kindle ASIN, language
BOOKS = [
    ("Engineering", "Concrete Technology Illustrated, Volume 1", "From Portland Cement to Geopolymer Concrete (2027 Edition)", "B0HS6WZKR8", "en"),
    ("Engineering", "Concrete Technology Illustrated, Volume 2", "Testing, Durability and Low-Carbon Concrete, with Geopolymer Applications (2027 Edition)", "B0HSLTGTSQ", "en"),
    ("Engineering", "Geopolymer Concrete", "Concepts, Materials, Mix Design, Testing and Solved Problems", "B0H5J8MVDT", "en"),
    ("Engineering", "Artificial Intelligence and Machine Learning for Geopolymer Concrete", "Strength Prediction, Mix Design and Explainable Models with Python", "B0HWFWDG7M", "en"),
    ("Engineering", "Alternative Materials for Geopolymer Concrete", "A Sustainable Approach (Updated Edition 2027)", "B0HSK7XT27", "en"),
    ("Engineering", "Alternative Materials for Geopolymer Concrete: A Sustainable Approach", "The quick reference catalog of 27 materials", "B0DWXYNMKN", "en"),
    ("English grammar", "English for Kids", "My First 200 English Words, 10 Minutes a Day with Audio", "B0HX25DKQB", "en"),
    ("English grammar", "English Grammar Foundations", "The Complete A1\u2013A2 Course", "B0HQFVXPHV", "en"),
    ("English grammar", "English Grammar Mastery", "The Complete B1\u2013B2 Course", "B0HQFW784K", "en"),
    ("English grammar", "English Grammar Excellence", "The Complete C1 Course", "B0HR9L8NPS", "en"),
    ("English grammar", "The Complete English Grammar, Volume 1", "Chapters 1 to 36, A1 to C1 Definitive Edition", "B0HRB7K56Q", "en"),
    ("English grammar", "The Complete English Grammar, Volume 2", "Chapters 37 to 70, A1 to C1 Definitive Edition", "B0HJ7YF88F", "en"),
    ("Scholarship guides", "Scholarship Hunter", "The Ultimate Guide", "B0DWMSPNFP", "en"),
    ("Scholarship guides", "Panduan Beasiswa Luar Negeri", "126 Peluang Menuju Dunia Global", "", "id"),
    ("Scholarship guides", "Bourses d'\u00c9tudes \u00e0 l'\u00c9tranger", "Le Guide Complet", "B0D82CBST7", "fr"),
    ("Scholarship guides", "Como conseguir uma bolsa de estudos no exterior", "M\u00e9todo passo a passo e 37 programas", "B0HTKCMSFD", "pt"),
    ("Scholarship guides", "C\u00f3mo conseguir una beca para estudiar en el extranjero", "M\u00e9todo paso a paso y 37 programas", "B0HV2NT52H", "es"),
    ("Scholarship guides", "كيف تحصل على منحة دراسية للدراسة في الخارج", "منهج خطوة بخطوة و37 برنامج منحة", "B0HV2T8FC9", "ar"),
]
PAPER = ("Hemp Fiber and Expanded Perlite-Incorporated Lightweight Inorganic Polymer Mortars",
         "Mechanical, Thermal Insulation, High-Temperature Resistance, Microstructural Characteristics, and Life Cycle Assessment",
         "https://www.mdpi.com/2073-4360/18/5/653")


def library_list(e):
    """The books by group, with our open access paper after the engineering books."""
    out, group = [], None
    for g, a, b, _, lang in BOOKS:
        if g != group:
            if group == "Engineering":
                out += ["</ul>", "<h2>Open access research</h2>", '<p><a href="%s">%s</a>: %s. Polymers 2026, 18(5), 653.</p>' % (PAPER[2], e(PAPER[0]), e(PAPER[1]))]
            elif group:
                out.append("</ul>")
            out += ["<h2>%s</h2>" % e(g), "<ul>"]
            group = g
        out.append('<li lang="%s"%s>%s: %s</li>' % (lang, ' dir="rtl"' if lang == "ar" else "", e(a), e(b)))
    return out + ["</ul>"]
SEO_BODY = {  # extra paragraphs after the description
    "": ["The Brial Endowment is a perpetual endowment, capital held in trust across generations. Its principal is never spent. Its returns are given, forever. Every gift goes in full to its charitable work and its permanent principal, and every movement is recorded on a public ledger.",
         "Scholarships were our first pillar, and they are only the beginning: from the same enduring fund rise houses of worship, libraries, olive groves, clean water, and the institutions a community needs to stand on its own."],
    "hospitals": ["The endowment funds clinics and wards with local health partners, each one assessed where illness costs families the most, built and equipped to last, and held to one rule: free at the point of need. This pillar has not started building yet."],
    "schools": ["Distance and fees decide who learns; a school nearby changes the arithmetic. The endowment will fund classrooms with local partners, grounded where children walk farthest, and open to every child of the village. This pillar has not started building yet."],
    "livestock": ["Productive capital (herds, tools and small enterprise) in the hands of families who tend it: the offspring and the profits stay with them, and the gift funds itself again. This pillar has not started yet."],
    "infra": ["Bridges, power and public works, surveyed with the community that will use them, built to endure and maintained by local stewards. This pillar has not started building yet."],
    "water": ["Wells and water systems, the simplest gift that changes everything for a village, drawn fresh for generations."],
    "foodclothing": ["The endowment buys staple food (rice, flour, cooking oil, dates) and shares it with orphanages, families and people living on the street. The people who receive it are never named or photographed."],
    "transport": ["go2rent is a car rental company that serves travellers, families and companies across T\u00fcrkiye and Northern Cyprus.", "Nusakiye (nusakiye.com) connects families with verified jastipers who carry parcels between T\u00fcrkiye and Indonesia, in both directions.", "Every contribution is recorded on the open ledger, like every other gift."],
    "proof": ["The ledger lists scholarships, wells, food, trees and houses of worship, with the date and the amount of each."],
    "scholars": ["Tuition is paid directly to students who would otherwise be priced out of their potential. This is our first pillar. Applying is free and open all year, with no closing date and no limit on how many students we accept. We welcome applicants from any university or country."],
    "donate": ["100% of your gift goes to the endowment's charitable work and its permanent principal. The endowment deducts nothing, and every gift is recorded in the open."],
    "ebooks": ["The free to start Geopolymer & Concrete Calculator works alongside the engineering books."],
    "worship": ["In partnership with Minang Bandung Foundation as builder, our grant funds the construction of a mosque, a place that gathers a community and endures long after its builders."],
    "foodland": ["Planted once, growing for generations."],
    "venture": ["A curated shelf for engineers, researchers and students: our own books, and the references and tools we trust. Buy what you need on Amazon, eBay or AliExpress, at the usual price, and a commission comes home to the endowment.", "The Photography room shows royalty-free stock images of engineering, craft, food and nature, generated with AI under human art direction and licensed through Dreamstime and Adobe Stock."],
}
SITE_URL = "https://brialendowment.org"


def page_data(slug, name, desc):
    """Structured data of one page: what it is, where it sits and, for the Library, the books it lists."""
    import json
    url = SITE_URL + "/" + slug
    data = [{"@type": "CollectionPage" if slug in ("ebooks", "venture") else "WebPage", "@id": url + "#page", "url": url, "name": name,
             "description": desc, "inLanguage": "en", "isPartOf": {"@type": "WebSite", "name": "The Brial Endowment", "url": SITE_URL + "/"}},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "The Brial Endowment", "item": SITE_URL + "/"},
                {"@type": "ListItem", "position": 2, "name": name.split(":")[0], "item": url}]}]
    if slug == "ebooks":
        items = []
        for i, (_, a, b, asin, lang) in enumerate(BOOKS):
            book = {"@type": "Book", "name": a, "alternativeHeadline": b, "inLanguage": lang,
                    "publisher": {"@type": "Organization", "name": "The Brial Endowment"}}
            if asin:
                book["url"] = "https://www.amazon.com/dp/" + asin
            items.append({"@type": "ListItem", "position": i + 1, "item": book})
        data.append({"@type": "ItemList", "name": "Books by The Brial Endowment", "itemListElement": items})
        data.append({"@type": "ScholarlyArticle", "headline": PAPER[0], "alternativeHeadline": PAPER[1], "url": PAPER[2], "datePublished": "2026-03-07",
                     "isAccessibleForFree": True, "isPartOf": {"@type": "Periodical", "name": "Polymers"}})
    if slug == "donate":
        data.append({"@type": "DonateAction", "name": "Donate to The Brial Endowment", "target": url,
                     "recipient": {"@type": "NGO", "name": "The Brial Endowment", "url": SITE_URL + "/"}})
    return '<script type="application/ld+json" id="page-data">' + json.dumps({"@context": "https://schema.org", "@graph": data}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>\n"


STATIC = re.compile(r'(?:\n  <!-- static copy -->.*?<!-- /static copy -->)?(\n  <div id="__brial_splash")', re.S)


def static_copy(slug, name, desc):
    import html as _h
    e = lambda x: _h.escape(x, quote=True)
    out = ['<main id="b-static">', "<h1>%s</h1>" % e(name), "<p>%s</p>" % e(desc)]
    out += ["<p>%s</p>" % e(t) for t in SEO_BODY.get(slug, [])]
    if slug == "ebooks":
        out += library_list(e)
    out += ['<nav aria-label="Pages"><h2>The Brial Endowment</h2>', "<ul>"]
    out += ['<li><a href="%s">%s</a></li>' % (u, e(t)) for u, t in NAV if u != "/" + slug]
    out += ["</ul></nav>", "</main>"]
    return "\n  <!-- static copy -->\n  " + "\n  ".join(out) + "\n  <!-- /static copy -->"


def put_static(page, slug, name, desc):
    new, n = STATIC.subn(lambda m: static_copy(slug, name, desc) + m.group(1), page, count=1)
    assert n == 1, "opening screen not found"
    return new


SEO_TAGS = [
    # (regex up to the value, what it takes: "title" | "desc" | "url" | "img")
    (r'(<meta name="description" content=")[^"]*(")', "desc"),
    (r'(<link rel="canonical" href=")[^"]*(")', "url"),
    (r'(<meta property="og:title" content=")[^"]*(")', "title"),
    (r'(<meta property="og:description" content=")[^"]*(")', "desc"),
    (r'(<meta property="og:url" content=")[^"]*(")', "url"),
    (r'(<meta property="og:image:alt" content=")[^"]*(")', "title"),
    (r'(<meta name="twitter:title" content=")[^"]*(")', "title"),
    (r'(<meta name="twitter:description" content=")[^"]*(")', "desc"),
]
IMG_TAGS = [r'(<meta property="og:image" content=")[^"]*(")', r'(<meta name="twitter:image" content=")[^"]*(")']


def build_seo_pages():
    """Write site/<slug>.html for every SEO_PAGES entry: site/index.html with only the
    title, description, canonical and preview tags of the head replaced."""
    import html as _h
    src = (SITE / "index.html").read_text(encoding="utf-8", newline="")
    home = _h.unescape(re.search(r'<meta name="description" content="([^"]*)"', src).group(1))
    fresh = put_static(src, "", "The Brial Endowment", home)
    if fresh != src:
        src = fresh
        (SITE / "index.html").write_text(src, encoding="utf-8", newline="")

    def sub(t, pattern, value):
        new, n = re.subn(pattern, lambda mm: mm.group(1) + _h.escape(value, quote=True) + mm.group(2), t, count=1)
        assert n == 1, "SEO tag not found in index.html: " + pattern
        return new

    for slug, (name, desc, img) in SEO_PAGES.items():
        title = name + " | The Brial Endowment"
        vals = {"title": title, "desc": desc, "url": "https://brialendowment.org/" + slug}
        t, n = re.subn(r"<title>.*?</title>", lambda mm: "<title>" + _h.escape(title) + "</title>", src, count=1)
        assert n == 1, "<title> not found in index.html"
        for pattern, key in SEO_TAGS:
            t = sub(t, pattern, vals[key])
        if img:
            for pattern in IMG_TAGS:
                t = sub(t, pattern, img)
        t = put_static(t, slug, name, desc)
        t = t.replace("</head>", page_data(slug, name, desc) + "</head>", 1)
        (SITE / (slug + ".html")).write_text(t, encoding="utf-8", newline="")
    print("seo pages:", ", ".join(SEO_PAGES))


def stamp_assets():
    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "stamp-assets.py")])


def finish():
    """After injecting a compiled block: rebuild the per-view pages, then refresh the ?v= stamps."""
    build_seo_pages()
    stamp_assets()


if __name__ == "__main__":
    inject(compile_jsx(sys.argv[1]))
    print("injected scholar home")
    if "--bundle" in sys.argv:
        print("--bundle ignored: bundles no longer exist")
    finish()
