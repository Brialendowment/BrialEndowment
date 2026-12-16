(function () {
'use strict';
const C = GC, $ = id => document.getElementById(id);
const nf = (v, d) => (v == null || !isFinite(v) ? '–' : (d == null ? String(v) : C.rh(v, d).toFixed(d))).replace(/^-/, '−');
const n1 = v => nf(v, 1), n2 = v => nf(v, 2);
const big = v => (v == null || !isFinite(v) ? '–' : Number(v).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EQ = s => '<div class="eq">' + s + '</div>';
const NOTE = s => '<p class="note">' + s + '</p>';
const WARN = s => '<p class="warn">' + s + '</p>';
const KPI = (l, v, s) => '<div class="kpi"><span>' + l + '</span><strong>' + v + '</strong>' + (s ? '<span>' + s + '</span>' : '') + '</div>';
const BIG = a => '<div class="big">' + a.join('') + '</div>';
const LIMIT = '<p class="warn">' + C.NOTE + '</p>';
const GRID = 'grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))';

function F(id, label, val, o) {
  o = o || {};
  const hint = o.hint ? '<small class="h">' + o.hint + '</small>' : '', cls = 'f' + (o.full ? ' full' : '');
  if (o.opts) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
    o.opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + hint + '</div>';
  if (o.area) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="' + (o.rows || 6) + '" spellcheck="false" style="font:.86rem/1.45 var(--mono);white-space:pre;overflow:auto">' + esc(val) + '</textarea>' + hint + '</div>';
  if (o.type === 'text') return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input type="text" id="' + id + '" value="' + esc(val) + '" autocomplete="off">' + hint + '</div>';
  return '<div class="' + cls + '"><label for="' + id + '">' + label + (o.unit ? ' <span class="u">(' + o.unit + ')</span>' : '') + '</label><input type="number" id="' + id + '" value="' + val + '" step="any" inputmode="decimal">' + hint + '</div>';
}
function num(id) { const el = $(id), v = parseFloat(String(el.value).replace(',', '.')); if (!isFinite(v)) { const l = document.querySelector('label[for=' + id + ']'); throw new Error('Enter a number for "' + (l ? l.textContent.replace(/\s+/g, ' ').trim() : id) + '".'); } return v; }
function stepsHTML(st) { return '<ol class="steps">' + st.map(s => '<li><b>' + s[0] + '</b>' + s[1].map(x => x.indexOf('<') === 0 ? x : EQ(x)).join('') + '</li>').join('') + '</ol>'; }
function head(title, ref) { return '<div class="ph"><div><h2>' + title + '</h2><p class="ref">Book reference: ' + ref + '</p></div><button class="btn noprint" type="button" data-print>Print results</button></div>'; }
function block(title, fields, outId) { return '<div class="grid" style="' + GRID + '"><div class="card"><h3>' + title + '</h3><div class="fields">' + fields + '</div></div><div class="card out" id="' + outId + '" aria-live="polite"></div></div>'; }
function live(panel, pairs) {
  const run = () => pairs.forEach(p => { const out = $(p[0]); try { out.innerHTML = p[1](); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } });
  const el = $(panel); el.addEventListener('input', run); el.addEventListener('change', run); run(); return run;
}
const table = (cols, rows, tot) => '<div class="tw"><table><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + (tot ? '<tr class="tot">' + tot.map(c => '<td>' + c + '</td>').join('') + '</tr>' : '') + '</tbody></table></div>';
// "ratio, strength, slump" lines to a series; slump optional
function parseSeries(txt) {
  const out = [];
  String(txt).split(/\n/).forEach(line => {
    const p = line.trim().split(/[\s,;\t]+/).filter(Boolean); if (!p.length) return;
    const x = parseFloat(p[0].replace(',', '.')), y = parseFloat((p[1] || '').replace(',', '.')), s = p[2] != null ? parseFloat(p[2].replace(',', '.')) : null;
    if (isFinite(x) && isFinite(y)) out.push([x, y, isFinite(s) ? s : null]);
  });
  if (out.length < 2) throw new Error('Enter at least two lines of the series: ratio A/B, strength in MPa, and the slump in mm if known.');
  return out;
}
const seriesText = r => r.series.map(p => p[0].toFixed(2) + ', ' + p[1] + (p[2] != null ? ', ' + p[2] : '')).join('\n');
const ROUTE_OPTS = [['pavithra', C.ROUTES.pavithra.name], ['reddy', C.ROUTES.reddy.name]];

// ================= Tab 1: target mean strength and the ratio =================
function mod1() {
  $('p1').innerHTML = head('Target mean and A/B', 'Chapter 6, Section 6.3, Equations 6.4 and 6.5, Worked Example 6.1 and Figure 6.3') +
  NOTE('A mix is designed for an average above the specified strength. Equation 6.4 sets that margin from the standard deviation of your own records; Equation 6.5 then reads the activator to binder ratio A/B off a strength series.') +
  block('Requirement and records', F('a_fc', 'Specified strength f<sub>c</sub>', 40, { unit: 'MPa' }) + F('a_s', 'Standard deviation s of your records', 3.5, { unit: 'MPa', hint: 'From at least 30 results of a similar mix of the same plant.' }) +
    F('a_n', 'Results averaged, n', 3) + F('a_p', 'Chance the average falls below f<sub>c</sub>', 1, { unit: '%', hint: '1 in 100 gives z = 2.326.' }) +
    F('a_route', 'Strength series', 'pavithra', { full: true, opts: ROUTE_OPTS.concat([['own', 'My own series']]) }) +
    F('a_ser', 'Series: A/B, strength (MPa), slump (mm)', seriesText(C.ROUTES.pavithra), { full: true, area: true, rows: 6, hint: 'One tested mix per line. Strength falls as A/B rises.' }) +
    F('a_s2', 'Compare with a second s', 5, { unit: 'MPa', hint: 'Example 6.1 step 5 uses 5 MPa.' }), 'p1a');
  $('a_route').addEventListener('change', () => { const r = C.ROUTES[$('a_route').value]; if (r) $('a_ser').value = seriesText(r); });
  $('a_ser').addEventListener('input', () => { $('a_route').value = 'own'; });
  live('p1', [['p1a', m1]]);
}
function m1() {
  const fc = num('a_fc'), s = num('a_s'), n = Math.round(num('a_n')), p = num('a_p') / 100;
  if (!(s > 0) || n < 1 || !(p > 0 && p < 0.5)) throw new Error('Use s above zero, n of 1 or more and a chance between 0 and 50%.');
  const t = C.target(fc, s, n, p), t2 = C.target(fc, num('a_s2'), n, p), ser = parseSeries($('a_ser').value), r = C.ratioFor(ser, t.fcr);
  let out = '<h3>Result</h3>' + BIG([KPI('Target mean f<sub>cr</sub>', n1(t.fcr) + ' MPa', big(t.psi.fcr).replace('.0', '') + ' psi'), KPI('Margin', n1(t.marg) + ' MPa', 'z = ' + nf(t.z, 3)),
    KPI('A/B for the target', r.ok ? nf(r.ab, 2) : '–', r.ok ? 'tested point on the strong side: ' + nf(r.tested, 2) : 'outside the series')]);
  out += stepsHTML([['Spread of the average of ' + n, ['s / √' + n + ' = ' + s + ' / ' + nf(t.sq, 3) + ' = ' + nf(t.sn, 3) + ' MPa']],
    ['Margin and target (Eq. 6.4)', ['z = ' + nf(t.z, 3) + ' for ' + nf(p * 100, 2).replace(/\.?0+$/, '') + ' in 100; ' + nf(t.z, 3) + ' × ' + nf(t.sn, 3) + ' = ' + n1(t.marg) + ' MPa; f<sub>cr</sub> = ' + fc + ' + ' + n1(t.marg) + ' = ' + n1(t.fcr) + ' MPa']],
    ['In psi (1 MPa = 145.04 psi, nearest 10 psi)', [fc + ' × 145.04 = ' + big(t.psi.fcRaw).replace('.0', '') + ' → ' + big(t.psi.fc).replace('.0', '') + ' psi; ' + n1(t.fcr) + ' × 145.04 = ' + big(t.psi.fcrRaw).replace('.0', '') + ' → ' + big(t.psi.fcr).replace('.0', '') + ' psi']],
    ['Ratio for the target (Eq. 6.5)', [r.ok ? n1(t.fcr) + ' MPa lies between ' + r.y1 + ' MPa at ' + nf(r.x1, 2) + ' and ' + r.y2 + ' MPa at ' + nf(r.x2, 2) + '. A/B = ' + nf(r.x1, 2) + ' + (' + r.y1 + ' − ' + n1(t.fcr) + ') / (' + r.y1 + ' − ' + r.y2 + ') × ' + nf(r.x2 - r.x1, 2) + ' = ' + nf(r.raw, 4) + ', rounded down to 0.01: ' + nf(r.ab, 2)
      : 'The target ' + n1(t.fcr) + ' MPa is ' + (r.above ? 'above the strongest tested mix (' + r.max + ' MPa)' : 'below the weakest tested mix (' + r.min + ' MPa)') + ': the series does not reach it. Do not extrapolate; use another route or test more mixes.']]]);
  out += NOTE('About ' + t.pSingle + ' in 100 single results fall below ' + fc + ' MPa when the mean is ' + n1(t.fcr) + ' MPa and s = ' + s + ' MPa (Figure 6.3). The 1 in 100 of Equation 6.4 refers to the average of ' + n + ' results.');
  out += '<h3 class="sub">With s = ' + num('a_s2') + ' MPa</h3>' + NOTE(num('a_s2') + ' / ' + nf(t2.sq, 3) + ' = ' + nf(t2.sn, 3) + '; ' + nf(t2.z, 3) + ' × ' + nf(t2.sn, 3) + ' = ' + n1(t2.marg) + '; f<sub>cr</sub> = ' + n1(t2.fcr) + ' MPa. Wider records cost a larger margin and a lower A/B.');
  out += NOTE('This is the book\'s own statistical check. Specifications add further checks and limits (single low results, fewer than 30 records, no records): check the current edition of the governing document. In every design the interpolated A/B is rounded down to the next 0.01; a design may instead take a tested point on the strong side, as Design 1 takes 0.50.');
  return out + LIMIT;
}

// ================= Tab 2: the twelve-step mix designer =================
const AGG_N = 4;
function routeFields() {
  let f = F('d_route', 'Route and materials', 'pavithra', { full: true, opts: ROUTE_OPTS, hint: 'Loads the route, the materials and the strength series of the source; every value stays editable for your own materials.' }) +
    F('d_fcr', 'Target mean f<sub>cr</sub> (step 2)', 44.7, { unit: 'MPa', hint: 'From the Target mean tab.' }) +
    F('d_mode', 'A/B from (step 6)', 'tested', { opts: [['interp', 'The series at the target (Eq. 6.5)'], ['tested', 'The tested point on the strong side'], ['own', 'My own value']] }) +
    F('d_ab', 'My own A/B', 0.50) +
    F('d_A', 'Activator content A (step 5)', 200, { unit: 'kg/m³' }) + F('d_ceil', 'Water ceiling for your aggregate', 186, { unit: 'kg/m³', hint: 'The water a Portland design would use for the same slump and maximum size.' }) +
    F('d_R', 'Silicate to hydroxide solution R (step 4)', 1.5) + F('d_M', 'NaOH molarity (step 4)', 16, { unit: 'M' }) +
    F('d_fasg', 'Fly ash SG', 2.2) + F('d_sl', 'Slag share of the binder', 0, { hint: '0 for a fly ash binder; 0.30 in Design 2.' }) + F('d_slsg', 'Slag SG', 2.93) +
    F('d_shsg', 'Hydroxide solution SG', 1.4506) + F('d_shs', 'Hydroxide solution solids', 45.5, { unit: '%' }) +
    F('d_sssg', 'Silicate solution SG', 1.35) + F('d_sss', 'Silicate solution solids', 34.5, { unit: '%' }) +
    F('d_air', 'Air', 2, { unit: '%' }) + F('d_sp', 'Superplasticizer, share of binder', 1.0, { unit: '%' });
  for (let i = 0; i < AGG_N; i++) f += '<fieldset class="f full" style="margin:0"><legend>Aggregate fraction ' + (i + 1) + '</legend><div class="fields">' +
    F('g_n' + i, 'Name', '', { type: 'text' }) + F('g_s' + i, 'Share by volume', 0, { unit: '%' }) + F('g_g' + i, 'SG (SSD)', 2.65) + F('g_m' + i, 'Free moisture (step 11)', 0, { unit: '%' }) + '</div></fieldset>';
  return f + F('d_ser', 'Strength series of the route: A/B, strength (MPa), slump (mm)', '', { full: true, area: true, rows: 6 }) +
    F('d_vol', 'Trial volume (step 12)', 40, { unit: 'L' }) + F('d_ft3', 'Trial volume in US units', 1.5, { unit: 'ft³' });
}
function loadRoute(id, pre) {
  const r = C.ROUTES[id]; if (!r) return;
  const set = (k, v) => { $(pre + k).value = v; };
  set('A', r.A); set('ceil', r.ceiling); set('R', r.R); set('M', r.M); set('air', r.air * 100); set('sp', r.sp);
  const fa = r.binder[0], sl = r.binder[1]; set('fasg', fa.SG); set('sl', sl ? sl.share : 0); set('slsg', sl ? sl.SG : 2.93);
  set('shsg', r.sh.SG); set('shs', C.rh(r.sh.solids * 100, 2)); set('sssg', r.ss.SG); set('sss', C.rh(r.ss.solids * 100, 2));
  for (let i = 0; i < AGG_N; i++) { const a = r.agg[i]; $('g_n' + i).value = a ? a.name : ''; $('g_s' + i).value = a ? C.rh(a.share * 100, 2) : 0; $('g_g' + i).value = a ? a.SG : 2.65; $('g_m' + i).value = 0; }
  $(pre + 'ser').value = seriesText(r);
}
function readRoute() {
  const sl = num('d_sl'); if (sl < 0 || sl >= 1) throw new Error('The slag share must be from 0 to below 1.');
  const binder = sl > 0 ? [{ key: 'fa', name: 'fly ash', SG: num('d_fasg'), share: C.rh(1 - sl, 6) }, { key: 'gg', name: 'slag (GGBS)', SG: num('d_slsg'), share: sl }] : [{ key: 'fa', name: 'fly ash', SG: num('d_fasg'), share: 1 }];
  const agg = [], moist = {};
  for (let i = 0; i < AGG_N; i++) { const s = num('g_s' + i); if (s > 0) { const key = 'a' + i; agg.push({ key, name: $('g_n' + i).value.trim() || 'fraction ' + (i + 1), SG: num('g_g' + i), share: s / 100 }); const m = num('g_m' + i); if (m) moist[key] = m; } }
  if (!agg.length) throw new Error('Give at least one aggregate fraction with a share above zero.');
  return { r: { A: num('d_A'), R: num('d_R'), M: num('d_M'), ceiling: num('d_ceil'), air: num('d_air') / 100, sp: num('d_sp'), binder,
    sh: { SG: num('d_shsg'), solids: num('d_shs') / 100 }, ss: { SG: num('d_sssg'), solids: num('d_sss') / 100 }, agg }, moist };
}
function mod2() {
  $('p2').innerHTML = head('Mix designer, twelve steps', 'Chapter 6, Sections 6.2 to 6.5, Figure 6.2, Tables 6.2, 6.3, 6.6 and 6.7, Worked Examples 6.2, 6.3 and 6.4') + LIMIT +
  NOTE('The book\'s procedure: steps 1 to 6 decide the mix, steps 7 to 11 are arithmetic, step 12 is the trial. Every step uses the values printed before it, so a hand calculation gives the same numbers. Masses are for saturated surface dry aggregate.') +
  block('Route, materials and target', routeFields(), 'p2a');
  loadRoute('pavithra', 'd_');
  $('d_route').addEventListener('change', () => {
    loadRoute($('d_route').value, 'd_');
    if ($('d_route').value === 'reddy') { $('d_mode').value = 'interp'; } else { $('d_mode').value = 'tested'; }
  });
  live('p2', [['p2a', m2]]);
}
function m2() {
  const mode = $('d_mode').value; $('d_ab').closest('.f').style.display = mode === 'own' ? '' : 'none';
  const sl = num('d_sl'); $('d_slsg').closest('.f').style.display = sl > 0 ? '' : 'none';
  const { r, moist } = readRoute(), ser = parseSeries($('d_ser').value), fcr = num('d_fcr');
  const rr = C.ratioFor(ser, fcr); let ab, abWhy;
  if (mode === 'own') { ab = num('d_ab'); abWhy = 'your own value'; }
  else if (!rr.ok) throw new Error('The target ' + n1(fcr) + ' MPa lies outside the strength series (' + rr.min + ' to ' + rr.max + ' MPa). Choose your own A/B, or run your own series.');
  else if (mode === 'tested') { ab = rr.tested; abWhy = 'the tested point on the strong side of ' + n1(fcr) + ' MPa'; }
  else { ab = rr.ab; abWhy = nf(rr.x1, 2) + ' + (' + rr.y1 + ' − ' + n1(fcr) + ') / (' + rr.y1 + ' − ' + rr.y2 + ') × ' + nf(rr.x2 - rr.x1, 2) + ' = ' + nf(rr.raw, 4) + ', rounded down to ' + nf(rr.ab, 2); }
  const d = C.design(r, ab), mo = C.moisture(d, r, moist, 0), tSI = C.trialSI(d.lines, num('d_vol')), tUS = C.trialUS(d.lines, num('d_ft3'));
  const fcExp = C.readSeries(ser, ab, 1), slExp = C.readSeries(ser, ab, 2), two = r.binder.length > 1;
  let out = '<h3>Result per m³</h3>' + BIG([KPI('A/B', nf(ab, 2), mode === 'own' ? 'your value' : mode === 'tested' ? 'tested point' : 'Eq. 6.5'), KPI('Binder B', n1(d.B) + ' kg', big(C.L1(d.lines.reduce((s, l, i) => s + (l.kind === 'binder' ? tUS.lb[i] : 0), 0))) + ' lb/yd³'),
    KPI('w/gs', nf(d.wgs, 3)), KPI('Aggregate volume', n1(d.vta) + ' L'), KPI('Total', big(d.tot) + ' kg/m³', big(tUS.lbTot) + ' lb/yd³')]);
  if (fcExp != null) out += NOTE('Read from the series at A/B ' + nf(ab, 2) + ': about ' + n2(fcExp) + ' MPa' + (slExp != null ? ' and a slump near ' + Math.round(slExp) + ' mm' : '') + '. The trial decides.');
  if (fcExp != null && fcExp < fcr) out += WARN('The series gives less than the target at this A/B. Lower A/B before the trial.');
  if (r.ceiling && d.w > r.ceiling) out += WARN('Step 5: the water in the activator, ' + n1(d.w) + ' kg, is above the ceiling of ' + r.ceiling + ' kg. Lower A.');
  if ($('d_route').value === 'pavithra' && (r.sp < 0.8 || r.sp > 1.5)) out += WARN('Pavithra et al. used SP from 0.8 to 1.5% of binder (p. 120).');
  out += stepsHTML([
    ['Steps 5 to 6: binder (Eq. 6.1)', ['A/B = ' + abWhy, 'B = A / (A/B) = ' + r.A + ' / ' + nf(ab, 2) + ' = ' + n1(d.B) + ' kg' + (two ? '; fly ash ' + nf(r.binder[0].share, 2) + ' × ' + n1(d.B) + ' = ' + n1(d.bm[0]) + ', slag ' + n1(d.B) + ' − ' + n1(d.bm[0]) + ' = ' + n1(d.bm[1]) : '')]],
    ['Step 7: split A (Eq. 6.2), water and solids (Eq. 4.7)', ['m<sub>SH</sub> = ' + r.A + ' / (' + r.R + ' + 1) = ' + n1(d.sh) + '; m<sub>SS</sub> = ' + r.A + ' − ' + n1(d.sh) + ' = ' + n1(d.ss) + ' kg',
      'water ' + n1(d.sh) + ' × ' + nf(1 - r.sh.solids, 4) + ' = ' + n1(d.w_sh) + '; ' + n1(d.ss) + ' × ' + nf(1 - r.ss.solids, 4) + ' = ' + n1(d.w_ss) + '; w = ' + n1(d.w),
      'gs = ' + n1(d.B) + ' + ' + n1(d.sh_sol) + ' + ' + n1(d.ss_sol) + ' = ' + n1(d.gs) + '; w/gs = ' + n1(d.w) + ' / ' + n1(d.gs) + ' = ' + nf(d.wgs, 3)]],
    ['Step 8: absolute volume (Eq. 6.3)', [r.binder.map((b, i) => n1(d.bm[i]) + '/' + b.SG).join(' + ') + ' + ' + n1(d.sh) + '/' + r.sh.SG + ' + ' + n1(d.ss) + '/' + r.ss.SG + ' = ' + d.vb.map(n1).join(' + ') + ' + ' + n1(d.vsh) + ' + ' + n1(d.vss) + ' = ' + n1(d.vp) + ' L',
      'V<sub>agg</sub> = 1000 (1 − ' + nf(r.air, 3) + ') − ' + n1(d.vp) + ' = ' + n1(C.L1(1000 * (1 - r.air))) + ' − ' + n1(d.vp) + ' = ' + n1(d.vta) + ' L']],
    ['Step 9: aggregate split (Eq. 5.1)', [r.agg.map((a, i) => a.name + ' ' + nf(a.share, 2) + ' × ' + nf(d.vta / 1000, 4) + ' × ' + a.SG + ' × 1000 = ' + n1(d.ag[i])).join('; ')]],
    ['Step 10: superplasticizer', ['m<sub>SP</sub> = ' + nf(r.sp / 100, 3) + ' × ' + n1(d.B) + ' = ' + n1(d.sp) + ' kg; total ' + big(d.tot) + ' kg/m³']]]);
  out += '<h3 class="sub">Per m³ and per yd³</h3>' + table(['Material', 'kg/m³', 'lb/yd³', 'Absolute volume, L'],
    d.lines.map((l, i) => [esc(l.name), n1(l.kg), n1(tUS.lb[i]), l.kind === 'binder' ? n1(d.vb[r.binder.findIndex(b => b.key === l.key)]) : l.key === 'sh' ? n1(d.vsh) : l.key === 'ss' ? n1(d.vss) : l.kind === 'agg' ? nf(d.va[r.agg.findIndex(a => a.key === l.key)], 2) : 'neglected']).concat([['air', '', '', n1(d.vair)]]),
    ['Total', big(d.tot), big(tUS.lbTot), '1000.0']);
  if (mo.rows.length) {
    out += '<h3 class="sub">Step 11: free moisture</h3>' + table(['Fraction', 'Free moisture', 'SSD, kg', 'Weigh, kg', 'Water carried, kg'], mo.rows.map(q => [esc(q.name), q.pct + '%', n1(q.ssd), n1(q.wet), n1(q.water)]));
    out += mo.short ? WARN('The aggregate carries ' + n1(mo.water) + ' kg of water, more than the ' + n1(d.w_sh) + ' kg of make-up water of the hydroxide solution. Bring the aggregate to SSD before batching.')
      : NOTE('Take ' + n1(mo.water) + ' kg out of the make-up water of the hydroxide solution: water ' + n1(d.w_sh) + ' → ' + n1(mo.shWaterNew) + ' kg, the solution ' + n1(d.sh) + ' → ' + n1(mo.shNew) + ' kg, its ' + n1(mo.shSolids) + ' kg of NaOH solids unchanged. Never take it out of the activator solids.');
  }
  out += '<h3 class="sub">Step 12: trial batch sheet</h3>' + table(['Material', 'Per m³, kg', 'Trial ' + n1(tSI.volL) + ' L (' + nf(tSI.ft3, 2) + ' ft³), kg', 'Per yd³, lb', 'Trial ' + tUS.ft3 + ' ft³ (' + n1(tUS.L) + ' L), lb', 'As weighed'],
    d.lines.map((l, i) => [esc(l.name), n1(l.kg), n2(tSI.trial[i]), n1(tUS.lb[i]), n2(tUS.trial[i]), '']), ['Total', big(d.tot), n2(tSI.tot), big(tUS.lbTot), n2(tUS.tot), '']);
  out += NOTE('US trial factor ' + tUS.ft3 + ' / 27 = ' + nf(tUS.f, 5) + '; 1 kg/m³ = 1.6856 lb/yd³. Measure slump, fresh density (Yield tab) and mix temperature on the same batch as the cubes; make at least three specimens per age. If the target is missed: change one lever (lower A/B, then read the series again); never add water (Table 6.14).');
  return out + LIMIT;
}

// ================= Tab 3: trial series and the corrected mix =================
function mod3() {
  $('p3').innerHTML = head('Trial series and correction', 'Chapter 6, Section 6.11, Figure 6.14, Table 6.14 and Worked Example 6.11') + LIMIT +
  NOTE('When the trial misses, run three mixes around the ratio with the activator and the materials fixed, read the ratio that brackets the target (Eq. 6.5) and redesign at that ratio. Change one lever only.') +
  block('Trial means and the route', F('e_route', 'Route and materials of the trial', 'pavithra', { full: true, opts: ROUTE_OPTS, hint: 'For your own materials, take the new A/B into the Mix designer.' }) +
    F('e_fcr', 'Target mean f<sub>cr</sub>', 44.7, { unit: 'MPa' }) + F('e_old', 'A/B of the mix that missed', 0.50) +
    F('e_tr', 'Trial results: A/B, mean strength of three specimens (MPa)', '0.45, 47.9\n0.50, 43.2\n0.55, 38.6', { full: true, area: true, rows: 5, hint: 'Example 6.11 uses hypothetical means (SCENARIO GIVENS).' }), 'p3a');
  live('p3', [['p3a', m3]]);
}
function m3() {
  const r = C.ROUTES[$('e_route').value], fcr = num('e_fcr'), old = num('e_old'), pts = parseSeries($('e_tr').value), b = C.bracketTrials(pts, fcr);
  if (!b.ok) return WARN('No pair of trials brackets ' + n1(fcr) + ' MPa (' + b.min + ' to ' + b.max + ' MPa). ' + (b.above ? 'Run the next trials at a lower A/B.' : 'All trials pass: keep the mix with the highest A/B that passes.')) + LIMIT;
  const dn = C.design(r, b.ab), d0 = C.design(r, old);
  let out = '<h3>Result</h3>' + BIG([KPI('New A/B', nf(b.ab, 2), 'was ' + nf(old, 2)), KPI('Binder', n1(dn.B) + ' kg/m³', (dn.B >= d0.B ? '+' : '−') + n1(Math.abs(C.L1(dn.B - d0.B))) + ' kg'), KPI('w/gs', nf(dn.wgs, 3), 'was ' + nf(d0.wgs, 3)), KPI('Aggregate volume', n1(dn.vta) + ' L', 'was ' + n1(d0.vta) + ' L')]);
  out += stepsHTML([['Bracket the target (Eq. 6.5)', [n1(fcr) + ' MPa lies between ' + b.y1 + ' at ' + nf(b.x1, 2) + ' and ' + b.y2 + ' at ' + nf(b.x2, 2) + '. ' + nf(b.x1, 2) + ' + ' + nf(b.dy, 2) + ' / ' + nf(b.span, 2) + ' × ' + nf(b.x2 - b.x1, 2) + ' = ' + nf(b.raw, 4) + ', rounded down to 0.01: ' + nf(b.ab, 2)]],
    ['New binder and water (Eqs. 6.1, 4.7)', ['B = ' + r.A + ' / ' + nf(b.ab, 2) + ' = ' + n1(dn.B) + ' kg/m³ (was ' + n1(d0.B) + '); w/gs = ' + n1(dn.w) + ' / ' + n1(dn.gs) + ' = ' + nf(dn.wgs, 3) + ' (was ' + nf(d0.wgs, 3) + ')']],
    ['New aggregate volume (Eq. 6.3)', [dn.vb.map(n1).join(' + ') + ' + ' + n1(dn.vsh) + ' + ' + n1(dn.vss) + ' = ' + n1(dn.vp) + ' L; V<sub>agg</sub> = ' + n1(C.L1(1000 * (1 - r.air))) + ' − ' + n1(dn.vp) + ' = ' + n1(dn.vta) + ' L (was ' + n1(d0.vta) + ')']],
    ['New aggregate masses (Eq. 5.1)', [dn.ag.map(n1).join(', ') + ' kg/m³; aggregates total ' + big(dn.aggTot) + ' (was ' + big(d0.aggTot) + '); SP ' + n1(dn.sp)]]]);
  out += table(['Material', 'Mix that missed, kg/m³', 'Corrected mix, kg/m³'], dn.lines.map((l, i) => [esc(l.name), n1(d0.lines[i].kg), n1(l.kg)]), ['Total', big(d0.tot), big(dn.tot)]);
  out += NOTE('Adopt the corrected mix and confirm with one more trial before production. If two single changes in a row both miss, the materials differ from the source: start the series again from step 6.');
  out += '<h3 class="sub">What to change first (Table 6.14)</h3>' + table(['Symptom', 'Change first', 'Avoid', 'Source'], C.RULES.map(q => [q.sym, q.first, q.avoid || '–', q.src]));
  return out + LIMIT;
}

// ================= Tab 4: yield =================
function mod4() {
  $('p4').innerHTML = head('Yield check', 'Chapter 6, Section 6.11, Equation 6.6 and Worked Example 6.12') +
  NOTE('Is one cubic meter really one? The yield is the total batch mass divided by the measured unit weight. Fix the yield before you read the strength of a trial.') +
  block('Batch and unit weight', F('y_u', 'Units', 'US', { full: true, opts: [['US', 'US: lb per yd³, unit weight in lb/ft³'], ['SI', 'SI: kg per m³, unit weight in kg/m³']] }) +
    F('y_tot', 'Total batch mass per design volume', 4027.2, { unit: 'lb or kg' }) + F('y_uw', 'Measured fresh unit weight', 147.0, { unit: 'lb/ft³ or kg/m³' }) +
    F('y_b', 'Binder per design volume', 526.7) + F('y_a', 'Activator solutions per design volume', 337.1) +
    F('y_lo', 'Yield tolerance, low', 0.98, { hint: 'A scenario choice, set before the trial.' }) + F('y_hi', 'Yield tolerance, high', 1.02) +
    F('y_ag', 'Aggregate fractions: share, SG (SSD), one per line', '0.19, 2.70\n0.20, 2.71\n0.22, 2.68\n0.39, 2.63', { full: true, area: true, rows: 5, hint: 'For the aggregate correction. Design 2 fractions shown.' }), 'p4a');
  live('p4', [['p4a', m4]]);
}
function m4() {
  const us = $('y_u').value === 'US', agg = parseSeries($('y_ag').value).map(p => ({ share: p[0], SG: p[1] }));
  const y = C.yieldCheck({ units: us ? 'US' : 'SI', total: num('y_tot'), uw: num('y_uw'), binder: num('y_b'), act: num('y_a'), agg, tol: [num('y_lo'), num('y_hi')] });
  const V = us ? '27 ft³' : '1 m³', vu = us ? 'ft³' : 'm³', mu = us ? 'lb' : 'kg';
  let out = '<h3>Result</h3>' + BIG([KPI('Yield Y', (us ? n2(y.Y) : nf(y.Y, 4)) + ' ' + vu, 'per design ' + V), KPI('Relative yield', nf(y.RY, 3), (y.overPct >= 0 ? '+' : '−') + n1(Math.abs(y.overPct)) + '%'),
    KPI('Binder delivered', n1(y.binderAct) + ' ' + mu, 'per ' + V), KPI('Activator delivered', n1(y.actAct) + ' ' + mu)]);
  out += y.inTol ? NOTE('<span class="ok">Inside the tolerance ' + y.tol[0] + ' to ' + y.tol[1] + '.</span> A/B is unchanged, but the paste is ' + (y.RY > 1 ? 'thinner' : 'richer') + ' by ' + n1(Math.abs(y.overPct)) + '%.')
    : WARN('Outside the tolerance ' + y.tol[0] + ' to ' + y.tol[1] + ': correct the yield before you read the strength of this trial.');
  out += stepsHTML([['Design unit weight', [big(y.tot) + ' / ' + (us ? 27 : 1) + ' = ' + n1(y.uwDes) + ' ' + mu + '/' + vu]],
    ['Yield (Eq. 6.6)', ['Y = ' + big(y.tot) + ' / ' + y.uw + ' = ' + (us ? n2(y.Y) : nf(y.Y, 4)) + ' ' + vu + '; relative yield ' + (us ? n2(y.Y) : nf(y.Y, 4)) + ' / ' + y.V + ' = ' + nf(y.RY, 3)]],
    ['Binder and activator actually delivered', [num('y_b') + ' × ' + y.V + ' / ' + (us ? n2(y.Y) : nf(y.Y, 4)) + ' = ' + n1(y.binderAct) + '; ' + num('y_a') + ' × ' + y.V + ' / ' + (us ? n2(y.Y) : nf(y.Y, 4)) + ' = ' + n1(y.actAct) + ' ' + mu]],
    ['Correct the aggregate', ['mean SG = Σ share × SG = ' + y.sgTerms.map(v => nf(v, 3)).join(' + ') + ' = ' + nf(y.sgAgg, 3),
      '(' + (us ? n2(y.Y) : nf(y.Y, 4)) + ' − ' + y.V + ') × ' + nf(y.sgAgg, 3) + ' × ' + (us ? '62.4 lb/ft³' : '1000 kg/m³') + ' = ' + n1(y.cut) + ' ' + mu + ' of aggregate per ' + V]]]);
  out += NOTE((y.cut >= 0 ? 'Take ' + n1(y.cut) + ' ' + mu + ' of aggregate out of' : 'Add ' + n1(-y.cut) + ' ' + mu + ' of aggregate to') + ' the next trial and check the air content (the book\'s rule). Measured unit weight ' + y.uw + ' ' + mu + '/' + vu + ' = ' + (us ? big(y.uwOther).replace('.0', '') + ' kg/m³' : n1(y.uwOther) + ' lb/ft³') + '. Weigh the bucket full of the same batch that gave the slump.');
  return out + LIMIT;
}

// ================= Tab 5: formulation library =================
function mod5() {
  const types = Array.from(new Set(C.LIB.map(r => r.typ)));
  $('p5').innerHTML = head('Formulation library', 'Chapter 6, Section 6.12, Table 6.15 and Figure 6.15') +
  NOTE('Fifteen cited starting mixes, printed as their sources printed them: the page, the curing, the strength with its age and specimen. A row is a place to start a trial series, not a design value, and the rows are not a ranking: cubes and cylinders, heat cured and ambient, differ.') +
  '<div class="card" style="margin-bottom:1.2rem"><div class="fields">' + F('l_t', 'Binder and curing', '', { opts: [['', 'All rows']].concat(types.map(t => [t, t])) }) +
    F('l_q', 'Search', '', { type: 'text', hint: 'A source, a material or a curing, for example "slag" or "cube".' }) + '</div></div>' +
  '<div id="p5a" aria-live="polite"></div>' +
  WARN('These are published mixes made with their own materials. Never batch one as printed: run steps 10 to 12 with your materials first. Match the curing first, then the binder, then the strength; put what the row does not print on your trial sheet as something to measure.');
  const run = () => {
    const t = $('l_t').value, q = $('l_q').value.trim().toLowerCase();
    const rows = C.LIB.filter(r => (!t || r.typ === t) && (!q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0));
    $('p5a').innerHTML = rows.length ? rows.map(r => '<div class="card" style="margin-bottom:1rem"><h3 style="margin-bottom:.2rem">' + r.id + ' · ' + esc(r.src) + '</h3><p class="ref" style="margin:0 0 .6rem">' + esc(r.page) + ' · ' + esc(r.typ) + ' · ' + esc(r.sc) + '</p>' +
      table(['Binder', 'Activator; SP', 'Coarse aggregate', 'Fine', 'Curing', 'Strength reported', 'Not printed'], [[esc(r.binder), esc(r.act) + '; SP ' + esc(r.sp), esc(r.coarse), esc(r.sand), esc(r.cure), esc(r.fc), esc(r.chk)]]) +
      (r.route ? '<p class="noprint" style="margin:.6rem 0 0"><button class="btn" type="button" data-route="' + r.route + '">Open its route in the Mix designer</button></p>' : '') + '</div>').join('')
      : NOTE('No row matches.');
  };
  $('p5').addEventListener('input', run); $('p5').addEventListener('change', run);
  $('p5').addEventListener('click', e => { const b = e.target.closest('[data-route]'); if (!b) return; $('d_route').value = b.dataset.route; $('d_route').dispatchEvent(new Event('change', { bubbles: true })); show(2); });
  run();
}

// ================= tabs, print =================
function show(n) {
  for (let i = 1; i <= 5; i++) { const t = $('t' + i), on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('p' + i).hidden = !on; }
}
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.id.slice(1)); });
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });
mod1(); mod2(); mod3(); mod4(); mod5();
const h = /^#t?([1-5])$/.exec(location.hash); if (h) show(+h[1]);
})();
