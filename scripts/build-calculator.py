"""Build site/calculator.html (the Geopolymer & Concrete Calculator) from src/calculator/.

    python scripts/build-calculator.py
    node src/calculator/test-cti.mjs && node src/calculator/test-gpc.mjs    # printed book values
    python scripts/stamp-assets.py

src/calculator/
  shell.html      the page: list of tools, Free and Pro labels, routing, print
  tools.json      the tools of every module set, which are Pro by default, and the default plans and texts.
                  One source for the calculator page and for the Founder Portal (SaaS console): this script
                  also writes it into site/store.js between the CALC REGISTRY markers.
  inner.css       styles inside every module set
  <name>-core.js  calculation code of one book's module set (plain object, no DOM). Never edited here:
                  it comes from the book's production folder together with its test file.
  <name>-app.js   the screens of that module set, also as delivered by production
  test-<name>.mjs checks the core inside the built page against the numbers printed in the book

The module sets were written as stand-alone pages (five tabs, ids t1..t5 and p1..p5). This script
leaves their code as it is and only changes how each one reaches the page: it runs inside its own
shadow root (so ids never collide), and tells the page which tool is open.
To add a module set: put <name>-core.js and <name>-app.js here, add it to SETS below, give it a
<div id="app-<name>"> in shell.html and list its group and tools in tools.json.
What the founder changes in the portal (Free or Pro, hidden tools, plans, texts) is stored in the
database (row SAAS-CONFIG) and read by the page through the be_calc_config function.
"""
import json, os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "src", "calculator")
OUT = os.path.join(ROOT, "site", "calculator.html")
STORE = os.path.join(ROOT, "site", "store.js")
REG_START = "  // >>> CALC REGISTRY (generated from src/calculator/tools.json by scripts/build-calculator.py)"
REG_END = "  // <<< CALC REGISTRY"
REG_ANCHOR = "  // Default e-books shown until the founder edits the catalog.\n"
SETS = ["cti", "cti2", "gpc", "gc", "mlgpc"]


def read(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as fh:
        return fh.read()


def once(text, old, new, what):
    if text.count(old) != 1:
        raise SystemExit("%s: expected exactly one %r, found %d" % (what, old, text.count(old)))
    return text.replace(old, new)


def adapt(name, app):
    """Point a stand-alone module set at its shadow root instead of the whole document."""
    app = once(app, "(function () {", "(function (ROOT) {", name)
    if "ROOT." in app.split("(function (ROOT) {", 1)[1]:
        raise SystemExit(name + ": the module set already uses the name ROOT")
    app = app.replace("document.", "ROOT.")
    # the page decides which tool opens first, not each module set
    app, n = re.subn(r"\nconst h = /\^#t\?\(\[1-5\]\)\$/\.exec\(location\.hash\); if \(h\) show\(\+h\[1\]\);\n", "\n", app)
    if n != 1:
        raise SystemExit(name + ": start-up hash line not found")
    # every change of tab is reported to the page, wherever it was started from
    app = once(app, "function show(n) {", "function show(n) { ROOT.host.dispatchEvent(new CustomEvent('tool', { detail: n }));", name)
    tail = "})();"
    i = app.rstrip().rfind(tail)
    if i < 0 or app.rstrip()[i:] != tail:
        raise SystemExit(name + ": closing of the module set not found")
    app = app.rstrip()[:i] + "ROOT.host.__show = show;\n})(window.__calcMount(%r));\n" % name
    for word in ("document.", "location.", "localStorage", "fetch("):
        if word in app:
            raise SystemExit("%s: still reaches outside its root (%s)" % (name, word))
    return app


def registry():
    reg = json.loads(read("tools.json"))
    keys = [t["app"] + "-" + str(t["n"]) for t in reg["tools"]]
    if len(set(keys)) != len(keys) or any(t["app"] not in reg["groups"] or t["app"] not in SETS for t in reg["tools"]):
        raise SystemExit("tools.json: a tool is listed twice or belongs to an unknown module set")
    return json.dumps(reg, ensure_ascii=True, separators=(",", ":"))


def write_store(reg):
    with open(STORE, encoding="utf-8", newline="") as fh:
        s = fh.read()
    block = REG_START + "\n  const CALC_REGISTRY = " + reg + ";\n" + REG_END + "\n"
    if REG_START in s:
        a, b = s.index(REG_START), s.index(REG_END) + len(REG_END) + 1
        s = s[:a] + block + s[b:]
    else:
        s = once(s, REG_ANCHOR, block + REG_ANCHOR, "store.js")
    with open(STORE, "w", encoding="utf-8", newline="") as fh:
        fh.write(s)


def main():
    reg = registry()
    write_store(reg)
    page = read("shell.html")
    page = once(page, "/*TOOLS_JSON*/null", reg, "shell")
    page = once(page, "/*INNER_CSS*/", read("inner.css").strip(), "shell")
    for name in SETS:
        core, app = read(name + "-core.js"), adapt(name, read(name + "-app.js"))
        if "</script" in core or "</script" in app:
            raise SystemExit(name + ": contains a closing script tag")
        page = once(page, "/*%s_CORE*/" % name.upper(), core.strip("\n"), "shell")
        page = once(page, "/*%s_APP*/" % name.upper(), app.strip("\n"), "shell")
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(page)
    print("built site/calculator.html, %d bytes" % len(page.encode("utf-8")))


if __name__ == "__main__":
    sys.exit(main())
