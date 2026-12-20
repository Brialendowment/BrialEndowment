#!/usr/bin/env python3
"""Build the free audio pages for the BE book "English for Kids" (P16).

    python3 tools/kids_english/build_pages.py [--p16 /home/claude/p16] [--force-assets]

Reads the book data (P16 folder):
  audio/halaman/MANIFEST.tsv   every book page that has a track: page, file pNNN.txt, item count, item ids
  audio/halaman/pNNN.txt       the exact spoken script of that track
  kit/lib/p16_design.py        unit titles and unit colors (the UNIT table)
  sampul/out/P16_depan_arahA.jpg, art/M07/*.png   cover and cast pictures
  kit/out/book_p16.pdf         the book, for the printables (pages 8, 99-100, 101)

Writes into site/kids/english/:
  index.html, unit-01.html ... unit-12.html, review-1.html ... review-4.html, dictionary.html, next.html
  img/ (cover and cast pictures, made once), star-chart.pdf, word-cards.pdf, certificate.pdf (made once)
and refreshes the kids/english entries of site/sitemap.xml.

A play button is live only when site/kids/english/audio/pNNN.mp3 exists at build time; otherwise the
card says "Audio coming soon". After adding MP3s (tools/kids_english/encode_audio.sh), run this again.
Every address printed in the book (/kids/english, /unit-01../unit-12, /review-1../review-4,
/dictionary, /next) is a file here; Cloudflare Pages serves x.html at /x and index.html at the folder.
"""
import argparse, ast, datetime, html, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SITE = os.path.join(ROOT, "site")
OUT = os.path.join(SITE, "kids", "english")
BASE = "/kids/english"
ORIGIN = "https://brialendowment.org"

# ------------------------------------------------------------------ book structure
DAY_LABELS = ["Day 1 · Look and Say", "Day 2 · Move and Do", "Day 3 · Story",
              "Day 3 · Chant", "Day 4 · Trace and Color", "Day 5 · Play and Check"]
REVIEW_LABELS = ["Look, find and match", "Listen, tick and say"]
DICT_LETTERS = ["A to B", "C", "D to F", "G to H", "I to M", "N to R", "S", "T to Z"]
FRONT = {6: "Meet the friends", 9: "Find Hoopla and tricky sounds"}
PRINT_TRACKS = {8: "My star chart", 99: "Cut-out cards (picture side)",
                100: "Cut-out cards (word side)", 101: "Certificate"}
# one cast picture per unit (art/M07), shown on the unit buttons
UNIT_ART = {1: "hoopla_wave", 2: "ayu_pointing", 3: "mei_waving", 4: "omar_sitting",
            5: "leo_laughing", 6: "hoopla_peeking", 7: "mei_laughing", 8: "ayu_front",
            9: "hoopla_thinking", 10: "leo_running", 11: "omar_running", 12: "hoopla_sleeping"}
EXTRA_ART = ["hoopla_cheering", "hoopla_dancing", "hoopla_point", "hoopla_holding_star"]
PRINTABLES = [("star-chart.pdf", [8], "Star chart", "Color one star for each day.", "hoopla_holding_star"),
              ("word-cards.pdf", [99, 100], "Word cards", "Print both pages back to back, then cut.", "hoopla_point"),
              ("certificate.pdf", [101], "Certificate", "For the last day. Write the name on the line.", "hoopla_cheering")]


def unit_start(u):
    return 10 + 6 * (u - 1) + 2 * ((u - 1) // 3)


def review_start(n):
    return 28 + 20 * (n - 1)


def load_units(p16):
    src = open(os.path.join(p16, "kit", "lib", "p16_design.py"), encoding="utf-8").read()
    for node in ast.parse(src).body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") == "UNIT":
            return ast.literal_eval(node.value)
    raise SystemExit("UNIT table not found in p16_design.py")


def load_manifest(p16):
    hal = os.path.join(p16, "audio", "halaman")
    tracks = {}
    for line in open(os.path.join(hal, "MANIFEST.tsv"), encoding="utf-8"):
        f = line.rstrip("\n").split("\t")
        if len(f) < 2 or not f[0].strip().isdigit():
            continue
        page = int(f[0])
        lines = []
        for raw in open(os.path.join(hal, f[1]), encoding="utf-8"):
            raw = raw.strip()
            if not raw:
                continue
            who, _, said = raw.partition(":")
            if not said:
                who, said = "", raw
            lines.append((who.strip(), said.strip()))
        tracks[page] = lines
    return tracks


# ------------------------------------------------------------------ assets
def make_assets(p16, force):
    from PIL import Image
    img = os.path.join(OUT, "img")
    os.makedirs(img, exist_ok=True)
    cover = os.path.join(img, "cover.jpg")
    if force or not os.path.exists(cover):
        im = Image.open(os.path.join(p16, "sampul", "out", "P16_depan_arahA.jpg")).convert("RGB")
        im.thumbnail((640, 830), Image.LANCZOS)
        im.save(cover, "JPEG", quality=78, optimize=True, progressive=True)
    for name in list(UNIT_ART.values()) + EXTRA_ART:
        dst = os.path.join(img, name + ".webp")
        if force or not os.path.exists(dst):
            im = Image.open(os.path.join(p16, "art", "M07", "M07_%s.png" % name)).convert("RGBA")
            im = im.crop(im.getbbox())
            im.thumbnail((260, 260), Image.LANCZOS)
            im.save(dst, "WEBP", quality=80, method=6)
    import pymupdf
    book = os.path.join(p16, "kit", "out", "book_p16.pdf")
    for fname, pages, *_ in PRINTABLES:
        dst = os.path.join(OUT, fname)
        if not force and os.path.exists(dst):
            continue
        src = pymupdf.open(book)
        out = pymupdf.open()
        for p in pages:
            page = src[p - 1]
            trim = page.trimbox if not page.trimbox.is_empty else page.rect
            new = out.new_page(width=612, height=792)          # US Letter, trim size, no bleed
            new.show_pdf_page(new.rect, src, p - 1, clip=trim)
        out.set_metadata({"title": "English for Kids: " + fname[:-4].replace("-", " "),
                          "author": "The Brial Endowment", "creator": "", "producer": ""})
        out.save(dst, garbage=4, deflate=True)


# ------------------------------------------------------------------ html pieces
def e(s):
    return html.escape(s, quote=True)


CSS = r"""
@font-face{font-family:'KidsSans';font-style:normal;font-weight:200 800;font-display:swap;src:url("/fonts/manrope-normal-latin.woff2") format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+2122,U+2212}
:root{--green:#7DC242;--green2:#4E9A2A;--teal:#2BA59A;--teal2:#1E7F76;--yellow:#FFD45C;--navy:#1A2B4A;
--cream:#FFF8EE;--ink:#1A2B4A;--muted:#4A5A72;--line:rgba(26,43,74,.12);--u:#2BA59A;--ut:#D8F0EC}
*{box-sizing:border-box}
html,body{margin:0;background:var(--cream);color:var(--ink)}
body{font-family:'KidsSans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:18px;line-height:1.55;-webkit-font-smoothing:antialiased}
a{color:var(--teal2)}
img{max-width:100%;height:auto}
.wrap{max-width:860px;margin:0 auto;padding:0 16px}
.bar{background:var(--navy)}
.bar .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;height:56px}
.brand{display:flex;align-items:center;gap:10px;color:#E8E4DC;text-decoration:none;font-size:15px;font-weight:600}
.bar nav a{color:#fff;text-decoration:none;font-size:15px;font-weight:700;background:rgba(255,255,255,.12);padding:8px 14px;border-radius:999px}
.hero{background:linear-gradient(180deg,#A7DB6A 0%,var(--green) 100%);padding:20px 0 26px}
.hero .wrap{display:flex;gap:22px;align-items:center}
.hero img.cover{width:150px;border-radius:12px;box-shadow:0 8px 22px rgba(26,43,74,.25);flex:none}
.hero h1{font-size:clamp(28px,6vw,44px);line-height:1.1;margin:0 0 8px;font-weight:800;color:var(--navy)}
.hero p{margin:0;font-size:19px;font-weight:600;color:var(--navy)}
.crumb{font-size:15px;font-weight:700;margin:0 0 6px}
.crumb a{color:var(--navy)}
main{padding:8px 0 48px}
h2{font-size:24px;line-height:1.2;margin:34px 0 14px;font-weight:800;display:flex;align-items:center;gap:10px}
h2 .dot{width:14px;height:14px;border-radius:50%;background:var(--yellow);border:3px solid var(--navy);flex:none}
.lead{font-size:18px;color:var(--muted);margin:0 0 6px}
.units{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;list-style:none;padding:0;margin:0}
@media(min-width:640px){.units{grid-template-columns:repeat(3,1fr)}}
@media(min-width:900px){.units{grid-template-columns:repeat(4,1fr)}}
.ubtn{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;min-height:178px;padding:12px 10px 14px;
background:#fff;border:3px solid var(--u);border-radius:20px;text-decoration:none;color:var(--ink);box-shadow:0 4px 0 var(--u)}
.ubtn:active{transform:translateY(3px);box-shadow:0 1px 0 var(--u)}
.ubtn:focus-visible,.big:focus-visible,.tile:focus-visible{outline:4px solid var(--navy);outline-offset:3px}
.ubtn .pic{width:86px;height:86px;border-radius:50%;background:var(--ut);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ubtn .pic img{width:74px;height:74px;object-fit:contain}
.num{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:36px;border-radius:999px;background:var(--u);color:#fff;font-weight:800;font-size:18px;padding:0 8px}
.ubtn b{font-size:17px;line-height:1.25}
.tiles{display:grid;grid-template-columns:1fr;gap:12px;list-style:none;padding:0;margin:0}
@media(min-width:640px){.tiles{grid-template-columns:repeat(2,1fr)}}
.tile{display:flex;align-items:center;gap:14px;min-height:76px;padding:12px 16px;background:#fff;border:3px solid var(--teal);
border-radius:18px;text-decoration:none;color:var(--ink);font-weight:800;font-size:19px;box-shadow:0 4px 0 var(--teal)}
.tile img{width:56px;height:56px;object-fit:contain;flex:none}
.tile span{display:block}.tile small{display:block;font-weight:600;font-size:15px;color:var(--muted)}
.tile.pdf{border-color:var(--green2);box-shadow:0 4px 0 var(--green2)}
.card{background:#fff;border:2px solid var(--line);border-left:8px solid var(--u);border-radius:18px;padding:14px 16px 12px;margin:0 0 14px}
.card h3{margin:0 0 10px;font-size:19px;line-height:1.3;font-weight:800}
.card h3 .pg{display:inline-block;background:var(--ut);color:var(--ink);border-radius:999px;padding:2px 10px;margin-right:4px;font-size:16px}
.player{display:flex;align-items:center;gap:14px}
.big{flex:none;width:76px;height:76px;border-radius:50%;border:0;background:var(--u);color:#fff;cursor:pointer;
display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 rgba(26,43,74,.35);-webkit-tap-highlight-color:transparent}
.big:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(26,43,74,.35)}
.big svg{width:34px;height:34px}
.big .i-pause{display:none}
.playing .big .i-play{display:none}.playing .big .i-pause{display:block}
.track{flex:1;min-width:0}
.track .lbl{font-weight:800;font-size:18px}
.bar2{height:10px;background:var(--ut);border-radius:999px;overflow:hidden;margin-top:8px}
.bar2 i{display:block;height:100%;width:0;background:var(--u);transition:width .25s linear}
.soon .big{background:#C9CFD8;box-shadow:none;cursor:default}
.soon .lbl{color:var(--muted)}
.js audio{display:none}
audio{width:100%;margin-top:10px}
details{margin-top:10px;border-top:1px dashed var(--line);padding-top:8px}
summary{cursor:pointer;font-weight:700;color:var(--teal2);font-size:17px;min-height:44px;display:flex;align-items:center;list-style:none}
summary::-webkit-details-marker{display:none}
summary:before{content:"+";display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--ut);margin-right:8px;font-weight:800}
details[open] summary:before{content:"\2212"}
.script{margin:4px 0 4px;padding:0;list-style:none}
.script li{padding:5px 0;border-bottom:1px solid #F1EDE6;font-size:18px}
.script li:last-child{border-bottom:0}
.who{display:inline-block;font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;background:var(--yellow);color:var(--navy);border-radius:6px;padding:1px 7px;margin-right:6px;vertical-align:2px}
.tip{background:#FFF3C9;border-radius:16px;padding:12px 16px;font-size:17px;margin:18px 0}
.pager{display:flex;justify-content:space-between;gap:12px;margin:26px 0 0}
.pager a{flex:1;text-align:center;font-weight:800;text-decoration:none;color:var(--navy);background:var(--yellow);border-radius:999px;padding:14px 10px;min-height:52px}
.foot{background:var(--navy);color:rgba(232,228,220,.7);font-size:14px;padding:24px 0;text-align:center}
.foot a{color:var(--yellow);margin:0 8px}
@media(max-width:520px){.hero .wrap{flex-direction:column;text-align:center;gap:14px}.hero img.cover{width:140px}.brand span{display:none}}
@media print{.bar,.foot,.big,.bar2,.pager{display:none}details>*{display:block}}
"""

JS = r"""
document.documentElement.classList.add('js');
(function(){
  var current=null;
  function stop(c){if(!c)return;c.a.pause();c.el.classList.remove('playing');c.b.setAttribute('aria-label','Play');}
  document.querySelectorAll('.card[data-live]').forEach(function(el){
    var a=el.querySelector('audio'),b=el.querySelector('.big'),bar=el.querySelector('.bar2 i'),c={el:el,a:a,b:b};
    b.addEventListener('click',function(){
      if(!a.paused){stop(c);current=null;return;}
      if(current&&current!==c)stop(current);
      current=c;a.play();el.classList.add('playing');b.setAttribute('aria-label','Pause');
    });
    a.addEventListener('timeupdate',function(){if(a.duration)bar.style.width=(100*a.currentTime/a.duration)+'%';});
    a.addEventListener('ended',function(){stop(c);bar.style.width='100%';current=null;});
    a.addEventListener('error',function(){stop(c);el.classList.add('soon');el.removeAttribute('data-live');b.disabled=true;el.querySelector('.lbl').textContent='Audio coming soon';});
  });
})();
"""

PLAY = ('<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
        '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>')

BRAND = ('<svg width="24" height="24" viewBox="0 0 36 36" aria-hidden="true"><g fill="none" stroke="#FFD45C" stroke-width="1.4">'
         '<path d="M18 3 L20.79 11.26 L28.61 7.39 L24.74 15.21 L33 18 L24.74 20.79 L28.61 28.61 L20.79 24.74 L18 33 L15.21 24.74 '
         'L7.39 28.61 L11.26 20.79 L3 18 L11.26 15.21 L7.39 7.39 L15.21 11.26 Z"></path><circle cx="18" cy="18" r="4" fill="#FFD45C" '
         'stroke="none"></circle></g></svg><span>The Brial Endowment</span>')


def page(slug, title, desc, hero, body, color=("#2BA59A", "#D8F0EC")):
    canon = ORIGIN + BASE + ("/" if slug == "index" else "/" + slug)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="#1A2B4A">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{ORIGIN}{BASE}/img/cover.jpg">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png?v=9">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=9">
<style>{CSS}:root{{--u:{color[0]};--ut:{color[1]}}}</style>
</head>
<body>
<header class="bar"><div class="wrap">
  <a class="brand" href="/">{BRAND}</a>
  <nav><a href="{BASE}/">All units</a></nav>
</div></header>
{hero}
<main><div class="wrap">
{body}
</div></main>
<div class="foot"><a href="/">The Brial Endowment</a> · <a href="/ebooks">Library</a> · <a href="/privacy">Privacy</a></div>
<script>{JS}</script>
</body>
</html>
"""


def hero(title, line, crumb=True, cover=False, art=None):
    left = ""
    if cover:
        left = f'<img class="cover" src="{BASE}/img/cover.jpg" width="150" height="194" alt="Cover of the book English for Kids: Hoopla the owl and four children waving">'
    elif art:
        left = f'<img class="cover" style="box-shadow:none;width:110px" src="{BASE}/img/{art}.webp" width="110" height="110" alt="">'
    cr = f'<p class="crumb"><a href="{BASE}/">English for Kids</a></p>' if crumb else ""
    return f'<div class="hero"><div class="wrap">{left}<div>{cr}<h1>{e(title)}</h1><p>{e(line)}</p></div></div></div>'


def card(pg, label, tracks):
    lines = tracks.get(pg)
    if lines is None:
        return ""
    mp3 = os.path.join(OUT, "audio", "p%03d.mp3" % pg)
    live = os.path.exists(mp3)
    src = f"{BASE}/audio/p{pg:03d}.mp3"
    title = f'<span class="pg">Page {pg}</span> {e(label)}'
    import re as _re
    def _shown(t):  # the audio says slow words twice ("goat. ... goat."); the page shows the printed word once
        m = _re.fullmatch(r"(.+?)\. \.\.\. \1\.", t)
        return m.group(1) if m else t
    lines = [(w, _shown(t)) for w, t in lines]
    items = "".join(
        f'<li>{"<span class=who>Child</span>" if who.lower() == "child" else ""}{e(said)}</li>' for who, said in lines)
    if live:
        player = (f'<div class="player"><button class="big" type="button" aria-label="Play">{PLAY}</button>'
                  f'<div class="track"><div class="lbl">Listen</div><div class="bar2"><i></i></div></div></div>'
                  f'<audio controls preload="none" src="{src}"></audio>')
        attrs = ' class="card" data-live'
    else:
        player = (f'<div class="player"><button class="big" type="button" disabled aria-label="Audio coming soon">{PLAY}</button>'
                  f'<div class="track"><div class="lbl">Audio coming soon</div></div></div>')
        attrs = ' class="card soon"'
    return (f'<section{attrs} id="p{pg}"><h3>{title}</h3>{player}'
            f'<details><summary>Read along</summary><ul class="script">{items}</ul></details></section>')


def pager(prev, nxt):
    a = f'<a href="{prev[0]}">&larr; {e(prev[1])}</a>' if prev else "<span></span>"
    b = f'<a href="{nxt[0]}">{e(nxt[1])} &rarr;</a>' if nxt else "<span></span>"
    return f'<nav class="pager" aria-label="More pages">{a}{b}</nav>'


TIP = ('<p class="tip">Press the round button to listen. Say the words with your child. '
       'Tap <b>Read along</b> to see every word.</p>')


# ------------------------------------------------------------------ pages
def build(p16, force):
    units = load_units(p16)
    tracks = load_manifest(p16)
    os.makedirs(os.path.join(OUT, "audio"), exist_ok=True)
    make_assets(p16, force)
    files = {}
    used = set()

    for u in range(1, 13):
        name, strong, tint = units[u]
        s = unit_start(u)
        cards = []
        for i, lab in enumerate(DAY_LABELS):
            cards.append(card(s + i, lab, tracks)); used.add(s + i)
        prev = (f"{BASE}/unit-{u-1:02d}", f"Unit {u-1}") if u > 1 else None
        nxt = (f"{BASE}/unit-{u+1:02d}", f"Unit {u+1}") if u < 12 else (f"{BASE}/review-4", "Bring it back 4")
        body = TIP + "\n".join(cards) + pager(prev, nxt)
        files[f"unit-{u:02d}"] = page(
            f"unit-{u:02d}", f"Unit {u}: {name} | English for Kids audio",
            f"Free audio for English for Kids, Unit {u}: {name}. Pages {s} to {s+5}: words, story and chant.",
            hero(f"Unit {u}: {name}", f"Book pages {s} to {s+5}. Listen, point and say.", art=UNIT_ART[u]),
            body, (strong, tint))

    for n in range(1, 5):
        s = review_start(n)
        cards = [card(s + i, f"Bring it back {n} · {REVIEW_LABELS[i]}", tracks) for i in range(2)]
        used.update({s, s + 1})
        body = TIP + "\n".join(cards) + pager(
            (f"{BASE}/review-{n-1}", f"Bring it back {n-1}") if n > 1 else None,
            (f"{BASE}/review-{n+1}", f"Bring it back {n+1}") if n < 4 else (f"{BASE}/dictionary", "Picture dictionary"))
        files[f"review-{n}"] = page(
            f"review-{n}", f"Bring it back {n} | English for Kids audio",
            f"Free audio for English for Kids, Bring it back {n} (units {3*n-2} to {3*n}), pages {s} and {s+1}.",
            hero(f"Bring it back {n}", f"Units {3*n-2} to {3*n}. Book pages {s} and {s+1}.", art="hoopla_dancing"),
            body, ("#E3A91F", "#FBF0CF"))

    cards = []
    for i, lt in enumerate(DICT_LETTERS):
        cards.append(card(90 + i, f"Words {lt}", tracks)); used.add(90 + i)
    files["dictionary"] = page(
        "dictionary", "Picture dictionary | English for Kids audio",
        "Free audio for the English for Kids picture dictionary, pages 90 to 97: every word, A to Z.",
        hero("Picture dictionary", "Book pages 90 to 97. Every word from A to Z.", art="hoopla_point"),
        TIP + "\n".join(cards) + pager((f"{BASE}/review-4", "Bring it back 4"), (BASE + "/", "All units")),
        ("#3E6FB5", "#DCE6F4"))

    files["next"] = page(
        "next", "What's next | English for Kids",
        "What to do after English for Kids: keep going, free audio and printables, and the next books.",
        hero("What's next", "Keep going! A little English every day.", art="hoopla_cheering"),
        f"""<h2><span class="dot"></span>Keep going</h2>
<p>Say the words again. Play with the cut-out cards. Sing the chants to a friend. Do any unit again.</p>
<h2><span class="dot"></span>Free audio and printables</h2>
<ul class="tiles"><li><a class="tile" href="{BASE}/"><img src="{BASE}/img/hoopla_wave.webp" width="56" height="56" alt=""><span>All 12 units<small>Every word, story and chant</small></span></a></li>
<li><a class="tile" href="{BASE}/#printables"><img src="{BASE}/img/hoopla_holding_star.webp" width="56" height="56" alt=""><span>Printables<small>Star chart, word cards, certificate</small></span></a></li></ul>
<h2><span class="dot"></span>The next step</h2>
<p>Longer words and short sentences come next. Look in the <a href="/ebooks">Library</a> for the next English books.</p>
<h2><span class="dot"></span>About the author</h2>
<p>Brial Asif Hayi Paka is a TEFL-certified English instructor who teaches English at several academies. This book comes from that work: short, happy lessons that families can share every day.</p>""")

    # index
    ub = []
    for u in range(1, 13):
        name, strong, tint = units[u]
        ub.append(f'<li><a class="ubtn" style="--u:{strong};--ut:{tint}" href="{BASE}/unit-{u:02d}">'
                  f'<span class="pic"><img src="{BASE}/img/{UNIT_ART[u]}.webp" width="74" height="74" alt="" loading="lazy"></span>'
                  f'<span class="num">{u}</span><b>{e(name)}</b></a></li>')
    front = "\n".join(card(p, f, tracks) for p, f in FRONT.items()); used.update(FRONT)
    revs = "".join(f'<li><a class="tile" href="{BASE}/review-{n}"><img src="{BASE}/img/hoopla_dancing.webp" width="56" height="56" alt="" loading="lazy"><span>'
                   f'Bring it back {n}<small>Units {3*n-2} to {3*n} · pages {review_start(n)} and {review_start(n)+1}</small></span></a></li>' for n in range(1, 5))
    pr = "".join(f'<li><a class="tile pdf" href="{BASE}/{f}" download><img src="{BASE}/img/{art}.webp" width="56" height="56" alt="" loading="lazy"><span>'
                 f'{e(t)} (PDF)<small>{e(d)}</small></span></a></li>' for f, _, t, d, art in PRINTABLES)
    prcards = "\n".join(card(p, f, tracks) for p, f in PRINT_TRACKS.items()); used.update(PRINT_TRACKS)
    body = f"""<h2><span class="dot"></span>Choose a unit</h2>
<ul class="units">{''.join(ub)}</ul>
<h2 id="start"><span class="dot"></span>Before you start</h2>
<p class="lead">Ten minutes a day is enough. Listen together, point and say.</p>
{front}
<h2 id="review"><span class="dot"></span>Review</h2>
<ul class="tiles">{revs}</ul>
<h2 id="dictionary"><span class="dot"></span>Picture dictionary</h2>
<ul class="tiles"><li><a class="tile" href="{BASE}/dictionary"><img src="{BASE}/img/hoopla_point.webp" width="56" height="56" alt="" loading="lazy"><span>Picture dictionary<small>Every word from A to Z · pages 90 to 97</small></span></a></li></ul>
<h2 id="printables"><span class="dot"></span>Printables</h2>
<p class="lead">Print on letter or A4 paper. Choose "Fit to page".</p>
<ul class="tiles">{pr}</ul>
<div style="height:16px"></div>
{prcards}"""
    files["index"] = page(
        "index", "English for Kids: free audio | The Brial Endowment",
        "Free audio for the book English for Kids, ages 4 to 7: every word, story and chant, plus a star chart, word cards and a certificate to print.",
        hero("English for Kids", "Free audio for every page of the book. No app. Just press play.", crumb=False, cover=True),
        body)

    missing = sorted(set(tracks) - used)
    if missing:
        print("WARNING: tracks with no place on the site:", missing)
    for slug, txt in files.items():
        assert "\u2014" not in txt and "\u2013" not in txt, slug + " has a dash"
        with open(os.path.join(OUT, slug + ".html"), "w", encoding="utf-8", newline="\n") as fh:
            fh.write(txt)
    live = sum(os.path.exists(os.path.join(OUT, "audio", "p%03d.mp3" % p)) for p in tracks)
    print("wrote %d pages in %s; %d of %d tracks have audio" % (len(files), OUT, live, len(tracks)))
    update_sitemap(sorted(files))


def update_sitemap(slugs):
    path = os.path.join(SITE, "sitemap.xml")
    if not os.path.exists(path):
        return
    txt = open(path, encoding="utf-8").read()
    txt = re.sub(r"<url><loc>%s%s[^<]*</loc>.*?</url>\n" % (re.escape(ORIGIN), re.escape(BASE)), "", txt)
    today = datetime.date.today().isoformat()
    order = ["index"] + [s for s in slugs if s != "index"]
    add = "".join("<url><loc>%s%s%s</loc><lastmod>%s</lastmod><changefreq>monthly</changefreq><priority>%s</priority></url>\n"
                  % (ORIGIN, BASE, "/" if s == "index" else "/" + s, today, "0.6" if s == "index" else "0.4") for s in order)
    txt = txt.replace("</urlset>", add + "</urlset>")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(txt)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--p16", default=os.environ.get("P16_DIR", "/home/claude/p16"))
    ap.add_argument("--force-assets", action="store_true", help="remake pictures and PDFs")
    a = ap.parse_args()
    build(a.p16, a.force_assets)
