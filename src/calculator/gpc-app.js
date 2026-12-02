(function () {
'use strict';
const C = GPC, T = C.T, $ = id => document.getElementById(id);
const nf = (v, d) => (d == null ? String(v) : Number(v).toFixed(d)).replace('-', '−');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EQ = s => '<div class="eq">' + s + '</div>';
const NOTE = s => '<p class="note">' + s + '</p>';
const KPI = (l, v) => '<div class="kpi"><span>' + l + '</span><strong>' + v + '</strong></div>';
const BIG = a => '<div class="big">' + a.join('') + '</div>';
const KG = C.KGYD;

function F(id, label, val, o) {
  o = o || {};
  const hint = o.hint ? '<small class="h">' + o.hint + '</small>' : '', cls = 'f' + (o.full ? ' full' : '');
  if (o.opts) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
    o.opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + hint + '</div>';
  if (o.type === 'text') return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input type="text" id="' + id + '" value="' + esc(val) + '" autocomplete="off">' + hint + '</div>';
  return '<div class="' + cls + '"><label for="' + id + '">' + label + (o.unit ? ' <span class="u">(' + o.unit + ')</span>' : '') + '</label><input type="number" id="' + id + '" value="' + val + '" step="any" inputmode="decimal">' + hint + '</div>';
}
function num(id) { const el = $(id), v = parseFloat(el.value); if (!isFinite(v)) { const l = document.querySelector('label[for=' + id + ']'); throw new Error('Enter a number for "' + (l ? l.textContent.replace(/\s+/g, ' ').trim() : id) + '".'); } return v; }
function opt0(id) { const v = parseFloat($(id).value); return isFinite(v) ? v : 0; }
function stepsHTML(st) { return '<ol class="steps">' + st.map(s => '<li><b>' + s[0] + '</b>' + s[1].map(x => x.indexOf('<') === 0 ? x : EQ(x)).join('') + '</li>').join('') + '</ol>'; }
function head(title, ref) { return '<div class="ph"><div><h2>' + title + '</h2><p class="ref">Book reference: ' + ref + '</p></div><button class="btn noprint" type="button" data-print>Print results</button></div>'; }
function block(title, fields, outId) { return '<div class="grid"><div class="card"><h3>' + title + '</h3><div class="fields">' + fields + '</div></div><div class="card out" id="' + outId + '" aria-live="polite"></div></div>'; }
// run a renderer on any input in a panel, with error display
function live(panel, pairs) {
  const run = () => pairs.forEach(p => { const out = $(p[0]); try { out.innerHTML = p[1](); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } });
  const el = $(panel); el.addEventListener('input', run); el.addEventListener('change', run); run(); return run;
}
const cleanTable = (cols, rows, tot) => '<div class="tw"><table><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + (tot ? '<tr class="tot">' + tot.map(c => '<td>' + c + '</td>').join('') + '</tr>' : '') + '</tbody></table></div>';
const UOPT = [['si', 'SI (g, mL, kJ)'], ['us', 'US (lb, gal, Btu)']];

// ================= Module 1 =================
function mod1() {
  const p = $('p1');
  p.innerHTML = head('Na+ dose, Na2O and NaOH mass', 'Chapter 4, Eq. 4.1 and 4.2, Worked Examples 4.1, 4.3 and 4.5; Chapter 7, Table 7.3') +
  block('A. Na+ % of binder to NaOH to weigh', F('a_u', 'Units', 'si', { opts: UOPT }) + F('a_b', 'Binder mass <span class="u" id="a_bu">(g)</span>', 450) + F('a_n', 'Na+ dose, % of binder mass', 10) + F('a_p', 'NaOH purity (%)', 99.09, { hint: 'Use the purity on your bag or certificate. The book uses 99.09 (Table 4.2) and 97 to 98.4 for other flakes.' }), 'p1a') +
  block('B. NaOH mass known: what Na+ % is that?', F('b_n', 'NaOH mass <span class="u" id="b_nu">(g)</span>', 80) + F('b_b', 'Binder mass <span class="u" id="b_bu">(g)</span>', 450, { hint: 'Worked Example 4.1 back-check: 80 g in 450 g of fly ash.' }), 'p1b') +
  block('C. Molarity to NaOH mass, and its heat', F('c_m', 'Molarity (mol/L)', 10) + F('c_p', 'NaOH purity (%)', 98.4) + F('c_v', 'Volume <span class="u">(L)</span>', 1, { hint: 'US gallons are shown in the result.' }), 'p1c') +
  block('D. Heat and concentration of a NaOH solution you make', F('d_n', 'NaOH mass (g)', 80) + F('d_w', 'Water mass (g)', 140, { hint: 'Worked Example 4.3 (Lab study 1): 80 g NaOH in 140 g water.' }), 'p1d') +
  block('E. One-part route: sodium metasilicate for the same Na+', F('e_b', 'Binder mass (g)', 450) + F('e_n', 'Na+ dose, % of binder mass', 10) + F('e_w', 'Mix water without the activator (g)', 300), 'p1e');
  $('a_u').addEventListener('change', () => { const u = $('a_u').value === 'us' ? 'lb' : 'g'; $('a_bu').textContent = '(' + u + ')'; $('a_b').value = u === 'lb' ? 2000 : 450; });
  live('p1', [['p1a', m1a], ['p1b', m1b], ['p1c', m1c], ['p1d', m1d], ['p1e', m1e]]);
}
function m1a() {
  const us = $('a_u').value === 'us', u = us ? 'lb' : 'g', b = num('a_b'), n = num('a_n'), pu = num('a_p'), r = C.naohFromNa(b, n, pu);
  const alt = us ? C.lbToG(r.weigh) + ' g' : C.toOz(r.weigh) + ' oz';
  const rows = [6, 8, 10, 12].map(x => { const q = C.naohFromNa(b, x, pu); return [x + ' %', nf(q.na, 1), nf(q.pure, 1), nf(q.weigh, 1), nf(q.na2oPct, 1) + ' %', nf(q.mol, 2)]; });
  return '<h3>Result</h3>' + BIG([KPI('NaOH to weigh', nf(r.weigh, 1) + ' ' + u), KPI('Na2O, % of binder', nf(r.na2oPct, 1) + ' %'), KPI('Pure NaOH', nf(r.pure, 1) + ' ' + u)]) + NOTE('NaOH to weigh = ' + alt + '. Na+ in the solution is the Na+ the binder needs; the water in the flakes and bag is inside the purity.') +
    stepsHTML([['Na+ mass', ['Na = binder × dose / 100 = ' + b + ' × ' + n + ' / 100 = ' + nf(r.na, 1) + ' ' + u]],
      ['Pure NaOH (Eq. 4.2)', ['NaOH = Na × 40.00 / 22.99 = ' + nf(r.na, 1) + ' × 1.74 = ' + nf(r.pure, 1) + ' ' + u]],
      ['Correct for purity', ['NaOH to weigh = ' + nf(r.pure, 1) + ' / ' + nf(pu / 100, 4) + ' = ' + nf(r.weigh, 1) + ' ' + u]],
      ['Na2O equivalent', ['Na2O = Na × 61.98 / (2 × 22.99) = ' + nf(r.na, 1) + ' × 1.348 = ' + nf(r.na2o, 1) + ' ' + u, 'Na2O % of binder = ' + nf(r.na2o, 1) + ' / ' + b + ' × 100 = ' + nf(r.na2oPct, 1) + ' %']]]) +
    '<h3 class="sub">Dose table for this binder</h3>' + cleanTable(['Na+ dose', 'Na+ ' + u, 'Pure NaOH ' + u, 'Weigh ' + u, 'Na2O % binder', 'mol NaOH'], rows);
}
function m1b() {
  const b = num('b_b'), x = num('b_n'), r = C.naFromNaOH(x, b);
  return '<h3>Result</h3>' + BIG([KPI('Na+, % of binder', nf(r.pct, 1) + ' %'), KPI('Na2O, % of binder', nf(r.na2oPct, 1) + ' %'), KPI('Na+ mass', nf(r.na, 2))]) +
    stepsHTML([['Na+ in the NaOH', ['Na = NaOH × 22.99 / 40.00 = ' + x + ' × 0.575 = ' + nf(r.na, 2)]], ['Dose', ['Na+ % = ' + nf(r.na, 2) + ' / ' + b + ' × 100 = ' + nf(r.pct, 1) + ' %']]]) + NOTE('The same unit for NaOH and binder (g with g, or lb with lb).');
}
function m1c() {
  const Mv = num('c_m'), pu = num('c_p'), v = num('c_v'), r = C.molarity(Mv, pu, v), gal = C.galOf(v);
  return '<h3>Result</h3>' + BIG([KPI('NaOH to weigh per L', nf(r.weigh, 1) + ' g'), KPI('For ' + nf(v, 2) + ' L', nf(r.weighV, 1) + ' g'), KPI('Heat per L', nf(r.Q, 0) + ' kJ')]) +
    NOTE('Volume ' + nf(v, 2) + ' L = ' + nf(gal, 3) + ' US gal. NaOH to weigh = ' + nf(C.hu(r.weighV / 453.59237, 2), 2) + ' lb (' + nf(C.hu(r.weighV / 28.349523, 1), 1) + ' oz). Heat per L = ' + r.QBtu + ' Btu.') +
    stepsHTML([['Pure NaOH per litre (Worked Example 4.3)', ['NaOH = M × 40.00 = ' + Mv + ' × 40.00 = ' + nf(r.pure, 1) + ' g']], ['Purity', ['NaOH to weigh = ' + nf(r.pure, 1) + ' / ' + nf(pu / 100, 4) + ' = ' + nf(r.weigh, 1) + ' g']],
      ['Heat released (strong solution)', ['ΔH = ' + nf(r.dH, 1) + ' kJ/mol (OxyChem Table 11, 232.9 cal/g at 5 mol water per mol NaOH, about 10 M)', 'Q = ' + Mv + ' × ' + nf(r.dH, 1) + ' = ' + nf(r.Q, 0) + ' kJ per litre (' + r.QBtu + ' Btu)']],
      ['If you used the dilute value', ['Q = ' + Mv + ' × 44.5 = ' + nf(r.Qdil, 0) + ' kJ (' + r.QdilBtu + ' Btu): a high estimate for a strong solution']]]) +
    NOTE('Dissolve NaOH in water in small portions, never the reverse, with eye and skin protection. The solution gets hot. See the safety section of Chapter 4.');
}
function m1d() {
  const x = num('d_n'), w = num('d_w'), r = C.heatMix(x, w);
  return '<h3>Result</h3>' + BIG([KPI('Concentration', nf(r.pct, 0) + ' % NaOH'), KPI('Molality', nf(r.molal, 1) + ' mol/kg'), KPI('Heat', nf(r.Q, 0) + ' kJ')]) +
    (r.inRange ? '' : NOTE('<span class="no">Outside the table range (3 to 5 mol water per mol NaOH): the heat is an extrapolation.</span>')) +
    stepsHTML([['Moles of NaOH', ['n(NaOH) = ' + x + ' / 40.00 = ' + nf(r.mol, 2) + ' mol']], ['Water per mole', ['n = (' + w + ' / 18.02) / ' + nf(r.mol, 2) + ' = ' + nf(r.n, 2) + ' mol water per mol NaOH']],
      ['Heat per gram (interpolated)', ['179.7 + (232.9 − 179.7) × (' + nf(r.n, 2) + ' − 3) / 2 = ' + nf(r.cal, 1) + ' cal/g']], ['Heat', ['Q = ' + x + ' × ' + nf(r.cal, 1) + ' × 4.184 / 1000 = ' + nf(r.Q, 0) + ' kJ (' + r.QBtu + ' Btu)', 'Dilute value: ' + nf(r.mol, 2) + ' × 44.5 = ' + nf(r.Qdil, 0) + ' kJ']],
      ['Strength of the solution', ['NaOH % = ' + x + ' / (' + x + ' + ' + w + ') × 100 = ' + nf(r.pct, 0) + ' %', 'molality = ' + nf(r.mol, 2) + ' / ' + nf(w / 1000, 3) + ' kg = ' + nf(r.molal, 1) + ' mol/kg']]]);
}
function m1e() {
  const b = num('e_b'), n = num('e_n'), w = num('e_w'), r = C.metasilicate(b, n, w);
  return '<h3>Result</h3>' + BIG([KPI('Metasilicate (anhydrous)', nf(r.ms, 1) + ' g'), KPI('Pentahydrate instead', nf(r.penta, 1) + ' g'), KPI('Water left to add', nf(r.wnew, 1) + ' g')]) +
    stepsHTML([['Na+ per gram of Na2SiO3', ['2 × 22.99 / 122.06 = ' + nf(r.frac, 4)]], ['Na+ needed', ['Na = ' + b + ' × ' + n + ' / 100 = ' + nf(r.na, 1) + ' g']],
      ['Anhydrous metasilicate', ['Na2SiO3 = ' + nf(r.na, 1) + ' / ' + nf(r.frac, 4) + ' = ' + nf(r.ms, 1) + ' g, carrying ' + nf(r.si, 1) + ' g SiO2']],
      ['Pentahydrate (Na2SiO3·5H2O)', ['Na+ per gram = 45.98 / 212.16 = ' + nf(r.frac5, 4), 'mass = ' + nf(r.na, 1) + ' / ' + nf(r.frac5, 4) + ' = ' + nf(r.penta, 1) + ' g, of which ' + nf(r.pw, 1) + ' g is crystal water', 'water to add = ' + w + ' − ' + nf(r.pw, 1) + ' = ' + nf(r.wnew, 1) + ' g']]]) +
    NOTE('Water/binder of the original mix: ' + nf(r.wb, 2) + '. Check the Na+ and water balance when your supplier gives a different hydrate.');
}

// ================= Module 2 =================
function grOpts() { return T.PQ.map(r => [r[0], r[0] + ' (ratio ' + r[1] + ', ' + r[2] + ' % SiO2, ' + r[3] + ' % Na2O)']).concat([['custom', 'Custom: enter oxide percentages below']]); }
function grade(pre) { const g = $(pre + '_g').value; if (g === 'custom') return { si: num(pre + '_si'), na: num(pre + '_na') }; const r = T.PQ.find(x => x[0] === g); return { si: r[2], na: r[3] }; }
const gradeFields = (pre, def) => F(pre + '_g', 'Silicate solution grade', def, { opts: grOpts(), full: true }) + F(pre + '_si', 'Custom SiO2 (%)', 28.7) + F(pre + '_na', 'Custom Na2O (%)', 8.9);
function mod2() {
  const p = $('p2');
  p.innerHTML = head('Silicate ratio, modulus Ms and water to solids', 'Chapter 4, Eq. 4.3 to 4.5, Table 4.1, Worked Examples 4.2 and 4.4; Chapter 7, Eq. 7.3, 7.5 and 7.6, Worked Examples 7.1, 7.2 and 7.6') +
  block('A. Silicate grade, Ms and blend to a target Ms', gradeFields('s', 'N') + F('s_t', 'Target Ms (SiO2/Na2O, molar)', 2.0) + F('s_p', 'NaOH purity (%)', 99.09) + F('s_b', 'Silicate solution to treat (g)', 150, { hint: 'Worked Example 4.2: grade N to Ms 2.0, 150 g.' }), 'p2a') +
  block('B. Water to solids and Ms of the blended activator', F('w_us', 'Units of the masses below', 'us', { opts: [['us', 'Pounds (Worked Example 4.4)'], ['si', 'Grams or kg']] }) + F('w_f', 'Binder (fly ash)', 100) + F('w_s', 'Silicate solution', 40) + F('w_n', 'NaOH flakes', 6) + F('w_w', 'Added water', 20) + gradeFields('w', 'N') + F('w_p', 'NaOH purity (%)', 99.09, { hint: 'Used only for the Na2O carried by NaOH. NaOH counts as solids as weighed.' }), 'p2b') +
  block('C. Liquid activator route (silicate and NaOH solution)', F('l_m', 'Mode', 'batch', { opts: [['batch', 'Lab batch of binder (Worked Example 7.2)'], ['m3', 'Concrete per m³, Method C (Worked Example 7.6)']] }) + F('l_b', 'Binder mass (g)', 450) + F('l_lf', 'Liquid to fly ash ratio, L/F', 0.35) + F('l_r', 'Silicate to NaOH solution ratio, R', 2.5) + F('l_mol', 'NaOH solution molarity', 8, { opts: Object.keys(T.NAOH_SOL).map(k => [k, k + ' M (' + T.NAOH_SOL[k] + ' g NaOH per kg solution)']) }) + F('l_rho', 'Concrete density (kg/m³)', 2400) + F('l_ag', 'Aggregate fraction (by mass)', 0.77) + gradeFields('l', 'D') + F('l_p', 'NaOH flake purity (%)', 97), 'p2c');
  $('s_g').value = 'N'; $('l_g').value = 'D'; const sync = () => { ['s', 'w', 'l'].forEach(x => { const c = $(x + '_g').value === 'custom'; $(x + '_si').disabled = !c; $(x + '_na').disabled = !c; }); };
  const fill = x => { const r = T.PQ.find(y => y[0] === $(x + '_g').value); if (r) { $(x + '_si').value = r[2]; $(x + '_na').value = r[3]; } };
  ['s', 'w', 'l'].forEach(x => { $(x + '_g').addEventListener('change', () => { fill(x); sync(); }); fill(x); });
  $('l_lf').value = 0.35; sync();
  const run = live('p2', [['p2a', m2a], ['p2b', m2b], ['p2c', m2c]]); sync(); run();
}
function m2a() {
  const g = grade('s'), t = num('s_t'), pu = num('s_p'), b = num('s_b'), s = C.silicateMs(g.si, g.na), r = C.blendMs(g.si, g.na, t, pu, b);
  const tab = C.pqTable();
  const rows = [3.0, 2.5, 2.0, 1.5, 1.0].map(x => { const q = C.blendMs(g.si, g.na, x, pu, 0); return q.needsNaOH ? [nf(x, 1), nf(q.add, 4), nf(q.weighDirect, 2), nf(q.water, 2), nf(q.naPct, 1) + ' %'] : [nf(x, 1), 'none', '', '', '']; });
  let out = '<h3>Result</h3>' + BIG([KPI('Ms of the silicate', nf(s.ms, 2)), KPI('Mass ratio SiO2/Na2O', nf(s.wr, 2)), KPI('Solids', nf(s.solids, 1) + ' %')]);
  if (r.needsNaOH) out += BIG([KPI('NaOH to add per 100 g', nf(r.weigh, 2) + ' g'), KPI('For ' + b + ' g', nf(r.perBatch, 1) + ' g'), KPI('Water formed', nf(r.water, 2) + ' g')]);
  else out += NOTE('<span class="no">The target Ms is at or above the Ms of this silicate: NaOH cannot raise it. Add silica or choose a lower target.</span>');
  out += stepsHTML([['Moles per 100 g of silicate', ['SiO2: ' + g.si + ' / 60.08 = ' + nf(s.sm, 4) + ' mol', 'Na2O: ' + g.na + ' / 61.98 = ' + nf(s.nm, 4) + ' mol']],
    ['Modulus Ms (Eq. 4.3)', ['Ms = ' + nf(s.sm, 4) + ' / ' + nf(s.nm, 4) + ' = ' + nf(s.ms, 2) + '; mass ratio ' + nf(s.wr, 2) + ' × 1.032 = ' + nf(s.msFromWr, 2)]]]);
  if (r.needsNaOH) out += stepsHTML([['Na2O needed for Ms ' + t, ['Na2O = ' + nf(r.sm, 4) + ' / ' + t + ' = ' + nf(r.need, 4) + ' mol', 'add = ' + nf(r.need, 4) + ' − ' + nf(r.nm, 4) + ' = ' + nf(r.add, 4) + ' mol Na2O']],
    ['NaOH for that Na2O', ['pure NaOH = 2 × ' + nf(r.add, 4) + ' × 40.00 = ' + nf(r.pure, 2) + ' g; with purity ' + pu + ' %: ' + nf(r.weigh, 2) + ' g', 'water formed = ' + nf(r.add, 4) + ' × 18.02 = ' + nf(r.water, 2) + ' g (2 NaOH give Na2O and H2O)']],
    ['Scale to the batch', [nf(r.weigh, 2) + ' × ' + b + ' / 100 = ' + nf(r.perBatch, 1) + ' g NaOH']]]);
  out += '<h3 class="sub">Targets for this grade, per 100 g of silicate</h3>' + cleanTable(['Target Ms', 'Na2O added, mol', 'NaOH to weigh, g', 'Water formed, g', 'Na+ in blend'], rows);
  out += '<h3 class="sub">Table 4.1: commercial grades</h3>' + cleanTable(['Grade', 'Mass ratio', 'SiO2 %', 'Na2O %', 'Solids %', 'Water %', 'Ms', 'Density g/cm³'], tab.map(x => [x.grade, nf(x.wr, 2), nf(x.SiO2, 1), nf(x.Na2O, 2), nf(x.solids, 1), nf(x.water, 1), nf(x.Ms, 2), nf(x.density, 2)]));
  return out;
}
function m2b() {
  const g = grade('w'), us = $('w_us').value === 'us', u = us ? 'lb' : 'g', f = num('w_f'), s = opt0('w_s'), n = opt0('w_n'), w = opt0('w_w'), pu = num('w_p');
  const r = C.waterSolids({ binder: f, sil: s, naoh: n, wadd: w, si: g.si, na: g.na, pur: pu });
  return '<h3>Result</h3>' + BIG([KPI('Water / solids', nf(r.ws, 2)), KPI('Ms of the activator', r.Ms == null ? 'no silicate' : nf(r.Ms, 2)), KPI('Na2O, % of binder', nf(r.na2oPct, 1) + ' %')]) +
    NOTE('Counting only the added water gives ' + nf(r.naive, 2) + ', which understates it: the water inside the silicate solution counts too. Liquid/binder = ' + nf(r.ls, 2) + '.') +
    stepsHTML([['Solids and water of the silicate', ['solids fraction = (' + g.si + ' + ' + g.na + ') / 100 = ' + nf(r.solFrac, 3), 'silicate solids = ' + s + ' × ' + nf(r.solFrac, 3) + ' = ' + nf(r.silS, 1) + ' ' + u + '; silicate water = ' + nf(r.silW, 1) + ' ' + u]],
      ['All water, all solids (Eq. 4.4)', ['W = added ' + w + ' + silicate ' + nf(r.silW, 1) + ' = ' + nf(r.W, 1) + ' ' + u, 'S = binder ' + f + ' + silicate solids ' + nf(r.silS, 1) + ' + NaOH ' + n + ' = ' + nf(r.S, 1) + ' ' + u, 'w/s = ' + nf(r.W, 1) + ' / ' + nf(r.S, 1) + ' = ' + nf(r.ws, 2)]],
      ['Oxides in the activator', ['SiO2 = ' + s + ' × ' + g.si + ' / 100 = ' + nf(r.siMass, 2) + ' ' + u, 'Na2O from silicate = ' + s + ' × ' + g.na + ' / 100 = ' + nf(r.naSil, 2), 'Na2O from NaOH = ' + n + ' × ' + pu + ' / 100 × 0.7748 = ' + nf(r.naNaOH, 2), 'Na2O total = ' + nf(r.naTot, 2) + ' (' + nf(r.na2oPct, 1) + ' % of binder)']],
      ['Modulus of the blend (Eq. 4.3 on the whole activator)', [r.Ms == null ? 'No silicate: Ms is not defined' : 'Ms = (' + nf(r.siMass, 2) + ' / 60.08) / (' + nf(r.naTot, 2) + ' / 61.98) = ' + nf(r.Ms, 2)]]]) +
    (us ? NOTE('Binder ' + f + ' lb = ' + nf(C.hu(f * 0.45359237, 1), 1) + ' kg. The ratios do not depend on the unit.') : '');
}
function m2c() {
  const g = grade('l'), mol = $('l_mol').value, lf = num('l_lf'), R = num('l_r'), pu = num('l_p'), m3 = $('l_m').value === 'm3';
  const r = m3 ? C.liquidM3(num('l_rho'), num('l_ag'), lf, R, mol, g, pu) : C.liquidBatch(num('l_b'), lf, R, mol, g, pu), u = m3 ? 'kg/m³' : 'g', FA = m3 ? r.FA : num('l_b');
  const st = [];
  if (m3) st.push(['Aggregate and paste (Eq. 7.5)', ['aggregate = ' + $('l_ag').value + ' × ' + $('l_rho').value + ' = ' + r.agg + ' kg/m³; fly ash plus liquid = ' + r.FL, 'fly ash = ' + r.FL + ' / (1 + ' + lf + ') = ' + r.FA + '; liquid = ' + r.L]]);
  else st.push(['Liquid mass', ['L = ' + lf + ' × ' + FA + ' = ' + nf(r.L, 1) + ' g']]);
  st.push(['Silicate and NaOH solution (R = ' + R + ')', ['NaOH solution = ' + nf(r.L, m3 ? 0 : 1) + ' / (1 + ' + R + ') = ' + nf(r.nsol, m3 ? 0 : 1) + ' ' + u, 'silicate = ' + nf(r.L, m3 ? 0 : 1) + ' − ' + nf(r.nsol, m3 ? 0 : 1) + ' = ' + nf(r.sil, m3 ? 0 : 1) + ' ' + u]]);
  st.push(['Parts of each liquid', ['silicate: SiO2 ' + nf(r.silParts.SiO2, 1) + ', Na2O ' + nf(r.silParts.Na2O, 1) + ', solids ' + nf(r.silParts.solids, 1) + ', water ' + nf(r.silParts.water, 1), 'NaOH solution (' + mol + ' M = ' + nf(r.frac, 3) + ' solids): solids ' + nf(r.naohParts.solids, 1) + ', water ' + nf(r.naohParts.water, 1)]]);
  st.push(['Na2O, Na+ and Ms', ['Na2O from NaOH = ' + nf(r.naohParts.solids, 1) + ' × 0.7748 = ' + nf(r.na2oN, 1), 'Na2O total = ' + nf(r.silParts.Na2O, 1) + ' + ' + nf(r.na2oN, 1) + ' = ' + nf(r.na2o, 1) + ' (' + nf(r.na2oPct, 1) + ' % of fly ash)', 'Na+ = ' + nf(r.na2o, 1) + ' × 45.98 / 61.98 = ' + nf(r.na, 1) + ' (' + nf(r.naPct, 1) + ' % of fly ash)', 'Ms = (' + nf(r.silParts.SiO2, 1) + ' / 60.08) / (' + nf(r.na2o, 1) + ' / 61.98) = ' + nf(r.Ms, 2)]]);
  st.push(['Water to solids', ['W = ' + nf(r.silParts.water, 1) + ' + ' + nf(r.naohParts.water, 1) + ' = ' + nf(r.W, 1), 'S = ' + FA + ' + ' + nf(r.silParts.solids, 1) + ' + ' + nf(r.naohParts.solids, 1) + ' = ' + nf(r.S, 1), 'w/s = ' + nf(r.ws, 2)]]);
  st.push(['NaOH flakes to weigh', ['flakes = ' + nf(r.naohParts.solids, 1) + ' / ' + nf(pu / 100, 2) + ' = ' + nf(r.flakes, 1) + ' ' + u + ', dissolved in ' + nf(r.solWater, 1) + ' ' + u + ' of water']]);
  const lb = m3 ? NOTE('Per yd³: fly ash ' + Math.round(C.hu(r.FA * KG, 0)) + ', aggregate ' + Math.round(C.hu(r.agg * KG, 0)) + ', silicate ' + Math.round(C.hu(r.sil * KG, 0)) + ', NaOH solution ' + Math.round(C.hu(r.nsol * KG, 0)) + ' lb (1 kg/m³ = 1.6856 lb/yd³).') : NOTE('Batch of ' + FA + ' g binder = ' + nf(C.hu(FA / 453.59237, 3), 3) + ' lb.');
  return '<h3>Result</h3>' + BIG([KPI('Silicate', nf(r.sil, m3 ? 0 : 1) + ' ' + u), KPI('NaOH solution', nf(r.nsol, m3 ? 0 : 1) + ' ' + u), KPI('w/s', nf(r.ws, 2)), KPI('Ms', nf(r.Ms, 2))]) + lb + stepsHTML(st);
}

// ================= Module 3 =================
const OXN = [['SiO2', 'SiO2'], ['Al2O3', 'Al2O3'], ['CaO', 'CaO'], ['Na2O', 'Na2O'], ['Fe2O3', 'Fe2O3']];
function oxF(pre, v) { return OXN.map((o, i) => F(pre + o[0], o[1] + ' (%)', v[i])).join(''); }
function ox(pre) { const o = {}; OXN.forEach(k => { o[k[0]] = opt0(pre + k[0]); }); if (!(o.SiO2 > 0)) throw new Error('Enter SiO2 for ' + pre.toUpperCase() + '.'); return o; }
function mod3() {
  const p = $('p3');
  p.innerHTML = head('Oxide analysis to molar ratios', 'Chapter 2, Eq. 2.1 to 2.4, Worked Examples 2.2 and 2.3; Chapter 3, Worked Example 3.2') +
  block('A. One binder, or a blend of two', '<div class="f full"><small class="h">Material A: Worked Example 2.2 (Paka et al. 2026 fly ash, as printed). Material B is used only when its share is above zero (Worked Example 3.2: fly ash and slag 50/50).</small></div>' + oxF('x', [51.7, 26.1, 2.75, 0.64, 6.9]) + F('x_wa', 'Share of A (mass %)', 100) +
    '<div class="f full"><small class="h">Material B</small></div>' + oxF('y', [39.19, 10.04, 34.33, 0, 1.43]) + F('y_wb', 'Share of B (mass %)', 0), 'p3a') +
  block('B. Complete mix: ratios with the activator', F('m_a', 'Binder mass (g)', 450) + F('m_w', 'Water in the mix (g)', 150, { hint: 'All added water, including the water of NaOH solution.' }) + F('m_n', 'Na+ from NaOH, % of binder', 14) +
    '<div class="f full"><small class="h">Binder oxides (percent of binder mass): Worked Example 2.3 uses the class F ash of Atis et al. (2015).</small></div>' + F('m_si', 'SiO2 (%)', 61.81) + F('m_al', 'Al2O3 (%)', 19.54) + F('m_na', 'Na2O in the binder (%)', 2.43) +
    '<div class="f full"><small class="h">Optional silicate solution (no printed check value; same stoichiometry)</small></div>' + F('m_s', 'Silicate solution (g)', 0) + F('m_ssi', 'Silicate SiO2 (%)', 28.7) + F('m_sna', 'Silicate Na2O (%)', 8.9), 'p3b');
  live('p3', [['p3a', m3a], ['p3b', m3b]]);
}
function m3a() {
  const wa = opt0('x_wa'), wb = opt0('y_wb'), A = ox('x');
  let o = A, lead = '';
  if (wb > 0) { const B = ox('y'); o = C.blendOx([{ w: wa, ox: A }, { w: wb, ox: B }]); lead = '<h3 class="sub">Blend of ' + nf(wa, 0) + ' / ' + nf(wb, 0) + '</h3>' + cleanTable(['Oxide', 'A %', 'B %', 'Blend %'], ['SiO2', 'Al2O3', 'CaO', 'Na2O', 'Fe2O3'].map(k => [k, nf(A[k], 2), nf(B[k], 2), nf(o[k], 1)])); }
  const r = C.oxideRatios(o);
  return '<h3>Result</h3>' + BIG([KPI('Si/Al (atoms)', nf(r.SiAl, 2)), KPI('SiO2/Al2O3 (mol)', nf(r.SiO2Al2O3, 2)), KPI('Ca/Si (atoms)', nf(r.CaSi, 2))]) +
    stepsHTML([['Moles of oxide per 100 g', ['SiO2: ' + nf(o.SiO2, wb > 0 ? 1 : 2) + ' / 60.08 = ' + nf(r.nSiO2, 4), 'Al2O3: ' + nf(o.Al2O3, wb > 0 ? 1 : 2) + ' / 101.96 = ' + nf(r.nAl2O3, 4) + '; Al atoms = 2 × ' + nf(r.nAl2O3, 4) + ' = ' + nf(r.nAl, 4), 'CaO: ' + nf(o.CaO, wb > 0 ? 1 : 2) + ' / 56.08 = ' + nf(r.nCaO, 4), 'Na2O: ' + nf(o.Na2O, 2) + ' / 61.98 = ' + nf(r.nNa2O, 4)]],
      ['Ratios', ['Si/Al = ' + nf(r.nSiO2, 4) + ' / ' + nf(r.nAl, 4) + ' = ' + nf(r.SiAl, 2), 'SiO2/Al2O3 = ' + nf(r.nSiO2, 4) + ' / ' + nf(r.nAl2O3, 4) + ' = ' + nf(r.SiO2Al2O3, 2) + ' (twice the Si/Al)', 'Ca/Si = ' + nf(r.nCaO, 4) + ' / ' + nf(r.nSiO2, 4) + ' = ' + nf(r.CaSi, 3), 'Na/Al carried by the binder = 2 × ' + nf(r.nNa2O, 4) + ' / ' + nf(r.nAl, 4) + ' = ' + nf(r.NaAlAsh, 3)]]]) + lead +
    NOTE('Oxide analyses are of the binder as received. The Si/Al of the whole mix also depends on the activator: use part B.');
}
function m3b() {
  const r = C.mixRatios({ ash: num('m_a'), water: opt0('m_w'), naPct: opt0('m_n'), SiO2: num('m_si'), Al2O3: num('m_al'), Na2O: opt0('m_na'), sil: opt0('m_s'), silSi: opt0('m_ssi'), silNa: opt0('m_sna') });
  const sil = opt0('m_s') > 0;
  return '<h3>Result</h3>' + BIG([KPI('SiO2/Al2O3', nf(r.SiO2Al2O3, 2)), KPI('Na2O/Al2O3', nf(r.Na2OAl2O3, 2)), KPI('H2O/Na2O', nf(r.H2ONa2O, 2))]) +
    NOTE('Si/Al = ' + nf(r.SiAl, 2) + ' (about ' + nf(r.SiAlAbout, 1) + '). Na/Al from the NaOH alone = ' + nf(r.NaAlAct, 2) + '. If the water made when NaOH becomes Na2O is also counted, H2O/Na2O = ' + nf(r.H2ONa2Oalt, 2) + '.') +
    stepsHTML([['Mass of each oxide in the binder', ['SiO2 = ' + $('m_si').value + ' / 100 × ' + $('m_a').value + ' = ' + nf(r.gSi, 1) + ' g', 'Al2O3 = ' + $('m_al').value + ' / 100 × ' + $('m_a').value + ' = ' + nf(r.gAl, 1) + ' g', 'Na2O in the binder = ' + nf(r.gNaAsh, 1) + ' g']],
      ['Moles', ['n(SiO2) = ' + nf(r.gSi, 1) + ' / 60.08 = ' + nf(r.nSi, 3) + (sil ? ' (with the silicate)' : ''), 'n(Al2O3) = ' + nf(r.gAl, 1) + ' / 101.96 = ' + nf(r.nAl, 3)]],
      ['Na2O from the activator', ['Na+ = ' + $('m_n').value + ' / 100 × ' + $('m_a').value + ' = ' + nf(r.gNa, 1) + ' g = ' + nf(r.nNa, 3) + ' mol', 'as Na2O: ' + nf(r.nNa, 3) + ' / 2 = ' + nf(r.nAct, 3) + ' mol; binder Na2O ' + nf(r.nAsh, 3) + ' mol; total ' + nf(r.nNa2O, 3) + ' mol']],
      ['Water', ['n(H2O) = ' + $('m_w').value + ' / 18.02 = ' + nf(r.nH2O, 3) + ' mol' + (sil ? ' (including silicate water ' + nf(r.silWater, 1) + ' g)' : '')]],
      ['Molar ratios', ['SiO2/Al2O3 = ' + nf(r.nSi, 3) + ' / ' + nf(r.nAl, 3) + ' = ' + nf(r.SiO2Al2O3, 2), 'Na2O/Al2O3 = ' + nf(r.nNa2O, 3) + ' / ' + nf(r.nAl, 3) + ' = ' + nf(r.Na2OAl2O3, 2), 'H2O/Na2O = ' + nf(r.nH2O, 3) + ' / ' + nf(r.nNa2O, 3) + ' = ' + nf(r.H2ONa2O, 2)]]]);
}

// ================= Module 4 =================
const TYPES = [['fa', 'Binder (fly ash, pumice, other)'], ['slag', 'Slag'], ['sand', 'Sand or aggregate'], ['naoh', 'NaOH'], ['sil', 'Silicate solution'], ['water', 'Water'], ['oth', 'Other (SP, fibers)']];
const PRE = {
  SF0: { rho: 2190, rows: [['Fly ash', 'fa', 450], ['Fine sand', 'sand', 1350], ['NaOH', 'naoh', 80], ['Water', 'water', 140]], txt: 'Worked Examples 7.8 and 7.9 (Lab study 1, mix SF0, 75 °C, 48 h).' },
  K3: { rho: 2162, rows: [['Fly ash', 'fa', 450], ['Sand', 'sand', 1350], ['NaOH', 'naoh', 80], ['Water', 'water', 130]], txt: 'Table 7.10, mix K3.' },
  F50: { rho: 1390, rows: [['Fly ash', 'fa', 225], ['Slag', 'slag', 225], ['Pumice', 'sand', 650], ['Na2SiO3 (dry)', 'sil', 95.6], ['Water', 'water', 300]], txt: 'Table 7.10, F50S50N8 (metasilicate computed by Eq. 4.5).' },
  PER: { rho: 950, rows: [['Fly ash', 'fa', 450], ['Expanded perlite', 'sand', 220], ['NaOH', 'naoh', 79.0], ['Water', 'water', 105], ['Superplasticizer', 'oth', 6]], txt: 'Table 7.10, perlite reference mix.' },
  CUS: { rho: 2200, rows: [['Binder', 'fa', 450], ['Sand', 'sand', 1350], ['NaOH', 'naoh', 80], ['Water', 'water', 140]], txt: 'Your own lab batch: type the masses and the measured fresh unit weight.' }
};
let last4 = null;
function mod4() {
  const p = $('p4'), NR = 7;
  let rows = ''; for (let i = 0; i < NR; i++) rows += '<div class="rowg"><input type="text" id="r' + i + 'n" aria-label="Ingredient ' + (i + 1) + '"><select id="r' + i + 't" aria-label="Type ' + (i + 1) + '">' + TYPES.map(t => '<option value="' + t[0] + '">' + t[1] + '</option>').join('') + '</select><input type="number" id="r' + i + 'm" step="any" inputmode="decimal" aria-label="Mass ' + (i + 1) + ' in grams"></div>';
  p.innerHTML = head('Lab batch to 1 m³ and 1 yd³', 'Chapter 7, Eq. 7.7, Worked Examples 7.8 and 7.9, Tables 7.10 to 7.12') +
  '<div class="grid"><div class="card"><h3>Lab batch</h3><div class="fields">' + F('q_p', 'Start from', 'SF0', { full: true, opts: [['SF0', 'SF0 fly ash mortar'], ['K3', 'K3 fly ash mortar'], ['F50', 'F50S50N8 pumice mortar'], ['PER', 'Perlite reference mortar'], ['CUS', 'My own batch']] }) +
    '<div class="f full"><label>Ingredient, type, mass of the lab batch (g)</label>' + rows + '<small class="h">Leave unused rows empty. Masses of every ingredient in the same unit (g).</small></div>' +
    F('q_r', 'Fresh unit weight (kg/m³)', 2190, { hint: 'Measured on the fresh mix, or the published value.' }) + F('q_f', 'Mixer volume <span class="u">(ft³)</span>', 1.5, { hint: 'For a mixer batch from the yd³ masses (Worked Example 7.9).' }) + F('q_n', 'Number of lab batches for the yield', 1) + '</div><p class="note" id="q_txt"></p></div><div class="card out" id="p4a" aria-live="polite"></div></div>';
  const load = k => { const d = PRE[k]; $('q_r').value = d.rho; for (let i = 0; i < NR; i++) { const r = d.rows[i]; $('r' + i + 'n').value = r ? r[0] : ''; $('r' + i + 't').value = r ? r[1] : 'oth'; $('r' + i + 'm').value = r ? r[2] : ''; } $('q_txt').textContent = d.txt; };
  $('q_p').addEventListener('change', () => load($('q_p').value)); load('SF0');
  live('p4', [['p4a', m4]]);
}
function m4() {
  const rows = []; for (let i = 0; i < 7; i++) { const m = parseFloat($('r' + i + 'm').value); if (isFinite(m) && m > 0) rows.push({ n: $('r' + i + 'n').value || ('Ingredient ' + (i + 1)), t: $('r' + i + 't').value, m }); }
  if (!rows.length) throw new Error('Enter at least one ingredient mass.');
  const rho = num('q_r'), ft = opt0('q_f'), nb = Math.max(1, Math.round(opt0('q_n') || 1)), r = C.scaleBatch(rows.map(x => x.m), rho, ft), y = C.labYield(r.sum, rho, nb);
  last4 = { rows, r, rho };
  const body = rows.map((x, i) => [esc(x.n), nf(x.m, 1), nf(r.m3[i], 1), r.yd3[i].toLocaleString('en-US')].concat(ft > 0 ? [nf(r.mixer[i], 1)] : []));
  const tot = ['Total', nf(r.sum, 1), nf(r.total, 1), r.totalYd3.toLocaleString('en-US')].concat(ft > 0 ? [nf(r.mixerTotal, 1)] : []);
  return '<h3>Result</h3>' + BIG([KPI('Scale factor k', nf(r.k, 4)), KPI('Batch mass', nf(r.sum, 1) + ' g'), KPI('Batch volume', nf(C.hu(r.sum / rho, 2), 2) + ' L')]) +
    '<div class="tw">' + cleanTable(['Ingredient', 'Lab batch, g', 'Per m³, kg', 'Per yd³, lb'].concat(ft > 0 ? ['Mixer ' + nf(ft, 1) + ' ft³, lb'] : []), body, tot) + '</div>' +
    NOTE('Unit weight ' + nf(rho, 0) + ' kg/m³ = ' + nf(r.rhoLbFt3, 1) + ' lb/ft³. Round batch masses only at the end. After the first site batch, measure the yield and correct k (Chapter 7).') +
    '<p class="noprint"><button class="btn" type="button" id="send5">Send these masses to the CO₂ module</button></p>' +
    stepsHTML([['Sum of the lab batch', ['Σm = ' + rows.map(x => nf(x.m, 1)).join(' + ') + ' = ' + nf(r.sum, 1) + ' g']], ['Scale factor (Eq. 7.7)', ['k = ρ / Σm = ' + nf(rho, 0) + ' / ' + nf(r.sum, 1) + ' = ' + nf(r.k, 4) + ' (kg/m³ per g of lab batch)']],
      ['Per m³', ['M = k × m for each ingredient, 1 decimal (first row: ' + nf(r.k, 4) + ' × ' + nf(rows[0].m, 1) + ' = ' + nf(r.m3[0], 1) + ' kg)']],
      ['Per yd³', ['lb/yd³ = kg/m³ × 1.6856, whole pounds (first row: ' + nf(r.m3[0], 1) + ' × 1.6856 = ' + r.yd3[0] + ' lb)']]].concat(ft > 0 ? [['Mixer batch', ['fraction of 1 yd³ = ' + nf(ft, 2) + ' / 27 = ' + nf(r.fr, 4) + '; mixer lb = lb/yd³ × ' + nf(ft, 2) + ' / 27, 1 decimal']]] : [])) +
    '<h3 class="sub">Yield of ' + nb + ' lab batch' + (nb > 1 ? 'es' : '') + '</h3>' + cleanTable(['Volume, L', 'Mass, kg', 'Prisms 40×40×160', 'Cubes 50 mm', 'Cubes 100 mm', 'Cylinders 100×200'], [[nf(y.L, 2), nf(y.mass, 2), y.prisms, y.cubes50, y.cubes100, y.cyl]]) + NOTE('Specimens from 90 % of the volume; the rest covers the flow test and losses (Table 7.11).');
}

// ================= Module 5 =================
const ROWS5 = [['Fly ash', 'kg', 'fa', 0], ['Slag', 'kg', 'slag', 0], ['Sand or aggregate', 'kg', 'sand', 0], ['NaOH (flakes)', 'kg', 'naoh', 0.886, 1.43], ['Sodium silicate solution', 'kg', 'sil', 0.4], ['Water', 'kg', 'water', 0], ['Other material', 'kg', 'oth', 0], ['Transport', 't·km', null, 0], ['Electricity or fuel', 'kWh', null, 0]];
function mod5() {
  const p = $('p5');
  let rows = '<div class="rowg5"><span class="cap">Line</span><span class="cap">Quantity per m³</span><span class="cap">Factor, kg CO₂-eq per unit</span><span class="cap">Alt. factor (optional)</span><span class="cap">Unit</span></div>';
  ROWS5.forEach((r, i) => { rows += '<div class="rowg5"><input type="text" id="k' + i + 'n" value="' + esc(r[0]) + '" aria-label="Line ' + (i + 1) + '"><input type="number" id="k' + i + 'q" step="any" inputmode="decimal" aria-label="Quantity ' + (i + 1) + '"><input type="number" id="k' + i + 'f" step="any" inputmode="decimal" value="' + r[3] + '" aria-label="Factor ' + (i + 1) + '"><input type="number" id="k' + i + 'a" step="any" inputmode="decimal" value="' + (r[4] == null ? '' : r[4]) + '" aria-label="Alternative factor ' + (i + 1) + '"><input type="text" id="k' + i + 'u" value="' + r[1] + '" aria-label="Unit ' + (i + 1) + '"></div>'; });
  p.innerHTML = head('CO₂ per m³ and per MPa', 'Chapter 11, Eq. 11.1, Worked Examples 11.1 to 11.3, Table 11.2') +
  '<p class="warn" role="note"><b>Replace the default emission factors.</b> The numbers pre-filled below are examples: the NaOH range is the Europe membrane to global diaphragm value printed in Chapter 11 (Habert and Ouellet-Plamondon 2016), and the silicate value is that paper\'s 1.08 per kg of solids converted to a 37 % solution (0.40 per kg of solution). Factors for fly ash, sand, transport and the rest are left at zero because no single value is right for every region, supplier and system boundary. Enter your own sourced factors before you quote any result. This is not a life cycle assessment.</p>' +
  block('A. Per m³ per MPa to per m³, and the reduction (Eq. 11.1)', '<div class="f full"><small class="h">Worked Example 11.1 values (Lab study 1: Portland cement mortar and mix SF2). Replace with your own figures.</small></div>' + F('a_rg', 'Reference: kg CO₂-eq per m³ per MPa', 11.359) + F('a_rf', 'Reference strength (MPa)', 47) + F('a_mg', 'Your mix: kg CO₂-eq per m³ per MPa', 6.271) + F('a_mf', 'Your mix strength (MPa)', 64.1), 'p5a') +
  '<div class="grid"><div class="card"><h3>B. Inventory per m³ of mix</h3>' + rows + '<div class="fields" style="margin-top:.6rem">' + F('k_fc', 'Strength for the per MPa figure (MPa)', 0, { hint: 'Leave at 0 to skip.' }) + F('k_ref', 'Known total to compare the activator with (kg per m³)', 402, { hint: 'Worked Example 11.2: 402.0 for SF0 (Ergeshov 2025). 0 to skip.' }) + '</div><p class="noprint"><button class="btn" type="button" id="load4">Load the masses from module 4</button></p></div><div class="card out" id="p5b" aria-live="polite"></div></div>' +
  block('C. What if one factor changes? (Worked Example 11.3)', F('c_t', 'Total, kg CO₂-eq per m³', 453.0) + F('c_s', 'Share of the main contributor (%)', 56.7) + F('c_o', 'Old factor', 1.43) + F('c_n', 'New factor', 0.886, { hint: 'Worked Example 11.3: NaOH at 56.7 % of 453.0, factor 1.43 changed to 0.886.' }), 'p5c');
  const fill = () => {
    if (!last4) return; const sum = { fa: 0, slag: 0, sand: 0, naoh: 0, sil: 0, water: 0, oth: 0 };
    last4.rows.forEach((x, i) => { sum[x.t] += last4.r.m3[i]; });
    ROWS5.forEach((r, i) => { if (r[2]) $('k' + i + 'q').value = sum[r[2]] > 0 ? C.hu(sum[r[2]], 1) : ''; });
    run();
  };
  $('load4').addEventListener('click', fill);
  const run = live('p5', [['p5a', m5a], ['p5b', m5b], ['p5c', m5c]]);
  // default: SF0 per m3 from the printed Worked Example 7.8
  const d = C.scaleBatch([450, 1350, 80, 140], 2190).m3; $('k0q').value = d[0]; $('k2q').value = d[1]; $('k3q').value = d[2]; $('k5q').value = d[3]; run();
}
function m5a() {
  const r = C.compare(num('a_rg'), num('a_rf'), num('a_mg'), num('a_mf'));
  return '<h3>Result</h3>' + BIG([KPI('Reduction per MPa', nf(r.redMpa, 1) + ' %'), KPI('Reduction per m³', nf(r.redM3, 1) + ' %'), KPI('Your mix per m³', nf(r.mixM3, 1) + ' kg')]) +
    NOTE('The same two mixes can look very different per MPa and per m³: the unit must match the question you ask (Table 11.2). Per yd³: reference ' + r.refLbYd + ' lb, your mix ' + r.mixLbYd + ' lb. Per ksi: reference ' + nf(r.refKsi, 1) + ', your mix ' + nf(r.mixKsi, 1) + ' lb per yd³ per ksi.') +
    stepsHTML([['Per m³ (Eq. 11.1)', ['reference = ' + $('a_rg').value + ' × ' + $('a_rf').value + ' = ' + nf(r.refM3, 1) + ' kg/m³', 'your mix = ' + $('a_mg').value + ' × ' + $('a_mf').value + ' = ' + nf(r.mixM3, 1) + ' kg/m³']],
      ['Reduction', ['per MPa: (1 − ' + $('a_mg').value + ' / ' + $('a_rg').value + ') × 100 = ' + nf(r.redMpa, 1) + ' %', 'per m³: (1 − ' + nf(r.mixM3, 1) + ' / ' + nf(r.refM3, 1) + ') × 100 = ' + nf(r.redM3, 1) + ' %']],
      ['US units', ['lb/yd³ = kg/m³ × 1.6856: ' + nf(r.refM3, 1) + ' → ' + r.refLbYd + ', ' + nf(r.mixM3, 1) + ' → ' + r.mixLbYd, 'lb per yd³ per ksi = kg per m³ per MPa × 11.62']]]);
}
function m5b() {
  const rows = ROWS5.map((r, i) => { const q = opt0('k' + i + 'q'), f = opt0('k' + i + 'f'), av = parseFloat($('k' + i + 'a').value); return { n: $('k' + i + 'n').value || r[0], u: $('k' + i + 'u').value, q, f, alt: isFinite(av) ? av : null, mat: r[2] }; });
  const fc = opt0('k_fc'), res = C.inventory(rows, fc), tr = opt0('k_ref');
  const miss = rows.filter(x => x.q > 0 && !(x.f > 0)).map(x => esc(x.n));
  const body = rows.map((x, i) => [esc(x.n), nf(x.q, 1) + ' ' + esc(x.u), nf(x.f, 3) + (x.alt != null ? ' to ' + nf(x.alt, 3) : ''), nf(res.rows[i].co2, 1), res.total > 0 ? nf(C.hu(res.rows[i].co2 / res.total * 100, 1), 1) + ' %' : '']);
  let out = '<h3>Result</h3>' + BIG([KPI('Total per m³', nf(res.total, 1) + ' kg'), KPI('Per yd³', res.lbYd + ' lb')].concat(fc > 0 ? [KPI('Per MPa', nf(res.perMpa, 2) + ' kg')] : []));
  if (miss.length) out += NOTE('<span class="no">Not counted: ' + miss.join(', ') + ' (factor is zero). Enter your sourced factor, or the total is too low.</span>');
  if (res.hi > res.lo) out += NOTE('With the alternative factors the total runs from ' + nf(res.lo, 1) + ' to ' + nf(res.hi, 1) + ' kg per m³.');
  out += '<div class="tw">' + cleanTable(['Line', 'Quantity', 'Factor', 'kg CO₂-eq', 'Share'], body, ['Total', '', '', nf(res.total, 1), '']) + '</div>';
  const n3 = rows[3];
  if (tr > 0 && n3.q > 0 && n3.alt != null) { const s = C.activatorShare(n3.q, Math.min(n3.f, n3.alt), Math.max(n3.f, n3.alt), tr); out += stepsHTML([['NaOH share of the known total (Worked Example 11.2)', [nf(n3.q, 1) + ' kg × ' + nf(Math.min(n3.f, n3.alt), 3) + ' = ' + nf(s.lo, 1) + ' kg and × ' + nf(Math.max(n3.f, n3.alt), 3) + ' = ' + nf(s.hi, 1) + ' kg', 'share of ' + nf(tr, 1) + ' kg: ' + nf(s.shLo, 1) + ' % to ' + nf(s.shHi, 1) + ' %']]]); }
  out += stepsHTML([['Each line', ['kg CO₂-eq = quantity × factor, 1 decimal; the total is their sum']], ['Per MPa and US units', ['per MPa = total / strength; lb/yd³ = kg/m³ × 1.6856' + (fc > 0 ? '; per ksi = per MPa × 11.62 = ' + nf(res.perKsi, 1) : '')]]]);
  return out;
}
function m5c() {
  const r = C.sensitivity(num('c_t'), num('c_s'), num('c_o'), num('c_n'));
  return '<h3>Result</h3>' + BIG([KPI('New total', nf(r.newt, 1) + ' kg'), KPI('Change', '−' + nf(r.cut, 1) + ' %'), KPI('New total, US', r.newtLb + ' lb/yd³')]) +
    stepsHTML([['Contributor and the rest', ['part = ' + $('c_t').value + ' × ' + $('c_s').value + ' / 100 = ' + nf(r.part, 1), 'rest = ' + $('c_t').value + ' − ' + nf(r.part, 1) + ' = ' + nf(r.rest, 1)]], ['Factor ratio', ['ratio = ' + $('c_n').value + ' / ' + $('c_o').value + ' = ' + nf(r.ratio, 3) + '; new part = ' + nf(r.part, 1) + ' × ' + nf(r.ratio, 3) + ' = ' + nf(r.newp, 1)]],
      ['New total', ['' + nf(r.rest, 1) + ' + ' + nf(r.newp, 1) + ' = ' + nf(r.newt, 1) + ' kg; reduction = (' + $('c_t').value + ' − ' + nf(r.newt, 1) + ') / ' + $('c_t').value + ' = ' + nf(r.cut, 1) + ' %']]]) +
    NOTE('One factor can move the total by this much: report the factor, its source and its basis next to every result.');
}

// ================= tabs, print, send =================
function show(n) { for (let i = 1; i <= 5; i++) { const t = $('t' + i), on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('p' + i).hidden = !on; } }
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.id.slice(1)); });
document.querySelector('nav.tabs').addEventListener('keydown', e => {
  const cur = +document.querySelector('nav.tabs [aria-selected=true]').id.slice(1); let n = cur;
  if (e.key === 'ArrowRight') n = cur % 5 + 1; else if (e.key === 'ArrowLeft') n = (cur + 3) % 5 + 1; else if (e.key === 'Home') n = 1; else if (e.key === 'End') n = 5; else return;
  e.preventDefault(); show(n); $('t' + n).focus();
});
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); if (e.target.id === 'send5') { show(5); $('load4').click(); $('t5').focus(); } });
mod1(); mod2(); mod3(); mod4(); mod5();
const h = /^#t?([1-5])$/.exec(location.hash); if (h) show(+h[1]);
})();
