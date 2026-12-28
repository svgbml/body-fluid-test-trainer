// node --test    (only invented data)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
for (const f of ['kit-text', 'kit', 'data', 'game', 'text']) require(`./${f}.js`);
const read = (f) => fs.readFileSync(`${__dirname}/${f}`, 'utf8');

test('the table: valid cells, known sources, every source used', () => {
  const used = new Set([...Object.values(WHY_TEXT).flatMap((w) => w.sources), 'nyc', 'konrad', 'canete', 'macfarlane']);
  for (const id of Game.testIds) for (const [s, raw] of Object.entries(Data.tests[id].cells)) {
    assert.match(raw, /^(\+|-|~\+?)(r|[a-z0-9]+(,[a-z0-9]+)*)$/, `${id} ${s}`);
    assert.ok(Data.samples.includes(s), s);
    for (const k of Game.cell(id, s).sources) { assert.ok(Data.sources[k], k); used.add(k); }
  }
  assert.deepEqual(Object.keys(Data.sources).filter((k) => !used.has(k)), []);
  for (const [, url] of Object.values(Data.sources)) assert.match(url, /^https:\/\//);
});

test('facts that the sources state outright', () => {
  const mark = (id, s) => Game.cell(id, s).mark;
  assert.equal(mark('km', 'nodule'), '+'); // Petersen & Kovacs 2014
  assert.equal(mark('ap', 'tea'), '+'); // Vennemann 2014
  assert.equal(mark('lmg', 'bleach'), '+'); // Jaremko 2024
  assert.deepEqual([mark('tmb', 'washed'), mark('hb', 'washed'), mark('gpa', 'washed'), mark('luminol', 'washed')], ['-', '-', '+', '~']); // Howard 2019
  assert.deepEqual([mark('phad', 'detergent'), mark('amy', 'detergent')], ['~+', '-']); // Feia & Novroski 2013
  assert.deepEqual([mark('micro', 'azoo'), mark('psa', 'azoo')], ['-', '+']);
});

test('every test, sample, note and item has both languages', () => {
  assert.deepEqual(Object.keys(SAMPLES).sort(), [...Data.samples].sort());
  assert.deepEqual(Object.keys(TESTS), Game.testIds);
  assert.deepEqual(Object.keys(ABOUT), Game.testIds);
  for (const [k, v] of [...Object.entries(SAMPLES), ...Object.entries(TESTS), ...Object.entries(ABOUT), ...Object.entries(NOTES)]) assert.ok(v.length === 2 && v.every(Boolean), k);
  for (const k of Object.keys(NOTES)) assert.ok(Game.cell(...k.split('|')).mark, k); // a note belongs to a filled cell
  assert.deepEqual(Object.keys(WHY_TEXT), Game.WHY);
  for (const w of Object.values(WHY_TEXT)) assert.ok(w.nl.length === 6 && w.en.length === 6 && new Set(w.nl).size === 6);
});

test('cases: consistent, solvable and the same for the same code', () => {
  for (const kind of 'RL') for (let i = 0; i < 10000; i += 7) {
    const c = Game.makeCase(`${kind}-${i}`), at = `${kind}-${i}`;
    assert.ok(c, at);
    assert.equal(new Set(c.candidates).size, Game.CANDIDATES, at);
    assert.ok(c.candidates.includes(c.truth) && c.usable.length >= Game.MAX_TESTS, at);
    for (const id of c.usable) {
      assert.ok(c.candidates.every((s) => Game.cell(id, s).mark), at);
      assert.ok(Game.possible(id, c.truth, c.results[id]), at); // the truth never drops out
    }
    assert.ok(c.end.includes(c.truth) && c.end.length <= Game.CANDIDATES - 2, at);
    for (const left of [c.candidates, c.end]) {
      const e = Game.conclusions(c, left);
      assert.ok(e.order.length === 4 && e.order.includes('fits') && left.includes(e.named) && (!e.order.includes('not') || (e.not && e.not !== e.named)), at);
    }
  }
  assert.deepEqual(Game.makeCase('R-4821'), Game.makeCase(' r 4821 '));
  for (const bad of ['', 'X-0001', 'R', 'R-12345', '5-1']) assert.equal(Game.makeCase(bad), null, bad);
});

test('only a sure cell rules a sample out, and a useless test is recognised', () => {
  assert.equal(Game.possible('ap', 'vaginal', false), true); // varies
  assert.equal(Game.possible('ap', 'semen', false), false);
  assert.equal(Game.possible('hb', 'animal', true), false);
  assert.equal(Game.possible('km', 'tea', true), true); // not in the sources
  assert.equal(Game.helps('km', ['human', 'animal']), false);
  assert.equal(Game.helps('hb', ['human', 'animal']), true);
});

test('reading a result', () => {
  const v = (r) => Game.verdict(r), swab = { draw: 'swab', on: true, posControl: true, negControl: false, early: false };
  assert.deepEqual([v(swab), v({ ...swab, on: false }), v({ ...swab, early: true }), v({ ...swab, negControl: true }), v({ ...swab, on: false, posControl: false })], ['pos', 'neg', 'bad', 'bad', 'bad']);
  assert.deepEqual([[true, true], [true, false], [false, true], [false, false]].map(([c, on]) => v({ draw: 'card', c, on })), ['pos', 'neg', 'bad', 'bad']);
  assert.deepEqual([10, 40, 50].map((minutes) => v({ draw: 'press', on: true, minutes })), ['pos', 'pos', 'neg']);
});

test('the round: ten different questions with exactly one right answer', () => {
  const rnd = Game.random(1), kinds = new Set(), seen = new Set();
  assert.equal(new Set(Game.bank.map((q) => q.key)).size, Game.bank.length);
  for (let i = 0; i < 600; i++) {
    const round = Game.makeRound(rnd, ['why|hook']);
    assert.equal(new Set(round.map((q) => q.key)).size, 10);
    for (const q of round) {
      kinds.add(q.kind);
      seen.add(q.key);
      assert.ok(q.options.includes(q.answer) && new Set(q.options).size === q.options.length && q.options.length >= 3, q.key);
      if (q.kind === 'cross') assert.deepEqual(q.options.filter((s) => Game.cell(q.test, s).mark !== '-'), [q.answer], q.key);
      if (q.kind === 'split') {
        const apart = (id) => { const m = [q.a, q.b].map((s) => Game.cell(id, s).mark); return m.every(Game.sure) && m[0] !== m[1]; };
        assert.deepEqual(q.options.filter(apart), [q.answer], q.key);
        assert.ok(q.options.every((id) => Game.cell(id, q.a).mark && Game.cell(id, q.b).mark), q.key);
      }
    }
  }
  assert.equal(kinds.size, 4);
  assert.equal(seen.size, Game.bank.length); // every question comes up
});

// ---------- the same in every tool: keep these ----------

test('tables: separators, quotes and numbers', () => {
  assert.deepEqual(Kit.parseCsv('\uFEFFa;b\r\n"x;1";"say ""hi"""\r\n\r\n'), [['a', 'b'], ['x;1', 'say "hi"']]);
  assert.deepEqual(Kit.parseCsv('a,b\n1,\n'), [['a', 'b'], ['1', '']]);
  assert.deepEqual(['12,4', '1.234,5', '1,234.5', '1.234.567', '-0.5', '1e-3', 'A1', '', '1,2,3'].map(Kit.number), [12.4, 1234.5, 1234.5, 1234567, -0.5, 0.001, null, null, null]);
  assert.equal(Kit.toCsv([['a;b', 1.5, '=1+1', '-3', null]], 'nl'), `\uFEFF"a;b";1,5;'=1+1;-3;\r\n`);
  assert.ok(Kit.isNewer('1.10.0', '1.9.3') && !Kit.isNewer('1.0.0', '1.0.0') && !Kit.isNewer('0.9.9', '1.0.0'));
});

test('Dutch and English have the same texts, and every text that is used exists', () => {
  const gaps = (s) => [...JSON.stringify(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const T of [TEXT, KIT_TEXT]) {
    assert.deepEqual(Object.keys(T.nl).sort(), Object.keys(T.en).sort());
    for (const k of Object.keys(T.nl)) {
      assert.deepEqual(gaps(T.nl[k]), gaps(T.en[k]), k);
      assert.equal(Array.isArray(T.nl[k]) && T.nl[k].length, Array.isArray(T.en[k]) && T.en[k].length, k);
    }
  }
  const source = read('index.html') + read('app.js') + read('kit.js');
  for (const [, k] of source.matchAll(/(?:data-t="|\bt\(')(\w+)["']/g)) if (!k.endsWith('_')) assert.ok(k in TEXT.nl || k in KIT_TEXT.nl, k);
});

test('every element that the code asks for is on the page', () => {
  const html = read('index.html') + ['files', 'hint'].map((id) => ` id="${id}"`).join(''); // this tool opens no files, so it leaves those two out
  for (const [, id] of (read('app.js') + read('kit.js')).matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('the build is one file that loads nothing from elsewhere', () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const html = read(`dist/${TOOL.file}`);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import/);
});
