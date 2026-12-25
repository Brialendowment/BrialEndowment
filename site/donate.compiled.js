(function(){
const {
  useState: useStateD,
  useEffect: useEffectD,
  useMemo: useMemoD,
  useRef: useRefD
} = React;

// ============================================================
// DONATE PAGE — wallet, QR, how-to, form, thank you
// ============================================================

const useDonateStore = () => {
  const [, tick] = useStateD(0);
  useEffectD(() => {
    const h = () => tick(t => t + 1);
    window.addEventListener("brial:change", h);
    return () => window.removeEventListener("brial:change", h);
  }, []);
  return window.BrialStore;
};

// USDT network label from the configured network (BEP-20 since Oct 2026; the exchange gives one address per network)
const usdtNet = n => {
  const s = String(n || "");
  if (/bep|bsc|bnb|binance/i.test(s)) return { code: "BEP-20", chain: "BNB Smart Chain" };
  if (/polygon|matic/i.test(s)) return { code: "Polygon", chain: "Polygon PoS" };
  if (/arb/i.test(s)) return { code: "Arbitrum", chain: "Arbitrum One" };
  if (/trc|tron/i.test(s)) return { code: "TRC-20", chain: "Tron" };
  return { code: "ERC-20", chain: "Ethereum" };
};
const usdtNetNow = () => usdtNet(window.BrialStore && window.BrialStore.walletInfo ? window.BrialStore.walletInfo().network : "");
// ---------- QR code generator (vendored: qrcode-generator v1.4.4 condensed) ----------
// Source pattern adapted from Kazuhiko Arase's qrcode-generator (MIT).
// We use a tiny native implementation to avoid CDN dependency in standalone HTML.
function makeQR(text, ecLevel = "M") {
  const lib = window.qrcode || window._qrLib;
  if (!lib) return null;
  try {
    const qr = lib(0, ecLevel);
    qr.addData(text);
    qr.make();
    return qr;
  } catch (e) {
    console.warn("QR generation failed", e);
    return null;
  }
}

// Coin marks drawn in the middle of a wallet QR so the donor sees at a glance which coin the code is for.
// Drawn in a 100 x 100 box. The Bitcoin mark is the public-domain logo; the Tether mark is used only to name the asset.
const QR_LOGOS = {
  BTC: { label: "Bitcoin", draw: () => React.createElement("g", null,
    React.createElement("rect", { width: 100, height: 100, rx: 22, fill: "#F7931A" }),
    React.createElement("g", { transform: "rotate(14 50 50)", fill: "#FFFFFF" },
      React.createElement("rect", { x: 39, y: 15, width: 6, height: 14 }), React.createElement("rect", { x: 51, y: 15, width: 6, height: 14 }),
      React.createElement("rect", { x: 39, y: 71, width: 6, height: 14 }), React.createElement("rect", { x: 51, y: 71, width: 6, height: 14 }),
      React.createElement("path", { fillRule: "evenodd", d: "M30 25h28c10 0 17 5 17 13 0 5.5-3 9.5-8 11 6.5 1.5 10.5 6 10.5 12.5 0 8.5-7 13.5-18 13.5H30v-9h6V34h-6zM46 34v12h11c4 0 6.5-2.3 6.5-6s-2.5-6-6.5-6zM46 55v12h12.5c4.5 0 7-2.3 7-6s-2.5-6-7-6z" }))) },
  USDT: { label: "Tether USDT", draw: () => React.createElement("g", null,
    React.createElement("circle", { cx: 50, cy: 50, r: 50, fill: "#26A17B" }),
    React.createElement("g", { fill: "#FFFFFF" },
      React.createElement("rect", { x: 24, y: 22, width: 52, height: 12 }),
      React.createElement("rect", { x: 43.5, y: 22, width: 13, height: 58 })),
    React.createElement("ellipse", { cx: 50, cy: 47, rx: 27, ry: 7.5, fill: "none", stroke: "#FFFFFF", strokeWidth: 5 })) }
};
// SVG rendering of QR — pure JSX. With a `logo`, the code uses the highest error correction (H, which
// tolerates 30% damage) and leaves a clear square in the middle, about 6% of the code, for the coin mark.
const QRCode = ({
  value,
  size = 240,
  fg = "#0A1628",
  bg = "#F8F4EB",
  logo
}) => {
  const mark = logo && QR_LOGOS[logo];
  const qr = useMemoD(() => makeQR(value, mark ? "H" : "M"), [value, !!mark]);
  if (!qr) {
    return /*#__PURE__*/React.createElement("div", {
      style: {
        width: size,
        height: size,
        background: bg,
        color: fg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
        padding: 16,
        textAlign: "center"
      }
    }, "QR module loading\u2026");
  }
  const count = qr.getModuleCount();
  const cell = size / count;
  const cells = [];
  // the cleared middle: an odd number of modules, roughly a quarter of the width
  let hole = mark ? Math.round(count * 0.25) : 0;
  if (hole && hole % 2 === 0) hole += 1;
  const h0 = (count - hole) / 2, h1 = h0 + hole;
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (hole && r >= h0 && r < h1 && c >= h0 && c < h1) continue;
      if (qr.isDark(r, c)) {
        cells.push(/*#__PURE__*/React.createElement("rect", {
          key: r + "-" + c,
          x: c * cell,
          y: r * cell,
          width: cell + 0.3,
          height: cell + 0.3,
          fill: fg
        }));
      }
    }
  }
  return /*#__PURE__*/React.createElement("svg", {
    width: size,
    height: size,
    viewBox: `0 0 ${size} ${size}`,
    style: {
      background: bg,
      display: "block"
    },
    role: "img",
    "aria-label": mark ? mark.label + " address QR code" : "QR code"
  }, cells, hole ? React.createElement("g", { transform: `translate(${(h0 + 0.6) * cell} ${(h0 + 0.6) * cell}) scale(${(hole - 1.2) * cell / 100})` }, mark.draw()) : null);
};

// ---------- Copy-to-clipboard helper ----------
const useCopy = () => {
  const [copied, setCopied] = useStateD(null);
  return [copied, async (text, id = "default") => {
    const ok = await window.BrialClipboard.copy(text);
    if (ok) {
      setCopied(id);
      setTimeout(() => setCopied(c => c === id ? null : c), 1400);
    } else {
      alert("Copy failed. Please select the address manually and copy.");
    }
  }];
};
const fmtAmount = n => { const v = Number(n) || 0; const c = Math.round(v * 100) % 100 !== 0; return "$" + v.toLocaleString("en-US", { minimumFractionDigits: c ? 2 : 0, maximumFractionDigits: 2 }); };

// ---------- Top nav for donate page ----------
const DonateNav = ({
  onExit,
  onApply
}) => /*#__PURE__*/React.createElement("header", {
  className: "b-don-nav",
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
    justifyContent: "space-between",
    gap: 12
  }
}, /*#__PURE__*/React.createElement("button", {
  onClick: onExit,
  "aria-label": "Back to the public site",
  style: {
    background: "transparent",
    border: "1px solid rgba(232,228,220,0.24)",
    color: "rgba(232,228,220,0.8)",
    minHeight: 40,
    padding: "0 14px",
    flexShrink: 0,
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    cursor: "pointer"
  }
}, "\u2190", /*#__PURE__*/React.createElement("span", { className: "b-hide-sm" }, " Public Site")), /*#__PURE__*/React.createElement("div", {
  style: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    minWidth: 0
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
    letterSpacing: "0.16em",
    color: "#C9A961",
    marginTop: 3
  },
  className: "b-hide-sm"
}, "PATRONAGE \xB7 USDT \xB7 BTC \xB7 QRIS \xB7 BANK"))), /*#__PURE__*/React.createElement("button", {
  onClick: onApply,
  style: {
    background: "transparent",
    border: "1px solid rgba(201,169,97,0.5)",
    color: "#E3C98A",
    minHeight: 40,
    padding: "0 16px",
    flexShrink: 0,
    cursor: "pointer",
    fontFamily: "'Manrope', sans-serif",
    fontSize: 12,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    fontWeight: 500
  }
}, "Apply", /*#__PURE__*/React.createElement("span", { className: "b-hide-sm" }, " for Scholarship")));

// ---------- Donation form (right column) ----------
// The donation form. Three ways to give, each recorded the way it can be checked:
//   USDT  - the transaction hash; the be-chain worker verifies it on chain.
//   Bank  - the amount in Rupiah, when it was sent and the sender's account name;
//           the founder matches it against the Bank Jago statement.
//   Card  - the amount paid on Lynk and the order number; the founder matches it
//           against the Lynk dashboard (Lynk keeps a fee before paying out).
// The ledger is in US dollars; Rupiah amounts are converted at today's rate and
// the founder confirms the final figure when verifying.
// ---------- Shared look for the donate page ----------
// One set of type sizes and colours, chosen for legibility (WCAG AA contrast on the navy
// background, 11px minimum for labels, 16px inputs so phones do not zoom, 40px+ tap targets).
const DS = {
  mono: "'JetBrains Mono', monospace", serif: "'Cormorant Garamond', serif", sans: "'Manrope', sans-serif",
  gold: "#C9A961", goldSoft: "#E3C98A", ink: "#E8E4DC", body: "rgba(232,228,220,0.8)", mute: "rgba(232,228,220,0.66)",
  line: "rgba(232,228,220,0.22)", card: "rgba(20,36,66,0.55)", edge: "rgba(201,169,97,0.25)", teal: "#4FD1C5", green: "#86E5A7", red: "#E58686"
};
const hD = React.createElement;
const dEyebrow = (t, color) => hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: color || DS.gold, letterSpacing: "0.22em", textTransform: "uppercase", lineHeight: 1.5 } }, t);
const dLabel = t => hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.mute, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 6 } }, t);
const dTitle = (t, mb) => hD("h3", { style: { fontFamily: DS.serif, fontSize: "clamp(26px, 3vw, 30px)", fontWeight: 400, color: DS.ink, letterSpacing: "-0.01em", margin: "10px 0 " + (mb == null ? 18 : mb) + "px", lineHeight: 1.12 } }, t);
const dLocal = t => hD("p", { lang: "id", style: { fontFamily: DS.serif, fontStyle: "italic", fontSize: 17, color: DS.goldSoft, margin: "-8px 0 14px", lineHeight: 1.4 } }, t);
const dBody = (t, extra) => hD("p", { style: { fontFamily: DS.sans, fontSize: 14, lineHeight: 1.65, color: DS.body, margin: 0, ...(extra || {}) } }, t);
const dPanel = { padding: "clamp(22px, 4vw, 32px)", background: DS.card, border: "1px solid " + DS.edge, minWidth: 0 };
const DPair = ({ label, children }) => hD("div", { style: { minWidth: 0 } }, dLabel(label), hD("div", { style: { fontFamily: DS.sans, fontSize: 15, color: DS.ink, fontWeight: 500, lineHeight: 1.4 } }, children));
const DCopyRow = ({ value, id, copied, onCopy, big, label }) => hD("div", { style: { padding: "8px 8px 8px 14px", background: "rgba(10,22,40,0.55)", border: "1px solid rgba(201,169,97,0.24)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } },
  hD("span", { style: { fontFamily: DS.mono, fontSize: big ? 19 : 13, color: DS.ink, wordBreak: "break-all", overflowWrap: "anywhere", lineHeight: 1.5, letterSpacing: big ? "0.08em" : "0.01em", minWidth: 0 } }, value),
  hD("button", { type: "button", onClick: () => onCopy(value, id), "aria-label": "Copy " + (label || "to clipboard"), style: { flexShrink: 0, minHeight: 40, minWidth: 74, padding: "0 14px", background: copied === id ? DS.green : DS.gold, color: "#0A1628", border: "none", cursor: "pointer", fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600 } }, copied === id ? "Copied ✓" : "Copy"));
const DSteps = ({ items, color }) => hD("ol", { style: { listStyle: "none", padding: 0, margin: "22px 0 0", display: "grid", gap: 12 } },
  items.map((t, i) => hD("li", { key: i, style: { display: "flex", gap: 12, alignItems: "flex-start", fontFamily: DS.sans, fontSize: 14, lineHeight: 1.6, color: DS.body } },
    hD("span", { "aria-hidden": "true", style: { flexShrink: 0, width: 24, height: 24, marginTop: 1, borderRadius: "50%", border: "1px solid " + (color || "rgba(201,169,97,0.55)"), color: color || DS.gold, fontFamily: DS.mono, fontSize: 11, display: "inline-flex", alignItems: "center", justifyContent: "center" } }, i + 1),
    hD("span", { style: { minWidth: 0 } }, t))));
const dStrong = t => hD("strong", { style: { color: DS.ink, fontWeight: 600 } }, t);

// ---------- QRIS (Indonesia): one static code that every Indonesian bank and e-wallet app can pay ----------
// The QR is drawn from the stored QRIS payload, so it stays sharp. On a phone the donor cannot scan
// their own screen, so "Save QR image" writes a PNG they can pick from the gallery in their bank app.
const saveQrisImage = (payload, info) => {
  const qr = makeQR(payload, "M");
  if (!qr) return;
  const n = qr.getModuleCount(), cell = 12, quiet = 4, qsize = (n + quiet * 2) * cell;
  const W = qsize + 120, H = qsize + 300;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, W, H);
  x.fillStyle = "#0A1628"; x.textAlign = "center";
  x.font = "600 44px Manrope, Arial, sans-serif"; x.fillText("QRIS", W / 2, 80);
  x.font = "500 34px Manrope, Arial, sans-serif"; x.fillText("The Brial Endowment", W / 2, 136);
  x.font = "26px 'JetBrains Mono', monospace"; x.fillStyle = "#4A5568"; x.fillText(info.nmid ? "NMID " + info.nmid : "", W / 2, 180);
  const ox = (W - qsize) / 2, oy = 210;
  x.fillStyle = "#0A1628";
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(ox + (k + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
  x.font = "24px Manrope, Arial, sans-serif"; x.fillStyle = "#4A5568"; x.fillText("brialendowment.org/donate", W / 2, H - 36);
  const a = document.createElement("a"); a.download = "QRIS-The-Brial-Endowment.png"; a.href = c.toDataURL("image/png");
  document.body.appendChild(a); a.click(); a.remove();
};
// Brings the "record your gift" form into view (it already follows the chosen method)
const RecordMethodBtn = ({ method, children }) => hD("button", {
  type: "button", className: "b-don-record",
  onClick: () => {
    window.dispatchEvent(new CustomEvent("brial:donate-method", { detail: method }));
    setTimeout(() => { const f = document.getElementById("donate-form"); if (f) f.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  },
  style: { marginTop: 22, width: "100%", minHeight: 46, padding: "0 18px", background: "transparent", border: "1px solid rgba(201,169,97,0.5)", color: DS.goldSoft, cursor: "pointer", fontFamily: DS.sans, fontSize: 13, fontWeight: 500, letterSpacing: "0.06em" }
}, children);
const QrisCard = ({ qris }) => {
  const store = useDonateStore();
  const info = (store.parseQris && store.parseQris(qris.payload)) || {};
  if (!info.ok) return null;
  return hD("div", { style: dPanel },
    dEyebrow("Step 1 · Pay · Indonesia"),
    dTitle("Scan to give with QRIS.", 14),
    dLocal("Bayar dengan aplikasi bank atau e-wallet apa pun."),
    dBody("Works with every Indonesian bank and e-wallet app: BCA, BRI, Mandiri, BSI, Jago, GoPay, OVO, DANA, ShopeePay. You choose the amount.", { marginBottom: 20 }),
    hD("div", { style: { display: "flex", justifyContent: "center", padding: 18, background: "#FFFFFF" } }, hD(QRCode, { value: qris.payload, size: 220, bg: "#FFFFFF" })),
    hD("div", { style: { textAlign: "center", marginTop: 12 } },
      hD("div", { style: { fontFamily: DS.sans, fontSize: 15, fontWeight: 600, color: DS.ink } }, "The Brial Endowment"),
      info.nmid ? hD("div", { style: { fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.1em", color: DS.mute, marginTop: 4 } }, "NMID " + info.nmid + (qris.provider ? " · " + qris.provider : "")) : null),
    hD("button", { type: "button", onClick: () => saveQrisImage(qris.payload, info), style: { marginTop: 18, width: "100%", minHeight: 46, padding: "0 18px", background: DS.gold, color: "#0A1628", border: "none", cursor: "pointer", fontFamily: DS.sans, fontSize: 13, fontWeight: 600, letterSpacing: "0.08em" } }, "Save QR image ↓"),
    hD("div", { style: { fontFamily: DS.sans, fontSize: 13, lineHeight: 1.6, color: DS.mute, marginTop: 10, textAlign: "center" } },
      "On your phone? Save the image, then choose Scan QR in your bank app and pick it from your gallery."),
    hD(DSteps, { items: [
      "Open your bank or e-wallet app and choose Scan QR (QRIS).",
      "Scan the code, or pick the saved image from your gallery.",
      "Enter any amount and pay The Brial Endowment.",
      "Record your gift with the amount and time. We match it and email your receipt."] }),
    hD(RecordMethodBtn, { method: "qris" }, "I have paid · record my gift →"));
};
const DONATE_METHODS = [["crypto", "Crypto (USDT, BTC)"], ["usdt", "USDT (crypto)"], ["btc", "Bitcoin (BTC)"], ["qris", "QRIS (Indonesia)"], ["bank", "Bank transfer (IDR)"], ["wire", "International wire (USD/EUR)"], ["card", "Card via Lynk"]];
// The ways to give that are switched on and complete in Payment channels, in display order
// Rupiah transfers and international wires are one "Bank transfer" choice on the page, with a currency picker.
const idrOn = pay => !!(pay.bank && pay.bank.enabled !== false && pay.bank.account);
const wireOn = pay => !!(pay.wire && pay.wire.enabled !== false && pay.wire.swift && Object.keys(wirePockets(pay.wire)).length);
const bankCurs = pay => (idrOn(pay) ? ["IDR"] : []).concat(wireOn(pay) ? wireCurs(pay.wire) : []);
// USDT and Bitcoin are one "Crypto" choice on the page, with an asset picker.
const CHANNEL_ORDER = ["crypto", "qris", "bank", "card"];
const usdtOn = pay => !(pay.usdt && pay.usdt.enabled === false) && !!(pay.usdt && pay.usdt.address);
const BTC_ADDR = /^(bc1[02-9ac-hj-np-z]{8,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/i;
const channelOrder = pay => { const o = Array.isArray(pay.order) ? pay.order.map(k => (k === "wire" ? "bank" : k === "usdt" || k === "btc" ? "crypto" : k)).filter(k => CHANNEL_ORDER.indexOf(k) >= 0) : []; return [...new Set(o.concat(CHANNEL_ORDER))]; };
const availableMethods = (store, pay) => {
  const ok = k => k === "qris" ? !!(pay.qris && pay.qris.enabled !== false && pay.qris.payload && store.parseQris && store.parseQris(pay.qris.payload).ok)
    : k === "card" ? !!(pay.card && pay.card.enabled !== false && pay.card.link)
    : k === "bank" ? bankCurs(pay).length > 0
    : k === "crypto" ? cryptoAssets(pay).length > 0
    : (!pay[k] || pay[k].enabled !== false);
  return channelOrder(pay).filter(ok).map(k => DONATE_METHODS.find(([x]) => x === k));
};
const btcOn = pay => !!(pay.btc && pay.btc.enabled !== false && BTC_ADDR.test(String(pay.btc.address || "")));
const cryptoAssets = pay => (usdtOn(pay) ? ["USDT"] : []).concat(btcOn(pay) ? ["BTC"] : []);
// each asset has its own colour, so the donor always sees which one they are sending
const ASSET = {
  USDT: { name: "Tether", color: "#26A17B", sub: "Stablecoin" },
  BTC: { name: "Bitcoin", color: "#F7931A", sub: "Bitcoin network" }
};
const CUR_NAMES = { IDR: "Rupiah", USD: "US dollars", EUR: "Euros", SGD: "Singapore dollars" };
const methodMeta = (k, wallet, pay) => ({
  crypto: { where: "Worldwide", title: "Crypto", sub: cryptoAssets(pay).join(" · ") + ((wallet.autoVerify !== false) ? " · verified automatically" : "") },
  usdt: { where: "Worldwide", title: "USDT", sub: usdtNet(wallet.network).code + (wallet.autoVerify !== false ? " · verified automatically" : " · " + usdtNet(wallet.network).chain) },
  btc: { where: "Worldwide", title: "Bitcoin", sub: "BTC" + (!pay.btc || pay.btc.autoVerify !== false ? " · verified automatically" : " · Bitcoin network") },
  qris: { where: "Indonesia", title: "QRIS", sub: "Any bank or e-wallet app" },
  bank: { where: idrOn(pay) && wireOn(pay) ? "Indonesia · worldwide" : idrOn(pay) ? "Indonesia" : "Worldwide", title: "Bank transfer", sub: bankCurs(pay).join(" · ") },
  wire: { where: "Worldwide", title: "Bank transfer", sub: wireCurs(pay.wire).join(" · ") },
  card: { where: "Visa · Mastercard", title: "Card", sub: "Secure checkout" }
}[k]);
const fmtIDR = n => "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");
const fmtUSD = n => "$" + (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const blankDonation = method => ({ method: method || "usdt", name: "", email: "", country: "", amount: "", idr: "", cardAmount: "", cardCur: "IDR", wireAmount: "", wireCur: "USD", btc: "", paidAt: "", sender: "", ref: "", message: "", txHash: "", anonymous: false, agreement: false });
// Live progress of a crypto gift after it is recorded: asks the server every few seconds
// what the on-chain check has found, until the gift is verified or handed to the founder.
const GiftTracker = ({ store, txHash }) => {
  const [st, setSt] = useStateD(null);
  useEffectD(() => {
    let stop = false, timer = 0, tries = 0;
    const tick = async () => {
      if (stop) return;
      tries++;
      const row = (store.listDonations() || []).find(x => x.txHash === txHash);
      let s = null;
      if (row && /^D-\d+$/.test(row.id) && store.giftStatus) { try { s = await store.giftStatus(row.id); } catch (e) {} }
      if (stop) return;
      if (s && s.state) setSt(s);
      if (s && s.state === "verified") { try { store.refresh && store.refresh(); } catch (e) {} return; }
      if (s && (s.state === "review" || s.state === "gone")) return;
      if (tries < 90) timer = setTimeout(tick, tries < 18 ? 10000 : 30000);
    };
    timer = setTimeout(tick, 3500);
    return () => { stop = true; clearTimeout(timer); };
  }, [txHash]);
  const state = st ? st.state : "searching";
  if (state === "gone") return null;
  const done = state === "verified", review = state === "review";
  const conf = Number(st && st.confirmations) || 0, need = Number(st && st.required) || 0;
  const pct = done ? 100 : state === "confirming" && need > 0 ? Math.max(8, Math.min(96, Math.round(conf / need * 100))) : 6;
  const tone = done ? DS.green : review ? DS.goldSoft : DS.teal;
  const text = done ? "Verified on chain. Your gift now shows as Verified in the list below."
    : review ? "Your transaction needs a short look by the endowment before it is confirmed. You do not need to do anything; we will write to you if we have a question."
    : state === "confirming" ? "Found on " + (st.network || "the network") + (need > 0 ? ": " + conf + " of " + need + " confirmations." : ". Waiting for confirmations.")
    : "Looking for your transaction on chain. This usually takes a few minutes, and this box updates by itself.";
  return hD("div", { role: "status", "aria-live": "polite", style: { marginTop: 20, padding: "16px 18px", background: "rgba(10,22,40,0.5)", border: "1px solid " + (done ? "rgba(134,229,167,0.45)" : "rgba(232,228,220,0.18)") } },
    hD("div", { style: { fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: tone } }, done ? "\u2713 Verified" : review ? "In review" : state === "confirming" ? "Confirming" : "Checking"),
    review ? null : hD("div", { "aria-hidden": "true", style: { height: 4, background: "rgba(232,228,220,0.12)", marginTop: 12 } },
      hD("div", { style: { height: 4, width: pct + "%", background: tone, transition: "width 0.8s ease" } })),
    hD("div", { style: { fontFamily: DS.sans, fontSize: 14, lineHeight: 1.6, color: DS.body, marginTop: 12 } }, text),
    st && st.explorer && /^https:\/\//.test(st.explorer) ? hD("a", { href: st.explorer, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-block", marginTop: 10, padding: "6px 0", fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: DS.goldSoft, textDecoration: "underline", textUnderlineOffset: 3 } }, "View the transaction \u2197") : null);
};

const DonationForm = ({
  wallet,
  method,
  methodLabel,
  wireCur,
  onWireCur,
  curOptions,
  assets,
  onAsset,
  onSubmitted
}) => {
  const h = React.createElement;
  const store = useDonateStore();
  const pay = store.getPaymentConfig ? store.getPaymentConfig() : { usdt: {}, bank: {}, card: {} };
  const [form, setForm] = useStateD(() => blankDonation(method || "usdt"));
  const [error, setError] = useStateD(null);
  const [step, setStep] = useStateD("form"); // form | submitting | done
  const [fx, setFx] = useStateD(null);
  const [sent, setSent] = useStateD(null);
  const update = patch => setForm(f => ({ ...f, ...patch }));
  useEffectD(() => { if (store.fxRates) store.fxRates().then(setFx).catch(() => {}); }, []);
  const [btcUsd, setBtcUsd] = useStateD(null);
  useEffectD(() => { if (method === "btc" && !btcUsd && store.btcPrice) store.btcPrice().then(setBtcUsd).catch(() => {}); }, [method]);
  const btcRate = () => (btcUsd && btcUsd.usd) || ((store.FX_FALLBACK || {}).BTC_USD) || 80000;
  // the form follows the method chosen in step 1
  useEffectD(() => { if (method && method !== form.method) { update({ method }); setStep("form"); setError(null); } }, [method]);
  // the wire currency is shared with the payment details on the left
  useEffectD(() => { const c = wireCurs(pay.wire); const want = c.indexOf(wireCur) >= 0 ? wireCur : c[0]; if (want !== form.wireCur) update({ wireCur: want }); }, [wireCur, JSON.stringify(wirePockets(pay.wire))]);
  const rate = cur => (cur === "USD" ? 1 : fx && fx[cur] ? fx[cur] : (store.FX_FALLBACK || { IDR: 16500 })[cur] || 0);
  const m = form.method;
  const usd = (() => {
    if (m === "usdt") return parseFloat(form.amount) || 0;
    if (m === "btc") return (parseFloat(form.btc) || 0) * btcRate();
    if (m === "bank" || m === "qris") return (parseFloat(form.idr) || 0) / rate("IDR");
    if (m === "wire") { const w = parseFloat(form.wireAmount) || 0; return form.wireCur === "USD" ? w : w / (rate(form.wireCur) || (form.wireCur === "EUR" ? 0.9 : 1.29)); }
    const v = parseFloat(form.cardAmount) || 0;
    return form.cardCur === "USD" ? v : v / rate("IDR");
  })();
  // Warns the moment a donor pastes a hash from the other coin, with a one-tap switch
  const coinMismatch = other => h("div", { role: "alert", style: { marginTop: 10, padding: "12px 14px", background: "rgba(229,134,134,0.1)", border: "1px solid rgba(229,134,134,0.55)", fontFamily: "'Manrope', sans-serif", fontSize: 13.5, lineHeight: 1.55, color: "#F2C4C4" } },
    other === "BTC" ? "This looks like a Bitcoin transaction ID, not a USDT hash (a USDT hash starts with 0x)." : "This looks like a USDT hash (it starts with 0x), not a Bitcoin transaction ID.",
    onAsset && assets && assets.indexOf(other) >= 0 ? h("button", { type: "button", onClick: () => onAsset(other), style: { display: "block", marginTop: 8, minHeight: 40, padding: "0 14px", background: "transparent", border: "1px solid rgba(242,196,196,0.6)", color: "#F2C4C4", cursor: "pointer", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" } }, other === "BTC" ? "I sent Bitcoin · switch to BTC" : "I sent USDT · switch to USDT") : null);
  const submit = e => {
    e?.preventDefault();
    setError(null);
    if (m === "usdt") {
      if (!(parseFloat(form.amount) > 0)) return setError("Please enter the amount you sent.");
      if (!form.txHash.trim()) return setError("Please paste your transaction hash so we can verify it on chain.");
      if (/^[0-9a-fA-F]{64}$/.test(form.txHash.trim())) return setError("This looks like a Bitcoin transaction ID (no 0x at the start). If you sent Bitcoin, choose BTC above; a USDT hash starts with 0x.");
      if (!/^0x[0-9a-fA-F]{64}$/.test(form.txHash.trim())) return setError("That does not look like a complete transaction hash. It starts with 0x and has 66 characters in all. Please copy it again from your wallet or the exchange withdrawal page.");
    } else if (m === "btc") {
      if (!(parseFloat(form.btc) > 0)) return setError("Please enter the amount of BTC you sent.");
      if (/^0x[0-9a-fA-F]{64}$/.test(form.txHash.trim())) return setError("This looks like a USDT (BNB Chain or Ethereum) hash, because it starts with 0x. If you sent USDT, choose USDT above; a Bitcoin transaction ID has no 0x.");
      if (!/^[0-9a-fA-F]{64}$/.test(form.txHash.trim())) return setError("Please paste the transaction ID: 64 letters and numbers, from your wallet or the exchange withdrawal page.");
    } else if (m === "bank" || m === "qris") {
      if (!(parseFloat(form.idr) >= 1000)) return setError(m === "qris" ? "Please enter the amount you paid, in Rupiah." : "Please enter the amount you transferred, in Rupiah.");
    } else if (m === "wire") {
      if (!(parseFloat(form.wireAmount) > 0)) return setError("Please enter the amount you sent.");
    } else if (!(parseFloat(form.cardAmount) > 0)) return setError("Please enter the amount you paid at the card checkout.");
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(form.email.trim())) return setError("Please check your email address, or leave it empty if you do not need a receipt.");
    if (!(usd > 0) || usd > 100000000) return setError("Please check the amount.");
    if (!form.agreement) return setError("Please confirm you understand donations are non-refundable.");
    const when = form.paidAt ? new Date(form.paidAt) : null;
    const whenTxt = when && !isNaN(when) ? when.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) + " " + when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
    let txHash = form.txHash.trim(), payment;
    if (m === "usdt") payment = { method: "usdt", currency: "USDT", paid: parseFloat(form.amount) };
    else if (m === "btc") { txHash = txHash.replace(/^0x/i, "").toLowerCase(); payment = { method: "btc", currency: "BTC", paid: parseFloat(form.btc), rate: Math.round(btcRate()) }; }
    else if (m === "bank" || m === "qris") {
      txHash = [m === "qris" ? "QRIS" : "Bank transfer", fmtIDR(form.idr), whenTxt].filter(Boolean).join(" · ");
      payment = { method: m, currency: "IDR", paid: parseFloat(form.idr), rate: rate("IDR"), paidAt: form.paidAt || "", sender: form.sender.trim(), ref: form.ref.trim() };
    } else if (m === "wire") {
      txHash = ["Bank wire", form.wireCur + " " + (parseFloat(form.wireAmount) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), whenTxt].filter(Boolean).join(" · ");
      payment = { method: "wire", currency: form.wireCur, paid: parseFloat(form.wireAmount), rate: form.wireCur === "USD" ? 1 : (rate(form.wireCur) || (form.wireCur === "EUR" ? 0.9 : 1.29)), paidAt: form.paidAt || "", sender: form.sender.trim(), ref: form.ref.trim() };
    } else {
      const paidTxt = form.cardCur === "USD" ? fmtUSD(form.cardAmount) : fmtIDR(form.cardAmount);
      txHash = ["Card via Lynk", paidTxt, whenTxt].filter(Boolean).join(" · ");
      payment = { method: "card", currency: form.cardCur, paid: parseFloat(form.cardAmount), rate: form.cardCur === "USD" ? 1 : rate("IDR"), paidAt: form.paidAt || "", sender: form.sender.trim(), ref: form.ref.trim() };
    }
    const amount = Math.max(0.01, Math.round(usd * 100) / 100);
    setStep("submitting");
    setTimeout(() => {
      const d = store.submitDonation({ ...form, amount, txHash, payment });
      setSent({ method: m, amount, payment, email: form.email, txHash });
      setStep("done");
      onSubmitted?.(d);
    }, 700);
  };
  const mono = "'JetBrains Mono', monospace", serif = "'Cormorant Garamond', serif", sans = "'Manrope', sans-serif";
  const lab = (t, extra, id) => h("label", { htmlFor: id, style: { display: "block", fontFamily: mono, fontSize: 11, color: DS.mute, letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: 8 } }, t, extra || null);
  const hint = t => h("div", { style: { fontFamily: sans, fontSize: 13, color: "rgba(232,228,220,0.64)", marginTop: 8, lineHeight: 1.55 } }, t);
  const boxInput = (props) => h("input", { ...props, style: { width: "100%", minHeight: 48, padding: "12px 14px", background: "rgba(232,228,220,0.05)", border: "1px solid " + DS.line, color: "#E8E4DC", fontSize: 16, fontFamily: props.mono === false ? sans : mono, outline: "none", letterSpacing: "0.02em", colorScheme: "dark" }, mono: undefined });
  const bigAmount = (cur, value, onChange, placeholder, after) => h("div", { style: { display: "flex", alignItems: "baseline", gap: 10, borderBottom: "1px solid rgba(232,228,220,0.2)" } },
    h("span", { style: { fontFamily: serif, fontSize: cur === "Rp" ? 24 : 32, color: "#C9A961" } }, cur),
    h("input", { id: "don-amount", type: "number", inputMode: "decimal", min: "0", step: "any", value, onChange: e => onChange(e.target.value), placeholder, style: { flex: 1, minWidth: 0, padding: "12px 0", background: "transparent", border: "none", color: "#E8E4DC", fontSize: 28, fontFamily: serif, outline: "none" } }),
    after || null);
  const approx = usd > 0 && m !== "usdt" && !(m === "card" && form.cardCur === "USD") && !(m === "wire" && form.wireCur === "USD")
    ? hint("About " + fmtUSD(usd) + " at today's rate (" + (m === "wire" ? "1 " + form.wireCur + " = " + fmtUSD(1 / (rate(form.wireCur) || (form.wireCur === "EUR" ? 0.9 : 1.29))) : "1 USD = " + fmtIDR(rate("IDR"))) + (fx && fx.source && fx.source !== "estimate" ? ", " + fx.source : ", estimate") + "). We confirm the final figure when we match your transfer.")
    : null;

  if (step === "done" && sent) {
    const auto = (sent.method === "usdt" && wallet.autoVerify !== false) || (sent.method === "btc" && pay.btc && pay.btc.autoVerify !== false);
    const where = sent.method === "qris" ? "our QRIS records" : sent.method === "bank" ? "our Bank Jago statement" : sent.method === "wire" ? "our bank statement" : sent.method === "card" ? "our Lynk dashboard" : "the blockchain";
    return h("div", { role: "status", style: { padding: "clamp(26px, 4vw, 44px)", background: "linear-gradient(180deg, rgba(134,229,167,0.08), rgba(134,229,167,0.02))", border: "1px solid rgba(134,229,167,0.4)", position: "relative" } },
      h("div", { style: { fontFamily: serif, fontSize: 64, color: "#86E5A7", lineHeight: 1 } }, "✓"),
      h("div", { style: { fontFamily: mono, fontSize: 11, color: "#86E5A7", letterSpacing: "0.22em", textTransform: "uppercase", marginTop: 16 } }, "Gift recorded"),
      h("h3", { style: { fontFamily: serif, fontSize: 38, fontWeight: 400, color: "#E8E4DC", margin: "12px 0 14px", lineHeight: 1.1, letterSpacing: "-0.01em" } }, "Thank you, truly."),
      h("p", { style: { fontFamily: sans, fontSize: 14, lineHeight: 1.7, color: "rgba(232,228,220,0.75)", margin: 0 } },
        auto ? (sent.method === "btc" ? "We are reading your transaction on the Bitcoin network now. " : "We are reading your transaction on chain now. ") : "We will match your gift against " + where + ", usually within one or two days. ",
        sent.email ? h(React.Fragment, null, "Your receipt for ", h("strong", { style: { color: "#86E5A7" } }, sent.method === "bank" || sent.method === "qris" ? fmtIDR(sent.payment.paid) : sent.method === "btc" ? Number(sent.payment.paid) + " BTC" : sent.method === "wire" ? sent.payment.currency + " " + Number(sent.payment.paid).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : fmtUSD(sent.amount)), " will arrive at ", h("strong", { style: { color: "#E8E4DC" } }, sent.email), auto ? (sent.method === "btc" ? " once it has " + ((pay.btc && pay.btc.confirmations) || 2) + " confirmations, usually within half an hour, at its dollar value on that day." : " once the deposit clears " + wallet.confirmations + " confirmations, usually within a few minutes.") : " as soon as it is matched.")
          : "Your gift will appear on our open ledger as soon as it is matched."),
      auto && sent.txHash ? h(GiftTracker, { store, txHash: sent.txHash }) : null,
      h("p", { style: { fontFamily: serif, fontStyle: "italic", fontSize: "clamp(19px, 2vw, 22px)", lineHeight: 1.5, color: "#E3C98A", margin: "22px 0 0", paddingTop: 20, borderTop: "1px solid rgba(201,169,97,0.22)", textWrap: "balance" } },
        "And all praise belongs to God, the first Giver of every gift. May He accept it from you, and bless what remains with you."),
      h("button", { onClick: () => { setStep("form"); setSent(null); setForm(blankDonation(m)); }, style: { marginTop: 28, minHeight: 46, padding: "0 22px", background: "transparent", border: "1px solid rgba(232,228,220,0.2)", color: "rgba(232,228,220,0.8)", cursor: "pointer", fontFamily: sans, fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase" } }, "Record another donation"));
  }

  const intro = m === "qris" ? "Scan the QRIS code with your bank or e-wallet app and pay any amount, then fill this form with the amount and the time so we can match it." : m === "usdt" ? "Send your USDT first, then fill in this form with the transaction hash. We check it on chain and email your receipt."
    : m === "btc" ? "Send your BTC first, then fill in this form with the amount and the transaction ID. We check it on the Bitcoin network and email your receipt."
    : m === "wire" ? "Send the wire first, then fill in this form with the amount, the currency and the date. We match it against our bank statement; no reference number needed."
    : m === "bank" ? "Transfer to our Bank Jago account first, then fill this form. The amount and the time of the transfer are enough for us to find it; no hash needed."
    : "Pay on the secure card checkout first, then fill in this form with the amount and, if you have it, the order number from your receipt.";
  return h("form", { id: "donate-form", onSubmit: submit, style: { padding: "clamp(22px, 4vw, 36px)", background: DS.card, border: "1px solid rgba(201,169,97,0.22)", scrollMarginTop: 96 } },
    dEyebrow("Step 2 \u00b7 Record your gift"),
    h("h3", { style: { fontFamily: serif, fontSize: 30, fontWeight: 400, color: "#E8E4DC", letterSpacing: "-0.01em", margin: "10px 0 16px", lineHeight: 1.1 } }, "Tell us who to thank."),
    h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "10px 14px", marginBottom: 16, background: "rgba(201,169,97,0.08)", border: "1px solid rgba(201,169,97,0.28)" } },
      h("span", { style: { fontFamily: sans, fontSize: 14, color: DS.body } }, "Paying with ", h("strong", { style: { color: DS.ink, fontWeight: 600 } }, methodLabel || DONATE_METHODS.find(([k]) => k === m)[1])),
      h("button", { type: "button", onClick: () => { const el = document.getElementById("donate-methods"); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); const b = el.querySelector('[aria-checked="true"]'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 400); } }, style: { minHeight: 36, padding: "0 12px", background: "transparent", border: "1px solid rgba(232,228,220,0.25)", color: DS.goldSoft, cursor: "pointer", fontFamily: sans, fontSize: 13 } }, "Change")),
    h("p", { style: { fontFamily: sans, fontSize: 14, lineHeight: 1.65, color: DS.body, margin: "0 0 24px" } }, intro),
    h(DonateInput, { label: "Your name or organisation", value: form.name, onChange: v => update({ name: v }), placeholder: form.anonymous ? "(anonymous)" : "Maria Fitri / Pertiwi Foundation", disabled: form.anonymous }),
    h("div", { className: "b-don-2col", style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 18 } },
      h(DonateInput, { label: "Email (for receipt)", type: "email", value: form.email, onChange: v => update({ email: v }), placeholder: "optional" }),
      h(DonateInput, { label: "Country", value: form.country, onChange: v => update({ country: v }), placeholder: "optional" })),

    // amount
    h("div", { style: { marginTop: 22 } },
      m === "usdt" ? h(React.Fragment, null,
        lab("Amount in USDT", null, "don-amount"),
        bigAmount("$", form.amount, v => update({ amount: v }), "1,000", (assets && assets.length > 1 && onAsset ? h("select", { value: m === "btc" ? "BTC" : "USDT", onChange: e => onAsset(e.target.value), "aria-label": "Coin", style: { background: "transparent", border: "1px solid " + DS.line, color: "#E8E4DC", fontFamily: mono, fontSize: 16, minHeight: 40, padding: "0 8px", colorScheme: "dark" } }, assets.map(c => h("option", { key: c, value: c }, c))) : h("span", { style: { fontFamily: mono, fontSize: 12, color: DS.mute, letterSpacing: "0.12em" } }, "USDT"))),
        h("div", { style: { display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" } }, [100, 500, 1000, 5000, 10000].map(amt => h("button", { type: "button", key: amt, onClick: () => update({ amount: String(amt) }), style: { minHeight: 40, padding: "0 14px", background: form.amount === String(amt) ? "rgba(201,169,97,0.18)" : "transparent", border: "1px solid rgba(201,169,97,0.4)", color: "#E3C98A", cursor: "pointer", fontFamily: mono, fontSize: 12, letterSpacing: "0.06em" } }, "$", amt.toLocaleString("en-US")))))
      : m === "btc" ? h(React.Fragment, null,
        lab("Amount in BTC", null, "don-amount"),
        bigAmount("\u20bf", form.btc, v => update({ btc: v }), "0.001", (assets && assets.length > 1 && onAsset ? h("select", { value: m === "btc" ? "BTC" : "USDT", onChange: e => onAsset(e.target.value), "aria-label": "Coin", style: { background: "transparent", border: "1px solid " + DS.line, color: "#E8E4DC", fontFamily: mono, fontSize: 16, minHeight: 40, padding: "0 8px", colorScheme: "dark" } }, assets.map(c => h("option", { key: c, value: c }, c))) : h("span", { style: { fontFamily: mono, fontSize: 12, color: DS.mute, letterSpacing: "0.12em" } }, "BTC"))),
        h("div", { style: { display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" } }, [0.0005, 0.001, 0.005, 0.01, 0.05].map(amt => h("button", { type: "button", key: amt, onClick: () => update({ btc: String(amt) }), style: { minHeight: 40, padding: "0 12px", background: form.btc === String(amt) ? "rgba(201,169,97,0.18)" : "transparent", border: "1px solid rgba(201,169,97,0.4)", color: "#E3C98A", cursor: "pointer", fontFamily: mono, fontSize: 12, letterSpacing: "0.02em" } }, "\u20bf " + amt))),
        usd > 0 ? hint("About " + fmtUSD(usd) + " at today's price (1 BTC = " + fmtUSD(btcRate()).replace(/\.00$/, "") + (btcUsd && btcUsd.source !== "estimate" ? ", " + btcUsd.source : ", estimate") + "). The receipt uses the price when your transfer is confirmed.") : null)
      : m === "bank" || m === "qris" ? h(React.Fragment, null,
        lab(m === "qris" ? "Amount paid, in Rupiah" : "Amount transferred, in Rupiah", null, "don-amount"),
        bigAmount("Rp", form.idr, v => update({ idr: v }), "500000", m === "bank" && curOptions && curOptions.length > 1 && onWireCur
          ? h("select", { value: "IDR", onChange: e => onWireCur(e.target.value), "aria-label": "Currency", style: { background: "transparent", border: "1px solid " + DS.line, color: "#E8E4DC", fontFamily: mono, fontSize: 16, minHeight: 40, padding: "0 8px", colorScheme: "dark" } }, curOptions.map(c => h("option", { key: c, value: c }, c)))
          : null),
        h("div", { style: { display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" } }, [100000, 250000, 500000, 1000000, 5000000].map(amt => h("button", { type: "button", key: amt, onClick: () => update({ idr: String(amt) }), style: { minHeight: 40, padding: "0 12px", background: form.idr === String(amt) ? "rgba(201,169,97,0.18)" : "transparent", border: "1px solid rgba(201,169,97,0.4)", color: "#E3C98A", cursor: "pointer", fontFamily: mono, fontSize: 12, letterSpacing: "0.02em" } }, fmtIDR(amt)))),
        approx)
      : m === "wire" ? h(React.Fragment, null,
        lab("Amount sent", null, "don-amount"),
        bigAmount(form.wireCur === "EUR" ? "€" : form.wireCur === "SGD" ? "S$" : "$", form.wireAmount, v => update({ wireAmount: v }), "500",
          h("select", { value: form.wireCur, onChange: e => { update({ wireCur: e.target.value }); if (onWireCur) onWireCur(e.target.value); }, "aria-label": "Currency", style: { background: "transparent", border: "1px solid " + DS.line, color: "#E8E4DC", fontFamily: mono, fontSize: 16, minHeight: 40, padding: "0 8px", colorScheme: "dark" } },
            (curOptions && curOptions.length ? curOptions : wireCurs(store.getPaymentConfig().wire)).map(c => h("option", { key: c, value: c }, c)))),
        approx)
      : h(React.Fragment, null,
        lab("Amount paid at the card checkout", null, "don-amount"),
        bigAmount(form.cardCur === "USD" ? "$" : "Rp", form.cardAmount, v => update({ cardAmount: v }), form.cardCur === "USD" ? "50" : "250000",
          h("select", { value: form.cardCur, onChange: e => update({ cardCur: e.target.value }), "aria-label": "Currency", style: { background: "transparent", border: "1px solid " + DS.line, color: "#E8E4DC", fontFamily: mono, fontSize: 16, minHeight: 40, padding: "0 8px", colorScheme: "dark" } },
            h("option", { value: "IDR" }, "IDR"), h("option", { value: "USD" }, "USD"))),
        approx)),

    // reference
    m === "btc" ? h("div", { style: { marginTop: 22 } },
      lab("Transaction ID ", h("span", { style: { color: "#4FD1C5", marginLeft: 4 } }, "\xB7 required"), "don-tx"),
      boxInput({ id: "don-tx", value: form.txHash, onChange: e => update({ txHash: e.target.value }), placeholder: "57b41a7d7e24…", spellCheck: false }),
      /^0x[0-9a-fA-F]{64}$/.test(form.txHash.trim()) ? coinMismatch("USDT") : null,
      hint("Copy it from your wallet or the exchange withdrawal page (also called TXID or hash). We use it to confirm your transfer on the Bitcoin network."))
    : m === "usdt" ? h("div", { style: { marginTop: 22 } },
      lab("Transaction hash ", h("span", { style: { color: "#4FD1C5", marginLeft: 4 } }, "\xB7 required"), "don-tx"),
      boxInput({ id: "don-tx", value: form.txHash, onChange: e => update({ txHash: e.target.value }), placeholder: "0x8a4f7d3c…", spellCheck: false }),
      /^[0-9a-fA-F]{64}$/.test(form.txHash.trim()) ? coinMismatch("BTC") : null,
      hint("Copy it from your wallet or the exchange withdrawal page. We use it to confirm your transfer on chain."))
    : h("div", { className: "b-don-2col", style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 22 } },
      h("div", null, lab("When you paid", null, "don-when"), boxInput({ id: "don-when", type: "datetime-local", value: form.paidAt, onChange: e => update({ paidAt: e.target.value }), mono: false })),
      m === "qris"
        ? h("div", null, lab("Reference in your app", null, "don-ref"), boxInput({ id: "don-ref", value: form.ref, onChange: e => update({ ref: e.target.value }), placeholder: "optional", spellCheck: false }))
        : m === "bank" || m === "wire"
        ? h("div", null, lab(m === "wire" ? "Sender's name at the bank" : "Sender's account name", null, "don-sender"), boxInput({ id: "don-sender", value: form.sender, onChange: e => update({ sender: e.target.value }), placeholder: "as shown by your bank", mono: false }))
        : h("div", null, lab("Order number", null, "don-order"), boxInput({ id: "don-order", value: form.ref, onChange: e => update({ ref: e.target.value }), placeholder: "from your receipt", spellCheck: false }))),
    m !== "usdt" && m !== "btc" ? hint(m === "wire" ? "Optional, but it helps us find your wire quickly. Your name stays private and never appears on the site." : m === "qris" ? "The time of payment is usually enough for us to find it. Anything you add stays private." : m === "bank" ? "Optional, but they help us find your transfer quickly. Your account name stays private and never appears on the site." : "Optional, but it helps us find your payment quickly. It stays private.") : null,

    // message
    h("div", { style: { marginTop: 22 } },
      lab("Message to the scholars (optional)", null, "don-msg"),
      h("textarea", { id: "don-msg", value: form.message, onChange: e => update({ message: e.target.value }), placeholder: "A line of encouragement or in-honour-of…", style: { width: "100%", minHeight: 90, resize: "vertical", background: "rgba(232,228,220,0.04)", border: "1px solid " + DS.line, color: "#E8E4DC", padding: 14, fontSize: 17, fontFamily: serif, lineHeight: 1.6, outline: "none" } })),
    h("label", { style: { display: "flex", gap: 12, alignItems: "center", marginTop: 22, cursor: "pointer", minHeight: 40 } },
      h("input", { type: "checkbox", checked: form.anonymous, onChange: e => update({ anonymous: e.target.checked }), style: { accentColor: "#C9A961", colorScheme: "dark", width: 20, height: 20, flexShrink: 0, margin: 0 } }),
      h("span", { style: { fontFamily: sans, fontSize: 14, color: DS.body, lineHeight: 1.5 } }, "Donate anonymously: your name will not appear in our annual letter or public ledger.")),
    h("label", { style: { display: "flex", gap: 12, alignItems: "start", marginTop: 12, cursor: "pointer" } },
      h("input", { type: "checkbox", checked: form.agreement, onChange: e => update({ agreement: e.target.checked }), style: { accentColor: "#C9A961", colorScheme: "dark", width: 20, height: 20, flexShrink: 0, margin: "1px 0 0" } }),
      h("span", { style: { fontFamily: sans, fontSize: 14, color: DS.body, lineHeight: 1.55 } },
        m === "usdt" || m === "btc" ? "I confirm I have already sent the " + (m === "btc" ? "BTC" : "USDT") + ", I understand that gifts are non-refundable and that blockchain transfers are public and permanent, and I agree to the " : "I confirm I have already made this payment, I understand that gifts are non-refundable, and I agree to the ",
        h("a", { href: "/terms", target: "_blank", rel: "noopener", onClick: e => e.stopPropagation(), style: { color: "#E3C98A", textDecoration: "underline" } }, "Terms"), " and the ",
        h("a", { href: "/privacy", target: "_blank", rel: "noopener", onClick: e => e.stopPropagation(), style: { color: "#E3C98A", textDecoration: "underline" } }, "Privacy Policy"),
        ". The endowment uses every gift for its pillars at its discretion, honouring my wishes where it can.")),
    error && h("div", { role: "alert", style: { marginTop: 18, padding: "10px 14px", background: "rgba(229,134,134,0.08)", border: "1px solid rgba(229,134,134,0.35)", color: "#F0A3A3", fontFamily: sans, fontSize: 14, lineHeight: 1.5 } }, error),
    h("button", { type: "submit", disabled: step === "submitting", style: { width: "100%", marginTop: 26, minHeight: 54, padding: "0 16px", background: step === "submitting" ? "rgba(201,169,97,0.5)" : "#C9A961", color: "#0A1628", border: "none", cursor: step === "submitting" ? "wait" : "pointer", fontFamily: sans, fontSize: 13, letterSpacing: "0.16em", textTransform: "uppercase", fontWeight: 600, boxShadow: "0 16px 32px -16px rgba(201,169,97,0.5)" } }, step === "submitting" ? "Recording…" : "Record Donation →"));
};
const DonateInput = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled
}) => /*#__PURE__*/React.createElement("label", { style: { display: "block" } }, /*#__PURE__*/React.createElement("div", {
  style: {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 11,
    color: "rgba(232,228,220,0.66)",
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    marginBottom: 4
  }
}, label), /*#__PURE__*/React.createElement("input", {
  type: type,
  value: value,
  onChange: e => onChange(e.target.value),
  placeholder: placeholder,
  disabled: disabled,
  style: {
    width: "100%",
    padding: "11px 0",
    background: "transparent",
    border: "none",
    borderBottom: "1px solid rgba(232,228,220,0.26)",
    color: disabled ? "rgba(232,228,220,0.4)" : "#E8E4DC",
    fontSize: 19,
    minHeight: 46,
    fontFamily: "'Cormorant Garamond', serif",
    outline: "none",
    opacity: disabled ? 0.5 : 1
  }
}));

// ============================================================
// MAIN DONATE PAGE
// Step 1: choose how to give (only that method's details are shown).
// Step 2: record the gift (the form follows the chosen method).
// ?method=qris|bank|card|usdt opens the page on that method.
// ============================================================
const MethodPicker = ({ methods, value, onChange, wallet, pay }) => hD("div", {
  id: "donate-methods", role: "radiogroup", "aria-label": "How would you like to give?", className: "b-don-methods",
  style: { display: "grid", gridTemplateColumns: "repeat(" + methods.length + ", minmax(0, 1fr))", gap: 12, scrollMarginTop: 96 },
  onKeyDown: e => {
    const i = methods.findIndex(([k]) => k === value), d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return; e.preventDefault();
    const k = methods[(i + d + methods.length) % methods.length][0]; onChange(k);
    setTimeout(() => { const b = document.querySelector('#donate-methods [data-method="' + k + '"]'); if (b) b.focus(); }, 0);
  }
}, methods.map(([k]) => {
  const m = methodMeta(k, wallet, pay), on = k === value;
  return hD("button", { key: k, type: "button", role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, "data-method": k, onClick: () => onChange(k),
    style: { position: "relative", textAlign: "left", minHeight: 108, padding: "16px 16px 14px", background: on ? "linear-gradient(160deg, rgba(201,169,97,0.2), rgba(201,169,97,0.06))" : DS.card, border: "1px solid " + (on ? DS.gold : "rgba(232,228,220,0.16)"), boxShadow: on ? "0 18px 36px -24px rgba(201,169,97,0.7)" : "none", color: DS.ink, cursor: "pointer", transition: "background .2s, border-color .2s", minWidth: 0 } },
    hD("span", { "aria-hidden": "true", style: { position: "absolute", top: 12, right: 12, width: 20, height: 20, borderRadius: "50%", border: "1px solid " + (on ? DS.gold : "rgba(232,228,220,0.3)"), background: on ? DS.gold : "transparent", color: "#0A1628", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" } }, on ? "✓" : ""),
    hD("span", { style: { display: "block", fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.16em", textTransform: "uppercase", color: on ? DS.goldSoft : DS.mute, paddingRight: 26 } }, m.where),
    hD("span", { style: { display: "block", fontFamily: DS.serif, fontSize: 26, lineHeight: 1.1, marginTop: 8, color: DS.ink } }, m.title),
    hD("span", { style: { display: "block", fontFamily: DS.sans, fontSize: 13, lineHeight: 1.45, marginTop: 6, color: on ? DS.body : DS.mute } }, m.sub));
}));

const AssetBadge = ({ asset, network }) => hD("div", { style: { display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 12px 6px 8px", borderRadius: 999, background: ASSET[asset].color + "22", border: "1px solid " + ASSET[asset].color + "88", fontFamily: DS.sans, fontSize: 13, color: DS.ink, margin: "2px 0 14px" } },
  hD("span", { "aria-hidden": "true", style: { width: 22, height: 22, borderRadius: "50%", background: ASSET[asset].color, color: "#fff", fontWeight: 700, fontSize: 12, display: "inline-flex", alignItems: "center", justifyContent: "center" } }, asset === "BTC" ? "\u20bf" : "\u20ae"),
  hD("strong", { style: { fontWeight: 700 } }, asset), hD("span", { style: { color: DS.mute } }, "\u00b7 " + network));
const AssetPicker = ({ assets, asset, onAsset }) => assets.length > 1 ? hD("div", { role: "radiogroup", "aria-label": "Which coin will you send?", className: "b-don-curs", style: { display: "grid", gridTemplateColumns: "repeat(" + assets.length + ", minmax(0, 1fr))", gap: 10, marginBottom: 20 } },
  assets.map(k => { const on = k === asset, a = ASSET[k]; return hD("button", { key: k, type: "button", role: "radio", "aria-checked": on, onClick: () => onAsset(k), style: { minHeight: 64, padding: "8px 10px", display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: on ? a.color + "26" : "transparent", border: (on ? "2px solid " : "1px solid ") + (on ? a.color : "rgba(232,228,220,0.22)"), color: DS.ink, cursor: "pointer", fontFamily: DS.sans, minWidth: 0 } },
    hD("span", { "aria-hidden": "true", style: { flexShrink: 0, width: 30, height: 30, borderRadius: "50%", background: a.color, color: "#fff", fontWeight: 700, fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center", opacity: on ? 1 : 0.75 } }, k === "BTC" ? "\u20bf" : "\u20ae"),
    hD("span", { style: { minWidth: 0 } },
      hD("span", { style: { display: "block", fontFamily: DS.mono, fontSize: 15, letterSpacing: "0.06em", fontWeight: 600 } }, k),
      hD("span", { style: { display: "block", fontSize: 12, color: on ? DS.body : DS.mute, marginTop: 1 } }, a.name))); })) : null;
// One tab for crypto: the address, QR, network and warnings all switch with the coin
const CryptoTab = ({ pay, wallet, assets, asset, onAsset, copied, copy }) => {
  const a = assets.indexOf(asset) >= 0 ? asset : assets[0];
  return hD("div", { style: dPanel },
    dEyebrow("Step 1 \u00b7 Pay \u00b7 Crypto"),
    assets.length > 1 ? dBody("Choose the coin you will send. Each has its own address: send USDT only to the USDT address, and Bitcoin only to the Bitcoin address.", { marginTop: 10, marginBottom: 16 }) : null,
    hD(AssetPicker, { assets, asset: a, onAsset }),
    a === "BTC" ? hD(BtcPanel, { btc: pay.btc, copied, copy, bare: true }) : hD(UsdtPanel, { wallet, copied, copy, bare: true }));
};
const UsdtPanel = ({ wallet, copied, copy, bare }) => {
  const net = usdtNet(wallet.network), auto = wallet.autoVerify !== false;
  return hD(bare ? React.Fragment : "div", bare ? null : { style: dPanel },
    bare ? null : dEyebrow("Step 1 · Pay · Worldwide"),
    bare ? hD(AssetBadge, { asset: "USDT", network: wallet.anyEvm ? net.chain + " and other EVM networks" : net.chain + " (" + net.code + ")" }) : null,
    dTitle("Send USDT to this address."),
    hD("div", { style: { display: "flex", justifyContent: "center", marginBottom: 20, padding: 20, background: "#F8F4EB", outline: "4px solid " + ASSET.USDT.color, outlineOffset: -4 } }, hD(QRCode, { value: wallet.address, size: 220, logo: "USDT" })),
    dLabel(wallet.anyEvm ? "USDT address" : "USDT deposit address"),
    hD(DCopyRow, { value: wallet.address, id: "addr", copied, onCopy: copy, label: "the USDT address" }),
    hD("div", { style: { marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 } },
      hD(DPair, { label: "Network" }, net.code + " · " + net.chain),
      hD(DPair, { label: "Asset" }, wallet.asset)),
    auto ? hD("div", { style: { marginTop: 18, display: "flex", gap: 10, alignItems: "center", padding: "10px 14px", background: "rgba(79,209,197,0.07)", border: "1px solid rgba(79,209,197,0.3)", fontFamily: DS.sans, fontSize: 13.5, color: DS.body, lineHeight: 1.5 } },
      hD("span", { "aria-hidden": "true", style: { color: DS.teal, fontSize: 16 } }, "✓"),
      hD("span", null, "Verified automatically on chain. Your receipt usually arrives within minutes.")) : null,
    wallet.anyEvm ? dBody(hD(React.Fragment, null, "The same address also receives USDT on ", dStrong("Ethereum"), ", ", dStrong("Polygon"), " and ", dStrong("Arbitrum"), ". " + net.chain + " has the lowest fees."), { marginTop: 14, fontSize: 13.5, color: DS.mute }) : null,
    hD(DSteps, { items: [
      hD(React.Fragment, null, "In your wallet or exchange, choose ", dStrong("USDT"), " on the ", dStrong(net.chain + " (" + net.code + ")"), " network" + (wallet.anyEvm ? " (recommended)." : ".")),
      "Paste the address above, or scan the QR code.",
      hD(React.Fragment, null, "Send any amount, then copy the ", dStrong("transaction hash"), "."),
      auto ? "Record your gift with the hash. We confirm it on chain and email your receipt." : "Record your gift with the hash. We check it on chain and email your receipt."] }),
    hD("div", { role: "note", style: { marginTop: 20, padding: "12px 14px", background: "rgba(229,134,134,0.07)", border: "1px solid rgba(229,134,134,0.32)" } },
      hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.red, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 6 } }, "⚠ Important"),
      hD("div", { style: { fontFamily: DS.sans, fontSize: 13.5, lineHeight: 1.6, color: DS.body } },
        wallet.anyEvm
          ? hD(React.Fragment, null, "Send ", dStrong("only USDT"), ", on " + net.chain + ", Ethereum, Polygon or Arbitrum. Tron (TRC-20) and other networks are not supported and may be lost.")
          : hD(React.Fragment, null, "Send ", dStrong("only USDT on " + net.chain + " (" + net.code + ")"), ". Other tokens, or USDT on any other network, sent to this address may be lost. No deposit fee."))),
    hD(RecordMethodBtn, { method: "usdt" }, "I have sent it · record my gift →"));
};

const BtcPanel = ({ btc, copied, copy, bare }) => {
  const auto = btc.autoVerify !== false, conf = Number(btc.confirmations) || 2;
  return hD(bare ? React.Fragment : "div", bare ? null : { style: dPanel },
    bare ? null : dEyebrow("Step 1 \u00b7 Pay \u00b7 Worldwide"),
    bare ? hD(AssetBadge, { asset: "BTC", network: "Bitcoin network" }) : null,
    dTitle("Send Bitcoin to this address."),
    hD("div", { style: { display: "flex", justifyContent: "center", marginBottom: 20, padding: 20, background: "#F8F4EB", outline: "4px solid " + ASSET.BTC.color, outlineOffset: -4 } }, hD(QRCode, { value: btc.address, size: 220, logo: "BTC" })),
    dLabel("Bitcoin address"),
    hD(DCopyRow, { value: btc.address, id: "btcaddr", copied, onCopy: copy, label: "the Bitcoin address" }),
    hD("div", { style: { marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 } },
      hD(DPair, { label: "Network" }, "Bitcoin"),
      hD(DPair, { label: "Asset" }, "BTC")),
    auto ? hD("div", { style: { marginTop: 18, display: "flex", gap: 10, alignItems: "center", padding: "10px 14px", background: "rgba(79,209,197,0.07)", border: "1px solid rgba(79,209,197,0.3)", fontFamily: DS.sans, fontSize: 13.5, color: DS.body, lineHeight: 1.5 } },
      hD("span", { "aria-hidden": "true", style: { color: DS.teal, fontSize: 16 } }, "\u2713"),
      hD("span", null, "Verified automatically on chain after " + conf + " confirmations, usually within half an hour.")) : null,
    hD(DSteps, { items: [
      hD(React.Fragment, null, "In your wallet or exchange, choose ", dStrong("Bitcoin (BTC)"), " on the ", dStrong("Bitcoin"), " network."),
      "Paste the address above, or scan the QR code.",
      hD(React.Fragment, null, "Send any amount, then copy the ", dStrong("transaction ID"), "."),
      "Record your gift with the transaction ID. We confirm it on chain, value it in dollars on the day it arrives, and email your receipt."] }),
    hD("div", { role: "note", style: { marginTop: 20, padding: "12px 14px", background: "rgba(229,134,134,0.07)", border: "1px solid rgba(229,134,134,0.32)" } },
      hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.red, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 6 } }, "\u26A0 Important"),
      hD("div", { style: { fontFamily: DS.sans, fontSize: 13.5, lineHeight: 1.6, color: DS.body } },
        "Send ", dStrong("only BTC on the Bitcoin network"), ". BTC on BNB Chain, Lightning or any other network, and other coins, sent to this address may be lost.")),
    hD(RecordMethodBtn, { method: "btc" }, "I have sent it \u00b7 record my gift \u2192"));
};
const BankPanel = ({ bank, copied, copy, bare }) => hD(bare ? React.Fragment : "div", bare ? null : { style: dPanel },
  bare ? null : dEyebrow("Step 1 · Pay · Indonesia"),
  bare ? null : dTitle("Transfer from any Indonesian bank.", 14),
  dLocal("Transfer langsung, 100% sampai tanpa potongan."),
  dLabel("Account number"),
  hD(DCopyRow, { value: bank.account, id: "bank", copied, onCopy: copy, big: true, label: "the account number" }),
  hD("div", { style: { marginTop: 18, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 } },
    hD(DPair, { label: "Bank" }, bank.bank),
    hD(DPair, { label: "Currency" }, bank.currency)),
  hD("div", { style: { marginTop: 14 } }, hD(DPair, { label: "Account holder" }, bank.holder)),
  hD(DSteps, { items: [
    "Transfer any amount in Rupiah to the account above. Nothing is deducted.",
    "Record your gift with the amount and the time of transfer. No reference number needed.",
    "We match it against our " + bank.bank + " statement and email your receipt."] }),
  hD(RecordMethodBtn, { method: "bank" }, "I have transferred · record my gift →"));

// A wire goes to one foreign currency pocket per currency (Bank Jago: each pocket takes only its own currency).
// wire.pockets = { USD: "8401…", EUR: "9781…", SGD: "7021…" }; older configs used wire.account + wire.currencies.
const WIRE_ORDER = ["USD", "EUR", "SGD"];
const wirePockets = wire => {
  const p = {};
  if (wire && wire.pockets) WIRE_ORDER.forEach(c => { const v = String(wire.pockets[c] || "").replace(/\s/g, ""); if (v) p[c] = v; });
  if (!Object.keys(p).length && wire && wire.account) { const c = (String(wire.currencies || "USD").toUpperCase().match(/USD|EUR|SGD/) || ["USD"])[0]; p[c] = String(wire.account).replace(/\s/g, ""); }
  return p;
};
const wireCurs = wire => { const c = Object.keys(wirePockets(wire)); return c.length ? WIRE_ORDER.filter(x => c.indexOf(x) >= 0) : ["USD"]; };
const wireCurText = wire => { const c = wireCurs(wire); return c.length > 1 ? c.slice(0, -1).join(", ") + " or " + c[c.length - 1] : c[0]; };
const WIRE_NAMES = { USD: "US dollars", EUR: "Euros", SGD: "Singapore dollars" };
const CurPicker = ({ curs, cur, onCur }) => curs.length > 1 ? hD("div", { role: "radiogroup", "aria-label": "Currency you will send", className: "b-don-curs", style: { display: "grid", gridTemplateColumns: "repeat(" + curs.length + ", minmax(0, 1fr))", gap: 8, marginBottom: 20 } },
  curs.map(k => hD("button", { key: k, type: "button", role: "radio", "aria-checked": k === cur, onClick: () => onCur(k), style: { minHeight: 54, padding: "6px 4px", background: k === cur ? "rgba(201,169,97,0.16)" : "transparent", border: "1px solid " + (k === cur ? DS.gold : "rgba(232,228,220,0.2)"), color: k === cur ? DS.ink : DS.mute, cursor: "pointer", fontFamily: DS.sans, lineHeight: 1.25, minWidth: 0 } },
    hD("span", { style: { display: "block", fontFamily: DS.mono, fontSize: 14, letterSpacing: "0.08em", color: k === cur ? DS.goldSoft : DS.ink } }, k),
    hD("span", { style: { display: "block", fontSize: 11.5, marginTop: 2 } }, CUR_NAMES[k])))) : null;
// One tab for every bank transfer: Rupiah by local transfer, other currencies by SWIFT
const BankTab = ({ pay, curs, cur, onCur, copied, copy }) => {
  const c = curs.indexOf(cur) >= 0 ? cur : curs[0];
  const intl = c !== "IDR";
  return hD("div", { style: dPanel },
    dEyebrow("Step 1 · Pay · Bank transfer"),
    dTitle(curs.length > 1 ? "Transfer in your currency." : intl ? "Send a bank wire in " + c + "." : "Transfer from any Indonesian bank.", 14),
    curs.length > 1 ? dBody(curs.indexOf("IDR") >= 0 ? "Rupiah from any Indonesian bank. Other currencies by international (SWIFT) transfer from anywhere, each to its own account." : "An international (SWIFT) transfer from any bank in the world. Each currency has its own account.", { marginBottom: 18 }) : null,
    hD(CurPicker, { curs, cur: c, onCur }),
    intl ? hD(WirePanel, { wire: pay.wire, cur: c, onCur, copied, copy, bare: true }) : hD(BankPanel, { bank: pay.bank, copied, copy, bare: true }));
};
const WirePanel = ({ wire, cur, onCur, copied, copy, bare }) => {
  const pockets = wirePockets(wire), curs = wireCurs(wire);
  const c = curs.indexOf(cur) >= 0 ? cur : curs[0];
  const rows = [
    ["Beneficiary name", wire.holder, "wname", true],
    ["Account number (" + c + ")", pockets[c], "wacct", true],
    ["SWIFT / BIC", wire.swift, "wswift", true],
    ["Bank", wire.bank, "wbank"],
    ["Bank address", wire.bankAddress, "wbaddr"],
    ["Beneficiary address", wire.city, "wcity"]
  ].filter(r => r[1]);
  const all = rows.map(r => r[0].replace(/ \(.*\)$/, "") + ": " + r[1]).concat(["Currency: " + c, "Purpose: Donation"]).join("\n");
  return hD(bare ? React.Fragment : "div", bare ? null : { style: dPanel },
    bare ? null : dEyebrow("Step 1 · Pay · Worldwide"),
    bare ? null : dTitle("Send a bank wire in " + wireCurText(wire) + ".", 14),
    bare ? null : dBody("An international (SWIFT) transfer from any bank in the world. Choose your currency: each one has its own account number.", { marginBottom: 18 }),
    !bare && curs.length > 1 ? hD("div", { role: "radiogroup", "aria-label": "Currency of your wire", className: "b-don-curs", style: { display: "grid", gridTemplateColumns: "repeat(" + curs.length + ", 1fr)", gap: 8, marginBottom: 20 } },
      curs.map(k => hD("button", { key: k, type: "button", role: "radio", "aria-checked": k === c, onClick: () => onCur(k), style: { minHeight: 52, padding: "6px 8px", background: k === c ? "rgba(201,169,97,0.16)" : "transparent", border: "1px solid " + (k === c ? DS.gold : "rgba(232,228,220,0.2)"), color: k === c ? DS.ink : DS.mute, cursor: "pointer", fontFamily: DS.sans, lineHeight: 1.25 } },
        hD("span", { style: { display: "block", fontFamily: DS.mono, fontSize: 14, letterSpacing: "0.08em", color: k === c ? DS.goldSoft : DS.ink } }, k),
        hD("span", { style: { display: "block", fontSize: 11.5, marginTop: 2 } }, WIRE_NAMES[k])))) : null,
    hD("div", { style: { display: "grid", gap: 14 } },
      rows.map(([label, value, id, boxed]) => hD("div", { key: id },
        dLabel(label),
        boxed
          ? hD(DCopyRow, { value, id, copied, onCopy: copy, big: id === "wacct", label: label.toLowerCase() })
          : hD("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } },
              hD("span", { style: { fontFamily: DS.sans, fontSize: 15, color: DS.ink, fontWeight: 500, lineHeight: 1.45, minWidth: 0 } }, value),
              hD("button", { type: "button", onClick: () => copy(value, id), "aria-label": "Copy " + label.toLowerCase(), style: { flexShrink: 0, minHeight: 36, padding: "0 12px", background: "transparent", border: "1px solid rgba(201,169,97,0.45)", color: copied === id ? DS.green : DS.goldSoft, cursor: "pointer", fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase" } }, copied === id ? "Copied ✓" : "Copy"))))),
    hD("button", { type: "button", onClick: () => copy(all, "wall"), style: { marginTop: 20, width: "100%", minHeight: 46, padding: "0 18px", background: copied === "wall" ? DS.green : DS.gold, color: "#0A1628", border: "none", cursor: "pointer", fontFamily: DS.sans, fontSize: 13, fontWeight: 600, letterSpacing: "0.08em" } }, copied === "wall" ? "All details copied ✓" : "Copy all details (" + c + ")"),
    hD("div", { style: { marginTop: 12, fontFamily: DS.sans, fontSize: 13, lineHeight: 1.6, color: DS.mute } },
      wire.feeNote || "Send " + c + " only to this account. Your bank may charge a sending fee, so wires suit gifts of USD 100 or more."),
    hD(DSteps, { items: [
      "In your bank, choose an international (SWIFT) transfer in " + c + ".",
      hD(React.Fragment, null, "Enter the details above, purpose ", dStrong("donation"), ". If offered, choose the ", dStrong("OUR"), " charge option so the full amount arrives."),
      "Record your gift with the amount and date. We match it against our statement and email your receipt."] }),
    hD(RecordMethodBtn, { method: "wire" }, "I have sent it · record my gift →"));
};

const CardLogos = () => hD("div", { style: { display: "flex", gap: 8, flexShrink: 0 } },
  hD("span", { style: { background: "#FFFFFF", borderRadius: 4, padding: "5px 9px", display: "inline-flex", alignItems: "center" } },
    hD("svg", { width: "40", height: "24", viewBox: "0 0 46 28", role: "img", "aria-label": "Mastercard" },
      hD("circle", { cx: "18", cy: "14", r: "11", fill: "#EB001B" }), hD("circle", { cx: "28", cy: "14", r: "11", fill: "#F79E1B" }),
      hD("path", { d: "M23 5.9 A11 11 0 0 1 27 14 A11 11 0 0 1 23 22.1 A11 11 0 0 1 19 14 A11 11 0 0 1 23 5.9 Z", fill: "#FF5F00" }))),
  hD("span", { style: { background: "#FFFFFF", borderRadius: 4, padding: "5px 9px", display: "inline-flex", alignItems: "center" } },
    hD("svg", { width: "44", height: "24", viewBox: "0 0 52 28", role: "img", "aria-label": "Visa" },
      hD("text", { x: "26", y: "19.5", textAnchor: "middle", fontFamily: "Arial Black, Arial, sans-serif", fontStyle: "italic", fontWeight: "900", fontSize: "15", fill: "#1A1F71", letterSpacing: "0.5" }, "VISA"))));

const CardPanel = ({ card }) => {
  const fee = Number(card.feePct != null ? card.feePct : 5);
  return hD("div", { style: dPanel },
    hD("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" } },
      hD("div", null, dEyebrow("Step 1 · Pay · Card"), dTitle("Give with Visa or Mastercard.", 0)),
      hD(CardLogos)),
    dBody("No crypto wallet or Indonesian bank needed. You pay any amount on our secure checkout partner, Lynk, and it opens in a new tab.", { marginTop: 16 }),
    hD("button", { type: "button", onClick: () => window.open(card.link, "_blank", "noopener,noreferrer"), style: { marginTop: 20, width: "100%", minHeight: 50, padding: "0 20px", background: "linear-gradient(120deg, #EAD9A8, #C9A961 55%, #B08F4C)", color: "#131A33", border: "none", cursor: "pointer", fontFamily: DS.sans, fontSize: 13, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 10 } }, "Pay by card ↗"),
    fee > 0 ? hD("div", { style: { marginTop: 12, fontFamily: DS.sans, fontSize: 13, lineHeight: 1.6, color: DS.mute } },
      "The checkout keeps about " + fee + "% as a card processing fee. For the full amount to arrive, QRIS or a bank transfer is best.") : null,
    hD(DSteps, { items: [
      "Open the secure checkout and pay any amount.",
      "Record your gift with the amount and, if you have it, the order number from your receipt.",
      "We match it against the checkout and email your receipt."] }),
    hD(RecordMethodBtn, { method: "card" }, "I have paid · record my gift →"));
};

const fmtGiftDate = s => { const d = s ? new Date(s) : null; return d && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; };

const DonatePage = ({
  onExit,
  onApply
}) => {
  const store = useDonateStore();
  const wallet = store.walletInfo();
  const pay = store.getPaymentConfig ? store.getPaymentConfig() : {
    usdt: {},
    bank: { bank: "Bank Jago", account: "107540735665", holder: "Brial Asif Hayi Paka", currency: "IDR \xB7 Rupiah" },
    card: {}
  };
  const methods = availableMethods(store, pay);
  const qs = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new Map(); } })();
  // ?method=bank&currency=EUR (or the older ?method=wire) opens the bank tab on that currency
  const [bankCur, setBankCur] = useStateD(() => { const c = String(qs.get("currency") || "").toUpperCase(); return c || (qs.get("method") === "wire" ? "USD" : null); });
  // ?method=crypto&asset=btc, or the older ?method=usdt / ?method=btc, opens the crypto tab on that coin
  const [cryptoAsset, setCryptoAsset] = useStateD(() => { const m = qs.get("method"), a = String(qs.get("asset") || "").toUpperCase(); return a === "BTC" || a === "USDT" ? a : m === "btc" ? "BTC" : m === "usdt" ? "USDT" : null; });
  const [picked, setPicked] = useStateD(() => { const m = qs.get("method"); return m === "wire" ? "bank" : m === "usdt" || m === "btc" ? "crypto" : m || null; });
  const method = methods.some(([k]) => k === picked) ? picked : methods[0] ? methods[0][0] : "usdt";
  const bCurs = bankCurs(pay);
  const bCur = bCurs.indexOf(bankCur) >= 0 ? bankCur : bCurs[0] || "IDR";
  const cAssets = cryptoAssets(pay);
  const cAsset = cAssets.indexOf(cryptoAsset) >= 0 ? cryptoAsset : cAssets[0] || "USDT";
  const formMethod = method === "bank" ? (bCur === "IDR" ? "bank" : "wire") : method === "crypto" ? (cAsset === "BTC" ? "btc" : "usdt") : method;
  // "record my gift" buttons and other pages can switch the method
  useEffectD(() => {
    const f = e => { const m = e && e.detail; if (m && DONATE_METHODS.some(([k]) => k === m)) { if (m === "usdt" || m === "btc") setCryptoAsset(m.toUpperCase()); setPicked(m === "wire" ? "bank" : m === "usdt" || m === "btc" ? "crypto" : m); } };
    window.addEventListener("brial:donate-method", f);
    return () => window.removeEventListener("brial:donate-method", f);
  }, []);
  const rawDonations = store.listDonations();
  // Real public gifts only: drop internal aggregates, fold in pillar grants as their own rows.
  // A gift that is not confirmed yet is listed as Pending for everyone to see, and joins the
  // totals only once the founder, or the on-chain check, has verified it.
  const donations = (() => {
    const real = (rawDonations || []).filter(d => d.id !== "LEGACY-SUMMARY" && d.id !== "PILLAR-GRANTS" && d.id !== "PILLAR-LINKS" && d.id !== "EBOOKS-CATALOG" && d.id !== "FOODLAND-CONTENT" && d.id !== "PAYMENT-CONFIG" && d.id !== "WORSHIP-CONTENT" && d.id !== "WATER-CONTENT" && d.id !== "PILLAR-STATUS" && String(d.id || "").indexOf("PILLAR-CONTENT-") !== 0 && String(d.name || "").slice(0, 2) !== "__");
    const pillarRows = (store.getPillarGrants ? store.getPillarGrants().filter(g => !g.archived && Number(g.amount) > 0) : []).map(g => ({
      id: g.id,
      name: (g.partner || "Pillar grant") + (g.project ? " · " + g.project : ""),
      anonymous: false,
      amount: g.amount,
      txHash: g.txRef || "",
      submittedAt: g.date,
      verified: true
    }));
    return [...real, ...pillarRows].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
  })();
  const confirmed = donations.filter(d => d.verified === true);
  const recentRows = donations.slice(0, 6);
  const [copied, copy] = useCopy();
  const totalRaised = confirmed.reduce((a, d) => a + (d.amount || 0), 0);
  const donorCount = confirmed.length;
  const net = usdtNet(wallet.network);
  const panel = method === "qris" ? hD(QrisCard, { qris: pay.qris })
    : method === "bank" ? hD(BankTab, { pay, curs: bCurs, cur: bCur, onCur: setBankCur, copied, copy })
    : method === "card" ? hD(CardPanel, { card: pay.card })
    : method === "btc" ? hD(BtcPanel, { btc: pay.btc, copied, copy })
    : method === "crypto" ? hD(CryptoTab, { pay, wallet, assets: cAssets, asset: cAsset, onAsset: setCryptoAsset, copied, copy })
    : hD(UsdtPanel, { wallet, copied, copy });

  return hD("div", { style: { minHeight: "100vh", background: "#0A1628", color: DS.ink } },
    hD("div", { "aria-hidden": "true", style: { position: "fixed", inset: 0, opacity: 0.04, pointerEvents: "none", backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><g fill='none' stroke='%23C9A961' stroke-width='0.5'><path d='M60 10 L70 40 L100 30 L80 55 L110 60 L80 65 L100 90 L70 80 L60 110 L50 80 L20 90 L40 65 L10 60 L40 55 L20 30 L50 40 Z'/></g></svg>\")" } }),
    hD(DonateNav, { onExit, onApply }),
    hD("main", { style: { position: "relative", maxWidth: 1280, margin: "0 auto", padding: "56px clamp(20px, 4vw, 56px) 80px" } },
      // ---- hero ----
      hD("div", { style: { marginBottom: 48, maxWidth: 920 } },
        hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.gold, letterSpacing: "0.26em", textTransform: "uppercase", display: "inline-flex", alignItems: "center", gap: 12 } },
          hD("span", { style: { width: 24, height: 1, background: DS.gold, opacity: 0.6 } }), "Patronage \xB7 Direct to corpus"),
        hD("h1", { style: { fontFamily: DS.serif, fontSize: "clamp(44px, 6vw, 84px)", fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.02em", color: DS.ink, margin: "20px 0 24px" } },
          "Underwrite a future ", hD("em", { style: { fontStyle: "italic", color: DS.gold } }, "directly"), "."),
        hD("p", { style: { fontFamily: DS.sans, fontSize: "clamp(16px, 1.6vw, 18px)", lineHeight: 1.7, fontWeight: 300, color: "rgba(232,228,220,0.8)", margin: 0, maxWidth: 760 } },
          "The Brial Endowment accepts " + (() => { const parts = methods.map(([k]) => k === "usdt" ? "USDT on " + net.chain + " (" + net.code + ")" : k === "crypto" ? (cAssets.length > 1 ? "USDT and Bitcoin" : cAssets[0] === "BTC" ? "Bitcoin" : "USDT") + " from anywhere" : k === "btc" ? "Bitcoin" : k === "qris" ? "QRIS from any Indonesian bank or e-wallet" : k === "bank" ? "bank transfers in " + (bCurs.length > 1 ? bCurs.slice(0, -1).join(", ") + " and " + bCurs[bCurs.length - 1] : bCurs[0]) : k === "card" ? "Visa and Mastercard" : "").filter(Boolean); return parts.length > 1 ? parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1] : parts[0] || "gifts"; })() + ". Every gift is recorded on our open ledger and disbursed, in full, to the work: a scholar's tuition or one of the endowment's pillars. The endowment deducts nothing from your gift: no handling fee, no commission, no cut for fundraising. Just the work, and the principal that keeps it going. Every gift here first came from God. We only pass it on."),
        hD("div", { className: "b-don-stats", style: { marginTop: 36, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: "rgba(201,169,97,0.14)" } },
          [{ l: "Patron contributions", v: fmtAmount(totalRaised) }, { l: "Gifts on record", v: donorCount }, { l: "Of every gift, to the work", v: "100%" }].map((t, i) =>
            hD("div", { key: i, style: { padding: "22px 26px", background: "rgba(20,36,66,0.6)", minWidth: 0 } },
              hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.mute, letterSpacing: "0.14em", textTransform: "uppercase" } }, t.l),
              hD("div", { className: "b-don-stat-v", style: { fontFamily: DS.serif, fontSize: 36, fontWeight: 400, color: DS.ink, marginTop: 10, letterSpacing: "-0.01em", lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } }, t.v))))),

      // ---- step 1: choose ----
      hD("section", { "aria-labelledby": "don-choose", style: { marginBottom: 24 } },
        hD("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 14, flexWrap: "wrap", marginBottom: 16 } },
          hD("div", null,
            dEyebrow("\xA7 I · Choose how to give"),
            hD("h2", { id: "don-choose", style: { fontFamily: DS.serif, fontSize: "clamp(28px, 3.4vw, 36px)", fontWeight: 400, color: DS.ink, letterSpacing: "-0.01em", margin: "10px 0 0", lineHeight: 1.1 } }, "How would you like to give?")),
          hD("div", { style: { fontFamily: DS.sans, fontSize: 13, color: DS.mute } }, "Every gift gets an email receipt and a line on the open ledger.")),
        hD(MethodPicker, { methods, value: method, onChange: setPicked, wallet, pay })),

      // ---- step 1 details + step 2 form ----
      hD("div", { style: { display: "grid", gridTemplateColumns: "minmax(320px, 1fr) 1.2fr", gap: 28, alignItems: "start" } },
        hD("div", { id: "donate-pay", style: { minWidth: 0 } }, panel),
        hD("div", { style: { minWidth: 0 } }, hD(DonationForm, { wallet, method: formMethod, methodLabel: method === "crypto" ? (cAsset === "BTC" ? "Bitcoin (BTC)" : "USDT") : methodMeta(method, wallet, pay).title + (method === "bank" && bCurs.length > 1 ? " · " + bCur : ""), wireCur: bCur, onWireCur: setBankCur, curOptions: bCurs, assets: cAssets, onAsset: setCryptoAsset }))),

      // ---- recent gifts ----
      recentRows.length > 0 && hD("section", { "aria-labelledby": "don-recent", style: { marginTop: 80 } },
        hD("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 22, flexWrap: "wrap", gap: 14 } },
          hD("div", null,
            dEyebrow("\xA7 III · Recent patrons"),
            hD("h2", { id: "don-recent", style: { fontFamily: DS.serif, fontSize: "clamp(28px, 3.4vw, 36px)", fontWeight: 400, color: DS.ink, letterSpacing: "-0.01em", margin: "10px 0 0", lineHeight: 1.1 } }, "The most recent gifts.")),
          hD("div", { style: { display: "flex", gap: 16, alignItems: "baseline", flexWrap: "wrap" } },
            hD("span", { style: { fontFamily: DS.sans, fontSize: 13, color: DS.mute } }, "Anonymous donors appear as “Anonymous patron”."),
            hD("a", { href: "/proof", style: { fontFamily: DS.sans, fontSize: 13, color: DS.goldSoft, textDecoration: "underline", textUnderlineOffset: 3 } }, "See the full ledger →"))),
        hD("div", { role: "list", style: { display: "flex", flexDirection: "column", gap: 1, background: "rgba(201,169,97,0.12)" } },
          recentRows.map(d => hD("div", { key: d.id, role: "listitem", className: "b-don-row", style: { display: "grid", gridTemplateColumns: "minmax(0, 1.6fr) minmax(90px, 0.6fr) minmax(0, 1.2fr) 112px", gap: 20, padding: "18px 24px", background: "rgba(20,36,66,0.55)", alignItems: "center" } },
            hD("div", { className: "b-don-row-name", style: { minWidth: 0 } },
              hD("div", { style: { fontFamily: DS.serif, fontSize: 21, color: DS.ink, letterSpacing: "-0.01em", lineHeight: 1.25 } }, d.anonymous ? "Anonymous patron" : d.name),
              fmtGiftDate(d.submittedAt) ? hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: DS.mute, letterSpacing: "0.08em", marginTop: 4 } }, fmtGiftDate(d.submittedAt)) : null,
              d.message && hD("div", { style: { fontFamily: DS.serif, fontStyle: "italic", fontSize: 15, color: "rgba(232,228,220,0.72)", marginTop: 6, lineHeight: 1.5 } }, "“", d.message, "”")),
            hD("div", { className: "b-don-row-amt", style: { fontFamily: DS.serif, fontSize: 28, color: DS.gold, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" } }, fmtAmount(d.amount)),
            hD("div", { className: "b-don-row-ref", title: d.txHash || "", style: { fontFamily: DS.mono, fontSize: 12, color: DS.mute, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 } }, d.txHash || "—"),
            hD("div", { className: "b-don-row-status", style: { textAlign: "right" } },
              hD("span", { style: { display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 9px", background: d.verified ? "rgba(134,229,167,0.14)" : "rgba(201,169,97,0.14)", border: "1px solid " + (d.verified ? "rgba(134,229,167,0.45)" : "rgba(201,169,97,0.45)"), color: d.verified ? DS.green : DS.goldSoft, fontFamily: DS.mono, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", whiteSpace: "nowrap" } }, d.verified ? "✓ Verified" : "Pending"))))))),
    hD("footer", { style: { background: "#060E1C", padding: "56px clamp(20px, 4vw, 56px) 30px", borderTop: "1px solid rgba(201,169,97,0.15)", marginTop: 80 } },
      hD("div", { style: { maxWidth: 1280, margin: "0 auto", textAlign: "center" } },
        hD("div", { style: { display: "flex", gap: 22, justifyContent: "center", flexWrap: "wrap", marginBottom: 18 } },
          [["/", "Home"], ["/proof", "Open ledger"], ["/terms", "Terms"], ["/privacy", "Privacy"], ["#install", "Install the app"]].map(([href, t]) => hD("a", { key: href, href, "data-install-app": href === "#install" ? "" : undefined, style: { fontFamily: DS.sans, fontSize: 13, color: DS.mute, textDecoration: "none", padding: "10px 4px", display: "inline-block" } }, t))),
        hD("div", { style: { fontFamily: DS.mono, fontSize: 11, color: "rgba(232,228,220,0.58)", letterSpacing: "0.16em", textTransform: "uppercase", lineHeight: 1.8 } }, "\xA9 MMXXVI \xB7 The Brial Endowment", hD("br", null), "brialendowment.org"))));
};
window.DonatePage = DonatePage;
})();
