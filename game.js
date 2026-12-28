'use strict';
// The rules of the trainer, without anything from the screen, so that test.js can run them.
(() => {
  const { tests, samples, pools } = Data;
  const testIds = Object.keys(tests);
  // One cell of the table: mark '+', '-', '~', '~+' or null (not in the sources), and the sources.
  function cell(test, sample) {
    const m = /^(\+|-|~\+?)(.*)$/.exec(tests[test].cells[sample] ?? '');
    if (!m) return { mark: null, sources: [], own: false };
    const list = m[2].split(',');
    return { mark: m[1], sources: list.filter((s) => s !== 'r'), own: list.includes('r') };
  }
  const sure = (mark) => mark === '+' || mark === '-';
  // Can this sample give the outcome that was seen (true is positive)? Only a sure cell can rule a sample out.
  const possible = (test, sample, seen) => cell(test, sample).mark !== (seen ? '-' : '+');
  // A test helps when both outcomes can still happen and at least one of them rules something out.
  function helps(test, list) {
    const marks = list.map((s) => cell(test, s).mark);
    return marks.some((m) => m !== '-') && marks.some((m) => m !== '+') && marks.some(sure);
  }

  function random(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  const any = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const shuffle = (list, rnd) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // ---------- a case ----------
  const CANDIDATES = 6, MAX_TESTS = 4; // own choice
  function build(kind, rnd) {
    const truth = any(pools[kind], rnd);
    const candidates = shuffle([truth, ...shuffle(pools[kind].filter((s) => s !== truth), rnd).slice(0, CANDIDATES - 1)], rnd);
    // Only tests of which the outcome is known for every candidate, otherwise a missing result would give the answer away.
    const usable = testIds.filter((id) => candidates.every((s) => cell(id, s).mark));
    if (usable.length < MAX_TESTS) return null;
    const results = {};
    for (const id of usable) {
      const { mark } = cell(id, truth);
      results[id] = sure(mark) ? mark === '+' : rnd() < (mark === '~+' ? 0.85 : 0.5);
    }
    const end = candidates.filter((s) => usable.every((id) => possible(id, s, results[id])));
    if (end.length > CANDIDATES - 2) return null; // at least two candidates can be ruled out
    return { kind, truth, candidates, usable, results, end, item: Math.floor(rnd() * 5), seed: Math.floor(rnd() * 1e9) };
  }
  // A code such as R-4821 always gives the same case.
  function makeCase(code) {
    const m = /^\s*([RL])\s*-?\s*(\d{1,4})\s*$/i.exec(code);
    if (!m) return null;
    const kind = m[1].toUpperCase(), rnd = random((kind === 'R' ? 1 : 2) * 100003 + Number(m[2]) * 7919);
    for (let i = 0; i < 500; i++) {
      const c = build(kind, rnd);
      if (c) return { ...c, code: `${kind}-${m[2].padStart(4, '0')}` };
    }
    return null;
  }
  const newCode = (kind) => `${kind || any(['R', 'L'], Math.random)}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
  // Four conclusions about the candidates that are left; only "fits" can be supported.
  function conclusions(c, left) {
    const rnd = random(c.seed + left.length), named = any(left, rnd), other = left.filter((s) => s !== named);
    const wrong = shuffle(['is', 'dna', 'how', ...(other.length ? ['not'] : [])], rnd).slice(0, 3);
    return { named, not: other.length ? any(other, rnd) : null, order: shuffle(['fits', ...wrong], rnd) };
  }
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

  // ---------- the reading round ----------
  // A drawn result with its controls. Answer: pos, neg or bad (cannot be used).
  function verdict(r) {
    if (r.draw === 'swab' || r.draw === 'paper') {
      if (r.early || r.negControl) return 'bad';
      if (!r.posControl) return 'bad';
      return r.on ? 'pos' : 'neg';
    }
    if (r.draw === 'card') return !r.c ? 'bad' : r.on ? 'pos' : 'neg';
    if (r.draw === 'press') return r.on && r.minutes <= 40 ? 'pos' : 'neg';
    return r.on ? 'pos' : 'neg';
  }
  const variants = [ // test, and what is drawn
    ...['km', 'ap'].flatMap((test) => [{ on: true }, { on: false }, { early: true, on: true }, { on: true, negControl: true }, { on: false, posControl: false }].map((v) => ({ test, posControl: true, negControl: false, early: false, ...v }))),
    ...['hb', 'psa', 'amy'].flatMap((test) => [{ on: true, c: true }, { on: true, c: true, faint: true }, { on: false, c: true }, { on: true, c: false }, { on: false, c: false }].map((v) => ({ test, faint: false, ...v }))),
    ...[[true, 10], [true, 40], [true, 50], [false, 40]].map(([on, minutes]) => ({ test: 'phad', on, minutes })),
    { test: 'micro', on: true }, { test: 'micro', on: false },
  ].map((v) => ({ ...v, draw: tests[v.test].draw }));
  const readKey = (r) => ['read', r.test, r.on ? 1 : 0, r.early ? 'early' : '', r.negControl ? 'nc' : '', r.posControl === false ? 'pc' : '', r.c === false ? 'c' : '', r.faint ? 'faint' : '', r.minutes ?? ''].join('|');

  // "Which other sample can also be positive?" Only cells with a source count, never our own reasoning.
  function crossQuestions() {
    const out = [];
    for (const test of testIds) {
      const known = samples.filter((s) => { const c = cell(test, s); return c.mark && c.sources.length; });
      const target = { blood: ['human', 'menstrual', 'postmortem', 'washed'], semen: ['semen', 'azoo'], saliva: ['saliva'], urine: ['urine'] }[tests[test].target];
      const no = samples.filter((s) => cell(test, s).mark === '-' && !target.includes(s));
      for (const s of known) if (cell(test, s).mark !== '-' && !target.includes(s) && no.length >= 3) out.push({ kind: 'cross', key: `cross|${test}|${s}`, test, answer: s, no });
    }
    return out;
  }
  // "Test A is positive for both a and b. Which test tells them apart?"
  function splitQuestions() {
    const out = [];
    for (const test of testIds) for (const a of ['human', 'semen', 'saliva', 'urine']) {
      if (cell(test, a).mark !== '+') continue;
      for (const b of samples) {
        if (a === b || !['+', '~', '~+'].includes(cell(test, b).mark)) continue;
        const pair = (id) => [cell(id, a).mark, cell(id, b).mark];
        const good = testIds.filter((id) => pair(id).every(sure) && pair(id)[0] !== pair(id)[1]);
        const bad = testIds.filter((id) => id !== test && pair(id).every(Boolean) && !(pair(id).every(sure) && pair(id)[0] !== pair(id)[1]));
        for (const g of good) if (bad.length >= 2) out.push({ kind: 'split', key: `split|${test}|${a}|${b}|${g}`, test, a, b, answer: g, bad });
      }
    }
    return out;
  }
  const WHY = ['hook', 'percarbonate', 'nosperm', 'underside', 'nosebleed', 'bleach', 'hands', 'donor'];
  const bank = [
    ...variants.map((r) => ({ kind: 'read', key: readKey(r), test: r.test, result: r, answer: verdict(r) })),
    ...crossQuestions(), ...splitQuestions(),
    ...WHY.map((id) => ({ kind: 'why', key: `why|${id}`, id, answer: 'a' })),
  ];
  function options(q, rnd) {
    if (q.kind === 'read') return ['pos', 'neg', 'bad'];
    if (q.kind === 'cross') return shuffle([q.answer, ...shuffle(q.no, rnd).slice(0, 3)], rnd);
    if (q.kind === 'split') return shuffle([q.answer, ...shuffle(q.bad, rnd).slice(0, 3)], rnd);
    return shuffle(['a', 'b', 'c', 'd'], rnd);
  }
  const PLAN = ['read', 'cross', 'read', 'split', 'why', 'read', 'cross', 'read', 'split', 'why'];
  // Ten questions; one that went wrong before has a good chance to come back.
  function makeRound(rnd, missed = []) {
    const used = new Set();
    return PLAN.map((kind) => {
      const free = bank.filter((q) => q.kind === kind && !used.has(q.key)), again = free.filter((q) => missed.includes(q.key));
      // First a test, then a question, so that a test with many combinations does not crowd out the others.
      const test = any([...new Set(free.map((q) => q.test))], rnd);
      const q = again.length && rnd() < 0.6 ? any(again, rnd) : any(free.filter((x) => x.test === test), rnd);
      used.add(q.key);
      return { ...q, options: options(q, rnd) };
    });
  }
  globalThis.Game = { testIds, cell, sure, possible, helps, random, shuffle, makeCase, newCode, conclusions, sameSet, verdict, variants, bank, WHY, makeRound, MAX_TESTS, CANDIDATES };
})();
