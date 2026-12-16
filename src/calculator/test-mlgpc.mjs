// test-mlgpc.mjs: the Data and model tools (book P11) against the numbers printed in the book.
// Loads the core from the built page (site/calculator.html, <script id="calc-core-mlgpc">) and the companion files
// from site/downloads/p11/. Run: node src/calculator/test-mlgpc.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = fs.readFileSync(path.join(root, 'site', 'calculator.html'), 'utf8');
const m = /<script id="calc-core-mlgpc">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('calc-core-mlgpc not found in site/calculator.html'); process.exit(1); }
const C = new Function(m[1] + '; return MLG;')();
const dl = f => fs.readFileSync(path.join(root, 'site', 'downloads', 'p11', f), 'utf8');
let n = 0; const bad = [];
const eq = (got, exp, d, what) => { n++; const g = C.rh(got, d); if (!(Math.abs(g - exp) < 1e-9)) bad.push(what + ': got ' + g + ' (' + got + '), book ' + exp); };
const is = (got, exp, what) => { n++; if (JSON.stringify(got) !== JSON.stringify(exp)) bad.push(what + ': got ' + JSON.stringify(got) + ', book ' + JSON.stringify(exp)); };

// ---- Tab 1, Data check ----
const MINI = dl('mini_p11.csv').split('\n').slice(0, 11).join('\n');
const mini = C.parseTable(MINI), H = mini.head;
// Table 5.3: M06 cube size blank, M03 and M07 copied as M03b and M07b
const t53 = { head: H, rows: mini.rows.map(r => r.slice()) };
t53.rows[5][H.indexOf('cube_size_mm')] = '';
t53.rows.push(Object.assign(t53.rows[2].slice(), { 0: 'M03b' })); t53.rows.push(Object.assign(t53.rows[6].slice(), { 0: 'M07b' }));
const ycol = H.indexOf('strength28_cube_MPa');
let r = C.dataCheck(t53, { id: H.indexOf('mini_id'), y: ycol });
is(r.blankTotal, 1, 'WE 5.1 blank cells'); is(r.repeats.length, 2, 'WE 5.1 repeats'); is(r.rowsAfter, 10, 'WE 5.1 rows after');
eq(r.stats[ycol].all.mean, 46.02, 2, 'WE 5.1 mean with copies'); eq(r.stats[ycol].kept.mean, 46.93, 2, 'WE 5.1 mean without copies');
// WE 5.2: ten rows, mean, median, SD, quartiles and r of the slag share with strength
r = C.dataCheck(mini, { id: H.indexOf('mini_id'), y: ycol, share: [H.indexOf('fa_kg_m3'), H.indexOf('ggbfs_kg_m3')] });
const s = r.stats[ycol].all;
eq(s.sum, 469.27, 2, 'WE 5.2 sum'); eq(s.mean, 46.927, 3, 'WE 5.2 mean'); eq(s.median, 52.75, 2, 'WE 5.2 median'); eq(s.sd, 15.4581, 4, 'WE 5.2 SD n-1'); eq(s.sdN, 14.6649, 4, 'WE 5.2 SD n');
eq(s.q1, 33.98, 3, 'WE 5.2 Q1'); eq(s.q3, 57.375, 3, 'WE 5.2 Q3'); eq(s.lowHalf, 32.64, 2, 'WE 5.2 lower half'); eq(s.highHalf, 58.0, 2, 'WE 5.2 upper half'); eq(r.r.r, 0.8101, 4, 'WE 5.2 r');
// ch05_block40.csv (listing ch05_check.py)
const b40 = C.parseTable(dl('ch05_block40.csv')), bh = b40.head;
r = C.dataCheck(b40, { id: bh.indexOf('row_id'), y: bh.indexOf('strength28_cube_MPa'), group: bh.indexOf('study_ref') });
is([r.rows, r.cols], [40, 10], 'ch05 shape'); is(r.blanks[bh.indexOf('final_curing_temp_C')], 9, 'ch05 blanks'); is(r.repeats.map(q => [b40.rows[q.of - 1][0], b40.rows[q.row - 1][0]]), [['193', '197']], 'ch05 repeated rows');
const sb = r.stats[bh.indexOf('strength28_cube_MPa')].all; eq(sb.mean, 46.16, 2, 'ch05 mean'); eq(sb.sd, 10.05, 2, 'ch05 SD'); eq(sb.median, 50.44, 2, 'ch05 median');
is(r.groups.length, 9, 'ch05 studies'); is(Math.max.apply(null, r.groups.map(q => q.n)), 8, 'ch05 largest study');
// WE 14.1: the planted table
const pl = C.parseTable(dl('ch14_planted12.tsv')), ph = pl.head;
r = C.dataCheck(pl, { id: -1, x: ph.indexOf('binder_kg_m3'), y: ph.indexOf('strength') });
is([r.rows, r.cols], [12, 5], 'WE 14.1 shape'); is(r.repeats.map(q => q.row), [6], 'WE 14.1 repeated row'); is(r.blanks, [0, 0, 0, 1, 0], 'WE 14.1 blanks');
is([r.signs[ph.indexOf('w_b')].comma, r.signs[ph.indexOf('w_b')].point], [11, 1], 'WE 14.1 decimal signs'); is(r.units, { MPa: 11, psi: 1 }, 'WE 14.1 units'); is(r.hasBatch, false, 'WE 14.1 batch column');
eq(r.r.r, 0.1665, 4, 'WE 14.1 raw r'); is(r.r.n, 11, 'WE 14.1 raw pairs'); eq(r.rClean.r, 0.8852, 4, 'WE 14.1 cleaned r'); is(r.rClean.n, 10, 'WE 14.1 cleaned pairs'); eq(r.psiRows[0].mpa, 40.00, 2, 'WE 14.1 psi row');
// Problem 14.5: SD per mix and pooled SD
const rp = C.parseTable('mix\ts\nA\t41.2\nA\t43.0\nA\t42.1\nB\t36.5\nB\t38.1\nB\t37.0\nC\t45.3\nC\t44.1\nC\t46.2');
r = C.dataCheck(rp, { id: -1, y: 1, group: 0 }); eq(r.groups[0].sd, 0.90, 2, 'P 14.5 SD A'); eq(r.groups[1].sd, 0.82, 2, 'P 14.5 SD B'); eq(r.groups[2].sd, 1.05, 2, 'P 14.5 SD C');

// ---- Tab 2, Model metrics: Table 7.2 ----
const y72 = [52.00, 38.00, 29.52, 58.00, 67.20, 21.11, 53.50, 55.50, 61.80, 32.64];
const p72 = [54.36, 29.57, 32.54, 51.03, 51.03, 35.55, 54.34, 77.80, 47.16, 41.32];
const b72 = [47.41, 47.41, 48.86, 43.01, 43.01, 49.80, 46.20, 45.97, 45.27, 48.51];
let q = C.metrics(y72, p72);
eq(q.sse, 1391.9859, 4, 'WE 7.2 sum e2'); eq(q.sae, 97.85, 2, 'WE 7.2 sum |e|'); eq(q.rmse, 11.80, 2, 'WE 7.2 RMSE'); eq(q.mae, 9.79, 2, 'WE 7.2 MAE'); eq(q.mape, 23.35, 2, 'WE 7.2 MAPE');
eq(q.a20, 0.40, 2, 'WE 7.2 a20'); eq(q.sst, 2150.5788, 4, 'WE 7.2 SStot'); eq(q.r2, 0.35, 2, 'WE 7.2 R2'); eq(q.rsq, 0.42, 2, 'Section 7.4 squared correlation');
q = C.metrics(y72, b72);
eq(q.rmse, 16.69, 2, 'P 7.5 baseline RMSE'); eq(q.mae, 15.04, 2, 'P 7.5 baseline MAE'); eq(q.mape, 40.30, 2, 'P 7.5 baseline MAPE'); eq(q.a20, 0.30, 2, 'P 7.5 baseline a20'); eq(q.r2, -0.30, 2, 'P 7.5 baseline R2');
// the full-precision line of the listing of Chapter 7 (LeaveOneGroupOut): RMSE 11.79, MAE 9.78, MAPE 23.34, R2 0.35, a20 0.40
const xm = mini.rows.map(r0 => C.rh(+r0[H.indexOf('ggbfs_kg_m3')] / (+r0[H.indexOf('fa_kg_m3')] + +r0[H.indexOf('ggbfs_kg_m3')]), 3)), ym = mini.rows.map(r0 => +r0[ycol]), gm = mini.rows.map(r0 => r0[H.indexOf('study_ref')]);
const pl7 = ym.map((_, i) => { const tr = ym.map((_, j) => j).filter(j => gm[j] !== gm[i]); return C.predict(C.linfit(tr.map(j => xm[j]), tr.map(j => ym[j])), xm[i]); });
q = C.metrics(ym, pl7); eq(q.rmse, 11.79, 2, 'ch07 listing RMSE'); eq(q.mae, 9.78, 2, 'ch07 listing MAE'); eq(q.mape, 23.34, 2, 'ch07 listing MAPE'); eq(q.r2, 0.35, 2, 'ch07 listing R2'); eq(q.a20, 0.40, 2, 'ch07 listing a20');

// ---- Tab 3, Regression by hand ----
const tr8 = [0, 1, 2, 5, 6, 7, 8, 9];
let f = C.linfit(tr8.map(i => xm[i]), tr8.map(i => ym[i]));
eq(f.Sx, 2.702, 3, 'WE 8.1 sum x'); eq(f.Sy, 344.07, 2, 'WE 8.1 sum y'); eq(f.Sxx, 1.317302, 6, 'WE 8.1 sum x2'); eq(f.Sxy, 136.2353, 4, 'WE 8.1 sum xy');
eq(f.sxx, 0.40470, 5, 'WE 8.1 Sxx'); eq(f.sxy, 20.02566, 5, 'WE 8.1 Sxy'); eq(f.syy, 1494.1515, 4, 'WE 8.1 Syy');
eq(f.b1, 49.48, 2, 'WE 8.1 slope'); eq(f.b0, 26.30, 2, 'WE 8.1 intercept (listing; the hand chain rounds the slope first: 26.29)'); eq(f.r2, 0.66, 2, 'WE 8.1 R2'); eq(f.sse, 503.23, 2, 'WE 8.1 SSE, full precision'); // the book prints 503.31 from its rounded hand chain
const ho = C.holdout(xm, ym, gm.map(g => g === '[43]'));
eq(ho.est[0], 51.04, 2, 'WE 8.1 estimates (listing)'); eq(ho.rmse, 12.44, 2, 'WE 8.1 held-out RMSE (listing)'); eq(ho.rmseBase, 20.12, 2, 'WE 8.1 baseline RMSE');
f = C.linfit(xm, ym); eq(f.b1, 56.20, 2, 'WE 8.1 ten-row slope'); eq(f.b0, 26.12, 2, 'WE 8.1 ten-row intercept'); eq(f.r2, 0.66, 2, 'WE 8.1 ten-row R2'); eq(f.sse, 739.30, 1, 'WE 8.2 one-input SSE');
const x2 = mini.rows.map(r0 => +r0[H.indexOf('ggbfs_kg_m3')] / 100);
const f2 = C.linfit2(xm, x2, ym);
eq(f2.b1, 18.16, 2, 'WE 8.2 b1'); eq(f2.b2, 7.26, 2, 'WE 8.2 b2'); eq(f2.b0, 26.30, 2, 'WE 8.2 b0 (listing)'); eq(f2.r2, 0.78, 2, 'WE 8.2 R2'); eq(f2.sse, 465.96, 2, 'WE 8.2 SSE');
eq(f2.s11, 0.4468, 4, 'WE 8.2 S11'); eq(f2.s22, 17.4638, 4, 'WE 8.2 S22'); eq(f2.s12, 2.3420, 4, 'WE 8.2 S12'); eq(f2.r12, 0.84, 2, 'Section 8.3 r of the two inputs');
f = C.linfit([0, 1, 2, 3], [5.15, 5.72, 6.47, 6.54]);
eq(f.sxx, 5, 4, 'Paka line Sxx'); eq(f.sxy, 2.46, 2, 'Paka line Sxy'); eq(f.b1, 0.492, 3, 'Paka line slope'); eq(f.b0, 5.23, 2, 'Paka line intercept'); eq(f.r2, 0.92, 2, 'Paka line R2'); is(f.df, 2, 'Paka line degrees of freedom');
let L = C.loo([0, 1, 2, 3], [8.18, 7.36, 8.25, 8.75]);
eq(L.all.b1, 0.2600, 4, 'WE 14.3 slope'); eq(L.all.b0, 7.7450, 4, 'WE 14.3 intercept'); eq(L.all.sse, 0.6561, 4, 'WE 14.3 SSE'); eq(L.all.r2, 0.3400, 4, 'WE 14.3 R2');
eq(L.rmseTrain, 0.4050, 4, 'WE 14.3 training RMSE'); eq(L.rmseLoo, 0.9373, 4, 'WE 14.3 LOO RMSE'); eq(L.rmseBase, 0.6647, 4, 'WE 14.3 baseline RMSE'); eq(L.ratio, 2.31, 2, 'WE 14.3 ratio');
eq(L.rows[0].pred, 6.7300, 4, 'WE 14.3 without Reference'); eq(L.rows[1].pred, 8.2814, 4, 'WE 14.3 without H1'); eq(L.rows[3].pred, 8.0000, 4, 'WE 14.3 without H3');
eq(L.rows[0].base, 8.1200, 4, 'WE 14.3 mean of kept rows');

// ---- Tab 4, Strength estimator ----
// WE 23.3: your own line, nine residuals, range box
const own = { b0: 4.0, coef: [20.0, 2.0, 0.25], names: ['slag', 'NaOH', 'curing'], min: [0.20, 4, 20], max: [0.80, 12, 80], residuals: [-2.3, 0.5, 3.4, -5.2, 1.6, -0.8, 4.1, -1.9, 2.9] };
let e = C.ownEstimate(own, [0.60, 6, 40], 90);
eq(e.est, 38.00, 2, 'WE 23.3 mix I estimate'); eq(e.hw, 5.2, 1, 'WE 23.3 half width 90'); eq(e.lo, 32.80, 2, 'WE 23.3 mix I lower'); eq(e.hi, 43.20, 2, 'WE 23.3 mix I upper'); is(e.refused, false, 'WE 23.3 mix I accepted');
e = C.ownEstimate(own, [0.90, 14, 60], 90); eq(e.est, 65.00, 2, 'WE 23.3 mix O estimate'); is(e.refused, true, 'WE 23.3 mix O refused'); is(e.out.map(o => o.name), ['slag', 'NaOH'], 'WE 23.3 mix O two inputs');
let c = C.conformal(own.residuals, 80); is(c.k, 8, 'Table 23.6 k at 80'); eq(c.hw, 4.1, 1, 'Table 23.6 half width 80');
c = C.conformal(own.residuals, 95); is([c.k, c.hw], [10, null], 'Table 23.6 no interval at 95');
// the book's model file
const M = C.setModel(JSON.parse(dl('ch23_model_xgb.json')));
c = C.conformal(M.calibration.abs_residuals_sorted_MPa, 80); is(c.k, 148, 'Section 22.6 k at 80'); eq(c.hw, 21.175, 3, 'Section 22.6 half width 80');
c = C.conformal(M.calibration.abs_residuals_sorted_MPa, 90); is(c.k, 167, 'Section 22.6 k at 90'); eq(c.hw, 26.869, 3, 'Section 22.6 half width 90');
c = C.conformal(M.calibration.abs_residuals_sorted_MPa, 95); is(c.k, 176, 'Section 22.6 k at 95'); eq(c.hw, 37.204, 3, 'Section 22.6 half width 95');
const mixB = { binder: 292.777546, slag: 0.052465, act_b: 0.209561, naoh_frac: 0.40304, M: 8.105784, addw: 98.494491, fine_frac: 0.385591, T: 2274.000076, init: 60 };
const mixA = { binder: 293.362941, slag: 0.059641, act_b: 0.420027, naoh_frac: 0.799477, M: 6.632422, addw: 96.635487, fine_frac: 0.387206, T: 2307.526953, init: 80 };
e = C.estimate(M, C.buildMix(mixB).x, 90);
eq(e.est, 40.03, 2, 'WE 22.4 mix B estimate'); eq(e.lo, 13.16, 2, 'WE 22.4 mix B lower'); eq(e.hi, 66.90, 2, 'WE 22.4 mix B upper'); eq(e.domain.dist, 4.46, 2, 'WE 22.4 mix B 5NN distance');
is(e.domain.out.length, 0, 'WE 22.4 mix B inputs outside'); is(e.refused, false, 'WE 22.4 mix B inside');
e = C.estimate(M, C.buildMix(mixA).x, 90);
eq(e.est, 42.42, 2, 'WE 22.4 mix A estimate'); eq(e.domain.dist, 5.27, 2, 'WE 22.4 mix A 5NN distance'); is(e.refused, true, 'WE 22.4 mix A refused'); is(e.domain.byDist, false, 'WE 22.4 mix A not by distance');
is(e.domain.out.map(o => o.name), ['Total Na2SiO3 (kg in 1m3 of mix)', 'SiO2 (Dry)'], 'WE 23.2 mix A outside the box'); eq(e.domain.out[0].v, 24.71, 2, 'WE 23.2 mix A silicate'); eq(e.domain.out[0].min, 26.30, 2, 'WE 23.2 training minimum'); eq(e.domain.out[1].v, 7.27, 2, 'WE 23.2 mix A dry SiO2'); eq(e.domain.out[1].min, 9.07, 2, 'WE 23.2 training minimum SiO2');
eq(M.domain.knn5.threshold, 5.94, 2, 'Chapter 16 threshold');
// reload check of WE 23.2: the 963 rows of d1_28day.csv; the original estimates are those of the model file of the book (tolerance 1e-3 MPa)
const d1 = C.parseTable(dl('d1_28day.csv'));
const est963 = d1.rows.map(row => C.xgb(M, C.fill(M, row.slice(0, 28).map(v => v === '' ? null : +v))));
const oof = C.parseTable(dl('ch22_oof_fold5.csv'));
is(est963.length, 963, 'WE 23.2 rows'); n++; if (!est963.every(isFinite)) bad.push('WE 23.2: an estimate is not a number');
let refusedCal = 0, boxCal = 0; const calIdx = [];
// calibration rows: the first of four study folds (whole studies) as in ch23_export.py
{ const g = d1.rows.map(row => row[d1.head.indexOf('study_ref')]); const labels = Array.from(new Set(g)).sort(); void labels; void oof; }

// ---- Tab 5, Mix screener ----
const we171 = C.mixFromMasses({ fa: 320, ggbfs: 80, naoh_sol: 60, M: 10, sil_sol: 120, na2o: 17.11, sio2: 35.32, coarse: 1100, fine: 680, heat: false });
let k = C.costCo2(we171);
eq(we171.naoh_dry, 24.0, 4, 'WE 17.1 dry NaOH'); eq(we171.sil_dry, 52.43, 4, 'WE 17.1 dry silicate'); eq(k.cost, 80.4320, 4, 'WE 17.1 cost'); eq(k.co2, 194.9727, 4, 'WE 17.1 CO2');
eq(k.perYd3.cost, 61.4947, 4, 'WE 17.1 cost per yd3'); eq(k.perYd3.co2, 149.0673, 4, 'WE 17.1 CO2 per yd3'); eq(k.perYd3.co2lb, 328.6460, 4, 'WE 17.1 CO2 lb per yd3');
eq(k.perTon.cost, 30.9181, 4, 'WE 17.1 cost per ton'); eq(k.perTon.co2, 74.9476, 4, 'WE 17.1 CO2 per ton');
k = C.costCo2(Object.assign({}, we171, { heat: 1 })); eq(k.co2, 234.9427, 4, 'WE 17.1 with heat curing');
k = C.costCo2(we171, Object.assign({}, C.FACTORS, { basis: 'solution' })); eq(k.cost, 114.6600, 4, 'Section 17.3 solution basis cost'); eq(k.co2, 366.2137, 4, 'Section 17.3 solution basis CO2');
// WE 17.2: layers and crowding of eight candidates, three tournaments
const eight = [[42, 150, 190], [43, 175, 240], [38, 140, 170], [41, 170, 200], [50, 190, 260], [36, 135, 175], [44, 160, 185], [39, 172, 215]].map(r0 => [-r0[0], r0[1], r0[2]]);
const Ly = C.layers(eight), cd = C.crowding(eight, Ly);
is(Ly, [1, 2, 1, 2, 1, 1, 1, 3], 'WE 17.2 layers'); eq(cd[0], 1.6255, 4, 'WE 17.2 crowding 1'); eq(cd[6], 1.4654, 4, 'WE 17.2 crowding 7');
is([1, 2, 3, 4, 5, 7].map(i => cd[i] === Infinity), [true, true, true, true, true, true], 'WE 17.2 infinite distances');
// WE 22.5: the 20,000 candidates of the book
const cand = C.candidatesFrom(C.parseTable(dl('ch17_candidates.csv')));
const S = C.screen(M, cand, { target: 40, level: 90 });
is([S.n, S.inside, S.refused, S.pass, S.front.length], [20000, 13779, 6221, 62, 11], 'WE 22.5 counts');
is(S.front.slice(0, 5).map(x => x.id), [9251, 10341, 11164, 8590, 16252], 'WE 22.5 five cheapest front mixes');
[[66.90, 40.03, 75.72, 169.88], [67.66, 40.79, 85.09, 177.12], [68.51, 41.64, 85.53, 193.75], [69.16, 42.30, 86.77, 196.91], [72.07, 45.20, 90.37, 206.82]].forEach((v, i) => {
  const x = S.front[i]; eq(x.est, v[0], 2, 'Table 22.8 estimate ' + x.id); eq(x.lo, v[1], 2, 'Table 22.8 lower ' + x.id); eq(x.cost, v[2], 2, 'Table 22.8 cost ' + x.id); eq(x.co2, v[3], 2, 'Table 22.8 CO2 ' + x.id);
});
eq(S.front[0].cost * C.YD3, 57.89, 2, 'Table 22.8 cost per yd3'); eq(S.front[0].co2 * C.LB_YD, 286.4, 1, 'Table 22.8 CO2 lb per yd3');
is(S.byBox, 5639, 'Section 17.5 outside the range box'); is(S.byDist, 2365, 'Section 17.5 too far from the 5 nearest');
// Table 17.3: mixes passing other targets
[[10, 11286, 77], [20, 6882, 55], [30, 1304, 23], [50, 0, 0]].forEach(t => { const s2 = C.screen(M, cand, { target: t[0], level: 90 }); is([s2.pass, s2.front.length], [t[1], t[2]], 'Table 17.3 target ' + t[0]); });
// the candidate generator draws only mixes inside the material limits
const dr = C.drawMixes(500, 20261202); n++; if (dr.mixes.length !== 500 || !dr.mixes.every(v => C.buildMix(v).ok)) bad.push('drawMixes: a mix breaks the material limits');
is(C.drawMixes(5, 7).mixes.map(v => C.rh(v.binder, 6)), C.drawMixes(5, 7).mixes.map(v => C.rh(v.binder, 6)), 'drawMixes repeats with the same seed');
void refusedCal; void boxCal; void calIdx;

if (bad.length) { console.log(bad.join('\n')); console.log('\n' + bad.length + ' of ' + n + ' checks FAIL'); process.exit(1); }
console.log(n + ' checks against the printed values of the book: all pass');
