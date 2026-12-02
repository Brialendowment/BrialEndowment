// Node test for the Geopolymer Activator and Mix Calculator. Run: node test_calc.mjs  (Node 18 or later)
// Loads the single source of truth: the <script id="calc-core"> block of index.html (one plain object, GPC).
// Expected values are the printed numbers of the book (p9_ch02, 03, 04, 07 and 11 results written by the chapter verify scripts).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', '..', 'site', 'calculator.html'), 'utf8');
const m = /<script id="calc-core-gpc">([\s\S]*?)<\/script>/.exec(html);
if (!m) { console.error('calc-core script not found'); process.exit(1); }
const GPC = new Function(m[1] + '; return GPC;')();
const CASES = [
{
"name":"WE 4.1 Na+ 10 % of 450 g to NaOH, 99.09 %",
"call":"naohFromNa",
"args":[
450,
10,
99.09
],
"exp":{
"na":45.0,
"pure":78.3,
"weigh":79.0,
"na2o":60.7,
"na2oPct":13.5
},
"ref":"Ch 4"
},
{
"name":"WE 4.1 back-check: 80 g NaOH in 450 g binder",
"call":"naFromNaOH",
"args":[
80,
450
],
"exp":{
"na":45.98,
"pct":10.2
},
"ref":"Ch 4"
},
{
"name":"Problem 4.5 Na+ 8 % of 450 g, flakes 98.4 %",
"call":"naohFromNa",
"args":[
450,
8,
98.4
],
"exp":{
"na":36.0,
"pure":62.6,
"weigh":63.6,
"na2oPct":10.8
},
"ref":"Ch 4"
},
{
"name":"Problem 4.6 (US) Na+ 10 % of 2,000 lb",
"call":"naohFromNa",
"args":[
2000,
10,
99.09
],
"exp":{
"na":200.0,
"pure":348.0,
"weigh":351.2
},
"ref":"Ch 4"
},
{
"name":"Dose table 6 % of 450 g",
"call":"naohFromNa",
"args":[
450,
6,
99.09
],
"exp":{
"na":27.0,
"pure":47.0,
"na2oPct":8.1,
"mol":1.17
},
"ref":"Ch 4 dose table"
},
{
"name":"Dose table 8 % of 450 g",
"call":"naohFromNa",
"args":[
450,
8,
99.09
],
"exp":{
"na":36.0,
"pure":62.6,
"na2oPct":10.8,
"mol":1.57
},
"ref":"Ch 4 dose table"
},
{
"name":"Dose table 10 % of 450 g",
"call":"naohFromNa",
"args":[
450,
10,
99.09
],
"exp":{
"na":45.0,
"pure":78.3,
"na2oPct":13.5,
"mol":1.96
},
"ref":"Ch 4 dose table"
},
{
"name":"Dose table 12 % of 450 g",
"call":"naohFromNa",
"args":[
450,
12,
99.09
],
"exp":{
"na":54.0,
"pure":94.0,
"na2oPct":16.2,
"mol":2.35
},
"ref":"Ch 4 dose table"
},
{
"name":"WE 4.3 1 L of 10 M NaOH, flakes 98.4 %, heat",
"call":"molarity",
"args":[
10,
98.4,
1
],
"exp":{
"pure":400.0,
"weigh":406.5,
"dH":39.0,
"Q":390.0,
"QBtu":370,
"Qdil":445.0
},
"ref":"Ch 4"
},
{
"name":"WE 4.3 Lab study 1: 80 g NaOH in 140 g water",
"call":"heatMix",
"args":[
80,
140
],
"exp":{
"mol":2.0,
"n":3.88,
"cal":203.1,
"Q":68.0,
"QBtu":64,
"Qdil":89.0,
"pct":36.0,
"molal":14.3
},
"ref":"Ch 4"
},
{
"name":"WE 4.5 one-part metasilicate, 10 % Na+, 450 g, 300 g water",
"call":"metasilicate",
"args":[
450,
10,
300
],
"exp":{
"frac":0.3767,
"na":45.0,
"ms":119.5,
"si":58.8,
"frac5":0.2167,
"penta":207.7,
"pw":88.2,
"wnew":211.8,
"wb":0.67
},
"ref":"Ch 4"
},
{
"name":"WE 4.5 one-part metasilicate, 8 % Na+",
"call":"metasilicate",
"args":[
450,
8,
300
],
"exp":{
"na":36.0,
"ms":95.6
},
"ref":"Ch 4"
},
{
"name":"WE 4.2 grade N to Ms 2.0, 150 g",
"call":"blendMs",
"args":[
28.7,
8.9,
2.0,
99.09,
150
],
"exp":{
"sm":0.4777,
"nm":0.1436,
"ms":3.33,
"need":0.2389,
"add":0.0953,
"pure":7.62,
"weigh":7.69,
"water":1.72,
"perBatch":11.5
},
"ref":"Ch 4"
},
{
"name":"Blend table, grade N to Ms 2.5",
"call":"blendMs",
"args":[
28.7,
8.9,
2.5,
99.09,
0
],
"exp":{
"add":0.0475,
"weighDirect":3.83,
"water":0.86,
"naPct":8.5
},
"ref":"Ch 4 blend table"
},
{
"name":"Blend table, grade N to Ms 1.0",
"call":"blendMs",
"args":[
28.7,
8.9,
1.0,
99.09,
0
],
"exp":{
"add":0.3341,
"weighDirect":26.97,
"water":6.02,
"naPct":17.3
},
"ref":"Ch 4 blend table"
},
{
"name":"Problem 4.9 grade N to Ms 2.2, 200 g",
"call":"blendMs",
"args":[
28.7,
8.9,
2.2,
99.09,
200
],
"exp":{
"need":0.2171,
"add":0.0735,
"pure":5.88,
"weigh":5.93,
"perBatch":11.9
},
"ref":"Ch 4"
},
{
"name":"Table 4.1 ten silicate grades: Ms, solids, water",
"call":"pqTable",
"args":[],
"exp":[
{
"Ms":3.33,
"solids":37.6,
"water":62.4
},
{
"Ms":3.32,
"solids":36.3,
"water":63.7
},
{
"Ms":3.33,
"solids":38.7,
"water":61.3
},
{
"Ms":2.97,
"solids":42.7,
"water":57.3
},
{
"Ms":2.66,
"solids":44.6,
"water":55.4
},
{
"Ms":2.58,
"solids":37.1,
"water":62.9
},
{
"Ms":2.47,
"solids":47.1,
"water":52.9
},
{
"Ms":2.06,
"solids":44.1,
"water":55.9
},
{
"Ms":1.65,
"solids":42.6,
"water":57.4
},
{
"Ms":3.36,
"solids":39.2,
"water":60.8
}
],
"ref":"Ch 4"
},
{
"name":"WE 4.4 (US) water to solids and Ms, 100 lb fly ash",
"call":"waterSolids",
"args":[
{
"binder":100,
"sil":40,
"naoh":6,
"wadd":20,
"si":28.7,
"na":8.9,
"pur":99.09
}
],
"exp":{
"solFrac":0.376,
"silS":15.0,
"silW":25.0,
"W":45.0,
"S":121.0,
"ws":0.37,
"ls":0.66,
"naive":0.2,
"siMass":11.48,
"naSil":3.56,
"naNaOH":4.61,
"naTot":8.17,
"Ms":1.45,
"na2oPct":8.2
},
"ref":"Ch 4"
},
{
"name":"WE 7.1 NaOH for 10 % Na+, 450 g, flakes 97 %",
"call":"naohFromNa",
"args":[
450,
10,
97
],
"exp":{
"na":45.0,
"pure":78.3,
"weigh":80.7,
"na2oPct":13.5
},
"ref":"Ch 7, Table 7.12"
},
{
"name":"WE 7.1 water to solids, NaOH route (150 g water)",
"call":"waterSolids",
"args":[
{
"binder":450,
"sil":0,
"naoh":80.7,
"wadd":150,
"si":28.7,
"na":8.9,
"pur":97
}
],
"exp":{
"S":530.7,
"ws":0.28
},
"ref":"Ch 7"
},
{
"name":"WE 7.2 silicate route, 450 g, L/F 0.35, R 2.5, 8 M, grade D",
"call":"liquidBatch",
"args":[
450,
0.35,
2.5,
8,
{
"si":29.4,
"na":14.7
},
97
],
"exp":{
"L":157.5,
"nsol":45.0,
"sil":112.5,
"silParts":{
"SiO2":33.1,
"Na2O":16.5,
"solids":49.6,
"water":62.9
},
"naohParts":{
"solids":11.8,
"water":33.2
},
"na2oN":9.1,
"na2o":25.6,
"naPct":4.2,
"na2oPct":5.7,
"na":19.0,
"Ms":1.33,
"W":96.1,
"S":511.4,
"ws":0.19,
"flakes":12.2,
"solWater":32.8
},
"ref":"Ch 7, Table 7.12"
},
{
"name":"WE 7.6 Method C per m3, 2,400 kg/m3, 77 %, L/F 0.35",
"call":"liquidM3",
"args":[
2400,
0.77,
0.35,
2.5,
8,
{
"si":29.4,
"na":14.7
},
97
],
"exp":{
"agg":1848.0,
"FL":552.0,
"FA":409.0,
"L":143.0,
"nsol":41.0,
"sil":102.0,
"silParts":{
"SiO2":30.0,
"Na2O":15.0,
"solids":45.0,
"water":57.0
},
"naohParts":{
"solids":10.7,
"water":30.3
},
"na2oN":8.3,
"na2o":23.3,
"naPct":4.2,
"Ms":1.33,
"W":87.3,
"S":464.7,
"ws":0.19,
"flakes":11.0,
"solWater":30.0
},
"ref":"Ch 7, Table 7.12"
},
{
"name":"WE 7.8 SF0 lab batch to 1 m3 (Eq. 7.7)",
"call":"scaleBatch",
"args":[
[
450,
1350,
80,
140
],
2190.0
],
"exp":{
"sum":2020.0,
"k":1.0842,
"m3":[
487.9,
1463.7,
86.7,
151.8
],
"total":2190.1,
"vol":922.0
},
"ref":"Ch 7, Table 7.12"
},
{
"name":"WE 7.9 (US) SF0 per yd3 and a 1.5 ft3 mixer",
"call":"scaleBatch",
"args":[
[
450,
1350,
80,
140
],
2190,
1.5
],
"exp":{
"yd3":[
822,
2467,
146,
256
],
"totalYd3":3691,
"fr":0.0556,
"mixer":[
45.7,
137.1,
8.1,
14.2
],
"mixerTotal":205.1,
"rhoLbFt3":136.7
},
"ref":"Ch 7"
},
{
"name":"Table 7.10 K3 to m3 and yd3",
"call":"scaleBatch",
"args":[
[
450,
1350,
80,
130
],
2162.0
],
"exp":{
"sum":2010.0,
"k":1.0756,
"m3":[
484.0,
1452.1,
86.0,
139.8
],
"yd3":[
816,
2448,
145,
236
]
},
"ref":"Ch 7 Table 7.10"
},
{
"name":"Table 7.10 F50S50N8 to m3 and yd3",
"call":"scaleBatch",
"args":[
[
225,
225,
650,
95.6,
300
],
1390.0
],
"exp":{
"sum":1495.6,
"k":0.9294,
"m3":[
209.1,
209.1,
604.1,
88.9,
278.8
],
"yd3":[
352,
352,
1018,
150,
470
]
},
"ref":"Ch 7 Table 7.10"
},
{
"name":"Table 7.10 Ref (perlite) to m3 and yd3",
"call":"scaleBatch",
"args":[
[
450,
220,
79.0,
105,
6
],
950.0
],
"exp":{
"sum":860.0,
"k":1.1047,
"m3":[
497.1,
243.0,
87.3,
116.0,
6.6
],
"yd3":[
838,
410,
147,
196,
11
]
},
"ref":"Ch 7 Table 7.10"
},
{
"name":"Problem 7.9 mix K1 to m3 and yd3",
"call":"scaleBatch",
"args":[
[
450,
1350,
80,
130
],
2179.0
],
"exp":{
"sum":2010.0,
"k":1.0841,
"m3":[
487.8,
1463.5,
86.7,
140.9
],
"yd3":[
822,
2467,
146,
238
]
},
"ref":"Ch 7"
},
{
"name":"Table 7.11 yield, 1 lab batch",
"call":"labYield",
"args":[
2020,
2190,
1
],
"exp":{
"L":0.92,
"mass":2.02,
"prisms":3,
"cubes50":6,
"cubes100":0,
"cyl":0
},
"ref":"Ch 7 Table 7.11"
},
{
"name":"Table 7.11 yield, 2 lab batches",
"call":"labYield",
"args":[
2020,
2190,
2
],
"exp":{
"L":1.84,
"mass":4.04,
"prisms":6,
"cubes50":13,
"cubes100":1,
"cyl":1
},
"ref":"Ch 7 Table 7.11"
},
{
"name":"Table 7.11 yield, 3 lab batches",
"call":"labYield",
"args":[
2020,
2190,
3
],
"exp":{
"L":2.77,
"mass":6.06,
"prisms":9,
"cubes50":19,
"cubes100":2,
"cyl":1
},
"ref":"Ch 7 Table 7.11"
},
{
"name":"Table 7.11 yield, 10 L batch",
"call":"yieldOf",
"args":[
10.0
],
"exp":{
"prisms":35,
"cubes50":72,
"cubes100":9,
"cyl":5
},
"ref":"Ch 7 Table 7.11"
},
{
"name":"Table 7.11 yield, 20 L batch",
"call":"yieldOf",
"args":[
20.0
],
"exp":{
"prisms":70,
"cubes50":144,
"cubes100":18,
"cyl":11
},
"ref":"Ch 7 Table 7.11"
},
{
"name":"WE 11.1 per MPa to per m3 (PC mortar vs SF2)",
"call":"compare",
"args":[
11.359,
47,
6.271,
64.1
],
"exp":{
"refM3":533.9,
"mixM3":402.0,
"redMpa":44.8,
"redM3":24.7,
"refLbYd":900,
"mixLbYd":678
},
"ref":"Ch 11"
},
{
"name":"Problem 11.5 (US) lb per yd3 per ksi",
"call":"compare",
"args":[
11.359,
47,
6.271,
64.1
],
"exp":{
"refKsi":132.0,
"mixKsi":72.9
},
"ref":"Ch 11"
},
{
"name":"WE 11.2 NaOH share of the SF0 total, two factors",
"call":"activatorShare",
"args":[
86.7,
0.886,
1.43,
402.0
],
"exp":{
"lo":76.8,
"hi":124.0,
"shLo":19.1,
"shHi":30.8
},
"ref":"Ch 11"
},
{
"name":"WE 11.2 inventory with the NaOH factor range",
"call":"inventory",
"args":[
[
{
"q":86.7,
"f":0.886,
"alt":1.43
}
],
0
],
"exp":{
"total":76.8,
"lo":76.8,
"hi":124.0
},
"ref":"Ch 11"
},
{
"name":"WE 11.3 NaOH factor 1.43 to 0.886 at 56.7 % of 453.0",
"call":"sensitivity",
"args":[
453.0,
56.7,
1.43,
0.886
],
"exp":{
"part":256.9,
"rest":196.1,
"ratio":0.62,
"newp":159.3,
"newt":355.4,
"cut":21.5,
"newtLb":599
},
"ref":"Ch 11"
},
{
"name":"WE 2.2 fly ash oxides to Si/Al, Ca/Si",
"call":"oxideRatios",
"args":[
{
"SiO2":51.7,
"Al2O3":26.1,
"CaO":2.75,
"Na2O":0.64
}
],
"exp":{
"nSiO2":0.8605,
"nAl2O3":0.256,
"nAl":0.512,
"SiAl":1.68,
"SiO2Al2O3":3.36,
"nCaO":0.049,
"CaSi":0.057,
"nNa2O":0.0103,
"NaAlAsh":0.04
},
"ref":"Ch 2"
},
{
"name":"WE 2.3 complete mix, 14 % Na+, 450 g ash, 150 g water",
"call":"mixRatios",
"args":[
{
"ash":450,
"water":150,
"naPct":14,
"SiO2":61.81,
"Al2O3":19.54,
"Na2O":2.43
}
],
"exp":{
"gSi":278.1,
"gAl":87.9,
"gNaAsh":10.9,
"nSi":4.629,
"nAl":0.862,
"gNa":63.0,
"nNa":2.74,
"nAct":1.37,
"nAsh":0.176,
"nNa2O":1.546,
"nH2O":8.324,
"SiO2Al2O3":5.37,
"Na2OAl2O3":1.79,
"H2ONa2O":5.38,
"SiAl":2.69,
"NaAlAct":1.59,
"nH2Oalt":9.694,
"H2ONa2Oalt":6.27
},
"ref":"Ch 2"
},
{
"name":"WE 3.2 blend fly ash 50 / slag 50, oxides",
"call":"blendOx",
"args":[
[
{
"w":225,
"ox":{
"SiO2":53.9,
"Al2O3":26.3,
"Fe2O3":6.5,
"CaO":2.25
}
},
{
"w":225,
"ox":{
"SiO2":39.19,
"Al2O3":10.04,
"Fe2O3":1.43,
"CaO":34.33
}
}
]
],
"exp":{
"SiO2":46.5,
"Al2O3":18.2,
"CaO":18.3
},
"ref":"Ch 3"
},
{
"name":"WE 3.2 blend to Si/Al and Ca/Si",
"call":"oxideRatios",
"args":[
{
"SiO2":46.5,
"Al2O3":18.2,
"CaO":18.3
}
],
"exp":{
"nSiO2":0.774,
"nAl":0.357,
"nCaO":0.3263,
"SiAl":2.17,
"CaSi2":0.42
},
"ref":"Ch 3"
}
];
const bad = [];
function cmp(a, e, path) {
  if (Array.isArray(e)) { if (!Array.isArray(a) || a.length !== e.length) { bad.push(path + ': length ' + (a && a.length) + ' vs ' + e.length); return; } e.forEach((x, i) => cmp(a[i], x, path + '[' + i + ']')); }
  else if (e && typeof e === 'object') { for (const k of Object.keys(e)) cmp(a == null ? undefined : a[k], e[k], path + '.' + k); }
  else if (typeof e === 'number') { if (typeof a !== 'number' || Math.abs(a - e) > 1e-9) bad.push(path + ': got ' + a + ', printed ' + e); }
  else if (a !== e) bad.push(path + ': got ' + a + ', printed ' + e);
}
let pass = 0, checks = 0;
for (const c of CASES) {
  const before = bad.length;
  try { cmp(GPC[c.call](...c.args), c.exp, c.call); } catch (e) { bad.push(c.call + ': threw ' + e.message); }
  const n = JSON.stringify(c.exp).match(/:/g); checks += n ? n.length : 1;
  if (bad.length === before) { pass++; console.log('ok   ' + c.name); } else { console.log('FAIL ' + c.name); bad.slice(before).forEach(x => console.log('       ' + x)); }
}
console.log('\n' + pass + ' of ' + CASES.length + ' cases pass (about ' + checks + ' printed values checked)');
process.exit(pass === CASES.length ? 0 : 1);
