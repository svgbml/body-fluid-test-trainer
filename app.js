'use strict';
// The screen. kit.js supplies $, el, t, recall, remember and start; game.js makes and scores the exercises.
const pick = (pair) => pair[lang === 'nl' ? 0 : 1];
const upper = (x) => x[0].toUpperCase() + x.slice(1);
const low = (x) => (/^(..?[A-Z]|D-|Kastle)/.test(x) ? x : x[0].toLowerCase() + x.slice(1));
const name = (s) => pick(SAMPLES[s]), nameIn = (s) => low(name(s));
const testName = (id) => pick(TESTS[id]);
const or = (items) => new Intl.ListFormat(lang, { type: 'disjunction' }).format(items);
const MARKS = { '+': ['+', 'm_plus'], '-': ['−', 'm_minus'], '~': ['±', 'm_vary'], '~+': ['±', 'm_mostly'], null: ['', 'm_none'] };

let mode = recall('mode', 'case'), current = null, round = null, cellAt = null;
let results = recall('results', {}), missed = recall('missed', []);
const score = (part, right) => { const r = (results[part] ??= { right: 0, all: 0 }); r.all++; if (right) r.right++; remember('results', results); };

// ---------- parts ----------
const art = (svg, label, className = '') => { const e = el('span', { className: `art ${className}`, innerHTML: svg }); e.setAttribute('role', 'img'); e.setAttribute('aria-label', label); return e; };
// What you see, in words: for screen readers, and as the caption of a result in a case.
function describe(r) {
  if (r.draw === 'swab') return t(r.on ? (r.test === 'km' ? 'd_pink' : 'd_green') : 'd_none');
  if (r.draw === 'paper') return t(r.on ? 'd_purple' : 'd_none');
  if (r.draw === 'card') return t(r.c === false ? (r.on ? 'd_t' : 'd_empty') : r.on ? (r.faint ? 'd_faint' : 'd_ct') : 'd_c');
  return t({ strip: ['d_teal', 'd_yellow'], glow: ['d_light', 'd_nolight'], press: ['d_blue', 'd_none'], field: ['d_sperm', 'd_nosperm'] }[r.draw][r.on ? 0 : 1]);
}
const caption = (r) => (r.draw === 'glow' ? t('dark') : r.draw === 'press' ? (r.minutes ? t('minutes', { n: r.minutes }) : t('backside')) : r.draw === 'field' ? t('objective') : '');
function drawn(r) { // one result with its captions; with controls it shows both moments
  const pics = Draw.result(r);
  if (!r.controls || pics.length < 2) return [el('figure', { className: r.draw }, art(pics[0], describe(r)), el('figcaption', {}, caption(r)))];
  const step = t(r.test === 'ap' ? 'fastblue' : 'peroxide'), colour = (on) => describe({ ...r, on });
  const say = (list) => [t('sample'), t(r.test === 'ap' ? 'posCtrlAp' : 'posCtrl'), t('negCtrl')].map((who, i) => `${who}: ${colour(list[i])}`).join(', ');
  return [['before', [r.early, false, false]], ['after', [r.on, r.posControl, r.negControl]]].map(([when, list], i) => el('figure', { className: `${r.draw} trio` }, el('figcaption', {}, t(when, { x: step })), art(pics[i], say(list)),
    el('span', { className: 'who', ariaHidden: 'true' }, el('span', {}, t('sample')), el('span', {}, t(r.test === 'ap' ? 'posCtrlAp' : 'posCtrl')), el('span', {}, t('negCtrl')))));
}
const link = (key) => el('a', { href: Data.sources[key][1], target: '_blank', rel: 'noreferrer' }, Data.sources[key][0]);
function sourceLine(keys) {
  const list = [...new Set(keys)];
  return el('p', { className: 'source' }, t(list.length > 1 ? 'sources' : 'source'), ...list.flatMap((k, i) => [i ? '; ' : '', link(k)]));
}
function cellText(test, s) { // short: what the table says about one sample
  const c = Game.cell(test, s);
  return upper(t(MARKS[c.mark][1])) + (c.own ? `, ${t('own')}` : '') + '.' + (NOTES[`${test}|${s}`] ? ` ${pick(NOTES[`${test}|${s}`])}` : '');
}
const button = (label, onclick, className = 'act') => el('button', { type: 'button', className, onclick }, label);
const step = (title, ...parts) => el('section', { className: 'step' }, el('h2', {}, title), ...parts);
function choices(items, kind, checked = false) { // items: [value, label]
  return el('ul', { className: 'options' }, ...items.map(([value, label]) => el('li', {}, el('label', {}, el('input', { type: kind, name: 'answer', value, checked }), el('span', {}, label)))));
}
const chosen = () => [...document.querySelectorAll('#task input[name=answer]:checked')].map((i) => i.value);
function answered(right, picked, label, note) { // an option of a single-choice question after checking
  const did = picked ? (right ? 'didRight' : 'didWrong') : right ? 'didMiss' : null;
  return el('li', {}, el('div', { className: `done ${right ? 'yes' : 'no'}` }, el('span', { className: 'mark', role: 'img', ariaLabel: t(right ? 'isRight' : 'isWrong') }, right ? '✓' : '✕'),
    el('span', {}, label, ...(note ? [el('small', {}, note)] : []), ...(did ? [el('small', { className: 'did' }, t(did))] : []))));
}
function forward(selector) { // the pressed button is gone and the next part can be below the screen: bring focus and page along
  const target = document.querySelector(selector);
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const need = (use) => () => { const v = chosen(); if (v.length) use(v); else document.querySelector('#task input')?.focus(); };

// ---------- cases ----------
const sorted = (c, list) => c.candidates.filter((s) => list.includes(s));
function setCase(c) { current = { ...c, steps: [], left: c.candidates, open: null, ending: false, final: null }; $('code').value = c.code; }
function openCase(code) {
  const c = Game.makeCase(code);
  $('status').textContent = c ? '' : t('badCode');
  if (!c) return;
  setCase(c);
  render();
}
function doTest(id) {
  current.open = id;
  render();
  forward('#task .step h2');
}
function answerTest(keep) {
  const c = current, id = c.open, before = c.left, after = before.filter((s) => Game.possible(id, s, c.results[id])), right = Game.sameSet(keep, after);
  c.steps.push({ id, before, after, keep, right, helped: Game.helps(id, before) });
  c.left = after;
  c.open = null;
  if (c.steps.length >= Game.MAX_TESTS || after.length === 1 || c.usable.length === c.steps.length) c.ending = true;
  score('case', right);
  render();
  forward('#task .log:last-of-type h2');
}
function answerEnd([value]) {
  current.final = value;
  score('case', value === 'fits');
  render();
  forward('#task .verdict.last');
}
function pickTest(c) {
  const left = Game.MAX_TESTS - c.steps.length, used = c.steps.map((s) => s.id);
  const groups = Object.groupBy ? Object.groupBy(Game.testIds, (id) => Data.tests[id].target) : Game.testIds.reduce((o, id) => { (o[Data.tests[id].target] ??= []).push(id); return o; }, {});
  return step(c.steps.length ? t('pickNext', { list: or(sorted(c, c.left).map(nameIn)) }) : t('pickTitle'), el('p', {}, c.steps.length ? t('pickLeft', { n: left }) : t('pickHint', { n: left })),
    el('div', { className: 'shelf' }, ...Object.entries(groups).map(([target, ids]) => el('div', {}, el('h3', {}, t('target_' + target)), ...ids.map((id) => {
      const off = !c.usable.includes(id);
      return el('button', { type: 'button', value: id, className: off ? 'off' : '', disabled: off || used.includes(id), title: pick(ABOUT[id]), onclick: () => doTest(id) }, testName(id));
    })))),
    el('p', { className: 'quiet' }, t('pickOff')), ...(c.steps.length ? [button(t('toEnd'), () => { c.ending = true; render(); forward('#task .step h2'); }, '')] : []));
}
function log(c, s, i) { // a finished test
  const wrong = s.before.filter((x) => s.keep.includes(x) !== s.after.includes(x));
  return el('section', { className: 'log' }, el('h2', {}, `${i + 1}. ${testName(s.id)}: ${t(c.results[s.id] ? 'pos' : 'neg').toLowerCase()}`),
    el('p', { className: 'verdict' }, s.right ? t('readRight') : t('readWrong', { n: wrong.length, all: s.before.length }), ...(s.helped ? [] : [' ', t('helpless')])),
    el('ul', { className: 'fates' }, ...s.before.map((x) => { const stays = s.after.includes(x); return el('li', { className: stays ? 'stays' : 'gone' }, el('span', {}, el('b', {}, name(x)), el('small', {}, t(stays ? 'stays' : 'gone'))), el('span', {}, cellText(s.id, x), ...(wrong.includes(x) ? [el('small', { className: 'did' }, t(stays ? 'yourMiss' : 'yourKeep'))] : []))); })),
    sourceLine(s.before.flatMap((x) => Game.cell(s.id, x).sources)));
}
function renderCase() {
  const c = current, seen = [...c.steps.map((s) => s.id), ...(c.open ? [c.open] : [])];
  $('bench').replaceChildren(el('figure', { className: 'item' }, art(Draw.item(c.kind, c.item, c.seed), t(`item${c.kind}`, { item: pick(ITEMS[c.kind][c.item]) })), el('figcaption', {}, t(`item${c.kind}`, { item: pick(ITEMS[c.kind][c.item]) }))),
    el('div', { className: 'suspects' }, el('p', {}, t('suspects')), el('ul', {}, ...c.candidates.map((s) => el('li', { className: c.left.includes(s) ? '' : 'gone' }, name(s))))),
    el('div', { className: 'seen' }, ...(seen.length ? seen.map((id) => { const r = { test: id, draw: Data.tests[id].draw, on: c.results[id] }; return el('div', { className: 'device' }, ...drawn(r), el('p', {}, el('b', {}, testName(id)), el('small', {}, describe(r)))); }) : [el('p', { className: 'quiet' }, t('noTests'))])));
  const parts = c.steps.map((s, i) => log(c, s, i));
  if (c.open) parts.push(step(t('readTitle', { test: testName(c.open) }), el('p', {}, pick(ABOUT[c.open])), el('p', {}, t('readHint')), choices(sorted(c, c.left).map((s) => [s, name(s)]), 'checkbox', true), button(t('check'), () => answerTest(chosen()))));
  else if (!c.ending) parts.push(pickTest(c));
  else {
    const { named, not, order } = Game.conclusions(c, c.left), list = or(sorted(c, c.left).map(nameIn)), vars = { list, named: nameIn(named), not: not ? nameIn(not) : '' };
    const title = t('endTitle', { list });
    if (!c.final) parts.push(step(title, choices(order.map((k) => [k, t('c_' + k, vars)]), 'radio'), button(t('check'), need(answerEnd))));
    else {
      const all = c.steps.length + 1, right = c.steps.filter((s) => s.right).length + (c.final === 'fits' ? 1 : 0), more = c.end.length < c.left.length;
      parts.push(step(title, el('p', { className: 'verdict last' }, t(c.final === 'fits' ? 'endRight' : 'endWrong')), el('ul', { className: 'options' }, ...order.map((k) => answered(k === 'fits', k === c.final, t('c_' + k, vars), t(`c_${k}Why`)))),
        el('p', { className: 'truth' }, `${t('truth', { sample: nameIn(c.truth) })} ${t('score', { n: right, all })}`, ...(more ? [` ${t('scoreBest', { list: or(sorted(c, c.end).map(nameIn)) })}`] : [])),
        button(t('next'), () => { openCase(Game.newCode($('kind').value)); forward('#task h2'); })));
    }
  }
  $('task').replaceChildren(...parts);
}

// ---------- reading round ----------
function newRound() { round = { list: Game.makeRound(Math.random, missed), i: 0, right: 0, value: null }; }
function answerRound([value]) {
  const q = round.list[round.i], ok = value === q.answer;
  round.value = value;
  if (ok) round.right++;
  missed = missed.filter((k) => k !== q.key);
  if (!ok) missed.push(q.key);
  missed = missed.slice(-40);
  remember('missed', missed);
  score(q.kind, ok);
  render();
  forward('#task .verdict');
}
function why(r) { // the reason behind the reading of a drawn result
  if (r.draw === 'swab' || r.draw === 'paper') return r.early ? 'r_early' : r.negControl ? 'r_nc' : !r.posControl ? 'r_pc' : r.on ? 'r_swabpos' : 'r_swabneg';
  if (r.draw === 'card') return !r.c ? 'r_noc' : r.on ? (r.faint ? 'r_faint' : 'r_ct') : 'r_c';
  if (r.draw === 'press') return !r.on ? 'r_noblue' : r.minutes > 40 ? 'r_late' : 'r_intime';
  return r.on ? 'r_sperm' : 'r_nosperm';
}
const READ_SOURCES = { swab: ['nyc'], paper: ['nyc'], card: ['konrad'], press: ['canete'], field: ['macfarlane'] };
function renderRound() {
  if (!round) newRound();
  const r = round, bench = $('bench');
  if (r.i > 9) {
    bench.replaceChildren();
    return $('task').replaceChildren(step(t('roundEnd', { n: r.right }), el('p', {}, t(r.right < 10 ? 'roundMiss' : 'roundAll')), button(t('again'), () => { newRound(); render(); forward('#task h2'); })));
  }
  const q = r.list[r.i], done = r.value !== null;
  let title, labels, notes = {}, extra = [];
  if (q.kind === 'read') {
    const drawing = { ...q.result, controls: true };
    bench.replaceChildren(el('div', { className: 'single' }, ...drawn(drawing), el('p', {}, el('b', {}, testName(q.test)), el('small', {}, pick(ABOUT[q.test])))));
    title = t('qRead', { test: testName(q.test) });
    labels = (v) => t(v);
    extra = [el('p', {}, t(why(q.result))), sourceLine(READ_SOURCES[q.result.draw])];
  } else if (q.kind === 'cross') {
    title = t('qCross', { test: testName(q.test) });
    labels = name;
    for (const s of q.options) notes[s] = cellText(q.test, s);
    extra = [sourceLine(q.options.flatMap((s) => Game.cell(q.test, s).sources))];
  } else if (q.kind === 'split') {
    title = t('qSplit', { test: testName(q.test), a: nameIn(q.a), b: nameIn(q.b) });
    labels = testName;
    for (const id of q.options) notes[id] = [q.a, q.b].map((s) => `${name(s)}: ${t(MARKS[Game.cell(id, s).mark][1])}.`).join(' ');
    extra = [sourceLine([q.test, q.answer].flatMap((id) => [q.a, q.b].flatMap((s) => Game.cell(id, s).sources)))];
  } else {
    const [ask, ...rest] = WHY_TEXT[q.id][lang];
    title = ask;
    labels = (v) => rest['abcd'.indexOf(v)];
    extra = [el('p', {}, rest[4]), sourceLine(WHY_TEXT[q.id].sources)];
  }
  if (q.kind === 'cross' || q.kind === 'split') bench.replaceChildren(el('div', { className: 'single' }, ...drawn({ test: q.test, draw: Data.tests[q.test].draw, on: true }), el('p', {}, el('b', {}, testName(q.test)), el('small', {}, pick(ABOUT[q.test])))));
  if (q.kind === 'why') bench.replaceChildren();
  $('task').replaceChildren(step(title, el('p', { className: 'quiet' }, t('roundOf', { i: r.i + 1 })), ...(done
    ? [el('p', { className: 'verdict' }, t(r.value === q.answer ? 'right' : 'wrong')), el('ul', { className: 'options' }, ...q.options.map((v) => answered(v === q.answer, v === r.value, labels(v), notes[v]))), ...extra,
      button(t(r.i < 9 ? 'nextQ' : 'toResult'), () => { r.i++; r.value = null; render(); forward('#task h2'); })]
    : [choices(q.options.map((v) => [v, labels(v)]), 'radio'), button(t('check'), need(answerRound))])));
}

// ---------- table ----------
function choose(test, sample) { cellAt = [test, sample]; renderTable(); document.querySelector('#grid [aria-pressed=true]')?.focus({ preventScroll: true }); $('detail').scrollIntoView({ block: 'nearest' }); }
function renderTable() {
  const find = $('find').value.trim().toLowerCase(), at = $('grid').parentElement.scrollLeft;
  const rows = Data.samples.filter((s) => SAMPLES[s].join(' ').toLowerCase().includes(find));
  const press = (test, sample) => String(cellAt?.[0] === test && cellAt[1] === sample);
  $('grid').replaceChildren(
    el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, t('material')), ...Game.testIds.map((id) => el('th', { scope: 'col' }, el('button', { type: 'button', ariaPressed: press(id, null), onclick: () => choose(id, null) }, testName(id)))))),
    el('tbody', {}, ...rows.map((s) => el('tr', {}, el('th', { scope: 'row' }, name(s)), ...Game.testIds.map((id) => {
      const c = Game.cell(id, s);
      if (!c.mark) return el('td');
      return el('td', {}, el('button', { type: 'button', className: `m${{ '+': 'plus', '-': 'minus' }[c.mark] ?? 'vary'}${c.own ? ' own' : ''}`, ariaPressed: press(id, s), ariaLabel: `${t('cellTitle', { test: testName(id), sample: nameIn(s) })}: ${t(MARKS[c.mark][1])}`, onclick: () => choose(id, s) }, MARKS[c.mark][0]));
    })))));
  $('grid').parentElement.scrollLeft = at;
  if (!cellAt) return $('detail').replaceChildren(el('p', {}, t('pickCell')));
  const [id, s] = cellAt;
  if (!s) return $('detail').replaceChildren(el('h2', {}, testName(id)), el('p', {}, pick(ABOUT[id])));
  const c = Game.cell(id, s), note = NOTES[`${id}|${s}`];
  $('detail').replaceChildren(el('h2', {}, `${t('cellTitle', { test: testName(id), sample: nameIn(s) })}: ${t(MARKS[c.mark][1])}`),
    ...(note ? [el('p', {}, pick(note))] : c.own ? [] : c.mark[0] === '~' ? [el('p', {}, t('variesLong'))] : []), ...(c.own ? [el('p', {}, t('ownLong'))] : []), ...(c.sources.length ? [sourceLine(c.sources)] : []));
}

// ---------- everything ----------
const PARTS = ['case', 'read', 'cross', 'split', 'why'];
function renderResults() {
  const tried = PARTS.filter((p) => results[p]);
  $('results').replaceChildren(...(tried.length ? tried.map((p) => el('tr', {}, el('th', { scope: 'row' }, t('res_' + p)), el('td', {}, t('resultsRow', { n: results[p].right, all: results[p].all })))) : [el('tr', {}, el('td', {}, t('resultsNone')))]));
  $('clear').disabled = !tried.length;
  showProgress($('results'), tried.map((p) => [...bothNames('res_' + p), results[p].right, results[p].all]));
}
function render() { // at the start, after an answer and after a change of language
  for (const b of $('modes').children) b.ariaCurrent = b.dataset.mode === mode ? 'true' : null;
  $('practice').hidden = mode === 'table';
  $('table').hidden = mode !== 'table';
  $('setup').hidden = mode !== 'case';
  $('practice').className = mode;
  const from = $('kind').value;
  $('kind').replaceChildren(...[['', 'kindAny'], ['R', 'kindR'], ['L', 'kindL']].map(([value, k]) => el('option', { value }, t(k))));
  $('kind').value = from;
  $('how').replaceChildren(...TEXT[lang].how.map((x) => el('li', {}, x)));
  $('sources').replaceChildren(...Object.keys(Data.sources).map((k) => el('li', {}, link(k))));
  renderResults();
  if (mode === 'case') renderCase(); else if (mode === 'round') renderRound(); else renderTable();
}
for (const b of $('modes').children) b.onclick = () => { mode = b.dataset.mode; remember('mode', mode); $('status').textContent = ''; render(); };
$('setup').onsubmit = (e) => { e.preventDefault(); openCase($('code').value); };
$('kind').onchange = () => openCase(Game.newCode($('kind').value));
$('find').oninput = renderTable;
setCase(Game.makeCase(Game.newCode()));
start();
$('clear').onclick = () => { results = {}; missed = []; remember('results', results); remember('missed', missed); renderResults(); };
