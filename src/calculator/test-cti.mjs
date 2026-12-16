// Node test for the CTI Mix Design Calculator. Run: node test_calc.mjs
// Loads the single source of truth: the <script id="calc-core"> block of index.html.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', '..', 'site', 'calculator.html'), 'utf8');
const m = /<script id="calc-core">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('calc-core script not found'); process.exit(1); }
const CTI = new Function(m[1] + '; return CTI;')();
// Expected values are the printed numbers of the book (ch06_results.json, ch07_results.json, ch03/ch04 results).
const CASES = [
{
"name": "WE 6.1 f′cr from 22 tests (SI)",
"call": "fcrSI",
"args": [
35,
3.6,
22
],
"exp": {
"k": 1.06,
"ks": 3.82,
"e1": 40.1,
"e2": 40.4,
"fcr": 40.4,
"gov": 2
}
},
{
"name": "WE 6.2 f′cr with records (US, 6000 psi)",
"call": "fcrUS",
"args": [
6000,
520,
30
],
"exp": {
"e1": 6697,
"e2": 6612,
"fcr": 6700
}
},
{
"name": "WE 6.2 no records (US)",
"call": "fcrNoData",
"args": [
6000,
"us"
],
"exp": {
"fcr": 7300
}
},
{
"name": "WE 6.3 ACI mix, SI, non-AE",
"call": "design",
"args": [
{
"units": "si",
"strength": "data",
"fc": 30,
"s": 3.0,
"n": 35,
"slump": "75-100",
"size": 25,
"ae": false,
"FM": 2.91,
"DRUW": 1605,
"RDc": 2.61,
"absc": 1.56,
"RDf": 2.6,
"absf": 1.2
}
],
"exp": {
"fcr": 34.0,
"wc_raw": 0.484,
"wcm": 0.48,
"water": 193,
"air": 1.5,
"cm_raw": 402.1,
"cem": 403,
"bb0_raw": 0.659,
"bb0": 0.66,
"coarse": 1059,
"V": {
"w": 0.193,
"c": 0.1279,
"a": 0.015,
"g": 0.4057,
"sum": 0.7416,
"s": 0.2584
},
"fine": 672,
"total": 2327,
"conv": {
"water": 325,
"cem": 679,
"coarse": 1785,
"fine": 1133,
"total": 3922
},
"coarse_ssd": 1076,
"fine_ssd": 680
}
},
{
"name": "WE 6.4 mass method cross-check",
"call": "design",
"args": [
{
"units": "si",
"strength": "data",
"fc": 30,
"s": 3.0,
"n": 35,
"slump": "75-100",
"size": 25,
"ae": false,
"FM": 2.91,
"DRUW": 1605,
"RDc": 2.61,
"absc": 1.56,
"RDf": 2.6,
"absf": 1.2
}
],
"exp": {
"mass": {
"dens": 2380,
"fine_ssd": 708,
"fine_od": 700,
"diff": 28,
"pct": 4.2
}
}
},
{
"name": "WE 6.5 moisture correction (SI)",
"call": "moisture",
"args": [
{
"mode": "od",
"water": 193,
"cement": 403,
"others": [
{
"name": "Cement",
"mass": 403
}
],
"agg": [
{
"name": "Gravel",
"mass": 1059,
"mc": 0.5,
"abs": 1.56
},
{
"name": "Sand",
"mass": 672,
"mc": 5.0,
"abs": 1.2
}
]
}
],
"exp": {
"rows": [
{
"stock": 1064.3,
"free": -11.2
},
{
"stock": 705.6,
"free": 25.5
}
],
"wb": 178.7,
"total": 2351.6,
"wc_if_skipped": 0.514
}
},
{
"name": "WE 6.8 fly ash and water reducer",
"call": "design",
"args": [
{
"units": "si",
"strength": "data",
"fc": 30,
"s": 3.0,
"n": 35,
"slump": "75-100",
"size": 25,
"ae": false,
"FM": 2.91,
"DRUW": 1605,
"RDc": 2.61,
"absc": 1.56,
"RDf": 2.6,
"absf": 1.2,
"wcm": 0.48,
"scm": {
"pct": 25,
"rd": 2.3,
"red": 0.08
}
}
],
"exp": {
"water": 178,
"cm": 371,
"scmMass": 93,
"cem": 278,
"V": {
"w": 0.178,
"c": 0.0883,
"f": 0.0404,
"a": 0.015,
"g": 0.4057,
"sum": 0.7274,
"s": 0.2726
},
"fine": 709,
"total": 2317,
"paste": 0.3067
}
},
{
"name": "WE 6.9 air-entrained SI mix, F2",
"call": "design",
"args": [
{
"units": "si",
"strength": "data",
"fc": 32,
"s": 2.0,
"n": 40,
"slump": "25-50",
"size": 37.5,
"ae": true,
"airLevel": "severe",
"exposure": "F2",
"FM": 2.6,
"DRUW": 1680,
"RDc": 2.68,
"RDf": 2.62,
"absc": 1,
"absf": 1
}
],
"exp": {
"fcr": 34.7,
"wc_raw": 0.394,
"wcm": 0.39,
"wcmGov": "strength",
"fcMinOk": true,
"water": 148,
"air": 5.5,
"cem": 380,
"bb0": 0.73,
"coarse": 1226,
"V": {
"w": 0.148,
"c": 0.1206,
"a": 0.055,
"g": 0.4575,
"sum": 0.7811,
"s": 0.2189
},
"fine": 574,
"total": 2328
}
},
{
"name": "WE 6.10 US mix, air-entrained, F1",
"call": "design",
"args": [
{
"units": "us",
"strength": "data",
"fc": 3500,
"s": 400,
"n": 20,
"slump": "75-100",
"size": 25,
"ae": true,
"airLevel": "moderate",
"exposure": "F1",
"FM": 2.8,
"DRUW": 100.2,
"RDc": 2.61,
"RDf": 2.6,
"absc": 1.56,
"absf": 1.2
}
],
"exp": {
"fcr": 4080,
"wc_raw": 0.474,
"wcm": 0.47,
"water": 295,
"air": 4.5,
"cem": 628,
"bb0": 0.67,
"coarse": 1813,
"V": {
"w": 4.73,
"c": 3.19,
"a": 1.22,
"g": 11.13,
"sum": 20.27,
"s": 6.73
},
"fine": 1092,
"total": 3828,
"conv": {
"water": 175,
"cem": 373,
"coarse": 1076,
"fine": 648,
"total": 2272
}
}
},
{
"name": "WE 6.10 moisture (US, stock to 1 lb)",
"call": "moisture",
"args": [
{
"mode": "od",
"stockDp": 0,
"water": 295,
"agg": [
{
"name": "Gravel",
"mass": 1813,
"mc": 0.5,
"abs": 1.56
},
{
"name": "Sand",
"mass": 1092,
"mc": 5.0,
"abs": 1.2
}
]
}
],
"exp": {
"rows": [
{
"stock": 1822,
"free": -19.2
},
{
"stock": 1147,
"free": 41.5
}
],
"wb": 272.7
}
},
{
"name": "WE 4.3 moisture correction from SSD masses",
"call": "moisture",
"args": [
{
"mode": "ssd",
"water": 180.0,
"agg": [
{
"name": "Gravel",
"mass": 1050,
"mc": 0.5,
"abs": 1.56
},
{
"name": "Sand",
"mass": 750,
"mc": 5.0,
"abs": 1.2
}
]
}
],
"exp": {
"rows": [
{
"od": 1033.87,
"stock": 1039.0,
"free": -11.0
},
{
"od": 741.11,
"stock": 778.2,
"free": 28.2
}
],
"wb": 162.8,
"netExtra": 17.2
}
},
{
"name": "Problem 6.15 full SI design with moisture",
"call": "design",
"args": [
{
"units": "si",
"strength": "data",
"fc": 25,
"s": 2.4,
"n": 28,
"slump": "75-100",
"size": 19,
"ae": false,
"FM": 2.7,
"DRUW": 1600,
"RDc": 2.65,
"RDf": 2.62,
"absc": 0.8,
"absf": 1.2
}
],
"exp": {
"fcr": 28.2,
"wc_raw": 0.565,
"wcm": 0.56,
"water": 205,
"air": 2.0,
"cem": 367,
"bb0": 0.63,
"coarse": 1008,
"V": {
"w": 0.205,
"c": 0.1165,
"a": 0.02,
"g": 0.3804,
"sum": 0.7219,
"s": 0.2781
},
"fine": 729,
"total": 2309
}
},
{
"name": "Problem 6.15 moisture",
"call": "moisture",
"args": [
{
"mode": "od",
"stockDp": 0,
"water": 205,
"agg": [
{
"name": "Gravel",
"mass": 1008,
"mc": 1.0,
"abs": 0.8
},
{
"name": "Sand",
"mass": 729,
"mc": 4.0,
"abs": 1.2
}
]
}
],
"exp": {
"rows": [
{
"stock": 1018,
"free": 2.0
},
{
"stock": 758,
"free": 20.4
}
],
"wb": 182.6
}
},
{
"name": "WE 7.1 EN 206 limiting values (XC4, XD3, XF2, C25/30)",
"call": "enLimits",
"args": [
[
"XC4",
"XD3",
"XF2"
],
"C25/30"
],
"exp": {
"wc": 0.45,
"cmin": 320,
"cmin_us": 539,
"cls_gov": "C35/45",
"fc_cube": 45,
"air": 4.0
}
},
{
"name": "WE 7.2 k-value check (fly ash, XS1 limits)",
"call": "kvalue",
"args": [
280,
100,
150,
{
"cmin": 300,
"wcmax": 0.5
}
],
"exp": {
"fmax": 92.4,
"fcount": 92.4,
"eq": 317.0,
"wb": 0.47,
"naive": 0.39,
"red": 40,
"c_low": 260
}
},
{
"name": "WE 3.4 k-value (Chapter 3)",
"call": "kvalue",
"args": [
280,
110,
165
],
"exp": {
"fcount": 92.4,
"excess": 17.6,
"eq": 317.0,
"ratio": 0.521
}
},
{
"name": "WE 7.3 BRE mix, C25/30 XC3, 20 mm uncrushed",
"call": "bre",
"args": [
{
"fc": 30,
"s": 8,
"k": 1.64,
"cem": "42.5",
"agg": "uncrushed",
"dmax": 20,
"band": "60-180",
"wcmax": 0.6,
"cmin": 280,
"rd": 2.6,
"p600": 60
}
],
"exp": {
"M": 13,
"fm": 43,
"f05": 42,
"wc_s": 0.49,
"wc": 0.49,
"gov": "strength",
"W": 195,
"C": 398,
"D": 2350,
"TA": 1757,
"sp": 35,
"FA": 615,
"CA": 1142,
"CAs": [
381,
761
],
"final": {
"C": 400,
"W": 195,
"FA": 615,
"CAs": [
380,
760
],
"sum": 2350
},
"final_us": {
"C": 674,
"W": 329,
"FA": 1037,
"CAs": [
641,
1281
],
"sum": 3962
},
"wc_final": 0.49
}
},
{
"name": "WE 7.4 BRE mix, C35/45 XS1, 40 mm crushed + uncrushed sand",
"call": "bre",
"args": [
{
"fc": 45,
"s": 5.5,
"k": 1.64,
"cem": "52.5",
"agg": "mixed",
"dmax": 40,
"band": "30-60",
"wcmax": 0.5,
"cmin": 300,
"rd": 2.65,
"p600": 40
}
],
"exp": {
"M": 9,
"fm": 54,
"f05": 55,
"wc_s": 0.51,
"wc": 0.5,
"gov": "durability",
"W": 170,
"C": 340,
"D": 2420,
"TA": 1910,
"sp": 34,
"FA": 649,
"CA": 1261,
"CAs": [
229,
344,
688
],
"final": {
"C": 340,
"W": 170,
"FA": 650,
"CAs": [
230,
345,
690
],
"sum": 2425
},
"final_us": {
"C": 573,
"W": 287,
"FA": 1096,
"CAs": [
388,
582,
1163
],
"sum": 4089
},
"wc_final": 0.5,
"Wf": 160,
"Wc": 190
}
},
{
"name": "WE 7.5 BRE mix with 30 % fly ash",
"call": "breFA",
"args": [
{
"fc": 37,
"s": 8,
"k": 1.64,
"pct": 30,
"dmax": 20,
"band": "30-60",
"rd": 2.6,
"p600": 60,
"wcmax": 0.55,
"cmin": 280
}
],
"exp": {
"M": 13,
"fm": 50,
"f05": 42,
"r": 0.44,
"W0": 180,
"dW": 20,
"W": 160,
"Wr": 363.6,
"den": 79,
"C": 322,
"F": 138,
"CF": 460,
"wcf": 0.35,
"fcount": 106.3,
"eqEN": 364.5,
"wbEN": 0.44,
"red": 32,
"c_low": 248,
"D": 2395,
"TA": 1775,
"sp": 30,
"FA": 533,
"CA": 1242,
"CAs": [
414,
828
],
"final": {
"C": 320,
"F": 140,
"W": 160,
"FA": 535,
"CAs": [
415,
830
],
"sum": 2400
},
"final_us": {
"C": 539,
"F": 236,
"W": 270,
"FA": 902,
"CAs": [
700,
1399
]
},
"wcm_us": 0.35
}
},
{
"name": "WE 7.6 US moisture correction, 8 yd3 load",
"call": "moisture",
"args": [
{
"mode": "ssd_simple",
"volume": 8,
"water": 329,
"others": [
{
"name": "Cement",
"mass": 674
}
],
"agg": [
{
"name": "Sand",
"mass": 1037,
"mc": 4.0,
"abs": 1.0
},
{
"name": "CA1",
"mass": 641,
"mc": 0.5,
"abs": 1.5
},
{
"name": "CA2",
"mass": 1281,
"mc": 0.5,
"abs": 1.5
}
]
}
],
"exp": {
"rows": [
{
"stock": 1068
},
{
"stock": 635
},
{
"stock": 1268
}
],
"wb": 317,
"batch": {
"water": 2536,
"others": [
{
"mass": 5392
}
],
"agg": [
{
"mass": 8544
},
{
"mass": 5080
},
{
"mass": 10144
}
]
}
}
},
{
"name": "WE 7.7 initial conformity (C30/37)",
"call": "conformInitial",
"args": [
37,
[
43.5,
41.0,
39.5
]
],
"exp": {
"mean": 41.3,
"crit_m": 41,
"crit_i": 33,
"ok_m": true,
"ok_i": true
}
},
{
"name": "WE 7.8 continuous conformity (C25/30, 15 results)",
"call": "conformContinuous",
"args": [
30,
[
36.5,
41.0,
33.5,
38.0,
35.5,
40.5,
31.0,
37.5,
39.0,
34.5,
42.0,
36.0,
33.0,
38.5,
35.0
],
4.0
],
"exp": {
"n": 15,
"sum": 551.5,
"mean": 36.8,
"lo": 2.52,
"hi": 5.48,
"s_ok": true,
"crit_m": 35.9,
"ok_m": true,
"crit_i": 26,
"ok_i": true,
"M": 5.9,
"s": 3.14
}
},
{
"name": "Problem 7.5 k-value check",
"call": "kvalue",
"args": [
300,
120,
165,
{
"cmin": 300,
"wcmax": 0.5
}
],
"exp": {
"fmax": 99.0,
"eq": 339.6,
"wb": 0.49,
"naive": 0.39,
"ok_wc": true,
"ok_c": true
}
},
{
"name": "Problem 7.6 BRE mix, CEM 52.5 crushed",
"call": "bre",
"args": [
{
"fc": 37,
"s": 6,
"k": 1.64,
"cem": "52.5",
"agg": "crushed",
"dmax": 20,
"band": "30-60",
"wcmax": 0.6,
"cmin": 300,
"rd": 2.7,
"p600": 60
}
],
"exp": {
"M": 10,
"fm": 47,
"f05": 55,
"wc_s": 0.55,
"wc": 0.55,
"gov": "strength",
"W": 210,
"C": 382,
"D": 2395,
"TA": 1803,
"sp": 33,
"FA": 595,
"CA": 1208,
"CAs": [
403,
805
],
"final": {
"C": 380,
"W": 210,
"FA": 595,
"CAs": [
405,
805
],
"sum": 2395
}
}
},
{
"name": "Problem 7.12 fly ash design",
"call": "breFA",
"args": [
{
"fc": 30,
"s": 6,
"k": 1.64,
"pct": 20,
"dmax": 20,
"band": "30-60",
"rd": 2.6,
"p600": 60,
"wcmax": 0.6,
"cmin": 280
}
],
"exp": {
"W": 170,
"Wr": 326.9,
"C": 304,
"F": 76,
"eqEN": 334.4,
"wbEN": 0.51,
"ok_wc": true,
"ok_c": true,
"ok_red": true,
"D": 2385,
"TA": 1835,
"sp": 31,
"FA": 569,
"CA": 1266,
"CAs": [
422,
844
],
"final": {
"C": 305,
"F": 75,
"W": 170,
"FA": 570,
"CAs": [
420,
845
],
"sum": 2385
}
}
},
{
"name": "Problem 7.13 BRE marine pile mix (XS3)",
"call": "bre",
"args": [
{
"fc": 45,
"s": 5,
"k": 1.64,
"cem": "52.5",
"agg": "crushed",
"dmax": 20,
"band": "30-60",
"wcmax": 0.45,
"cmin": 340,
"rd": 2.7,
"p600": 60
}
],
"exp": {
"M": 8,
"fm": 53,
"f05": 55,
"wc_s": 0.51,
"wc": 0.45,
"gov": "durability",
"W": 210,
"C": 467,
"D": 2395,
"TA": 1718,
"sp": 31,
"FA": 533,
"CA": 1185,
"CAs": [
395,
790
],
"final": {
"C": 465,
"W": 210,
"FA": 535,
"CAs": [
395,
790
],
"sum": 2395
}
}
}
];
let bad = 0, n = 0;
function cmp(path, got, exp) {
  if (exp !== null && typeof exp === 'object') {
    if (got == null || typeof got !== 'object') { bad++; console.log('  MISMATCH ' + path + ': expected object, got ' + got); return; }
    if (Array.isArray(exp)) { if (!Array.isArray(got) || got.length !== exp.length) { bad++; console.log('  MISMATCH ' + path + ': array length'); return; } }
    for (const k of Object.keys(exp)) cmp(path + '.' + k, got[k], exp[k]);
    return;
  }
  n++;
  const ok = typeof exp === 'number' ? Math.abs(got - exp) < 1e-9 : got === exp;
  if (!ok) { bad++; console.log('  MISMATCH ' + path + ': expected ' + exp + ', got ' + got); }
}
// Section 6.4: Worked Example 6.6 (adjusting a 25 L trial batch) and Worked Example 6.7 (three-point curve)
CASES.push({ name: 'WE 6.6 trial batch adjustment', call: 'trialAdjust', args: [{ volL: 25, M: 10.08 + 4.47 + 26.61 + 17.64, dens: 2385, water: 193, slump: 50, slumpTarget: 90, air: 1.2, wcm: 0.48, rdCem: 3.15, gravel: 1059, RDc: 2.61, RDf: 2.60 }],
  exp: { M: 58.80, Y: 0.02465, YL: 24.7, RY: 0.986, wBatch: 4.825, wMade: 195, dWs: 10, water: 205, cem: 428, Vw: 0.205, Vc: 0.1359, Va: 0.012, Vg: 0.4057, Vs: 0.2414, sand: 628 } });
CASES.push({ name: 'WE 6.7 three-point curve', call: 'threePoint', args: [[[0.42, 44.0], [0.48, 37.5], [0.54, 31.5]], 34.0, 205], exp: { ok: true, x1: 0.48, y1: 37.5, x2: 0.54, y2: 31.5, raw: 0.515, wcm: 0.51, cem: 402 } });
let cases = 0;
for (const c of CASES) {
  const before = bad; cases++;
  try { cmp(c.name, CTI[c.call](...c.args), c.exp); } catch (e) { bad++; console.log('  ERROR ' + c.name + ': ' + e.message); }
  console.log((bad === before ? 'PASS ' : 'FAIL ') + c.name);
}
// Extra behaviour checks
function expectThrow(label, f) { cases++; try { f(); bad++; console.log('FAIL ' + label); } catch (e) { console.log('PASS ' + label); } }
expectThrow('fewer than 15 tests is refused', () => CTI.fcrSI(30, 3, 12));
expectThrow('f′cr outside Table 6.6 is refused', () => CTI.design({ units: 'si', strength: 'data', fc: 50, s: 3, n: 35, slump: '75-100', size: 25, ae: false, FM: 2.9, DRUW: 1600, RDc: 2.6, RDf: 2.6, absc: 1, absf: 1 }));
expectThrow('fineness modulus outside 2.40 to 3.00 is refused', () => CTI.bb0(25, 3.2));
console.log('\n' + cases + ' cases, ' + n + ' values compared, ' + bad + ' failures');
process.exit(bad ? 1 : 0);
