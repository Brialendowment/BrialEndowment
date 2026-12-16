// test-cti2.mjs: the Concrete Technology Illustrated Volume 2 tools against the printed book values.
// Loads the core from the built page (site/calculator.html, <script id="calc-core-cti2">). Run: node src/calculator/test-cti2.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = fs.readFileSync(path.join(root, 'site', 'calculator.html'), 'utf8');
const m = /<script id="calc-core-cti2">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('calc-core-cti2 not found in site/calculator.html'); process.exit(1); }
const C = new Function(m[1] + '; return CTI2;')();
let n = 0; const bad = [];
const eq = (got, exp, d, what) => { n++; const g = C.rh(got, d); if (!(Math.abs(g - exp) < 1e-9)) bad.push(what + ': got ' + g + ' (' + got + '), book ' + exp); };
const is = (got, exp, what) => { n++; if (JSON.stringify(got) !== JSON.stringify(exp)) bad.push(what + ': got ' + JSON.stringify(got) + ', book ' + JSON.stringify(exp)); };

// WE 12.1: EN shrinkage of a 200 mm slab drying from the top face
let s = C.shrinkEN({ Ac: 200 * 1000, u: 1000, fck: 30, fcm: 38, RH: 50, ts: 7, t: 365, L: 12.0 });
eq(s.h0, 400, 0, 'WE 12.1 h0'); eq(s.kh, 0.725, 3, 'WE 12.1 kh'); eq(s.bRH, 1.356, 3, 'WE 12.1 beta RH'); eq(s.e0, 482, 0, 'WE 12.1 basic drying strain');
eq(s.dt, 358, 0, 'WE 12.1 t - ts'); eq(s.bds, 0.528, 3, 'WE 12.1 beta ds'); eq(s.ecd, 185, 0, 'WE 12.1 drying strain'); eq(s.ecaInf, 50, 0, 'WE 12.1 final autogenous');
eq(s.bas, 0.978, 3, 'WE 12.1 beta as'); eq(s.eca, 49, 0, 'WE 12.1 autogenous'); eq(s.ecs, 234, 0, 'WE 12.1 total'); eq(s.dL, 2.8, 1, 'WE 12.1 bay shortening, mm');
eq(s.dLin, 0.11, 2, 'WE 12.1 bay shortening, in.'); eq(s.ecdInf, 349, 0, 'WE 12.1 final drying'); eq(s.ecsInf, 399, 0, 'WE 12.1 final total'); eq(s.frac, 0.59, 2, 'WE 12.1 share reached');
// WE 12.2: ACI time functions, 600 microstrain ultimate, 80 ft slab
let a = C.shrinkACI(600, 28, 960); eq(a.f, 0.44, 2, 'WE 12.2 f(28)'); eq(a.e, 264, 0, 'WE 12.2 strain 28 d'); eq(a.d, 0.25, 2, 'WE 12.2 shortening 28 d');
a = C.shrinkACI(600, 90, 960); eq(a.f, 0.72, 2, 'WE 12.2 f(90)'); eq(a.e, 432, 0, 'WE 12.2 strain 90 d');
a = C.shrinkACI(600, 365, 960); eq(a.f, 0.91, 2, 'WE 12.2 f(365)'); eq(a.e, 546, 0, 'WE 12.2 strain 365 d'); eq(a.d, 0.52, 2, 'WE 12.2 shortening 365 d');
a = C.shrinkACI(600, 365, 960, true); eq(a.f, 0.87, 2, 'WE 12.2 steam f(365)'); eq(a.e, 522, 0, 'WE 12.2 steam strain 365 d');
// WE 12.3: creep of a 400 mm column, 8 MPa from 28 d, 50 years
const c = C.creepEN({ Ac: 160000, u: 1600, fck: 25, fcm: 33, RH: 50, t0: 28, days: 50 * 365, sig: 8.0, L: 3.5 });
eq(c.h0, 200, 0, 'WE 12.3 h0'); eq(c.cbrt, 5.848, 3, 'WE 12.3 cube root'); eq(c.den, 0.585, 3, 'WE 12.3 denominator'); eq(c.fr, 0.855, 3, 'WE 12.3 fraction');
eq(c.phiRH, 1.855, 3, 'WE 12.3 phi RH'); eq(c.bf, 2.925, 3, 'WE 12.3 beta fcm'); eq(c.bt, 0.488, 3, 'WE 12.3 beta t0'); eq(c.phi0, 2.65, 2, 'WE 12.3 phi0');
eq(c.bH, 550, 0, 'WE 12.3 beta H'); eq(c.bc, 0.99, 2, 'WE 12.3 beta c at 50 years'); eq(c.phi, 2.62, 2, 'WE 12.3 phi at 50 years'); eq(c.Ecm, 31.5, 1, 'WE 12.3 Ecm');
eq(c.eel, 254, 0, 'WE 12.3 elastic strain'); eq(c.Eeff, 8.7, 1, 'WE 12.3 effective modulus'); eq(c.etot, 920, 0, 'WE 12.3 total strain'); eq(c.ecr, 666, 0, 'WE 12.3 creep strain');
eq(c.dLel, 0.9, 1, 'WE 12.3 elastic shortening'); eq(c.dLtot, 3.2, 1, 'WE 12.3 total shortening'); eq(c.ratio, 3.6, 1, 'WE 12.3 ratio'); eq(c.half, 12.5, 1, 'WE 12.3 linear creep limit'); is(c.linear, true, 'WE 12.3 within 0.45 fck');

// WE 13.2 and 13.3: yield, relative yield and gravimetric air (SI)
const mix = [{ name: 'cement', m: 360, rd: 3.15 }, { name: 'water', m: 165, rd: 1.00 }, { name: 'coarse', m: 1040, rd: 2.68 }, { name: 'fine', m: 770, rd: 2.62 }];
let f = C.fresh({ units: 'SI', mix, Vm: 0.00708, empty: 3.50, full: 19.84, order: 8.0 });
is(f.V, [0.1143, 0.165, 0.3881, 0.2939], 'WE 13.3 absolute volumes'); eq(f.M, 2335, 0, 'WE 13.3 mass'); eq(f.Vs, 0.9613, 4, 'WE 13.3 volume sum'); eq(f.T, 2429, 0, 'WE 13.3 air-free density');
eq(f.airDesign, 3.9, 1, 'WE 13.3 design air'); eq(f.net, 16.34, 2, 'WE 13.2 net mass'); eq(f.D, 2308, 0, 'WE 13.2 density'); eq(f.W, 18680, 0, 'WE 13.2 batch mass');
eq(f.Y, 8.09, 2, 'WE 13.2 yield'); eq(f.RY, 1.01, 2, 'WE 13.2 relative yield'); eq(f.A, 5.0, 1, 'WE 13.3 gravimetric air'); eq(f.short, 0.09, 2, 'WE 13.2 over order'); eq(f.Dother, 144.1, 1, 'WE 13.2 density, lb/ft3');
// WE 13.4: C138 in US units
f = C.fresh({ units: 'US', mix: [{ m: 564, rd: 3.15 }, { m: 270, rd: 1.00 }, { m: 1790, rd: 2.66 }, { m: 1210, rd: 2.62 }], Vm: 0.250, empty: 8.15, full: 44.25, order: 10.0 });
is(f.V, [2.869, 4.327, 10.784, 7.401], 'WE 13.4 absolute volumes'); eq(f.M, 3834, 0, 'WE 13.4 mass'); eq(f.Vs, 25.381, 3, 'WE 13.4 volume sum'); eq(f.T, 151.1, 1, 'WE 13.4 air-free density');
eq(f.net, 36.10, 2, 'WE 13.4 net'); eq(f.D, 144.4, 1, 'WE 13.4 density'); eq(f.W, 38340, 0, 'WE 13.4 batch'); eq(f.Y, 9.83, 2, 'WE 13.4 yield'); eq(f.RY, 0.98, 2, 'WE 13.4 relative yield');
eq(f.A, 4.4, 1, 'WE 13.4 air'); eq(f.Dother, 2313, 0, 'WE 13.4 density, kg/m3');
// WE 13.5: EN 12350-6
const e = C.freshEN({ mw: 7.982, empty: 4.36, full: 23.12, design: 2380, cubes: 6, cube: 0.150, waste: 10 });
eq(e.V, 7.996, 3, 'WE 13.5 container volume, L'); eq(e.net, 18.76, 2, 'WE 13.5 net'); eq(e.D, 2346, 0, 'WE 13.5 density'); eq(e.diff, 34, 0, 'WE 13.5 below design'); eq(e.diffPct, 1.4, 1, 'WE 13.5 percent');
eq(e.vn, 0.02228, 5, 'WE 13.5 volume needed'); eq(e.mneed, 52.3, 1, 'WE 13.5 mass needed'); eq(e.mcube, 7.92, 2, 'WE 13.5 cube mass');
// WE 13.6: C231 aggregate correction
const g = C.airC231({ S: 0.0070, B: 1.0, Fb: 770, Cb: 1040, A1: 5.5, G: 0.3 }); eq(g.Fs, 5.39, 2, 'WE 13.6 fine'); eq(g.Cs, 7.28, 2, 'WE 13.6 coarse'); eq(g.A, 5.2, 1, 'WE 13.6 air');

// WE 14.5: maturity of a slab, SI, curve 9.0 MPa at 300 and 20.0 MPa at 1000 C h, then 22 C
let mt = C.maturity({ seg: [[6, 12], [6, 24], [12, 30], [12, 18]], T0: 0, Tref: 20, curve: [[300, 9.0], [1000, 20.0]], target: 20.0, Tnext: 22 });
is(mt.terms.map(t => t.m), [72, 144, 360, 216], 'WE 14.5 terms'); eq(mt.M, 792, 0, 'WE 14.5 M'); eq(mt.te, 39.6, 1, 'WE 14.5 equivalent age');
eq(mt.l1, 2.477, 3, 'WE 14.5 log 300'); eq(mt.lM, 2.899, 3, 'WE 14.5 log M'); eq(mt.b, 21.0, 1, 'WE 14.5 b'); eq(mt.a, -43.0, 1, 'WE 14.5 a'); eq(mt.S, 17.9, 1, 'WE 14.5 strength');
eq(mt.Mt, 1000, 0, 'WE 14.5 M for 20 MPa'); eq(mt.rem, 208, 0, 'WE 14.5 remaining'); eq(mt.h, 9.5, 1, 'WE 14.5 hours at 22 C');
// WE 14.6: maturity in US units, stripping at 2000 F h, then 60 F
mt = C.maturity({ seg: [[8, 55], [8, 75], [16, 85], [12, 65]], T0: 32, Tref: 68, Mtarget: 2000, Tnext: 60 });
is(mt.terms.map(t => t.m), [184, 344, 848, 396], 'WE 14.6 terms'); eq(mt.M, 1772, 0, 'WE 14.6 M'); eq(mt.te, 49.2, 1, 'WE 14.6 equivalent age'); eq(mt.rem, 228, 0, 'WE 14.6 remaining');
eq(mt.rate, 28, 0, 'WE 14.6 rate'); eq(mt.h, 8.1, 1, 'WE 14.6 hours'); eq(mt.tot, 52.1, 1, 'WE 14.6 total'); eq(mt.M / 1.8, 984, 0, 'WE 14.6 in C h');

// WE 16.2: carbonation coefficient and time to reach the cover
const k = C.carbonation(14.0, 20, 25); eq(k.sqt, 4.47, 2, 'WE 16.2 sqrt t'); eq(k.K, 3.13, 2, 'WE 16.2 K'); eq(k.tc, 63.8, 1, 'WE 16.2 time to the cover'); eq(k.rem, 43.8, 1, 'WE 16.2 remaining'); eq(k.x100, 31.3, 1, 'WE 16.2 depth at 100 years');
// WE 16.3: initiation time, 60 mm cover, D = 1e-12 m2/s
const it = C.initTime({ C0: 0.05, Cs: 3.00, Cc: 0.40, D: 1.0e-12, x: 60 });
eq(it.D, 31.6, 1, 'WE 16.3 D, mm2/yr'); eq(it.rhs, 0.1186, 4, 'WE 16.3 ratio'); eq(it.erf, 0.8814, 4, 'WE 16.3 erf'); eq(it.z, 1.10, 2, 'WE 16.3 z'); eq(it.z2, 1.21, 4, 'WE 16.3 z squared');
eq(it.den, 152.9, 1, 'WE 16.3 4 D z2'); eq(it.t, 23.5, 1, 'WE 16.3 initiation, years');
// WE 16.4: cover for 75 years, US units
const cf = C.coverFor({ units: 'US', C0: 0.02, Cs: 2.50, Cc: 0.40, D: 0.020, T: 75, tol: 0.5 });
eq(cf.rhs, 0.1532, 4, 'WE 16.4 ratio'); eq(cf.erf, 0.8468, 4, 'WE 16.4 erf'); eq(cf.z, 1.01, 2, 'WE 16.4 z'); eq(cf.DT, 1.5, 3, 'WE 16.4 DT'); eq(cf.sq, 1.2247, 4, 'WE 16.4 sqrt DT');
eq(cf.x, 2.47, 2, 'WE 16.4 cover, in.'); eq(cf.spec, 2.97, 2, 'WE 16.4 with tolerance'); eq(cf.specR, 3.0, 2, 'WE 16.4 specified'); eq(cf.xOther, 63, 0, 'WE 16.4 cover, mm'); eq(cf.specOther, 76, 0, 'WE 16.4 specified, mm');

if (bad.length) { console.log(bad.join('\n')); console.log('\n' + bad.length + ' of ' + n + ' checks FAIL'); process.exit(1); }
console.log(n + ' checks against the printed values of the book: all pass');
