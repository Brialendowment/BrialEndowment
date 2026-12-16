// test-gc.mjs: the Geopolymer mix design tools (book P10, Geopolymer Concrete, Chapter 6) against the printed book values.
// Loads the core from the built page (site/calculator.html, <script id="calc-core-gc">). Run: node src/calculator/test-gc.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = fs.readFileSync(path.join(root, 'site', 'calculator.html'), 'utf8');
const m = /<script id="calc-core-gc">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('calc-core-gc not found in site/calculator.html'); process.exit(1); }
const C = new Function(m[1] + '; return GC;')();
let n = 0; const bad = [];
const eq = (got, exp, d, what) => { n++; const g = C.rh(got, d); if (!(Math.abs(g - exp) < 1e-9)) bad.push(what + ': got ' + g + ' (' + got + '), book ' + exp); };
const is = (got, exp, what) => { n++; if (JSON.stringify(got) !== JSON.stringify(exp)) bad.push(what + ': got ' + JSON.stringify(got) + ', book ' + JSON.stringify(exp)); };
const P = C.ROUTES.pavithra, R = C.ROUTES.reddy;

// ---- WE 6.1: target mean strength (Eq. 6.4), psi, ratio for the target (Eq. 6.5) ----
let t = C.target(40, 3.5, 3, 0.01);
eq(t.z, 2.326, 3, 'WE 6.1 z'); eq(t.sq, 1.732, 3, 'WE 6.1 sqrt 3'); eq(t.sn, 2.021, 3, 'WE 6.1 s/sqrt n'); eq(t.marg, 4.7, 1, 'WE 6.1 margin'); eq(t.fcr, 44.7, 1, 'WE 6.1 fcr');
eq(t.psi.fcRaw, 5802, 0, 'WE 6.1 fc psi'); eq(t.psi.fc, 5800, 0, 'WE 6.1 fc psi to 10'); eq(t.psi.fcrRaw, 6483, 0, 'WE 6.1 fcr psi'); eq(t.psi.fcr, 6480, 0, 'WE 6.1 fcr psi to 10');
eq(t.pSingle, 9, 0, 'Figure 6.3 single results below fc, in 100');
t = C.target(40, 5, 3, 0.01); eq(t.sn, 2.887, 3, 'WE 6.1 s = 5: s/sqrt n'); eq(t.marg, 6.7, 1, 'WE 6.1 s = 5: margin'); eq(t.fcr, 46.7, 1, 'WE 6.1 s = 5: fcr');
const sn = C.targetPsi(4000, 412, 3, 0.01); eq(sn.fcr, 4553, 0, 'Section 6.3 Snell example, psi');
let r = C.ratioFor(P.series, 44.7);
eq(r.dy, 1.25, 2, 'WE 6.1 step 4 difference'); eq(r.span, 8.83, 2, 'WE 6.1 step 4 span'); eq(r.ab, 0.51, 2, 'WE 6.1 A/B rounded down'); eq(r.tested, 0.50, 2, 'WE 6.1 tested point');

// ---- WE 6.2: Design 1 (Pavithra route) ----
let d = C.design(P, 0.50);
eq(d.B, 400, 1, 'WE 6.2 B'); eq(d.sh, 80, 1, 'WE 6.2 mSH'); eq(d.ss, 120, 1, 'WE 6.2 mSS'); eq(d.w_sh, 43.6, 1, 'WE 6.2 water in NaOH'); eq(d.w_ss, 78.6, 1, 'WE 6.2 water in silicate');
eq(d.w, 122.2, 1, 'WE 6.2 w'); eq(d.gs, 477.8, 1, 'WE 6.2 gs'); eq(d.wgs, 0.256, 3, 'WE 6.2 w/gs');
eq(d.vb[0], 181.8, 1, 'WE 6.2 fly ash volume'); eq(d.vsh, 55.1, 1, 'WE 6.2 NaOH volume'); eq(d.vss, 88.9, 1, 'WE 6.2 silicate volume'); eq(d.vp, 325.8, 1, 'WE 6.2 paste volume'); eq(d.vta, 654.2, 1, 'WE 6.2 Vagg');
is(d.ag, [500.1, 577.8, 341.5, 344.1], 'WE 6.2 aggregates'); eq(d.sp, 4.0, 1, 'WE 6.2 SP'); eq(d.tot, 2367.5, 1, 'WE 6.2 total');
is(d.va, [183.18, 209.34, 130.84, 130.84], 'Figure 6.4 aggregate volumes, L'); eq(d.w <= 186, 1, 0, 'Table 6.3 step 5 water under the 186 kg ceiling');
let mo = C.moisture(d, P, { sand: 3 }, 0);
eq(mo.rows[0].wet, 354.4, 1, 'WE 6.2 step 11 sand weighed'); eq(mo.water, 10.3, 1, 'WE 6.2 step 11 water'); eq(mo.shNew, 69.7, 1, 'WE 6.2 step 11 hydroxide solution'); eq(mo.shSolids, 36.4, 1, 'WE 6.2 step 11 solids unchanged');
let ts = C.trialSI(d.lines, 40);
is(ts.trial, [16.00, 3.20, 4.80, 0.16, 20.00, 23.11, 13.66, 13.76], 'Table 6.6 trial masses'); eq(ts.tot, 94.69, 2, 'Table 6.6 trial total'); eq(ts.ft3, 1.41, 2, 'Table 6.6 trial ft3');

// ---- WE 6.3: Design 2 (Reddy route) at the ratio for the target ----
r = C.ratioFor(R.series, 44.7); eq(r.dy, 4.88, 2, 'WE 6.3 step 1 difference'); eq(r.span, 9.98, 2, 'WE 6.3 step 1 span'); eq(r.ab, 0.64, 2, 'WE 6.3 A/B');
d = C.design(R, 0.64);
eq(d.B, 312.5, 1, 'WE 6.3 B'); is(d.bm, [218.8, 93.7], 'WE 6.3 fly ash and slag'); eq(d.w, 122.1, 1, 'WE 6.3 w'); eq(d.gs, 390.4, 1, 'WE 6.3 gs'); eq(d.wgs, 0.313, 3, 'WE 6.3 w/gs');
is(d.vb, [104.2, 32.0], 'WE 6.3 binder volumes'); eq(d.vsh, 56.7, 1, 'WE 6.3 NaOH volume'); eq(d.vss, 85.7, 1, 'WE 6.3 silicate volume'); eq(d.vp, 278.6, 1, 'WE 6.3 paste'); eq(d.vta, 701.4, 1, 'WE 6.3 Vagg');
is(d.ag, [359.8, 380.2, 413.5, 719.4], 'WE 6.3 aggregates'); eq(d.sp, 3.8, 1, 'WE 6.3 SP'); eq(d.tot, 2389.2, 1, 'WE 6.3 total');
eq(C.readSeries(R.series, 0.64, 1), 45.6, 1, 'WE 6.3 strength read off the series'); eq(C.readSeries(R.series, 0.64, 2), 89, 0, 'WE 6.3 slump read off the series');
mo = C.moisture(d, R, { mm4_75: 3 }, 0); eq(mo.rows[0].wet, 741.0, 1, 'WE 6.3 step 11 weighed'); eq(mo.water, 21.6, 1, 'WE 6.3 step 11 water'); eq(mo.shWaterNew, 25.5, 1, 'WE 6.3 step 11 make-up water');
const dc = C.design(R, 0.50);
eq(dc.B, 400, 1, 'WE 6.3 check at 0.50: B'); eq(dc.vta, 663.3, 1, 'WE 6.3 check at 0.50: Vagg'); is(dc.ag, [340.3, 359.5, 391.1, 680.3], 'WE 6.3 check at 0.50: the printed masses of M2'); eq(dc.wgs, 0.255, 3, 'WE 6.3 check w/gs');
eq(C.L1(dc.B - d.B), 87.5, 1, 'WE 6.3 less binder'); eq(C.L1(d.vta - dc.vta), 38.1, 1, 'WE 6.3 freed volume');

// ---- WE 6.4: Design 2 per cubic yard and the 1.5 ft3 trial ----
const tu = C.trialUS(d.lines, 1.5);
is(tu.lb, [368.8, 157.9, 134.8, 202.3, 6.4, 606.5, 640.9, 697.0, 1212.6], 'WE 6.4 lb/yd3'); eq(tu.lbTot, 4027.2, 1, 'WE 6.4 total lb/yd3'); eq(tu.f, 0.05556, 5, 'WE 6.4 factor');
is(tu.trial, [20.49, 8.77, 7.49, 11.24, 0.36, 33.70, 35.61, 38.73, 67.37], 'Table 6.7 trial lb'); eq(tu.tot, 223.76, 2, 'Table 6.7 trial total'); eq(tu.L, 42.5, 1, 'WE 6.4 trial liters');
eq(C.L1(tu.lb[0] + tu.lb[1]), 526.7, 1, 'WE 6.4 binder lb'); eq(C.L1(tu.lb[2] + tu.lb[3]), 337.1, 1, 'WE 6.4 activator lb');
eq(d.vp / 1000 * 27, 7.52, 2, 'WE 6.4 paste ft3'); eq(d.vta / 1000 * 27, 18.94, 2, 'WE 6.4 aggregate ft3'); eq(R.air * 27, 0.54, 2, 'WE 6.4 air ft3');

// ---- WE 6.11: three-mix trial series and the corrected mix ----
const b = C.bracketTrials([[0.45, 47.9], [0.50, 43.2], [0.55, 38.6]], 44.7);
eq(b.dy, 3.2, 1, 'WE 6.11 difference'); eq(b.span, 4.7, 1, 'WE 6.11 span'); eq(b.ab, 0.48, 2, 'WE 6.11 new A/B');
const dn = C.design(P, 0.48);
eq(dn.B, 416.7, 1, 'WE 6.11 B'); eq(dn.wgs, 0.247, 3, 'WE 6.11 w/gs'); eq(dn.vp, 333.4, 1, 'WE 6.11 paste'); eq(dn.vta, 646.6, 1, 'WE 6.11 Vagg');
is(dn.ag, [494.3, 571.1, 337.5, 340.1], 'WE 6.11 aggregates'); eq(dn.aggTot, 1743.0, 1, 'WE 6.11 aggregate total'); eq(C.design(P, 0.5).aggTot, 1763.5, 1, 'WE 6.11 old aggregate total'); eq(dn.sp, 4.2, 1, 'WE 6.11 SP');
eq(C.L1(dn.B - 400), 16.7, 1, 'WE 6.11 more binder'); eq(C.L1(654.2 - dn.vta), 7.6, 1, 'WE 6.11 less aggregate volume');

// ---- WE 6.12: yield of the Design 2 trial per cubic yard ----
const y = C.yieldCheck({ units: 'US', total: 4027.2, uw: 147.0, binder: 526.7, act: 337.1, agg: R.agg });
eq(y.uwDes, 149.2, 1, 'WE 6.12 design unit weight'); eq(y.Y, 27.4, 1, 'WE 6.12 yield'); eq(y.RY, 1.015, 3, 'WE 6.12 relative yield'); eq(y.overPct, 1.5, 1, 'WE 6.12 percent too much');
eq(y.binderAct, 519.0, 1, 'WE 6.12 binder delivered'); eq(y.actAct, 332.2, 1, 'WE 6.12 activator delivered'); is(y.sgTerms, [0.513, 0.542, 0.59, 1.026], 'WE 6.12 share x SG');
eq(y.sgAgg, 2.671, 3, 'WE 6.12 mean SG'); eq(y.cut, 66.7, 1, 'WE 6.12 aggregate to take out'); eq(y.uwOther, 2355, 0, 'WE 6.12 unit weight in kg/m3'); is(y.inTol, true, 'WE 6.12 inside 0.98 to 1.02');

// ---- Table 6.15 and 6.14 ----
is(C.LIB.length, 15, 'Table 6.15 rows'); is(C.LIB.filter(q => q.sc.startsWith('Concrete')).length, 14, 'Table 6.15 concrete rows'); is(C.RULES.length, 7, 'Table 6.14 rows');

if (bad.length) { console.log(bad.join('\n')); console.log('\n' + bad.length + ' of ' + n + ' checks FAIL'); process.exit(1); }
console.log(n + ' checks against the printed values of the book: all pass');
