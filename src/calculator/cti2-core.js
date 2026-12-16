// cti2-core.js: calculation code of the Concrete Technology Illustrated Volume 2 tools (book P8 Volume 2:
// Chapter 12 shrinkage and creep, Chapter 13 fresh concrete, Chapter 14 maturity, Chapter 16 carbonation and chlorides).
// One plain object, no DOM, no requests. Test cases with the printed book values: src/calculator/test-cti2.mjs.
// Rounding follows the book: round half up, every step uses the value printed before it.
const CTI2 = (function () {
'use strict';
const NOTE = "A learning and screening tool. It does not replace trial mixes, standards or an engineer's judgment.";
const IN = 25.4, FT = 0.3048, PSI = 145.0377377, YR = 365.25 * 24 * 3600, KGM3_PCF = 16.0185, YD3 = 0.764555;
function rh(v, d) { if (!isFinite(v)) return v; const s = v < 0 ? -1 : 1; return s * Number(Math.round(Number(Math.abs(v).toFixed(9) + 'e' + d)) + 'e-' + d); }
const r0 = v => rh(v, 0), r1 = v => rh(v, 1), r2 = v => rh(v, 2), r3 = v => rh(v, 3), r4 = v => rh(v, 4);
const sum = a => a.reduce((s, v) => s + v, 0);
function erf(x) { // series and continued fraction, |error| < 1e-12 on 0..6
  const s = x < 0 ? -1 : 1; x = Math.abs(x);
  if (x < 2.5) { let t = x, total = x, n = 0; while (Math.abs(t) > 1e-17 * Math.abs(total)) { n++; t *= -x * x / n; total += t / (2 * n + 1); } return s * 2 / Math.sqrt(Math.PI) * total; }
  let f = 0; for (let k = 60; k >= 1; k--) f = k / 2 / (x + f);
  return s * (1 - Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f));
}
function erfinv(y) { let lo = 0, hi = 5; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (erf(m) < y) lo = m; else hi = m; } return (lo + hi) / 2; }

// ---------- Chapter 12: EN 1992-1-1:2004, 3.1.4 and Annex B, class N cement ----------
const KH = [[100, 1.0], [200, 0.85], [300, 0.75], [500, 0.70]];
function kh(h0) { if (h0 <= 100) return 1.0; if (h0 >= 500) return 0.70; for (let i = 0; i + 1 < KH.length; i++) { const [a, ka] = KH[i], [b, kb] = KH[i + 1]; if (h0 >= a && h0 <= b) return ka + (kb - ka) * (h0 - a) / (b - a); } }
const ecmGPa = fcm => 22 * Math.pow(fcm / 10, 0.3);
// WE 12.1: shrinkage. h0 = 2 Ac/u (per meter width when u is the drying perimeter per meter)
function shrinkEN(p) {
  const h0 = r0(p.h0 != null ? p.h0 : 2 * p.Ac / p.u), k = r3(kh(h0)), bRH = r3(1.55 * (1 - Math.pow(p.RH / 100, 3)));
  const e0 = r0(0.85 * (220 + 110 * 4) * Math.exp(-0.12 * p.fcm / 10) * bRH);
  const dt = p.t - p.ts, bds = r3(dt / (dt + 0.04 * Math.sqrt(Math.pow(h0, 3)))), ecd = r0(bds * k * e0);
  const ecaInf = r0(2.5 * (p.fck - 10)), bas = r3(1 - Math.exp(-0.2 * Math.sqrt(p.t))), eca = r0(bas * ecaInf), ecs = ecd + eca;
  const ecdInf = r0(k * e0), ecsInf = ecdInf + ecaInf, dL = p.L != null ? r1(ecs * 1e-6 * p.L * 1000) : null;
  return { h0, kh: k, bRH, e0, dt, bds, ecd, ecaInf, bas, eca, ecs, ecdInf, ecsInf, frac: r2(ecs / ecsInf), dL, dLin: dL != null ? r2(dL / IN) : null };
}
// WE 12.2: ACI PRC-209-92 time functions with an assumed ultimate shrinkage (moist cured 7 d: t/(35+t); steam cured: t/(55+t))
function shrinkACI(esu, t, Lin, steam) {
  const c = steam ? 55 : 35, f = r2(t / (c + t)), e = r0(f * esu);
  return { c, f, e, d: Lin != null ? r2(e * 1e-6 * Lin) : null };
}
// WE 12.3: creep coefficient (Annex B) and the effective modulus
function creepEN(p) {
  const h0 = r0(p.h0 != null ? p.h0 : 2 * p.Ac / p.u), a = [0.7, 0.2, 0.5].map(e => Math.min(1, Math.pow(35 / p.fcm, e)));
  const cbrt = r3(Math.pow(h0, 1 / 3)), den = r3(0.1 * cbrt), fr = r3((1 - p.RH / 100) / den);
  const phiRH = a[0] === 1 && a[1] === 1 ? r3(1 + fr) : r3((1 + fr * a[0]) * a[1]);
  const bf = r3(16.8 / Math.sqrt(p.fcm)), bt = r3(1 / (0.1 + Math.pow(p.t0, 0.2))), phi0 = r2(phiRH * bf * bt);
  const bH = r0(Math.min(1.5 * (1 + Math.pow(0.012 * p.RH, 18)) * h0 + 250 * a[2], 1500 * a[2]));
  const tEnd = p.t0 + p.days, bc = r2(Math.pow(p.days / (bH + p.days), 0.3)), phi = r2(phi0 * bc);
  const Ecm = p.Ecm != null ? p.Ecm : r1(ecmGPa(p.fcm)), eel = r0(p.sig / (Ecm * 1000) * 1e6), Eeff = r1(Ecm / (1 + phi)), etot = r0(p.sig / (Eeff * 1000) * 1e6);
  const L = p.L;
  return { h0, a, cbrt, den, fr, phiRH, bf, bt, phi0, bH, tEnd, bc, phi, Ecm, eel, Eeff, etot, ecr: etot - eel, ratio: r1(etot / eel),
    dLel: L != null ? r1(eel * 1e-6 * L * 1000) : null, dLtot: L != null ? r1(etot * 1e-6 * L * 1000) : null, half: r1(0.5 * p.fck), linear: p.sig <= 0.45 * p.fck };
}

// ---------- Chapter 13: density, yield and air of fresh concrete (ASTM C138, EN 12350-6, ASTM C231) ----------
// mix: [{name, m, rd}] per design volume (kg/m3 with RD, or lb/yd3 with SG); measure: volume (m3 or ft3), empty and full masses
function fresh(p) {
  const us = p.units === 'US', rw = us ? 62.4 : 1000, dv = us ? 3 : 4;
  const V = p.mix.map(x => rh(x.m / (x.rd * rw), dv)), M = sum(p.mix.map(x => x.m)), Vs = rh(sum(V), dv);
  const T = us ? r1(M / Vs) : r0(M / Vs), airDesign = us ? r1((27 - Vs) / 27 * 100) : r1((1 - Vs) * 100);
  const net = r2(p.full - p.empty), D = us ? r1(net / p.Vm) : r0(net / p.Vm);
  const W = p.order != null ? Math.trunc(M * p.order) : null;
  const Y = W != null ? (us ? r2(W / (D * 27)) : r2(W / D)) : null, RY = Y != null ? r2(Y / p.order) : null;
  const A = r1((T - D) / T * 100);
  return { us, V, M, Vs, T, airDesign, net, D, W, Y, RY, A, short: Y != null ? r2(Y - p.order) : null, Dother: us ? r0(D * KGM3_PCF) : r1(D / KGM3_PCF) };
}
// EN 12350-6: container calibrated with water (mass of water / density of water at 20 C)
function freshEN(p) {
  const rw = p.rw || 998.2, V = r3(p.mw / rw * 1000), net = r2(p.full - p.empty), D = r0(net / (V / 1000));
  const out = { V, net, D };
  if (p.design) { out.diff = p.design - D; out.diffPct = r1(out.diff / p.design * 100); }
  if (p.cubes) { const vc = +Math.pow(p.cube, 3).toFixed(6), vt = +(p.cubes * vc).toFixed(5), vn = +(vt * (1 + p.waste / 100)).toFixed(5); Object.assign(out, { vc, vt, vn, mneed: r1(vn * D), mcube: r2(vc * D) }); }
  return out;
}
// ASTM C231: aggregate correction factor G and air A = A1 - G
function airC231(p) { const Fs = r2(p.S / p.B * p.Fb), Cs = r2(p.S / p.B * p.Cb); return { Fs, Cs, A: r1(p.A1 - p.G) }; }

// ---------- Chapter 14: Nurse-Saul maturity (ASTM C1074) ----------
// seg: [[hours, temperature], ...]; T0 datum; Tref for equivalent age; optional curve (two points, strength linear in log10 M)
function maturity(p) {
  const terms = p.seg.map(s => ({ dt: s[0], T: s[1], d: s[1] - p.T0, m: r0((s[1] - p.T0) * s[0]) }));
  const M = sum(terms.map(t => t.m)), el = sum(terms.map(t => t.dt)), te = r1(M / (p.Tref - p.T0));
  const out = { terms, M, el, te };
  if (p.curve) {
    const [[m1, s1], [m2, s2]] = p.curve, l1 = r3(Math.log10(m1)), l2 = r3(Math.log10(m2)), b = r1((s2 - s1) / (l2 - l1)), a = r1(s1 - b * l1), lM = r3(Math.log10(M));
    Object.assign(out, { l1, l2, b, a, lM, S: r1(a + b * lM) });
    if (p.target != null) out.Mt = r0(Math.pow(10, (p.target - a) / b));
  }
  const Mt = p.Mtarget != null ? p.Mtarget : out.Mt;
  if (Mt != null && p.Tnext != null) { out.MtUsed = Mt; out.rem = Mt - M; out.rate = p.Tnext - p.T0; out.h = r1(out.rem / out.rate); out.tot = r1(el + out.h); }
  return out;
}

// ---------- Chapter 16: carbonation (x = K sqrt t) and chloride initiation (Fick, erf solution) ----------
function carbonation(x, t, cover) { const K = r2(x / Math.sqrt(t)), tc = r1(Math.pow(cover / K, 2)); return { sqt: r2(Math.sqrt(t)), K, tc, rem: r1(tc - t), x100: r1(K * 10) }; }
// time to initiation for a cover x (mm), D in m2/s (printed as mm2/yr), or in in.2/yr with x in in.
function initTime(p) {
  const D = p.units === 'US' ? p.D : r1(p.D * 1e6 * YR);
  const rhs = r4((p.Cc - p.C0) / (p.Cs - p.C0)), e = r4(1 - rhs), z = r2(erfinv(e)), z2 = r4(z * z), den = r1(4 * D * z2), t = r1(p.x * p.x / den);
  return { D, rhs, erf: e, z, z2, den, x2: p.x * p.x, t };
}
// cover for a target initiation time T (years); D in in.2/yr (US) or mm2/yr (SI); x = 2 z sqrt(D T)
function coverFor(p) {
  const rhs = r4((p.Cc - p.C0) / (p.Cs - p.C0)), e = r4(1 - rhs), z = r2(erfinv(e)), DT = r3(p.D * p.T), sq = r4(Math.sqrt(DT)), x = r2(2 * z * sq);
  const us = p.units === 'US', spec = r2(x + p.tol), specR = us ? Math.ceil(spec * 4 - 1e-9) / 4 : Math.ceil(spec / 5 - 1e-9) * 5;
  return { rhs, erf: e, z, DT, sq, x, spec, specR, xOther: us ? r0(x * IN) : r2(x / IN), specOther: us ? r0(specR * IN) : r2(specR / IN) };
}

return { NOTE, IN, FT, PSI, KGM3_PCF, YD3, rh, erf, erfinv, kh, ecmGPa, shrinkEN, shrinkACI, creepEN, fresh, freshEN, airC231, maturity, carbonation, initTime, coverFor };
})();
