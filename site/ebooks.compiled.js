(function(){
const {
  useState: useStateE,
  useEffect: useEffectE
} = React;

// ============================================================
// GLOBAL SCHOLARSHIP E-BOOKS — founder-managed catalog
// ============================================================

// ---------- Where each book is sold: one link per library partner ----------
const storeLinks = book => (window.BrialStore && window.BrialStore.bookStoreLinks ? window.BrialStore.bookStoreLinks(book) : []);
const primaryLink = book => (storeLinks(book)[0] || {}).url || book.link;
const partnerChip = (p, href, key, accent) => /*#__PURE__*/React.createElement(href ? "a" : "span", {
  key, href: href || undefined, target: href ? "_blank" : undefined, rel: href ? "noopener noreferrer" : undefined, title: href ? p.name : p.name + " · coming soon",
  style: { display: "inline-flex", alignItems: "center", gap: 9, padding: "7px 13px 7px 7px", border: "1px solid " + (href ? (accent || "#C9A961") + "66" : "rgba(232,228,220,0.16)"), background: "rgba(232,228,220,0.05)", color: href ? "#E8E4DC" : "rgba(232,228,220,0.55)", textDecoration: "none", fontFamily: "'Manrope', sans-serif", fontSize: 12.5, fontWeight: 500, whiteSpace: "nowrap" }
}, (() => { const src = window.BrialStore && window.BrialStore.partnerLogo ? window.BrialStore.partnerLogo(p) : ""; return src ? /*#__PURE__*/React.createElement("span", { style: { display: "inline-flex", alignItems: "center", justifyContent: "center", height: 26, minWidth: 26, padding: "0 5px", background: "#fff", borderRadius: 2 } }, /*#__PURE__*/React.createElement("img", { src, alt: "", style: { height: 18, maxWidth: 76, width: "auto", display: "block" } })) : null; })(), p.name, href ? /*#__PURE__*/React.createElement("span", { style: { fontFamily: "serif", fontSize: 15, opacity: 0.8 } }, "\u2197") : /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 9.5, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.7 } }, "Soon"));

// ---------- Buy button: live store link, or "Coming soon" until the founder adds one ----------
const ctaButton = book => {
  const href = primaryLink(book), acc = book.accent || "#C9A961";
  const base = { display: "inline-flex", alignItems: "center", gap: 14, fontFamily: "'Manrope', sans-serif", fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 500, padding: "16px 30px", textDecoration: "none" };
  if (href) return /*#__PURE__*/React.createElement("a", { href, target: "_blank", rel: "noopener noreferrer", style: { ...base, background: acc, color: "#0A1628", boxShadow: `0 18px 40px -18px ${acc}` } }, book.getLabel || "Get the E-Book", /*#__PURE__*/React.createElement("span", { style: { fontFamily: "serif", fontSize: 20 } }, "↗"));
  return /*#__PURE__*/React.createElement("span", { "aria-disabled": "true", style: { ...base, border: `1px solid ${acc}`, color: acc, background: "rgba(201,169,97,0.07)", cursor: "default" } }, /*#__PURE__*/React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: acc, boxShadow: `0 0 0 4px ${acc}33` } }), "Coming soon");
};
// ---------- Extra buttons on a title (e.g. free audio companion pages): book.extras = [{ label, href, icon }] ----------
const extraButtons = book => (Array.isArray(book.extras) ? book.extras : []).filter(x => x && x.href).map((x, i) => {
  const acc = book.accent || "#C9A961"; const internal = x.href.charAt(0) === "/";
  return /*#__PURE__*/React.createElement("a", { key: "ex" + i, href: x.href, target: internal ? undefined : "_blank", rel: internal ? undefined : "noopener noreferrer",
    style: { display: "inline-flex", alignItems: "center", gap: 12, fontFamily: "'Manrope', sans-serif", fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", fontWeight: 500, padding: "15px 26px", textDecoration: "none", border: `1px solid ${acc}`, color: "#E8E4DC", background: `${acc}1F` } },
    /*#__PURE__*/React.createElement("span", { "aria-hidden": "true", style: { fontSize: 17, letterSpacing: 0 } }, x.icon || "\u266A"), x.label || "Open", /*#__PURE__*/React.createElement("span", { style: { fontFamily: "serif", fontSize: 18, letterSpacing: 0 } }, "\u2192"));
});
const ctaRow = book => {
  const ex = extraButtons(book);
  return ex.length ? /*#__PURE__*/React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 } }, ctaButton(book), ...ex) : ctaButton(book);
};
const soonChips = book => {
  const S = window.BrialStore; const parts = S && S.getLibraryPartners ? S.getLibraryPartners().filter(x => x.shown !== false) : [];
  if (!parts.length) return null;
  return /*#__PURE__*/React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 16, maxWidth: 640 } }, /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginRight: 4 } }, "Arriving on"), parts.map((p, i) => partnerChip(p, "", i, book.accent)));
};

// ---------- Flagship title: framed showcase with its companion tool ----------
const FeaturedBook = ({ book }) => {
  const acc = book.accent || "#C9A961", href = primaryLink(book);
  const stats = Array.isArray(book.stats) ? book.stats : [];
  return /*#__PURE__*/React.createElement("section", { "aria-label": "Featured title", style: { position: "relative", margin: "8px 0 18px", padding: 1, background: `linear-gradient(135deg, ${acc}, rgba(201,169,97,0.15) 40%, rgba(201,169,97,0.05) 60%, ${acc}AA)`, boxShadow: `0 40px 90px -40px ${acc}88` } },
    /*#__PURE__*/React.createElement("style", null, "@media (max-width: 860px){.be-feat-grid{grid-template-columns:minmax(0,1fr)!important;gap:28px!important}.be-feat-grid>a{max-width:230px!important;margin:0 auto;transform:none!important}.be-feat-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}.be-feat-grid div[style*=\"grid-template-columns: 1fr 1fr\"]{grid-template-columns:1fr!important}}"),
    /*#__PURE__*/React.createElement("div", { style: { background: "radial-gradient(120% 90% at 0% 0%, #16294A 0%, #0B1A31 55%, #091427 100%)", padding: "clamp(24px, 4vw, 48px)" } },
      /*#__PURE__*/React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 26 } },
        /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#0A1628", background: `linear-gradient(120deg, #EAD9A8, ${acc} 55%, #B08F4C)`, padding: "6px 12px" } }, book.badge || "New"),
        /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: acc, border: `1px solid ${acc}66`, padding: "5px 10px" } }, book.langCode, " \xB7 ", book.lang)),
      /*#__PURE__*/React.createElement("div", { style: { display: "grid", gridTemplateColumns: "280px 1fr", gap: 48, alignItems: "center" }, className: "be-feat-grid" },
        /*#__PURE__*/React.createElement("a", { href: href || undefined, target: href ? "_blank" : undefined, rel: href ? "noopener noreferrer" : undefined, style: { display: "block", position: "relative", width: "100%", maxWidth: 280, aspectRatio: book.coverRatio || "1 / 1.414", overflow: "hidden", boxShadow: "0 40px 70px -30px rgba(0,0,0,0.85), 0 0 0 1px rgba(201,169,97,0.35)", transform: "perspective(1200px) rotateY(-6deg)", transformOrigin: "left center", background: "#0A1628" } },
          book.cover ? /*#__PURE__*/React.createElement("img", { src: book.cover, alt: book.title + " cover", loading: "eager", style: { width: "100%", height: "100%", objectFit: "cover", display: "block" } }) : null,
          /*#__PURE__*/React.createElement("span", { "aria-hidden": "true", style: { position: "absolute", inset: 0, background: "linear-gradient(100deg, rgba(255,255,255,0.10), rgba(255,255,255,0) 30%)" } })),
        /*#__PURE__*/React.createElement("div", null,
          /*#__PURE__*/React.createElement("h2", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(34px, 4.2vw, 56px)", fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.02em", color: "#E8E4DC", margin: 0 } }, book.title),
          /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(19px, 1.8vw, 23px)", fontStyle: "italic", color: acc, marginTop: 8, lineHeight: 1.3 } }, book.subtitle),
          stats.length ? /*#__PURE__*/React.createElement("div", { style: { display: "grid", gridTemplateColumns: `repeat(${Math.min(stats.length, 4)}, minmax(0, 1fr))`, gap: 1, margin: "24px 0 4px", background: "rgba(201,169,97,0.22)", border: "1px solid rgba(201,169,97,0.22)", maxWidth: 640 }, className: "be-feat-stats" }, stats.map((x, i) => /*#__PURE__*/React.createElement("div", { key: i, style: { background: "#0B1A31", padding: "14px 12px", textAlign: "center" } }, /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: 34, lineHeight: 1, color: acc } }, x[0]), /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.62)", marginTop: 6 } }, x[1])))) : null,
          /*#__PURE__*/React.createElement("p", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 15.5, lineHeight: 1.7, fontWeight: 300, color: "rgba(232,228,220,0.78)", margin: "18px 0 0", maxWidth: 640 } }, book.desc),
          /*#__PURE__*/React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px 24px", margin: "20px 0 26px", maxWidth: 640 } }, (book.points || []).map((p, i) => /*#__PURE__*/React.createElement("div", { key: i, style: { display: "flex", gap: 10, alignItems: "baseline" } }, /*#__PURE__*/React.createElement("span", { style: { color: acc, fontFamily: "serif", fontSize: 14, flexShrink: 0 } }, "✦"), /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 13.5, lineHeight: 1.5, color: "rgba(232,228,220,0.82)" } }, p)))),
          ctaRow(book),
          storeLinks(book).length === 0 ? soonChips(book) : storeLinks(book).length > 1 ? /*#__PURE__*/React.createElement("div", { style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 16, maxWidth: 640 } }, /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginRight: 4 } }, "Also on"), storeLinks(book).slice(1).map((x, i) => partnerChip(x.partner, x.url, i, acc))) : null,
          book.supportNote ? /*#__PURE__*/React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginTop: 18, maxWidth: 560 } }, /*#__PURE__*/React.createElement("span", { style: { color: acc, fontSize: 14 } }, "♥"), /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 12.5, lineHeight: 1.5, fontStyle: "italic", color: "rgba(232,228,220,0.62)" } }, book.supportNote)) : null)),
      book.tool && book.tool.url ? /*#__PURE__*/React.createElement("a", { href: book.tool.url, style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 36, padding: "20px 24px", borderTop: "1px solid rgba(201,169,97,0.3)", background: "linear-gradient(90deg, rgba(201,169,97,0.10), rgba(201,169,97,0.02))", textDecoration: "none" } },
        /*#__PURE__*/React.createElement("span", { "aria-hidden": "true", style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, border: `1px solid ${acc}`, color: acc, fontFamily: "'JetBrains Mono', monospace", fontSize: 18, flexShrink: 0 } }, "∑"),
        /*#__PURE__*/React.createElement("div", { style: { flex: "1 1 300px" } },
          /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5, letterSpacing: "0.2em", textTransform: "uppercase", color: acc } }, "Free companion tool \xB7 included with this book"),
          /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: 26, color: "#E8E4DC", lineHeight: 1.15, marginTop: 4 } }, book.tool.label),
          book.tool.desc ? /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 13.5, lineHeight: 1.55, fontWeight: 300, color: "rgba(232,228,220,0.72)", marginTop: 4 } }, book.tool.desc) : null),
        /*#__PURE__*/React.createElement("span", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: "#131A33", background: `linear-gradient(120deg, #EAD9A8, ${acc} 55%, #B08F4C)`, padding: "14px 22px", whiteSpace: "nowrap" } }, "Open the calculator →")) : null));
};
// ---------- The free calculator: a showcase of its own, above the books ----------
const CALC_TABS = ["ACI mix design", "BRE (DoE) mix design", "EN 206 checks", "Moisture correction", "NaOH and silicate activators", "Oxides to molar ratios", "Batch to m\u00B3 and yd\u00B3", "CO\u2082 per m\u00B3"];
const CALC_STEPS = [
  ["Modification factor for the number of tests", ["k = 1.06 for n = 22 (Table 6.1)", "ks = 1.06 \u00D7 3.6 = 3.82 MPa"]],
  ["Equation 6.1", ["f\u2032cr = 35 + 1.34 \u00D7 3.82 = 40.1 MPa"]],
  ["Equation 6.2", ["f\u2032cr = 35 + 2.33 \u00D7 3.82 \u2212 3.5 = 40.4 MPa"]],
  ["Required average strength", ["The larger value governs: f\u2032cr = 40.4 MPa"]]
];
const CalculatorShowcase = () => {
  const h = React.createElement, gold = "#C9A961";
  const mono = { fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.2em", textTransform: "uppercase" };
  return h("section", { "aria-label": "Geopolymer and Concrete Calculator", className: "be-calc", style: { position: "relative", margin: "44px 0 26px", padding: 1, background: "linear-gradient(135deg, #EAD9A8, rgba(201,169,97,0.35) 38%, rgba(201,169,97,0.12) 62%, #C9A961)", boxShadow: "0 44px 90px -44px rgba(201,169,97,0.55)" } },
    h("style", null, ".be-calc-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:clamp(28px,4vw,56px);align-items:center}.be-calc-cta{transition:transform .25s,box-shadow .25s}.be-calc-cta:hover{transform:translateY(-2px);box-shadow:0 26px 54px -20px rgba(201,169,97,.75)}.be-calc-cta:focus-visible,.be-calc-sheet:focus-visible{outline:2px solid #EAD9A8;outline-offset:4px}.be-calc-sheet{transition:transform .35s}.be-calc-sheet:hover{transform:translateY(-3px)}@media (max-width:900px){.be-calc-grid{grid-template-columns:minmax(0,1fr)}.be-calc-sheet{transform:none!important}}@media (prefers-reduced-motion:reduce){.be-calc-cta,.be-calc-sheet{transition:none}}"),
    h("div", { style: { position: "relative", overflow: "hidden", background: "radial-gradient(110% 120% at 100% 0%, #1B3157 0%, #0D1E38 46%, #091427 100%)", padding: "clamp(26px, 4.4vw, 56px)" } },
      // faint drawing grid, as on an engineer's calculation sheet
      h("div", { "aria-hidden": "true", style: { position: "absolute", inset: 0, opacity: 0.5, pointerEvents: "none", backgroundImage: "linear-gradient(rgba(201,169,97,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(201,169,97,0.07) 1px, transparent 1px)", backgroundSize: "28px 28px", WebkitMaskImage: "linear-gradient(100deg, transparent 30%, #000 100%)", maskImage: "linear-gradient(100deg, transparent 30%, #000 100%)" } }),
      h("div", { className: "be-calc-grid", style: { position: "relative" } },
        h("div", null,
          h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 } },
            h("span", { style: { ...mono, fontSize: 11, color: "#0A1628", background: "linear-gradient(120deg, #EAD9A8, #C9A961 55%, #B08F4C)", padding: "6px 12px" } }, "Free to start"),
            h("span", { style: { ...mono, fontSize: 11, color: gold, border: "1px solid rgba(201,169,97,0.4)", padding: "5px 10px" } }, "Works in your browser")),
          h("h2", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(36px, 4.6vw, 60px)", fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.02em", color: "#E8E4DC", margin: "22px 0 0" } }, "Geopolymer & Concrete ", h("em", { style: { fontStyle: "italic", color: gold } }, "Calculator")),
          h("p", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 16, lineHeight: 1.7, fontWeight: 300, color: "rgba(232,228,220,0.78)", margin: "18px 0 0", maxWidth: 520 } }, "Design a concrete mix or a geopolymer activator and see every step of the working. The calculator follows the methods, tables and rounding of our engineering books, so you can check their worked examples or try your own numbers."),
          h("ol", { style: { listStyle: "none", padding: 0, margin: "24px 0 0", display: "flex", flexWrap: "wrap", gap: 8, maxWidth: 540 } }, CALC_TABS.map((t, i) => h("li", { key: t, style: { display: "inline-flex", alignItems: "center", gap: 9, padding: "7px 12px 7px 8px", border: "1px solid rgba(201,169,97,0.28)", background: "rgba(10,22,40,0.45)", fontFamily: "'Manrope', sans-serif", fontSize: 13, color: "rgba(232,228,220,0.88)" } },
            h("span", { "aria-hidden": "true", style: { width: 6, height: 6, background: gold, transform: "rotate(45deg)", flexShrink: 0, marginLeft: 3 } }), t))),
          h("a", { href: "/calculator", className: "be-calc-cta", style: { display: "inline-flex", alignItems: "center", gap: 14, marginTop: 30, padding: "18px 32px", background: "linear-gradient(120deg, #EAD9A8, #C9A961 55%, #B08F4C)", color: "#131A33", textDecoration: "none", fontFamily: "'Manrope', sans-serif", fontSize: 13, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", boxShadow: "0 20px 44px -20px rgba(201,169,97,0.6)" } }, "Open the calculator", h("span", { "aria-hidden": "true", style: { fontFamily: "serif", fontSize: 22, fontWeight: 300 } }, "→")),
          h("div", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 12.5, lineHeight: 1.5, fontStyle: "italic", color: "rgba(232,228,220,0.6)", marginTop: 16 } }, "Ten tools for concrete and geopolymer concrete, in SI and US units.")),
        // a worked result, set out the way the calculator shows it
        h("a", { href: "/calculator", className: "be-calc-sheet", "aria-label": "Open the calculator: example of a required average strength result", style: { display: "block", textDecoration: "none", background: "#0A1730", border: "1px solid rgba(201,169,97,0.35)", boxShadow: "0 40px 70px -34px rgba(0,0,0,0.9), 14px 16px 0 -6px rgba(201,169,97,0.10)", padding: "clamp(18px, 2.4vw, 28px)", transform: "perspective(1400px) rotateY(-4deg)", transformOrigin: "right center" } },
          h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 14, paddingBottom: 16, borderBottom: "1px solid rgba(201,169,97,0.2)" } },
            h("div", null,
              h("div", { style: { ...mono, fontSize: 9.5, letterSpacing: "0.18em", color: "rgba(232,228,220,0.6)" } }, "Required average strength"),
              h("div", { style: { fontFamily: "'Cormorant Garamond', serif", fontSize: "clamp(40px, 4.4vw, 56px)", lineHeight: 1, color: gold, marginTop: 8 } }, "40.4", h("span", { style: { fontSize: "0.42em", marginLeft: 8, color: "#E8E4DC" } }, "MPa"))),
            h("div", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 11, lineHeight: 1.7, color: "rgba(232,228,220,0.62)", textAlign: "right" } }, "f\u2032c = 35 MPa", h("br"), "s = 3.6 MPa", h("br"), "n = 22 tests")),
          h("ol", { style: { listStyle: "none", padding: 0, margin: "16px 0 0", display: "grid", gap: 12 } }, CALC_STEPS.map(([title, lines], i) => h("li", { key: i, style: { display: "grid", gridTemplateColumns: "24px minmax(0, 1fr)", gap: 12 } },
            h("span", { "aria-hidden": "true", style: { display: "inline-flex", alignItems: "center", justifyContent: "center", width: 24, height: 24, borderRadius: "50%", border: "1px solid " + gold, color: gold, fontFamily: "'JetBrains Mono', monospace", fontSize: 11 } }, String(i + 1)),
            h("div", null,
              h("div", { style: { fontFamily: "'Manrope', sans-serif", fontSize: 13.5, fontWeight: 600, color: "#E8E4DC", lineHeight: 1.5 } }, title),
              lines.map((ln, j) => h("div", { key: j, style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, lineHeight: 1.6, color: i === CALC_STEPS.length - 1 ? "#EAD9A8" : "rgba(232,228,220,0.8)", background: "rgba(4,10,22,0.7)", borderLeft: "2px solid rgba(201,169,97,0.55)", padding: "5px 10px", marginTop: 5, overflowWrap: "anywhere" } }, ln)))))),
          h("div", { style: { ...mono, fontSize: 9.5, letterSpacing: "0.16em", color: "rgba(232,228,220,0.5)", marginTop: 16 } }, "Worked example from the calculator")))));
};
// ---------- Real cover image ----------
// A book photographed on a square background fills the whole column; an upright cover keeps its 220px.
const isSquare = book => /^\s*1\s*\/\s*1\s*$/.test(String((book && book.coverRatio) || ""));
const BookCover = ({
  book
}) => /*#__PURE__*/React.createElement("a", {
  href: primaryLink(book),
  target: "_blank",
  rel: "noopener noreferrer",
  style: {
    display: "block",
    position: "relative",
    width: "100%",
    maxWidth: isSquare(book) ? 280 : 220,
    margin: "0 auto",
    aspectRatio: book.coverRatio || "1 / 1.414",
    border: `1px solid ${book.accent || "#C9A961"}55`,
    boxShadow: "0 30px 60px -25px rgba(0,0,0,0.7)",
    overflow: "hidden",
    background: "#0A1628"
  }
}, book.cover ? /*#__PURE__*/React.createElement("img", {
  src: book.cover,
  alt: book.title + " cover",
  loading: "lazy",
  style: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block"
  }
}) : /*#__PURE__*/React.createElement("div", {
  style: {
    width: "100%",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    textAlign: "center",
    background: `linear-gradient(160deg, #142442, #0A1628)`
  }
}, /*#__PURE__*/React.createElement("div", {
  style: {
    fontFamily: "'Cormorant Garamond', serif",
    fontSize: 24,
    color: book.accent || "#C9A961"
  }
}, book.title)));
const EBookSection = ({
  book,
  index
}) => /*#__PURE__*/React.createElement("div", {
  style: {
    display: "grid",
    gridTemplateColumns: "280px 1fr",
    gap: 44,
    padding: "48px 0",
    borderTop: index === 0 ? "none" : "1px solid rgba(201,169,97,0.14)",
    alignItems: "center"
  }
}, /*#__PURE__*/React.createElement(BookCover, {
  book: book
}), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
  style: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 14
  }
}, /*#__PURE__*/React.createElement("span", {
  style: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.2em",
    textTransform: "uppercase",
    color: book.accent,
    border: `1px solid ${book.accent}66`,
    padding: "4px 10px"
  }
}, book.langCode, " \xB7 ", book.lang)), /*#__PURE__*/React.createElement("h2", {
  dir: "auto",
  style: {
    fontFamily: "'Cormorant Garamond', serif",
    fontSize: "clamp(30px, 3.4vw, 44px)",
    fontWeight: 400,
    lineHeight: 1.05,
    letterSpacing: "-0.02em",
    color: "#E8E4DC",
    margin: 0
  }
}, book.title), /*#__PURE__*/React.createElement("div", {
  dir: "auto",
  style: {
    fontFamily: "'Cormorant Garamond', serif",
    fontSize: 22,
    fontStyle: "italic",
    color: book.accent,
    marginTop: 6
  }
}, book.subtitle), /*#__PURE__*/React.createElement("p", {
  dir: "auto",
  style: {
    fontFamily: "'Manrope', sans-serif",
    fontSize: 15.5,
    lineHeight: 1.7,
    fontWeight: 300,
    color: "rgba(232,228,220,0.72)",
    margin: "18px 0 0",
    maxWidth: 640
  }
}, book.desc), /*#__PURE__*/React.createElement("div", {
  dir: book.langCode === "AR" ? "rtl" : undefined,
  style: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "8px 24px",
    margin: "20px 0 26px",
    maxWidth: 640
  }
}, book.points.map((p, i) => /*#__PURE__*/React.createElement("div", {
  key: i,
  style: {
    display: "flex",
    gap: 10,
    alignItems: "baseline"
  }
}, /*#__PURE__*/React.createElement("span", {
  style: {
    color: book.accent,
    fontFamily: "serif",
    fontSize: 14,
    flexShrink: 0
  }
}, "\u2726"), /*#__PURE__*/React.createElement("span", {
  style: {
    fontFamily: "'Manrope', sans-serif",
    fontSize: 13.5,
    lineHeight: 1.5,
    color: "rgba(232,228,220,0.8)"
  }
}, p)))), ctaRow(book), !primaryLink(book) && soonChips(book), storeLinks(book).length > 1 && /*#__PURE__*/React.createElement("div", {
  style: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 16, maxWidth: 640 }
}, /*#__PURE__*/React.createElement("span", {
  style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginRight: 4 }
}, "Also on"), storeLinks(book).slice(1).map((x, i) => partnerChip(x.partner, x.url, i, book.accent))), book.supportNote && /*#__PURE__*/React.createElement("div", {
  style: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    marginTop: 18,
    maxWidth: 560
  }
}, /*#__PURE__*/React.createElement("span", {
  style: {
    color: book.accent,
    fontSize: 14
  }
}, "\u2665"), /*#__PURE__*/React.createElement("span", {
  style: {
    fontFamily: "'Manrope', sans-serif",
    fontSize: 12.5,
    lineHeight: 1.5,
    fontStyle: "italic",
    color: "rgba(232,228,220,0.6)"
  }
}, book.supportNote))));
const EBooksPage = ({
  onExit
}) => {
  const [books, setBooks] = useStateE(() => window.BrialStore?.listEbooks?.() || []);
  const [, setTickE] = useStateE(0);
  useEffectE(() => {
    const h = () => { setBooks(window.BrialStore?.listEbooks?.() || []); setTickE(t => t + 1); };
    window.addEventListener("brial:change", h);
    window.addEventListener("brial:ready", h);
    return () => {
      window.removeEventListener("brial:change", h);
      window.removeEventListener("brial:ready", h);
    };
  }, []);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: "100vh",
      background: "#0A1628",
      color: "#E8E4DC"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      opacity: 0.05,
      pointerEvents: "none",
      backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><g fill='none' stroke='%23C9A961' stroke-width='0.5'><path d='M60 10 L70 40 L100 30 L80 55 L110 60 L80 65 L100 90 L70 80 L60 110 L50 80 L20 90 L40 65 L10 60 L40 55 L20 30 L50 40 Z'/></g></svg>\")"
    }
  }), /*#__PURE__*/React.createElement("header", {
    style: {
      position: "sticky",
      top: 0,
      zIndex: 30,
      background: "rgba(10,22,40,0.85)",
      backdropFilter: "blur(20px) saturate(140%)",
      borderBottom: "1px solid rgba(201,169,97,0.15)",
      padding: "18px clamp(20px, 4vw, 56px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onExit,
    style: {
      background: "transparent",
      border: "1px solid rgba(232,228,220,0.2)",
      color: "rgba(232,228,220,0.7)",
      padding: "8px 14px",
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      letterSpacing: "0.16em",
      textTransform: "uppercase",
      cursor: "pointer"
    }
  }, "\u2190 Public Site"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 14
    }
  }, /*#__PURE__*/React.createElement("svg", {
    width: "28",
    height: "28",
    viewBox: "0 0 36 36"
  }, /*#__PURE__*/React.createElement("g", {
    fill: "none",
    stroke: "#C9A961",
    strokeWidth: "1.2"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M18 3 L20.79 11.26 L28.61 7.39 L24.74 15.21 L33 18 L24.74 20.79 L28.61 28.61 L20.79 24.74 L18 33 L15.21 24.74 L7.39 28.61 L11.26 20.79 L3 18 L11.26 15.21 L7.39 7.39 L15.21 11.26 Z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "18",
    cy: "18",
    r: "4",
    fill: "#C9A961",
    stroke: "none"
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      lineHeight: 1.1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "'Cormorant Garamond', serif",
      fontSize: 18,
      color: "#E8E4DC",
      letterSpacing: "0.02em"
    }
  }, "The Brial Endowment"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      letterSpacing: "0.22em",
      color: "#C9A961",
      marginTop: 2
    }
  }, "THE LIBRARY")))), /*#__PURE__*/React.createElement("main", {
    style: {
      position: "relative",
      maxWidth: 1120,
      margin: "0 auto",
      padding: "60px clamp(20px, 4vw, 56px) 100px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 780,
      marginBottom: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      color: "#C9A961",
      letterSpacing: "0.28em",
      textTransform: "uppercase",
      display: "inline-flex",
      alignItems: "center",
      gap: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      width: 24,
      height: 1,
      background: "#C9A961",
      opacity: 0.6
    }
  }), "The Brial Endowment Library"), /*#__PURE__*/React.createElement("h1", {
    style: {
      fontFamily: "'Cormorant Garamond', serif",
      fontSize: "clamp(42px, 6vw, 76px)",
      fontWeight: 400,
      lineHeight: 1.02,
      letterSpacing: "-0.02em",
      color: "#E8E4DC",
      margin: "20px 0 22px"
    }
  }, "Knowledge that ", /*#__PURE__*/React.createElement("em", {
    style: {
      fontStyle: "italic",
      color: "#C9A961"
    }
  }, "lasts"), "."), /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: "'Manrope', sans-serif",
      fontSize: 17,
      lineHeight: 1.7,
      fontWeight: 300,
      color: "rgba(232,228,220,0.72)",
      margin: 0
    }
  }, "Illustrated engineering references and complete scholarship guides, in English, Bahasa Indonesia and Fran\xE7ais. Every purchase supports the mission of The Brial Endowment."), (() => { const S = window.BrialStore; const parts = S && S.getLibraryPartners ? S.getLibraryPartners().filter(x => x.shown !== false) : []; if (parts.length) return /*#__PURE__*/React.createElement("div", { style: { marginTop: 30 } }, /*#__PURE__*/React.createElement("div", { style: { fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#C9A961", marginBottom: 12 } }, "Find all our books on"), /*#__PURE__*/React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 10 } }, parts.map((x, i) => partnerChip(x, x.link, i)))); const libLink = S?.getPillarLink?.("library") || ""; const libHidden = S?.getPillarLinkHidden?.("library") || false; return libLink && !libHidden ? /*#__PURE__*/React.createElement("a", { href: libLink, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-flex", alignItems: "center", gap: 12, marginTop: 30, padding: "16px 30px", background: "linear-gradient(120deg, #EAD9A8, #C9A961 55%, #B08F4C)", color: "#131A33", textDecoration: "none", fontFamily: "'Manrope', sans-serif", fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "View all books in our library \u2197") : null; })()), /*#__PURE__*/React.createElement(CalculatorShowcase, null), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 30
    }
  }, books.map((b, i) => b.featured ? /*#__PURE__*/React.createElement(FeaturedBook, {
    key: b.id || i,
    book: b
  }) : /*#__PURE__*/React.createElement(EBookSection, {
    key: b.id || i,
    book: b,
    index: books[i - 1] && books[i - 1].featured ? 0 : i
  })))), /*#__PURE__*/React.createElement("footer", {
    style: {
      background: "#060E1C",
      padding: "40px clamp(20px, 4vw, 56px)",
      borderTop: "1px solid rgba(201,169,97,0.15)",
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: 11,
      color: "rgba(232,228,220,0.66)",
      letterSpacing: "0.18em",
      textTransform: "uppercase"
    }
  }, "\xA9 MMXXVI \xB7 The Brial Endowment \xB7 brialendowment.org"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontFamily: "'Manrope', sans-serif",
      fontSize: 12,
      fontWeight: 300,
      lineHeight: 1.7,
      color: "rgba(232,228,220,0.55)",
      maxWidth: 640,
      margin: "14px auto 0"
    }
  }, "As an Amazon Associate, The Brial Endowment earns from qualifying purchases.")));
};
window.EBooksPage = EBooksPage;
})();