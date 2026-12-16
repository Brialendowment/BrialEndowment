// mlgpc-core.js: calculation code of the Data and model tools (book P11, "Artificial Intelligence and Machine
// Learning for Geopolymer Concrete"). One plain object, no DOM. Test cases with the printed book values:
// src/calculator/test-mlgpc.mjs. Every number is computed in the browser; the only request the module makes is
// for the book's own model file (companion file ch23_model_xgb.json, served from this site).
const MLG = (function () {
'use strict';
const KSI = 0.14504, LB_YD = 1.6856, YD3 = 0.764554857984, TON = 907.18474, PSI = 145.04;
const NOTE = "A learning and screening tool. It does not replace trial mixes, standards or an engineer's judgment.";
const MODEL_URL = '/downloads/p11/ch23_model_xgb.json';

// ---------- numbers ----------
// round half up on the printed digits (9.785 -> 9.79), as the book's hand chains do
function rh(v, d) { if (!isFinite(v)) return v; const s = v < 0 ? -1 : 1; return s * Number(Math.round(Number(Math.abs(v) + 'e' + d)) + 'e-' + d); }
// a cell to a number: blank -> null; a decimal comma is read as a point; anything else that is not a number -> NaN
function cell(s) {
  if (s == null) return null;
  const t = String(s).trim();
  if (t === '' || /^(na|nan|n\/a|null|-|—)$/i.test(t)) return null;
  const u = /^[+-]?\d+,\d+$/.test(t) ? t.replace(',', '.') : t.replace(/\s/g, '');
  const v = Number(u);
  return isFinite(v) ? v : NaN;
}
const sum = a => a.reduce((s, v) => s + v, 0);
const mean = a => sum(a) / a.length;

// ---------- table ----------
function splitLine(line, d) {
  if (d !== ',') return line.split(d);
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}
// pasted text or a file: tab, semicolon or comma separated; first line is the header
function parseTable(text, header) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim() !== '');
  if (!lines.length) throw new Error('Paste a table: one row per line, the column names in the first line.');
  const f = lines[0];
  const d = f.indexOf('\t') >= 0 ? '\t' : (f.split(';').length > f.split(',').length ? ';' : ',');
  let rows = lines.map(l => splitLine(l, d).map(c => c.trim()));
  let head;
  if (header === false) head = rows[0].map((_, i) => 'col' + (i + 1));
  else { head = rows[0].map((h, i) => h || 'col' + (i + 1)); rows = rows.slice(1); }
  const w = head.length;
  rows = rows.map(r => { const x = r.slice(0, w); while (x.length < w) x.push(''); return x; });
  return { head, rows, delim: d === '\t' ? 'tab' : d };
}
const findCol = (head, re) => head.findIndex(h => re.test(h));

// ---------- statistics ----------
// quartile by the linear rule of the book (h = (n - 1) p + 1), the default of pandas
function quant(sorted, p) { const n = sorted.length, h = (n - 1) * p, j = Math.floor(h); return j + 1 < n ? sorted[j] + (h - j) * (sorted[j + 1] - sorted[j]) : sorted[n - 1]; }
function stats(a) {
  const v = a.filter(x => x != null && isFinite(x)), n = v.length;
  if (!n) return { n: 0 };
  const s = v.slice().sort((x, y) => x - y), m = mean(v), ss = sum(v.map(x => (x - m) * (x - m)));
  const half = Math.floor(n / 2);
  return { n, sum: sum(v), mean: m, median: quant(s, 0.5), sd: n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, sdN: Math.sqrt(ss / n),
    q1: quant(s, 0.25), q3: quant(s, 0.75), iqr: quant(s, 0.75) - quant(s, 0.25), min: s[0], max: s[n - 1],
    lowHalf: n > 1 ? quant(s.slice(0, half), 0.5) : NaN, highHalf: n > 1 ? quant(s.slice(n - half), 0.5) : NaN };
}
function pearson(x, y) {
  const p = []; for (let i = 0; i < x.length; i++) if (x[i] != null && y[i] != null && isFinite(x[i]) && isFinite(y[i])) p.push([x[i], y[i]]);
  const n = p.length; if (n < 3) return { n, r: NaN };
  const mx = mean(p.map(q => q[0])), my = mean(p.map(q => q[1]));
  let sxy = 0, sxx = 0, syy = 0; p.forEach(q => { sxy += (q[0] - mx) * (q[1] - my); sxx += (q[0] - mx) ** 2; syy += (q[1] - my) ** 2; });
  return { n, r: sxy / Math.sqrt(sxx * syy), sxx, sxy, syy };
}

// ---------- tab 1: data check ----------
// opt: id (column left out of the duplicate key, or -1), x and y (columns for r), group, fold, share: [a, b] (adds b / (a + b), 3 decimals)
function dataCheck(t, opt) {
  opt = opt || {};
  const H = t.head, R = t.rows, w = H.length;
  const blanks = H.map((_, j) => R.filter(r => cell(r[j]) === null).length);
  const numericCol = H.map((_, j) => { const v = R.map(r => cell(r[j])).filter(x => x !== null); return v.length > 0 && v.filter(x => !isNaN(x)).length / v.length >= 0.5; });
  // decimal sign: cells with a comma and cells with a point, per numeric column
  const signs = H.map((_, j) => { let c = 0, p = 0; R.forEach(r => { const s = String(r[j]).trim(); if (/^[+-]?\d+,\d+$/.test(s)) c++; else if (/^[+-]?\d*\.\d+$/.test(s)) p++; }); return { comma: c, point: p, mixed: c > 0 && p > 0 }; });
  const text = H.map((_, j) => numericCol[j] ? R.filter(r => { const v = cell(r[j]); return v !== null && isNaN(v); }).length : 0);
  // repeats: the key is every column except the id column; the first copy is kept
  const key = r => r.filter((_, j) => j !== opt.id).map(s => String(s).trim()).join('\u0001');
  const seen = new Map(), repeats = [];
  R.forEach((r, i) => { const k = key(r); if (seen.has(k)) repeats.push({ row: i + 1, of: seen.get(k) + 1 }); else seen.set(k, i); });
  const unitCol = findCol(H, /^unit/i), batchCol = findCol(H, /batch/i);
  const units = {}; if (unitCol >= 0) R.forEach(r => { const u = String(r[unitCol]).trim() || '(blank)'; units[u] = (units[u] || 0) + 1; });
  const col = j => R.map(r => cell(r[j]));
  const out = { rows: R.length, cols: w, cells: R.length * w, blanks, blankTotal: sum(blanks), numericCol, signs, text, repeats,
    rowsAfter: R.length - repeats.length, unitCol, units, batchCol, hasBatch: batchCol >= 0 };
  // statistics of every numeric column, with all rows and without the repeats
  const keepIdx = R.map((_, i) => i).filter(i => !repeats.some(q => q.row === i + 1));
  out.stats = H.map((_, j) => numericCol[j] ? { all: stats(col(j)), kept: stats(keepIdx.map(i => cell(R[i][j]))) } : null);
  // optional derived share column x = b / (a + b), 3 decimals
  let X = null, Y = null;
  if (opt.share) { const a = col(opt.share[0]), b = col(opt.share[1]); X = a.map((v, i) => v == null || b[i] == null ? null : rh(b[i] / (v + b[i]), 3)); out.share = X; }
  else if (opt.x >= 0) X = col(opt.x);
  if (opt.y >= 0) { Y = col(opt.y); out.yStats = stats(Y); }
  if (X && Y) {
    out.r = pearson(X, Y);
    // cleaned: psi converted to MPa (1 MPa = 145.04 psi) and repeats dropped
    if (unitCol >= 0 && units.psi) {
      const Y2 = Y.map((v, i) => v != null && String(R[i][unitCol]).trim().toLowerCase() === 'psi' ? v / PSI : v);
      out.rClean = pearson(keepIdx.map(i => X[i]), keepIdx.map(i => Y2[i]));
      out.psiRows = R.map((r, i) => String(r[unitCol]).trim().toLowerCase() === 'psi' ? { row: i + 1, value: Y[i], mpa: Y2[i] } : null).filter(Boolean);
    }
  }
  // groups: rows per group, mean and SD (n - 1) per group, pooled SD; a group in two folds is a leak
  if (opt.group >= 0) {
    const yv = Y || null, g = {};
    R.forEach((r, i) => { const k = String(r[opt.group]).trim(); (g[k] = g[k] || []).push(i); });
    out.groups = Object.keys(g).map(k => { const st = yv ? stats(g[k].map(i => yv[i])) : null; return { name: k, n: g[k].length, mean: st && st.mean, sd: st && st.sd }; });
    if (yv) { let num = 0, den = 0; out.groups.forEach(q => { if (q.n > 1 && isFinite(q.sd)) { num += (q.n - 1) * q.sd * q.sd; den += q.n - 1; } }); out.pooledSD = den ? Math.sqrt(num / den) : NaN; }
    if (opt.fold >= 0) {
      const f = {}; R.forEach(r => { const k = String(r[opt.group]).trim(); (f[k] = f[k] || new Set()).add(String(r[opt.fold]).trim()); });
      out.leaks = Object.keys(f).filter(k => f[k].size > 1).map(k => ({ group: k, folds: Array.from(f[k]) }));
    }
  }
  return out;
}

// ---------- tab 2: model metrics ----------
function metrics(y, p) {
  const n = y.length; if (n < 2 || p.length !== n) throw new Error('Give the same number of measured and predicted values, at least two.');
  const e = y.map((v, i) => v - p[i]), my = mean(y);
  const sse = sum(e.map(v => v * v)), sst = sum(y.map(v => (v - my) ** 2)), sae = sum(e.map(Math.abs));
  const zero = y.some(v => v === 0);
  const ratio = y.map((v, i) => v / p[i]);
  const m20 = ratio.filter(r => r >= 0.8 && r <= 1.2).length;
  const c = pearson(y, p);
  return { n, e, sse, sst, sae, rmse: Math.sqrt(sse / n), mae: sae / n, mape: zero ? NaN : 100 * mean(y.map((v, i) => Math.abs(e[i]) / Math.abs(v))),
    r2: 1 - sse / sst, a20: m20 / n, m20, ratio, rsq: c.r * c.r, meanY: my, sumY: sum(y), sumY2: sum(y.map(v => v * v)) };
}
// the five metrics per group (fold), then their mean and SD
function metricsByGroup(y, p, g) {
  const keys = []; g.forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); });
  const per = keys.map(k => { const idx = g.map((v, i) => v === k ? i : -1).filter(i => i >= 0); return Object.assign({ group: k }, metrics(idx.map(i => y[i]), idx.map(i => p[i]))); });
  const col = f => per.map(q => q[f]).filter(isFinite);
  return { per, mean: { rmse: mean(col('rmse')), r2: mean(col('r2')) }, sd: { rmse: stats(col('rmse')).sd, r2: stats(col('r2')).sd } };
}

// ---------- tab 3: regression by hand ----------
function linfit(x, y) {
  const n = x.length; if (n < 2) throw new Error('A line needs at least two rows.');
  const Sx = sum(x), Sy = sum(y), Sxx_ = sum(x.map(v => v * v)), Sxy_ = sum(x.map((v, i) => v * y[i])), Syy_ = sum(y.map(v => v * v));
  const sxx = Sxx_ - Sx * Sx / n, sxy = Sxy_ - Sx * Sy / n, syy = Syy_ - Sy * Sy / n;
  if (!(Math.abs(sxx) > 1e-15)) throw new Error('All x values are equal: no slope can be fitted.');
  const b1 = sxy / sxx, b0 = Sy / n - b1 * Sx / n, fit = x.map(v => b0 + b1 * v), res = y.map((v, i) => v - fit[i]), sse = sum(res.map(v => v * v));
  return { n, Sx, Sy, Sxx: Sxx_, Sxy: Sxy_, Syy: Syy_, mx: Sx / n, my: Sy / n, sxx, sxy, syy, b1, b0, fit, res, sse, r2: 1 - sse / syy, rmse: Math.sqrt(sse / n), df: n - 2 };
}
function predict(f, x) { return f.b0 + f.b1 * x; }
// two inputs by the centered 2 by 2 system (Cramer's rule, Equations 8.6 to 8.8)
function linfit2(x1, x2, y) {
  const n = y.length; if (n < 4) throw new Error('Two inputs need at least four rows.');
  const m1 = mean(x1), m2 = mean(x2), my = mean(y);
  let s11 = 0, s22 = 0, s12 = 0, s1y = 0, s2y = 0, syy = 0;
  for (let i = 0; i < n; i++) { const a = x1[i] - m1, b = x2[i] - m2, c = y[i] - my; s11 += a * a; s22 += b * b; s12 += a * b; s1y += a * c; s2y += b * c; syy += c * c; }
  const D = s11 * s22 - s12 * s12;
  if (!(Math.abs(D) > 1e-12 * Math.max(1, s11 * s22))) throw new Error('The two inputs move together exactly (determinant 0): no unique plane.');
  const b1 = (s1y * s22 - s2y * s12) / D, b2 = (s2y * s11 - s1y * s12) / D, b0 = my - b1 * m1 - b2 * m2;
  const res = y.map((v, i) => v - (b0 + b1 * x1[i] + b2 * x2[i])), sse = sum(res.map(v => v * v));
  return { n, m1, m2, my, s11, s22, s12, s1y, s2y, syy, D, b0, b1, b2, res, sse, r2: 1 - sse / syy, r12: s12 / Math.sqrt(s11 * s22) };
}
// leave-one-out: refit without row i, predict row i; the baseline is the mean of the kept rows
function loo(x, y) {
  const n = y.length; if (n < 3) throw new Error('Leave-one-out needs at least three rows.');
  const all = linfit(x, y), rows = [];
  for (let i = 0; i < n; i++) {
    const xi = x.filter((_, j) => j !== i), yi = y.filter((_, j) => j !== i);
    let f = null, pred = NaN; try { f = linfit(xi, yi); pred = predict(f, x[i]); } catch (e) {}
    const base = mean(yi);
    rows.push({ i, sxx: f ? f.sxx : NaN, sxy: f ? f.sxy : NaN, b1: f ? f.b1 : NaN, b0: f ? f.b0 : NaN, pred, err: y[i] - pred, base, errBase: y[i] - base });
  }
  const rm = a => Math.sqrt(mean(a.map(v => v * v)));
  return { all, rows, rmseTrain: all.rmse, rmseLoo: rm(rows.map(r => r.err)), rmseBase: rm(rows.map(r => r.errBase)), ratio: rm(rows.map(r => r.err)) / all.rmse };
}
// hold out the rows of one group: fit on the rest, test on the group, with the training mean as baseline
function holdout(x, y, test) {
  const tr = y.map((_, i) => i).filter(i => !test[i]), te = y.map((_, i) => i).filter(i => test[i]);
  if (!te.length || tr.length < 2) throw new Error('Hold out at least one row and keep at least two.');
  const f = linfit(tr.map(i => x[i]), tr.map(i => y[i])), mtr = mean(tr.map(i => y[i]));
  const est = te.map(i => predict(f, x[i])), err = te.map((i, k) => y[i] - est[k]), eb = te.map(i => y[i] - mtr);
  return { fit: f, tr, te, est, err, rmse: Math.sqrt(mean(err.map(v => v * v))), base: mtr, rmseBase: Math.sqrt(mean(eb.map(v => v * v))) };
}

// ---------- tab 4: interval, domain and the book's model ----------
// split conformal half width: the k-th smallest absolute residual, k = ceil((n + 1) p); none if k > n
function conformal(absRes, level) {
  const a = absRes.map(Math.abs).sort((x, y) => x - y), n = a.length, k = Math.ceil(rh((n + 1) * level / 100, 9));
  return { n, k, hw: k <= n ? a[k - 1] : null, sorted: a };
}
let MODEL = null;
function setModel(m) {
  if (!m || m.format !== 'p11-model-v1' || !m.xgboost || !Array.isArray(m.features)) throw new Error('This is not a model file of the book (format p11-model-v1).');
  const d = m.domain, P = d.knn5.training_points, s = d.standardize;
  m.__z = P.map(r => r.map((v, i) => (v - s.mean[i]) / s.sd[i]));
  MODEL = m; return m;
}
function loadModel(url) {
  if (MODEL) return Promise.resolve(MODEL);
  return fetch(url || MODEL_URL, { cache: 'force-cache' }).then(r => { if (!r.ok) throw new Error('The model file could not be loaded (' + r.status + ').'); return r.json(); }).then(setModel);
}
const f32 = Math.fround;
// XGBoost trees as exported by ch23_export.py: split on float32, leaves summed in double precision
function xgb(m, x) {
  const xx = x.map(f32); let total = m.xgboost.base_score;
  for (const t of m.xgboost.trees) {
    let nd = 0;
    while (t.l[nd] !== -1) nd = xx[t.f[nd]] < f32(t.t[nd]) ? t.l[nd] : t.r[nd];
    total += t.t[nd];
  }
  return total;
}
function fill(m, x) { return x.map((v, i) => v == null || v === '' || !isFinite(v) ? m.imputer_medians[i] : +v); }
// verdict: the range box of the training rows, and the mean distance to the 5 nearest training mixes (standardized)
function domain(m, x) {
  const d = m.domain, b = d.range_box, s = d.standardize, out = [];
  x.forEach((v, i) => { if (v < b.min[i] - 1e-9 || v > b.max[i] + 1e-9) out.push({ i, name: m.features[i], v, min: b.min[i], max: b.max[i], below: v < b.min[i] }); });
  const z = x.map((v, i) => (v - s.mean[i]) / s.sd[i]), Z = m.__z || d.knn5.training_points.map(r => r.map((v, i) => (v - s.mean[i]) / s.sd[i]));
  const best = [Infinity, Infinity, Infinity, Infinity, Infinity];
  for (const r of Z) {
    let q = 0; for (let i = 0; i < r.length; i++) { const t = r[i] - z[i]; q += t * t; }
    if (q < best[4]) { let j = 4; while (j > 0 && best[j - 1] > q) { best[j] = best[j - 1]; j--; } best[j] = q; }
  }
  const dist = mean(best.map(Math.sqrt));
  return { out, dist, threshold: d.knn5.threshold, refused: out.length > 0 || dist > d.knn5.threshold, byBox: out.length > 0, byDist: dist > d.knn5.threshold };
}
function estimate(m, x, level) {
  const xf = fill(m, x), est = xgb(m, xf), c = conformal(m.calibration.abs_residuals_sorted_MPa, level || 90), dm = domain(m, xf);
  return { x: xf, est, hw: c.hw, k: c.k, n: c.n, lo: c.hw == null ? null : est - c.hw, hi: c.hw == null ? null : est + c.hw, domain: dm, refused: dm.refused, note: NOTE };
}
// a linear model of your own (WE 23.3): intercept, one coefficient per input, a range box per input, signed residuals
function ownEstimate(o, x, level) {
  const est = o.b0 + sum(o.coef.map((c, i) => c * x[i]));
  const c = conformal(o.residuals, level), out = [];
  x.forEach((v, i) => { const lo = o.min[i], hi = o.max[i]; if ((lo != null && isFinite(lo) && v < lo) || (hi != null && isFinite(hi) && v > hi)) out.push({ i, name: o.names[i], v, min: lo, max: hi, below: v < lo }); });
  return { est, terms: o.coef.map((cc, i) => cc * x[i]), hw: c.hw, k: c.k, n: c.n, lo: c.hw == null ? null : est - c.hw, hi: c.hw == null ? null : est + c.hw, out, refused: out.length > 0, note: NOTE };
}

// ---------- tab 5: mixes, cost, CO2, front ----------
// the generator of Chapter 17: nine decision variables -> the 28 inputs of the model, and the masses for cost and CO2
const GEN = { f_na2o: 0.14258537296037296, f_sio2: 0.29433333333333334,
  ox: { SiO2: [-17.051716631836225, 53.14847455477022], Al2O3: [-12.943217337687258, 26.829944269297027], CaO: [31.98803025831681, 5.485826139031266] },
  finalTemp: 24, initTemps: [25, 60, 80],
  box: { binder: [281.15, 653.0], slag: [0, 1], act_b: [0.19620890102777036, 0.8581730769230769], naoh_frac: [0, 0.8333333333333334], M: [3.0, 17.860000000000014],
    addw: [0, 166.047], fine_frac: [0.26671082156662346, 0.5945490987272958], T: [2071.752, 2539.0] },
  lim: { agg: [1306.522, 2077.0], w_b: [0.12454969072164948, 0.6309462499999999] } };
function buildMix(v) {
  const binder = v.binder, slag = v.slag, fa = binder * (1 - slag), gg = binder * slag, act = v.act_b * binder, naoh = act * v.naoh_frac, sil = act - naoh, M = v.M;
  const na2o = GEN.f_na2o * sil, sio2 = GEN.f_sio2 * sil, naohDry = 0.04 * M * naoh, addw = v.addw, totw = sil - na2o - sio2 + naoh - naohDry + addw;
  const agg = v.T - binder - act - addw, fine = agg * v.fine_frac, coarse = agg - fine, ox = GEN.ox;
  const x = [0, fa, gg, 0, 0, 0, binder, totw / binder, act / binder, slag, sil, naoh, M, na2o, sio2, naohDry, coarse, fine, agg, addw, 0, totw, v.init, GEN.finalTemp,
    ox.SiO2[1] + ox.SiO2[0] * slag, ox.Al2O3[1] + ox.Al2O3[0] * slag, ox.CaO[1] + ox.CaO[0] * slag, 1];
  const mass = { opc: 0, fa, ggbfs: gg, naoh_sol: naoh, sil_sol: sil, naoh_dry: naohDry, sil_dry: na2o + sio2, coarse, fine, heat: v.init >= 60 ? 1 : 0, water: totw, total: binder + act + addw + agg };
  return { x, mass, ok: agg >= GEN.lim.agg[0] && agg <= GEN.lim.agg[1] && totw / binder >= GEN.lim.w_b[0] && totw / binder <= GEN.lim.w_b[1] && totw > 0 };
}
// Table 17.1, averages (AUD per kg, 2008-2009; kg CO2-e per kg), dry basis
const FACTORS = { cost: { opc: 0.293, fa: 0.045, ggbfs: 0.140, naoh: 0.200, sil: 0.400, coarse: 0.019, fine: 0.012 },
  co2: { opc: 0.82, fa: 0.027, ggbfs: 0.083, naoh: 1.915, sil: 1.514, coarse: 0.0408, fine: 0.0139 }, site: 0.0217, heat: 39.97, basis: 'dry' };
function costCo2(m, F) {
  F = F || FACTORS;
  const dry = F.basis !== 'solution';
  const q = { opc: m.opc || 0, fa: m.fa || 0, ggbfs: m.ggbfs || 0, naoh: dry ? m.naoh_dry : m.naoh_sol, sil: dry ? m.sil_dry : m.sil_sol, coarse: m.coarse || 0, fine: m.fine || 0 };
  const lines = Object.keys(q).map(k => ({ k, kg: q[k], cost: q[k] * F.cost[k], co2: q[k] * F.co2[k] }));
  const cost = sum(lines.map(l => l.cost)), co2 = sum(lines.map(l => l.co2)) + F.site + (m.heat ? F.heat : 0);
  const out = { lines, cost, co2, co2NoHeat: co2 - (m.heat ? F.heat : 0), perYd3: { cost: cost * YD3, co2: co2 * YD3, co2lb: co2 * LB_YD } };
  if (m.total) out.perTon = { cost: cost / m.total * TON, co2: co2 / m.total * TON };
  return out;
}
// one mix from its masses (WE 17.1): dry NaOH = 0.04 x M x solution mass; dry silicate solids = Na2O + SiO2
function mixFromMasses(o) {
  const naohDry = 0.04 * o.M * o.naoh_sol, silDry = o.na2o + o.sio2;
  return { opc: o.opc || 0, fa: o.fa, ggbfs: o.ggbfs, naoh_sol: o.naoh_sol, sil_sol: o.sil_sol, naoh_dry: naohDry, sil_dry: silDry, coarse: o.coarse, fine: o.fine,
    heat: o.heat ? 1 : 0, total: (o.opc || 0) + o.fa + o.ggbfs + o.naoh_sol + o.sil_sol + o.coarse + o.fine + (o.water || 0) };
}
// Pareto: F rows to MINIMIZE; exact comparisons, equal rows do not dominate each other
const dominates = (a, b) => { let lt = false; for (let j = 0; j < a.length; j++) { if (a[j] > b[j]) return false; if (a[j] < b[j]) lt = true; } return lt; };
function front(F) { return F.map((f, i) => !F.some((g, j) => j !== i && dominates(g, f))); }
function layers(F) {
  const L = F.map(() => 0); let left = F.map((_, i) => i), k = 0;
  while (left.length) { k++; const fr = left.filter(i => !left.some(j => j !== i && dominates(F[j], F[i]))); fr.forEach(i => { L[i] = k; }); left = left.filter(i => fr.indexOf(i) < 0); }
  return L;
}
function crowding(F, L) {
  const d = F.map(() => 0), m = F[0].length;
  const ks = Array.from(new Set(L)).sort((a, b) => a - b);
  ks.forEach(lv => {
    const idx = L.map((v, i) => v === lv ? i : -1).filter(i => i >= 0);
    if (idx.length <= 2) { idx.forEach(i => { d[i] = Infinity; }); return; }
    for (let j = 0; j < m; j++) {
      const o = idx.slice().sort((a, b) => F[a][j] - F[b][j] || a - b), rg = F[o[o.length - 1]][j] - F[o[0]][j];
      d[o[0]] = d[o[o.length - 1]] = Infinity;
      if (rg === 0) continue;
      for (let r = 1; r < o.length - 1; r++) d[o[r]] += (F[o[r + 1]][j] - F[o[r - 1]][j]) / rg;
    }
  });
  return d;
}
// seeded uniform numbers (mulberry32), so a screening run can be repeated with the same seed
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function drawMixes(n, seed, box) {
  const B = Object.assign({}, GEN.box, box || {}), u = rng(seed), out = []; let tried = 0;
  while (out.length < n && tried < 50 * n) {
    tried++;
    const v = {}; Object.keys(GEN.box).forEach(k => { v[k] = B[k][0] + u() * (B[k][1] - B[k][0]); }); v.init = GEN.initTemps[Math.min(2, Math.floor(u() * 3))];
    const b = buildMix(v); if (b.ok) { v.id = out.length; out.push(v); }
  }
  return { mixes: out, tried };
}
// screen candidate mixes: estimate, domain (hard constraint), lower bound against the target, cost and CO2, front
function screen(m, mixes, o) {
  o = o || {}; const level = o.level || 90, target = o.target == null ? 40 : o.target, F = o.factors || FACTORS;
  const hw = conformal(m.calibration.abs_residuals_sorted_MPa, level).hw;
  if (hw == null) throw new Error('No interval at this level for the model file: choose a lower level.');
  const all = mixes.map(v => {
    const b = buildMix(v), est = xgb(m, b.x), dm = domain(m, b.x), cc = costCo2(b.mass, F);
    return { id: v.id, v, est, lo: est - hw, refused: dm.refused, byBox: dm.byBox, byDist: dm.byDist, dist: dm.dist, nOut: dm.out.length, cost: cc.cost, co2: cc.co2, mass: b.mass };
  });
  const inside = all.filter(r => !r.refused), pass = inside.filter(r => r.lo >= target);
  const fm = front(pass.map(r => [-r.lo, r.cost, r.co2]));
  const fr = pass.filter((_, i) => fm[i]).sort((a, b) => a.cost - b.cost || a.co2 - b.co2);
  return { hw, level, target, n: all.length, inside: inside.length, refused: all.length - inside.length, byBox: all.filter(r => r.byBox).length, byDist: all.filter(r => r.byDist).length,
    pass: pass.length, front: fr, all, note: NOTE };
}
// a candidate file with the columns of ch17_candidates.csv (decision variables and cand_id)
const CAND_COLS = { id: 'cand_id', binder: 'binder_kg_m3', slag: 'slag_share', act_b: 'activator_to_binder', naoh_frac: 'naoh_share_of_activator', M: 'naoh_M', addw: 'added_water_kg_m3',
  fine_frac: 'fine_share_of_aggregate', T: 'total_mass_kg_m3', init: 'init_curing_C' };
function candidatesFrom(t) {
  const ix = {}; Object.keys(CAND_COLS).forEach(k => { ix[k] = t.head.indexOf(CAND_COLS[k]); });
  const miss = Object.keys(ix).filter(k => ix[k] < 0).map(k => CAND_COLS[k]);
  if (miss.length) throw new Error('The candidate file needs the columns ' + miss.join(', ') + ' (as in the companion file ch17_candidates.csv).');
  return t.rows.map(r => { const v = {}; Object.keys(ix).forEach(k => { v[k] = Number(r[ix[k]]); }); return v; }).filter(v => isFinite(v.binder));
}

return { KSI, LB_YD, YD3, TON, PSI, NOTE, MODEL_URL, rh, cell, parseTable, stats, pearson, dataCheck, metrics, metricsByGroup, linfit, linfit2, loo, holdout, predict,
  conformal, setModel, loadModel, model: () => MODEL, xgb, fill, domain, estimate, ownEstimate, GEN, buildMix, FACTORS, costCo2, mixFromMasses, dominates, front, layers, crowding,
  rng, drawMixes, screen, candidatesFrom, CAND_COLS };
})();
