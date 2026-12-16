// gc-core.js: calculation code of the Geopolymer mix design tools (book P10, "Geopolymer Concrete", Chapter 6).
// One plain object, no DOM, no requests. Test cases with the printed book values: src/calculator/test-gc.mjs.
// Rounding follows the book (Section 6.2): round half up, every step uses the values printed before it;
// masses to 0.1 kg, volumes to 0.1 L, A/B to two decimals (an interpolated A/B is rounded down to 0.01),
// w/gs to three decimals, trial masses to 0.01 kg or 0.01 lb.
const GC = (function () {
'use strict';
const NOTE = "A learning and screening tool. It does not replace trial mixes, standards or an engineer's judgment.";
const PSI = 145.04, LB_YD = 1.6856, FT3_L = 28.3168, LBFT3_KGM3 = 16.0185, WATER_LBFT3 = 62.4, KSI = 0.14504;

function rh(v, d) { if (!isFinite(v)) return v; const s = v < 0 ? -1 : 1; return s * Number(Math.round(Number(Math.abs(v) + 'e' + d)) + 'e-' + d); }
const L1 = v => rh(v, 1);
const sum = a => a.reduce((s, v) => s + v, 0);
const floor2 = v => Math.floor(v * 100 + 1e-7) / 100;

// ---------- normal distribution (Eq. 6.4 and Figure 6.3) ----------
function cdf(x) { // Abramowitz and Stegun 7.1.26 on erf, |error| < 1.5e-7
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x / 2);
  return x >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
function invcdf(p) { // Acklam, relative error < 1.2e-9
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.383577518672690e2, -3.066479806614716e1, 2.506628277459239],
    b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1],
    c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) return -invcdf(1 - p);
  q = p - 0.5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// ---------- step 2: target mean strength, Eq. 6.4 (and the same in psi) ----------
// fcr = fc + z s / sqrt(n); z for the chance p of the average falling below fc (2.326 for 1 in 100)
function target(fc, s, n, p) {
  n = n || 3; p = p || 0.01;
  const z = rh(-invcdf(p), 3), sq = rh(Math.sqrt(n), 3), sn = rh(s / sq, 3), marg = rh(z * sn, 1), fcr = rh(fc + marg, 1);
  return { fc, s, n, p, z, sq, sn, marg, fcr, pSingle: rh(cdf((fc - fcr) / s) * 100, 0),
    psi: { fc: rh(fc * PSI / 10, 0) * 10, fcr: rh(fcr * PSI / 10, 0) * 10, fcRaw: rh(fc * PSI, 0), fcrRaw: rh(fcr * PSI, 0) } };
}
// the same check in psi, without rounding the margin to 0.1 (Snell, Obla and Carino 2024 example: 4,553 psi)
function targetPsi(fc, s, n, p) { const z = rh(-invcdf(p || 0.01), 3), sq = rh(Math.sqrt(n || 3), 3); return { z, sq, marg: z * s / sq, fcr: rh(fc + z * s / sq, 0) }; }

// ---------- step 6: A/B for a target from a strength series, Eq. 6.5 ----------
// series: [[ratio, strength, slump?], ...]; strength falls as the ratio rises. Interpolated ratio rounded DOWN to 0.01.
function ratioFor(series, fcr) {
  const s = series.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 0; i + 1 < s.length; i++) {
    const [x1, y1] = s[i], [x2, y2] = s[i + 1];
    if ((y1 >= fcr && fcr >= y2) || (y1 <= fcr && fcr <= y2)) {
      const dy = rh(y1 - fcr, 2), span = rh(y1 - y2, 2), raw = x1 + dy / span * (x2 - x1);
      return { ok: true, x1, y1, x2, y2, dy, span, raw, ab: floor2(raw), tested: y1 >= fcr ? x1 : x2 };
    }
  }
  const max = Math.max.apply(null, s.map(r => r[1])), min = Math.min.apply(null, s.map(r => r[1]));
  return { ok: false, above: fcr > max, below: fcr < min, max, min };
}
// strength and slump expected at a ratio, by straight lines between tested points
function readSeries(series, ab, col) {
  const s = series.slice().sort((a, b) => a[0] - b[0]).filter(r => isFinite(r[col]));
  for (let i = 0; i + 1 < s.length; i++) if (ab >= s[i][0] - 1e-9 && ab <= s[i + 1][0] + 1e-9) return s[i][col] + (ab - s[i][0]) / (s[i + 1][0] - s[i][0]) * (s[i + 1][col] - s[i][col]);
  return null;
}

// ---------- routes of Designs 1 and 2 (inputs as printed in the sources) ----------
const ROUTES = {
  pavithra: { id: 'pavithra', name: 'Design 1: heat cured fly ash (Pavithra et al. 2016)', ref: 'Example 6.2; Pavithra et al. (2016), pp. 118 to 122',
    curing: 'oven 60 °C (140 °F) for 24 h, 100 mm cubes', A: 200, R: 1.5, M: 16, ceiling: 186, air: 0.02, sp: 1.0, spRange: [0.8, 1.5],
    binder: [{ key: 'fa', name: 'fly ash', SG: 2.2, share: 1 }],
    sh: { SG: 1.4506, solids: 0.455 }, ss: { SG: 1.35, solids: 0.345 },
    agg: [{ key: 'mm20', name: '20 mm', SG: 2.73, share: 0.28 }, { key: 'mm12_5', name: '12.5 mm', SG: 2.76, share: 0.32 }, { key: 'mm6_3', name: '6.3 mm', SG: 2.61, share: 0.20 }, { key: 'sand', name: 'sand', SG: 2.63, share: 0.20 }],
    series: [[0.4, 53.56, 35], [0.5, 45.95, 60], [0.6, 37.12, 80], [0.7, 33.41, 110], [0.8, 23.45, null]], seriesNote: 'Pavithra et al. (2016), Table 4, p. 122; 0.80: collapse' },
  reddy: { id: 'reddy', name: 'Design 2: ambient cured fly ash and slag 70:30 (Reddy et al. 2018)', ref: 'Example 6.3; Reddy et al. (2018), pp. 713 to 719',
    curing: 'room temperature, 100 mm cubes', A: 200, R: 1.5, M: 14, ceiling: 185, air: 0.02, sp: 1.2, spRange: null,
    binder: [{ key: 'fa', name: 'fly ash', SG: 2.1, share: 0.70 }, { key: 'gg', name: 'slag (GGBS)', SG: 2.93, share: 0.30 }],
    sh: { SG: 1.4115, solids: 0.4115 }, ss: { SG: 1.40, solids: 0.375 },
    agg: [{ key: 'mm20', name: '20 mm', SG: 2.70, share: 0.19 }, { key: 'mm12_5', name: '12.5 mm', SG: 2.71, share: 0.20 }, { key: 'mm6_3', name: '6.3 mm', SG: 2.68, share: 0.22 }, { key: 'mm4_75', name: '4.75 mm', SG: 2.63, share: 0.39 }],
    series: [[0.4, 66.23, 40], [0.5, 56.42, 62], [0.6, 49.58, 75], [0.7, 39.6, 110], [0.8, 32.73, 160]], seriesNote: 'Reddy et al. (2018), Table 5, p. 719' }
};
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- steps 6 to 10: proportions per m3, Eqs. 6.1 to 6.3 and 5.1 ----------
// r: route-like object (A, R, air, sp, binder[], sh, ss, agg[]); ab: the chosen ratio
function design(r, ab) {
  if (!(ab > 0)) throw new Error('A/B must be above zero.');
  const A = r.A, B = L1(A / ab);
  const shB = sum(r.binder.map(b => b.share));
  if (Math.abs(shB - 1) > 1e-6) throw new Error('The binder shares must add to 1 (now ' + rh(shB, 3) + ').');
  const bm = []; let left = B;
  r.binder.forEach((b, i) => { const m = i === r.binder.length - 1 ? L1(left) : L1(B * b.share); left = L1(left - m); bm.push(m); });
  const sh = L1(A / (r.R + 1)), ss = L1(A - sh);
  const w_sh = L1(sh * (1 - r.sh.solids)), w_ss = L1(ss * (1 - r.ss.solids)), w = L1(w_sh + w_ss);
  const sh_sol = L1(sh - w_sh), ss_sol = L1(ss - w_ss), gs = L1(B + sh_sol + ss_sol), wgs = rh(w / gs, 3);
  const vb = r.binder.map((b, i) => L1(bm[i] / b.SG)), vsh = L1(sh / r.sh.SG), vss = L1(ss / r.ss.SG);
  const vp = L1(sum(vb) + vsh + vss), vair = L1(1000 * r.air), vta = L1(1000 * (1 - r.air) - vp);
  if (vta <= 0) throw new Error('The paste takes the whole cubic meter: raise A/B or lower A.');
  const shA = sum(r.agg.map(a => a.share));
  if (Math.abs(shA - 1) > 1e-6) throw new Error('The aggregate shares must add to 1 (now ' + rh(shA, 3) + ').');
  const ag = r.agg.map(a => L1(a.share * vta * a.SG)), va = r.agg.map(a => rh(a.share * vta, 2));
  const sp = L1(B * r.sp / 100), tot = L1(B + sh + ss + sp + sum(ag));
  const lines = r.binder.map((b, i) => ({ key: b.key, name: b.name, kg: bm[i], kind: 'binder' }))
    .concat([{ key: 'sh', name: 'NaOH solution' + (r.M ? ' ' + r.M + ' M' : ''), kg: sh, kind: 'act' }, { key: 'ss', name: 'Na silicate solution', kg: ss, kind: 'act' }, { key: 'sp', name: 'superplasticizer', kg: sp, kind: 'sp' }])
    .concat(r.agg.map((a, i) => ({ key: a.key, name: a.name, kg: ag[i], kind: 'agg' })));
  return { A, ab, B, bm, sh, ss, w_sh, w_ss, w, sh_sol, ss_sol, gs, wgs, vb, vsh, vss, vp, vair, vta, va, ag, sp, tot, lines,
    aggTot: L1(sum(ag)), underCeiling: r.ceiling ? w <= r.ceiling : null };
}

// ---------- step 11: free moisture on aggregate fractions (Eqs. 5.2, 5.3) ----------
// moist: {key: free moisture %}; water comes out of added water first, else out of the make-up water of the hydroxide solution
function moisture(d, r, moist, addedWater) {
  const rows = []; let water = 0;
  r.agg.forEach((a, i) => { const p = moist && moist[a.key]; if (p) { const wtr = L1(d.ag[i] * p / 100); water = L1(water + wtr); rows.push({ key: a.key, name: a.name, pct: p, ssd: d.ag[i], wet: L1(d.ag[i] + wtr), water: wtr }); } });
  const out = { rows, water };
  if (addedWater > 0) { out.from = 'added'; out.addedNew = L1(addedWater - water); out.short = out.addedNew < 0; return out; }
  out.from = 'naoh'; out.shWaterNew = L1(d.w_sh - water); out.shNew = L1(d.sh - water); out.shSolids = d.sh_sol; out.short = out.shWaterNew < 0;
  return out;
}

// ---------- step 12: trial batch sheet, SI and US (Examples 6.2 and 6.4) ----------
function trialSI(lines, volL) { const t = lines.map(l => rh(L1(l.kg) * volL / 1000, 2)); return { volL, ft3: rh(volL / FT3_L, 2), trial: t, tot: rh(sum(t), 2), perTot: L1(sum(lines.map(l => l.kg))) }; }
function trialUS(lines, ft3) {
  const lb = lines.map(l => L1(L1(l.kg) * LB_YD)), f = rh(ft3 / 27, 5), t = lb.map(v => rh(v * f, 2));
  return { ft3, L: rh(ft3 * FT3_L, 1), f, lb, lbTot: L1(sum(lb)), trial: t, tot: rh(sum(t), 2) };
}

// ---------- Section 6.11: a three-mix trial series brackets the target (Example 6.11) ----------
function bracketTrials(points, fcr) { return ratioFor(points, fcr); }

// ---------- Eq. 6.6: yield of a trial ----------
// SI: masses kg per design volume (m3), unit weight kg/m3; US: lb per design volume (ft3, 27 for a yd3), unit weight lb/ft3
function yieldCheck(o) {
  const us = o.units === 'US', V = o.V || (us ? 27 : 1), tot = L1(o.total);
  const uwDes = L1(tot / V), Y = rh(tot / o.uw, us ? 2 : 4), RY = rh(Y / V, 3);
  const dY = rh(Y - V, us ? 2 : 4), binderAct = L1(o.binder * V / Y), actAct = L1(o.act * V / Y);
  const sgTerms = (o.agg || []).map(a => rh(a.share * a.SG, 3)), sgAgg = rh(sum(sgTerms), 3);
  const cut = L1(dY * sgAgg * (us ? WATER_LBFT3 : 1000));
  const tol = o.tol || [0.98, 1.02];
  return { units: us ? 'US' : 'SI', V, tot, uwDes, uw: o.uw, Y, RY, dY, overPct: rh((Y / V - 1) * 100, 1), binderAct, actAct, sgTerms, sgAgg, cut,
    inTol: RY >= tol[0] && RY <= tol[1], tol, uwOther: us ? rh(o.uw * LBFT3_KGM3, 0) : rh(o.uw / LBFT3_KGM3, 1) };
}

// ---------- Table 6.15: formulation library (as printed; masses kg/m3 unless g or a share is shown) ----------
const LIB = [
 { id: 'L1', src: 'Pavithra et al. (2016), M2', page: 'Tables 2, 4, pp. 121 to 122', binder: 'fly ash 400', act: 'NaOH solution 16 M 80; silicate solution 120', coarse: '20 mm 500; 12.5 mm 578; 6.3 mm 341', sand: '344', sp: '4', cure: 'oven 60 °C, 24 h', fc: '45.95 MPa, 28 d, 100 mm cube', chk: 'silicate modulus; cylinder strength', sc: 'Concrete', typ: 'Fly ash, heat cured', route: 'pavithra' },
 { id: 'L2', src: 'Sarker (2011), Mix 2', page: 'Table 5, p. 1025', binder: 'fly ash 408', act: 'NaOH solution 14 M 41; silicate solution 103; added water 15', coarse: '10 mm 555; 7 mm 647', sand: '647', sp: '5.6', cure: 'steam 60 °C, 24 h', fc: '32.5 and 39.5 MPa, 28 d, 100 × 200 mm cylinder (two batches)', chk: 'slump', sc: 'Concrete', typ: 'Fly ash, heat cured' },
 { id: 'L3', src: 'Hardjito and Rangan (2005), Mixture 2', page: 'Table 4.1, p. 39; Table 4.9, p. 47', binder: 'fly ash 476', act: 'NaOH solution 8 M 48; silicate solution 120', coarse: '20 mm 277; 14 mm 370; 7 mm 647', sand: '554', sp: 'none', cure: 'oven 60 °C, 24 h', fc: '57 MPa, 7 d, 100 × 200 mm cylinder', chk: '7-day value only', sc: 'Concrete', typ: 'Fly ash, heat cured' },
 { id: 'L4', src: 'Castel and Foster (2015)', page: 'Table 2, p. 49; Table 4, p. 50', binder: 'fly ash 193.5; HPA 51.9; slag 42.5', act: 'NaOH solution 12 M 45.2; silicate solution 112.9; added water 59.0', coarse: 'basalt 10 mm 1144.6', sand: '710.4', sp: 'not printed', cure: '80 °C, 2 d, then 23 °C', fc: '46.5 MPa, 28 d, 100 × 200 mm cylinder', chk: 'setting time', sc: 'Concrete', typ: 'Blend, heat cured' },
 { id: 'L5', src: 'Nath and Sarker (2017), A40 S15', page: 'Table 2, p. 24; Table 3, p. 25', binder: 'fly ash 340; slag 60', act: 'silicate solution 114.3; NaOH solution 14 M 45.7', coarse: 'coarse 1209', sand: '651', sp: 'none', cure: 'room temperature, value not printed', fc: '46.6 MPa, 28 d, 100 × 200 mm cylinder', chk: 'setting time; slump', sc: 'Concrete', typ: 'Fly ash and slag, ambient' },
 { id: 'L6', src: 'Reddy et al. (2018), M2', page: 'Table 3, p. 717; Table 5, p. 719', binder: 'fly ash 280; slag 120', act: 'NaOH solution 14 M 80; silicate solution 120', coarse: '20 mm 340; 12.5 mm 360; 6.3 mm 391', sand: '4.75 mm 680', sp: '4.8', cure: 'room temperature, value not printed', fc: '56.42 MPa, 28 d, 100 mm cube', chk: 'setting time of the mix', sc: 'Concrete', typ: 'Fly ash and slag, ambient', route: 'reddy' },
 { id: 'L7', src: 'Singh et al. (2016), Mix 2', page: 'Table 2, p. 173', binder: 'fly ash 300; slag 150', act: 'activator solution 180.0 (molarity not printed)', coarse: '10 mm 516.4; 20 mm 541.8', sand: '742.7', sp: '6.7', cure: 'room temperature, value not printed', fc: '35.38 MPa, 28 d, 150 × 300 mm cylinder', chk: 'molarity; silicate modulus', sc: 'Concrete', typ: 'Fly ash and slag, ambient' },
 { id: 'L8', src: 'Zheng et al. (2024), SFGPC1', page: 'Table 2, p. 3; Table 4, p. 6', binder: 'fly ash 0.80, slag 0.20 (per unit binder)', act: 'solution 0.451 per unit binder', coarse: 'stone 2.238 per unit binder', sand: '1.214 per unit binder', sp: 'admixture 0.03 per unit binder', cure: 'natural curing, 28 d', fc: '52.4 MPa, 28 d, 150 mm cube; fiber 1% by volume', chk: 'sand SG; solution density (Example 6.8 assumes both)', sc: 'Concrete', typ: 'Steel fiber' },
 { id: 'L9', src: 'Sun et al. (2023), case study', page: 'Table 7, p. 15', binder: 'slag 286; fly ash 95', act: 'NaOH pearls 18; silicate solution 19; added water 144', coarse: '8 to 16 mm 821; 2 to 8 mm 338', sand: '658', sp: 'none', cure: '20 °C, sealed', fc: '31 MPa, 7 d; 51.3 MPa, 90 d; 150 mm cube', chk: '28-day strength', sc: 'Concrete', typ: 'Slag led' },
 { id: 'L10', src: 'Thomas and Peethamparan (2015), GGBFS6', page: 'Tables 2, 3, p. 52', binder: 'slag 570', act: 'solution 228 (Na₂O 2.5% of binder, modulus 1.5)', coarse: '9.5 mm 780', sand: '658', sp: 'none', cure: '22 °C, sealed', fc: '52.6 MPa, 28 d, 75 × 150 mm cylinder', chk: 'setting time; NaOH and silicate split', sc: 'Concrete', typ: 'Slag led' },
 { id: 'L11', src: 'Tayeh et al. (2021), G-100D', page: 'Table 3, p. 5; Table 4, pp. 6 to 7', binder: 'slag 450', act: 'solution 225 (14 M; hydroxide to silicate 1 to 2.5)', coarse: 'dolomite, 60% of aggregate (a share, not a mass)', sand: '40% of aggregate', sp: '2% of binder', cure: '80 °C, 24 h', fc: '56.8 MPa, 28 d, 150 mm cube', chk: 'aggregate masses', sc: 'Concrete', typ: 'Slag led' },
 { id: 'L12', src: 'Tayeh et al. (2021), F-50D50P', page: 'Table 3, p. 5; Table 4, pp. 6 to 7', binder: 'fly ash 450', act: 'solution 225 (14 M; hydroxide to silicate 1 to 2.5)', coarse: 'dolomite and pumice 50:50, 60% of aggregate (shares)', sand: '40% of aggregate', sp: '2% of binder', cure: '80 °C, 24 h', fc: '47.1 MPa, 28 d, 150 mm cube', chk: 'aggregate masses; density', sc: 'Concrete', typ: 'Lightweight' },
 { id: 'L13', src: 'Gopalakrishna and Pasla (2023), 0.3MK15', page: 'Table 6, p. 6', binder: 'fly ash 367; slag 200; metakaolin 100', act: 'NaOH solution 16 M 80; silicate solution 120', coarse: 'recycled 12 to 20 mm 233; recycled 6 to 12 mm 587', sand: '608', sp: '2.10% of binder', cure: 'laboratory air, value not printed', fc: 'about 68 MPa, 28 d, 100 mm cube (read from Figure 10); split 3.25 MPa, 100 × 200 mm cylinder', chk: 'aggregate moisture; activator uptake', sc: 'Concrete', typ: 'Metakaolin' },
 { id: 'L14', src: 'Dişçi and Polat (2022), C', page: 'Table 4, p. 3; Conclusions, p. 13', binder: 'ground perlite 500', act: 'solid NaOH 20; anhydrous silicate 183; water 250', coarse: '4 to 8 mm 342.3', sand: '0 to 2 mm 194.0; 0 to 4 mm 582.0; filler 23.0 (as printed)', sp: '10', cure: '90 °C, 72 h, sealed', fc: '26 MPa, 28 d, 50 mm cube', chk: 'aggregate densities', sc: 'Concrete (small aggregate)', typ: 'One-part' },
 { id: 'L15', src: 'Paka et al. (2026), H3-0.75', page: 'Table 3, p. 6 of 30', binder: 'fly ash 450 g', act: 'NaOH solution, Na⁺ 10% of fly ash; water 125 g', coarse: 'none', sand: 'expanded perlite 220 g', sp: '6 g; hemp 0.75%, 3 cm', cure: '90 °C, 24 to 72 h', fc: '6.69 MPa after 24 h at 90 °C, 40 mm prism halves', chk: 'a mortar: no coarse aggregate', sc: 'Mortar', typ: 'Mortar' }
];
// Table 6.14: what to change first when a trial misses
const RULES = [
 { sym: 'Slump low', first: 'SP up within the source\'s range (0.8 to 1.5% of binder in Pavithra et al.)', avoid: 'added water', src: 'Pavithra p. 120; Reddy p. 716' },
 { sym: 'Slump low, paste route', first: '+1 kg/m³ total water, about +2.7 mm, inside 160 to 195 kg/m³', avoid: 'leaving the advised range', src: 'Sun p. 12' },
 { sym: 'Strength low, curve route', first: 'lower A/B by 0.05 and read the new ratio off the series (Eq. 6.5)', avoid: 'more binder at the same liquid without a volume check', src: 'Pavithra p. 120; Reddy p. 716' },
 { sym: 'Strength low, paste route', first: '+1% Na₂O/b, about +5 MPa at 90 d (silicate present, Na₂O/b below 6%); +0.1 slag share, about +6 MPa, only without silicate or above 6% Na₂O/b', avoid: 'both at once', src: 'Sun pp. 12 to 13' },
 { sym: 'One published correction', first: 'activator to binder raised from 0.35 to 0.40 with other masses changed: 30.26 to 35.38 MPa; two levers moved, so do not copy', avoid: '', src: 'Singh et al. 2016, pp. 173 to 174' },
 { sym: 'Added water', first: 'strength rose when added water fell, same family', avoid: '', src: 'Sarker 2011, pp. 1023 to 1025' },
 { sym: 'Density too low (lightweight)', first: 'less air entrainment or less pumice', avoid: '', src: 'Tayeh et al. 2021, p. 6' }
];

return { NOTE, PSI, LB_YD, FT3_L, LBFT3_KGM3, KSI, rh, L1, cdf, invcdf, target, targetPsi, ratioFor, readSeries, ROUTES, clone, design, moisture, trialSI, trialUS,
  bracketTrials, yieldCheck, LIB, RULES };
})();
