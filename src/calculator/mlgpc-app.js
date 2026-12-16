(function () {
'use strict';
const C = MLG, $ = id => document.getElementById(id);
const nf = (v, d) => (v == null || !isFinite(v) ? '–' : (d == null ? String(v) : C.rh(v, d).toFixed(d))).replace(/^-/, '−');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EQ = s => '<div class="eq">' + s + '</div>';
const NOTE = s => '<p class="note">' + s + '</p>';
const WARN = s => '<p class="warn">' + s + '</p>';
const KPI = (l, v, s) => '<div class="kpi"><span>' + l + '</span><strong>' + v + '</strong>' + (s ? '<span>' + s + '</span>' : '') + '</div>';
const BIG = a => '<div class="big">' + a.join('') + '</div>';
const ksi = v => nf(v * C.KSI, 2) + ' ksi';
const LIMIT = '<p class="warn">' + C.NOTE + '</p>';

function F(id, label, val, o) {
  o = o || {};
  const hint = o.hint ? '<small class="h">' + o.hint + '</small>' : '', cls = 'f' + (o.full ? ' full' : '');
  if (o.opts) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><select id="' + id + '">' +
    o.opts.map(x => '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(val) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + hint + '</div>';
  if (o.area) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="' + (o.rows || 8) + '" spellcheck="false" style="font:.86rem/1.45 var(--mono);white-space:pre;overflow:auto">' + esc(val) + '</textarea>' + hint + '</div>';
  if (o.check) return '<div class="' + cls + ' chk"><input type="checkbox" id="' + id + '"' + (val ? ' checked' : '') + '><label for="' + id + '">' + label + '</label>' + hint + '</div>';
  if (o.file) return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input type="file" id="' + id + '" accept=".csv,.tsv,.txt,text/csv,text/plain">' + hint + '</div>';
  if (o.type === 'text') return '<div class="' + cls + '"><label for="' + id + '">' + label + '</label><input type="text" id="' + id + '" value="' + esc(val) + '" autocomplete="off">' + hint + '</div>';
  return '<div class="' + cls + '"><label for="' + id + '">' + label + (o.unit ? ' <span class="u">(' + o.unit + ')</span>' : '') + '</label><input type="number" id="' + id + '" value="' + val + '" step="any" inputmode="decimal"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + hint + '</div>';
}
function num(id) { const el = $(id), v = parseFloat(String(el.value).replace(',', '.')); if (!isFinite(v)) { const l = document.querySelector('label[for=' + id + ']'); throw new Error('Enter a number for "' + (l ? l.textContent.replace(/\s+/g, ' ').trim() : id) + '".'); } return v; }
function optNum(id) { const s = String($(id).value).trim(); if (s === '') return null; const v = parseFloat(s.replace(',', '.')); return isFinite(v) ? v : null; }
function stepsHTML(st) { return '<ol class="steps">' + st.map(s => '<li><b>' + s[0] + '</b>' + s[1].map(x => x.indexOf('<') === 0 ? x : EQ(x)).join('') + '</li>').join('') + '</ol>'; }
function head(title, ref, free) { return '<div class="ph"><div><h2>' + title + '</h2><p class="ref">Book reference: ' + ref + '</p></div><button class="btn noprint" type="button" data-print>Print results</button></div>'; }
function block(title, fields, outId, wide) { return '<div class="grid"' + (wide ? ' style="grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))"' : '') + '><div class="card"><h3>' + title + '</h3><div class="fields">' + fields + '</div></div><div class="card out" id="' + outId + '" aria-live="polite"></div></div>'; }
function live(panel, pairs) {
  const run = () => pairs.forEach(p => { const out = $(p[0]); try { out.innerHTML = p[1](); } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; } });
  const el = $(panel); el.addEventListener('input', run); el.addEventListener('change', run); run(); return run;
}
const table = (cols, rows, tot) => '<div class="tw"><table><thead><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>' +
  rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + (tot ? '<tr class="tot">' + tot.map(c => '<td>' + c + '</td>').join('') + '</tr>' : '') + '</tbody></table></div>';
// fill a select with the column names of a table, keeping the choice when it still exists
function cols(id, head, pick, none) {
  const el = $(id), old = el.value, o = (none ? ['<option value="-1">' + none + '</option>'] : []).concat(head.map((h, i) => '<option value="' + i + '">' + esc(h) + '</option>'));
  el.innerHTML = o.join('');
  const want = old !== '' && +old < head.length && (old !== '-1' || none) ? old : String(pick == null ? (none ? -1 : 0) : pick);
  el.value = want; if (el.value !== want) el.value = none ? '-1' : '0';
}
const guess = (head, re, def) => { const i = head.findIndex(h => re.test(h)); return i >= 0 ? i : def; };
function readFile(input, target, after) {
  input.addEventListener('change', () => {
    const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => { $(target).value = String(r.result); after(); }; r.readAsText(f);
  });
}
function examples(id, list, target, after) {
  $(id).addEventListener('change', () => { const e = list[$(id).value]; if (e) { $(target).value = e.text; after(e); } });
}

// ---------------- example tables (companion files of the book) ----------------
const MINI = 'mini_id,study_ref,naoh_M,fa_kg_m3,ggbfs_kg_m3,activator_kg_m3,curing_temp_C,strength28_cube_MPa,cube_size_mm\n' +
  'M01,[23],3.0,194.00,194.00,74.40,25,52.00,100\nM02,[23],10.0,349.20,38.80,74.40,25,38.00,100\nM03,[34],14.0,315.00,35.00,140.00,24,29.52,150\n' +
  'M04,[43],12.0,394.29,394.29,158.25,25,58.00,100\nM05,[43],16.0,394.29,394.29,158.25,25,67.20,100\nM06,[54],8.0,367.20,40.80,144.00,25,21.11,100\n' +
  'M07,[57],10.0,204.50,204.50,143.00,25,53.50,100\nM08,[63],10.0,102.00,307.00,143.00,25,55.50,150\nM09,[77],10.0,308.00,206.00,220.00,25,61.80,100\nM10,[92],15.0,303.75,101.25,141.76,24,32.64,150';
const MINI53 = MINI.replace('M06,[54],8.0,367.20,40.80,144.00,25,21.11,100', 'M06,[54],8.0,367.20,40.80,144.00,25,21.11,') +
  '\nM03b,[34],14.0,315.00,35.00,140.00,24,29.52,150\nM07b,[57],10.0,204.50,204.50,143.00,25,53.50,100';
const PLANTED = 'mix_id\tbinder_kg_m3\tw_b\tstrength\tunit\nA1\t420\t0,45\t38,2\tMPa\nA2\t420\t0,50\t34,9\tMPa\nA3\t450\t0,45\t41,5\tMPa\nA4\t450\t0,50\t37,8\tMPa\n' +
  'A5\t480\t0,40\t47,6\tMPa\nA5\t480\t0,40\t47,6\tMPa\nA6\t480\t0,45\t43,9\tMPa\nA7\t510\t0,40\t5802\tpsi\nA8\t510\t0,45\t\tMPa\nA9\t540\t0.40\t52,1\tMPa\nA10\t540\t0,45\t48,3\tMPa\nA11\t570\t0,40\t55,0\tMPa';
const REPL = 'mix\tstrength_MPa\nA\t41.2\nA\t43.0\nA\t42.1\nB\t36.5\nB\t38.1\nB\t37.0\nC\t45.3\nC\t44.1\nC\t46.2';
const T1EX = {
  mini53: { name: 'Table 5.3: MINI rows, one blank and two copies (Worked Example 5.1)', text: MINI53, set: { id: 'mini_id', y: 'strength28_cube_MPa', group: 'study_ref' } },
  mini: { name: 'Table 5.5: the ten MINI rows, statistics and r (Worked Example 5.2)', text: MINI, set: { id: 'mini_id', y: 'strength28_cube_MPa', share: ['fa_kg_m3', 'ggbfs_kg_m3'] } },
  planted: { name: 'Table 14.3: twelve rows with five planted problems (Worked Example 14.1)', text: PLANTED, set: { id: -1, x: 'binder_kg_m3', y: 'strength' } },
  repl: { name: 'Problem 14.5: three mixes, three cubes each (SD per mix, pooled SD)', text: REPL, set: { id: -1, y: 'strength_MPa', group: 'mix' } }
};
const LINE72 = 'row\tstudy\tmeasured_MPa\tline_MPa\tbaseline_MPa\nM01\t[23]\t52.00\t54.36\t47.41\nM02\t[23]\t38.00\t29.57\t47.41\nM03\t[34]\t29.52\t32.54\t48.86\nM04\t[43]\t58.00\t51.03\t43.01\nM05\t[43]\t67.20\t51.03\t43.01\n' +
  'M06\t[54]\t21.11\t35.55\t49.80\nM07\t[57]\t53.50\t54.34\t46.20\nM08\t[63]\t55.50\t77.80\t45.97\nM09\t[77]\t61.80\t47.16\t45.27\nM10\t[92]\t32.64\t41.32\t48.51';
const FOLDS134 = 'fold\tmeasured\tpredicted\n1\t30\t32\n1\t45\t41\n1\t52\t55\n1\t38\t36\n1\t60\t57\n2\t28\t31\n2\t50\t46\n2\t41\t44\n2\t55\t50\n2\t35\t34';
const T2EX = {
  line: { name: 'Table 7.2: ten out-of-study estimates of the line (Worked Example 7.2)', text: LINE72, set: { y: 'measured_MPa', p: 'line_MPa', g: -1 } },
  base: { name: 'Table 7.2: the baseline column (Problem 7.5)', text: LINE72, set: { y: 'measured_MPa', p: 'baseline_MPa', g: -1 } },
  folds: { name: 'Problem 13.4: two folds of one model', text: FOLDS134, set: { y: 'measured', p: 'predicted', g: 'fold' } }
};
const T81 = 'row\tstudy\tx1_slag_share\tx2_ggbfs_100kg\ty_MPa\nM01\t[23]\t0.500\t1.9400\t52.00\nM02\t[23]\t0.100\t0.3880\t38.00\nM03\t[34]\t0.100\t0.3500\t29.52\nM04\t[43]\t0.500\t3.9429\t58.00\nM05\t[43]\t0.500\t3.9429\t67.20\n' +
  'M06\t[54]\t0.100\t0.4080\t21.11\nM07\t[57]\t0.500\t2.0450\t53.50\nM08\t[63]\t0.751\t3.0700\t55.50\nM09\t[77]\t0.401\t2.0600\t61.80\nM10\t[92]\t0.250\t1.0125\t32.64';
const PAKA_S = 'mix\tfiber_length_cm\tstrength_MPa\nReference\t0\t5.15\nH1-0.75\t1\t5.72\nH2-0.75\t2\t6.47\nH3-0.75\t3\t6.54';
const PAKA_W = 'mix\tfiber_length_cm\tweight_loss_900C_pct\nReference\t0\t8.18\nH1-0.75\t1\t7.36\nH2-0.75\t2\t8.25\nH3-0.75\t3\t8.75';
const P146 = 'x\ty\n1\t10\n2\t12\n3\t11\n4\t15\n5\t14';
const T3EX = {
  we81: { name: 'Table 8.1: line with study [43] held out (Worked Example 8.1)', text: T81, set: { mode: 'hold', x: 'x1_slag_share', y: 'y_MPa', g: 'study', hold: '[43]' } },
  we82: { name: 'Table 8.1: two inputs, all ten rows (Worked Example 8.2)', text: T81, set: { mode: 'two', x: 'x1_slag_share', x2: 'x2_ggbfs_100kg', y: 'y_MPa' } },
  paka: { name: 'From the Lab, Chapter 8: strength against hemp fiber length (Paka et al. 2026)', text: PAKA_S, set: { mode: 'line', x: 'fiber_length_cm', y: 'strength_MPa' } },
  we143: { name: 'Table 14.4: leave-one-out on four published rows (Worked Example 14.3)', text: PAKA_W, set: { mode: 'loo', x: 'fiber_length_cm', y: 'weight_loss_900C_pct' } },
  p146: { name: 'Problem 14.6: five points, line and leave-one-out', text: P146, set: { mode: 'loo', x: 'x', y: 'y' } }
};

// ================= Tab 1: Data check =================
let T1 = null;
function mod1() {
  $('p1').innerHTML = head('Data check', 'Chapter 5, Worked Examples 5.1 and 5.2; Chapter 14, Worked Example 14.1 and Problem 14.5') +
  NOTE('Paste a table (copied from a spreadsheet, or CSV text), or open a CSV file. The first line holds the column names. Nothing leaves this page.') +
  block('Your table', F('a_ex', 'Start from an example of the book', '', { full: true, opts: [['', 'Choose an example…']].concat(Object.keys(T1EX).map(k => [k, T1EX[k].name])) }) +
    F('a_txt', 'Table', MINI53, { full: true, area: true, rows: 10, hint: 'Tab, comma or semicolon separated. A decimal comma (0,45) is read as 0.45 and reported.' }) +
    F('a_file', 'Or open a CSV file', '', { full: true, file: true }) +
    F('a_id', 'ID column (left out of the repeat check)', '', { opts: [] }) + F('a_y', 'Strength or target column', '', { opts: [] }) +
    F('a_x', 'Second column for Pearson r', '', { opts: [] }) + F('a_g', 'Study, mix or batch column', '', { opts: [] }) +
    F('a_f', 'Fold column (leak check)', '', { opts: [] }) + F('a_sh', 'Use a share as the second column: b / (a + b)', false, { check: true }) +
    F('a_sa', 'Share: column a', '', { opts: [] }) + F('a_sb', 'Share: column b', '', { opts: [] }), 'p1a', true);
  const refresh = set => {
    try { T1 = C.parseTable($('a_txt').value); } catch (e) { T1 = null; return; }
    const H = T1.head, s = set || {}, at = n => typeof n === 'string' ? H.indexOf(n) : n;
    cols('a_id', H, s.id != null ? at(s.id) : guess(H, /(^|_)id$|^row|^mix_id/i, -1), '(none)');
    cols('a_y', H, s.y != null ? at(s.y) : guess(H, /strength|mpa|target/i, H.length - 1), '(none)');
    cols('a_x', H, s.x != null ? at(s.x) : -1, '(none)');
    cols('a_g', H, s.group != null ? at(s.group) : guess(H, /study|batch|group|^mix$/i, -1), '(none)');
    cols('a_f', H, s.fold != null ? at(s.fold) : guess(H, /fold/i, -1), '(none)');
    cols('a_sa', H, s.share ? at(s.share[0]) : guess(H, /^fa/i, 0)); cols('a_sb', H, s.share ? at(s.share[1]) : guess(H, /ggbfs|slag/i, 1));
    if (set) $('a_sh').checked = !!s.share;
  };
  examples('a_ex', T1EX, 'a_txt', e => { refresh(e.set); run(); });
  readFile($('a_file'), 'a_txt', () => { refresh(); run(); });
  $('a_txt').addEventListener('input', () => refresh());
  refresh(T1EX.mini53.set);
  const run = live('p1', [['p1a', m1]]);
}
function m1() {
  if (!T1) throw new Error('Paste a table: the column names in the first line, one row per line.');
  const H = T1.head, g = id => +$(id).value, share = $('a_sh').checked;
  const r = C.dataCheck(T1, { id: g('a_id'), y: g('a_y'), x: share ? -1 : g('a_x'), share: share ? [g('a_sa'), g('a_sb')] : null, group: g('a_g'), fold: g('a_f') });
  const issues = [];
  if (r.repeats.length) issues.push(r.repeats.length + ' row' + (r.repeats.length > 1 ? 's repeat' : ' repeats') + ' an earlier row in every column' + (g('a_id') >= 0 ? ' except ' + esc(H[g('a_id')]) : '') + ': ' + r.repeats.map(q => 'row ' + q.row + ' = row ' + q.of).join(', ') + '. A copied row counts twice in every mean.');
  H.forEach((h, j) => { if (r.blanks[j]) issues.push(r.blanks[j] + ' blank cell' + (r.blanks[j] > 1 ? 's' : '') + ' in ' + esc(h) + '.'); });
  H.forEach((h, j) => { if (r.signs[j].mixed) issues.push(esc(h) + ': ' + r.signs[j].comma + ' cells with a decimal comma and ' + r.signs[j].point + ' with a point. A reader that expects points turns the comma cells into text.'); });
  H.forEach((h, j) => { if (r.text[j]) issues.push(esc(h) + ': ' + r.text[j] + ' cell' + (r.text[j] > 1 ? 's are' : ' is') + ' not a number.'); });
  if (r.unitCol >= 0 && Object.keys(r.units).length > 1) issues.push('Column ' + esc(H[r.unitCol]) + ' holds ' + Object.keys(r.units).length + ' units: ' + Object.keys(r.units).map(u => esc(u) + ' ' + r.units[u]).join(', ') + '. Convert to one unit before any statistic' + (r.psiRows ? ' (row ' + r.psiRows.map(p => p.row + ': ' + p.value + ' psi = ' + nf(p.mpa, 2) + ' MPa').join(', ') + ')' : '') + '.');
  if (!r.hasBatch) issues.push('No batch column: a split by batch cannot be made from this table (Chapter 14).');
  if (r.leaks && r.leaks.length) issues.push('<span class="no">Leak:</span> ' + r.leaks.length + ' group' + (r.leaks.length > 1 ? 's sit' : ' sits') + ' in two folds or more: ' + r.leaks.slice(0, 8).map(q => esc(q.group) + ' (folds ' + q.folds.map(esc).join(', ') + ')').join('; ') + '. Rows of one study must stay in one fold (Chapter 7).');
  let out = '<h3>Result</h3>' + BIG([KPI('Rows × columns', r.rows + ' × ' + r.cols, r.cells + ' cells'), KPI('Blank cells', r.blankTotal), KPI('Repeated rows', r.repeats.length), KPI('Rows after removing repeats', r.rowsAfter)]);
  out += issues.length ? '<h3 class="sub">What to look at</h3><ul style="margin:.2rem 0 0;padding-left:1.2rem;line-height:1.55">' + issues.map(s => '<li>' + s + '</li>').join('') + '</ul>' : NOTE('<span class="ok">No blank cell, no repeated row and no mixed decimal sign.</span>');
  const yi = g('a_y');
  if (yi >= 0 && r.stats[yi]) {
    const a = r.stats[yi].all, k = r.stats[yi].kept;
    out += '<h3 class="sub">' + esc(H[yi]) + '</h3>' + BIG([KPI('Mean, all rows', nf(a.mean, 2), 'n = ' + a.n), KPI('Mean, repeats removed', nf(k.mean, 2), 'n = ' + k.n), KPI('Median', nf(k.median, 2)), KPI('SD (n − 1)', nf(k.sd, 2), 'divisor n: ' + nf(k.sdN, 4))]);
    out += stepsHTML([['Mean', ['Σy = ' + nf(k.sum, 2) + ', n = ' + k.n + ', mean = ' + nf(k.sum, 2) + ' / ' + k.n + ' = ' + nf(k.mean, 3)]],
      ['Median and quartiles (linear rule, the default of pandas)', ['median = ' + nf(k.median, 3) + ', Q1 = ' + nf(k.q1, 3) + ', Q3 = ' + nf(k.q3, 3) + ', IQR = ' + nf(k.iqr, 3), 'medians of the lower and upper halves: ' + nf(k.lowHalf, 3) + ' and ' + nf(k.highHalf, 3)]],
      ['Spread', ['SD with divisor n − 1 = ' + nf(k.sd, 4) + '; with divisor n = ' + nf(k.sdN, 4) + '; min ' + nf(k.min, 2) + ', max ' + nf(k.max, 2)]]]);
  }
  if (r.r) out += '<h3 class="sub">Pearson r</h3>' + BIG([KPI('r', nf(r.r.r, 4), r.r.n + ' pairs')].concat(r.rClean ? [KPI('r after psi → MPa and repeats removed', nf(r.rClean.r, 4), r.rClean.n + ' pairs')] : [])) +
    NOTE((share ? 'Second column: the share ' + esc(H[g('a_sb')]) + ' / (' + esc(H[g('a_sa')]) + ' + ' + esc(H[g('a_sb')]) + '), three decimals. ' : '') + 'r counts all rows with both values; it describes these rows and says nothing about why.' + (r.rClean ? ' One bad cell can change the answer from no relation to a strong one: check first, then compute.' : ''));
  if (r.groups) out += '<h3 class="sub">Per ' + esc(H[g('a_g')]) + '</h3>' + table(['Group', 'Rows', 'Mean', 'SD (n − 1)'], r.groups.slice(0, 60).map(q => [esc(q.name), q.n, nf(q.mean, 2), nf(q.sd, 2)])) +
    (isFinite(r.pooledSD) ? NOTE('Pooled SD over the groups with two rows or more: ' + nf(r.pooledSD, 2) + ' (Equation 14.2). ' + r.groups.length + ' groups; the largest holds ' + Math.max.apply(null, r.groups.map(q => q.n)) + ' rows.') : NOTE(r.groups.length + ' groups; the largest holds ' + Math.max.apply(null, r.groups.map(q => q.n)) + ' rows.'));
  const sc = H.map((h, j) => r.stats[j] ? [esc(h), r.stats[j].all.n, nf(r.stats[j].all.mean, 2), nf(r.stats[j].all.median, 2), nf(r.stats[j].all.sd, 2), nf(r.stats[j].all.min, 2), nf(r.stats[j].all.max, 2)] : null).filter(Boolean);
  if (sc.length) out += '<h3 class="sub">All numeric columns (all rows)</h3>' + table(['Column', 'n', 'Mean', 'Median', 'SD', 'Min', 'Max'], sc);
  return out;
}

// ================= Tab 2: Model metrics =================
let T2 = null;
function mod2() {
  $('p2').innerHTML = head('Model metrics', 'Chapter 7, Equations 7.2 to 7.6, Worked Example 7.2 and Problem 7.5; Chapter 13, Problem 13.4') +
  NOTE('Paste the measured and the predicted values of rows the model did not train on. RMSE and MAE are in the unit of your values (MPa); R², MAPE and a20 have no unit.') +
  block('Measured and predicted', F('b_ex', 'Start from an example of the book', '', { full: true, opts: [['', 'Choose an example…']].concat(Object.keys(T2EX).map(k => [k, T2EX[k].name])) }) +
    F('b_txt', 'Table', LINE72, { full: true, area: true, rows: 10 }) + F('b_file', 'Or open a CSV file', '', { full: true, file: true }) +
    F('b_y', 'Measured column', '', { opts: [] }) + F('b_p', 'Predicted column', '', { opts: [] }) + F('b_g', 'Fold or study column (metrics per fold)', '', { full: true, opts: [] }), 'p2a', true);
  const refresh = set => {
    try { T2 = C.parseTable($('b_txt').value); } catch (e) { T2 = null; return; }
    const H = T2.head, s = set || {}, at = n => typeof n === 'string' ? H.indexOf(n) : n;
    cols('b_y', H, s.y != null ? at(s.y) : guess(H, /meas|y_|^y$|observed|actual/i, 0));
    cols('b_p', H, s.p != null ? at(s.p) : guess(H, /pred|estim|line|^p$/i, Math.min(1, H.length - 1)));
    cols('b_g', H, s.g != null ? at(s.g) : -1, '(none)');
  };
  examples('b_ex', T2EX, 'b_txt', e => { refresh(e.set); run(); });
  readFile($('b_file'), 'b_txt', () => { refresh(); run(); });
  $('b_txt').addEventListener('input', () => refresh());
  refresh(T2EX.line.set);
  const run = live('p2', [['p2a', m2]]);
}
function m2() {
  if (!T2) throw new Error('Paste a table with a measured and a predicted column.');
  const yi = +$('b_y').value, pi = +$('b_p').value, gi = +$('b_g').value;
  if (yi === pi) throw new Error('Choose two different columns.');
  const rows = T2.rows.map(r => [C.cell(r[yi]), C.cell(r[pi]), gi >= 0 ? String(r[gi]).trim() : '', r]).filter(q => q[0] != null && q[1] != null && isFinite(q[0]) && isFinite(q[1]));
  const skipped = T2.rows.length - rows.length;
  const y = rows.map(q => q[0]), p = rows.map(q => q[1]), m = C.metrics(y, p);
  let out = '<h3>Result</h3>' + BIG([KPI('RMSE', nf(m.rmse, 2), ksi(m.rmse)), KPI('MAE', nf(m.mae, 2), ksi(m.mae)), KPI('MAPE', isFinite(m.mape) ? nf(m.mape, 2) + ' %' : '–'), KPI('a20-index', nf(m.a20, 2), m.m20 + ' of ' + m.n), KPI('R²', nf(m.r2, 2))]);
  if (skipped) out += NOTE(skipped + ' row' + (skipped > 1 ? 's' : '') + ' without two numbers left out.');
  if (m.r2 < 0) out += WARN('R² is below zero: the predictions are worse than the mean of these measured values (SSres > SStot).');
  out += stepsHTML([['Sums', ['Σe² = ' + nf(m.sse, 4) + ', Σ|e| = ' + nf(m.sae, 2) + ', n = ' + m.n]],
    ['RMSE (7.2) and MAE (7.3)', ['RMSE = √(' + nf(m.sse, 4) + ' / ' + m.n + ') = ' + nf(m.rmse, 4), 'MAE = ' + nf(m.sae, 2) + ' / ' + m.n + ' = ' + nf(m.mae, 4)]],
    ['MAPE (7.5)', [isFinite(m.mape) ? 'MAPE = 100 / n × Σ|e| / |y| = ' + nf(m.mape, 4) + ' %' : 'MAPE is not defined: a measured value is zero.']],
    ['a20 (7.6)', ['rows with 0.80 ≤ y / p ≤ 1.20: ' + m.m20 + ', a20 = ' + m.m20 + ' / ' + m.n + ' = ' + nf(m.a20, 2)]],
    ['R² (7.4)', ['SStot = Σy² − (Σy)² / n = ' + nf(m.sumY2, 4) + ' − ' + nf(m.sumY, 2) + '² / ' + m.n + ' = ' + nf(m.sst, 4), 'R² = 1 − ' + nf(m.sse, 4) + ' / ' + nf(m.sst, 4) + ' = ' + nf(m.r2, 4)]]]);
  out += NOTE('The squared correlation of measured and predicted is ' + nf(m.rsq, 2) + ': a different number from R², never report it as R². The book divides measured by predicted for a20.');
  out += '<h3 class="sub">Row by row</h3>' + table(['Row', 'y', 'p', 'e = y − p', 'e²', '|e| / y', 'y / p'], rows.map((q, i) => [esc(q[3][0]), nf(q[0], 2), nf(q[1], 2), nf(m.e[i], 2), nf(m.e[i] * m.e[i], 4), nf(Math.abs(m.e[i]) / Math.abs(q[0]), 4), '<span class="' + (m.ratio[i] >= 0.8 && m.ratio[i] <= 1.2 ? 'ok' : 'no') + '">' + nf(m.ratio[i], 3) + '</span>']));
  if (gi >= 0) {
    const gm = C.metricsByGroup(y, p, rows.map(q => q[2]));
    out += '<h3 class="sub">Per fold</h3>' + table(['Fold', 'n', 'RMSE', 'MAE', 'R²'], gm.per.map(q => [esc(q.group), q.n, nf(q.rmse, 2), nf(q.mae, 2), nf(q.r2, 2)])) +
      NOTE('Mean over folds: RMSE ' + nf(gm.mean.rmse, 2) + ' (SD ' + nf(gm.sd.rmse, 2) + '), R² ' + nf(gm.mean.r2, 2) + '. The R² of one fold is taken around the mean of that fold; say which R² you report (Section 7.4).');
  }
  return out + NOTE('These numbers describe these rows only. For learning and screening; confirm with trial mixes.');
}

// ================= Tab 3: Regression by hand =================
let T3 = null;
const MODES3 = [['line', 'One input: least squares line'], ['hold', 'One input, hold out one study and test on it'], ['two', 'Two inputs (2 × 2 system)'], ['loo', 'Leave-one-out: line, refit per row']];
function mod3() {
  $('p3').innerHTML = head('Regression by hand', 'Chapter 1, Section 1.6; Chapter 8, Worked Examples 8.1 and 8.2; Chapter 14, Worked Example 14.3 and Problem 14.6') +
  NOTE('Every sum and every intermediate value is shown, so each line can be checked with a calculator. The tool keeps every digit; a hand chain that rounds each step can differ in the last digit.') +
  block('Your rows', F('c_ex', 'Start from an example of the book', '', { full: true, opts: [['', 'Choose an example…']].concat(Object.keys(T3EX).map(k => [k, T3EX[k].name])) }) +
    F('c_mode', 'Method', 'hold', { full: true, opts: MODES3 }) + F('c_txt', 'Table', T81, { full: true, area: true, rows: 9 }) + F('c_file', 'Or open a CSV file', '', { full: true, file: true }) +
    F('c_x', 'Input x (x₁)', '', { opts: [] }) + F('c_y', 'Response y', '', { opts: [] }) + F('c_x2', 'Second input x₂', '', { opts: [] }) + F('c_g', 'Study column', '', { opts: [] }) +
    F('c_h', 'Study to hold out', '[43]', { type: 'text' }) + F('c_at', 'Estimate at x =', 0.30, { hint: 'An estimate from the fitted line (Worked Example 8.1 uses 0.30).' }), 'p3a', true);
  const refresh = set => {
    try { T3 = C.parseTable($('c_txt').value); } catch (e) { T3 = null; return; }
    const H = T3.head, s = set || {}, at = n => typeof n === 'string' ? H.indexOf(n) : n;
    cols('c_x', H, s.x != null ? at(s.x) : guess(H, /^x|share|length/i, 0)); cols('c_y', H, s.y != null ? at(s.y) : guess(H, /^y|mpa|strength|loss/i, H.length - 1));
    cols('c_x2', H, s.x2 != null ? at(s.x2) : guess(H, /^x2/i, Math.min(1, H.length - 1))); cols('c_g', H, s.g != null ? at(s.g) : guess(H, /study|group/i, -1), '(none)');
    if (s.mode) $('c_mode').value = s.mode; if (s.hold) $('c_h').value = s.hold;
  };
  examples('c_ex', T3EX, 'c_txt', e => { refresh(e.set); run(); });
  readFile($('c_file'), 'c_txt', () => { refresh(); run(); });
  $('c_txt').addEventListener('input', () => refresh());
  refresh(T3EX.we81.set);
  const run = live('p3', [['p3a', m3]]);
}
function m3() {
  if (!T3) throw new Error('Paste a table: column names in the first line.');
  const mode = $('c_mode').value, xi = +$('c_x').value, yi = +$('c_y').value, x2i = +$('c_x2').value, gi = +$('c_g').value;
  ['c_x2', 'c_g', 'c_h'].forEach(id => { const w = $(id).closest('.f'); if (w) w.style.display = (id === 'c_x2' ? mode === 'two' : mode === 'hold') ? '' : 'none'; });
  $('c_at').closest('.f').style.display = mode === 'two' || mode === 'loo' ? 'none' : '';
  const rows = T3.rows.map(r => ({ x: C.cell(r[xi]), y: C.cell(r[yi]), x2: C.cell(r[x2i]), g: gi >= 0 ? String(r[gi]).trim() : '', label: r[0] })).filter(q => q.x != null && q.y != null && isFinite(q.x) && isFinite(q.y) && (mode !== 'two' || (q.x2 != null && isFinite(q.x2))));
  if (xi === yi) throw new Error('Choose different columns for x and y.');
  const x = rows.map(q => q.x), y = rows.map(q => q.y), H = T3.head;
  const sums = f => ['n = ' + f.n + ', Σx = ' + nf(f.Sx, 4) + ', Σy = ' + nf(f.Sy, 4), 'Σx² = ' + nf(f.Sxx, 6) + ', Σxy = ' + nf(f.Sxy, 5) + ', Σy² = ' + nf(f.Syy, 4)];
  const lineSteps = f => [['Sums', sums(f)], ['Means', ['x̄ = ' + nf(f.mx, 4) + ', ȳ = ' + nf(f.my, 4)]],
    ['Spreads about the means', ['Sxx = Σx² − (Σx)² / n = ' + nf(f.sxx, 5), 'Sxy = Σxy − Σx Σy / n = ' + nf(f.sxy, 5), 'Syy = ' + nf(f.syy, 4)]],
    ['Slope and intercept', ['b₁ = Sxy / Sxx = ' + nf(f.sxy, 5) + ' / ' + nf(f.sxx, 5) + ' = ' + nf(f.b1, 4), 'b₀ = ȳ − b₁ x̄ = ' + nf(f.my, 4) + ' − ' + nf(f.b1, 4) + ' × ' + nf(f.mx, 4) + ' = ' + nf(f.b0, 4)]],
    ['Fit on these rows', ['SSE = ' + nf(f.sse, 4) + ', R² = 1 − SSE / Syy = ' + nf(f.r2, 4) + ' (a training R²), RMSE = ' + nf(f.rmse, 4) + ', degrees of freedom n − 2 = ' + f.df]]];
  let out = '';
  if (mode === 'line' || mode === 'hold') {
    let f, ho = null;
    if (mode === 'hold') {
      if (gi < 0) throw new Error('Choose the study column, then the study to hold out.');
      const h = $('c_h').value.trim(); ho = C.holdout(x, y, rows.map(q => q.g === h));
      f = ho.fit;
    } else f = C.linfit(x, y);
    const at = optNum('c_at');
    out = '<h3>Result</h3>' + BIG([KPI('Equation', 'ŷ = ' + nf(f.b0, 2) + ' + ' + nf(f.b1, 2) + ' x'), KPI('Slope', nf(f.b1, 4)), KPI('Intercept', nf(f.b0, 4)), KPI('R² (training)', nf(f.r2, 2), 'SSE ' + nf(f.sse, 2))]) +
      (at != null ? NOTE('At x = ' + at + ': ŷ = ' + nf(f.b0, 2) + ' + ' + nf(f.b1, 2) + ' × ' + at + ' = ' + nf(C.predict(f, at), 2) + ' (ksi: ' + ksi(C.predict(f, at)) + ' if y is in MPa).') : '');
    if (ho) out += '<h3 class="sub">Held-out study ' + esc($('c_h').value) + '</h3>' + BIG([KPI('Held-out RMSE', nf(ho.rmse, 2), ksi(ho.rmse)), KPI('Training mean as estimate', nf(ho.rmseBase, 2), 'mean ' + nf(ho.base, 2))]) +
      table(['Row', 'x', 'y', 'Estimate', 'Error', 'Error of the mean'], ho.te.map((i, k) => [esc(rows[i].label), nf(x[i], 3), nf(y[i], 2), nf(ho.est[k], 2), nf(ho.err[k], 2), nf(y[i] - ho.base, 2)])) +
      NOTE(ho.te.length < 3 ? 'Only ' + ho.te.length + ' held-out row' + (ho.te.length > 1 ? 's' : '') + ': a hint, not evidence (Chapter 7).' : 'The training R² describes the rows that drew the line; the held-out error is the number that matters.');
    out += stepsHTML(lineSteps(f)) + '<h3 class="sub">Fitted rows</h3>' + table(['Row', 'x', 'y', 'Fitted', 'Residual'], (mode === 'hold' ? ho.tr : x.map((_, i) => i)).map((i, k) => [esc(rows[i].label), nf(x[i], 4), nf(y[i], 2), nf(f.fit[k], 2), nf(f.res[k], 2)]));
  } else if (mode === 'two') {
    const x2 = rows.map(q => q.x2), f = C.linfit2(x, x2, y), one = C.linfit(x, y);
    out = '<h3>Result</h3>' + BIG([KPI('Equation', 'ŷ = ' + nf(f.b0, 2) + ' + ' + nf(f.b1, 2) + ' x₁ + ' + nf(f.b2, 2) + ' x₂'), KPI('R² (training)', nf(f.r2, 2), 'SSE ' + nf(f.sse, 2)), KPI('x₁ alone: slope', nf(one.b1, 2), 'R² ' + nf(one.r2, 2) + ', SSE ' + nf(one.sse, 2))]) +
      (Math.abs(f.r12) > 0.8 ? WARN('The two inputs are correlated (r = ' + nf(f.r12, 2) + '): the determinant is small and each slope is sensitive to small changes in y.') : '') +
      stepsHTML([['Means', ['x̄₁ = ' + nf(f.m1, 4) + ', x̄₂ = ' + nf(f.m2, 4) + ', ȳ = ' + nf(f.my, 4)]],
        ['Centered sums (Equation 8.4)', ['S11 = ' + nf(f.s11, 4) + ', S22 = ' + nf(f.s22, 4) + ', S12 = ' + nf(f.s12, 4), 'S1y = ' + nf(f.s1y, 4) + ', S2y = ' + nf(f.s2y, 4) + ', Syy = ' + nf(f.syy, 4)]],
        ['Determinant', ['D = S11 S22 − S12² = ' + nf(f.D, 4)]],
        ['Slopes (Equation 8.8)', ['b₁ = (S1y S22 − S2y S12) / D = ' + nf(f.b1, 4), 'b₂ = (S2y S11 − S1y S12) / D = ' + nf(f.b2, 4)]],
        ['Intercept', ['b₀ = ȳ − b₁ x̄₁ − b₂ x̄₂ = ' + nf(f.b0, 4)]], ['Fit', ['SSE = ' + nf(f.sse, 4) + ', R² = 1 − SSE / Syy = ' + nf(f.r2, 4)]]]) +
      '<h3 class="sub">Residuals</h3>' + table(['Row', 'x₁', 'x₂', 'y', 'Residual'], rows.map((q, i) => [esc(q.label), nf(q.x, 3), nf(q.x2, 4), nf(q.y, 2), nf(f.res[i], 4)])) +
      NOTE(f.n <= 10 ? f.n + ' rows and three parameters leave nothing to test with: this shows how coefficients move, not performance.' : 'A training R²: test on rows the plane has not seen before you trust it.');
  } else {
    const L = C.loo(x, y);
    out = '<h3>Result</h3>' + BIG([KPI('Leave-one-out RMSE', nf(L.rmseLoo, 4)), KPI('Training RMSE', nf(L.rmseTrain, 4)), KPI('Baseline, leave one out', nf(L.rmseBase, 4), 'mean of the kept rows')]) +
      NOTE('Ratio of leave-one-out to training RMSE: ' + nf(L.ratio, 2) + '. ' + (L.rmseLoo > L.rmseBase ? '<span class="no">The line misses the left-out rows by more than the mean of the kept rows does.</span>' : '<span class="ok">The line beats the mean of the kept rows on the left-out rows.</span>')) +
      stepsHTML(lineSteps(L.all).slice(0, 4).concat([['Fit on all rows', ['SSE = ' + nf(L.all.sse, 4) + ', R² = ' + nf(L.all.r2, 4) + ', training RMSE = ' + nf(L.rmseTrain, 4)]]])) +
      '<h3 class="sub">One refit per row</h3>' + table(['Left out', 'Sxx', 'Sxy', 'Slope', 'Intercept', 'Prediction', 'Error', 'Mean of kept', 'Error of mean'],
        L.rows.map(r => [esc(rows[r.i].label), nf(r.sxx, 4), nf(r.sxy, 4), nf(r.b1, 4), nf(r.b0, 4), nf(r.pred, 4), nf(r.err, 4), nf(r.base, 4), nf(r.errBase, 4)])) +
      NOTE('RMSE(LOO) = √(mean of the squared errors) (Equation 14.3). With few rows this is the cheapest honest score and the most variable one.');
  }
  return out + NOTE('These numbers teach the mechanism. For learning and screening; confirm with trial mixes.');
}

// ================= Tab 4: Strength estimator =================
const RECIPE = [['r_binder', 'Binder: fly ash + slag', 'binder', 'kg/m³'], ['r_slag', 'Slag share of the binder', 'slag', '0 to 1'], ['r_act', 'Activator to binder', 'act_b', 'mass ratio'],
  ['r_nf', 'NaOH solution share of the activator', 'naoh_frac', '0 to 1'], ['r_M', 'NaOH molarity', 'M', 'mol/L'], ['r_w', 'Added water', 'addw', 'kg/m³'],
  ['r_fine', 'Fine share of the aggregate', 'fine_frac', '0 to 1'], ['r_T', 'Total mass of the mix', 'T', 'kg/m³'], ['r_init', 'Initial curing temperature', 'init', '°C']];
const PRESET = { B: { name: 'Mix B, candidate 18177 (Worked Example 22.4)', v: { binder: 292.777546, slag: 0.052465, act_b: 0.209561, naoh_frac: 0.40304, M: 8.105784, addw: 98.494491, fine_frac: 0.385591, T: 2274.000076, init: 60 } },
  A: { name: 'Mix A, candidate 17591 (Worked Example 22.4)', v: { binder: 293.362941, slag: 0.059641, act_b: 0.420027, naoh_frac: 0.799477, M: 6.632422, addw: 96.635487, fine_frac: 0.387206, T: 2307.526953, init: 80 } } };
const OWN = { names: ['slag share s', 'NaOH molarity M', 'curing temperature T'], coef: [20.0, 2.0, 0.25], b0: 4.0, min: [0.20, 4, 20], max: [0.80, 12, 80], residuals: '-2.3, 0.5, 3.4, -5.2, 1.6, -0.8, 4.1, -1.9, 2.9' };
let modelState = 'idle', modelErr = '';
function mod4() {
  const p = $('p4');
  p.innerHTML = head('Strength estimator', 'Chapter 16; Chapter 22, Section 22.6 and Worked Example 22.4; Chapter 23, Section 23.4, Worked Examples 23.2 and 23.3') + LIMIT +
  '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))"><div class="card"><h3>Mix and model</h3><div class="fields">' +
    F('d_mode', 'Model', 'book', { full: true, opts: [['book', 'The book\'s model (D1, XGBoost, Chapter 22)'], ['own', 'Your own linear model, residuals and range box (Worked Example 23.3)']] }) +
    F('d_lv', 'Interval level', '90', { opts: [['80', '80 percent'], ['90', '90 percent'], ['95', '95 percent']] }) +
    '<div class="f" id="d_bookwrap" style="grid-column:1/-1"><div class="fields">' +
      F('d_pre', 'Start from a mix of the book', 'B', { full: true, opts: [['', 'Your own mix…'], ['B', PRESET.B.name], ['A', PRESET.A.name]] }) +
      F('d_in', 'Enter the mix as', 'recipe', { full: true, opts: [['recipe', 'Recipe: nine values, fly ash and slag binder'], ['all', 'All 28 inputs of the model (blanks are filled)']] }) +
      '<div class="f full" id="d_recipe"><div class="fields">' + RECIPE.map(r => F(r[0], r[1], PRESET.B.v[r[2]], { unit: r[3] })).join('') + '</div></div>' +
      '<div class="f full" id="d_all" hidden><div class="fields" id="d_allf"></div></div>' +
    '</div></div>' +
    '<div class="f" id="d_ownwrap" style="grid-column:1/-1" hidden><div class="fields">' +
      F('o_b0', 'Intercept b₀', OWN.b0, { full: true }) +
      [0, 1, 2, 3].map(i => '<fieldset class="f full" style="margin:0"><legend>Input ' + (i + 1) + '</legend><div class="fields">' +
        F('o_n' + i, 'Name', OWN.names[i] || '', { type: 'text' }) + F('o_c' + i, 'Coefficient', OWN.coef[i] != null ? OWN.coef[i] : '') +
        F('o_lo' + i, 'Range box: minimum', OWN.min[i] != null ? OWN.min[i] : '') + F('o_hi' + i, 'Range box: maximum', OWN.max[i] != null ? OWN.max[i] : '') +
        F('o_x' + i, 'Value of your mix', [0.60, 6, 40][i] != null ? [0.60, 6, 40][i] : '', { full: true }) + '</div></fieldset>').join('') +
      F('o_res', 'Signed residuals of data the model did not train on', OWN.residuals, { full: true, area: true, rows: 3, hint: 'Comma, space or line separated. Worked Example 23.3 uses the nine residuals of Table 23.5.' }) +
      F('o_pre', 'Example', 'I', { full: true, opts: [['I', 'Mix I of Worked Example 23.3 (accepted)'], ['O', 'Mix O of Worked Example 23.3 (refused)']] }) +
    '</div></div>' +
  '</div></div><div class="card out" id="p4a" aria-live="polite"></div></div>';
  const FE = () => (C.model() ? C.model().features : []);
  const buildAll = () => {
    const m = C.model(); if (!m) { $('d_allf').innerHTML = '<p class="note">Loading the model file…</p>'; return; }
    const b = C.buildMix(recipe());
    $('d_allf').innerHTML = m.features.map((f, i) => F('x_' + i, esc(f), C.rh(b.x[i], 4), { hint: 'training range ' + C.rh(m.domain.range_box.min[i], 2) + ' to ' + C.rh(m.domain.range_box.max[i], 2) + '; blank = median ' + C.rh(m.imputer_medians[i], 2) })).join('');
  };
  const setPreset = () => { const k = $('d_pre').value; if (PRESET[k]) RECIPE.forEach(r => { $(r[0]).value = PRESET[k].v[r[2]]; }); if ($('d_in').value === 'all') buildAll(); };
  $('d_pre').addEventListener('change', () => { setPreset(); run(); });
  $('d_in').addEventListener('change', () => { $('d_recipe').hidden = $('d_in').value !== 'recipe'; $('d_all').hidden = $('d_in').value !== 'all'; if ($('d_in').value === 'all') buildAll(); run(); });
  RECIPE.forEach(r => $(r[0]).addEventListener('input', () => { $('d_pre').value = ''; }));
  $('d_mode').addEventListener('change', () => { $('d_bookwrap').hidden = $('d_mode').value !== 'book'; $('d_ownwrap').hidden = $('d_mode').value !== 'own'; run(); });
  $('o_pre').addEventListener('change', () => { const v = $('o_pre').value === 'O' ? [0.90, 14, 60] : [0.60, 6, 40]; v.forEach((x, i) => { $('o_x' + i).value = x; }); run(); });
  const run = live('p4', [['p4a', m4]]);
  p.__ensure = () => { if (modelState !== 'idle') return; modelState = 'loading'; run(); C.loadModel().then(() => { modelState = 'ready'; run(); }).catch(e => { modelState = 'error'; modelErr = e.message; run(); }); };
  void FE;
}
function recipe() { const v = {}; RECIPE.forEach(r => { v[r[2]] = num(r[0]); }); return v; }
function verdictHTML(r, names, unit) {
  if (r.refused) {
    const reasons = (r.out || r.domain.out).map(o => '<li>' + esc(names[o.i]) + ' ' + nf(o.v, 2) + ' is ' + (o.below ? 'below the training minimum ' + nf(o.min, 2) : 'above the training maximum ' + nf(o.max, 2)) + '</li>');
    const dist = r.domain && r.domain.byDist ? '<li>The mean distance to the 5 nearest training mixes, ' + nf(r.domain.dist, 2) + ', is above the limit ' + nf(r.domain.threshold, 2) + ': the mix is far from every real mix.</li>' : '';
    return '<h3>REFUSED</h3><p class="warn" style="border-color:var(--bad)"><b>No estimate is shown as a result.</b> The mix is outside the domain where the model may be trusted.</p>' +
      (reasons.length ? '<p class="note">Outside the range box:</p><ul style="margin:.2rem 0 .6rem;padding-left:1.2rem">' + reasons.join('') + dist + '</ul>' : '<ul style="margin:.2rem 0 .6rem;padding-left:1.2rem">' + dist + '</ul>') +
      (r.domain && !r.domain.byDist ? NOTE('Its 5-neighbor distance of ' + nf(r.domain.dist, 2) + ' is under the limit ' + nf(r.domain.threshold, 2) + ', so the distance rule alone would have let it through; the range box caught it.') : '') +
      NOTE('Choose a mix inside the box. For the arithmetic only, never as a result: ' + nf(r.est, 2) + ' ± ' + (r.hw == null ? '–' : nf(r.hw, 2)) + ' ' + unit + '.');
  }
  return '<h3>Result</h3>' + BIG([KPI('Estimate of the 28-day strength', nf(r.est, 2) + ' ' + unit, unit === 'MPa' ? ksi(r.est) : ''),
    KPI(r.level + ' percent interval', r.hw == null ? 'none' : nf(r.lo, 2) + ' to ' + nf(r.hi, 2), r.hw == null ? 'k = ' + r.k + ' is above n = ' + r.n : (unit === 'MPa' ? nf(r.lo * C.KSI, 2) + ' to ' + nf(r.hi * C.KSI, 2) + ' ksi' : '± ' + nf(r.hw, 2)))]) +
    (r.domain ? NOTE('<span class="ok">Domain: inside.</span> 5-neighbor distance ' + nf(r.domain.dist, 2) + ', limit ' + nf(r.domain.threshold, 2) + '. Range box: all ' + r.x.length + ' inputs inside.') : NOTE('<span class="ok">Range box: all inputs inside.</span>')) +
    (r.hw != null && r.lo < 0 ? NOTE('The lower bound is below zero: read it as no lower bound.') : '');
}
function m4() {
  const lv = +$('d_lv').value;
  if ($('d_mode').value === 'own') {
    const names = [], coef = [], mn = [], mx = [], x = [];
    for (let i = 0; i < 4; i++) {
      const c = optNum('o_c' + i); if (c == null) continue;
      const v = optNum('o_x' + i); if (v == null) throw new Error('Enter the value of input ' + (i + 1) + ' of your mix.');
      names.push($('o_n' + i).value.trim() || 'input ' + (i + 1)); coef.push(c); mn.push(optNum('o_lo' + i)); mx.push(optNum('o_hi' + i)); x.push(v);
    }
    if (!coef.length) throw new Error('Enter at least one coefficient.');
    const res = String($('o_res').value).split(/[\s,;]+/).map(s => s.trim()).filter(Boolean).map(Number);
    if (res.some(v => !isFinite(v)) || res.length < 2) throw new Error('Enter at least two residuals, as numbers.');
    const r = C.ownEstimate({ b0: num('o_b0'), names, coef, min: mn, max: mx, residuals: res }, x, lv); r.level = lv;
    const c = C.conformal(res, lv);
    return verdictHTML(r, names, 'MPa') + stepsHTML([['Estimate', ['ŷ = ' + nf(num('o_b0'), 2) + ' + ' + coef.map((cc, i) => nf(cc, 2) + ' × ' + nf(x[i], 2)).join(' + ') + ' = ' + nf(r.est, 2)]],
      ['Half width (Equation 23.1)', ['sorted |r|: ' + c.sorted.map(v => nf(v, 2)).join(', '), 'k = ⌈(n + 1) × ' + (lv / 100) + '⌉ = ⌈' + nf((c.n + 1) * lv / 100, 2) + '⌉ = ' + c.k + (c.hw == null ? ' > n = ' + c.n + ': no interval at this level' : '; half width = the ' + c.k + 'th smallest = ' + nf(c.hw, 2))]],
      ['Range box', names.map((nm, i) => nm + ' ' + nf(x[i], 2) + (mn[i] != null || mx[i] != null ? ' in ' + (mn[i] == null ? '−∞' : nf(mn[i], 2)) + ' to ' + (mx[i] == null ? '∞' : nf(mx[i], 2)) : '') + (r.out.some(o => o.i === i) ? ': OUTSIDE' : ': inside'))]]) + LIMIT;
  }
  const m = C.model();
  if (!m) { if (modelState === 'error') throw new Error(modelErr + ' Reload the page to try again.'); return '<p class="note">Loading the model file of the book (about 0.28 MB, once)…</p>'; }
  let x;
  if ($('d_in').value === 'all') x = m.features.map((_, i) => { const el = $('x_' + i); return el ? optNum('x_' + i) : null; });
  else { const b = C.buildMix(recipe()); x = b.x; if (!b.ok) return WARN('This recipe breaks the material limits of the generator of Chapter 17 (aggregate mass or water to binder outside the training percentiles, or no water). Change the total mass, the binder or the activator.'); }
  const r = C.estimate(m, x, lv); r.level = lv;
  const filled = x.filter(v => v == null).length;
  let out = verdictHTML(r, m.features, 'MPa');
  out += stepsHTML([['Interval (split conformal)', ['n = ' + r.n + ' sorted absolute residuals of 22 whole studies; k = ⌈(n + 1) × ' + (lv / 100) + '⌉ = ' + r.k + '; half width = ' + (r.hw == null ? 'none' : nf(r.hw, 2) + ' MPa (' + ksi(r.hw) + ')')]],
    ['Domain (Chapter 16)', ['inputs outside the range box: ' + r.domain.out.length + '; mean distance to the 5 nearest of 779 training mixes: ' + nf(r.domain.dist, 2) + ' (limit ' + nf(r.domain.threshold, 2) + ')']]]);
  if (filled) out += NOTE(filled + ' blank input' + (filled > 1 ? 's were' : ' was') + ' filled with the training median of the model file.');
  out += '<details class="noprint" style="margin-top:.8rem"><summary style="cursor:pointer;color:var(--gold2)">The 28 inputs the model received</summary>' +
    table(['Input', 'Value', 'Training min', 'Training max'], m.features.map((f, i) => [esc(f), nf(r.x[i], 3), nf(m.domain.range_box.min[i], 2), nf(m.domain.range_box.max[i], 2)])) + '</details>';
  out += NOTE('The model: XGBoost, 300 trees of depth 4, fitted on 779 rows of 64 studies of D1 (Chapter 22). On the grouped folds of Chapter 10 this setting misses by an RMSE of 13.29 MPa against 14.89 MPa for the training mean. The interval comes from 184 residuals of 22 whole studies the model never saw; its coverage holds on average over new mixes, not for each mix.');
  return out + LIMIT;
}

// ================= Tab 5: Mix screener =================
const FAC = [['opc', 'Portland cement'], ['fa', 'Fly ash'], ['ggbfs', 'Slag (GGBFS)'], ['naoh', 'Sodium hydroxide, dry'], ['sil', 'Sodium silicate, dry solids'], ['coarse', 'Coarse aggregate'], ['fine', 'Fine aggregate']];
const EIGHT = 'lower_MPa\tcost_AUD_m3\tCO2_kg_m3\n42\t150\t190\n43\t175\t240\n38\t140\t170\n41\t170\t200\n50\t190\t260\n36\t135\t175\n44\t160\t185\n39\t172\t215';
let SCR = null, scrState = '';
function factors() {
  const F = { cost: {}, co2: {}, site: num('s_site'), heat: num('s_heat'), basis: $('s_basis').value };
  FAC.forEach(f => { F.cost[f[0]] = num('fc_' + f[0]); F.co2[f[0]] = num('fq_' + f[0]); });
  return F;
}
function mod5() {
  const p = $('p5'), D = C.FACTORS;
  p.innerHTML = head('Mix screener', 'Chapter 17, Table 17.1, Worked Examples 17.1 to 17.3; Chapter 22, Section 22.8 and Worked Example 22.5; Chapter 23, Section 23.4') + LIMIT +
  '<div class="card" style="margin-bottom:1.2rem"><h3>Cost and CO₂ factors (SCENARIO GIVENS)</h3><p class="note" style="margin-top:0">Table 17.1 averages: Australian dollars per kg (Teh et al. 2017, 2008 to 2009) and kg CO₂-e per kg (mostly Turner and Collins 2013, Victoria). They depend on region, year and method: replace them with your supplier\'s figures before the numbers mean anything for a plant.</p>' +
    '<div class="tw"><table><thead><tr><th>Component</th><th>Cost, per kg</th><th>CO₂, kg per kg</th></tr></thead><tbody>' +
    FAC.map(f => '<tr><td>' + f[1] + '</td><td><input id="fc_' + f[0] + '" type="number" step="any" value="' + D.cost[f[0]] + '" style="max-width:9rem"></td><td><input id="fq_' + f[0] + '" type="number" step="any" value="' + D.co2[f[0]] + '" style="max-width:9rem"></td></tr>').join('') +
    '</tbody></table></div><div class="fields" style="margin-top:.8rem">' + F('s_site', 'Batching, transport, placement', D.site, { unit: 'kg CO₂-e per m³' }) + F('s_heat', 'Heat curing at 60 °C or above', D.heat, { unit: 'kg CO₂-e per m³' }) +
    F('s_basis', 'Basis of the NaOH and silicate factors', 'dry', { opts: [['dry', 'Dry solids (the book)'], ['solution', 'Solution masses as listed']] }) +
    '<div class="f"><label>&nbsp;</label><button class="btn" type="button" id="s_reset">Reset to Table 17.1</button></div></div></div>' +
  block('A. Cost and CO₂ of one mix', F('e_fa', 'Fly ash', 320, { unit: 'kg/m³' }) + F('e_gg', 'Slag (GGBFS)', 80, { unit: 'kg/m³' }) + F('e_opc', 'Portland cement', 0, { unit: 'kg/m³' }) +
    F('e_ns', 'NaOH solution', 60, { unit: 'kg/m³' }) + F('e_M', 'NaOH molarity', 10, { unit: 'mol/L', hint: 'Dry NaOH = 0.04 × M × solution mass (rule of the scenario).' }) +
    F('e_ss', 'Sodium silicate solution', 120, { unit: 'kg/m³' }) + F('e_na', 'Dry Na₂O in the silicate', 17.11, { unit: 'kg/m³' }) + F('e_si', 'Dry SiO₂ in the silicate', 35.32, { unit: 'kg/m³' }) +
    F('e_co', 'Coarse aggregate', 1100, { unit: 'kg/m³' }) + F('e_fi', 'Fine aggregate', 680, { unit: 'kg/m³' }) + F('e_w', 'Added water (no factor, mass only)', 0, { unit: 'kg/m³' }) +
    F('e_h', 'Heat curing at 60 °C or above', false, { check: true }), 'p5a') +
  '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr))"><div class="card"><h3>B. Screen many mixes</h3><div class="fields">' +
    F('g_src', 'Mixes to screen', 'draw', { full: true, opts: [['draw', 'Draw random mixes in the search box of Chapter 17'], ['file', 'Load a candidate file (CSV, columns of ch17_candidates.csv)']] }) +
    F('g_n', 'Number of mixes', 5000, { hint: 'Up to 20,000. A run of 20,000 takes a few seconds.' }) + F('g_seed', 'Seed', 20261202, { hint: 'The same seed draws the same mixes again.' }) +
    F('g_file', 'Candidate file', '', { full: true, file: true, hint: 'The companion file ch17_candidates.csv (<a href=\"/downloads/p11/\" target=\"_blank\" rel=\"noopener\">download page</a>) gives the 20,000 mixes of the book.' }) +
    F('g_t', 'Target on the lower bound', 40, { unit: 'MPa', hint: 'A plan value: the estimate minus the half width must reach it.' }) +
    F('g_lv', 'Interval level', '90', { opts: [['80', '80 percent'], ['90', '90 percent'], ['95', '95 percent']] }) +
    '<div class="f full"><button class="btn" type="button" id="g_run" style="background:var(--gold);color:var(--bg)">Run the screening</button></div>' +
  '</div></div><div class="card out" id="p5b" aria-live="polite"><p class="note">Choose the mixes and the target, then run the screening. Every mix is scored by the book\'s model; a mix outside the domain is refused and never ranked.</p></div></div>' +
  block('C. Pareto layers and crowding of your own list', F('h_txt', 'Rows: lower bound (maximize), cost and CO₂ (minimize)', EIGHT, { full: true, area: true, rows: 9, hint: 'The eight candidates of Worked Example 17.2.' }) +
    F('h_u', 'Tournament draws u₁ u₂ (pairs, optional)', '0.62 0.05, 0.37 0.91, 0.10 0.80', { type: 'text', full: true, hint: 'Candidate = floor(n × u) + 1. Same layer: the larger crowding distance wins.' }), 'p5c', true);
  let fileText = '';
  $('g_file').addEventListener('change', () => { const f = $('g_file').files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { fileText = String(rd.result); $('g_src').value = 'file'; showSrc(); }; rd.readAsText(f); });
  const showSrc = () => { const d = $('g_src').value === 'draw'; ['g_n', 'g_seed'].forEach(id => { $(id).closest('.f').style.display = d ? '' : 'none'; }); $('g_file').closest('.f').style.display = d ? 'none' : ''; };
  $('g_src').addEventListener('change', showSrc); showSrc();
  $('s_reset').addEventListener('click', () => { FAC.forEach(f => { $('fc_' + f[0]).value = D.cost[f[0]]; $('fq_' + f[0]).value = D.co2[f[0]]; }); $('s_site').value = D.site; $('s_heat').value = D.heat; $('s_basis').value = 'dry'; run(); });
  $('g_run').addEventListener('click', () => {
    const out = $('p5b');
    out.innerHTML = '<p class="note">Scoring the mixes…</p>';
    const go = () => {
      try {
        const m = C.model(); if (!m) throw new Error('The model file is not loaded yet.');
        let mixes, label;
        if ($('g_src').value === 'file') { if (!fileText) throw new Error('Open a candidate file first.'); mixes = C.candidatesFrom(C.parseTable(fileText)); label = 'mixes in the file'; }
        else { const n = Math.round(num('g_n')); if (n < 1 || n > 20000) throw new Error('Draw between 1 and 20,000 mixes.'); const d = C.drawMixes(n, Math.round(num('g_seed'))); mixes = d.mixes; label = 'mixes drawn (seed ' + Math.round(num('g_seed')) + ')'; }
        SCR = C.screen(m, mixes, { target: num('g_t'), level: +$('g_lv').value, factors: factors() }); SCR.label = label;
        out.innerHTML = m5b();
      } catch (e) { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; }
    };
    if (C.model()) setTimeout(go, 30); else C.loadModel().then(() => setTimeout(go, 30)).catch(e => { out.innerHTML = '<p class="err" role="alert">' + esc(e.message) + '</p>'; });
  });
  const run = live('p5', [['p5a', m5a], ['p5c', m5c]]);
  p.__ensure = () => { if (!C.model()) C.loadModel().catch(() => {}); };
}
function m5a() {
  const M = num('e_M'), mix = C.mixFromMasses({ fa: num('e_fa'), ggbfs: num('e_gg'), opc: num('e_opc'), naoh_sol: num('e_ns'), M, sil_sol: num('e_ss'), na2o: num('e_na'), sio2: num('e_si'),
    coarse: num('e_co'), fine: num('e_fi'), water: num('e_w'), heat: $('e_h').checked }), F = factors(), r = C.costCo2(mix, F);
  const name = { opc: 'Portland cement', fa: 'Fly ash', ggbfs: 'Slag', naoh: F.basis === 'dry' ? 'NaOH (dry)' : 'NaOH solution', sil: F.basis === 'dry' ? 'Silicate (dry solids)' : 'Silicate solution', coarse: 'Coarse', fine: 'Fine' };
  return '<h3>Result</h3>' + BIG([KPI('Cost per m³', nf(r.cost, 4), nf(r.perYd3.cost, 4) + ' per yd³'), KPI('CO₂ per m³', nf(r.co2, 4) + ' kg', nf(r.perYd3.co2lb, 4) + ' lb per yd³'), KPI('Per US ton of fresh mix', nf(r.perTon.cost, 4), nf(r.perTon.co2, 4) + ' kg CO₂-e')]) +
    table(['Component', 'kg per m³', 'Cost', 'kg CO₂-e'], r.lines.filter(l => l.kg).map(l => [name[l.k], nf(l.kg, 4), nf(l.cost, 4), nf(l.co2, 4)]), ['Total', '', nf(r.cost, 4), nf(r.co2NoHeat - F.site, 4)]) +
    stepsHTML([['Dry solids', ['dry NaOH = 0.04 × ' + M + ' × ' + num('e_ns') + ' = ' + nf(mix.naoh_dry, 4) + ' kg; dry silicate solids = ' + num('e_na') + ' + ' + num('e_si') + ' = ' + nf(mix.sil_dry, 4) + ' kg']],
      ['CO₂ per m³', ['Σ kg × factor + batching, transport and placement ' + nf(F.site, 4) + (mix.heat ? ' + heat curing ' + nf(F.heat, 2) : '') + ' = ' + nf(r.co2, 4) + ' kg CO₂-e']],
      ['US units', ['per yd³: × 0.764554857984 m³; CO₂ in lb per yd³: × 1.6856', 'per US ton: total ÷ ' + nf(mix.total, 2) + ' kg of fresh mix × 907.18474']]]) +
    NOTE('SCENARIO GIVENS: Table 17.1 values, not measurements. Water and superplasticizer are in no total, so a total is a lower figure for a mix that holds them. Write the basis, year and currency next to every cost and CO₂ total.');
}
function m5b() {
  const S = SCR, f = S.front, csv = 'id,estimate_MPa,lower_MPa,cost_per_m3,co2_kg_m3\n' + f.map(r => [r.id, r.est.toFixed(2), r.lo.toFixed(2), r.cost.toFixed(2), r.co2.toFixed(2)].join(',')).join('\n');
  return '<h3>Result</h3>' + BIG([KPI(S.label, S.n.toLocaleString('en-US')), KPI('Inside the domain', S.inside.toLocaleString('en-US'), S.refused.toLocaleString('en-US') + ' refused'), KPI('Reach the target', S.pass), KPI('On the front', f.length)]) +
    NOTE('Target ' + nf(S.target, 2) + ' MPa (' + ksi(S.target) + ') on the lower bound = estimate − ' + nf(S.hw, 2) + ' MPa, the ' + S.level + ' percent half width: a mix needs an estimate of at least ' + nf(S.target + S.hw, 2) + ' MPa. Refused: ' + S.byBox.toLocaleString('en-US') + ' outside the range box, ' + S.byDist.toLocaleString('en-US') + ' too far from the 5 nearest training mixes (a mix can fail both).') +
    (f.length ? '<h3 class="sub">The front: no other mix is better in lower bound, cost and CO₂ together</h3>' +
      table(['Mix', 'Lower bound MPa (ksi)', 'Estimate MPa (ksi)', 'Cost per m³ (per yd³)', 'CO₂ kg per m³ (lb per yd³)'], f.slice(0, 60).map(r => [r.id, nf(r.lo, 2) + ' (' + nf(r.lo * C.KSI, 2) + ')', nf(r.est, 2) + ' (' + nf(r.est * C.KSI, 2) + ')',
        nf(r.cost, 2) + ' (' + nf(r.cost * C.YD3, 2) + ')', nf(r.co2, 2) + ' (' + nf(r.co2 * C.LB_YD, 1) + ')'])) +
      '<p class="noprint" style="margin:.6rem 0 0"><a href="data:text/csv;charset=utf-8,' + encodeURIComponent(csv) + '" download="front.csv">Download the front as CSV</a></p>' : WARN('No mix inside the domain reaches this target on the lower bound. Lower the target or the level: the half width of ' + nf(S.hw, 2) + ' MPa is wide beside strengths near the target.')) +
    NOTE('A front does not name a best mix: choosing one needs your preferences (a weight on cost, or a limit on CO₂). Sorted by cost. Cost and CO₂ are SCENARIO GIVENS. Candidates to test, not mixes to use; Chapter 18 plans those tests.') + LIMIT;
}
function m5c() {
  const t = C.parseTable($('h_txt').value), rows = t.rows.map(r => r.slice(0, 3).map(C.cell)).filter(r => r.every(v => v != null && isFinite(v)));
  if (rows.length < 2) throw new Error('Paste at least two rows of three numbers.');
  const Fm = rows.map(r => [-r[0], r[1], r[2]]), L = C.layers(Fm), d = C.crowding(Fm, L), n = rows.length;
  const pairs = String($('h_u').value).split(',').map(s => s.trim().split(/\s+/).map(Number)).filter(a => a.length === 2 && a.every(v => isFinite(v) && v >= 0 && v < 1));
  const tour = pairs.map(u => { const a = Math.floor(n * u[0]), b = Math.floor(n * u[1]), w = L[a] !== L[b] ? (L[a] < L[b] ? a : b) : (d[a] >= d[b] ? a : b); return [u[0] + ', ' + u[1], (a + 1) + ' and ' + (b + 1), '<b>' + (w + 1) + '</b>']; });
  return '<h3>Result</h3>' + table(['Candidate', 'Lower bound', 'Cost', 'CO₂', 'Layer', 'Crowding distance'], rows.map((r, i) => [i + 1, r[0], r[1], r[2], L[i], d[i] === Infinity ? '∞' : nf(d[i], 4)])) +
    (tour.length ? '<h3 class="sub">Tournaments</h3>' + table(['u₁, u₂', 'Candidates', 'Winner'], tour) : '') +
    NOTE('Layer 1 is the front: no other row is as good in all three and better in one. Inside a layer the crowding distance (Deb et al. 2002) sums, per objective, the gap between the two neighbors divided by the range; the two ends get infinity.');
}

// ================= tabs, print =================
function show(n) {
  for (let i = 1; i <= 5; i++) { const t = $('t' + i), on = i === n; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('p' + i).hidden = !on; }
  const p = $('p' + n); if (p && p.__ensure) p.__ensure();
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
