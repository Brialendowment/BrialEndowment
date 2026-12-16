(function () {
'use strict';
const C = CTI, T = C.T, $ = id => document.getElementById(id);
const nf = (v, d) => (d == null ? String(v) : Number(v).toFixed(d)).replace('-', '−');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EQ = s => '<div class="eq">' + s + '</div>';
const ok = (b, y, n) => '<span class="' + (b ? 'ok' : 'no') + '">' + (b ? '✓ ' + y : '✗ ' + n) + '</span>';
const KG = C.KG;

// ---------- form helpers ----------
function F(id, label, val, o) {
  o = o || {};
  const hint = o.hint ? '<small class="h">' + o.hint + '</small>' : '', cls = 'f' + (o.full ? ' full' : '') + (o.type === 'checkbox' ? ' chk' : '');
  if (o.opts) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
    o.opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + hint + '</div>';
  if (o.type === 'checkbox') return '<div class="' + cls + '"><input type="checkbox" id="' + id + '"' + (val ? ' checked' : '') + '><label for="' + id + '">' + label + '</label></div>';
  if (o.type === 'text') return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input type="text" id="' + id + '" value="' + esc(val) + '" autocomplete="off">' + hint + '</div>';
  return '<div class="' + cls + '"><label for="' + id + '">' + label + (o.unit ? ' <span class="u">(' + o.unit + ')</span>' : '') + '</label><input type="number" id="' + id + '" value="' + val + '" step="' + (o.step || 'any') + '" inputmode="decimal">' + hint + '</div>';
}
function num(id) { const el = $(id), v = parseFloat(el.value); if (!isFinite(v)) { const l = document.querySelector('label[for=' + id + ']'); throw new Error('Enter a number for "' + (l ? l.textContent.replace(/\s+/g, ' ').trim() : id) + '".'); } return v; }
function list(id, min) { const a = $(id).value.split(/[\s,;]+/).filter(Boolean).map(Number); if (a.some(x => !isFinite(x)) || a.length < min) throw new Error('Enter at least ' + min + ' numbers separated by commas.'); return a; }
function stepsHTML(st) { return '<ol class="steps">' + st.map(s => '<li><b>' + s[0] + '</b>' + s[1].map(x => x.indexOf('<') === 0 ? x : EQ(x)).join('') + '</li>').join('') + '</ol>'; }
function wrap(panel, fn) { // run with error display
  return function () { const out = $(panel + 'out'); try { out.innerHTML = fn(); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } };
}
function head(title, ref) { return '<div class="ph"><div><h2>' + title + '</h2><p class="ref">Book reference: ' + ref + '</p></div><button class="btn noprint" type="button" data-print>Print results</button></div>'; }
const opt = a => a.map(x => [x, x]);
const fcLabel = us => us ? 'psi' : 'MPa';

// ---------- Module 1: required average strength ----------
const D1 = { si: { fc: 35, s: 3.6, n: 22 }, us: { fc: 6000, s: 520, n: 30 } };
function mod1() {
  const p = $('p1');
  p.innerHTML = head('Required average strength', 'Chapter 6, Section 6.1, Worked Examples 6.1 and 6.2 (ACI); Chapter 7, Section 7.3, Worked Examples 7.3 and 7.4 (EN margin)') +
  '<div class="grid"><div class="card"><h3>ACI 318 and 214 (f′cr)</h3><div class="fields">' +
   F('a_u', 'Units', 'si', { opts: [['si', 'SI (MPa)'], ['us', 'US (psi)']] }) +
   F('a_m', 'Standard deviation', 'data', { opts: [['data', 'From test records'], ['nodata', 'No records (Table 6.2)']] }) +
   F('a_fc', 'Specified strength f′c <span class="u" id="a_fcu">(MPa)</span>', D1.si.fc, { }) +
   F('a_s', 'Standard deviation s <span class="u" id="a_su">(MPa)</span>', D1.si.s, {}) +
   F('a_n', 'Number of tests n', D1.si.n, { hint: 'Fewer than 15: use the no records option.' }) +
  '</div></div><div class="card out" id="p1aout" aria-live="polite"></div></div>' +
  '<div class="grid"><div class="card"><h3>EN 206 and BRE (target mean)</h3><div class="fields">' +
   F('e_c', 'Strength class', 'C25/30', { opts: T.classes.map(c => ['C' + c[0] + '/' + c[1], 'C' + c[0] + '/' + c[1]]) }) +
   F('e_k', 'Defective rate', '5', { opts: T.KDEF.map(k => [k[0], k[0] + ' % (k = ' + k[1] + ')']), hint: 'The book uses 5 % (k = 1.64).' }) +
   F('e_s', 'Standard deviation s <span class="u">(MPa)</span>', 8, { hint: 'Use 8 MPa when there are no records (Worked Example 7.3).' }) +
  '</div></div><div class="card out" id="p1eout" aria-live="polite"></div></div>';
  $('a_u').addEventListener('change', () => { const u = $('a_u').value, d = D1[u]; $('a_fc').value = d.fc; $('a_s').value = d.s; $('a_n').value = d.n; $('a_fcu').textContent = '(' + fcLabel(u === 'us') + ')'; $('a_su').textContent = '(' + fcLabel(u === 'us') + ')'; });
  const ra = function () { const out = $('p1aout'); try { out.innerHTML = aci1(); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } };
  const re = function () { const out = $('p1eout'); try { out.innerHTML = en1(); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } };
  p.addEventListener('input', () => { ra(); re(); }); p.addEventListener('change', () => { ra(); re(); }); ra(); re();
}
function aci1() {
  const us = $('a_u').value === 'us', fc = num('a_fc'), u = fcLabel(us);
  if ($('a_m').value === 'nodata') {
    const r = C.fcrNoData(fc, us ? 'us' : 'si');
    return '<h3>Result</h3><div class="big"><div class="kpi"><span>f′cr</span><strong>' + nf(r.fcr, us ? 0 : 1) + ' ' + u + '</strong></div></div>' + stepsHTML([['No records', ['f′cr = ' + r.eq + ' = ' + nf(r.fcr, us ? 0 : 1) + ' ' + u, '<p class="note">Used when fewer than 15 tests are available. It is conservative: with a good record the margin is much smaller (Table 6.3).</p>']]]);
  }
  const s = num('a_s'), n = num('a_n'), r = us ? C.fcrUS(fc, s, n) : C.fcrSI(fc, s, n), d = us ? 0 : 1;
  const e2 = us ? (fc <= 5000 ? 'f′c + 2.33 ks − 500 = ' + fc + ' + 2.33 × ' + r.ks + ' − 500' : '0.90 f′c + 2.33 ks = 0.90 × ' + fc + ' + 2.33 × ' + r.ks) : (fc <= 35 ? 'f′c + 2.33 ks − 3.5 = ' + fc + ' + 2.33 × ' + nf(r.ks, 2) + ' − 3.5' : '0.90 f′c + 2.33 ks = 0.90 × ' + fc + ' + 2.33 × ' + nf(r.ks, 2));
  const conv = us ? '<p class="note">= ' + nf(C.mpa(r.fcr), 1) + ' MPa</p>' : '<p class="note">= ' + C.psi(r.fcr) + ' psi</p>';
  return '<h3>Result</h3><div class="big"><div class="kpi"><span>f′cr</span><strong>' + nf(r.fcr, d) + ' ' + u + '</strong></div><div class="kpi"><span>Governs</span><strong>Eq. ' + (r.gov === 1 ? '6.1' : '6.2') + '</strong></div></div>' + conv +
    stepsHTML([['Modification factor for the number of tests', ['k = ' + nf(r.k, 2) + ' for n = ' + n + ' (Table 6.1, interpolated, 1.00 from 30 tests)', 'ks = ' + nf(r.k, 2) + ' × ' + s + ' = ' + nf(r.ks, us ? 0 : 2) + ' ' + u]],
      ['Equation 6.1', ['f′cr = f′c + 1.34 ks = ' + fc + ' + 1.34 × ' + nf(r.ks, us ? 0 : 2) + ' = ' + nf(r.e1, d) + ' ' + u]],
      ['Equation 6.2', ['f′cr = ' + e2 + ' = ' + nf(r.e2, d) + ' ' + u]],
      ['Required average strength', ['The larger value governs: f′cr = ' + nf(r.fcr, d) + ' ' + u + (us ? ' (rounded up to 10 psi)' : '')]]]);
}
function en1() {
  const cl = $('e_c').value, m = /^C(\d+)\/(\d+)$/.exec(cl), cyl = +m[1], cube = +m[2], s = num('e_s'), kd = +$('e_k').value, k = C.kdefOf(kd), r = C.fcrEN(cube, s, k);
  return '<h3>Result</h3><div class="big"><div class="kpi"><span>Target mean, cube</span><strong>' + (cube + r.M) + ' MPa</strong></div><div class="kpi"><span>Target mean, cylinder</span><strong>' + (cyl + r.M) + ' MPa</strong></div><div class="kpi"><span>Margin M</span><strong>' + r.M + ' MPa</strong></div></div>' +
    '<p class="note">' + C.psi(cube + r.M) + ' psi (cube) and ' + C.psi(cyl + r.M) + ' psi (cylinder).</p>' +
    stepsHTML([['Characteristic strengths', [cl + ': f<sub>ck,cyl</sub> = ' + cyl + ' MPa, f<sub>ck,cube</sub> = ' + cube + ' MPa. The BRE method of module 3 works with the cube value.']],
      ['Margin', ['M = k × s = ' + k + ' × ' + s + ' = ' + nf(k * s, 2) + ', rounded to ' + r.M + ' MPa (' + kd + ' % defectives)']],
      ['Target mean strength', ['f<sub>m</sub> = f<sub>ck</sub> + M = ' + cube + ' + ' + r.M + ' = ' + r.fm + ' MPa (cube)', 'f<sub>m</sub> = ' + cyl + ' + ' + r.M + ' = ' + (cyl + r.M) + ' MPa (cylinder)']]]);
}

// ---------- Module 2: ACI absolute volume ----------
const D2 = {
  si: { fc: 30, s: 3.0, n: 35, slump: '75-100', size: 25, ae: false, FM: 2.91, DRUW: 1605, RDc: 2.61, absc: 1.56, RDf: 2.60, absf: 1.2 },
  us: { fc: 3500, s: 400, n: 20, slump: '75-100', size: 25, ae: true, FM: 2.80, DRUW: 100.2, RDc: 2.61, absc: 1.56, RDf: 2.60, absf: 1.2 } };
const SLU = { '25-50': ['25 to 50 mm', '1 to 2 in.'], '75-100': ['75 to 100 mm', '3 to 4 in.'], '150-175': ['150 to 175 mm', '6 to 7 in.'] };
function mod2() {
  const p = $('p2'), d = D2.si, slOpts = u => Object.keys(SLU).map(k => [k, SLU[k][u]]);
  p.innerHTML = head('ACI absolute volume mix', 'Chapter 6, Section 6.2, Worked Example 6.3 (SI); Section 6.5, Worked Example 6.8 (fly ash); Section 6.6, Worked Example 6.9 (air-entrained); Section 6.7, Worked Example 6.10 (US)') +
  '<div class="grid"><div class="card"><div class="fields">' +
   F('m_u', 'Units', 'si', { opts: [['si', 'SI (kg, m³, MPa)'], ['us', 'US (lb, yd³, psi)']] }) +
   F('m_m', 'Standard deviation', 'data', { opts: [['data', 'From test records'], ['nodata', 'No records']] }) +
   F('m_fc', 'Specified strength f′c <span class="u" id="m_fcu">(MPa)</span>', d.fc) +
   F('m_s', 'Standard deviation s <span class="u" id="m_su">(MPa)</span>', d.s) +
   F('m_n', 'Number of tests n', d.n) +
   F('m_sl', 'Slump (Table 6.5)', d.slump, { opts: slOpts(0) }) +
   F('m_size', 'Nominal maximum size D', d.size, { opts: T.sizes_mm.map((mm, i) => [mm, mm + ' mm (' + T.sizes_in[i] + ' in.)']) }) +
   F('m_ex', 'Exposure class (ACI 318)', '', { opts: [['', 'None selected']].concat(T.expo.filter(e => e[1] != null).map(e => [e[0], e[0] + ' (max w/cm ' + e[1] + ')'])) }) +
   F('m_ae', 'Air-entrained concrete', d.ae, { type: 'checkbox' }) +
   F('m_al', 'Air exposure level', 'moderate', { opts: [['moderate', 'Moderate (F1)'], ['severe', 'Severe (F2, F3)']] }) +
   F('m_fm', 'Fineness modulus of sand', d.FM, { step: '0.01' }) +
   F('m_dr', 'Dry-rodded unit weight of gravel <span class="u" id="m_dru">(kg/m³)</span>', d.DRUW) +
   F('m_rc', 'Gravel relative density (OD)', d.RDc, { step: '0.01' }) +
   F('m_ac', 'Gravel absorption <span class="u">(%)</span>', d.absc, { step: '0.01' }) +
   F('m_rf', 'Sand relative density (OD)', d.RDf, { step: '0.01' }) +
   F('m_af', 'Sand absorption <span class="u">(%)</span>', d.absf, { step: '0.01' }) +
   F('m_rcem', 'Cement relative density', 3.15, { step: '0.01' }) +
   F('m_wcm', 'w/cm from trial batches (optional)', '', { type: 'text', hint: 'Leave empty to take it from Table 6.6.' }) +
   F('m_scm', 'Add fly ash or another SCM', false, { type: 'checkbox' }) +
   F('m_sp', 'SCM share of cementitious mass <span class="u">(%)</span>', 25) +
   F('m_sr', 'SCM relative density', 2.30, { step: '0.01' }) +
   F('m_wr', 'Water reduction by admixture <span class="u">(%)</span>', 8, { hint: 'Worked Example 6.8 uses 8 %.' }) +
  '</div><p class="note">Inputs are the sand and gravel of Chapter 4. Masses are oven-dry (OD), as in the book.</p></div><div class="card out" id="p2out" aria-live="polite"></div></div>';
  const upd = () => { const u = $('m_u').value === 'us', cur = $('m_sl').value; $('m_sl').innerHTML = slOpts(u ? 1 : 0).map(x => '<option value="' + x[0] + '"' + (x[0] === cur ? ' selected' : '') + '>' + x[1] + '</option>').join('');
    $('m_fcu').textContent = $('m_su').textContent = '(' + fcLabel(u) + ')'; $('m_dru').textContent = u ? '(lb/ft³)' : '(kg/m³)'; };
  $('m_u').addEventListener('change', () => { const u = $('m_u').value, d = D2[u]; upd();
    $('m_fc').value = d.fc; $('m_s').value = d.s; $('m_n').value = d.n; $('m_sl').value = d.slump; $('m_size').value = d.size; $('m_ae').checked = d.ae; $('m_fm').value = d.FM; $('m_dr').value = d.DRUW;
    if (u === 'us') { $('m_ex').value = 'F1'; $('m_al').value = 'moderate'; } else { $('m_ex').value = ''; } });
  $('m_ex').addEventListener('change', () => { const v = $('m_ex').value; if (v === 'F1') $('m_al').value = 'moderate'; else if (v === 'F2' || v.indexOf('F3') === 0) $('m_al').value = 'severe'; });
  const run = wrap('p2', mod2run); p.addEventListener('input', run); p.addEventListener('change', run); run();
  p.addEventListener('click', e => { const b = e.target.closest('[data-send]'); if (b) sendToMoisture(); });
  modTrial(p);
}
// ---------- Module 2, part 2: trial batch adjustment and the three-point curve (Section 6.4) ----------
function modTrial(p) {
  p.insertAdjacentHTML('beforeend', '<h3 class="sub" style="margin-top:2rem">Trial batches: adjust, then read w/cm from three trials</h3>' +
  '<p class="note">Book reference: Chapter 6, Section 6.4, Equation 6.6, Table 6.12, Worked Examples 6.6 and 6.7. SI units, as in the book\'s examples.</p>' +
  '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))"><div class="card"><h3>Adjust a trial batch</h3><div class="fields">' +
   F('j_v', 'Trial volume', 25, { unit: 'L' }) + F('j_m', 'Total mass batched', 58.80, { unit: 'kg', hint: 'Worked Example 6.6: 10.08 + 4.47 + 26.61 + 17.64.' }) +
   F('j_d', 'Measured density', 2385, { unit: 'kg/m³' }) + F('j_w', 'Design free water', 193, { unit: 'kg/m³' }) +
   F('j_s', 'Measured slump', 50, { unit: 'mm' }) + F('j_st', 'Target slump', 90, { unit: 'mm' }) +
   F('j_a', 'Measured air', 1.2, { unit: '%' }) + F('j_ar', 'Also correct water for air (3 kg/m³ per 1 %)', false, { type: 'checkbox' }) + F('j_at', 'Target air', 2.0, { unit: '%' }) +
   F('j_wc', 'w/cm to hold', 0.48, { step: '0.01' }) + F('j_rc', 'Cement relative density', 3.15, { step: '0.01' }) +
   F('j_g', 'Gravel, OD', 1059, { unit: 'kg/m³' }) + F('j_rg', 'Gravel relative density', 2.61, { step: '0.01' }) + F('j_rf', 'Sand relative density', 2.60, { step: '0.01' }) +
  '</div></div><div class="card out" id="p2tout" aria-live="polite"></div></div>' +
  '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))"><div class="card"><h3>Three-point curve</h3><div class="fields">' +
   F('k_p', 'Trials: w/cm and 28-day strength (MPa), one per line', '', { type: 'text', hint: 'Example: 0.42 44.0; 0.48 37.5; 0.54 31.5' }) +
   F('k_f', 'f′cr', 34.0, { unit: 'MPa' }) + F('k_w', 'Adjusted water', 205, { unit: 'kg/m³' }) + F('k_t', 'Cement from Table 6.6, for comparison', 428, { unit: 'kg/m³' }) +
  '</div></div><div class="card out" id="p2kout" aria-live="polite"></div></div>');
  $('k_p').value = '0.42 44.0; 0.48 37.5; 0.54 31.5';
  const r1 = wrap('p2t', trialRun), r2 = wrap('p2k', curveRun), run = () => { r1(); r2(); };
  p.addEventListener('input', run); p.addEventListener('change', run); run();
}
function trialRun() {
  $('j_at').closest('.f').style.display = $('j_ar').checked ? '' : 'none';
  const o = C.trialAdjust({ volL: num('j_v'), M: num('j_m'), dens: num('j_d'), water: num('j_w'), slump: num('j_s'), slumpTarget: num('j_st'), air: num('j_a'), airRule: $('j_ar').checked, airTarget: num('j_at'),
    wcm: num('j_wc'), rdCem: num('j_rc'), gravel: num('j_g'), RDc: num('j_rg'), RDf: num('j_rf') });
  const st = [['Yield (Eq. 6.6)', ['M = ' + nf(o.M, 2) + ' kg; Y = ' + nf(o.M, 2) + ' / ' + num('j_d') + ' = ' + nf(o.Y, 5) + ' m³ ≈ ' + nf(o.YL, 1) + ' L; RY = ' + nf(o.Y, 5) + ' / ' + nf(num('j_v') / 1000, 3) + ' = ' + nf(o.RY, 3)]],
    ['Water per m³ of the concrete actually made', [num('j_w') + ' × ' + nf(num('j_v') / 1000, 3) + ' = ' + nf(o.wBatch, 3) + ' kg free water in the batch; ' + nf(o.wBatch, 3) + ' / ' + nf(o.YL / 1000, 4) + ' = ' + o.wMade + ' kg/m³ (the measured slump belongs to this water)']],
    ['Slump correction and cement (Table 6.12)', [(o.dS >= 0 ? '+' : '−') + Math.abs(o.dS) + ' mm × 2.4 kg per 10 mm = ' + (o.dWs >= 0 ? '+' : '−') + Math.abs(o.dWs) + ' kg (rounded)' + (o.dWa ? '; air ' + (o.dWa >= 0 ? '+' : '−') + Math.abs(o.dWa) + ' kg' : '') + '; water ' + o.wMade + (o.dWs >= 0 ? ' + ' : ' − ') + Math.abs(o.dWs) + (o.dWa ? (o.dWa >= 0 ? ' + ' : ' − ') + Math.abs(o.dWa) : '') + ' = ' + o.water + ' kg; cement ' + o.water + ' / ' + nf(num('j_wc'), 2) + ' = ' + o.cem + ' kg (rounded up)']],
    ['Sand again by Eq. 6.5, gravel unchanged, air as measured', ['1 − (' + nf(o.Vw, 3) + ' + ' + nf(o.Vc, 4) + ' + ' + nf(o.Va, 3) + ' + ' + nf(o.Vg, 4) + ') = ' + nf(o.Vs, 4) + '; × ' + nf(num('j_rf') * 1000, 0) + ' = ' + o.sand + ' kg']]];
  return '<h3>Adjusted mix per m³ (OD)</h3><div class="big"><div class="kpi"><span>Yield</span><strong>' + nf(o.YL, 1) + ' L</strong><span>RY ' + nf(o.RY, 3) + '</span></div><div class="kpi"><span>Water</span><strong>' + o.water + ' kg</strong></div><div class="kpi"><span>Cement</span><strong>' + o.cem + ' kg</strong></div><div class="kpi"><span>Sand</span><strong>' + o.sand + ' kg</strong></div></div>' +
    '<p class="note">' + (o.RY < 1 ? 'RY below 1: the customer gets less concrete than paid for.' : o.RY > 1 ? 'RY above 1: the cement per m³ is lower than designed.' : 'The batch made its design volume.') + ' Adjusted mix: water ' + o.water + ', cement ' + o.cem + ', gravel ' + o.gravel + ', sand ' + o.sand + ' kg/m³. Batch it again to confirm.</p>' + stepsHTML(st);
}
function curveRun() {
  const pts = $('k_p').value.split(/[;\n]+/).map(s => s.trim().split(/[\s,]+/).map(Number)).filter(a => a.length >= 2 && a.every(isFinite));
  if (pts.length < 2) throw new Error('Enter at least two trials: w/cm and strength, separated by a semicolon.');
  const f = num('k_f'), w = num('k_w'), o = C.threePoint(pts, f, w);
  if (!o.ok) return '<p class="warn">f′cr ' + f + ' MPa lies outside the trials (' + o.min + ' to ' + o.max + ' MPa). Never extrapolate beyond the trial range: batch another trial.</p>';
  const tab = num('k_t'), diff = tab - o.cem;
  return '<h3>Result</h3><div class="big"><div class="kpi"><span>w/cm</span><strong>' + nf(o.wcm, 2) + '</strong></div><div class="kpi"><span>Cement</span><strong>' + o.cem + ' kg/m³</strong><span>' + (diff >= 0 ? diff + ' kg less' : -diff + ' kg more') + ' than ' + tab + '</span></div></div>' +
    stepsHTML([['Bracket f′cr', [f + ' MPa lies between ' + o.y1 + ' MPa (w/cm ' + nf(o.x1, 2) + ') and ' + o.y2 + ' MPa (w/cm ' + nf(o.x2, 2) + ')']],
      ['Interpolate', ['w/cm = ' + nf(o.x1, 2) + ' + (' + o.y1 + ' − ' + f + ') / (' + o.y1 + ' − ' + o.y2 + ') × ' + nf(o.x2 - o.x1, 2) + ' = ' + nf(o.raw, 3) + ' ⟹ ' + nf(o.wcm, 2)]],
      ['Cement', [w + ' / ' + nf(o.wcm, 2) + ' = ' + o.cem + ' kg/m³']]]) +
    '<p class="note">Then recompute the sand (Step 7). A curve belongs to its materials: a new cement, fly ash, aggregate or season calls for new trials.</p>';
}
let lastDesign = null;
function mod2run() {
  const us = $('m_u').value === 'us', sc = $('m_scm').checked, ae = $('m_ae').checked, wt = $('m_wcm').value.trim();
  const prm = { units: us ? 'us' : 'si', strength: $('m_m').value, fc: num('m_fc'), s: $('m_m').value === 'data' ? num('m_s') : 0, n: $('m_m').value === 'data' ? num('m_n') : 0, slump: $('m_sl').value, size: +$('m_size').value, ae, airLevel: $('m_al').value,
    exposure: $('m_ex').value || null, FM: num('m_fm'), DRUW: num('m_dr'), RDc: num('m_rc'), absc: num('m_ac'), RDf: num('m_rf'), absf: num('m_af'), rdCem: num('m_rcem') };
  if (wt) { const v = parseFloat(wt); if (!isFinite(v) || v <= 0 || v > 1) throw new Error('w/cm must be between 0 and 1.'); prm.wcm = v; }
  if (sc) prm.scm = { pct: num('m_sp'), rd: num('m_sr'), red: num('m_wr') / 100 };
  const o = C.design(prm); lastDesign = o;
  const u = fcLabel(us), m = us ? 'lb/yd³' : 'kg/m³', m2 = us ? 'kg/m³' : 'lb/yd³', vu = us ? 'ft³' : 'm³', dd = us ? 0 : 1, vd = us ? 2 : 4, W = us ? 62.4 : 1000;
  const st = [];
  // 1 strength
  const f = o.fcrObj;
  if (f.nodata) st.push(['Required average strength (no records)', ['f′cr = ' + f.eq + ' = ' + nf(f.fcr, dd) + ' ' + u]]);
  else { const e2 = us ? (prm.fc <= 5000 ? 'f′c + 2.33 ks − 500' : '0.90 f′c + 2.33 ks') : (prm.fc <= 35 ? 'f′c + 2.33 ks − 3.5' : '0.90 f′c + 2.33 ks');
    st.push(['Required average strength', ['k = ' + nf(f.k, 2) + ' (n = ' + f.n + '), ks = ' + nf(f.ks, us ? 0 : 2) + ' ' + u, 'f′c + 1.34 ks = ' + nf(f.e1, dd) + ';  ' + e2 + ' = ' + nf(f.e2, dd), 'f′cr = ' + nf(f.fcr, dd) + ' ' + u + ' (larger)']]); }
  // 2 size
  const si = T.sizes_mm.indexOf(prm.size);
  st.push(['Maximum aggregate size and slump', ['D = ' + prm.size + ' mm (' + T.sizes_in[si] + ' in.); slump ' + SLU[prm.slump][0] + ' (' + SLU[prm.slump][1] + ')', '<p class="note">Check D against the limits of Figure 6.4: one fifth of the narrowest form width, three quarters of the clear bar spacing, one third of the slab depth.</p>']]);
  // 3 water, air
  const l3 = ['Table 6.5: water = ' + o.water0 + ' ' + m + (prm.ae ? ' (air-entrained)' : ' (non-air-entrained)'), 'Air ' + (prm.ae ? 'content (' + prm.airLevel + ' exposure)' : 'entrapped') + ' = ' + o.air + ' %'];
  if (o.scm && o.scm.red) l3.push('Admixture lowers the water by ' + nf(o.scm.red * 100, 0) + ' %: ' + o.water0 + ' × (1 − ' + o.scm.red + ') = ' + o.water + ' ' + m);
  st.push(['Water and air (Table 6.5)', l3]);
  // 4 wcm
  const br = o.wc_br, l4 = ['Table 6.6 between ' + br[0] + ' and ' + br[2] + ' ' + u + ': w/cm = ' + br[1] + ' + (' + nf(o.fcr, dd) + ' − ' + br[0] + ')/(' + br[2] + ' − ' + br[0] + ') × (' + br[3] + ' − ' + br[1] + ') = ' + nf(o.wc_raw, 3), 'Rounded down to 0.01 (safe side): ' + nf(o.wcm_str, 2) + (o.wcm_given ? ' (your trial-batch value)' : '')];
  if (o.expo) { l4.push('Exposure ' + o.expo[0] + ': maximum w/cm ' + o.expo[1] + '; ' + (o.wcmGov === 'durability' ? 'durability governs, use ' + o.wcm : 'strength governs, ' + o.wcm_str + ' is within the limit')); l4.push('Minimum f′c for ' + o.expo[0] + ' is ' + (us ? o.expo[2] + ' psi' : o.expo[3] + ' MPa') + ': ' + (o.fcMinOk ? 'met' : 'NOT met by the specified f′c, raise it')); }
  st.push(['Water-cementitious ratio (Table 6.6)', l4]);
  // 5 cement
  const nm = o.scm ? 'cementitious material' : 'cement';
  const l5 = [nm + ' = ' + o.water + ' / ' + nf(o.wcm, 2) + ' = ' + nf(o.cm_raw, 1) + ', rounded up to ' + o.cm + ' ' + m];
  if (o.scm) l5.push('SCM = ' + nf(o.scm.pct, 0) + ' % × ' + o.cm + ' = ' + o.scmMass + ' ' + m + ';  cement = ' + o.cm + ' − ' + o.scmMass + ' = ' + o.cem + ' ' + m, 'ACI counts all cementitious material in w/cm: no efficiency factor.');
  st.push(['Cement content', l5]);
  // 6 coarse
  const b = o.bbRow, fm = prm.FM;
  st.push(['Coarse aggregate (Table 6.7)', ['b/b₀ = ' + b.row[b.i] + ' + (' + nf(fm, 2) + ' − ' + T.fms[b.i].toFixed(2) + ')/(' + T.fms[b.i + 1].toFixed(2) + ' − ' + T.fms[b.i].toFixed(2) + ') × (' + b.row[b.i + 1] + ' − ' + b.row[b.i] + ') = ' + nf(o.bb0_raw, 3) + ', rounded to ' + nf(o.bb0, 2),
    'Gravel = ' + nf(o.bb0, 2) + (us ? ' × 27 × ' : ' × ') + prm.DRUW + ' = ' + o.coarse + ' ' + m + ' (OD)']]);
  // 7 volumes
  const V = o.V, l7 = ['water  ' + nf(o.water, 0) + '/' + (us ? '62.4' : '1000') + ' = ' + nf(V.w, vd) + ' ' + vu, 'cement ' + o.cem + '/' + (us ? '(' + prm.rdCem + ' × 62.4)' : (prm.rdCem * 1000)) + ' = ' + nf(V.c, vd) + ' ' + vu];
  if (V.f != null) l7.push('SCM    ' + o.scmMass + '/' + (us ? '(' + o.scm.rd + ' × 62.4)' : (o.scm.rd * 1000)) + ' = ' + nf(V.f, vd) + ' ' + vu);
  l7.push('air    ' + o.air + ' % = ' + nf(V.a, vd) + ' ' + vu, 'gravel ' + o.coarse + '/(' + prm.RDc + ' × ' + W + ') = ' + nf(V.g, vd) + ' ' + vu, 'sum    = ' + nf(V.sum, vd) + ' ' + vu, 'sand volume = ' + o.Vtot + ' − ' + nf(V.sum, vd) + ' = ' + nf(V.s, vd) + ' ' + vu, 'sand mass = ' + nf(V.s, vd) + ' × ' + prm.RDf + ' × ' + W + ' = ' + o.fine + ' ' + m + ' (OD)');
  st.push(['Absolute volume and sand', l7]);
  // checks
  const l8 = ['Volumes add to ' + o.Vtot + ' ' + vu + ' by construction; paste (water + cementitious) = ' + nf(o.paste, vd) + ' ' + vu + ' (' + nf(100 * o.paste / o.Vtot, 0) + ' % of the volume, about a third)'];
  if (o.mass) l8.push('Mass method (Table 6.9): ' + o.mass.dens + ' − ' + o.water + ' − ' + o.cem + ' − ' + o.coarse_ssd + ' = ' + o.mass.fine_ssd + ' ' + m + ' SSD sand, ' + o.mass.fine_od + ' OD; difference to the absolute volume sand ' + (o.mass.diff >= 0 ? '+' : '') + o.mass.diff + ' (' + nf(o.mass.pct, 1) + ' %). Use it only as a cross-check.');
  st.push(['Quick checks', l8]);
  // result table
  const rows = [['Water', o.water, o.conv.water], ['Cement', o.cem, o.conv.cem]]; if (o.scm) rows.push(['SCM (' + nf(o.scm.pct, 0) + ' %)', o.scmMass, o.conv.scm]);
  rows.push(['Gravel (OD)', o.coarse, o.conv.coarse], ['Sand (OD)', o.fine, o.conv.fine]);
  const tab = '<div class="tw"><table><thead><tr><th>Material</th><th>' + m + '</th><th>' + m2 + '</th><th>SSD ' + m + '</th></tr></thead><tbody>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + (r[0].indexOf('Gravel') === 0 ? o.coarse_ssd : r[0].indexOf('Sand') === 0 ? o.fine_ssd : '') + '</td></tr>').join('') +
    '<tr class="tot"><td>Total</td><td>' + o.total + '</td><td>' + o.conv.total + '</td><td></td></tr></tbody></table></div>';
  return '<h3>Batch masses per ' + (us ? 'yd³' : 'm³') + '</h3><div class="big"><div class="kpi"><span>f′cr</span><strong>' + nf(o.fcr, dd) + ' ' + u + '</strong></div><div class="kpi"><span>w/cm</span><strong>' + nf(o.wcm, 2) + '</strong></div><div class="kpi"><span>Cementitious</span><strong>' + o.cm + '</strong></div></div>' + tab +
    '<p class="note">The ' + m2 + ' column is a conversion (1 kg/m³ = ' + KG + ' lb/yd³), not a second design. Aggregates are oven-dry: correct for moisture before batching.</p>' +
    '<p><button class="btn noprint" type="button" data-send>Send this mix to the moisture correction</button></p>' + stepsHTML(st);
}
function sendToMoisture() {
  const o = lastDesign; if (!o) return; const us = o.units === 'us';
  $('w_u').value = us ? 'us' : 'si'; $('w_mode').value = 'od'; $('w_w').value = o.water; $('w_c').value = o.cem + o.scmMass;
  $('w_1n').value = 'Gravel'; $('w_1m').value = o.coarse; $('w_1c').value = 0.5; $('w_1a').value = o.p.absc;
  $('w_2n').value = 'Sand'; $('w_2m').value = o.fine; $('w_2c').value = 5.0; $('w_2a').value = o.p.absf; $('w_3m').value = '';
  $('w_v').value = 1; $('w_vu').textContent = us ? '(yd³)' : '(m³)'; $('p4').dispatchEvent(new Event('change')); show(4);
}

// ---------- Module 3: BRE (DoE) ----------
function mod3() {
  const p = $('p3'), bands = ['10-30', '30-60', '60-180'];
  p.innerHTML = head('BRE (DoE) mix', 'Chapter 7, Section 7.3, Worked Examples 7.3, 7.4 and 7.5') +
  '<div class="grid"><div class="card"><div class="fields">' +
   F('b_c', 'Strength class', 'C25/30', { opts: T.classes.map(c => ['C' + c[0] + '/' + c[1], 'C' + c[0] + '/' + c[1]]), hint: 'The method uses the characteristic cube strength.' }) +
   F('b_s', 'Standard deviation s <span class="u">(MPa)</span>', 8, { hint: '8 MPa with no records.' }) +
   F('b_k', 'Defective rate', '5', { opts: T.KDEF.map(k => [k[0], k[0] + ' % (k = ' + k[1] + ')']) }) +
   F('b_cem', 'Cement strength class', '42.5', { opts: [['42.5', 'CEM 42.5'], ['52.5', 'CEM 52.5']] }) +
   F('b_agg', 'Aggregates', 'uncrushed', { opts: [['uncrushed', 'Uncrushed coarse and fine'], ['crushed', 'Crushed coarse and fine'], ['mixed', 'Crushed coarse, uncrushed fine']] }) +
   F('b_d', 'Maximum aggregate size', 20, { opts: [[20, '20 mm'], [40, '40 mm']] }) +
   F('b_band', 'Slump', '60-180', { opts: bands.map(b => [b, b.replace('-', ' to ') + ' mm']) }) +
   F('b_p6', 'Passing the 600 µm sieve <span class="u">(%)</span>', 60, { opts: T.PASS.map(x => [x, x + ' %']) }) +
   F('b_rd', 'Aggregate particle density (SSD)', 2.6, { step: '0.01', hint: 'Between 2.4 and 2.9.' }) +
   F('b_ex', 'Exposure class (fills the limits)', '', { opts: [['', 'Enter limits below']].concat(Object.keys(T.F1).filter(k => T.F1[k].wc != null).map(k => [k, k + ' (' + T.F1[k].wc + ', ' + T.F1[k].cmin + ' kg/m³)'])) }) +
   F('b_wc', 'Maximum w/c', 0.60, { step: '0.01' }) +
   F('b_cm', 'Minimum cement <span class="u">(kg/m³)</span>', 280) +
   F('b_fa', 'Fly ash as share of cement plus fly ash', 0, { opts: [[0, 'None'], [10, '10 %'], [20, '20 %'], [30, '30 %'], [40, '40 %'], [50, '50 %']], hint: 'Worked Example 7.5 (uncrushed aggregate, CEM 42.5).' }) +
   F('b_sp', 'Coarse fractions (proportions)', '', { type: 'text', hint: 'Optional, e.g. 1:2. Default 1:2 for 20 mm and 1:1.5:3 for 40 mm.' }) +
  '</div></div><div class="card out" id="p3out" aria-live="polite"></div></div>';
  $('b_ex').addEventListener('change', () => { const v = $('b_ex').value; if (v) { $('b_wc').value = T.F1[v].wc; $('b_cm').value = T.F1[v].cmin; } });
  const run = wrap('p3', mod3run); p.addEventListener('input', run); p.addEventListener('change', run); run();
}
function mod3run() {
  const cl = $('b_c').value, cube = +/^C\d+\/(\d+)$/.exec(cl)[1], s = num('b_s'), kd = +$('b_k').value, k = C.kdefOf(kd), pct = +$('b_fa').value;
  const base = { fc: cube, s, k, cem: $('b_cem').value, agg: $('b_agg').value, dmax: +$('b_d').value, band: $('b_band').value, rd: num('b_rd'), p600: +$('b_p6').value, wcmax: num('b_wc'), cmin: num('b_cm') };
  const sp = $('b_sp').value.trim(); if (sp) { base.split = sp.split(/[:,\s]+/).filter(Boolean).map(Number); if (base.split.some(x => !(x > 0))) throw new Error('Coarse fractions: use positive numbers such as 1:2.'); }
  return pct > 0 ? bre5(cl, base, pct) : bre3(cl, base);
}
function wcStep(o, cl) { return ['Free water-cement ratio (Figure 4 curve, constructed)', ['Table 2: strength at free w/c 0.5 = ' + o.f05 + ' MPa.', 'The curve through that point reaches ' + o.fm + ' MPa at free w/c = ' + nf(o.wc_s != null ? o.wc_s : o.r, 2), '<p class="note">The book plots the Figure 4 family from a fitted curve of the Abrams form, not from the printed BRE chart, so the last digit can differ from a chart reading.</p>']]; }
function bre3(cl, p) {
  const o = C.bre(p), bi = T.BANDS.indexOf(p.band), ag = p.agg;
  const st = [];
  st.push(['Target mean strength', ['M = k × s = ' + p.k + ' × ' + p.s + ' = ' + nf(p.k * p.s, 2) + ', rounded to ' + o.M + ' MPa', 'f<sub>m</sub> = ' + cl + ' (cube ' + p.fc + ') + ' + o.M + ' = ' + o.fm + ' MPa']]);
  st.push(wcStep(o, cl));
  st.push(['Free w/c to use', ['Strength gives ' + nf(o.wc_s, 2) + '; durability limit ' + nf(p.wcmax, 2) + '. Use ' + nf(o.wc, 2) + ' (' + o.gov + ' governs).']]);
  st.push(['Free water (Table 3)', [ag === 'mixed' ? 'Uncrushed ' + o.Wf + ', crushed ' + o.Wc + ' kg/m³: W = 2/3 × ' + o.Wf + ' + 1/3 × ' + o.Wc + ' = ' + o.W + ' kg/m³' : 'W = ' + o.W + ' kg/m³ (' + p.dmax + ' mm ' + ag + ', slump ' + p.band + ' mm)']]);
  st.push(['Cement content', ['C = ' + o.W + ' / ' + nf(o.wc, 2) + ' = ' + o.C + ' kg/m³', 'Minimum ' + p.cmin + ': ' + ok(o.C_ok, 'satisfied', 'too low, raise it to ' + p.cmin + ' and reduce w/c')]]);
  st.push(['Wet density and total aggregate (Figure 5)', ['D = ' + o.D + ' kg/m³ for W = ' + o.W + ' and particle density ' + p.rd, 'Total aggregate = ' + o.D + ' − ' + o.C + ' − ' + o.W + ' = ' + o.TA + ' kg/m³']]);
  st.push(['Sand proportion (Figure 6)', ['Fine aggregate = ' + o.sp + ' % of total aggregate (' + p.dmax + ' mm, w/c ' + nf(o.wc, 2) + ', ' + p.p600 + ' % passing 600 µm)', 'Sand = ' + o.TA + ' × ' + o.sp + ' / 100 = ' + o.FA + ' kg/m³; coarse = ' + o.CA + ' kg/m³ split ' + o.split.join(':') + ' = ' + o.CAs.join(', ')]]);
  const f = o.final, fu = o.final_us;
  const rows = [['Cement', o.C, f.C, fu.C], ['Free water', o.W, f.W, fu.W], ['Fine aggregate', o.FA, f.FA, fu.FA]].concat(o.CAs.map((x, i) => ['Coarse ' + (i + 1), x, f.CAs[i], fu.CAs[i]]));
  return '<h3>Mix per m³</h3><div class="big"><div class="kpi"><span>Free w/c</span><strong>' + nf(o.wc, 2) + '</strong></div><div class="kpi"><span>Cement</span><strong>' + f.C + '</strong></div><div class="kpi"><span>Wet density</span><strong>' + o.D + '</strong></div></div>' +
    '<div class="tw"><table><thead><tr><th>Material</th><th>Calculated kg/m³</th><th>To 5 kg/m³</th><th>lb/yd³</th></tr></thead><tbody>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>').join('') +
    '<tr class="tot"><td>Total</td><td>' + o.D + '</td><td>' + f.sum + '</td><td>' + fu.sum + '</td></tr></tbody></table></div>' +
    '<p class="note">Final w/c with the rounded masses: ' + nf(o.wc_final, 2) + '. Masses assume SSD aggregates; correct for moisture in module 4 (SSD basis).</p>' + stepsHTML(st);
}
function bre5(cl, p, pct) {
  const o = C.breFA(Object.assign({}, p, { pct })), st = [], f = o.final, fu = o.final_us;
  st.push(['Target mean and free w/c', ['M = ' + o.M + ' MPa, f<sub>m</sub> = ' + p.fc + ' + ' + o.M + ' = ' + o.fm + ' MPa (' + cl + ')', 'Table 2: ' + o.f05 + ' MPa at 0.5, so the free w/c to reach ' + o.fm + ' MPa is ' + nf(o.r, 2) + ' (constructed curve)']]);
  st.push(['Free water with fly ash (Tables 3 and 9)', ['W = ' + o.W0 + ' − ' + o.dW + ' = ' + o.W + ' kg/m³ (' + pct + ' % fly ash, slump ' + p.band + ' mm)']]);
  st.push(['Cement and fly ash', ['Cement plus 0.7 fly ash weight: W/r = ' + o.W + ' / ' + nf(o.r, 2) + ' = ' + nf(o.Wr, 1) + ' kg/m³', 'C = ' + nf(o.Wr, 1) + ' × (100 − ' + pct + ') / ' + o.den + ' = ' + o.C + ';  F = ' + nf(o.Wr, 1) + ' × ' + pct + ' / ' + o.den + ' = ' + o.F, 'W/(C + F) = ' + nf(o.wcf, 2)]]);
  st.push(['EN 206 k-value check', ['Counted fly ash ≤ 0.33 C = ' + nf(o.fcount, 1) + '; equivalent binder = ' + o.C + ' + 0.4 × ' + nf(o.fuse, 1) + ' = ' + nf(o.eqEN, 1), 'W/(C + 0.4F) = ' + nf(o.wbEN, 2) + ' (limit ' + nf(p.wcmax, 2) + '): ' + ok(o.ok_wc, 'met', 'exceeds the limit'), 'Binder ' + nf(o.eqEN, 1) + ' (minimum ' + p.cmin + '): ' + ok(o.ok_c, 'met', 'too low'), 'Reduced cement minimum ' + p.cmin + ' − 0.4 (' + p.cmin + ' − 200) = ' + o.c_low + ': C = ' + o.C + ' ' + ok(o.ok_red, 'above it', 'below it')]]);
  st.push(['Wet density, aggregate and sand', ['D = ' + o.D + ';  total aggregate = ' + o.D + ' − ' + o.CF + ' − ' + o.W + ' = ' + o.TA + ' kg/m³', 'Sand ' + o.sp + ' % = ' + o.FA + ';  coarse ' + o.CA + ' (1:2 = ' + o.CAs.join(', ') + ')']]);
  const rows = [['Cement', o.C, f.C, fu.C], ['Fly ash', o.F, f.F, fu.F], ['Free water', o.W, f.W, fu.W], ['Fine aggregate', o.FA, f.FA, fu.FA], ['Coarse 1', o.CAs[0], f.CAs[0], fu.CAs[0]], ['Coarse 2', o.CAs[1], f.CAs[1], fu.CAs[1]]];
  return '<h3>Mix per m³ with ' + pct + ' % fly ash</h3><div class="big"><div class="kpi"><span>Free w/c</span><strong>' + nf(o.r, 2) + '</strong></div><div class="kpi"><span>W/(C+F)</span><strong>' + nf(o.wcf, 2) + '</strong></div><div class="kpi"><span>Cement</span><strong>' + f.C + '</strong></div></div>' +
    '<div class="tw"><table><thead><tr><th>Material</th><th>Calculated kg/m³</th><th>To 5 kg/m³</th><th>lb/yd³</th></tr></thead><tbody>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>').join('') +
    '<tr class="tot"><td>Total</td><td>' + o.D + '</td><td>' + f.sum + '</td><td></td></tr></tbody></table></div>' +
    '<p class="note">US w/cm with the rounded lb/yd³ masses: ' + nf(o.wcm_us, 2) + '. The fly ash route is printed in the book for uncrushed aggregate and CEM 42.5; crushed or mixed aggregates are not offered here.</p>' + stepsHTML(st);
}

// ---------- Module 4: moisture ----------
function mod4() {
  const p = $('p4'), row = (i, n, m, c, a) => F('w_' + i + 'n', 'Aggregate ' + i, n, { type: 'text' }) + F('w_' + i + 'm', 'Design mass', m) + F('w_' + i + 'c', 'Moisture <span class="u">(%)</span>', c, { step: '0.1' }) + F('w_' + i + 'a', 'Absorption <span class="u">(%)</span>', a, { step: '0.01' });
  p.innerHTML = head('Moisture correction of a batch', 'Chapter 4, Section 4.4, Worked Example 4.3; Chapter 6, Section 6.3, Worked Example 6.5; Chapter 7, Worked Example 7.6') +
  '<div class="grid"><div class="card"><div class="fields">' +
   F('w_u', 'Units', 'si', { opts: [['si', 'SI (kg/m³)'], ['us', 'US (lb/yd³)']] }) +
   F('w_mode', 'Basis of the design masses', 'od', { opts: [['od', 'Oven-dry (ACI absolute volume)'], ['ssd', 'SSD (EN practice, Worked Example 4.3)'], ['ssd_simple', 'SSD, free-water method (Worked Example 7.6)']] }) +
   F('w_w', 'Design water', 193) + F('w_c', 'Cement (and SCM)', 403) +
   row(1, 'Gravel', 1059, 0.5, 1.56) + row(2, 'Sand', 672, 5.0, 1.2) + row(3, '', '', 0, 0) +
   F('w_v', 'Batch size <span class="u" id="w_vu">(m³)</span>', 1, { step: '0.01' }) +
  '</div><p class="note">Moisture is the total moisture content of the stockpile on an oven-dry basis. Leave the design mass of aggregate 3 empty if unused.</p></div><div class="card out" id="p4out" aria-live="polite"></div></div>';
  $('w_u').addEventListener('change', () => { $('w_vu').textContent = $('w_u').value === 'us' ? '(yd³)' : '(m³)'; });
  const run = wrap('p4', mod4run); p.addEventListener('input', run); p.addEventListener('change', run); run();
}
function mod4run() {
  const us = $('w_u').value === 'us', mode = $('w_mode').value, agg = [];
  for (let i = 1; i <= 3; i++) { const mv = $('w_' + i + 'm').value.trim(); if (mv === '') continue; agg.push({ name: $('w_' + i + 'n').value || 'Aggregate ' + i, mass: num('w_' + i + 'm'), mc: num('w_' + i + 'c'), abs: num('w_' + i + 'a') }); }
  if (!agg.length) throw new Error('Enter the design mass of at least one aggregate.');
  const water = num('w_w'), cem = num('w_c'), v = num('w_v'), m = us ? 'lb' : 'kg';
  const o = C.moisture({ mode, stockDp: us || mode === 'ssd_simple' ? 0 : 1, water, cement: cem, volume: v, others: [{ name: 'Cement and SCM', mass: cem }], agg });
  const sd = us || mode === 'ssd_simple' ? 0 : 1, bd = v % 1 ? 1 : sd;
  const rows = o.rows.map((r, i) => '<tr><td>' + esc(r.name) + '</td><td>' + (r.od != null && mode === 'ssd' ? r.od : r.mass) + '</td><td>' + nf(r.mc, 1) + ' / ' + nf(r.abs, 2) + '</td><td>' + nf(r.free, mode === 'ssd_simple' ? 0 : 1) + '</td><td>' + nf(r.stock, 1) + '</td><td>' + nf(o.batch.agg[i].mass, 1) + '</td></tr>').join('');
  const st = [];
  st.push(['Free water in each stockpile', o.rows.map(r => mode === 'ssd_simple' ? esc(r.name) + ': free % = ' + nf(r.mc, 1) + ' − ' + nf(r.abs, 2) + ' = ' + nf(r.freePct, 1) + ' %; free water = ' + r.mass + ' × ' + nf(r.freePct, 1) + '/100 = ' + nf(r.free, 0) + ' ' + m : esc(r.name) + ': ' + (mode === 'ssd' ? 'OD = ' + r.mass + ' / (1 + ' + r.abs + '/100) = ' + nf(r.od, 2) + ';  ' : '') + 'free = ' + (r.od) + ' × (' + nf(r.mc, 1) + ' − ' + nf(r.abs, 2) + ')/100 = ' + nf(r.free, 1) + ' ' + m), '<p class="note">A negative value means the aggregate is drier than SSD and will take water from the mix.</p>']);
  st.push(['Mass to weigh from the stockpile', o.rows.map(r => mode === 'ssd_simple' ? esc(r.name) + ' = ' + r.mass + ' × (1 + ' + nf(r.freePct, 1) + '/100) = ' + nf(r.stock, 0) + ' ' + m : esc(r.name) + ' = ' + r.od + ' × (1 + ' + nf(r.mc, 1) + '/100) = ' + nf(r.stock, 1) + ' ' + m)]);
  st.push(['Water to add', ['Batch water = ' + water + ' − (' + o.rows.map(r => nf(r.free, mode === 'ssd_simple' ? 0 : 1)).join(') − (') + ') = ' + nf(o.wb, 1) + ' ' + m]]);
  const tot = o.rows.reduce((a, r) => a + r.stock, 0) + o.wb + cem;
  const skip = o.wc_if_skipped;
  return '<h3>Masses to weigh</h3><div class="big"><div class="kpi"><span>Water to add</span><strong>' + nf(o.wb, 1) + '</strong></div><div class="kpi"><span>Free water in aggregates</span><strong>' + nf(o.free, 1) + '</strong></div><div class="kpi"><span>Fresh density</span><strong>' + nf(o.total, 1) + '</strong></div></div>' +
    '<div class="tw"><table><thead><tr><th>Material</th><th>Design ' + m + '</th><th>Moisture / absorption %</th><th>Free water ' + m + '</th><th>Weigh ' + m + '</th><th>Batch of ' + v + ' ' + (us ? 'yd³' : 'm³') + '</th></tr></thead><tbody>' + rows +
    '<tr><td>Water</td><td>' + water + '</td><td></td><td></td><td>' + nf(o.wb, 1) + '</td><td>' + nf(o.batch.water, bd) + '</td></tr><tr><td>Cement and SCM</td><td>' + cem + '</td><td></td><td></td><td>' + cem + '</td><td>' + nf(o.batch.others[0].mass, bd) + '</td></tr></tbody></table></div>' +
    '<p class="note">Fresh density with the corrected masses: ' + nf(o.total, 1) + ' ' + m + '/' + (us ? 'yd³' : 'm³') + '. If the correction were skipped, the effective w/cm would be about ' + nf(skip, 3) + ' instead of ' + nf(water / cem, 3) + '.</p>' + stepsHTML(st);
}

// ---------- Module 5: EN 206 ----------
const EXG = ['X0', 'XC1', 'XC2', 'XC3', 'XC4', 'XS1', 'XS2', 'XS3', 'XD1', 'XD2', 'XD3', 'XF1', 'XF2', 'XF3', 'XF4', 'XA1', 'XA2', 'XA3'];
function mod5() {
  const p = $('p5');
  p.innerHTML = head('EN 206 checks and k-value', 'Chapter 7, Section 7.2, Worked Examples 7.1 and 7.2; Chapter 3, Worked Example 3.4 (k-value); Section 7.4, Worked Examples 7.7 and 7.8 (conformity)') +
  '<div class="grid"><div class="card"><h3>Limiting values (Annex F)</h3><fieldset><legend>Exposure classes that apply</legend><div class="xgrid">' + EXG.map(x => '<label><input type="checkbox" class="xc" value="' + x + '"' + (['XC4', 'XD3', 'XF2'].indexOf(x) >= 0 ? ' checked' : '') + '>' + x + '</label>').join('') + '</div></fieldset>' +
   '<div class="fields" style="margin-top:.8rem">' + F('x_s', 'Class required by the structure', 'C25/30', { opts: T.classes.map(c => ['C' + c[0] + '/' + c[1], 'C' + c[0] + '/' + c[1]]) }) + '</div></div><div class="card out" id="p5aout" aria-live="polite"></div></div>' +
  '<div class="grid"><div class="card"><h3>k-value (fly ash)</h3><div class="fields">' +
   F('k_c', 'Cement <span class="u">(kg/m³)</span>', 280) + F('k_f', 'Fly ash <span class="u">(kg/m³)</span>', 100) + F('k_w', 'Water <span class="u">(kg/m³)</span>', 150) +
   F('k_k', 'k-value', 0.4, { step: '0.05' }) + F('k_cap', 'Maximum counted share of cement', 0.33, { step: '0.01' }) +
   F('k_wc', 'Limit: maximum w/b', 0.50, { step: '0.01' }) + F('k_cm', 'Limit: minimum cement <span class="u">(kg/m³)</span>', 300) +
  '</div><p class="note noprint"><button class="btn" type="button" id="k_use">Use the governing limits from above</button></p></div><div class="card out" id="p5bout" aria-live="polite"></div></div>' +
  '<div class="grid"><div class="card"><h3>Conformity of strength</h3><div class="fields">' +
   F('c_f', 'Characteristic cube strength f<sub>ck</sub> <span class="u">(MPa)</span>', 37, { hint: 'C30/37: 37 MPa. C25/30: 30 MPa.' }) +
   F('c_sg', 'Assumed standard deviation σ <span class="u">(MPa)</span>', 4.0, { step: '0.1' }) +
   F('c_i', 'Initial production: three results <span class="u">(MPa)</span>', '43.5, 41.0, 39.5', { type: 'text', full: true }) +
   F('c_n', 'Continuous production: fifteen results <span class="u">(MPa)</span>', '36.5, 41.0, 33.5, 38.0, 35.5, 40.5, 31.0, 37.5, 39.0, 34.5, 42.0, 36.0, 33.0, 38.5, 35.0', { type: 'text', full: true, hint: 'Worked Example 7.8 uses C25/30, so set f<sub>ck</sub> to 30.' }) +
  '</div></div><div class="card out" id="p5cout" aria-live="polite"></div></div>';
  const mk = (id, fn) => () => { const out = $(id); try { out.innerHTML = fn(); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } };
  const ra = mk('p5aout', en5a), rb = mk('p5bout', en5b), rc = mk('p5cout', en5c), all = () => { ra(); rb(); rc(); };
  p.addEventListener('input', all); p.addEventListener('change', all); all();
  $('k_use').addEventListener('click', () => { const g = C.enLimits(sel(), $('x_s').value); if (g.wc != null) $('k_wc').value = g.wc; if (g.cmin != null) $('k_cm').value = g.cmin; all(); });
}
const sel = () => Array.prototype.slice.call(document.querySelectorAll('.xc:checked')).map(x => x.value);
function en5a() {
  const ex = sel(); if (!ex.length) throw new Error('Tick at least one exposure class.');
  const g = C.enLimits(ex, $('x_s').value), d = x => x == null ? '–' : x;
  return '<h3>Governing limits</h3><div class="big"><div class="kpi"><span>Max w/c</span><strong>' + d(g.wc) + '</strong></div><div class="kpi"><span>Min cement</span><strong>' + d(g.cmin) + '</strong></div><div class="kpi"><span>Min class</span><strong>' + g.cls_gov + '</strong></div><div class="kpi"><span>Min air</span><strong>' + (g.air != null ? g.air + ' %' : '–') + '</strong></div></div>' +
    '<div class="tw"><table><thead><tr><th>Class</th><th>Max w/c</th><th>Min class</th><th>Min cement kg/m³</th><th>Min air %</th></tr></thead><tbody>' + g.rows.map(r => '<tr><td>' + r.cls + '</td><td>' + d(r.wc) + '</td><td>' + r.mincls + '</td><td>' + d(r.cmin) + '</td><td>' + d(r.air) + '</td></tr>').join('') + '</tbody></table></div>' +
    '<p class="note">The strictest value of each column governs. Minimum cement ' + d(g.cmin) + ' kg/m³' + (g.cmin ? ' = ' + g.cmin_us + ' lb/yd³' : '') + '. The minimum class is the higher of the exposure classes and the structural class: ' + g.cls_gov + ' (cube ' + g.fc_cube + ' MPa). These are recommended values; the national provisions in force prevail.</p>';
}
function en5b() {
  const c = num('k_c'), f = num('k_f'), w = num('k_w'), r = C.kvalue(c, f, w, { k: num('k_k'), cap: num('k_cap'), cmin: num('k_cm'), wcmax: num('k_wc') });
  return '<h3>Equivalent binder</h3><div class="big"><div class="kpi"><span>c + k f</span><strong>' + nf(r.eq, 1) + '</strong></div><div class="kpi"><span>w/(c + k f)</span><strong>' + nf(r.wb, 2) + '</strong></div><div class="kpi"><span>Without k</span><strong>' + nf(r.naive, 2) + '</strong></div></div>' +
    stepsHTML([['Fly ash that may be counted', ['Maximum counted = ' + r.cap + ' × ' + c + ' = ' + nf(r.fmax, 1) + ' kg/m³', 'Counted = min(' + f + ', ' + nf(r.fmax, 1) + ') = ' + nf(r.fcount, 1) + (r.excess > 0 ? ';  the other ' + nf(r.excess, 1) + ' does not count towards w/b or cement' : '')]],
      ['Equivalent binder and ratio', ['c + k f = ' + c + ' + ' + r.k + ' × ' + nf(r.fcount, 1) + ' = ' + nf(r.eq, 1) + ' kg/m³', 'w/(c + k f) = ' + w + ' / ' + nf(r.eq, 1) + ' = ' + nf(r.wb, 2) + ' (' + nf(r.ratio, 3) + ')', 'Counting all binder, as ACI does: ' + w + ' / ' + (c + f) + ' = ' + nf(r.naive, 2)]],
      ['Check against the limits', ['w/b ' + nf(r.wb, 2) + ' ≤ ' + nf(num('k_wc'), 2) + ': ' + ok(r.ok_wc, 'met', 'not met'), 'c + k f = ' + nf(r.eq, 1) + ' ≥ ' + num('k_cm') + ': ' + ok(r.ok_c, 'met', 'not met'), 'The minimum cement may be reduced by k (' + num('k_cm') + ' − 200) = ' + r.red + ', to ' + r.c_low + ' kg/m³ of cement, when the national provisions allow it.']]]);
}
function en5c() {
  const fck = num('c_f'), sg = num('c_sg'), a = C.conformInitial(fck, list('c_i', 3)), b = C.conformContinuous(fck, list('c_n', 15), sg);
  return '<h3>Initial production (3 results)</h3>' + stepsHTML([['Criteria 1 and 2', ['Mean = ' + nf(a.mean, 1) + ' MPa; required ≥ f<sub>ck</sub> + 4 = ' + a.crit_m + ': ' + ok(a.ok_m, 'met', 'not met'), 'Lowest = ' + a.mn + ' MPa; required ≥ f<sub>ck</sub> − 4 = ' + a.crit_i + ': ' + ok(a.ok_i, 'met', 'not met')]]]) +
    '<h3 class="sub">Continuous production (' + b.n + ' results)</h3>' + stepsHTML([['Standard deviation', ['Mean = ' + nf(b.mean, 1) + ' MPa, s = ' + nf(b.s, 2) + ' MPa', 'Accepted range for σ = ' + sg + ': ' + nf(b.lo, 2) + ' to ' + nf(b.hi, 2) + ': ' + ok(b.s_ok, 'within, σ stays', 'outside, σ must be re-estimated')]],
      ['Criteria 1 and 2', ['Mean ≥ f<sub>ck</sub> + 1.48 σ = ' + fck + ' + ' + b.M + ' = ' + nf(b.crit_m, 1) + ': ' + ok(b.ok_m, 'met', 'not met'), 'Lowest = ' + b.mn + ' ≥ f<sub>ck</sub> − 4 = ' + b.crit_i + ': ' + ok(b.ok_i, 'met', 'not met')]]]) +
    '<p class="note">Simplified from EN 206 as printed in the book: the cube criteria for initial and continuous production only.</p>';
}

// ---------- tabs ----------
function show(n) {
  for (let i = 1; i <= 5; i++) { const t = $('t' + i), on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('p' + i).hidden = !on; }
  $('t' + n).scrollIntoView && $('t' + n).scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.id.slice(1)); });
document.querySelector('nav.tabs').addEventListener('keydown', e => {
  const cur = +document.querySelector('nav.tabs [aria-selected=true]').id.slice(1); let n = cur;
  if (e.key === 'ArrowRight') n = cur % 5 + 1; else if (e.key === 'ArrowLeft') n = (cur + 3) % 5 + 1; else if (e.key === 'Home') n = 1; else if (e.key === 'End') n = 5; else return;
  e.preventDefault(); show(n); $('t' + n).focus();
});
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });
mod1(); mod2(); mod3(); mod4(); mod5();
const h = /^#t?([1-5])$/.exec(location.hash); if (h) show(+h[1]);
})();
