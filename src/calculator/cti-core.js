const CTI = (function () {
'use strict';
const T = {"sizes_mm":[9.5,12.5,19,25,37.5,50,75,150],"sizes_in":["3/8","1/2","3/4","1","1½","2","3","6"],"slump":[["Reinforced foundation walls and footings",75,25,3,1],["Plain footings, caissons, substructure walls",75,25,3,1],["Beams and reinforced walls",100,25,4,1],["Building columns",100,25,4,1],["Pavements and slabs",75,25,3,1],["Mass concrete",50,25,2,1]],"w_non":{"25-50":[207,199,190,179,166,154,130,113],"75-100":[228,216,205,193,181,169,145,124],"150-175":[243,228,216,202,190,178,160,null]},"w_non_us":{"25-50":[350,335,315,300,275,260,220,190],"75-100":[385,365,340,325,300,285,245,210],"150-175":[410,385,360,340,315,300,270,null]},"air_trap":[3.0,2.5,2.0,1.5,1.0,0.5,0.3,0.2],"w_ae":{"25-50":[181,175,168,160,148,142,122,107],"75-100":[202,193,184,175,165,157,133,119],"150-175":[216,205,197,184,174,166,154,null]},"w_ae_us":{"25-50":[305,295,280,270,250,240,205,180],"75-100":[340,325,305,295,275,265,225,200],"150-175":[365,345,325,310,290,280,260,null]},"air_ae":{"Mild":[4.5,4.0,3.5,3.0,2.5,2.0,1.5,1.0],"Moderate":[6.0,5.5,5.0,4.5,4.5,4.0,3.5,3.0],"Severe":[7.5,7.0,6.0,6.0,5.5,5.0,4.5,4.0]},"wc_si":[[40,0.42,null],[35,0.47,0.39],[30,0.54,0.45],[25,0.61,0.52],[20,0.69,0.6],[15,0.79,0.7]],"wc_us":[[6000,0.41,null],[5000,0.48,0.4],[4000,0.57,0.48],[3000,0.68,0.59],[2000,0.82,0.74]],"bb0":{"9.5":[0.5,0.48,0.46,0.44],"12.5":[0.59,0.57,0.55,0.53],"19":[0.66,0.64,0.62,0.6],"25":[0.71,0.69,0.67,0.65],"37.5":[0.75,0.73,0.71,0.69],"50":[0.78,0.76,0.74,0.72],"75":[0.82,0.8,0.78,0.76],"150":[0.87,0.85,0.83,0.81]},"fms":[2.4,2.6,2.8,3.0],"dens":[[9.5,2280,2200,3840,3710],[12.5,2310,2230,3890,3760],[19,2345,2275,3960,3840],[25,2380,2290,4010,3850],[37.5,2410,2350,4070,3910],[50,2445,2345,4120,3950],[75,2490,2405,4200,4040],[150,2530,2435,4260,4110]],"expo":[["F0",null,2500,17.2],["F1",0.55,3500,24.1],["F2",0.45,4500,31.0],["F3 (318-19 only)",0.4,5000,34.5],["S0",null,null,null],["S1",0.5,4000,27.6],["S2",0.45,4500,31.0],["S3 (a)",0.45,4500,31.0],["S3 (b)",0.4,5000,34.5],["W0, W1",null,2500,17.2],["W2",0.5,4000,27.6],["C0, C1",null,2500,17.2],["C2",0.4,5000,34.5]],"air318":{"3/8":[6.0,7.5],"1/2":[5.5,7.0],"3/4":[5.0,6.0],"1":[4.5,6.0],"1½":[4.5,5.5],"2":[4.0,5.0],"3":[3.5,4.5]},"ktab":[[15,1.16],[20,1.08],[25,1.03],[30,1.0]],"classes":[[8,10],[12,15],[16,20],[20,25],[25,30],[30,37],[35,45],[40,50],[45,55],[50,60],[55,67],[60,75],[70,85],[80,95],[90,105],[100,115]],"F1":{"X0":{"wc":null,"cls":"C12/15","cmin":null,"air":null,"cmin_us":null},"XC1":{"wc":0.65,"cls":"C20/25","cmin":260,"air":null,"cmin_us":438},"XC2":{"wc":0.6,"cls":"C25/30","cmin":280,"air":null,"cmin_us":472},"XC3":{"wc":0.55,"cls":"C30/37","cmin":280,"air":null,"cmin_us":472},"XC4":{"wc":0.5,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XS1":{"wc":0.5,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XS2":{"wc":0.45,"cls":"C35/45","cmin":320,"air":null,"cmin_us":539},"XS3":{"wc":0.45,"cls":"C35/45","cmin":340,"air":null,"cmin_us":573},"XD1":{"wc":0.55,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XD2":{"wc":0.55,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XD3":{"wc":0.45,"cls":"C35/45","cmin":320,"air":null,"cmin_us":539},"XF1":{"wc":0.55,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XF2":{"wc":0.55,"cls":"C25/30","cmin":300,"air":4.0,"cmin_us":506},"XF3":{"wc":0.5,"cls":"C30/37","cmin":320,"air":4.0,"cmin_us":539},"XF4":{"wc":0.45,"cls":"C30/37","cmin":340,"air":4.0,"cmin_us":573},"XA1":{"wc":0.55,"cls":"C30/37","cmin":300,"air":null,"cmin_us":506},"XA2":{"wc":0.5,"cls":"C30/37","cmin":320,"air":null,"cmin_us":539},"XA3":{"wc":0.45,"cls":"C35/45","cmin":360,"air":null,"cmin_us":607}},"T2":{"42.5|uncrushed":42,"42.5|crushed":49,"52.5|uncrushed":48,"52.5|crushed":55},"T3":{"10|u":[150,180,205,225],"10|c":[180,205,230,250],"20|u":[135,160,180,195],"20|c":[170,190,210,225],"40|u":[115,140,160,175],"40|c":[155,175,190,205]},"WD":{"100":[2725,2645,2560,2475,2390,2310],"120":[2690,2615,2530,2445,2365,2290],"140":[2660,2585,2500,2420,2345,2275],"160":[2630,2555,2470,2395,2325,2255],"180":[2600,2525,2440,2370,2300,2235],"200":[2570,2495,2410,2345,2280,2215],"220":[2540,2465,2380,2320,2260,2195],"240":[2510,2435,2350,2295,2240,2175],"260":[2480,2405,2320,2270,2220,2155]},"RDS":[2.9,2.8,2.7,2.6,2.5,2.4],"F6":{"20":{"30-60":{"0.2":[41,32,27,23.5,20],"0.4":[46.5,36,30.5,26,22.5],"0.6":[51.5,40,33.5,28.5,24.5],"0.8":[57.5,44.5,37,31,26.5]},"60-180":{"0.2":[47,37.5,30,25.5,22.5],"0.4":[52.5,42.5,33.5,28,25],"0.6":[58.5,46.5,37,31,27.5],"0.8":[64,50.5,40.5,34,30]},"10-30":{"0.2":[37,29.5,24,20.5,17.5],"0.4":[43,34.5,27.5,23,20],"0.6":[47.5,38,31,25.5,22.5],"0.8":[53,42.5,34.5,28,25]}},"40":{"30-60":{"0.2":[33.5,27.5,22,19,16],"0.4":[39.5,32,25.5,22,18.5],"0.6":[45.5,36,29,25,21],"0.8":[50,39.5,32,27.5,23.5]},"60-180":{"0.2":[39.5,32,25.5,22,19],"0.4":[46,37,29,25.5,22],"0.6":[52,41,32.5,28.5,24.5],"0.8":[57,45,36,31.5,27]}}},"T9":{"10":[5,5,5,10],"20":[10,10,10,15],"30":[15,15,20,20],"40":[20,20,25,25],"50":[25,25,30,30]},"LNB":2.92,"KDEF":[[10,1.28],[5,1.64],[2.5,1.96],[1,2.33]],"PASS":[15,40,60,80,100],"BANDS":["0-10","10-30","30-60","60-180"],"CONS":{"slump":[["S1",10,40,0.4,1.6],["S2",50,90,2.0,3.5],["S3",100,150,3.9,5.9],["S4",160,210,6.3,8.3],["S5",220,null,8.7,null]],"flow":[["F1",null,340,null,13.4],["F2",350,410,13.8,16.1],["F3",420,480,16.5,18.9],["F4",490,550,19.3,21.7],["F5",560,620,22.0,24.4],["F6",630,null,24.8,null]],"sf":[["SF1",550,650,21.7,25.6],["SF2",660,750,26.0,29.5],["SF3",760,850,29.9,33.5]],"disch":{"S1":[0,60],"S2":[30,110],"S3":[80,170],"S4":[140,230],"F2":[330,430],"F3":[400,500],"F4":[470,570],"F5":[540,640]}}};
const PSI = 145.038, KG = 1.68555, RHO_W = 1000, RHO_W_US = 62.4;
// ---- rounding (the book's policy, see ch06_verify.py and ch07_verify.py) ----
const hu = (v, n) => { const s = Math.pow(10, n); return (v < 0 ? -1 : 1) * Math.floor(Math.abs(v) * s + 0.5 + 1e-9) / s; };
const py = (v, n) => { n = n || 0; const s = Math.pow(10, n), x = v * s, fl = Math.floor(x), d = x - fl;
  const r = Math.abs(d - 0.5) < 1e-9 ? (fl % 2 === 0 ? fl : fl + 1) : Math.round(x); return r / s; };
const rE = (v, n) => { const s = Math.pow(10, n || 0); return Math.floor((v + 1e-9) * s + 0.5) / s; };
const r5m = v => 5 * Math.floor(v / 5 + 0.5);
const ceil0 = v => Math.ceil(v - 1e-9);
const floor2 = v => Math.floor(v * 100 + 1e-9) / 100;
const ceil10 = v => Math.ceil(v / 10 - 1e-9) * 10;
const sum = a => a.reduce((x, y) => x + y, 0);
const fail = m => { throw new Error(m); };

// ---- 1. required average strength ----
function kfac(n) {
  if (n >= 30) return 1.00;
  const K = T.ktab;
  for (let i = 0; i < K.length - 1; i++) { const [n1, k1] = K[i], [n2, k2] = K[i + 1];
    if (n >= n1 && n <= n2) return py(k1 + (n - n1) / (n2 - n1) * (k2 - k1), 2); }
  return null;
}
function fcrSI(fc, s, n) {
  const k = kfac(n); if (k == null) fail('Fewer than 15 test results: use the values for no data (Table 6.2).');
  const ks = py(k * s, 2), u1 = fc + 1.34 * ks, u2 = fc <= 35 ? fc + 2.33 * ks - 3.5 : 0.90 * fc + 2.33 * ks;
  const e1 = hu(u1, 1), e2 = hu(u2, 1);
  return { fc, s, n, k, ks, e1, e2, fcr: Math.max(e1, e2), gov: u1 >= u2 ? 1 : 2 };
}
function fcrUS(fc, s, n) {
  const k = kfac(n); if (k == null) fail('Fewer than 15 test results: use the values for no data (Table 6.2).');
  const ks = py(k * s, 0), e1 = py(fc + 1.34 * ks, 0);
  const e2 = py(fc <= 5000 ? fc + 2.33 * ks - 500 : 0.90 * fc + 2.33 * ks, 0);
  return { fc, s, n, k, ks, e1, e2, fcr: ceil10(Math.max(e1, e2)), gov: e1 >= e2 ? 1 : 2 };
}
function fcrNoData(fc, units) {
  if (units === 'us') { const eq = fc < 3000 ? 'f′c + 1000' : fc <= 5000 ? 'f′c + 1200' : '1.10 f′c + 700';
    return { fcr: py(fc < 3000 ? fc + 1000 : fc <= 5000 ? fc + 1200 : 1.10 * fc + 700, 0), eq }; }
  const eq = fc < 21 ? 'f′c + 6.9' : fc <= 35 ? 'f′c + 8.3' : '1.10 f′c + 4.8';
  return { fcr: hu(fc < 21 ? fc + 6.9 : fc <= 35 ? fc + 8.3 : 1.10 * fc + 4.8, 1), eq };
}
function fcrEN(fck, s, k) { const M = rE(k * s); return { fck, s, k, M, fm: fck + M }; }

// ---- 2. ACI 211.1 absolute volume ----
function wcInterp(tab, f, col) {
  const rows = tab.map(r => [r[0], col === 1 ? r[1] : r[2]]).filter(r => r[1] != null).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < rows.length - 1; i++) { const [f1, w1] = rows[i], [f2, w2] = rows[i + 1];
    if (f1 <= f && f <= f2) return { wc: py(w1 + (f - f1) / (f2 - f1) * (w2 - w1), 3), br: [f1, w1, f2, w2] }; }
  return fail('The required strength ' + f + ' is outside the range of Table 6.6 (' + rows[0][0] + ' to ' + rows[rows.length - 1][0] + ') for this column.');
}
function bb0(size, fm) {
  const row = T.bb0[String(size)]; if (!row) fail('No b/b0 row for this size.');
  if (fm < 2.40 || fm > 3.00) fail('Fineness modulus outside 2.40 to 3.00: the table does not apply, blend the sand.');
  for (let i = 0; i < 3; i++) { const a = T.fms[i], b = T.fms[i + 1];
    if (a <= fm && fm <= b) return { raw: py(row[i] + (fm - a) / (b - a) * (row[i + 1] - row[i]), 3), row, i }; }
}
function expoRow(c) { return T.expo.find(r => r[0] === c) || null; }
function design(p) {
  const us = p.units === 'us', o = { units: p.units, p };
  const dens = us ? RHO_W_US : RHO_W, col = p.ae ? 2 : 1;
  const idx = T.sizes_mm.indexOf(p.size); if (idx < 0) fail('Unknown maximum aggregate size.');
  // strength
  if (p.strength === 'nodata') { const nd = fcrNoData(p.fc, p.units); o.fcrObj = { nodata: true, eq: nd.eq, fcr: nd.fcr }; }
  else o.fcrObj = us ? fcrUS(p.fc, p.s, p.n) : fcrSI(p.fc, p.s, p.n);
  o.fcr = o.fcrObj.fcr;
  const wi = wcInterp(us ? T.wc_us : T.wc_si, o.fcr, col); o.wc_raw = wi.wc; o.wc_br = wi.br;
  let wcm = p.wcm != null ? p.wcm : floor2(wi.wc); o.wcm_str = wcm; o.wcm_given = p.wcm != null; o.wcmGov = 'strength';
  const ex = p.exposure ? expoRow(p.exposure) : null; o.expo = ex;
  if (ex && ex[1] != null && wcm > ex[1]) { wcm = ex[1]; o.wcmGov = 'durability'; }
  o.wcm = wcm;
  if (ex) { o.fcMin = us ? ex[2] : ex[3]; o.fcMinOk = p.fc >= o.fcMin; }
  // water and air
  const slump = p.slump, wt = (p.ae ? (us ? T.w_ae_us : T.w_ae) : (us ? T.w_non_us : T.w_non))[slump];
  const water0 = wt[idx]; if (water0 == null) fail('Table 6.5 has no water value for this size and slump.');
  let air;
  if (!p.ae) air = T.air_trap[idx];
  else { const a = T.air318[T.sizes_in[idx]]; air = a ? a[p.airLevel === 'severe' ? 1 : 0] : T.air_ae[p.airLevel === 'severe' ? 'Severe' : 'Moderate'][idx]; }
  o.water0 = water0; o.air = air;
  const scm = p.scm && p.scm.pct > 0 ? p.scm : null; o.scm = scm;
  o.water = scm && scm.red ? py(water0 * (1 - scm.red), 0) : water0;
  // cementitious content
  o.cm = ceil0(o.water / wcm); o.cm_raw = hu(o.water / wcm, 1);
  if (scm) { o.scmMass = py(scm.pct / 100 * o.cm, 0); o.cem = o.cm - o.scmMass; } else { o.cem = o.cm; o.scmMass = 0; }
  // coarse aggregate
  const b = bb0(p.size, p.FM); o.bb0_raw = b.raw; o.bb0 = py(b.raw, 2); o.bbRow = b;
  o.coarse = py(o.bb0 * (us ? 27 : 1) * p.DRUW, 0);
  const rdCem = p.rdCem || 3.15, rd = x => us ? py(x + 1e-9, 2) : py(x, 4);
  const V = us
    ? { w: rd(o.water / dens), c: rd(o.cem / (rdCem * dens)), a: rd(air / 100 * 27), g: rd(o.coarse / (p.RDc * dens)) }
    : { w: py(o.water / RHO_W, 4), c: py(o.cem / (rdCem * 1000), 4), a: py(air / 100, 4), g: py(o.coarse / (p.RDc * RHO_W), 4) };
  if (scm) V.f = us ? rd(o.scmMass / (scm.rd * dens)) : py(o.scmMass / (scm.rd * RHO_W), 4);
  V.sum = us ? rd(sum(Object.values(V))) : py(sum(Object.values(V)), 4);
  V.s = us ? rd(27 - V.sum) : py(1 - V.sum, 4);
  o.V = V; o.Vtot = us ? 27 : 1;
  if (V.s <= 0) fail('The volumes of water, cement, air and coarse aggregate already fill the m³: check the inputs.');
  o.fine = py(V.s * p.RDf * dens, 0);
  o.total = o.water + o.cem + o.scmMass + o.coarse + o.fine;
  o.paste = py(V.w + V.c + (V.f || 0), us ? 2 : 4);
  o.coarse_ssd = py(o.coarse * (1 + p.absc / 100), 0); o.fine_ssd = py(o.fine * (1 + p.absf / 100), 0);
  // conversions as in the book tables
  const cv = x => us ? py(x / KG, 0) : py(x * KG, 0);
  o.conv = { water: cv(o.water), cem: cv(o.cem), scm: cv(o.scmMass), coarse: cv(o.coarse), fine: cv(o.fine) };
  o.conv.total = o.conv.water + o.conv.cem + o.conv.scm + o.conv.coarse + o.conv.fine;
  // cross-check by the mass method (Table 6.9), no SCM
  if (!scm) { const d = T.dens[idx], d0 = us ? (p.ae ? d[4] : d[3]) : (p.ae ? d[2] : d[1]);
    const fs = d0 - o.water - o.cem - o.coarse_ssd, fo = py(fs / (1 + p.absf / 100), 0);
    o.mass = { dens: d0, fine_ssd: fs, fine_od: fo, diff: fo - o.fine, pct: hu(100 * (fo - o.fine) / o.fine, 1) }; }
  return o;
}

// ---- 4. moisture correction (Equation 4.3 of the book) ----
function moisture(p) {
  const sd = p.stockDp == null ? 1 : p.stockDp, fd = p.freeDp == null ? 1 : p.freeDp, mode = p.mode || 'od';
  const rows = p.agg.map(a => {
    const r = { name: a.name, mass: a.mass, mc: a.mc, abs: a.abs };
    if (mode === 'ssd_simple') { r.freePct = rE(a.mc - a.abs, 1); r.stock = rE(a.mass * (1 + r.freePct / 100)); r.free = rE(a.mass * r.freePct / 100); }
    else { r.od = mode === 'ssd' ? py(a.mass / (1 + a.abs / 100), 2) : a.mass; r.stock = hu(r.od * (1 + a.mc / 100), sd); r.free = hu(r.od * (a.mc - a.abs) / 100, fd); }
    return r; });
  const free = sum(rows.map(r => r.free)), wb = hu(p.water - free, 1);
  const v = p.volume || 1, sc = x => hu(x * v, 1);
  const o = { rows, free, water: p.water, wb, netExtra: hu(free, 1), volume: v };
  o.batch = { water: sc(wb), others: (p.others || []).map(x => ({ name: x.name, mass: sc(x.mass) })), agg: rows.map(r => ({ name: r.name, mass: sc(r.stock) })) };
  o.total = hu(sum(rows.map(r => r.stock)) + wb + sum((p.others || []).map(x => x.mass)), 1);
  if (p.cement) o.wc_if_skipped = py((p.water + free) / p.cement, 3);
  return o;
}

// ---- 3. BRE (DoE) method ----
const LNB = T.LNB;
const wcFrom = (fm, f05) => py(0.5 - Math.log(fm / f05) / LNB, 2);
function wdens(W, rd) {
  const ks = Object.keys(T.WD).map(Number).sort((a, b) => a - b);
  if (W < ks[0] || W > ks[ks.length - 1]) fail('Free water ' + W + ' kg/m³ is outside the wet density table (100 to 260).');
  if (rd < 2.4 || rd > 2.9) fail('Aggregate particle density outside 2.4 to 2.9 (wet density table).');
  const lo = Math.max(...ks.filter(k => k <= W)), hi = Math.min(...ks.filter(k => k >= W)), R = T.RDS;
  const at = k => { const row = T.WD[k]; let i = 0; for (let j = 0; j < 5; j++) if (R[j] >= rd && rd >= R[j + 1]) { i = j; break; }
    return row[i] + (row[i + 1] - row[i]) * (R[i] - rd) / (R[i] - R[i + 1]); };
  const v = lo === hi ? at(lo) : at(lo) + (at(hi) - at(lo)) * (W - lo) / (hi - lo);
  return r5m(v);
}
function sandp(dmax, band, wc, p600) {
  const tab = T.F6[String(dmax)] && T.F6[String(dmax)][band]; if (!tab) fail('No sand proportion chart for this maximum size and slump band.');
  const xs = Object.keys(tab).map(Number).sort((a, b) => a - b);
  if (wc < xs[0] || wc > xs[xs.length - 1]) fail('Free w/c ' + wc + ' is outside the range of the sand chart (0.2 to 0.8).');
  const lo = Math.max(...xs.filter(x => x <= wc)), hi = Math.min(...xs.filter(x => x >= wc)), j = T.PASS.indexOf(p600);
  if (j < 0) fail('Use 15, 40, 60, 80 or 100 % passing 600 µm.');
  const g = x => tab[String(x)][j];
  return rE(lo === hi ? g(lo) : g(lo) + (g(hi) - g(lo)) * (wc - lo) / (hi - lo));
}
const kdefOf = pct => { const r = T.KDEF.find(x => x[0] === pct); return r ? r[1] : fail('Unknown defective percentage.'); };
const usv = v => rE(v * KG);
function bre(p) {
  const o = { p, fc: p.fc, s: p.s, k: p.k };
  o.M = rE(p.k * p.s); o.fm = p.fc + o.M;
  const crushed = p.agg === 'crushed' || p.agg === 'mixed';
  o.f05 = T.T2[p.cem + '|' + (crushed ? 'crushed' : 'uncrushed')];
  o.wc_s = wcFrom(o.fm, o.f05); o.wc = Math.min(o.wc_s, p.wcmax); o.gov = o.wc_s <= p.wcmax ? 'strength' : 'durability';
  const bi = T.BANDS.indexOf(p.band), t3 = c => T.T3[p.dmax + '|' + c];
  if (!t3('u')) fail('Table 3 has no row for this maximum size.');
  if (p.agg === 'mixed') { o.Wf = t3('u')[bi]; o.Wc = t3('c')[bi]; o.W = rE(2 / 3 * o.Wf + 1 / 3 * o.Wc); }
  else o.W = t3(p.agg === 'crushed' ? 'c' : 'u')[bi];
  o.C = rE(o.W / o.wc); o.C_ok = o.C >= p.cmin;
  o.D = wdens(o.W, p.rd); o.TA = o.D - o.C - o.W;
  o.sp = sandp(p.dmax, p.band, o.wc, p.p600); o.FA = rE(o.TA * o.sp / 100); o.CA = o.TA - o.FA;
  const sp = p.split || (p.dmax === 20 ? [1, 2] : [1, 1.5, 3]), tot = sum(sp);
  o.split = sp; o.CAs = sp.map(x => rE(o.CA * x / tot));
  o.final = { C: r5m(o.C), W: r5m(o.W), FA: r5m(o.FA), CAs: o.CAs.map(r5m) };
  o.final.sum = o.final.C + o.final.W + o.final.FA + sum(o.final.CAs);
  o.final_us = { C: usv(o.final.C), W: usv(o.final.W), FA: usv(o.final.FA), CAs: o.final.CAs.map(usv) };
  o.final_us.sum = o.final_us.C + o.final_us.W + o.final_us.FA + sum(o.final_us.CAs);
  o.wc_final = rE(o.final.W / o.final.C, 2);
  return o;
}
function breFA(p) {
  const o = { p, fc: p.fc, s: p.s, pct: p.pct }, bi = T.BANDS.indexOf(p.band);
  o.M = rE(p.k * p.s); o.fm = p.fc + o.M; o.f05 = T.T2[(p.cem || '42.5') + '|uncrushed']; o.r = wcFrom(o.fm, o.f05);
  const t3 = T.T3[p.dmax + '|u']; if (!t3) fail('Table 3 has no row for this maximum size.');
  const t9 = T.T9[String(p.pct)]; if (!t9) fail('Table 9 gives reductions for 10, 20, 30, 40 or 50 % fly ash.');
  o.W0 = t3[bi]; o.dW = t9[bi]; o.W = o.W0 - o.dW;
  o.Wr = rE(o.W / o.r, 1); o.den = rE(100 - 0.7 * p.pct);
  o.C = rE(o.Wr * (100 - p.pct) / o.den); o.F = rE(o.Wr * p.pct / o.den); o.CF = o.C + o.F;
  o.fcount = rE(0.33 * o.C, 1); o.fuse = Math.min(o.F, o.fcount); o.eqEN = rE(o.C + 0.4 * o.fuse, 1);
  o.wbEN = rE(o.W / o.eqEN, 2); o.ok_wc = o.wbEN <= p.wcmax; o.ok_c = o.eqEN >= p.cmin;
  o.red = rE(0.4 * (p.cmin - 200)); o.c_low = p.cmin - o.red; o.ok_red = o.C >= o.c_low;
  o.wcf = rE(o.W / o.CF, 2); o.D = wdens(o.W, p.rd); o.TA = o.D - o.CF - o.W;
  o.sp = sandp(p.dmax, p.band, o.wcf, p.p600); o.FA = rE(o.TA * o.sp / 100); o.CA = o.TA - o.FA;
  const c1 = rE(o.CA / 3); o.CAs = [c1, o.CA - c1];
  o.final = { C: r5m(o.C), F: r5m(o.F), W: r5m(o.W), FA: r5m(o.FA), CAs: o.CAs.map(r5m) };
  o.final.sum = o.final.C + o.final.F + o.final.W + o.final.FA + sum(o.final.CAs);
  o.final_us = { C: usv(o.final.C), F: usv(o.final.F), W: usv(o.final.W), FA: usv(o.final.FA), CAs: o.final.CAs.map(usv) };
  o.wcm_us = rE(o.final_us.W / (o.final_us.C + o.final_us.F), 2);
  o.chk_ratio = rE(o.W / o.CF, 2);
  return o;
}

// ---- 5. EN 206 ----
const cubeOf = c => { const m = /^C(\d+)\/(\d+)$/.exec(c); return m ? +m[2] : null; };
function enLimits(exposures, structural) {
  const rows = exposures.map(e => ({ cls: e, wc: T.F1[e].wc, cmin: T.F1[e].cmin, mincls: T.F1[e].cls, air: T.F1[e].air }));
  const wcs = rows.map(r => r.wc).filter(x => x != null), cms = rows.map(r => r.cmin).filter(x => x != null), airs = rows.map(r => r.air).filter(x => x != null);
  const classes = rows.map(r => r.mincls).concat(structural ? [structural] : []);
  const gov = classes.reduce((a, b) => cubeOf(b) > cubeOf(a) ? b : a);
  const cmin = cms.length ? Math.max(...cms) : null;
  return { rows, wc: wcs.length ? Math.min(...wcs) : null, cmin, cmin_us: cmin ? usv(cmin) : null, cls_gov: gov, fc_cube: cubeOf(gov),
    air: airs.length ? Math.max(...airs) : null };
}
function kvalue(c, f, w, opt) {
  opt = opt || {}; const k = opt.k == null ? 0.4 : opt.k, cap = opt.cap == null ? 0.33 : opt.cap;
  const fmax = rE(cap * c, 1), fcount = Math.min(f, fmax), eq = rE(c + k * fcount, 1);
  const o = { c, f, w, k, cap, fmax, fcount, excess: rE(f - fcount, 1), eq, wb: rE(w / eq, 2), ratio: py(w / eq, 3), naive: rE(w / (c + f), 2) };
  if (opt.cmin != null) { o.red = rE(0.4 * (opt.cmin - 200)); o.c_low = opt.cmin - o.red; }
  if (opt.wcmax != null) o.ok_wc = o.wb <= opt.wcmax;
  if (opt.cmin != null) o.ok_c = eq >= opt.cmin;
  return o;
}
function conformInitial(fck, res) {
  const mean = rE(sum(res) / res.length, 1);
  return { fck, res, mean, crit_m: fck + 4, crit_i: fck - 4, mn: Math.min(...res), ok_m: mean >= fck + 4, ok_i: Math.min(...res) >= fck - 4 };
}
function conformContinuous(fck, res, sigma) {
  const n = res.length, tot = sum(res), mean = rE(tot / n, 1);
  const s = rE(Math.sqrt(sum(res.map(x => (x - tot / n) * (x - tot / n))) / (n - 1)), 2);
  const lo = rE(0.63 * sigma, 2), hi = rE(1.37 * sigma, 2), crit_m = rE(fck + 1.48 * sigma, 1);
  return { fck, res, n, sum: rE(tot, 1), mean, s, sigma, lo, hi, s_ok: lo <= s && s <= hi, M: rE(1.48 * sigma, 1), crit_m, ok_m: mean >= crit_m,
    crit_i: fck - 4, mn: Math.min(...res), ok_i: Math.min(...res) >= fck - 4 };
}

// ---- 6.4 trial batches (Worked Examples 6.6 and 6.7) ----
// adjust a trial batch: yield (Eq. 6.6), water per m3 of the concrete made, slump rule 2.4 kg/m3 per 10 mm,
// optional air rule 3 kg/m3 per 1 % the other way, cement to hold w/cm (rounded up), sand again by absolute volume (Eq. 6.5)
function trialAdjust(p) {
  const M = hu(p.M, 2), Y = hu(M / p.dens, 5), YL = hu(Y * 1000, 1), RY = hu(Y / (p.volL / 1000), 3);
  const wBatch = hu(p.water * p.volL / 1000, 3), wMade = py(wBatch / (YL / 1000), 0);
  const dS = p.slumpTarget - p.slump, dWs = py(dS * 0.24, 0);
  const dWa = p.airRule && p.airTarget != null ? py(-3 * (p.airTarget - p.air), 0) : 0;
  const water = wMade + dWs + dWa, cem = ceil0(water / p.wcm);
  const Vw = py(water / 1000, 4), Vc = py(cem / (p.rdCem * 1000), 4), Va = py(p.air / 100, 4), Vg = p.Vg != null ? p.Vg : py(p.gravel / (p.RDc * 1000), 4);
  const Vs = py(1 - (Vw + Vc + Va + Vg), 4); if (Vs <= 0) fail('No room left for sand: check the inputs.');
  const sand = py(Vs * p.RDf * 1000, 0);
  return { M, Y, YL, RY, wBatch, wMade, dS, dWs, dWa, water, cem, Vw, Vc, Va, Vg, Vs, sand, gravel: p.gravel };
}
// three trials at different w/cm bracket f'cr: interpolate, rounded down to 0.01; cement = water / w/cm, rounded up
function threePoint(pts, fcr, water) {
  const s = pts.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 0; i + 1 < s.length; i++) {
    const [x1, y1] = s[i], [x2, y2] = s[i + 1];
    if (y1 >= fcr && fcr >= y2) { const raw = x1 + (y1 - fcr) / (y1 - y2) * (x2 - x1), wcm = floor2(hu(raw, 4)); return { ok: true, x1, y1, x2, y2, raw, wcm, cem: water ? ceil0(water / wcm) : null }; }
  }
  return { ok: false, max: Math.max(...s.map(r => r[1])), min: Math.min(...s.map(r => r[1])) };
}
return { T, PSI, KG, trialAdjust, threePoint, round: { hu, py, rE, r5m, ceil0, floor2, ceil10 }, kfac, fcrSI, fcrUS, fcrNoData, fcrEN, wcInterp, bb0, design, moisture,
  wcFrom, wdens, sandp, kdefOf, bre, breFA, enLimits, kvalue, conformInitial, conformContinuous, cubeOf, usv,
  psi: v => 10 * Math.floor(v * PSI / 10 + 0.5), mpa: v => hu(v / PSI, 1) };
})();
