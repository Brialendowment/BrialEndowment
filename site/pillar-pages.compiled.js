// ============================================================
// PILLAR PAGES — Houses of Worship & Clean Water public pages
// Same visual language as FoodLandPage. Content founder-managed:
//   Worship: BrialStore.getWorship() + getPillarUnits("Houses of Worship")
//   Water:   BrialStore.getWater()   + getPillarUnits("Clean Water")
// Partner CTA gated by getPillarLink(key) + getPillarLinkHidden(key).
// ============================================================
(function () {
  const h = React.createElement;
  const { useState, useEffect } = React;

  const GOLD = "#C9A961", NAVY = "#0A1628", CREAM = "#E8E4DC";
  const mono = "'JetBrains Mono', monospace";
  const serif = "'Cormorant Garamond', serif";
  const sans = "'Manrope', sans-serif";

  const Seal = ({ size = 30 }) => h("svg", { width: size, height: size, viewBox: "0 0 36 36" },
    h("g", { fill: "none", stroke: GOLD, strokeWidth: "1.2" },
      h("path", { d: "M18 3 L20.79 11.26 L28.61 7.39 L24.74 15.21 L33 18 L24.74 20.79 L28.61 28.61 L20.79 24.74 L18 33 L15.21 24.74 L7.39 28.61 L11.26 20.79 L3 18 L11.26 15.21 L7.39 7.39 L15.21 11.26 Z" }),
      h("circle", { cx: "18", cy: "18", r: "4", fill: GOLD, stroke: "none" })));

  const usePillar = (getContent, linkKey, pillarName) => {
    const read = () => ({
      content: window.BrialStore && window.BrialStore[getContent] ? window.BrialStore[getContent]() : null,
      link: window.BrialStore && window.BrialStore.getPillarLink ? window.BrialStore.getPillarLink(linkKey) : "",
      hidden: window.BrialStore && window.BrialStore.getPillarLinkHidden ? window.BrialStore.getPillarLinkHidden(linkKey) : false,
      units: window.BrialStore && window.BrialStore.getPillarUnits ? window.BrialStore.getPillarUnits(pillarName) : 0
    });
    const [st, setSt] = useState(read);
    useEffect(() => {
      const f = () => setSt(read());
      window.addEventListener("brial:change", f);
      window.addEventListener("brial:ready", f);
      return () => { window.removeEventListener("brial:change", f); window.removeEventListener("brial:ready", f); };
    }, []);
    return st;
  };

  const fmtDate = s => {
    if (!s) return "";
    const d = new Date(String(s).length === 7 ? s + "-01" : s);
    if (isNaN(d)) return String(s).toUpperCase();
    const opts = String(s).length === 7 ? { month: "long", year: "numeric" } : { day: "2-digit", month: "long", year: "numeric" };
    return d.toLocaleDateString("en-GB", opts).toUpperCase();
  };

  // Shared page skeleton — foodland's structure, personalized per pillar
  // Premium programme journal — shared by all pillar pages (window.BrialStories)
  const ShareBtn = ({ url }) => {
    const [done, setDone] = useState(false);
    const go = () => {
      const fin = () => { setDone(true); setTimeout(() => setDone(false), 2400); };
      if (navigator.share) { navigator.share({ url }).then(fin).catch(() => {}); }
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fin).catch(fin);
    };
    return h("button", { onClick: go, title: url, style: { background: "none", border: "none", padding: "10px 0", minHeight: 40, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8, fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: done ? "#86E5A7" : "rgba(232,228,220,0.72)" } }, done ? "Link copied \u2713" : "Share \u2197");
  };

  // Deep links: #/<pillar>/<n> scrolls to programme entry n and rings it gold
  const BrialDeepScroll = key => {
    const m = (location.hash || "").match(/^#\/([a-z]+)\/(\d+)/);
    if (!m || m[1] !== key) return;
    const id = "prog-" + key + "-" + m[2];
    let tries = 0;
    const go = () => {
      const el = document.getElementById(id);
      if (el) {
        const y = el.getBoundingClientRect().top + (window.scrollY || 0) - 84;
        window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
        el.style.outline = "1px solid rgba(201,169,97,0.55)";
        el.style.outlineOffset = "6px";
        setTimeout(() => { el.style.outline = "none"; }, 3200);
      } else if (++tries < 12) setTimeout(go, 250);
    };
    setTimeout(go, 350);
  };
  window.BrialDeepScroll = BrialDeepScroll;

  const Stories = ({ articles, title, eyebrow, shareKey }) => {
    const list = (articles || []).filter(a => a && (a.title || a.body) && !a.draft);
    if (!list.length) return null;
    return h("div", { style: { background: "rgba(232,228,220,0.02)", borderTop: "1px solid rgba(201,169,97,0.14)", borderBottom: "1px solid rgba(201,169,97,0.14)", padding: "clamp(60px, 8vw, 100px) clamp(20px, 4vw, 56px)" } },
      h("div", { style: { maxWidth: 1160, margin: "0 auto" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "end", gap: 20, flexWrap: "wrap" } },
          h("div", null,
            h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, eyebrow || "§ Programme journal"),
            h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 4vw, 48px)", margin: "18px 0 0", color: CREAM } }, title)),
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)", textTransform: "uppercase" } }, fmtNum(list.length) + " programme" + (list.length === 1 ? "" : "s") + " · and growing")),
        h("div", { style: { display: "flex", flexDirection: "column", gap: "clamp(26px, 4vw, 40px)", marginTop: 50 } },
          list.map((a, i) => {
            const img = a.photo && (a.photo.url || a.photo.path) ? (a.photo.url || (window.brialSupabase ? window.brialSupabase.publicUrl(a.photo.path) : "")) : null;
            const rev = i % 2 === 1;
            return h("article", { key: a.id || i, id: shareKey ? "prog-" + shareKey + "-" + (i + 1) : undefined, className: "b-story", style: { display: "grid", gridTemplateColumns: img ? (rev ? "minmax(0, 1.05fr) minmax(0, 0.95fr)" : "minmax(0, 0.95fr) minmax(0, 1.05fr)") : "1fr", background: "rgba(20,36,66,0.45)", border: "1px solid rgba(201,169,97,0.22)" } },
              img ? h("div", { className: "b-story-photo", style: { position: "relative", minHeight: 300, order: rev ? 2 : 0 } },
                h("img", { src: img, alt: a.title || "Programme photograph", loading: "lazy", style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" } })) : null,
              h("div", { style: { padding: "clamp(28px, 4vw, 46px)", display: "flex", flexDirection: "column", order: 1, minWidth: 0 } },
                h("div", { style: { display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" } },
                  h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", color: GOLD } }, "No. " + String(i + 1).padStart(2, "0")),
                  h("span", { style: { width: 26, height: 1, background: "rgba(201,169,97,0.5)", display: "inline-block" } }),
                  h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)" } }, fmtDate(a.date))),
                h("h3", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(26px, 3vw, 36px)", lineHeight: 1.12, margin: "16px 0 0", color: CREAM } }, a.title),
                a.partner ? h("div", { style: { display: "inline-flex", alignItems: "center", gap: 10, marginTop: 16, padding: "8px 14px", alignSelf: "flex-start", maxWidth: "100%", background: "rgba(232,228,220,0.05)", border: "1px solid rgba(201,169,97,0.28)" } },
                  h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", color: "rgba(232,228,220,0.66)", textTransform: "uppercase" } }, "With"),
                  h("span", { style: { fontFamily: sans, fontSize: 12.5, fontWeight: 500, color: "#F2EEE4" } }, a.partner)) : null,
                h("p", { style: { fontFamily: sans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", margin: "16px 0 0", maxWidth: 560, textWrap: "pretty" } }, a.body),
                h("div", { style: { display: "flex", alignItems: "center", gap: 24, marginTop: "auto", paddingTop: 24, flexWrap: "wrap" } },
                  a.link ? h("a", { href: a.link, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-flex", alignItems: "center", gap: 10, fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: GOLD, textDecoration: "none" } }, "Programme updates \u2197") : null,
                  shareKey ? h(ShareBtn, { url: "https://brialendowment.org/#/" + shareKey + "/" + (i + 1) }) : null)));
          }))));
  };

  // Founder-chosen pillar name (Founder Portal → rename); "" when unchanged
  const renamed = key => {
    const S = window.BrialStore;
    if (!S || !S.getPillarName || !S.isRenamablePillar || !S.isRenamablePillar(key)) return "";
    const nm = S.getPillarName(key), def = (S.PILLAR_DEFAULT_NAMES || {})[key];
    return nm && nm !== def ? nm : "";
  };
  // Founder-chosen Indonesian word for a pillar; "" when unchanged
  const resubbed = key => {
    const S = window.BrialStore;
    if (!S || !S.getPillarSub || !S.PILLAR_DEFAULT_SUBS) return "";
    const v = S.getPillarSub(key);
    return v && v !== S.PILLAR_DEFAULT_SUBS[key] ? v : "";
  };
  const PillarPage = ({ onExit, onDonate, cfg: cfgIn }) => {
    const sb = resubbed(cfgIn.shareKey);
    const cfg0 = sb && typeof cfgIn.eyebrow === "string" ? { ...cfgIn, eyebrow: cfgIn.eyebrow.replace(/\u00b7 [^\u00b7]+$/, "\u00b7 " + sb) } : cfgIn;
    const nm = renamed(cfg0.shareKey), def = nm ? window.BrialStore.PILLAR_DEFAULT_NAMES[cfg0.shareKey] : "";
    const cfg = nm ? { ...cfg0, topTag: "PILLAR \u00b7 " + nm.toUpperCase(), title: cfg0.title === def ? nm : cfg0.title,
      partnerStrip: typeof cfg0.partnerStrip === "string" ? cfg0.partnerStrip.replace(def.toUpperCase(), nm.toUpperCase()) : cfg0.partnerStrip } : cfg0;
    useEffect(() => { window.scrollTo(0, 0); if (cfg.shareKey) BrialDeepScroll(cfg.shareKey); }, []);
    const articles = (cfg.articles || []).filter(a => a && (a.title || a.body));
    return h("div", { style: { minHeight: "100vh", background: NAVY, color: CREAM, fontFamily: sans, animation: "fadeIn 0.5s ease both" }, "data-screen-label": cfg.screenLabel },
      h("div", { style: { position: "sticky", top: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "16px clamp(20px, 4vw, 56px)", background: "rgba(10,22,40,0.88)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", borderBottom: "1px solid rgba(201,169,97,0.15)" } },
        h("button", { onClick: onExit, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.25)", color: "rgba(232,228,220,0.8)", padding: "9px 16px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", minHeight: 40, flexShrink: 0 }, "aria-label": "Return to the Endowment" }, "\u2190", h("span", { className: "b-hide-sm" }, " Return to the Endowment")),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h(Seal, { size: 26 }),
          h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.2em", color: "rgba(232,228,220,0.7)" } }, cfg.topTag))),

      h("div", { style: { padding: "clamp(60px, 9vw, 110px) clamp(20px, 4vw, 56px) clamp(50px, 7vw, 80px)", maxWidth: 1280, margin: "0 auto" } },
        h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, cfg.eyebrow),
        h("h1", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(52px, 8vw, 108px)", lineHeight: 0.98, letterSpacing: "-0.02em", margin: "26px 0 0", maxWidth: 900 } }, cfg.title + "."),
        h("p", { style: { fontFamily: serif, fontStyle: "italic", fontSize: "clamp(20px, 2.4vw, 28px)", color: "rgba(232,228,220,0.75)", margin: "26px 0 0", maxWidth: 640, lineHeight: 1.45 } }, cfg.tagline),
        cfg.lockup ? h("div", { style: { display: "inline-flex", alignItems: "center", gap: 18, marginTop: 44, padding: "16px 22px", background: "rgba(232,228,220,0.06)", border: "1px solid rgba(201,169,97,0.3)", flexWrap: "wrap" } },
          h("span", { style: { fontFamily: serif, fontSize: 17, fontStyle: "italic", color: GOLD } }, "The Brial Endowment"),
          h("span", { style: { color: "rgba(232,228,220,0.66)", fontSize: 16 } }, "\u00d7"),
          cfg.lockup.logo ? h("img", { src: cfg.lockup.logo, alt: cfg.lockup.name, style: { height: 52, width: "auto", display: "block", borderRadius: 2, background: cfg.lockup.logoBg || "transparent", padding: cfg.lockup.logoBg ? 5 : 0 } }) : null,
          h("span", { style: { fontFamily: sans, fontSize: 12, fontWeight: 500, color: "rgba(232,228,220,0.85)", lineHeight: 1.5 } }, cfg.lockup.name, h("br", null), h("span", { style: { color: "rgba(232,228,220,0.66)", fontWeight: 300 } }, cfg.lockup.sub))) : null),

      h("div", { style: { background: CREAM, color: NAVY, padding: "clamp(56px, 8vw, 90px) clamp(20px, 4vw, 56px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "clamp(30px, 5vw, 70px)", alignItems: "center" } },
          ...(cfg.stats || [{ label: cfg.statLabel, value: cfg.statValue, unit: cfg.statUnit }]).map((st, si) => {
            const v = String(st.value);
            const fs = v.length <= 3 ? "clamp(90px, 12vw, 150px)" : v.length <= 5 ? "clamp(72px, 9vw, 120px)" : "clamp(54px, 7vw, 96px)";
            return h("div", { key: "st" + si, style: { minWidth: 0 } },
              h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(10,22,40,0.72)" } }, st.label),
              h("div", { style: { fontFamily: serif, fontSize: fs, lineHeight: 0.9, marginTop: 10, color: NAVY, overflowWrap: "anywhere" } }, v),
              h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.24em", textTransform: "uppercase", color: "#6B5D32", marginTop: 12 } }, st.unit));
          }),
          h("div", null,
            h("div", { style: { width: 44, height: 1, background: "#8B7A4A", marginBottom: 22 } }),
            h("div", { style: { fontFamily: serif, fontSize: "clamp(22px, 2.6vw, 30px)", fontStyle: "italic", lineHeight: 1.4, color: "rgba(10,22,40,0.85)" } }, cfg.location),
            h("div", { style: { fontFamily: sans, fontSize: 13.5, fontWeight: 300, lineHeight: 1.7, color: "rgba(10,22,40,0.65)", marginTop: 18, maxWidth: 460 } }, cfg.locationNote)))),

      h("div", { style: { padding: "clamp(70px, 9vw, 110px) clamp(20px, 4vw, 56px)" } },
        h("div", { style: { maxWidth: 900, margin: "0 auto", textAlign: "center" } },
          h(Seal, { size: 34 }),
          h("blockquote", { style: { fontFamily: serif, fontStyle: "italic", fontWeight: 300, fontSize: "clamp(24px, 3.2vw, 38px)", lineHeight: 1.5, color: CREAM, margin: "34px 0 0" } }, ...cfg.quote),
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 30 } }, cfg.quoteAttr))),

      h("div", { style: { padding: "0 clamp(20px, 4vw, 56px) clamp(70px, 9vw, 100px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, "\u00a7 How the programme works"),
          h("p", { style: { fontFamily: sans, fontSize: 15, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", maxWidth: 720, margin: "22px 0 0", textWrap: "pretty" } }, cfg.intro),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginTop: 44 } },
            cfg.steps.map(f => h("div", { key: f.n, style: { border: "1px solid rgba(201,169,97,0.22)", background: "rgba(232,228,220,0.04)", padding: "26px 24px" } },
              h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.14em" } }, f.n),
              h("div", { style: { fontFamily: serif, fontSize: 23, marginTop: 12 } }, f.t),
              h("div", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.65)", marginTop: 10 } }, f.d)))))),

      h(Stories, { articles: articles, title: cfg.notesTitle, shareKey: cfg.shareKey }),

      h("div", { style: { padding: "clamp(70px, 10vw, 120px) clamp(20px, 4vw, 56px)", textAlign: "center" } },
        h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, cfg.ctaEyebrow),
        h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 4.4vw, 52px)", margin: "20px 0 0", lineHeight: 1.1 } },
          cfg.ctaLine1, h("br", null), h("em", { style: { fontStyle: "italic" } }, cfg.ctaLine2)),
        h("div", { style: { display: "flex", justifyContent: "center", gap: 20, marginTop: 44, flexWrap: "wrap" } },
          cfg.showPartner ? h("button", { onClick: () => window.open(cfg.link, "_blank", "noopener,noreferrer"), style: { background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", border: "none", padding: "17px 34px", cursor: "pointer", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Learn more about our partner \u2197") : null,
          onDonate ? h("button", { onClick: onDonate, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "17px 34px", cursor: "pointer", fontFamily: sans, fontSize: 12.5, fontWeight: 500, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Make a bequest") : null),
        cfg.showPartner && cfg.partnerStrip ? h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", color: "rgba(232,228,220,0.66)", marginTop: 26 } }, cfg.partnerStrip) : null),

      h("div", { style: { borderTop: "1px solid rgba(201,169,97,0.2)", padding: "26px clamp(20px, 4vw, 56px)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" } },
        h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)" } }, "\u00a9 MMXXVI \u00b7 THE BRIAL ENDOWMENT"),
        h("span", { style: { fontFamily: serif, fontStyle: "italic", fontSize: 14, color: "rgba(232,228,220,0.66)" } }, cfg.proverb)));
  };

  const WorshipPage = ({ onExit, onDonate }) => {
    const { content, link, hidden, units } = usePillar("getWorship", "worship", "Houses of Worship");
    if (!content) return null;
    const mosques = units > 0 ? units : (Number(content.mosques) || 0);
    return h(PillarPage, { onExit, onDonate, cfg: {
      screenLabel: "Houses of Worship · Programme",
      shareKey: "worship",
      topTag: "PILLAR \u00b7 HOUSES OF WORSHIP",
      eyebrow: "\u00a7 The Second Pillar \u00b7 Masjid",
      title: content.programme || "Houses of Worship",
      tagline: "Mosques raised as waqf, owned by no one, serving everyone, enduring beyond their builders.",
      lockup: { logo: (window.BRIAL_LOGOS || {}).minang, logoBg: "#F4F1E9", name: "Minang Bandung Foundation", sub: "builder \u00b7 amal jariyah \u00b7 Bandung" },
      statLabel: "Raised together",
      statValue: mosques,
      statUnit: "Mosques \u00b7 built as waqf",
      location: content.location || "Bandung \u00b7 West Java, Indonesia",
      locationNote: (content.partnerLine || "In partnership with Minang Bandung Foundation") + " every build documented from land to minaret, then opened for prayer in perpetuity.",
      quote: ["\u201cWhoever builds a mosque for Allah, ", h("em", { key: 1, style: { color: GOLD } }, "Allah will build for him a house like it in Paradise"), ".\u201d"],
      quoteAttr: "Hadith \u00b7 Sahih al-Bukhari 450 \u00b7 Sahih Muslim 533",
      intro: content.intro,
      steps: [
        { n: "01", t: "Land & niyyah", d: "A site is secured with the community it will serve: titled, permitted, and dedicated before the first stone." },
        { n: "02", t: "Raising the walls", d: "The partner foundation builds; each milestone is documented and reported back to the endowment." },
        { n: "03", t: "Opened as waqf", d: "The finished mosque is handed to its congregation, endowed in perpetuity, never bought or sold." }
      ],
      notesTitle: "Word from the site.",
      articles: content.articles,
      ctaEyebrow: "Walk the site",
      ctaLine1: "Meet the people",
      ctaLine2: "who build with us.",
      showPartner: !!link && !hidden,
      link,
      partnerStrip: "MINANG BANDUNG FOUNDATION \u00b7 AMAL JARIYAH \u00b7 PEMBANGUNAN MASJID",
      proverb: "They built so we may pray; we build so they may pray."
    }});
  };

  const WaterPage = ({ onExit, onDonate }) => {
    const { content, link, hidden, units } = usePillar("getWater", "water", "Clean Water");
    if (!content) return null;
    const wells = units > 0 ? units : (Number(content.trees) || Number(content.wells) || 0);
    return h(PillarPage, { onExit, onDonate, cfg: {
      screenLabel: "Clean Water · Programme",
      shareKey: "water",
      topTag: "PILLAR \u00b7 CLEAN WATER",
      eyebrow: "\u00a7 The Fifth Pillar \u00b7 Sumur",
      title: content.programme || "Clean Water",
      tagline: "Clean water, close to home: wells and springs that change a village for generations.",
      lockup: content.partnerLine ? { logo: null, name: content.partnerLine, sub: "water partner" } : null,
      statLabel: "Flowing today",
      statValue: wells,
      statUnit: "Wells \u00b7 in service",
      location: content.location || "Sites announced as each build begins.",
      locationNote: (content.partnerLine || "Built with local partners") + " every point surveyed with the village it serves, and maintained so the water keeps flowing.",
      quote: ["\u201cThe best charity is ", h("em", { key: 1, style: { color: GOLD } }, "giving water to drink"), ".\u201d"],
      quoteAttr: "Hadith \u00b7 Sunan Abi Dawud 1681 \u00b7 an-Nasa'i",
      intro: content.intro,
      steps: [
        { n: "01", t: "Survey", d: "The need is mapped with the village: groundwater, distance walked, and who the point will serve." },
        { n: "02", t: "Build", d: "Borehole, hand pump or spring protection, built with local partners, documented from first dig to first draw." },
        { n: "03", t: "Maintain", d: "Local stewards keep it flowing: spares, repairs and care, so the gift outlasts its givers." }
      ],
      notesTitle: "Word from the wells.",
      articles: content.articles,
      ctaEyebrow: "Follow the water",
      ctaLine1: "Meet the people",
      ctaLine2: "who bring it home.",
      showPartner: !!link && !hidden,
      link,
      partnerStrip: (content.partnerLine || "CLEAN WATER \u00b7 BUILT WITH LOCAL PARTNERS").toUpperCase(),
      proverb: "They dug so we may drink; we dig so they may drink."
    }});
  };

  // ---- Generic pillar pages (Hospitals, Schools, Livestock, Infrastructure) ----
  const GENERIC_PAGES = {
    hospitals: {
      pillarName: "Hospitals", topTag: "PILLAR \u00b7 HOSPITALS", eyebrow: "\u00a7 The Pillar of Healing \u00b7 Rumah Sakit",
      tagline: "Care for those who cannot afford to be sick: clinics funded from the corpus, free at the point of need.",
      statLabel: "Care today", statUnit: "Clinics & wards \u00b7 in service",
      locFallback: "Sites announced as each build begins.", locTail: " every clinic assessed with local health workers, built to last, and open free at the point of need.",
      quote: ["\u201cThere is no disease that Allah has sent down, except that ", h("em", { key: 1, style: { color: GOLD } }, "He has also sent down its cure"), ".\u201d"],
      quoteAttr: "Hadith \u00b7 Sahih al-Bukhari 5678",
      steps: [
        { n: "01", t: "Assess", d: "Mapped with local health workers, where illness costs families the most, before a single brick is laid." },
        { n: "02", t: "Build & equip", d: "Clinic and ward raised with the partner, documented from foundation to first patient." },
        { n: "03", t: "Heal freely", d: "Open to all, free at the point of need, funded by the corpus so care never depends on a bill." }
      ],
      notesTitle: "Word from the wards.", ctaEyebrow: "Walk the wards", ctaLine1: "Meet the people", ctaLine2: "who heal with us.",
      stripFallback: "HOSPITALS \u00b7 BUILT WITH LOCAL HEALTH PARTNERS",
      proverb: "They healed so we may stand; we build so others may heal."
    },
    schools: {
      pillarName: "Schools", topTag: "PILLAR \u00b7 SCHOOLS", eyebrow: "\u00a7 The Pillar of Knowledge \u00b7 Sekolah",
      tagline: "Classrooms raised where distance decides who learns, built once, teaching for generations.",
      statLabel: "In session today", statUnit: "Schools \u00b7 classrooms raised",
      locFallback: "Sites announced as each build begins.", locTail: " every school grounded where children walk farthest, raised and staffed to teach well.",
      quote: ["\u201cSeeking knowledge is ", h("em", { key: 1, style: { color: GOLD } }, "an obligation upon every Muslim"), ".\u201d"],
      quoteAttr: "Hadith \u00b7 Sunan Ibn Majah 224",
      steps: [
        { n: "01", t: "Ground", d: "A site is chosen where children walk farthest, secured with the village the school will serve." },
        { n: "02", t: "Raise & staff", d: "Classrooms built and teachers placed with local partners, documented from first stone to first lesson." },
        { n: "03", t: "Teach forever", d: "Held as an endowed school: fees never decide who sits in its classrooms." }
      ],
      notesTitle: "Word from the classrooms.", ctaEyebrow: "Visit the classrooms", ctaLine1: "Meet the children", ctaLine2: "who learn with us.",
      stripFallback: "SCHOOLS \u00b7 BUILT WITH LOCAL PARTNERS",
      proverb: "They taught so we may read; we build so they may learn."
    },
    livestock: {
      pillarName: "Livestock & Enterprise", topTag: "PILLAR \u00b7 LIVESTOCK & ENTERPRISE", eyebrow: "\u00a7 The Pillar of Enterprise \u00b7 Ternak",
      tagline: "Productive capital in family hands: herds and enterprise that feed, earn, and fund the gift again.",
      statLabel: "Working today", statUnit: "Herds & ventures \u00b7 productive",
      locFallback: "Placements announced as each begins.", locTail: " every placement chosen with the family who will tend it, and documented season by season.",
      quote: ["\u201cIt is better for one of you to take a rope and ", h("em", { key: 1, style: { color: GOLD } }, "carry firewood on his back"), " than to beg from people.\u201d"],
      quoteAttr: "Hadith \u00b7 Sahih al-Bukhari 1471",
      steps: [
        { n: "01", t: "Place", d: "Herds, tools or stock placed with a family as productive capital, chosen with those who will tend it." },
        { n: "02", t: "Tend", d: "The family raises and works the asset, supported and documented through the hard seasons." },
        { n: "03", t: "Multiply", d: "Offspring and profits stay with the family: the gift renews itself and funds the next placement." }
      ],
      notesTitle: "Word from the paddocks.", ctaEyebrow: "Meet the herds", ctaLine1: "Meet the families", ctaLine2: "who tend the gift.",
      stripFallback: "LIVESTOCK & ENTERPRISE \u00b7 PRODUCTIVE CAPITAL, FAMILY HANDS",
      proverb: "They kept so we may eat; we place so they may keep."
    },
    infra: {
      pillarName: "Sustainable Infrastructure", topTag: "PILLAR \u00b7 INFRASTRUCTURE", eyebrow: "\u00a7 The Pillar of Foundations \u00b7 Prasarana",
      tagline: "Bridges, power and public works, the quiet foundations that let a community stand on its own.",
      statLabel: "Standing today", statUnit: "Public works \u00b7 in service",
      locFallback: "Works announced as each survey begins.", locTail: " every work surveyed with the community that will use it, built to endure.",
      quote: ["\u201cAmong what reaches a believer after death: ", h("em", { key: 1, style: { color: GOLD } }, "a canal he dug, a well he sank"), ", and a mosque he built.\u201d"],
      quoteAttr: "Hadith \u00b7 Sunan Ibn Majah 242",
      steps: [
        { n: "01", t: "Survey", d: "Every work is mapped with the community that will use it, need first, monument never." },
        { n: "02", t: "Build", d: "Bridges, water-ways and power raised with local partners, documented from first survey to first crossing." },
        { n: "03", t: "Endure", d: "Maintained by local stewards, built once, serving for generations." }
      ],
      notesTitle: "Word from the works.", ctaEyebrow: "Walk the works", ctaLine1: "Meet the people", ctaLine2: "who build to endure.",
      stripFallback: "SUSTAINABLE INFRASTRUCTURE \u00b7 BUILT WITH LOCAL PARTNERS",
      proverb: "They laid so we may cross; we lay so they may rise."
    }
  };
  const makeGenericPage = key => {
    const g = GENERIC_PAGES[key];
    return ({ onExit, onDonate }) => {
      const read = () => ({
        content: window.BrialStore && window.BrialStore.getPillarContent ? window.BrialStore.getPillarContent(key) : null,
        link: window.BrialStore && window.BrialStore.getPillarLink ? window.BrialStore.getPillarLink(key) : "",
        hidden: window.BrialStore && window.BrialStore.getPillarLinkHidden ? window.BrialStore.getPillarLinkHidden(key) : false,
        units: window.BrialStore && window.BrialStore.getPillarUnits ? window.BrialStore.getPillarUnits(g.pillarName) : 0
      });
      const [st, setSt] = useState(read);
      useEffect(() => {
        const f = () => setSt(read());
        window.addEventListener("brial:change", f);
        window.addEventListener("brial:ready", f);
        return () => { window.removeEventListener("brial:change", f); window.removeEventListener("brial:ready", f); };
      }, []);
      const c = st.content;
      if (!c) return null;
      const units = st.units > 0 ? st.units : Number(c.units) || 0;
      return h(PillarPage, { onExit, onDonate, cfg: {
        screenLabel: g.pillarName + " Programme",
        shareKey: key, topTag: g.topTag, eyebrow: g.eyebrow,
        title: c.programme || g.pillarName, tagline: g.tagline,
        lockup: c.partnerLine ? { logo: null, name: c.partnerLine, sub: "programme partner" } : null,
        statLabel: g.statLabel, statValue: units, statUnit: g.statUnit,
        location: c.location || g.locFallback,
        locationNote: (c.partnerLine || "Built with local partners") + g.locTail,
        quote: g.quote, quoteAttr: g.quoteAttr, intro: c.intro, steps: g.steps,
        notesTitle: g.notesTitle, articles: c.articles,
        ctaEyebrow: g.ctaEyebrow, ctaLine1: g.ctaLine1, ctaLine2: g.ctaLine2,
        showPartner: !!st.link && !st.hidden, link: st.link,
        partnerStrip: (c.partnerLine || g.stripFallback).toUpperCase(),
        proverb: g.proverb
      }});
    };
  };
  const HospitalsPage = makeGenericPage("hospitals");
  const SchoolsPage = makeGenericPage("schools");
  const LivestockPage = makeGenericPage("livestock");
  const InfraPage = makeGenericPage("infra");

  // ---- Food: staple food shared with people in need ----
  // Counts: BrialStore.getFoodClothingCounts() (kilograms of food per year: rough totals plus
  // distributions recorded one by one). Days of giving: pillar grants labelled "Food & Clothing"
  // (the pillar's data label, kept so old records stay linked). Recipients are never named or
  // photographed on this page.
  const fmtNum = n => (Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 1 });
  const FoodClothingPage = ({ onExit, onDonate }) => {
    const read = () => {
      const S = window.BrialStore;
      return {
        c: S && S.getPillarContent ? S.getPillarContent("foodclothing") : null,
        n: S && S.getFoodClothingCounts ? S.getFoodClothingCounts() : { kg: 0, byYear: {}, years: [], since: "" },
        days: S && S.getPillarGrants ? S.getPillarGrants().filter(g => g && g.pillar === "Food & Clothing" && !g.archived && (Number(g.kg) > 0 || Number(g.amount) > 0)) : [],
        link: S && S.getPillarLink ? S.getPillarLink("foodclothing") : "",
        hidden: S && S.getPillarLinkHidden ? S.getPillarLinkHidden("foodclothing") : false
      };
    };
    const [st, setSt] = useState(read);
    useEffect(() => {
      const f = () => setSt(read());
      window.addEventListener("brial:change", f);
      window.addEventListener("brial:ready", f);
      return () => { window.removeEventListener("brial:change", f); window.removeEventListener("brial:ready", f); };
    }, []);
    useEffect(() => { window.scrollTo(0, 0); BrialDeepScroll("foodclothing"); }, []);
    const c = st.c;
    if (!c) return null;
    const S = window.BrialStore;
    const name = c.programme && c.programme !== "Food & Clothing" ? c.programme : (renamed("foodclothing") || "Food");
    const tag = (renamed("foodclothing") || "Food").toUpperCase();
    const sub = (S && S.getPillarSub ? S.getPillarSub("foodclothing") : "") || "Pangan";
    const kg = Number(st.n.kg) || 0;
    const since = st.n.since || String(new Date().getFullYear());
    const years = (st.n.years || []).slice().sort();
    const maxKg = Math.max(1, ...years.map(y => Number((st.n.byYear[y] || {}).kg) || 0));
    const days = st.days.slice().sort((x, y) => new Date(y.date || 0) - new Date(x.date || 0));
    const link = !st.hidden && /^https?:\/\//i.test(String(st.link || "").trim()) ? String(st.link).trim() : "";
    const pad = "clamp(20px, 4vw, 56px)";
    const IC = window.BrialPillarIcons;
    const ic = (id, size) => (IC ? IC.render(id, { size: size || 40, strokeWidth: 1.6 }) : null);
    const eyebrow = t => h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, t);
    const h2 = t => h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(32px, 4.4vw, 54px)", lineHeight: 1.08, margin: "18px 0 0", color: CREAM } }, t);
    const goLedger = () => { try { history.pushState({ brialView: "proof" }, "", "/proof"); window.dispatchEvent(new PopStateEvent("popstate", { state: { brialView: "proof" } })); } catch (e) { location.href = "/proof"; } };
    const staples = [
      { i: "sack", t: "Rice", d: "The heart of most tables we sit at. Bought in 5 and 10 kg sacks so a family can cook for days." },
      { i: "wheat", t: "Flour and bread", d: "For homes that bake, and bread bought fresh where an oven is out of reach." },
      { i: "pot", t: "Cooking oil and staples", d: "Oil, sugar, eggs and the small things that turn rice into a meal." },
      { i: "dates", t: "Dates at Ramadan", d: "To break the fast at sunset, shared before and through the holy month." }
    ];
    const vows = [
      { n: "01", t: "Dignity first", d: "No names, no faces, no queues for the camera. Food is handed over quietly, as one neighbour to another." },
      { n: "02", t: "Food that keeps", d: "Staples that last and feed a whole household, chosen with the people who cook them." },
      { n: "03", t: "Counted in the open", d: "Every kilogram is weighed and added to this page; every rupiah spent is on the open ledger." }
    ];
    return h("div", { style: { minHeight: "100vh", background: NAVY, color: CREAM, fontFamily: sans, animation: "fadeIn 0.5s ease both", overflowX: "hidden" }, "data-screen-label": "Food Programme" },
      h("style", null, ".b-fd-hero{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:clamp(30px,5vw,70px);align-items:end}@media (max-width:860px){.b-fd-hero{grid-template-columns:1fr}}.b-fd-bar{transform-origin:left;animation:bFdGrow 1.1s cubic-bezier(.2,.7,.2,1) both}@keyframes bFdGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}@media (prefers-reduced-motion:reduce){.b-fd-bar{animation:none}}"),
      h("div", { style: { position: "sticky", top: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "16px " + pad, background: "rgba(10,22,40,0.88)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", borderBottom: "1px solid rgba(201,169,97,0.18)" } },
        h("button", { onClick: onExit, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.25)", color: "rgba(232,228,220,0.8)", padding: "9px 16px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", minHeight: 40, flexShrink: 0 }, "aria-label": "Return to the Endowment" }, "←", h("span", { className: "b-hide-sm" }, " Return to the Endowment")),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12, minWidth: 0 } },
          h(Seal, { size: 26 }),
          h("span", { className: "b-tr-tag", style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.2em", color: "rgba(232,228,220,0.7)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "PILLAR · " + tag))),

      // Hero with the living count
      h("div", { style: { padding: "clamp(56px, 8vw, 110px) " + pad + " clamp(56px, 8vw, 90px)", maxWidth: 1280, margin: "0 auto" } },
        h("div", { className: "b-fd-hero" },
          h("div", null,
            eyebrow("§ The Pillar of Provision · " + sub),
            h("h1", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(56px, 8vw, 116px)", lineHeight: 0.96, letterSpacing: "-0.02em", margin: "26px 0 0" } }, name + "."),
            h("p", { style: { fontFamily: serif, fontStyle: "italic", fontSize: "clamp(20px, 2.3vw, 27px)", color: "rgba(232,228,220,0.75)", margin: "24px 0 0", maxWidth: 600, lineHeight: 1.45 } }, "Rice in the pot and bread on the table, given quietly and counted in the open.")),
          h("div", { style: { border: "1px solid rgba(201,169,97,0.35)", background: "linear-gradient(150deg, rgba(201,169,97,0.12), rgba(20,36,66,0.4) 60%)", padding: "clamp(26px, 3vw, 38px)" } },
            h("div", { style: { fontFamily: mono, fontSize: 10.5, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)" } }, "Shared so far"),
            h("div", { style: { display: "flex", alignItems: "baseline", gap: 12, marginTop: 12, flexWrap: "wrap" } },
              h("span", { style: { fontFamily: serif, fontSize: "clamp(64px, 8vw, 104px)", lineHeight: 0.9, color: CREAM } }, fmtNum(kg)),
              h("span", { style: { fontFamily: serif, fontStyle: "italic", fontSize: 26, color: GOLD } }, "kg of food")),
            h("div", { style: { height: 1, background: "rgba(201,169,97,0.25)", margin: "22px 0 18px" } }),
            h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 } },
              h("div", null, h("div", { style: { fontFamily: serif, fontSize: 30, color: CREAM, lineHeight: 1 } }, fmtNum(days.length)), h("div", { style: { fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginTop: 8 } }, days.length === 1 ? "Day of giving recorded" : "Days of giving recorded")),
              h("div", null, h("div", { style: { fontFamily: serif, fontSize: 30, color: CREAM, lineHeight: 1 } }, since), h("div", { style: { fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginTop: 8 } }, "Counting since")))))),

      // Intro and what we give
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 100px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", borderTop: "1px solid rgba(201,169,97,0.18)", paddingTop: "clamp(50px, 7vw, 80px)" } },
          eyebrow("§ What we give"),
          h2("Staples that feed a household."),
          c.intro ? h("p", { style: { fontFamily: sans, fontSize: 15, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", maxWidth: 720, margin: "22px 0 0", textWrap: "pretty" } }, c.intro) : null,
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(230px, 100%), 1fr))", gap: 14, marginTop: 44 } },
            staples.map(x => h("div", { key: x.t, style: { border: "1px solid rgba(201,169,97,0.22)", background: "rgba(232,228,220,0.04)", padding: "26px 24px" } },
              h("div", { style: { color: GOLD } }, ic(x.i, 42)),
              h("div", { style: { fontFamily: serif, fontSize: 24, marginTop: 14 } }, x.t),
              h("div", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.65)", marginTop: 8 } }, x.d)))))),

      // The three vows
      h("div", { style: { background: "rgba(232,228,220,0.02)", borderTop: "1px solid rgba(201,169,97,0.14)", borderBottom: "1px solid rgba(201,169,97,0.14)", padding: "clamp(60px, 8vw, 100px) " + pad } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          eyebrow("§ How we give"),
          h2("Three promises at every table."),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))", gap: "clamp(24px, 4vw, 48px)", marginTop: 44 } },
            vows.map(v => h("div", { key: v.n, style: { borderTop: "1px solid " + GOLD, paddingTop: 22 } },
              h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.14em" } }, v.n),
              h("div", { style: { fontFamily: serif, fontSize: 28, marginTop: 10 } }, v.t),
              h("p", { style: { fontFamily: sans, fontSize: 14, fontWeight: 300, lineHeight: 1.75, color: "rgba(232,228,220,0.7)", margin: "10px 0 0" } }, v.d)))))),

      // Year by year
      years.length ? h("div", { style: { padding: "clamp(70px, 9vw, 100px) " + pad + " 0" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          eyebrow("§ Year by year"),
          h2("Every kilogram, by the year it was given."),
          h("div", { style: { marginTop: 40, display: "grid", gap: 14 } },
            years.slice().reverse().map(y => { const v = Number((st.n.byYear[y] || {}).kg) || 0; return h("div", { key: y, style: { display: "grid", gridTemplateColumns: "64px minmax(0,1fr) auto", gap: 18, alignItems: "center" } },
              h("span", { style: { fontFamily: mono, fontSize: 12, letterSpacing: "0.14em", color: "rgba(232,228,220,0.75)" } }, y),
              h("div", { style: { height: 12, background: "rgba(232,228,220,0.06)", position: "relative" } }, h("div", { className: "b-fd-bar", style: { position: "absolute", inset: 0, width: Math.max(2, v / maxKg * 100) + "%", background: "linear-gradient(90deg, #B08F4C, " + GOLD + " 70%, #EAD9A8)" } })),
              h("span", { style: { fontFamily: serif, fontSize: 22, color: CREAM, minWidth: 90, textAlign: "right" } }, fmtNum(v) + " kg")); })))) : null,

      // Recent days of giving
      h("div", { style: { padding: "clamp(70px, 9vw, 100px) " + pad } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", border: "1px solid rgba(201,169,97,0.3)", background: "rgba(20,36,66,0.45)", padding: "clamp(28px, 4vw, 48px)" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap" } },
            h("div", null, eyebrow("§ Recent days of giving"), h("div", { style: { fontFamily: serif, fontSize: "clamp(28px, 3.4vw, 40px)", marginTop: 14 } }, "Where the food went.")),
            h("button", { onClick: goLedger, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "13px 22px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" } }, "Open ledger →")),
          days.length
            ? h("div", { style: { marginTop: 26, borderTop: "1px solid rgba(201,169,97,0.18)" } },
                days.slice(0, 10).map(g => h("div", { key: g.id, style: { display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "6px 18px", padding: "16px 0", borderBottom: "1px solid rgba(201,169,97,0.12)" } },
                  h("div", { style: { minWidth: 0 } },
                    h("div", { style: { fontFamily: sans, fontSize: 15, color: CREAM } }, g.project && g.project !== "Food & clothing" && g.project !== "Food & Clothing" ? g.project : "Staple food shared"),
                    h("div", { style: { fontFamily: mono, fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginTop: 6 } }, [g.dateUnknown ? "Date not recorded" : fmtDate(g.date), g.country, g.partner].filter(Boolean).join(" · "))),
                  h("div", { style: { fontFamily: serif, fontSize: 24, color: GOLD, alignSelf: "center", whiteSpace: "nowrap" } }, Number(g.kg) > 0 ? fmtNum(g.kg) + " kg" : "—"))))
            : h("p", { style: { fontFamily: sans, fontSize: 14, fontWeight: 300, color: "rgba(232,228,220,0.6)", margin: "22px 0 0", maxWidth: 620, lineHeight: 1.7 } }, "Each day of giving will be listed here as it is recorded."))),

      // Verse
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 110px)" } },
        h("div", { style: { maxWidth: 900, margin: "0 auto", textAlign: "center" } },
          h(Seal, { size: 34 }),
          h("blockquote", { style: { fontFamily: serif, fontStyle: "italic", fontWeight: 300, fontSize: "clamp(22px, 3vw, 34px)", lineHeight: 1.55, color: CREAM, margin: "34px 0 0" } }, "“They give food, despite their love for it, to the poor, the orphan and the captive: ", h("em", { style: { color: GOLD } }, "we feed you only for the sake of God"), "; we want no reward from you, nor thanks.”"),
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 30 } }, "Qur'an · al-Insan 76:8-9"))),

      h(Stories, { articles: c.articles, title: "Word from the tables.", shareKey: "foodclothing" }),

      // Call to action
      h("div", { style: { padding: "clamp(70px, 10vw, 120px) " + pad, textAlign: "center", borderTop: "1px solid rgba(201,169,97,0.14)" } },
        eyebrow("Share the table"),
        h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 4.4vw, 52px)", margin: "20px 0 0", lineHeight: 1.1 } }, "Fund the next sack.", h("br", null), h("em", { style: { fontStyle: "italic", color: GOLD } }, "Feed a family this week.")),
        h("div", { style: { display: "flex", justifyContent: "center", gap: 20, marginTop: 44, flexWrap: "wrap" } },
          onDonate ? h("button", { onClick: onDonate, style: { background: "linear-gradient(120deg, #EAD9A8, " + GOLD + " 55%, #B08F4C)", color: "#131A33", border: 0, padding: "17px 34px", cursor: "pointer", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Give to the table") : null,
          link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 500, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Meet our partner ↗") : null),
        h("p", { style: { fontFamily: sans, fontSize: 12, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.66)", maxWidth: 600, margin: "34px auto 0" } }, (c.location ? c.location + ". " : "") + "Given directly and with local partners, and never with the names or faces of those who receive.")),

      h("div", { style: { borderTop: "1px solid rgba(201,169,97,0.2)", padding: "26px " + pad, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" } },
        h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)" } }, "© MMXXVI · THE BRIAL ENDOWMENT"),
        h("span", { style: { fontFamily: serif, fontStyle: "italic", fontSize: 14, color: "rgba(232,228,220,0.66)" } }, "They fed us so we may grow; we share so none go without.")));
  };

  // ---- Transportation: the enterprise pillar (go2rent) ----
  // A pillar that earns: a share of the founder's returns from go2rent is given to
  // the endowment. Content: BrialStore.getPillarContent("transport");
  // contributions: BrialStore.listEnterpriseIncome("go2rent"); partner link: getPillarLink("transport").
  const G2 = "/partners/go2rent/";
  const NK = "/partners/nusakiye/";
  const NK_URL = "https://nusakiye.com/?ref=brialendowment";
  const ORANGE = "#FF5000";
  const TransportPage = ({ onExit, onDonate }) => {
    const read = () => {
      const S = window.BrialStore;
      return {
        c: S && S.getPillarContent ? S.getPillarContent("transport") : null,
        link: S && S.getPillarLink ? S.getPillarLink("transport") : "",
        hidden: S && S.getPillarLinkHidden ? S.getPillarLinkHidden("transport") : false,
        income: S && S.listEnterpriseIncome ? S.listEnterpriseIncome("go2rent").concat(S.listEnterpriseIncome("nusakiye") || []).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))) : []
      };
    };
    const [st, setSt] = useState(read);
    useEffect(() => {
      const f = () => setSt(read());
      window.addEventListener("brial:change", f);
      window.addEventListener("brial:ready", f);
      return () => { window.removeEventListener("brial:change", f); window.removeEventListener("brial:ready", f); };
    }, []);
    useEffect(() => { window.scrollTo(0, 0); BrialDeepScroll("transport"); }, []);
    const c = st.c;
    if (!c) return null;
    const showRent = !!st.link && !st.hidden;
    const hideAmt = !!c.hideAmounts;
    const n = st.income.length;
    const total = st.income.reduce((a, x) => a + (Number(x.amount) || 0), 0);
    const usd = n => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pad = "clamp(20px, 4vw, 56px)";
    const eyebrow = t => h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, t);
    const h2 = (t, extra) => h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(32px, 4.4vw, 54px)", lineHeight: 1.08, margin: "18px 0 0", color: CREAM, ...(extra || {}) } }, t);
    const stats = [
      { v: c.fleet || "730+", l: "Vehicles in service" },
      { v: c.regions || "9", l: "Regions" },
      { v: c.airports || "9", l: "Airport desks" },
      { v: c.support || "24/7", l: "Roadside & customer support" }
    ];
    const steps = [
      { n: "01", t: "Serve", d: "Travellers rent a car from go2rent, and families send parcels between Türkiye and Indonesia with Nusakiye." },
      { n: "02", t: "Earn", d: "go2rent and Nusakiye run as independent companies, and their profits are shared with their owners." },
      { n: "03", t: "Return", d: "A share of the founder's returns is given to the endowment and recorded on the open ledger, where it can serve every other pillar." }
    ];
    const fleet = [
      { img: "fleet-corolla.webp", n: "Toyota Corolla", s: "Sedan · at the airport" },
      { img: "fleet-ulysse.webp", n: "Fiat Ulysse", s: "People carrier · for families" },
      { img: "fleet-duster.webp", n: "Dacia Duster", s: "SUV · for long roads" },
      { img: "fleet-puma.webp", n: "Ford Puma", s: "Crossover · for the city" }
    ];
    const desks = [["Antalya", "AYT"], ["Istanbul", "IST · SAW"], ["Gaziantep", "GZT"], ["İzmir", "ADB"], ["Ankara", "ESB"], ["Kayseri", "ASR"], ["Nevşehir", "Cappadocia"], ["Sivas", "VAS"], ["Northern Cyprus", "Region"]];
    const goLedger = () => { try { history.pushState({ brialView: "proof" }, "", "/proof"); window.dispatchEvent(new PopStateEvent("popstate", { state: { brialView: "proof" } })); } catch (e) { location.href = "/proof"; } };
    const rentBtn = (label) => h("a", { href: st.link, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, label);

    return h("div", { style: { minHeight: "100vh", background: NAVY, color: CREAM, fontFamily: sans, animation: "fadeIn 0.5s ease both", overflowX: "hidden" }, "data-screen-label": "Mobility · go2rent and Nusakiye" },
      h("div", { style: { position: "sticky", top: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "16px " + pad, background: "rgba(10,22,40,0.88)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", borderBottom: "1px solid rgba(201,169,97,0.18)" } },
        h("button", { onClick: onExit, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.25)", color: "rgba(232,228,220,0.8)", padding: "9px 16px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", minHeight: 40, flexShrink: 0 }, "aria-label": "Return to the Endowment" }, "\u2190", h("span", { className: "b-hide-sm" }, " Return to the Endowment")),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h(Seal, { size: 26 }),
          h("span", { className: "b-tr-tag", style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.2em", color: "rgba(232,228,220,0.7)" } }, "PILLAR · " + (renamed("transport") || "Transportation").toUpperCase()))),

      // Hero
      h("div", { style: { padding: "clamp(56px, 8vw, 100px) " + pad + " clamp(50px, 7vw, 80px)", maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: "clamp(36px, 5vw, 70px)", alignItems: "center" } },
        h("div", { style: { minWidth: 0 } },
          eyebrow("§ The Enterprise Pillar · Transportasi"),
          h("h1", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(50px, 7.4vw, 100px)", lineHeight: 0.98, letterSpacing: "-0.02em", margin: "26px 0 0" } }, (c.programme || renamed("transport") || "Transportation") + "."),
          h("p", { style: { fontFamily: serif, fontStyle: "italic", fontSize: "clamp(20px, 2.3vw, 27px)", color: "rgba(232,228,220,0.75)", margin: "24px 0 0", maxWidth: 560, lineHeight: 1.45 } }, "The pillar that earns. Cars on the road across Türkiye, parcels carried between Türkiye and Indonesia, and a share of what they return comes home to the endowment."),
          h("div", { style: { display: "inline-flex", alignItems: "center", gap: 18, marginTop: 40, padding: "16px 22px", background: "rgba(232,228,220,0.06)", border: "1px solid rgba(201,169,97,0.3)", flexWrap: "wrap", maxWidth: "100%" } },
            h("span", { style: { fontFamily: serif, fontSize: 17, fontStyle: "italic", color: GOLD } }, "The Brial Endowment"),
            h("span", { style: { color: "rgba(232,228,220,0.66)", fontSize: 16 } }, "×"),
            h("img", { src: G2 + "logo-light.svg", alt: "go2rent", style: { height: 30, width: "auto", display: "block" } }),
            h("span", { "aria-hidden": "true", style: { width: 1, height: 30, background: "rgba(201,169,97,0.35)" } }),
            h("img", { src: NK + "logo-light.webp", alt: "Nusakiye", style: { height: 34, width: "auto", display: "block" } }),
            h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)", textTransform: "uppercase" } }, "Enterprise partners"))),
        h("div", { style: { position: "relative", minWidth: 0 } },
          h("img", { src: G2 + "hero.webp", alt: "The go2rent sign on a dark office wall", style: { width: "100%", aspectRatio: "16 / 10", objectFit: "cover", display: "block", border: "1px solid rgba(201,169,97,0.25)" } }),
          h("div", { style: { position: "absolute", left: 0, bottom: 0, height: 3, width: "38%", background: ORANGE } }))),

      // Facts band
      h("div", { style: { background: CREAM, color: NAVY, padding: "clamp(50px, 7vw, 80px) " + pad } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(10,22,40,0.72)" } }, "On the road today · " + (c.location || "Türkiye and Northern Cyprus")),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))", gap: "clamp(24px, 4vw, 48px)", marginTop: 28 } },
            stats.map(x => h("div", { key: x.l, style: { borderTop: "1px solid rgba(10,22,40,0.18)", paddingTop: 18 } },
              h("div", { style: { fontFamily: serif, fontSize: "clamp(44px, 5.6vw, 72px)", lineHeight: 0.95, color: NAVY } }, x.v),
              h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#6B5D32", marginTop: 12 } }, x.l)))),
          c.factsNote ? h("div", { style: { fontFamily: sans, fontSize: 12.5, fontWeight: 300, color: "rgba(10,22,40,0.6)", marginTop: 28 } }, c.factsNote) : null)),

      // Quote
      h("div", { style: { padding: "clamp(70px, 9vw, 110px) " + pad } },
        h("div", { style: { maxWidth: 900, margin: "0 auto", textAlign: "center" } },
          h(Seal, { size: 34 }),
          h("blockquote", { style: { fontFamily: serif, fontStyle: "italic", fontWeight: 300, fontSize: "clamp(24px, 3.2vw, 38px)", lineHeight: 1.5, color: CREAM, margin: "34px 0 0" } }, "“The truthful, trustworthy merchant ", h("em", { style: { color: GOLD } }, "is with the Prophets"), ", the truthful, and the martyrs.”"),
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 30 } }, "Hadith · Jami' at-Tirmidhi 1209"))),

      // How it works
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 100px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          eyebrow("§ How the pillar works"),
          h("p", { style: { fontFamily: sans, fontSize: 15, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", maxWidth: 720, margin: "22px 0 0", textWrap: "pretty" } }, c.intro),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 14, marginTop: 44 } },
            steps.map(f => h("div", { key: f.n, style: { border: "1px solid rgba(201,169,97,0.22)", background: "rgba(232,228,220,0.04)", padding: "26px 24px" } },
              h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.14em" } }, f.n),
              h("div", { style: { fontFamily: serif, fontSize: 23, marginTop: 12 } }, f.t),
              h("div", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.65)", marginTop: 10 } }, f.d)))))),

      // Fleet
      h("div", { style: { background: "rgba(232,228,220,0.02)", borderTop: "1px solid rgba(201,169,97,0.14)", borderBottom: "1px solid rgba(201,169,97,0.14)", padding: "clamp(60px, 8vw, 100px) " + pad } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          eyebrow("§ The fleet"),
          h2("Real cars, real roads."),
          h("p", { style: { fontFamily: sans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.7)", maxWidth: 620, margin: "18px 0 0" } }, "From economy cars to nine-seat vans and executive sedans. These are cars from the go2rent fleet, photographed as they are."),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(160px, 100%), 1fr))", gap: 16, marginTop: 44 } },
            fleet.map(x => h("figure", { key: x.n, style: { margin: 0, background: "rgba(20,36,66,0.45)", border: "1px solid rgba(201,169,97,0.18)" } },
              h("img", { src: G2 + x.img, alt: x.n + " from the go2rent fleet", loading: "lazy", style: { width: "100%", aspectRatio: "4 / 3", objectFit: "cover", display: "block" } }),
              h("figcaption", { style: { padding: "16px 18px 18px" } },
                h("div", { style: { fontFamily: serif, fontSize: 21, color: CREAM } }, x.n),
                h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 6 } }, x.s))))))),

      // Coverage
      h("div", { style: { padding: "clamp(70px, 9vw, 110px) " + pad } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto" } },
          eyebrow("§ Where to find it"),
          h2("Airport first, across the country."),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(160px, 100%), 1fr))", gap: 10, marginTop: 40 } },
            desks.map(([city, code]) => h("div", { key: city, style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, padding: "16px 18px", border: "1px solid rgba(201,169,97,0.18)", background: "rgba(232,228,220,0.03)" } },
              h("span", { style: { fontFamily: serif, fontSize: 20 } }, city),
              h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", color: "rgba(232,228,220,0.66)", textAlign: "right" } }, code)))),
          h("p", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, color: "rgba(232,228,220,0.66)", margin: "20px 0 0" } }, "Pick up at the airport or in the city, and return the car at another location."))),

      // Nusakiye: the second enterprise of the pillar
      h("div", { id: "nusakiye", style: { background: "rgba(232,228,220,0.02)", borderTop: "1px solid rgba(201,169,97,0.14)", borderBottom: "1px solid rgba(201,169,97,0.14)", padding: "clamp(60px, 8vw, 100px) " + pad, marginBottom: "clamp(70px, 9vw, 110px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", gap: "clamp(36px, 5vw, 70px)", alignItems: "center" } },
          h("div", { style: { minWidth: 0 } },
            eyebrow("§ Nusakiye · Jastip Türkiye ⇄ Indonesia"),
            h2("Parcels that fly with people."),
            h("p", { style: { fontFamily: sans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", maxWidth: 620, margin: "18px 0 0" } }, "Nusakiye connects families with verified jastipers, travellers who carry parcels in their spare luggage between Türkiye and Indonesia, in both directions. Every jastiper's passport and every flight ticket is checked before a trip goes live, and every parcel can be tracked from hand-over to arrival."),
            h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))", gap: 10, marginTop: 30 } },
              [["Two ways", "Türkiye → Indonesia and back"], ["Verified", "Passport and ticket checked"], ["Tracked", "From hand-over to arrival"]].map(([t, d]) => h("div", { key: t, style: { border: "1px solid rgba(201,169,97,0.22)", background: "rgba(232,228,220,0.04)", padding: "18px 18px" } },
                h("div", { style: { fontFamily: serif, fontSize: 21, color: CREAM } }, t),
                h("div", { style: { fontFamily: sans, fontSize: 12.5, fontWeight: 300, lineHeight: 1.6, color: "rgba(232,228,220,0.66)", marginTop: 6 } }, d)))),
            h("div", { style: { display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", marginTop: 34 } },
              h("a", { href: NK_URL, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Send with Nusakiye ↗"),
              h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)" } }, "Free during its introductory period"))),
          h("div", { style: { minWidth: 0, display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(201,169,97,0.25)", background: "radial-gradient(120% 90% at 30% 20%, #4A1220 0%, #2A0A14 70%)", aspectRatio: "16 / 10", padding: "8%" } },
            h("img", { src: NK + "logo-light.webp", alt: "Nusakiye, Jastip Türkiye and Indonesia", style: { width: "100%", maxWidth: 460, height: "auto", display: "block" } })))),

      // Returns to the endowment
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 110px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", border: "1px solid rgba(201,169,97,0.3)", background: "rgba(20,36,66,0.45)", padding: "clamp(28px, 4vw, 48px)" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap" } },
            h("div", { style: { minWidth: 0 } },
              eyebrow("\u00a7 Returned to the endowment"),
              hideAmt
                ? (n ? h("div", { style: { fontFamily: serif, fontSize: "clamp(48px, 6vw, 80px)", lineHeight: 1, marginTop: 16, color: CREAM } }, n + " " + (n === 1 ? "contribution" : "contributions")) : null)
                : h("div", { style: { fontFamily: serif, fontSize: "clamp(48px, 6vw, 80px)", lineHeight: 1, marginTop: 16, color: CREAM } }, usd(total)),
              (!hideAmt || n) ? h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 10 } }, hideAmt ? "Each one verified on the open ledger" : n + " " + (n === 1 ? "contribution" : "contributions") + " \u00b7 verified on the open ledger") : null),
            h("button", { onClick: goLedger, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "13px 22px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" } }, "Open ledger →")),
          st.income.length
            ? h("div", { style: { marginTop: 28, borderTop: "1px solid rgba(201,169,97,0.18)" } },
                st.income.slice(0, 12).map(x => h("div", { key: x.id, style: { display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", padding: "14px 0", borderBottom: "1px solid rgba(201,169,97,0.12)" } },
                  h("span", { style: { fontFamily: sans, fontSize: 14, color: "rgba(232,228,220,0.85)" } }, x.period || fmtDate(x.date)),
                  h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", color: "rgba(232,228,220,0.66)" } }, (x.txRef || "") + " · " + fmtDate(x.date)),
                  hideAmt ? null : h("span", { style: { fontFamily: serif, fontSize: 20, color: GOLD } }, usd(x.amount)))))
            : h("p", { style: { fontFamily: sans, fontSize: 14, fontWeight: 300, color: "rgba(232,228,220,0.6)", margin: "22px 0 0", maxWidth: 620, lineHeight: 1.7 } }, "The first contribution will appear here, and on the open ledger, as soon as it is made."))),

      h(Stories, { articles: c.articles, title: "Word from the road.", shareKey: "transport" }),

      // Call to action
      h("div", { style: { padding: "clamp(70px, 10vw, 120px) " + pad, textAlign: "center" } },
        eyebrow("Rent with purpose"),
        h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 4.4vw, 52px)", margin: "20px 0 0", lineHeight: 1.1 } }, "Need a car in Türkiye, or a parcel home?", h("br", null), h("em", { style: { fontStyle: "italic" } }, "go2rent and Nusakiye.")),
        h("div", { style: { display: "flex", justifyContent: "center", gap: 20, marginTop: 44, flexWrap: "wrap" } },
          showRent ? rentBtn("Rent with go2rent ↗") : null,
          h("a", { href: NK_URL, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", background: "transparent", border: `1px solid ${GOLD}`, color: CREAM, textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Send with Nusakiye ↗"),
          onDonate ? h("button", { onClick: onDonate, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "17px 34px", cursor: "pointer", fontFamily: sans, fontSize: 12.5, fontWeight: 500, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Give to the endowment") : null),
        showRent ? h("a", { href: "tel:+908503023800", style: { display: "inline-block", fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", color: "rgba(232,228,220,0.6)", marginTop: 26, textDecoration: "none" } }, "24/7 SUPPORT · +90 850 302 38 00") : null,
        h("p", { style: { fontFamily: sans, fontSize: 12, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.66)", maxWidth: 620, margin: "34px auto 0" } }, "go2rent is an independent company. A rental is an agreement between you and go2rent, not with the Brial Endowment. The endowment receives a share of the founder's returns from the company, not a share of each rental. Nusakiye is also an independent company: a parcel is an agreement between you and the jastiper. Its share to the endowment begins once its free introductory period ends.")),

      h("div", { style: { borderTop: "1px solid rgba(201,169,97,0.2)", padding: "26px " + pad, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" } },
        h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)" } }, "© MMXXVI · THE BRIAL ENDOWMENT"),
        h("span", { style: { fontFamily: serif, fontStyle: "italic", fontSize: 14, color: "rgba(232,228,220,0.66)" } }, "Every journey carries something home.")));
  };

  // ============================================================
  // Photography room of The Venture, and the endowment's public photography portfolio (/photography): a picked
  // selection by collection. The total and the platform links come from the Founder Portal (The Venture,
  // Photography); the picked photos from /venture-photos.json.
  // ============================================================
  const PhotoDesk = ({ data, platforms, total }) => {
    const [open, setOpen] = useState(-1);
    const [group, setGroup] = useState("All");
    const [all, setAll] = useState(false);
    const boxRef = React.useRef(null), backRef = React.useRef(null), touch = React.useRef(0);
    const picked = data.photos || [], list = group === "All" ? picked : picked.filter(p => p.group === group), len = list.length;
    const step = d => setOpen(i => (i + d + len) % len);
    const shut = () => { setOpen(-1); const b = backRef.current; if (b) setTimeout(() => b.focus({ preventScroll: true }), 0); };
    const isOpen = open >= 0;
    useEffect(() => {
      if (!isOpen) return;
      const root = document.documentElement, was = root.style.overflow;
      root.style.overflow = "hidden";
      const first = boxRef.current && boxRef.current.querySelector("[data-close]"); if (first) first.focus();
      const key = e => {
        if (e.key === "Escape") shut();
        else if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
        else if (e.key === "Tab" && boxRef.current) {
          const f = [...boxRef.current.querySelectorAll("a[href],button")], a = f[0], z = f[f.length - 1];
          if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
          else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
        }
      };
      window.addEventListener("keydown", key);
      return () => { root.style.overflow = was; window.removeEventListener("keydown", key); };
    }, [isOpen]);
    const web = u => (/^https?:\/\/[^\s]+\.[^\s]+/i.test(String(u || "").trim()) ? String(u).trim() : "");
    // Adobe Stock hides new portfolios in some regions (Turkey, Indonesia and others) while it vets them there, so a visitor
    // outside the regions known to be open goes to the Canadian address of the portfolio, which lists everything.
    const adobeOpen = (() => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; return /^(America|Australia)\/|^Europe\/(?!Istanbul|Moscow|Minsk|Kaliningrad|Samara|Saratov|Volgograd|Ulyanovsk|Astrakhan|Kirov|Simferopol)|^Pacific\/(Auckland|Honolulu)|^Asia\/(Tokyo|Seoul|Singapore)/.test(z); } catch (e) { return false; } })();
    const links = platforms.filter(x => x.shown && x.name && web(x.url)).map(x => ({ id: x.id, name: x.name, url: web(x.url).replace(/^(https:\/\/stock\.adobe\.com)\/(contributor\/)/i, (m, a, b) => (adobeOpen ? m : a + "/ca/" + b)) }));
    // a photo's own page on a platform is offered only while that platform is shown; the first platform is the fallback
    const onSite = d => links.find(x => x.url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").indexOf(d) === 0);
    const dsAt = onSite("dreamstime.com"), adAt = onSite("stock.adobe.com");
    const wallCount = group === "All" && !all ? 24 : len;
    const small = { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase" };
    const out = (href, label, solid) => h("a", { href, target: "_blank", rel: "noopener", className: "b-ph-btn" + (solid ? " is-solid" : "") }, label, h("span", { "aria-hidden": "true" }, "↗"));
    const rows = []; for (let i = 0; i < Math.min(len, wallCount); i += 3) rows.push(list.slice(i, i + 3).map((p, k) => ({ p, i: i + k })));
    const alt = p => p.title + ", AI generated image";
    const cur = isOpen ? list[open] : null;
    const box = cur ? h("div", { ref: boxRef, className: "b-ph-box", role: "dialog", "aria-modal": "true", "aria-label": cur.title, onClick: e => { if (e.target === e.currentTarget) shut(); } },
      h("div", { className: "b-ph-stage", onClick: e => { if (e.target === e.currentTarget) shut(); }, onTouchStart: e => { touch.current = e.touches.length === 1 ? e.touches[0].clientX : 0; }, onTouchEnd: e => { const d = e.changedTouches[0].clientX - touch.current; if (touch.current && Math.abs(d) > 48) step(d < 0 ? 1 : -1); touch.current = 0; } },
        h("img", { key: cur.id, src: "/venture/gallery/" + cur.id + ".webp", alt: alt(cur), style: { backgroundImage: "url(/venture/gallery/" + cur.id + "-s.webp)" }, width: cur.shape === "P" ? 963 : 1440, height: cur.shape === "P" ? 1440 : 963 })),
      h("div", { className: "b-ph-side" },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
          h("span", { style: { ...small, color: "rgba(232,228,220,0.66)" } }, (open + 1) + " / " + len),
          h("button", { "data-close": "", className: "b-ph-ico", onClick: shut, "aria-label": "Close" }, "✕")),
        h("div", { className: "b-ph-info", "aria-live": "polite" },
          h("div", { className: "b-ph-group", style: { fontFamily: sans, fontSize: 13, color: "#E4C989" } }, cur.group),
          h("div", { style: { fontFamily: serif, fontSize: "clamp(26px, 2.6vw, 36px)", lineHeight: 1.12, color: CREAM, marginTop: 8, textWrap: "balance" } }, cur.title),
          h("p", { className: "b-ph-note", style: { fontFamily: sans, fontSize: 13.5, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.72)", margin: "14px 0 0" } }, "Generated with AI under human art direction. The full-size file and its licence are on the platform.")),
        h("div", { className: "b-ph-acts" },
          cur.dreamstime && dsAt ? out(cur.dreamstime, "License on " + dsAt.name, true) : null,
          cur.adobe && adobeOpen && adAt ? out(cur.adobe, "License on " + adAt.name, !(cur.dreamstime && dsAt)) : null,
          !(cur.dreamstime && dsAt) && !(cur.adobe && adobeOpen && adAt) && links.length ? out(links[0].url, "See more on " + links[0].name, true) : null,
          h("div", { style: { display: "flex", gap: 10 } },
            h("button", { className: "b-ph-ico is-wide", onClick: () => step(-1), "aria-label": "Previous photograph" }, "←"),
            h("button", { className: "b-ph-ico is-wide", onClick: () => step(1), "aria-label": "Next photograph" }, "→"))))) : null;
    return h("div", { style: { maxWidth: 1280, margin: "0 auto" }, role: "tabpanel", id: "vn-panel-photos", "aria-labelledby": "vn-tab-photos" },
      h("style", null, `
.b-ph-head{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);gap:24px clamp(32px,6vw,90px);align-items:end}
.b-ph-total{padding-bottom:6px}
.b-ph-groups{display:flex;flex-wrap:wrap;gap:4px clamp(16px,2.2vw,30px);margin-top:clamp(36px,4.6vw,60px)}
.b-ph-groups button{background:none;border:0;border-bottom:1px solid transparent;padding:0;min-height:44px;cursor:pointer;color:rgba(232,228,220,.7);font:500 14.5px ${sans};transition:color .2s}
.b-ph-groups button:hover{color:${CREAM}}.b-ph-groups button[aria-pressed=true]{color:#E4C989;border-bottom-color:${GOLD}}.b-ph-groups button:focus-visible{outline:2px solid ${GOLD};outline-offset:3px}
.b-ph-wall{display:grid;gap:10px;margin-top:18px;animation:bPhIn .35s ease both}
.b-ph-row{display:flex;gap:10px}
.b-ph-tile{position:relative;min-width:0;padding:0;border:0;background:#14243F;overflow:hidden;cursor:pointer;display:block;text-align:left;color:${CREAM}}
.b-ph-tile.is-L{flex:1.495 1 0;aspect-ratio:1.495}.b-ph-tile.is-P{flex:.669 1 0;aspect-ratio:.669}
.b-ph-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;transition:transform .7s cubic-bezier(.2,.7,.2,1)}
.b-ph-cap{position:absolute;inset:auto 0 0;padding:54px 18px 16px;background:linear-gradient(transparent,rgba(6,13,26,.86));font:400 20px/1.15 ${serif};opacity:0;transition:opacity .3s}
@media (hover:hover){.b-ph-tile:hover img{transform:scale(1.03)}.b-ph-tile:hover .b-ph-cap{opacity:1}}
.b-ph-tile:focus-visible{outline:2px solid ${GOLD};outline-offset:3px}.b-ph-tile:focus-visible .b-ph-cap{opacity:1}
.b-ph-ends{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px clamp(32px,6vw,90px);align-items:start;margin-top:clamp(56px,7vw,96px)}
.b-ph-links{border-top:1px solid rgba(201,169,97,.3)}
.b-ph-links a{display:flex;justify-content:space-between;align-items:center;gap:14px;min-height:76px;border-bottom:1px solid rgba(201,169,97,.3);color:${CREAM};text-decoration:none;font:400 clamp(24px,2.4vw,30px)/1.1 ${serif};transition:color .2s,padding .3s}
.b-ph-links a span:last-child{font:400 18px ${sans};color:#E4C989}.b-ph-links a:hover{color:#E4C989;padding-left:10px}
.b-ph-btn{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:50px;box-sizing:border-box;padding:13px 24px;border:1px solid rgba(201,169,97,.55);color:#E4C989;text-decoration:none;font:600 14px ${sans};transition:background .2s,color .2s}
.b-ph-btn:hover{background:rgba(201,169,97,.14)}.b-ph-btn.is-solid{background:${GOLD};border-color:${GOLD};color:#131A33}.b-ph-btn.is-solid:hover{background:#E4C989}
.b-ph-btn:focus-visible,.b-ph-ico:focus-visible,.b-ph-links a:focus-visible{outline:2px solid ${GOLD};outline-offset:3px}
.b-ph-box{position:fixed;inset:0;z-index:400;display:grid;grid-template-columns:minmax(0,1fr) 360px;background:#060D1A;color:${CREAM};animation:bPhIn .25s ease both}
@keyframes bPhIn{from{opacity:0}to{opacity:1}}
.b-ph-stage{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;padding:clamp(12px,2.4vw,36px);touch-action:pan-y pinch-zoom}
.b-ph-stage img{max-width:100%;max-height:calc(100vh - clamp(24px,4.8vw,72px));width:auto;height:auto;display:block;background-size:cover}
.b-ph-side{display:flex;flex-direction:column;padding:22px 26px 28px;background:${NAVY};overflow-y:auto}
.b-ph-info{margin:auto 0}.b-ph-acts{display:grid;gap:10px}
.b-ph-ico{width:46px;height:46px;border:1px solid rgba(232,228,220,.22);background:none;color:${CREAM};font:400 16px ${sans};cursor:pointer}.b-ph-ico:hover{border-color:${GOLD};color:#E4C989}.b-ph-ico.is-wide{flex:1}
@media (max-width:900px){.b-ph-box{grid-template-columns:none;grid-template-rows:minmax(0,1fr) auto}.b-ph-stage{padding:0}.b-ph-stage img{max-height:100%}.b-ph-side{padding:12px 20px max(18px,env(safe-area-inset-bottom))}.b-ph-info{margin:6px 0 16px}.b-ph-note{display:none}}
@media (max-width:760px){.b-ph-head,.b-ph-ends{grid-template-columns:minmax(0,1fr)}.b-ph-wall,.b-ph-row{gap:6px}.b-ph-row{flex-wrap:wrap}.b-ph-tile.is-lead{flex-basis:100%;order:-1}.b-ph-groups{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;gap:22px;margin-right:calc(-1*clamp(20px,4vw,56px));padding-right:20px}.b-ph-groups::-webkit-scrollbar{display:none}.b-ph-groups button{flex:none}}
@media (prefers-reduced-motion:reduce){.b-ph-tile img,.b-ph-cap,.b-ph-links a{transition:none}.b-ph-box,.b-ph-wall{animation:none}}`),
      h("div", { className: "b-ph-head" },
        h("div", null,
          h("h1", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(44px, 6.4vw, 88px)", lineHeight: 1, letterSpacing: "-0.02em", margin: 0, color: CREAM, textWrap: "balance" } }, "Images made to be used."),
          h("p", { style: { fontFamily: sans, fontSize: 16, fontWeight: 300, lineHeight: 1.75, color: "rgba(232,228,220,0.8)", maxWidth: 560, margin: "24px 0 0", textWrap: "pretty" } }, "Royalty-free images for publishers, educators, engineers and marketing teams. Engineering, craft, food, nature and places, with natural light and room for your words. Each one is directed and checked by The Brial Endowment.")),
        total ? h("div", { className: "b-ph-total" },
          h("div", { style: { fontFamily: serif, fontSize: "clamp(56px, 7vw, 96px)", lineHeight: 0.9, letterSpacing: "-0.02em", color: CREAM, fontVariantNumeric: "lining-nums" } }, total),
          h("div", { style: { fontFamily: sans, fontSize: 15, fontWeight: 600, color: "#E4C989", marginTop: 14 } }, "Stock images")) : null),
      h("div", { className: "b-ph-groups", role: "group", "aria-label": "Collections" },
        ["All"].concat(data.groups || []).map(g => h("button", { key: g, type: "button", "aria-pressed": group === g, onClick: () => { setGroup(g); setOpen(-1); } }, g))),
      h("div", { key: group, className: "b-ph-wall" }, rows.map((r, n) => {
        const lead = r.find(x => x.p.shape === "L");
        return h("div", { key: n, className: "b-ph-row" }, r.map(x => h("button", { key: x.p.id, type: "button", className: "b-ph-tile is-" + x.p.shape + (x === lead ? " is-lead" : ""), "aria-label": "Open photograph: " + x.p.title, onClick: e => { backRef.current = e.currentTarget; setOpen(x.i); } },
          h("img", { src: "/venture/gallery/" + x.p.id + "-s.webp", alt: alt(x.p), loading: "lazy", decoding: "async" }),
          h("span", { className: "b-ph-cap", "aria-hidden": "true" }, x.p.title))));
      })),
      len > wallCount ? h("div", { style: { textAlign: "center", marginTop: 28 } }, h("button", { type: "button", className: "b-ph-btn", style: { background: "none", cursor: "pointer" }, onClick: () => setAll(true) }, "Show the full selection")) : null,
      h("div", { className: "b-ph-ends" },
        h("div", null,
          h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 3.6vw, 46px)", lineHeight: 1.08, margin: 0, color: CREAM, textWrap: "balance" } }, "See more, or license an image."),
          h("p", { style: { fontFamily: sans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.75, color: "rgba(232,228,220,0.76)", maxWidth: 460, margin: "14px 0 0" } }, "This is a selection. Larger collections, full-size files and licences are on the platforms we work with. For anything else, write to ", h("a", { href: "mailto:hello@brialendowment.org", style: { color: "#E4C989" } }, "hello@brialendowment.org"), ".")),
        links.length ? h("div", { className: "b-ph-links" }, links.map(x => h("a", { key: x.id, href: x.url, target: "_blank", rel: "noopener" }, h("span", null, x.name), h("span", { "aria-hidden": "true" }, "↗")))) : null),
      h("p", { style: { fontFamily: sans, fontSize: 12.5, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.66)", maxWidth: 760, margin: "24px 0 0" } }, "All images are generated with AI under human art direction, then selected and checked one by one. Licences are sold by the platforms under their own terms."),
      box && window.ReactDOM && ReactDOM.createPortal ? ReactDOM.createPortal(box, document.body) : box);
  };

  // ============================================================
  // THE VENTURE: the endowment's e-commerce products. A share of the profit returns to the
  // endowment. Content: BrialStore.getPillarContent("venture") (products, intro, articles);
  // contributions: BrialStore.listEnterpriseIncome("venture"); store link: getPillarLink("venture").
  // ============================================================
  const VenturePage = ({ onExit, onDonate }) => {
    const read = () => {
      const S = window.BrialStore;
      return {
        c: S && S.getPillarContent ? S.getPillarContent("venture") : null,
        link: S && S.getPillarLink ? S.getPillarLink("venture") : "",
        hidden: S && S.getPillarLinkHidden ? S.getPillarLinkHidden("venture") : false,
        income: S && S.listEnterpriseIncome ? S.listEnterpriseIncome("venture") : []
      };
    };
    const [st, setSt] = useState(read);
    useEffect(() => {
      const f = () => setSt(read());
      window.addEventListener("brial:change", f);
      window.addEventListener("brial:ready", f);
      return () => { window.removeEventListener("brial:change", f); window.removeEventListener("brial:ready", f); };
    }, []);
    useEffect(() => { window.scrollTo(0, 0); BrialDeepScroll("venture"); }, []);
    // Deep links from Pinterest and other channels: /venture?p=vc-123 puts that product first and highlights it; ?cat=Gadgets opens a department.
    const qs0 = (() => { try { return new URLSearchParams(location.search); } catch (e) { return null; } })();
    const pinId = qs0 ? String(qs0.get("p") || "").trim() : "";
    const [cat, setCat] = useState(qs0 && qs0.get("cat") ? qs0.get("cat") : "All");
    const [sub, setSub] = useState("All");
    const [q, setQ] = useState("");
    const [limit, setLimit] = useState(24);
    const [ver, setVer] = useState(!!(qs0 && qs0.get("verified")));
    const [plats, setPlats] = useState(qs0 && qs0.get("platform") ? String(qs0.get("platform")).split(",") : []);
    const [extra, setExtra] = useState([]);
    useEffect(() => {
      let live = true;
      fetch("/venture-catalog.json?v=w12p25").then(r => (r.ok ? r.json() : null)).then(j => { if (live && j && Array.isArray(j.items)) setExtra(j.items.map(x => ({ shown: true, ...x }))); }).catch(() => {}).then(() => { if (live) setCatalogIn(true); });
      return () => { live = false; };
    }, []);
    // The shelf is drawn once, when both the catalogue and the ledger copy are in (or after 6 seconds),
    // so nothing on screen jumps while the page loads.
    const [catalogIn, setCatalogIn] = useState(false);
    const [storeIn, setStoreIn] = useState(() => !!(st.c && (st.c.products || []).length));
    useEffect(() => {
      const f = () => setStoreIn(true);
      window.addEventListener("brial:ready", f);
      const t = setTimeout(() => { setStoreIn(true); setCatalogIn(true); }, 6000);
      return () => { window.removeEventListener("brial:ready", f); clearTimeout(t); };
    }, []);
    const settled = catalogIn && storeIn;
    useEffect(() => {
      if (!(pinId || (qs0 && qs0.get("cat"))) || !extra.length) return;
      const t = setTimeout(() => { const el = document.getElementById("venture-pinned") || document.getElementById("venture-products"); const fb = el && el.id === "venture-pinned" ? document.querySelector(".b-vn-filters") : null; if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 86 - (fb ? fb.offsetHeight + 12 : 0), behavior: "smooth" }); }, 350);
      return () => clearTimeout(t);
    }, [extra.length]);
    useEffect(() => {
      try { const t = document.querySelector(".b-vn-filters .b-vn-tabs"); const on = t && t.querySelector('[aria-selected="true"]'); if (t && on && t.scrollWidth > t.clientWidth) t.scrollLeft += (on.getBoundingClientRect().left - t.getBoundingClientRect().left) - (t.clientWidth - on.offsetWidth) / 2; } catch (e) {}
    }, [cat, extra.length]);
    // Two rooms on this page: the shelf and the photography. /venture?view=photos opens the second one directly.
    const [view, setView] = useState(qs0 && qs0.get("view") === "photos" ? "photos" : "shelf");
    const [desk, setDesk] = useState(null);
    useEffect(() => {
      let live = true;
      fetch("/venture-photos.json?v=ph3").then(r => (r.ok ? r.json() : null)).then(j => { if (live && j && Array.isArray(j.photos) && j.photos.length) setDesk(j); else if (live) setDesk(false); }).catch(() => { if (live) setDesk(false); });
      return () => { live = false; };
    }, []);
    const pickView = k => {
      setView(k);
      try { const u = new URL(location.href); if (k === "photos") u.searchParams.set("view", "photos"); else u.searchParams.delete("view"); history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
      // the photography room opens at the top of the page, the shelf at its own tabs
      setTimeout(() => { const el = document.getElementById("venture-products"); window.scrollTo(0, k === "photos" || !el ? 0 : el.getBoundingClientRect().top + window.scrollY - 80); }, 0);
    };
    const room = view === "photos" && desk !== false ? "photos" : "shelf", photos = room === "photos";
    useEffect(() => { if (!photos) return; const was = document.title, name = "Photography | The Brial Endowment", t = setTimeout(() => { document.title = name; }, 60); return () => { clearTimeout(t); if (document.title === name) document.title = was === name ? "Venture | The Brial Endowment" : was; }; }, [photos]);
    const pickCat = k => { setCat(k); setSub("All"); setLimit(24); };
    const c = st.c;
    if (!c) return null;
    // Total of stock images, kept by the founder (Founder Portal, The Venture, Photography); empty or 0 hides the number.
    const photoConf = c.photography || {};
    const photoTotal = storeIn && Number(photoConf.total) > 0 ? Number(photoConf.total).toLocaleString("en-US") : "";
    const name = c.programme || renamed("venture") || "The Venture";
    const tag = (renamed("venture") || "The Venture").toUpperCase();
    const safe = u => (/^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "");
    const storeLink = !st.hidden ? safe(st.link) : "";
    const S0 = window.BrialStore;
    const tagUrl = u => (S0 && S0.amazonTag ? S0.amazonTag(u) : u);
    const own = (c.products || []).filter(p => p && p.shown && String(p.name || "").trim()).map(p => ({ ...p, verified: true }));
    const ownNames = {}; own.forEach(p => { ownNames[String(p.name).toLowerCase()] = 1; });
    const products = own.concat(extra.filter(p => p && p.shown && String(p.name || "").trim() && !ownNames[String(p.name).toLowerCase()]));
    const isAmazon = u => /^https?:\/\/(www\.)?amazon\./i.test(String(u || ""));
    const anyAmazon = products.some(p => isAmazon(p.link));
    const cats = []; products.forEach(p => { const k = p.category || "More"; if (cats.indexOf(k) < 0) cats.push(k); });
    const subs = []; if (cat !== "All") products.forEach(p => { if ((p.category || "More") === cat && p.sub && subs.indexOf(p.sub) < 0) subs.push(p.sub); });
    const CAT_ICON = { "Books": "books", "Education tools": "pencil", "Engineering lab": "scale", "Construction & site": "hammer", "Electrical & electronics": "bolt", "Digital & subscriptions": "light", "Gadgets": "gem", "Smartphones & tablets": "key", "Computers & devices": "gear", "Travel & study abroad": "plane", "Content & creators": "star", "Home & appliances": "house" };
    const SUB_ICON = { "From our Library": "book", "Exam preparation": "cap", "English & study abroad": "globe", "Calculators": "chart", "Study desk": "lamp", "Lab safety": "shield", "Safety & PPE": "shield", "Measuring & layout": "compass", "Reading & listening": "quill", "Gift cards": "box", "Luggage & travel": "plane", "Dorm & daily life": "house" };
    const iconOf = p => p.icon || SUB_ICON[p.sub] || CAT_ICON[p.category] || "bag";
    const drawIcon = (id, size) => (window.BrialPillarIcons ? window.BrialPillarIcons.render(id, { size, strokeWidth: 1.2 }) : h(Seal, { size: Math.round(size * 0.8) }));
    const ql = q.trim().toLowerCase();
    // Platform of each product: from the catalogue, or read from its link (our own books link to Amazon).
    const platOf = p => p.platform || (/aliexpress\./i.test(p.link || "") ? "aliexpress" : /shopee\./i.test(p.link || "") ? "shopee" : /tokopedia\.|tiktok\.com/i.test(p.link || "") ? "tokopedia" : /ebay\./i.test(p.link || "") ? "ebay" : /amazon\./i.test(p.link || "") ? "amazon" : "other");
    const PLAT_ORDER = ["amazon", "aliexpress", "tokopedia", "shopee", "ebay", "other"];
    const PLAT_NAME = { amazon: "Amazon", aliexpress: "AliExpress", tokopedia: "Tokopedia", shopee: "Shopee", ebay: "eBay", other: "Other" };
    const platsHere = PLAT_ORDER.filter(k => k !== "other" && products.some(p => platOf(p) === k));
    const togglePlat = k => { setPlats(plats.indexOf(k) >= 0 ? plats.filter(x => x !== k) : plats.concat(k)); setLimit(24); };
    const shown = products.filter(p => !(cat === "All" && !ql && !ver && !plats.length && p.featured) && !(cat === "All" && !ql && ((p.category || "") === "Books" || own.indexOf(p) >= 0)) && (cat === "All" || (p.category || "More") === cat) && (sub === "All" || p.sub === sub) && (!ver || p.verified) && (!plats.length || plats.indexOf(platOf(p)) >= 0) && (!ql || ((p.name || "") + " " + (p.tagline || "") + " " + (p.brand || "") + " " + (p.category || "") + " " + (p.sub || "")).toLowerCase().indexOf(ql) >= 0));
    // Shelf order (9 Dec 2026): complete listings with a clear product photo, a big brand and a direct link first (tier q,
    // then rank), and inside every tier the platforms take turns: Amazon, AliExpress, Tokopedia, Shopee, then again.
    const rankOf = p => (typeof p.rank === "number" ? p.rank : (own.indexOf(p) >= 0 ? 90 : 0));
    const tierOf = p => (pinId && p.id === pinId ? 9 : own.indexOf(p) >= 0 ? 3 : typeof p.q === "number" ? p.q : (imgOf(p) ? 1 : 0));
    // The All view (no search) is the window display: well known lifestyle brands and the products people want first
    // (phones, audio, watches, cameras, travel bags), still complete listings first and still taking turns by platform.
    const ALLURE_BRAND = { apple: 12, samsung: 10, sony: 10, dji: 10, bose: 9, marshall: 9, gopro: 9, garmin: 9, samsonite: 9, dyson: 9, beats: 8, sennheiser: 8, kindle: 8, jbl: 8, insta360: 8, fujifilm: 8, canon: 8, nikon: 8, xiaomi: 7, huawei: 7, oppo: 7, vivo: 7, realme: 6, iqoo: 6, logitech: 6, lenovo: 6, asus: 6, dell: 6, hp: 5, casio: 6, rode: 6, shure: 6, anker: 5, soundcore: 5, keychron: 5, edifier: 5, nintendo: 8, microsoft: 7, "tp-link": 3, tapo: 3, baseus: 4, ugreen: 4, hisense: 5, sharp: 4, panasonic: 5, lg: 6, philips: 5, herschel: 7, tumi: 9, osprey: 6, jansport: 6 };
    const ALLURE_SUB = { "Smartphones": 6, "Tablets & e-readers": 5, "Audio": 5, "Wearables": 5, "Cameras": 5, "Laptops": 5, "Luggage & travel": 4, "Displays": 3, "TVs": 3, "Smart home": 3, "Gimbals & stabilizers": 3, "Microphones": 2, "Fridges & washers": 2, "Air conditioning": 2, "Kitchen & home": 2, "Power & charging": 1, "Storage & printing": -2, "Monitors & accessories": -1, "Camera support": -2, "Camera accessories": -2, "PC parts": -1, "Hand tools": -2, "Meters & testers": -2, "Wiring & connectors": -3, "Notebooks & paper": -2, "Drawing & drafting": -2, "Workbench": -2, "Safety & PPE": -3 };
    const PLAIN = /replacement|ear ?pads?|cushion|\bcase\b|cover|protector|strap|\bband\b|cable|adapter|wired|\bmount\b|holder|charger|refill|\bfilter\b|battery pack/i;
    const allure = p => (ALLURE_BRAND[String(p.brand || "").toLowerCase()] || 0) + (ALLURE_SUB[p.sub] || 0) - (PLAIN.test(p.name || "") ? 8 : 0);
    const showcase = cat === "All" && !ql;
    shown.forEach((p, i) => { p.__i = i; p.__a = showcase ? allure(p) : 0; });
    shown.sort((a, b) => (tierOf(b) - tierOf(a)) || (b.__a - a.__a) || (rankOf(b) - rankOf(a)) || (a.__i - b.__i));
    (() => {
      const out = []; let i = 0;
      while (i < shown.length) {
        let j = i; const t = tierOf(shown[i]); while (j < shown.length && tierOf(shown[j]) === t) j++;
        if (own.indexOf(shown[i]) >= 0) { out.push(...shown.slice(i, j)); i = j; continue; }
        const lanes = PLAT_ORDER.map(k => shown.slice(i, j).filter(p => platOf(p) === k)).filter(l => l.length);
        // Take turns by platform; inside a lane skip ahead (a few places) so the same brand does not sit side by side.
        const brandOf = p => String(p.brand || p.store || "").toLowerCase();
        while (lanes.some(l => l.length)) lanes.forEach(l => {
          if (!l.length) return;
          const recent = out.slice(-3).map(brandOf), recentSub = showcase ? out.slice(-2).map(p => p.sub) : [];
          let k = l.findIndex((p, n) => n < 40 && (!brandOf(p) || recent.indexOf(brandOf(p)) < 0) && recentSub.indexOf(p.sub) < 0);
          if (k < 0) k = l.findIndex((p, n) => n < 40 && (!brandOf(p) || recent.indexOf(brandOf(p)) < 0));
          if (k < 0) k = 0;
          out.push(l.splice(k, 1)[0]);
        });
        i = j;
      }
      shown.splice(0, shown.length, ...out);
    })();
    const page = shown.slice(0, limit);
    const featured = products.filter(p => p.featured);
    const partners = window.BrialPartnersFor ? window.BrialPartnersFor("venture") : null;
    // Book photos have a lighter 560 px copy for the cards; free titles (an open access paper, a free eBook) carry their own button text in cta.
    const lite = u => String(u || "").replace(/^\/library\/([a-z0-9-]+-photo)\.jpg$/, "/library/thumb/$1.jpg");
    const goShelf = (e, k) => { if (e) e.preventDefault(); if (k === "photos") { pickView("photos"); return; } const el = document.getElementById("venture-products"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "smooth" }); };
    const hideAmt = !!c.hideAmounts;
    const n = st.income.length;
    const total = st.income.reduce((a, x) => a + (Number(x.amount) || 0), 0);
    const usd = v => "$" + Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pad = "clamp(20px, 4vw, 56px)";
    const eyebrow = t => h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.24em", textTransform: "uppercase" } }, t);
    const h2 = t => h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(32px, 4.4vw, 54px)", lineHeight: 1.08, margin: "18px 0 0", color: CREAM } }, t);
    const goldBtn = (href, label) => h("a", { href, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, label);
    const goLedger = () => { try { history.pushState({ brialView: "proof" }, "", "/proof"); window.dispatchEvent(new PopStateEvent("popstate", { state: { brialView: "proof" } })); } catch (e) { location.href = "/proof"; } };
    const steps = anyAmazon ? [
      { n: "01", t: "Curate", d: "Our own books, and the references and tools we trust in our own lab and studies. Nothing is listed only because it pays." },
      { n: "02", t: "Buy where you shop", d: "Each link opens Amazon, AliExpress or Shopee, where you buy as usual, at the same price, with the store's own delivery and returns." },
      { n: "03", t: "Return", d: "The store pays the endowment a small commission. It is recorded on the open ledger and supports the programmes and the work of running them." }
    ] : [
      { n: "01", t: "Make", d: "Products chosen and made with care, honestly priced and honestly described, under the endowment's name." },
      { n: "02", t: "Sell", d: "They are sold online, through our own shop and trusted marketplaces, and delivered to the buyer." },
      { n: "03", t: "Return", d: "A share of the profit is given to the endowment and recorded on the open ledger, to support its programmes and the work of running it." }
    ];
    const imgOf = p => (p.photo && (p.photo.url || p.photo.path) ? (p.photo.url || (window.brialSupabase ? window.brialSupabase.publicUrl(p.photo.path) : "")) : "");

    return h("div", { style: { minHeight: "100vh", background: NAVY, color: CREAM, fontFamily: sans, animation: "fadeIn 0.5s ease both", overflowX: "clip" }, "data-screen-label": "The Venture" },
      h("style", null, ".b-vn-card{transition:border-color .25s ease,transform .25s ease,box-shadow .25s ease}.b-vn-card:hover{border-color:rgba(201,169,97,.55)!important;transform:translateY(-3px);box-shadow:0 26px 50px -30px rgba(0,0,0,.9)}.b-vn-buy:hover,.b-vn-card:hover .b-vn-buy{background:" + GOLD + "!important;color:" + NAVY + "!important}.b-vn-chip{transition:background .2s,color .2s,border-color .2s}.b-vn-chip:hover{border-color:rgba(201,169,97,.7)!important;color:#E4C989!important}.b-vn-q::placeholder{color:rgba(232,228,220,.45)}.b-vn-q:focus{outline:none;border-color:" + GOLD + "!important}.b-vn-feat:hover{border-color:rgba(201,169,97,.7)!important}.b-vn-tabs::-webkit-scrollbar{display:none}.b-vn-buy{min-height:40px;display:inline-flex!important;align-items:center;justify-content:center}.b-vn-card img{transition:transform .5s ease}.b-vn-card:hover img{transform:scale(1.03)}.b-vn-title{overflow-wrap:anywhere}.b-vn-chip:focus-visible,.b-vn-buy:focus-visible,.b-vn-q:focus-visible{outline:2px solid #C9A961;outline-offset:2px}@media (max-width:1024px) and (min-width:561px){.b-vn-grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))!important}}@media (max-width:1100px){.b-vn-filters{position:sticky;top:72px;z-index:30;background:rgba(10,22,40,0.95);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);padding:10px 4px;margin-left:-4px;margin-right:-4px}.b-vn-tabs{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;max-width:100%;padding-bottom:2px;-webkit-mask-image:linear-gradient(90deg,#000 90%,transparent);mask-image:linear-gradient(90deg,#000 90%,transparent)}.b-vn-tabs>*{flex-shrink:0!important;white-space:nowrap;scroll-snap-align:start}.b-vn-filters>.b-vn-tabs:first-child{flex:1 1 100%;min-width:0}}@media (max-width:760px){.b-vn-filters{top:64px}.b-vn-tabs .b-vn-chip{padding:8px 12px!important;font-size:12px!important}.b-vn-filters>.b-vn-q{padding:10px 12px!important;font-size:14px!important}.b-vn-tabs{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity;max-width:100%;padding-bottom:2px;-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}.b-vn-tabs>*{flex-shrink:0!important;white-space:nowrap;scroll-snap-align:start}.b-vn-filters{gap:10px!important}.b-vn-filters>.b-vn-q{flex:1 1 100%!important;width:100%}}@media (max-width:1024px){.b-vn-featgrid{display:flex!important;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;gap:12px!important;padding-bottom:4px}.b-vn-featgrid::-webkit-scrollbar{display:none}.b-vn-featgrid>*{flex:0 0 31%;scroll-snap-align:start}}@media (max-width:760px){.b-vn-featgrid>*{flex-basis:44%}}@media (max-width:560px){.b-vn-featgrid>*{flex-basis:72%}.b-vn-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}.b-vn-body{padding:11px 11px 12px!important}.b-vn-title{font-size:16px!important;line-height:1.22!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.b-vn-tag{font-size:12px!important;line-height:1.5!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.b-vn-eye{font-size:8.5px!important;letter-spacing:.12em!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.b-vn-foot{padding-top:12px!important}.b-vn-foot>span:empty{display:none}.b-vn-buy{width:100%;padding:10px 4px!important;font-size:9px!important;letter-spacing:.05em!important;min-height:44px;white-space:nowrap}.b-vn-badge{font-size:8px!important;padding:3px 5px!important;letter-spacing:.1em!important}.b-vn-credit{font-size:7.5px!important;padding:10px 6px 4px!important}.b-vn-pick{font-size:8.5px!important;letter-spacing:.1em!important}.b-vn-more{width:100%}}@media (prefers-reduced-motion:reduce){.b-vn-card,.b-vn-card:hover{transition:none;transform:none}}"),
      h("div", { style: { position: "sticky", top: 0, zIndex: 40, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "16px " + pad, background: "rgba(10,22,40,0.88)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", borderBottom: "1px solid rgba(201,169,97,0.18)" } },
        h("button", { onClick: onExit, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.25)", color: "rgba(232,228,220,0.8)", padding: "9px 16px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", minHeight: 40, flexShrink: 0 }, "aria-label": "Return to the Endowment" }, "←", h("span", { className: "b-hide-sm" }, " Return to the Endowment")),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12, minWidth: 0 } },
          h(Seal, { size: 26 }),
          h("span", { className: "b-tr-tag", style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.2em", color: "rgba(232,228,220,0.7)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "PILLAR · " + tag))),

      // Hero
      photos ? null : h("div", { style: { padding: "clamp(56px, 8vw, 110px) " + pad + " clamp(50px, 7vw, 80px)", maxWidth: 1280, margin: "0 auto" } },
        eyebrow("§ The Trading Pillar · Usaha"),
        h("h1", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(50px, 7.4vw, 104px)", lineHeight: 0.98, letterSpacing: "-0.02em", margin: "26px 0 0" } }, name + "."),
        h("p", { style: { fontFamily: serif, fontStyle: "italic", fontSize: "clamp(20px, 2.3vw, 27px)", color: "rgba(232,228,220,0.75)", margin: "24px 0 0", maxWidth: 680, lineHeight: 1.45 } }, anyAmazon ? "A curated shelf for engineers, researchers and students. Buy what you need on Amazon, eBay or AliExpress, at the usual price, and a commission comes home to the endowment." : "The pillar that trades. Good things, sold honestly, and a share of what they earn comes home to the endowment."),
        partners && partners.length ? h("div", { style: { maxWidth: 520 } }, window.BrialPartnerStrip(partners, { marginTop: 30 })) : null,
        settled && products.length ? h("div", { style: { display: "flex", gap: "clamp(22px, 4vw, 48px)", marginTop: 34, flexWrap: "wrap" } },
          [[products.length, "Products on the shelf"], [cats.length, "Departments"], [products.filter(p => (p.sub === "From our Library" || p.category === "From our Library") && p.kind !== "article").length, "Books of our own"], [desk ? photoTotal : 0, "Stock images"]].filter(x => x[0]).map(x => h("div", { key: x[1] },
            h("div", { style: { fontFamily: serif, fontSize: "clamp(34px, 4vw, 48px)", lineHeight: 1, color: CREAM } }, typeof x[0] === "number" ? fmtNum(x[0]) : x[0]),
            h("div", { style: { fontFamily: mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)", marginTop: 8 } }, x[1])))) : null,
        !settled ? null : h("div", { style: { display: "flex", gap: 16, marginTop: 40, flexWrap: "wrap", alignItems: "center" } },
          products.length ? h("a", { href: "#venture-products", onClick: goShelf, style: { display: "inline-block", background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", textDecoration: "none", padding: "17px 30px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Browse the shelf ↓") : null,
          desk ? h("a", { href: "/photography", onClick: e => goShelf(e, "photos"), style: { display: "inline-block", border: "1px solid rgba(201,169,97,0.55)", color: "#E4C989", textDecoration: "none", padding: "16px 29px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "See our photography") : null,
          storeLink ? goldBtn(storeLink, "Visit the store ↗") : null,
          h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.6)", textTransform: "uppercase" } }, c.location || "Online, delivered worldwide"))),

      // Products: featured books, then the shelf with collections and a search
      (photos ? !desk : !settled) ? h("div", { key: "wait", id: "venture-products", "aria-busy": "true", style: { minHeight: "100vh" } }) : h("div", { key: "shelf", id: "venture-products", style: { background: "rgba(232,228,220,0.02)", borderTop: "1px solid rgba(201,169,97,0.14)", borderBottom: "1px solid rgba(201,169,97,0.14)", padding: (photos ? "clamp(34px, 4vw, 54px) " : "clamp(60px, 8vw, 100px) ") + pad + (photos ? " clamp(70px, 9vw, 120px)" : "") } },
        desk ? h("div", { role: "tablist", "aria-label": "The Venture", className: "b-vn-rooms", onKeyDown: e => { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; const k = room === "shelf" ? "photos" : "shelf"; pickView(k); const b = document.getElementById("vn-tab-" + k); if (b) b.focus(); } },
          h("style", null, ".b-vn-rooms{max-width:1280px;margin:0 auto clamp(40px,5vw,64px);display:flex;gap:clamp(24px,4vw,52px);border-bottom:1px solid rgba(201,169,97,.25)}.b-vn-rooms button{display:flex;align-items:baseline;gap:10px;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;padding:0 0 16px;min-height:52px;cursor:pointer;color:rgba(232,228,220,.68);font:400 clamp(24px,2.8vw,34px)/1.1 " + serif + ";transition:color .2s,border-color .2s}.b-vn-rooms button:hover{color:" + CREAM + "}.b-vn-rooms button[aria-selected=true]{color:" + CREAM + ";border-color:" + GOLD + "}.b-vn-rooms button span{font:400 13px " + sans + ";color:rgba(232,228,220,.66)}.b-vn-rooms button:focus-visible{outline:2px solid " + GOLD + ";outline-offset:4px}"),
          [["shelf", "The shelf", settled ? products.length.toLocaleString("en-US") : ""], ["photos", "Photography", photoTotal]].map(x => h("button", { key: x[0], id: "vn-tab-" + x[0], type: "button", role: "tab", "aria-selected": room === x[0], "aria-controls": "vn-panel-" + x[0], tabIndex: room === x[0] ? 0 : -1, onClick: () => pickView(x[0]) }, x[1], x[2] ? h("span", null, x[2]) : null))) : null,
        photos ? h(PhotoDesk, { data: desk, platforms: window.BrialStore.getPhotoPlatforms(), total: photoTotal }) : null,
        h("div", { id: "vn-panel-shelf", role: desk ? "tabpanel" : undefined, "aria-labelledby": desk ? "vn-tab-shelf" : undefined, style: { maxWidth: 1280, margin: "0 auto", display: room === "photos" ? "none" : undefined } },
          eyebrow(anyAmazon ? "§ The shelf" : "§ The products"),
          h2(products.length ? (anyAmazon ? "Chosen with care. Bought where you trust." : "Made to be worth having.") : "The first products are on their way."),
          !products.length ? h("p", { style: { fontFamily: sans, fontSize: 14.5, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.7)", maxWidth: 620, margin: "18px 0 0" } }, "The Venture is preparing its first products. They will appear here, each with a link to where it can be bought.") : null,

          // featured: our own books
          featured.length ? h("div", { style: { marginTop: 44 } },
            h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(232,228,220,0.6)" } }, "Written by the endowment"),
            h("div", { className: "b-vn-featgrid", style: { display: "grid", gridTemplateColumns: "repeat(" + Math.min(Math.max(featured.length, 3), 5) + ", minmax(0, 1fr))", gap: 16, marginTop: 16 } },
              featured.map(p => {
                const buy = p.soldOut ? "" : tagUrl(safe(p.link));
                return h("a", { key: "f" + p.id, className: "b-vn-feat b-vn-card", href: buy || undefined, target: "_blank", rel: "noopener noreferrer" + (p.cta ? "" : " sponsored"), style: { display: "flex", flexDirection: "column", textDecoration: "none", color: CREAM, background: "linear-gradient(170deg, rgba(201,169,97,0.14), rgba(20,36,66,0.55) 55%)", border: "1px solid rgba(201,169,97,0.35)", minWidth: 0 } },
                  imgOf(p) ? h("div", { style: { aspectRatio: "1 / 1", overflow: "hidden", borderBottom: "1px solid rgba(201,169,97,0.35)", background: "#0A1628" } },
                      h("img", { src: lite(imgOf(p)), onError: e => { if (e.currentTarget.getAttribute("src") !== imgOf(p)) e.currentTarget.src = imgOf(p); }, alt: p.name, width: 560, height: 560, loading: "lazy", style: { width: "100%", height: "100%", objectFit: "cover", display: "block" } }))
                    : h("div", { style: { aspectRatio: "1 / 1", display: "flex", alignItems: "center", justifyContent: "center", color: GOLD, background: "rgba(10,22,40,0.6)" } }, drawIcon(iconOf(p), 64)),
                  h("div", { style: { padding: "18px 18px 20px", display: "flex", flexDirection: "column", flex: 1, minWidth: 0 } },
                    h("div", { style: { fontFamily: serif, fontSize: 21, lineHeight: 1.16, overflowWrap: "break-word", textWrap: "balance" } }, p.name),
                    p.tagline ? h("div", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.6, color: "rgba(232,228,220,0.7)", margin: "8px 0 16px" } }, p.tagline) : null,
                    buy ? h("div", { style: { fontFamily: mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "#E4C989", marginTop: "auto" } }, (p.cta || (isAmazon(buy) ? "View on Amazon" : "Buy")) + " ↗") : null));
              }))) : null,

          // collections and search
          products.length ? h("div", { className: "b-vn-filters", style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginTop: featured.length ? 56 : 40 } },
            h("div", { role: "tablist", "aria-label": "Departments", className: "b-vn-tabs", style: { display: "flex", gap: 8, flexWrap: "wrap" } },
              ["All"].concat(cats).map(k => {
                const on = cat === k, cnt = k === "All" ? products.filter(p => (p.category || "") !== "Books" && own.indexOf(p) < 0).length : products.filter(p => (p.category || "More") === k).length;
                return h("button", { key: k, role: "tab", "aria-selected": on, className: "b-vn-chip", onClick: () => pickCat(k), style: { cursor: "pointer", border: "1px solid " + (on ? GOLD : "rgba(232,228,220,0.2)"), background: on ? "rgba(201,169,97,0.16)" : "transparent", color: on ? "#E4C989" : "rgba(232,228,220,0.78)", padding: "9px 14px", fontFamily: sans, fontSize: 12.5, fontWeight: 500, minHeight: 40 } }, k, h("span", { style: { fontFamily: mono, fontSize: 10, marginLeft: 8, opacity: 0.7 } }, fmtNum(cnt)));
              })),
            h("input", { className: "b-vn-q", type: "search", value: q, onChange: e => { setQ(e.target.value); setLimit(24); }, placeholder: "Search the shelf", "aria-label": "Search the shelf", style: { flex: "0 1 280px", minWidth: 0, background: "rgba(10,22,40,0.6)", border: "1px solid rgba(232,228,220,0.2)", color: CREAM, padding: "11px 14px", fontFamily: sans, fontSize: 14, minHeight: 42 } })) : null,

          subs.length > 1 ? h("div", { "aria-label": "Sub-categories", className: "b-vn-tabs b-vn-subs", style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(201,169,97,0.14)" } },
            ["All"].concat(subs).map(k => {
              const on = sub === k;
              return h("button", { key: k, className: "b-vn-chip", onClick: () => { setSub(k); setLimit(24); }, "aria-pressed": on, style: { cursor: "pointer", border: "1px solid " + (on ? "rgba(201,169,97,0.7)" : "rgba(232,228,220,0.14)"), background: on ? "rgba(201,169,97,0.1)" : "rgba(232,228,220,0.03)", color: on ? "#E4C989" : "rgba(232,228,220,0.7)", padding: "6px 12px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", minHeight: 34 } }, k === "All" ? "All " + cat : k);
            })) : null,
          products.length ? h("div", { "aria-label": "Filter by store", className: "b-vn-tabs b-vn-plats", style: { display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 14, paddingTop: 14, borderTop: "1px solid rgba(201,169,97,0.14)" } },
            h("button", { key: "ver", className: "b-vn-chip", onClick: () => { setVer(!ver); setLimit(24); }, "aria-pressed": ver, title: "Only products sold by the brand's own official store, checked by The Brial Endowment", style: { cursor: "pointer", border: "1px solid " + (ver ? GOLD : "rgba(201,169,97,0.4)"), background: ver ? "rgba(201,169,97,0.2)" : "rgba(201,169,97,0.05)", color: ver ? "#E4C989" : "rgba(232,228,220,0.82)", padding: "6px 12px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", minHeight: 34 } }, "\u2713 Verified original"),
            h("span", { style: { width: 1, height: 22, background: "rgba(232,228,220,0.16)", margin: "0 6px" } }),
            platsHere.map(k => {
              const on = plats.indexOf(k) >= 0;
              return h("button", { key: k, className: "b-vn-chip", onClick: () => togglePlat(k), "aria-pressed": on, style: { cursor: "pointer", border: "1px solid " + (on ? "rgba(201,169,97,0.7)" : "rgba(232,228,220,0.14)"), background: on ? "rgba(201,169,97,0.1)" : "rgba(232,228,220,0.03)", color: on ? "#E4C989" : "rgba(232,228,220,0.7)", padding: "6px 12px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", minHeight: 34 } }, (on ? "\u2713 " : "") + PLAT_NAME[k]);
            }),
            (ver || plats.length) ? h("button", { key: "clr", className: "b-vn-chip", onClick: () => { setVer(false); setPlats([]); setLimit(24); }, style: { cursor: "pointer", border: "none", background: "transparent", color: "rgba(232,228,220,0.55)", padding: "6px 8px", fontFamily: mono, fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", textDecoration: "underline", minHeight: 34 } }, "Clear") : null) : null,
          products.length && shown.length ? h("div", { style: { fontFamily: mono, fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.5)", marginTop: 18 } }, "Showing " + fmtNum(page.length) + " of " + fmtNum(shown.length)) : null,
          products.length ? (shown.length
            ? h("div", { className: "b-vn-grid", style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(250px, 100%), 1fr))", gap: 16, marginTop: 14 } },
                page.map(p => {
                  const img = imgOf(p), buy = p.soldOut ? "" : tagUrl(safe(p.link)), amz = isAmazon(buy), ali = /^https?:\/\/([a-z0-9-]+\.)*aliexpress\.com\//i.test(buy), pl = platOf(p), plName = PLAT_NAME[pl] || "the store";
                  const isPin = pinId && p.id === pinId;
                  return h("article", { key: p.id, id: isPin ? "venture-pinned" : undefined, className: "b-vn-card", style: { display: "flex", flexDirection: "column", background: "rgba(20,36,66,0.45)", border: isPin ? "1px solid " + GOLD : "1px solid rgba(201,169,97,0.2)", boxShadow: isPin ? "0 0 0 3px rgba(201,169,97,0.25)" : undefined, minWidth: 0 } },
                    img ? h("div", { style: { position: "relative", aspectRatio: "1 / 1", background: "linear-gradient(160deg, #16294A, #0A1628 70%)", overflow: "hidden" } },
                        p.photo && p.photo.fit === "contain" ? h("img", { src: img, alt: "", "aria-hidden": "true", loading: "lazy", style: { position: "absolute", inset: "-8%", width: "116%", height: "116%", objectFit: "cover", filter: "blur(18px) brightness(0.55)", display: "block" } }) : null,
                        h("img", { src: lite(img), alt: (p.photo && p.photo.illustration ? "Illustration of " : "") + p.name, loading: "lazy", referrerPolicy: "no-referrer", style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.photo && p.photo.fit === "contain" ? "contain" : "cover", display: "block" } }),
                        p.photo && p.photo.credit ? h("a", { href: safe(p.photo.credit.source), target: "_blank", rel: "noopener noreferrer", className: "b-vn-credit", title: "Real product photo shared under an open licence. The model shown may differ from the current listing.", style: { position: "absolute", left: 0, right: 0, bottom: 0, padding: "14px 10px 7px", fontFamily: mono, fontSize: 9, letterSpacing: "0.06em", lineHeight: 1.4, color: "rgba(244,240,232,0.85)", textDecoration: "none", background: "linear-gradient(to top, rgba(10,22,40,0.85), rgba(10,22,40,0))", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "Photo: " + p.photo.credit.author + " · " + p.photo.credit.license + " · Wikimedia Commons") : null,
                        p.verified ? h("span", { className: "b-vn-badge", title: own.indexOf(p) >= 0 ? "Our own work, from The Brial Endowment Library" : p.verified ? "Sold by the brand's own official store on " + plName + ", checked by The Brial Endowment" : plName, style: { position: "absolute", right: 10, top: 10, fontFamily: mono, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: p.verified ? "#0A1628" : "#F4F0E8", background: p.verified ? "rgba(228,201,137,0.92)" : "rgba(10,22,40,0.72)", border: "1px solid rgba(201,169,97,0.45)", padding: "4px 7px" } }, p.verified ? "\u2713 Verified original" : plName) : null,
                        (pl !== "amazon" && pl !== "other") ? h("span", { className: "b-vn-badge", style: { position: "absolute", left: 10, top: 10, fontFamily: mono, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "#F4F0E8", background: "rgba(10,22,40,0.72)", border: "1px solid rgba(201,169,97,0.3)", padding: "4px 7px" } }, plName + (p.region === "ID" ? " ID" : "")) : null,
                        p.photo && p.photo.illustration ? h("span", { className: "b-vn-badge", title: "Representative illustration. See the real product photos on Amazon.", style: { position: "absolute", left: 10, bottom: 10, fontFamily: mono, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: "#F4F0E8", background: "rgba(10,22,40,0.72)", border: "1px solid rgba(201,169,97,0.45)", padding: "4px 7px" } }, "Illustration") : null)
                      : (window.BrialSketch && p.sketch
                        ? h("div", { style: { position: "relative", aspectRatio: "1 / 1", overflow: "hidden", borderBottom: "1px solid rgba(201,169,97,0.14)" } },
                            window.BrialSketch.plate(p.sketch, { uid: p.id, label: "Line drawing: " + p.name, caption: "FIG. " + String(p.id || "").replace(/\D/g, "").replace(/^0+/, "") + " \u00b7 " + String(p.sub || p.category || "").toUpperCase().slice(0, 24) }),
                            p.soldOut ? h("span", { style: { position: "absolute", top: 12, left: 12, fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "#E4C989" } }, "Sold out") : null)
                        : h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 20px 0" } },
                          h("div", { style: { width: 52, height: 52, display: "flex", alignItems: "center", justifyContent: "center", color: GOLD, border: "1px solid rgba(201,169,97,0.28)", background: "rgba(10,22,40,0.55)" } }, drawIcon(iconOf(p), 34)),
                          p.soldOut ? h("span", { style: { fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "#E4C989" } }, "Sold out") : null)),
                    h("div", { className: "b-vn-body", style: { padding: "16px 20px 20px", display: "flex", flexDirection: "column", flex: 1 } },
                      isPin ? h("div", { className: "b-vn-pick", style: { fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "#0A1628", background: GOLD, alignSelf: "flex-start", padding: "4px 8px", marginBottom: 10 } }, "\u2605 You were looking at this") : null,
                      (p.sub || p.category) ? h("div", { className: "b-vn-eye", style: { fontFamily: mono, fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase", color: "rgba(232,228,220,0.55)" } }, (typeof p.rank === "number" && p.rank >= 80 || p.pick) ? h("span", { style: { color: GOLD, marginRight: 8 } }, "\u2605 Editor\u2019s pick \u00b7") : null, p.sub || p.category) : null,
                      h("h3", { className: "b-vn-title", style: { fontFamily: serif, fontWeight: 400, fontSize: 22, lineHeight: 1.18, margin: p.category ? "8px 0 0" : 0, color: CREAM } }, p.name),
                      p.tagline ? h("p", { className: "b-vn-tag", style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.65, color: "rgba(232,228,220,0.68)", margin: "8px 0 0" } }, p.tagline) : null,
                      h("div", { className: "b-vn-foot", style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: "auto", paddingTop: 18, flexWrap: "wrap" } },
                        p.price ? h("span", { style: { fontFamily: serif, fontSize: 22, color: GOLD } }, p.price) : h("span", null),
                        buy ? h("a", { className: "b-vn-buy", href: buy, target: "_blank", rel: "noopener noreferrer" + (p.cta ? "" : " sponsored"), "aria-label": p.cta ? p.cta + ": " + p.name : (pl !== "other" ? "View " + p.name + " on " + plName : "Buy " + p.name), style: { display: "inline-block", border: "1px solid " + GOLD, color: "#E4C989", textDecoration: "none", padding: "10px 16px", fontFamily: mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", transition: "background .2s, color .2s" } }, (p.cta || (pl !== "other" ? "View on " + plName : "Buy")) + " ↗")
                            : h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: "rgba(232,228,220,0.5)" } }, p.soldOut ? "Sold out" : "Coming soon"))));
                }))
            : h("p", { style: { fontFamily: sans, fontSize: 14, fontWeight: 300, color: "rgba(232,228,220,0.65)", margin: "28px 0 0" } }, "Nothing on the shelf matches that search.")) : null,
          shown.length > page.length ? h("div", { style: { textAlign: "center", marginTop: 30 } },
            h("button", { className: "b-vn-chip b-vn-more", onClick: () => setLimit(limit + 24), style: { cursor: "pointer", background: "transparent", border: "1px solid " + GOLD, color: "#E4C989", padding: "14px 28px", fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Show more (" + fmtNum(shown.length - page.length) + " left)")) : null,

          anyAmazon ? h("p", { style: { fontFamily: sans, fontSize: 12, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.6)", maxWidth: 760, margin: "34px 0 0", borderTop: "1px solid rgba(201,169,97,0.14)", paddingTop: 18 } }, "As an Amazon Associate, The Brial Endowment earns from qualifying purchases. Items marked Shopee ID link to Shopee Indonesia through the Shopee Affiliate Program, for buyers in Indonesia, and the endowment earns a commission from qualifying purchases there too. Verified original means the product is sold by the brand's own official store on that platform, checked by The Brial Endowment. Our own books carry the same mark because the endowment publishes them itself. Items marked AliExpress or Official store link to AliExpress through its affiliate programme (Official store means the item is sold by the brand's own verified store there), and the endowment also earns a commission from qualifying purchases there; their photos come from AliExpress and their prices, shipping and sellers are set on AliExpress. Items marked eBay link to eBay through the eBay Partner Network, and the endowment earns a commission from qualifying purchases there; they come from the brand's own or brand-authorised store on eBay, their photos come from the eBay listing, and prices, condition and shipping are set on eBay. Prices and availability are set by Amazon and shown on Amazon. Links to search results open Amazon's current listings for that item. Images marked Illustration are representative pictures made for The Brial Endowment, not photos of a specific listing; the real product photos are on Amazon. Photos with a credit line are real product photos shared under open licences on Wikimedia Commons, credited to their photographers; the model pictured may differ from the current version on Amazon.") : null)),


      // How it works, the quote, contributions, stories and the call to action belong to the shelf, not to the photography portfolio
      photos ? null : h(React.Fragment, null,
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 100px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", borderTop: "1px solid rgba(201,169,97,0.18)", paddingTop: "clamp(50px, 7vw, 80px)" } },
          eyebrow("§ How the pillar works"),
          c.intro ? h("p", { style: { fontFamily: sans, fontSize: 15, fontWeight: 300, lineHeight: 1.8, color: "rgba(232,228,220,0.75)", maxWidth: 720, margin: "22px 0 0", textWrap: "pretty" } }, c.intro) : null,
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))", gap: 14, marginTop: 44 } },
            steps.map(f => h("div", { key: f.n, style: { border: "1px solid rgba(201,169,97,0.22)", background: "rgba(232,228,220,0.04)", padding: "26px 24px" } },
              h("div", { style: { fontFamily: mono, fontSize: 11, color: GOLD, letterSpacing: "0.14em" } }, f.n),
              h("div", { style: { fontFamily: serif, fontSize: 23, marginTop: 12 } }, f.t),
              h("div", { style: { fontFamily: sans, fontSize: 13, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.65)", marginTop: 10 } }, f.d)))), h("div", { style: { marginTop: 34, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 } },
            h("span", { style: { fontFamily: mono, fontSize: 11, color: "rgba(232,228,220,0.6)", letterSpacing: "0.18em", textTransform: "uppercase", marginRight: 6 } }, "Follow the shelf"),
            [["https://www.amazon.com/shop/brialendowment", "Our Amazon storefront"], ["https://www.pinterest.com/brialendowment/", "Pinterest, worldwide"], ["https://id.pinterest.com/brialbisnis/", "Pinterest Indonesia, Shopee picks"]].map(([u, t]) => h("a", { key: u, className: "b-vn-chip", href: u, target: "_blank", rel: "noopener", style: { border: "1px solid rgba(201,169,97,0.45)", color: "#E4C989", textDecoration: "none", padding: "11px 18px", fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase" } }, t))))),

      // Quote
      h("div", { style: { padding: "clamp(70px, 9vw, 110px) " + pad } },
        h("div", { style: { maxWidth: 900, margin: "0 auto", textAlign: "center" } },
          h(Seal, { size: 34 }),
          h("blockquote", { style: { fontFamily: serif, fontStyle: "italic", fontWeight: 300, fontSize: "clamp(24px, 3.2vw, 38px)", lineHeight: 1.5, color: CREAM, margin: "34px 0 0" } }, "“God has made ", h("em", { style: { color: GOLD } }, "trade lawful"), ".”"),
          h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 30 } }, "Al-Baqarah 2:275"))),

      // Returned to the endowment
      h("div", { style: { padding: "0 " + pad + " clamp(70px, 9vw, 110px)" } },
        h("div", { style: { maxWidth: 1280, margin: "0 auto", border: "1px solid rgba(201,169,97,0.3)", background: "rgba(20,36,66,0.45)", padding: "clamp(28px, 4vw, 48px)" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "end", gap: 24, flexWrap: "wrap" } },
            h("div", { style: { minWidth: 0 } },
              eyebrow("§ Returned to the endowment"),
              hideAmt
                ? (n ? h("div", { style: { fontFamily: serif, fontSize: "clamp(48px, 6vw, 80px)", lineHeight: 1, marginTop: 16, color: CREAM } }, n + " " + (n === 1 ? "contribution" : "contributions")) : null)
                : h("div", { style: { fontFamily: serif, fontSize: "clamp(48px, 6vw, 80px)", lineHeight: 1, marginTop: 16, color: CREAM } }, usd(total)),
              (!hideAmt || n) ? h("div", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(232,228,220,0.66)", marginTop: 10 } }, hideAmt ? "Each one verified on the open ledger" : n + " " + (n === 1 ? "contribution" : "contributions") + " · verified on the open ledger") : null),
            h("button", { onClick: goLedger, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "13px 22px", cursor: "pointer", fontFamily: mono, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" } }, "Open ledger →")),
          n
            ? h("div", { style: { marginTop: 28, borderTop: "1px solid rgba(201,169,97,0.18)" } },
                st.income.slice(0, 12).map(x => h("div", { key: x.id, style: { display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", padding: "14px 0", borderBottom: "1px solid rgba(201,169,97,0.12)" } },
                  h("span", { style: { fontFamily: sans, fontSize: 14, color: "rgba(232,228,220,0.85)" } }, x.period || fmtDate(x.date)),
                  h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.14em", color: "rgba(232,228,220,0.66)" } }, (x.txRef || "") + " · " + fmtDate(x.date)),
                  hideAmt ? null : h("span", { style: { fontFamily: serif, fontSize: 20, color: GOLD } }, usd(x.amount)))))
            : h("p", { style: { fontFamily: sans, fontSize: 14, fontWeight: 300, color: "rgba(232,228,220,0.6)", margin: "22px 0 0", maxWidth: 620, lineHeight: 1.7 } }, "The first contribution will appear here, and on the open ledger, as soon as it is made."))),

      h(Stories, { articles: c.articles, title: "From the workshop.", shareKey: "venture" }),

      // Call to action
      h("div", { style: { padding: "clamp(70px, 10vw, 120px) " + pad, textAlign: "center" } },
        eyebrow("Shop with purpose"),
        h("h2", { style: { fontFamily: serif, fontWeight: 400, fontSize: "clamp(30px, 4.4vw, 52px)", margin: "20px 0 0", lineHeight: 1.1 } }, "Buy something good.", h("br", null), h("em", { style: { fontStyle: "italic" } }, "Let it keep giving.")),
        h("div", { style: { display: "flex", justifyContent: "center", gap: 20, marginTop: 44, flexWrap: "wrap" } },
          storeLink ? goldBtn(storeLink, "Visit the store ↗") : (products.length ? h("a", { href: "#venture-products", onClick: goShelf, style: { display: "inline-block", background: `linear-gradient(120deg, #EAD9A8, ${GOLD} 55%, #B08F4C)`, color: "#131A33", textDecoration: "none", padding: "17px 34px", fontFamily: sans, fontSize: 12.5, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Browse the shelf ↑") : null),
          onDonate ? h("button", { onClick: onDonate, style: { background: "transparent", border: "1px solid rgba(232,228,220,0.3)", color: CREAM, padding: "17px 34px", cursor: "pointer", fontFamily: sans, fontSize: 12.5, fontWeight: 500, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Give to the endowment") : null),
        h("p", { style: { fontFamily: sans, fontSize: 12, fontWeight: 300, lineHeight: 1.7, color: "rgba(232,228,220,0.66)", maxWidth: 640, margin: "34px auto 0" } }, "A purchase is a sale, not a donation, and is made with the shop where you buy it. A share of The Venture's profit, not of each sale, is given to the endowment to support its programmes and the work of running it. Gifts made to the endowment itself go entirely to its charitable work and its permanent principal."))),

      h("div", { style: { borderTop: "1px solid rgba(201,169,97,0.2)", padding: "26px " + pad, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" } },
        h("span", { style: { fontFamily: mono, fontSize: 11, letterSpacing: "0.16em", color: "rgba(232,228,220,0.66)" } }, "© MMXXVI · THE BRIAL ENDOWMENT"),
        h("span", { style: { fontFamily: serif, fontStyle: "italic", fontSize: 14, color: "rgba(232,228,220,0.66)" } }, "Honest trade, lasting good.")));
  };

  window.BrialStories = Stories;
  window.WorshipPage = WorshipPage;
  window.WaterPage = WaterPage;
  window.BrialPillarPages = { worship: WorshipPage, water: WaterPage, hospitals: HospitalsPage, schools: SchoolsPage, livestock: LivestockPage, infra: InfraPage, transport: TransportPage, venture: VenturePage, foodclothing: FoodClothingPage };
})();
