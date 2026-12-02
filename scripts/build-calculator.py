"""Build site/calculator.html (the Geopolymer & Concrete Calculator) from src/calculator/.

    python scripts/build-calculator.py
    node src/calculator/test-cti.mjs && node src/calculator/test-gpc.mjs    # printed book values
    python scripts/stamp-assets.py

src/calculator/
  shell.html      the page: list of tools, Free and Pro labels, routing, print
  inner.css       styles inside every module set
  <name>-core.js  calculation code of one book's module set (plain object, no DOM). Never edited here:
                  it comes from the book's production folder together with its test file.
  <name>-app.js   the screens of that module set, also as delivered by production
  test-<name>.mjs checks the core inside the built page against the numbers printed in the book

The module sets were written as stand-alone pages (five tabs, ids t1..t5 and p1..p5). This script
leaves their code as it is and only changes how each one reaches the page: it runs inside its own
shadow root (so ids never collide), and tells the page which tool is open.
To add a module set: put <name>-core.js and <name>-app.js here, add it to SETS below, give it a
<div id="app-<name>"> and its tools in shell.html (GROUPS and TOOLS).
"""
import os, re, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SRC = os.path.join(ROOT, "src", "calculator")
OUT = os.path.join(ROOT, "site", "calculator.html")
SETS = ["cti", "gpc"]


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


def main():
    page = read("shell.html")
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
