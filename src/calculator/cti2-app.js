(function () {
'use strict';
const C = CTI2, $ = id => document.getElementById(id);
const nf = (v, d) => (v == null || !isFinite(v) ? '–' : C.rh(v, d).toFixed(d)).replace(/^-/, '−');
const big = (v, d) => (v == null || !isFinite(v) ? '–' : Number(C.rh(v, d || 0)).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EQ = s => '<div class="eq">' + s + '</div>';
const NOTE = s => '<p class="note">' + s + '</p>';
const WARN = s => '<p class="warn">' + s + '</p>';
const KPI = (l, v, s) => '<div class="kpi"><span>' + l + '</span><strong>' + v + '</strong>' + (s ? '<span>' + s + '</span>' : '') + '</div>';
const BIG = a => '<div class="big">' + a.join('') + '</div>';
const LIMIT = '<p class="warn">' + C.NOTE + '</p>';
const GRID = 'grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))';
const ue = 'µε';
function F(id, label, val, o) {
  o = o || {};
  const hint = o.hint ? '<small class="h">' + o.hint + '</small>' : '', cls = 'f' + (o.full ? ' full' : '');
  if (o.opts) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
    o.opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + hint + '</div>';
  if (o.area) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="' + (o.rows || 5) + '" spellcheck="false" style="font:.86rem/1.45 var(--mono);white-space:pre;overflow:auto">' + esc(val) + '</textarea>' + hint + '</div>';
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
function rows(txt, n) {
  const out = [];
  String(txt).split(/[\n;]+/).forEach(line => { const p = line.trim().split(/[\s,\t]+/).filter(Boolean).map(s => parseFloat(s.replace(',', '.'))); if (p.length >= n && p.slice(0, n).every(isFinite)) out.push(p.slice(0, n)); });
  return out;
}
const preset = (id, sets) => $(id).addEventListener('change', () => { const s = sets[$(id).value]; if (s) Object.keys(s).forEach(k => { const el = $(k); if (el) el.value = s[k]; }); });

// ================= Tab 1: shrinkage =================
function mod1() {
  $('p1').innerHTML = head('Drying and autogenous shrinkage', 'Volume 2, Chapter 12, Equations 12.1 to 12.7, Table 12.3, Worked Examples 12.1 and 12.2') +
  NOTE('EN 1992-1-1:2004 (class N cement) gives the shrinkage strain from the member size, the humidity and the strength; the ACI PRC-209-92 time functions spread an ultimate value you assume over time. Strains are in microstrain (µε, 10⁻⁶).') +
  block('EN model', F('s_fck', 'f<sub>ck</sub>', 30, { unit: 'MPa' }) + F('s_fcm', 'f<sub>cm</sub>', 38, { unit: 'MPa', hint: 'f<sub>ck</sub> + 8 MPa when not measured.' }) +
    F('s_Ac', 'Cross section A<sub>c</sub>', 200000, { unit: 'mm²', hint: 'Per meter width for a slab: 200 mm × 1000 mm.' }) + F('s_u', 'Drying perimeter u', 1000, { unit: 'mm', hint: 'Top face only: 1000 mm per meter. Both faces would halve h<sub>0</sub>.' }) +
    F('s_RH', 'Relative humidity', 50, { unit: '%' }) + F('s_ts', 'End of moist curing t<sub>s</sub>', 7, { unit: 'days' }) + F('s_t', 'Age t', 365, { unit: 'days' }) + F('s_L', 'Length of the member', 12.0, { unit: 'm' }), 'p1a') +
  block('ACI time function', F('a_e', 'Assumed ultimate shrinkage ε<sub>sh,u</sub>', 600, { unit: 'µε' }) + F('a_c', 'Curing', '35', { opts: [['35', 'Moist cured 7 days: t / (35 + t)'], ['55', 'Steam cured: t / (55 + t)']] }) +
    F('a_t', 'Ages to report', '28, 90, 365', { full: true, area: true, rows: 1 }) + F('a_L', 'Length of the slab', 80, { unit: 'ft', hint: 'Worked Example 12.2: 80 ft = 960 in.' }), 'p1b');
  live('p1', [['p1a', m1a], ['p1b', m1b]]);
}
function m1a() {
  const s = C.shrinkEN({ Ac: num('s_Ac'), u: num('s_u'), fck: num('s_fck'), fcm: num('s_fcm'), RH: num('s_RH'), ts: num('s_ts'), t: num('s_t'), L: num('s_L') });
  if (num('s_t') <= num('s_ts')) throw new Error('The age t must be later than the end of curing t<sub>s</sub>.');
  return '<h3>Result</h3>' + BIG([KPI('Total shrinkage ε<sub>cs</sub>', s.ecs + ' ' + ue, nf(s.frac * 100, 0) + '% of the final ' + s.ecsInf + ' ' + ue), KPI('Drying', s.ecd + ' ' + ue), KPI('Autogenous', s.eca + ' ' + ue), KPI('Free shortening', nf(s.dL, 1) + ' mm', nf(s.dLin, 2) + ' in.')]) +
    stepsHTML([['Notional size and factors (Table 12.3, Eq. 12.5)', ['h<sub>0</sub> = 2 × ' + big(num('s_Ac')) + ' / ' + num('s_u') + ' = ' + s.h0 + ' mm; k<sub>h</sub> = ' + nf(s.kh, 3) + '; β<sub>RH</sub> = 1.55 [1 − (' + num('s_RH') + '/100)³] = ' + nf(s.bRH, 3)]],
      ['Basic drying strain (Eq. 12.4, α<sub>ds1</sub> = 4, α<sub>ds2</sub> = 0.12)', ['ε<sub>cd,0</sub> = 0.85 × (220 + 440) × exp(−0.12 × ' + num('s_fcm') + '/10) × ' + nf(s.bRH, 3) + ' = ' + s.e0 + ' ' + ue]],
      ['Drying strain (Eqs. 12.3, 12.2)', ['β<sub>ds</sub> = ' + s.dt + ' / (' + s.dt + ' + 0.04 × √' + s.h0 + '³) = ' + nf(s.bds, 3) + '; ε<sub>cd</sub> = ' + nf(s.bds, 3) + ' × ' + nf(s.kh, 3) + ' × ' + s.e0 + ' = ' + s.ecd]],
      ['Autogenous strain (Eq. 12.6)', ['final 2.5 × (' + num('s_fck') + ' − 10) = ' + s.ecaInf + '; β<sub>as</sub> = 1 − exp(−0.2 √' + num('s_t') + ') = ' + nf(s.bas, 3) + '; ε<sub>ca</sub> = ' + s.eca + ' ' + ue]],
      ['Total and length change', ['ε<sub>cs</sub> = ' + s.ecd + ' + ' + s.eca + ' = ' + s.ecs + ' ' + ue + '; ΔL = ' + s.ecs + ' × 10⁻⁶ × ' + num('s_L') + ' m = ' + nf(s.dL, 1) + ' mm']]]) +
    NOTE('Free shrinkage: a restrained member cracks or develops stress instead of shortening freely. Class N cement only, as in the book.') + LIMIT;
}
function m1b() {
  const ts = rows($('a_t').value.replace(/,/g, ' ').split(/\s+/).join('\n'), 1).map(r => r[0]), esu = num('a_e'), steam = $('a_c').value === '55', Lin = num('a_L') * 12;
  if (!ts.length) throw new Error('Enter at least one age in days.');
  const r = ts.map(t => Object.assign({ t }, C.shrinkACI(esu, t, Lin, steam)));
  return '<h3>Result</h3>' + table(['Age, days', 'f(t)', 'Strain, ' + ue, 'Shortening, in.', 'mm'], r.map(x => [x.t, x.t + ' / (' + x.c + ' + ' + x.t + ') = ' + nf(x.f, 2), x.e, nf(x.d, 2), nf(x.d * 25.4, 0)])) +
    NOTE('The ultimate value is an assumption (600 µε in Worked Example 12.2), not a property of the concrete: the time function only spreads it over time. ' + (r.length > 1 ? 'Between ' + r[0].t + ' and ' + r[r.length - 1].t + ' days the slab shortens a further ' + nf(r[r.length - 1].d - r[0].d, 2) + ' in.' : ''));
}

// ================= Tab 2: creep =================
function mod2() {
  $('p2').innerHTML = head('Creep and the effective modulus', 'Volume 2, Chapter 12, Equations 12.9 and 12.10, Worked Example 12.3 (EN 1992-1-1 Annex B)') + LIMIT +
  block('Member and load', F('c_fck', 'f<sub>ck</sub>', 25, { unit: 'MPa' }) + F('c_fcm', 'f<sub>cm</sub>', 33, { unit: 'MPa' }) + F('c_Ac', 'Cross section A<sub>c</sub>', 160000, { unit: 'mm²' }) + F('c_u', 'Perimeter exposed to drying u', 1600, { unit: 'mm' }) +
    F('c_RH', 'Relative humidity', 50, { unit: '%' }) + F('c_t0', 'Age at loading t<sub>0</sub>', 28, { unit: 'days' }) + F('c_y', 'Duration of the load', 50, { unit: 'years' }) +
    F('c_s', 'Sustained stress σ', 8.0, { unit: 'MPa' }) + F('c_L', 'Length', 3.5, { unit: 'm' }), 'p2a');
  live('p2', [['p2a', m2]]);
}
function m2() {
  const fck = num('c_fck'), c = C.creepEN({ Ac: num('c_Ac'), u: num('c_u'), fck, fcm: num('c_fcm'), RH: num('c_RH'), t0: num('c_t0'), days: num('c_y') * 365, sig: num('c_s'), L: num('c_L') });
  const a1 = c.a[0] !== 1 || c.a[1] !== 1;
  return '<h3>Result</h3>' + BIG([KPI('Creep coefficient φ', nf(c.phi, 2), 'after ' + num('c_y') + ' years'), KPI('Total strain', c.etot + ' ' + ue, nf(c.ratio, 1) + ' × the elastic ' + c.eel), KPI('Shortening', nf(c.dLtot, 1) + ' mm', 'elastic ' + nf(c.dLel, 1) + ' mm'), KPI('Stress', nf(num('c_s') / fck * 100, 0) + '% of f<sub>ck</sub>', c.linear ? 'linear creep applies' : 'above 0.45 f<sub>ck</sub>')]) +
    (c.linear ? '' : WARN('The stress is above 0.45 f<sub>ck</sub> = ' + nf(0.45 * fck, 1) + ' MPa: creep is no longer linear in stress and this model underestimates it.')) +
    stepsHTML([['Notional size', ['h<sub>0</sub> = 2 × ' + big(num('c_Ac')) + ' / ' + num('c_u') + ' = ' + c.h0 + ' mm']],
      ['φ<sub>RH</sub>' + (a1 ? ' (with α<sub>1</sub> = ' + nf(c.a[0], 3) + ', α<sub>2</sub> = ' + nf(c.a[1], 3) + ' for f<sub>cm</sub> above 35 MPa)' : ' (α<sub>1</sub> = α<sub>2</sub> = α<sub>3</sub> = 1)'), ['∛' + c.h0 + ' = ' + nf(c.cbrt, 3) + '; 0.1 × ' + nf(c.cbrt, 3) + ' = ' + nf(c.den, 3) + '; (1 − ' + num('c_RH') + '/100) / ' + nf(c.den, 3) + ' = ' + nf(c.fr, 3) + '; φ<sub>RH</sub> = ' + nf(c.phiRH, 3)]],
      ['Notional creep coefficient', ['β(f<sub>cm</sub>) = 16.8 / √' + num('c_fcm') + ' = ' + nf(c.bf, 3) + '; β(t<sub>0</sub>) = 1 / (0.1 + ' + num('c_t0') + '<sup>0.2</sup>) = ' + nf(c.bt, 3), 'φ<sub>0</sub> = ' + nf(c.phiRH, 3) + ' × ' + nf(c.bf, 3) + ' × ' + nf(c.bt, 3) + ' = ' + nf(c.phi0, 2)]],
      ['Development with time', ['β<sub>H</sub> = ' + c.bH + '; β<sub>c</sub> = (' + big(num('c_y') * 365) + ' / (' + c.bH + ' + ' + big(num('c_y') * 365) + '))<sup>0.3</sup> = ' + nf(c.bc, 2) + '; φ = ' + nf(c.phi0, 2) + ' × ' + nf(c.bc, 2) + ' = ' + nf(c.phi, 2)]],
      ['Effective modulus and strains (Eqs. 12.9, 12.10)', ['E<sub>cm</sub> = 22 (' + num('c_fcm') + '/10)<sup>0.3</sup> = ' + nf(c.Ecm, 1) + ' GPa; ε<sub>el</sub> = ' + num('c_s') + ' / ' + nf(c.Ecm, 1) + ' GPa = ' + c.eel + ' ' + ue,
        'E<sub>eff</sub> = ' + nf(c.Ecm, 1) + ' / (1 + ' + nf(c.phi, 2) + ') = ' + nf(c.Eeff, 1) + ' GPa; ε<sub>tot</sub> = ' + num('c_s') + ' / ' + nf(c.Eeff, 1) + ' GPa = ' + c.etot + ' ' + ue + '; creep ' + c.ecr + ' ' + ue]]]) +
    NOTE('Creep is taken as linear in stress up to 0.45 f<sub>ck</sub> = ' + nf(0.45 * fck, 1) + ' MPa. Shrinkage adds to these strains; see the Shrinkage tab.') + LIMIT;
}

// ================= Tab 3: fresh concrete =================
const MIX_SI = 'cement, 360, 3.15\nwater, 165, 1.00\ncoarse, 1040, 2.68\nfine, 770, 2.62', MIX_US = 'cement, 564, 3.15\nwater, 270, 1.00\ncoarse, 1790, 2.66\nfine, 1210, 2.62';
function mod3() {
  $('p3').innerHTML = head('Density, yield and air of fresh concrete', 'Volume 2, Chapter 13, Equations 13.1 to 13.7, Worked Examples 13.2 to 13.6 (ASTM C138, EN 12350-6, ASTM C231)') +
  block('Mix and unit weight measure (ASTM C138)', F('f_u', 'Units', 'SI', { full: true, opts: [['SI', 'SI: kg/m³, relative density, measure in m³'], ['US', 'US: lb/yd³, specific gravity, measure in ft³']] }) +
    F('f_mix', 'Design mix, SSD: name, mass per m³ or yd³, RD or SG', MIX_SI, { full: true, area: true, rows: 5 }) +
    F('f_V', 'Volume of the measure', 0.00708, { hint: 'Calibrated volume: 0.00708 m³ (7.08 L) or 0.250 ft³.' }) + F('f_e', 'Measure empty', 3.50, { unit: 'kg or lb' }) + F('f_f', 'Measure full', 19.84, { unit: 'kg or lb' }) +
    F('f_o', 'Volume ordered', 8.0, { unit: 'm³ or yd³' }), 'p3a') +
  block('EN 12350-6: container calibrated with water', F('n_w', 'Mass of water to fill it', 7.982, { unit: 'kg' }) + F('n_rw', 'Density of water', 998.2, { unit: 'kg/m³', hint: '998.2 at 20 °C.' }) +
    F('n_e', 'Container empty', 4.36, { unit: 'kg' }) + F('n_f', 'Container full', 23.12, { unit: 'kg' }) + F('n_d', 'Design density', 2380, { unit: 'kg/m³' }) +
    F('n_c', 'Cubes to cast', 6) + F('n_s', 'Cube size', 0.150, { unit: 'm' }) + F('n_x', 'Extra for waste', 10, { unit: '%' }), 'p3b') +
  block('ASTM C231 pressure meter: aggregate correction', F('g_S', 'Volume of the bowl S', 0.0070, { unit: 'm³' }) + F('g_B', 'Batch volume B', 1.0, { unit: 'm³' }) + F('g_F', 'Fine aggregate in the batch F<sub>b</sub>', 770, { unit: 'kg' }) + F('g_C', 'Coarse aggregate in the batch C<sub>b</sub>', 1040, { unit: 'kg' }) +
    F('g_A1', 'Apparent air of the concrete A<sub>1</sub>', 5.5, { unit: '%' }) + F('g_G', 'Aggregate correction factor G', 0.3, { unit: '%', hint: 'Measured on F<sub>s</sub> and C<sub>s</sub> in the meter filled with water.' }), 'p3c');
  $('f_u').addEventListener('change', () => { const us = $('f_u').value === 'US'; $('f_mix').value = us ? MIX_US : MIX_SI; $('f_V').value = us ? 0.250 : 0.00708; $('f_e').value = us ? 8.15 : 3.50; $('f_f').value = us ? 44.25 : 19.84; $('f_o').value = us ? 10.0 : 8.0; });
  live('p3', [['p3a', m3a], ['p3b', m3b], ['p3c', m3c]]);
}
function m3a() {
  const us = $('f_u').value === 'US', mix = [];
  String($('f_mix').value).split(/\n/).forEach(l => { const p = l.split(/[,;\t]/).map(s => s.trim()); if (p.length >= 3 && isFinite(parseFloat(p[1])) && isFinite(parseFloat(p[2]))) mix.push({ name: p[0], m: parseFloat(p[1]), rd: parseFloat(p[2]) }); });
  if (mix.length < 2) throw new Error('Enter the mix: name, mass, RD on each line.');
  const f = C.fresh({ units: us ? 'US' : 'SI', mix, Vm: num('f_V'), empty: num('f_e'), full: num('f_f'), order: num('f_o') });
  const mu = us ? 'lb' : 'kg', vu = us ? 'yd³' : 'm³', du = us ? 'lb/ft³' : 'kg/m³', dd = us ? 1 : 0, vd = us ? 3 : 4, rw = us ? '62.4' : '1000';
  return '<h3>Result</h3>' + BIG([KPI('Density D', nf(f.D, dd) + ' ' + du, us ? big(f.Dother) + ' kg/m³' : nf(f.Dother, 1) + ' lb/ft³'), KPI('Yield', nf(f.Y, 2) + ' ' + vu, 'ordered ' + num('f_o') + ' ' + vu), KPI('Relative yield', nf(f.RY, 2)), KPI('Gravimetric air', nf(f.A, 1) + '%', 'design ' + nf(f.airDesign, 1) + '%')]) +
    (f.RY < 1 ? WARN('Relative yield below 1: the truck delivers ' + nf(Math.abs(f.short), 2) + ' ' + vu + ' less than ordered.') : '') +
    stepsHTML([['Air-free density (Eq. 13.4)', [mix.map((x, i) => esc(x.name) + ' ' + x.m + '/(' + x.rd + ' × ' + rw + ') = ' + nf(f.V[i], vd)).join('; '), 'T = ' + big(f.M) + ' / ' + nf(f.Vs, vd) + (us ? ' × 27' : '') + ' = ' + nf(f.T, dd) + ' ' + du]],
      ['Density from the measure (Eq. 13.1)', [nf(num('f_f'), 2) + ' − ' + nf(num('f_e'), 2) + ' = ' + nf(f.net, 2) + ' ' + mu + '; D = ' + nf(f.net, 2) + ' / ' + num('f_V') + ' = ' + nf(f.D, dd) + ' ' + du]],
      ['Yield (Eqs. 13.2, 13.3)', ['batch mass = ' + big(f.M) + ' × ' + num('f_o') + ' = ' + big(f.W) + ' ' + mu + '; Y = ' + big(f.W) + ' / ' + (us ? '(' + nf(f.D, 1) + ' × 27)' : nf(f.D, 0)) + ' = ' + nf(f.Y, 2) + ' ' + vu + '; R<sub>y</sub> = ' + nf(f.Y, 2) + ' / ' + num('f_o') + ' = ' + nf(f.RY, 2)]],
      ['Gravimetric air (Eq. 13.5)', ['A = (' + nf(f.T, dd) + ' − ' + nf(f.D, dd) + ') / ' + nf(f.T, dd) + ' × 100 = ' + nf(f.A, 1) + '%']]]) +
    NOTE('Gravimetric air rests on the relative densities of the mix: check it against the pressure meter (C231) or the volumetric method (C173).');
}
function m3b() {
  const e = C.freshEN({ mw: num('n_w'), rw: num('n_rw'), empty: num('n_e'), full: num('n_f'), design: num('n_d'), cubes: num('n_c'), cube: num('n_s'), waste: num('n_x') });
  return '<h3>Result</h3>' + BIG([KPI('Density', big(e.D) + ' kg/m³', (e.diff >= 0 ? e.diff + ' below' : -e.diff + ' above') + ' design (' + nf(Math.abs(e.diffPct), 1) + '%)'), KPI('Container', nf(e.V, 3) + ' L'), KPI('Concrete for the cubes', nf(e.mneed, 1) + ' kg', nf(e.mcube, 2) + ' kg per cube')]) +
    stepsHTML([['Volume of the container', [num('n_w') + ' / ' + num('n_rw') + ' × 1000 = ' + nf(e.V, 3) + ' L']], ['Density', [nf(num('n_f'), 2) + ' − ' + nf(num('n_e'), 2) + ' = ' + nf(e.net, 2) + ' kg; ' + nf(e.net, 2) + ' / ' + nf(e.V / 1000, 6) + ' = ' + big(e.D) + ' kg/m³']],
      ['Concrete for the cubes', [num('n_c') + ' × ' + num('n_s') + '³ = ' + e.vt + ' m³; + ' + num('n_x') + '% = ' + e.vn + ' m³; × ' + e.D + ' = ' + nf(e.mneed, 1) + ' kg']]]);
}
function m3c() {
  const a = C.airC231({ S: num('g_S'), B: num('g_B'), Fb: num('g_F'), Cb: num('g_C'), A1: num('g_A1'), G: num('g_G') });
  return '<h3>Result</h3>' + BIG([KPI('Air content A', nf(a.A, 1) + '%'), KPI('Fine sample F<sub>s</sub>', nf(a.Fs, 2) + ' kg'), KPI('Coarse sample C<sub>s</sub>', nf(a.Cs, 2) + ' kg')]) +
    stepsHTML([['Aggregate samples for G (Eq. 13.7)', ['F<sub>s</sub> = S/B × F<sub>b</sub> = ' + num('g_S') + ' / ' + num('g_B') + ' × ' + num('g_F') + ' = ' + nf(a.Fs, 2) + ' kg; C<sub>s</sub> = ' + nf(a.Cs, 2) + ' kg']], ['Air of the concrete (Eq. 13.6)', ['A = A<sub>1</sub> − G = ' + num('g_A1') + ' − ' + num('g_G') + ' = ' + nf(a.A, 1) + '%']]]) +
    NOTE('Use the calibrated volume of your own meter.');
}

// ================= Tab 4: maturity =================
function mod4() {
  $('p4').innerHTML = head('Maturity and strength in place', 'Volume 2, Chapter 14, Equations 14.5 and 14.6, Worked Examples 14.5 and 14.6 (ASTM C1074, Nurse-Saul)') + LIMIT +
  block('Temperature record and curve', F('t_ex', 'Example', 'si', { full: true, opts: [['si', 'Worked Example 14.5: slab, °C, lab curve, 20 MPa'], ['us', 'Worked Example 14.6: wall, °F, stripping at 2000 °F·h']] }) +
    F('t_seg', 'Record: hours, temperature (one interval per line)', '6, 12\n6, 24\n12, 30\n12, 18', { full: true, area: true, rows: 5 }) +
    F('t_T0', 'Datum temperature T<sub>0</sub>', 0, { unit: '°C or °F' }) + F('t_Tr', 'Reference temperature for equivalent age', 20, { unit: '°C or °F' }) +
    F('t_mode', 'Target from', 'curve', { opts: [['curve', 'A two-point strength-maturity curve'], ['M', 'A maturity value']] }) +
    F('t_m1', 'Curve point 1: maturity', 300) + F('t_s1', 'Curve point 1: strength', 9.0, { unit: 'MPa or psi' }) + F('t_m2', 'Curve point 2: maturity', 1000) + F('t_s2', 'Curve point 2: strength', 20.0, { unit: 'MPa or psi' }) +
    F('t_tg', 'Target strength', 20.0, { unit: 'MPa or psi' }) + F('t_M', 'Target maturity', 2000, { unit: '°·h' }) +
    F('t_Tn', 'Temperature from now on', 22, { unit: '°C or °F' }), 'p4a');
  preset('t_ex', { si: { t_seg: '6, 12\n6, 24\n12, 30\n12, 18', t_T0: 0, t_Tr: 20, t_mode: 'curve', t_tg: 20.0, t_Tn: 22 }, us: { t_seg: '8, 55\n8, 75\n16, 85\n12, 65', t_T0: 32, t_Tr: 68, t_mode: 'M', t_M: 2000, t_Tn: 60 } });
  live('p4', [['p4a', m4]]);
}
function m4() {
  const curve = $('t_mode').value === 'curve';
  ['t_m1', 't_s1', 't_m2', 't_s2', 't_tg'].forEach(id => { $(id).closest('.f').style.display = curve ? '' : 'none'; }); $('t_M').closest('.f').style.display = curve ? 'none' : '';
  const seg = rows($('t_seg').value, 2); if (!seg.length) throw new Error('Enter the record: hours and temperature on each line.');
  const T0 = num('t_T0'); if (seg.some(s => s[1] <= T0)) throw new Error('Every temperature must be above the datum T0; an interval at or below it adds no maturity.');
  const p = { seg, T0, Tref: num('t_Tr'), Tnext: num('t_Tn') };
  if (curve) { p.curve = [[num('t_m1'), num('t_s1')], [num('t_m2'), num('t_s2')]]; p.target = num('t_tg'); } else p.Mtarget = num('t_M');
  const m = C.maturity(p), done = m.rem != null && m.rem <= 0;
  let out = '<h3>Result</h3>' + BIG([KPI('Maturity M', big(m.M) + ' °·h', 'after ' + m.el + ' h'), KPI('Equivalent age', nf(m.te, 1) + ' h', 'at ' + p.Tref + '°'), curve ? KPI('Strength now', nf(m.S, 1)) : '',
    KPI('Still needed', done ? 'reached' : nf(m.h, 1) + ' h', done ? '' : 'at ' + p.Tnext + '°, ' + nf(m.tot, 1) + ' h in all')]);
  out += table(['Interval, h', 'Temperature', 'T − T₀', '(T − T₀) Δt'], m.terms.map(t => [t.dt, t.T, t.d, t.m]), ['Total ' + m.el + ' h', '', '', big(m.M)]);
  const st = [['Maturity and equivalent age (Eqs. 14.5, 14.6)', [m.terms.map(t => t.m).join(' + ') + ' = ' + big(m.M) + ' °·h; t<sub>e</sub> = ' + big(m.M) + ' / (' + p.Tref + ' − ' + T0 + ') = ' + nf(m.te, 1) + ' h, against ' + m.el + ' h elapsed']]];
  if (curve) st.push(['Fit the curve and estimate', ['log₁₀ ' + p.curve[0][0] + ' = ' + nf(m.l1, 3) + ', log₁₀ ' + p.curve[1][0] + ' = ' + nf(m.l2, 3) + ', log₁₀ ' + m.M + ' = ' + nf(m.lM, 3),
    'b = (' + p.curve[1][1] + ' − ' + p.curve[0][1] + ') / (' + nf(m.l2, 3) + ' − ' + nf(m.l1, 3) + ') = ' + nf(m.b, 1) + '; a = ' + p.curve[0][1] + ' − ' + nf(m.b, 1) + ' × ' + nf(m.l1, 3) + ' = ' + nf(m.a, 1) + '; S = ' + nf(m.a, 1) + ' + ' + nf(m.b, 1) + ' × ' + nf(m.lM, 3) + ' = ' + nf(m.S, 1)]]);
  if (m.rem != null) st.push(['Time to the target', [(curve ? 'The curve gives M = ' + big(m.MtUsed) + ' for ' + p.target + '. ' : '') + 'Each hour at ' + p.Tnext + '° adds ' + m.rate + ' °·h: (' + big(m.MtUsed) + ' − ' + big(m.M) + ') / ' + m.rate + ' = ' + nf(m.h, 1) + ' h']]);
  out += stepsHTML(st) + NOTE('A strength-maturity curve belongs to its mix: build it with cylinders of the same mix and the same sensors. The book reads strength as linear in log₁₀ M between the two points; do not extrapolate far beyond them.');
  return out + LIMIT;
}

// ================= Tab 5: carbonation and chlorides =================
function mod5() {
  $('p5').innerHTML = head('Carbonation, chlorides and cover', 'Volume 2, Chapter 16, Equations 16.2 to 16.4, Worked Examples 16.2, 16.3 and 16.4') + LIMIT +
  block('Carbonation, x = K √t', F('k_x', 'Measured depth x', 14.0, { unit: 'mm' }) + F('k_t', 'Age at the measurement', 20, { unit: 'years' }) + F('k_c', 'Cover', 25, { unit: 'mm' }), 'p5a') +
  block('Chlorides: time to corrosion initiation', F('i_C0', 'Initial chloride C<sub>0</sub>', 0.05, { unit: '% of binder' }) + F('i_Cs', 'Surface chloride C<sub>s</sub>', 3.00, { unit: '% of binder' }) + F('i_Cc', 'Critical chloride C<sub>crit</sub>', 0.40, { unit: '% of binder' }) +
    F('i_D', 'Diffusion coefficient D', 1.0e-12, { unit: 'm²/s' }) + F('i_x', 'Cover x', 60, { unit: 'mm' }), 'p5b') +
  block('Chlorides: cover for a target life', F('v_u', 'Units', 'US', { full: true, opts: [['US', 'US: D in in.²/yr, cover in in.'], ['SI', 'SI: D in mm²/yr, cover in mm']] }) +
    F('v_C0', 'C<sub>0</sub>', 0.02, { unit: '%' }) + F('v_Cs', 'C<sub>s</sub>', 2.50, { unit: '%' }) + F('v_Cc', 'C<sub>crit</sub>', 0.40, { unit: '%' }) +
    F('v_D', 'Diffusion coefficient D', 0.020, { unit: 'in.²/yr or mm²/yr' }) + F('v_T', 'Target initiation time', 75, { unit: 'years' }) + F('v_tol', 'Construction tolerance', 0.5, { unit: 'in. or mm' }), 'p5c');
  live('p5', [['p5a', m5a], ['p5b', m5b], ['p5c', m5c]]);
}
function m5a() {
  const k = C.carbonation(num('k_x'), num('k_t'), num('k_c')), done = k.rem <= 0;
  return '<h3>Result</h3>' + BIG([KPI('K', nf(k.K, 2) + ' mm/√yr'), KPI('Front reaches the cover', 'at ' + nf(k.tc, 1) + ' years', done ? 'already reached' : nf(k.rem, 1) + ' years from now'), KPI('Depth at 100 years', nf(k.x100, 1) + ' mm')]) +
    stepsHTML([['Coefficient (Eq. 16.2)', ['K = x / √t = ' + num('k_x') + ' / ' + nf(k.sqt, 2) + ' = ' + nf(k.K, 2) + ' mm/√yr']], ['Time to the cover', ['t = (' + num('k_c') + ' / ' + nf(k.K, 2) + ')² = ' + nf(k.tc, 1) + ' years']]]) +
    NOTE('Measure the depth with phenolphthalein on fresh cores. The √t law assumes the exposure stays the same.');
}
function m5b() {
  const r = C.initTime({ C0: num('i_C0'), Cs: num('i_Cs'), Cc: num('i_Cc'), D: num('i_D'), x: num('i_x') });
  if (!(num('i_Cc') > num('i_C0') && num('i_Cs') > num('i_Cc'))) throw new Error('Use C0 < Ccrit < Cs.');
  return '<h3>Result</h3>' + BIG([KPI('Initiation time', nf(r.t, 1) + ' years'), KPI('D', nf(r.D, 1) + ' mm²/yr'), KPI('z', nf(r.z, 2))]) +
    stepsHTML([['D in mm²/yr', [num('i_D') + ' m²/s × 10⁶ × 3.156 × 10⁷ s = ' + nf(r.D, 1) + ' mm²/yr']],
      ['Solve the erf (Eq. 16.3, Table 16.3)', ['(C<sub>crit</sub> − C<sub>0</sub>) / (C<sub>s</sub> − C<sub>0</sub>) = ' + nf(r.rhs, 4) + '; erf z = 1 − ' + nf(r.rhs, 4) + ' = ' + nf(r.erf, 4) + '; z = ' + nf(r.z, 2)]],
      ['Initiation time (Eq. 16.4)', ['t = x² / (4 D z²) = ' + r.x2 + ' / (4 × ' + nf(r.D, 1) + ' × ' + nf(r.z2, 4) + ') = ' + r.x2 + ' / ' + nf(r.den, 1) + ' = ' + nf(r.t, 1) + ' years']]]) +
    NOTE('Time grows with the square of the cover: doubling the cover gives four times the time; halving D doubles it. D is taken as constant, as in the book.');
}
function m5c() {
  const us = $('v_u').value === 'US', r = C.coverFor({ units: us ? 'US' : 'SI', C0: num('v_C0'), Cs: num('v_Cs'), Cc: num('v_Cc'), D: num('v_D'), T: num('v_T'), tol: num('v_tol') });
  const u = us ? 'in.' : 'mm';
  return '<h3>Result</h3>' + BIG([KPI('Cover needed', nf(r.x, 2) + ' ' + u, us ? r.xOther + ' mm' : nf(r.xOther, 2) + ' in.'), KPI('Specify', nf(r.specR, us ? 2 : 0) + ' ' + u, us ? r.specOther + ' mm' : nf(r.specOther, 2) + ' in.')]) +
    stepsHTML([['Solve the erf', ['(' + num('v_Cc') + ' − ' + num('v_C0') + ') / (' + num('v_Cs') + ' − ' + num('v_C0') + ') = ' + nf(r.rhs, 4) + '; erf z = ' + nf(r.erf, 4) + '; z = ' + nf(r.z, 2)]],
      ['Cover (Eq. 16.4)', ['D T = ' + num('v_D') + ' × ' + num('v_T') + ' = ' + nf(r.DT, 3) + '; √(D T) = ' + nf(r.sq, 4) + '; x = 2 × ' + nf(r.z, 2) + ' × ' + nf(r.sq, 4) + ' = ' + nf(r.x, 2) + ' ' + u]],
      ['Tolerance', [nf(r.x, 2) + ' + ' + num('v_tol') + ' = ' + nf(r.spec, 2) + ' ' + u + ', rounded up to ' + (us ? 'the next 1/4 in.' : 'the next 5 mm') + ': ' + nf(r.specR, us ? 2 : 0) + ' ' + u]]]) +
    NOTE('Check the result against the minimum cover the governing code sets for the exposure class.');
}

// ================= tabs, print =================
function show(n) { for (let i = 1; i <= 5; i++) { const t = $('t' + i), on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('p' + i).hidden = !on; } }
document.querySelector('nav.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.id.slice(1)); });
document.addEventListener('click', e => { if (e.target.closest('[data-print]')) window.print(); });
mod1(); mod2(); mod3(); mod4(); mod5();
const h = /^#t?([1-5])$/.exec(location.hash); if (h) show(+h[1]);
})();
