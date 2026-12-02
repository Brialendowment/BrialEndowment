const GPC = (function () {
'use strict';
// Constants and formulas follow Chapters 2, 3, 4, 7 and 11 (p9_ch0N_verify.py). One plain object, no DOM.
const T = {"PQ":[["N",3.22,28.7,8.9,1.39,180],["E",3.22,27.7,8.6,1.38,100],["O",3.22,29.5,9.15,1.41,400],["K",2.88,31.7,11.0,1.48,960],["M",2.58,32.1,12.45,1.52,780],["STAR",2.5,26.5,10.6,1.41,60],["RU",2.4,33.2,13.85,1.56,2100],["D",2.0,29.4,14.7,1.53,400],["B-W 50",1.6,26.2,16.35,1.53,280],["STIXSO RR",3.25,30.0,9.22,1.42,830]],"NAOH_SOL":{"8":262,"10":314,"12":361,"14":404,"16":444}};
const M = { Na: 22.99, NaOH: 40.00, Na2O: 61.98, SiO2: 60.08, H2O: 18.02, Al2O3: 101.96, CaO: 56.08, Na2SiO3: 122.06, Na2SiO3_5H2O: 212.16 };
const NA2 = 45.98;            // 2 x Na
const KGYD = 1.6856;          // lb/yd3 per kg/m3 (printed factor)
const KSI = 11.62;            // lb/(yd3 ksi) per kg/(m3 MPa)
const LB_G = 453.59237, OZ_G = 28.349523, GAL_L = 3.785411784, BTU_KJ = 1.05506, FT3_YD3 = 27;
const OXY = { n: [3, 5], cal: [179.7, 232.9] };   // OxyChem Table 11, heat of solution, cal/g at 3 and 5 mol water per mol NaOH
const DH_DIL = 44.5;          // kJ/mol, dilute solution
const hu = (v, n) => { const s = Math.pow(10, n || 0); return (v < 0 ? -1 : 1) * Math.floor(Math.abs(v) * s + 0.5 + 1e-9) / s; };
const fail = m => { throw new Error(m); };
const pos = (v, name) => { if (!(v > 0)) fail(name + ' must be greater than zero.'); return v; };
const sum = a => a.reduce((x, y) => x + y, 0);

// ---- Module 1: Na+ dosing, NaOH mass, molarity, heat (Chapter 4) ----
function naohFromNa(bin, pct, pur) {
  pos(bin, 'Binder mass'); pos(pur, 'Purity');
  const na = hu(bin * pct / 100, 1), pure = hu(na * M.NaOH / M.Na, 1), weigh = hu(pure / (pur / 100), 1);
  const na2o = hu(na * M.Na2O / NA2, 1), na2oPct = hu(na2o / bin * 100, 1);
  return { na, pure, weigh, na2o, na2oPct, mol: hu(na / M.Na, 2) };
}
function naFromNaOH(naoh, bin) {
  pos(bin, 'Binder mass');
  const na = hu(naoh * M.Na / M.NaOH, 2), pct = hu(na / bin * 100, 1);
  return { na, pct, na2oPct: hu(pct * M.Na2O / NA2, 1) };
}
function dH10() { return hu(OXY.cal[1] * 4.184 * M.NaOH / 1000, 1); }   // 39.0 kJ/mol at 5 mol water per mol (about 10 M, 30 %)
function molarity(Mv, pur, vol) {
  pos(Mv, 'Molarity'); pos(pur, 'Purity'); vol = vol || 1;
  const pure = hu(Mv * M.NaOH, 1), weigh = hu(pure / (pur / 100), 1), d = dH10();
  const Q = hu(Mv * d, 0), Qd = hu(Mv * DH_DIL, 0);
  return { pure, weigh, dH: d, Q, QBtu: Math.round(hu(Q / BTU_KJ, 0)), Qdil: Qd, QdilBtu: Math.round(hu(Qd / BTU_KJ, 0)),
    pureV: hu(pure * vol, 1), weighV: hu(weigh * vol, 1), QV: hu(Q * vol, 0), vol };
}
function heatMix(naoh, water) {
  pos(naoh, 'NaOH mass'); pos(water, 'Water mass');
  const mol = hu(naoh / M.NaOH, 2), n = hu((water / M.H2O) / mol, 2);
  const cal = hu(OXY.cal[0] + (OXY.cal[1] - OXY.cal[0]) * (n - OXY.n[0]) / (OXY.n[1] - OXY.n[0]), 1);
  const Q = hu(naoh * cal * 4.184 / 1000, 0), Qd = hu(mol * DH_DIL, 0);
  return { mol, n, cal, Q, QBtu: Math.round(hu(Q / BTU_KJ, 0)), Qdil: Qd, QdilBtu: Math.round(hu(Qd / BTU_KJ, 0)),
    pct: hu(naoh / (naoh + water) * 100, 0), molal: hu(mol / (water / 1000), 1), inRange: n >= OXY.n[0] && n <= OXY.n[1] };
}
function metasilicate(bin, pct, water) {
  pos(bin, 'Binder mass');
  const frac = hu(NA2 / M.Na2SiO3, 4), na = hu(bin * pct / 100, 1), ms = hu(na / frac, 1), si = hu(ms * M.SiO2 / M.Na2SiO3, 1);
  const frac5 = hu(NA2 / M.Na2SiO3_5H2O, 4), penta = hu(na / frac5, 1), pw = hu(penta - ms, 1), wnew = hu(water - pw, 1);
  return { frac, na, ms, si, frac5, penta, pw, wnew, wb: hu(water / bin, 2) };
}

// ---- Module 2: silicate ratio, Ms, water to solids (Chapter 4, Chapter 7) ----
const msRaw = (si, na) => hu((si / M.SiO2) / (na / M.Na2O), 2);            // Eq. 4.3 on percentages or masses
function silicateMs(si, na) {
  const sm = hu(si / M.SiO2, 4), nm = hu(na / M.Na2O, 4);
  return { sm, nm, ms: hu(sm / nm, 2), msRaw: msRaw(si, na), solids: hu(si + na, 1), water: hu(100 - hu(si + na, 1), 1), wr: hu(si / na, 2), msFromWr: hu(si / na * (M.Na2O / M.SiO2), 2) };
}
function pqTable() { return T.PQ.map(r => { const s = silicateMs(r[2], r[3]); return { grade: r[0], wr: r[1], SiO2: r[2], Na2O: r[3], solids: s.solids, water: s.water, density: r[4], visc: r[5], Ms: s.msRaw }; }); }
function blendMs(si, na, target, pur, batch) {
  pos(target, 'Target Ms'); pos(pur, 'Purity');
  const sm = hu(si / M.SiO2, 4), nm = hu(na / M.Na2O, 4), ms = hu(sm / nm, 2);
  const need = hu(sm / target, 4), add = hu(need - nm, 4);
  const out = { sm, nm, ms, need, add, needsNaOH: add > 0 };
  if (add > 0) {
    out.pure = hu(2 * add * M.NaOH, 2); out.weigh = hu(out.pure / (pur / 100), 2); out.water = hu(add * M.H2O, 2);
    out.weighDirect = hu(2 * add * M.NaOH / (pur / 100), 2);
    out.naPct = hu((nm + add) * 2 * M.Na / (100 + out.weighDirect) * 100, 1);
    if (batch > 0) out.perBatch = hu(out.weigh * batch / 100, 1);
  }
  return out;
}
function waterSolids(o) {   // o: binder, sil, naoh, wadd, si, na (silicate % SiO2, Na2O), pur
  const bin = pos(o.binder, 'Binder mass'), sil = o.sil || 0, naoh = o.naoh || 0, wadd = o.wadd || 0, pur = o.pur || 100;
  const solFrac = hu((o.si + o.na) / 100, 3), silS = hu(sil * solFrac, 1), silW = hu(sil - silS, 1);
  const W = hu(wadd + silW, 1), S = hu(bin + silS + naoh, 1);
  const siMass = hu(sil * o.si / 100, 2), naSil = hu(sil * o.na / 100, 2), naNaOH = hu(naoh * pur / 100 * hu(M.Na2O / (2 * M.NaOH), 4), 2);
  const naTot = hu(naSil + naNaOH, 2);
  return { solFrac, silS, silW, W, S, ws: hu(W / S, 2), ls: hu((sil + naoh + wadd) / bin, 2), naive: hu(wadd / bin, 2),
    siMass, naSil, naNaOH, naTot, Ms: (siMass > 0 && naTot > 0) ? hu((siMass / M.SiO2) / (naTot / M.Na2O), 2) : null, na2oPct: hu(naTot / bin * 100, 1) };
}
function liquidParts(binder, L, nsol, sil, mol, grade, pur, dp) {
  const frac = T.NAOH_SOL[mol] / 1000; if (!frac) fail('Choose a molarity from the table.');
  const sS = hu(sil * grade.si / 100, 1), sN = hu(sil * grade.na / 100, 1), sSol = hu(sil * (grade.si + grade.na) / 100, 1), sW = hu(sil - sSol, 1);
  const nS = hu(nsol * frac, 1), nW = hu(nsol - nS, 1);
  const na2oN = hu(nS * M.Na2O / (2 * M.NaOH), 1), na2o = hu(sN + na2oN, 1), na = hu(na2o * NA2 / M.Na2O, 1);
  const W = hu(sW + nW, 1), S = hu(binder + sSol + nS, 1), flakes = hu(nS / (pur / 100), 1);
  return { L, nsol, sil, frac, silParts: { SiO2: sS, Na2O: sN, solids: sSol, water: sW }, naohParts: { solids: nS, water: nW }, na2oN, na2o, na, naPct: hu(na / binder * 100, 1),
    na2oPct: hu(na2o / binder * 100, 1), W, S, ws: hu(W / S, 2), Ms: msRaw(sS, na2o), flakes, solWater: hu(nsol - flakes, 1) };
}
function liquidBatch(binder, LF, ratio, mol, grade, pur) {   // WE 7.2: grams, 1 decimal
  pos(binder, 'Binder mass'); pos(LF, 'Liquid to fly ash ratio'); pos(ratio, 'Silicate to NaOH ratio');
  const L = hu(LF * binder, 1), nsol = hu(L / (1 + ratio), 1), sil = hu(L - nsol, 1);
  return liquidParts(binder, L, nsol, sil, mol, grade, pur);
}
function liquidM3(rhoC, aggFrac, LF, ratio, mol, grade, pur) {   // WE 7.6: Method C per m3, integers for main masses
  pos(rhoC, 'Concrete density'); pos(LF, 'Liquid to fly ash ratio'); pos(ratio, 'Silicate to NaOH ratio');
  const agg = hu(aggFrac * rhoC, 0), FL = hu(rhoC - agg, 0), FA = hu(FL / (1 + LF), 0), L = hu(FL - FA, 0), nsol = hu(L / (1 + ratio), 0), sil = hu(L - nsol, 0);
  const p = liquidParts(FA, L, nsol, sil, mol, grade, pur); p.agg = agg; p.FL = FL; p.FA = FA; return p;
}

// ---- Module 3: oxide analysis to molar ratios (Chapters 2 and 3) ----
function oxideRatios(o) {
  const si = hu(o.SiO2 / M.SiO2, 4), al2 = hu(o.Al2O3 / M.Al2O3, 4), al = hu(2 * al2, 4), ca = hu((o.CaO || 0) / M.CaO, 4), na2 = hu((o.Na2O || 0) / M.Na2O, 4);
  if (!(al > 0)) fail('Al2O3 must be greater than zero.');
  return { nSiO2: si, nAl2O3: al2, nAl: al, SiAl: hu(si / al, 2), SiO2Al2O3: hu(si / al2, 2), nCaO: ca, CaSi: hu(ca / si, 3), CaSi2: hu(ca / si, 2), nNa2O: na2, NaAlAsh: hu(2 * na2 / al, 3) };
}
function blendOx(parts) {   // parts: [{w, ox}] masses or fractions; the blend is rounded to 1 decimal as in WE 3.2
  const tot = sum(parts.map(p => p.w)); pos(tot, 'Blend mass');
  const b = {}; ['SiO2', 'Al2O3', 'CaO', 'Na2O', 'Fe2O3'].forEach(k => { b[k] = hu(sum(parts.map(p => p.w / tot * (p.ox[k] || 0))), 1); });
  b.sum = hu(b.SiO2 + b.Al2O3 + b.Fe2O3, 1);
  return b;
}
function mixRatios(o) {   // WE 2.3: o = ash, water, naPct, SiO2, Al2O3, Na2O (ash oxides, %), optional sil, silSi, silNa
  pos(o.ash, 'Binder mass');
  const gSi = hu(o.SiO2 / 100 * o.ash, 1), gAl = hu(o.Al2O3 / 100 * o.ash, 1), gNaAsh = hu((o.Na2O || 0) / 100 * o.ash, 1);
  let nSi = hu(gSi / M.SiO2, 3); const nAl = hu(gAl / M.Al2O3, 3), gNa = hu(o.naPct / 100 * o.ash, 1), nNa = hu(gNa / M.Na, 3), nAct = hu(nNa / 2, 3), nAsh = hu(gNaAsh / M.Na2O, 3);
  let nNa2O = hu(nAct + nAsh, 3), nH2O = hu((o.water || 0) / M.H2O, 3), silWater = 0;
  const sil = o.sil || 0;
  if (sil > 0) {
    const ss = hu(sil * (o.silSi || 0) / 100, 1), sn = hu(sil * (o.silNa || 0) / 100, 1);
    silWater = hu(sil - hu(sil * ((o.silSi || 0) + (o.silNa || 0)) / 100, 1), 1);
    nSi = hu(nSi + hu(ss / M.SiO2, 3), 3); nNa2O = hu(nNa2O + hu(sn / M.Na2O, 3), 3); nH2O = hu(nH2O + hu(silWater / M.H2O, 3), 3);
  }
  if (!(nAl > 0)) fail('Al2O3 must be greater than zero.');
  if (!(nNa2O > 0)) fail('The mix needs some Na2O: enter Na+ % or silicate.');
  const sa = hu(nSi / nAl, 2), altH = hu(nH2O + nAct, 3);
  return { gSi, gAl, gNaAsh, nSi, nAl, gNa, nNa, nAct, nAsh, nNa2O, nH2O, silWater, SiO2Al2O3: sa, Na2OAl2O3: hu(nNa2O / nAl, 2), H2ONa2O: hu(nH2O / nNa2O, 2),
    SiAl: hu(sa / 2, 2), SiAlAbout: hu(nSi / nAl / 2, 1), NaAlAct: hu(nAct / nAl, 2), nH2Oalt: altH, H2ONa2Oalt: hu(altH / nNa2O, 2) };
}

// ---- Module 4: lab batch to 1 m3 and 1 yd3 (Chapter 7, Eq. 7.7) ----
function scaleBatch(masses, rho, mixerFt3) {
  const s = hu(sum(masses), 1); pos(s, 'Batch mass'); pos(rho, 'Unit weight');
  const k = hu(rho / s, 4), m3 = masses.map(m => hu(k * m, 1)), yd3 = m3.map(v => Math.round(hu(v * KGYD, 0)));
  const o = { sum: s, k, m3, total: hu(sum(m3), 1), yd3, totalYd3: sum(yd3), rhoLbFt3: hu(rho * KGYD / FT3_YD3, 1), vol: hu(s / (rho / 1000), 0) };
  if (mixerFt3 > 0) { const fr = mixerFt3 / FT3_YD3; o.fr = hu(fr, 4); o.mixer = yd3.map(v => hu(v * fr, 1)); o.mixerTotal = hu(sum(o.mixer.map(x => x)), 1); }
  return o;
}
const SPEC = { prism: 0.256, cube50: 0.125, cube100: 1.0, cyl100: 1.571 };
function yieldOf(litres, spare) {
  const v = litres * (spare == null ? 0.9 : spare);
  return { prisms: Math.floor(v / SPEC.prism + 1e-9), cubes50: Math.floor(v / SPEC.cube50 + 1e-9), cubes100: Math.floor(v / SPEC.cube100 + 1e-9), cyl: Math.floor(v / SPEC.cyl100 + 1e-9) };
}
function labYield(sumG, rho, n) {
  const L = sumG * n / rho;   // g over kg/m3 is litres
  return Object.assign({ L: hu(L, 2), mass: hu(sumG * n / 1000, 2) }, yieldOf(L));
}

// ---- Module 5: CO2 per m3 and per MPa (Chapter 11) ----
function perMpa(gPerMpa, fc) { return hu(gPerMpa * fc, 1); }
function compare(refPerMpa, refFc, mixPerMpa, mixFc) {
  const rm3 = perMpa(refPerMpa, refFc), mm3 = perMpa(mixPerMpa, mixFc);
  return { refM3: rm3, mixM3: mm3, redMpa: hu((1 - mixPerMpa / refPerMpa) * 100, 1), redM3: hu((1 - mm3 / rm3) * 100, 1),
    refLbYd: hu(rm3 * KGYD, 0), mixLbYd: hu(mm3 * KGYD, 0), refKsi: hu(refPerMpa * KSI, 1), mixKsi: hu(mixPerMpa * KSI, 1) };
}
function inventory(rows, fc) {
  const out = rows.map(r => ({ co2: hu(r.q * r.f, 1), lo: hu(r.q * (r.alt != null ? Math.min(r.f, r.alt) : r.f), 1), hi: hu(r.q * (r.alt != null ? Math.max(r.f, r.alt) : r.f), 1) }));
  const tot = hu(sum(out.map(o => o.co2)), 1), lo = hu(sum(out.map(o => o.lo)), 1), hi = hu(sum(out.map(o => o.hi)), 1);
  const res = { rows: out, total: tot, lo, hi, lbYd: hu(tot * KGYD, 0) };
  if (fc > 0) { res.perMpa = hu(tot / fc, 2); res.perKsi = hu(tot / fc * KSI, 1); }
  return res;
}
function sensitivity(tot, sharePct, fOld, fNew) {
  pos(tot, 'Total'); pos(fOld, 'Old factor');
  const part = hu(tot * sharePct / 100, 1), rest = hu(tot - part, 1), ratio = hu(fNew / fOld, 3), newp = hu(part * ratio, 1), newt = hu(rest + newp, 1);
  return { part, rest, ratio, newp, newt, cut: hu((tot - newt) / tot * 100, 1), newtLb: hu(newt * KGYD, 0), totLb: hu(tot * KGYD, 0) };
}
function activatorShare(q, fLo, fHi, tot) {
  const lo = hu(q * fLo, 1), hi = hu(q * fHi, 1);
  return { lo, hi, shLo: hu(lo / tot * 100, 1), shHi: hu(hi / tot * 100, 1) };
}
const toLb = kg => hu(kg * 2.2046, 1), toOz = g => hu(g / OZ_G, 2), lbToG = lb => hu(lb * LB_G, 0), galOf = l => hu(l / GAL_L, 3);

return { T, M, NA2, KGYD, KSI, hu, naohFromNa, naFromNaOH, dH10, molarity, heatMix, metasilicate, msRaw, silicateMs, pqTable, blendMs, waterSolids, liquidBatch, liquidM3,
  oxideRatios, blendOx, mixRatios, scaleBatch, yieldOf, labYield, perMpa, compare, inventory, sensitivity, activatorShare, toLb, toOz, lbToG, galOf, BTU_KJ, GAL_L, FT3_YD3 };
})();
