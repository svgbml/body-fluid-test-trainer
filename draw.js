'use strict';
// Schematic drawings of a test result and of the stained item, as SVG text. Colours are indicative.
const Draw = (() => {
  const INK = '#26304d', svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
  const POSITIVE = { km: '#e0338a', lmg: '#1f9d7a', ap: '#6d2a96' }, PLAIN = { km: '#d9dcd6', lmg: '#dfe6e0', ap: '#f3efe2' };
  // Three swabs or paper spots per moment: sample, positive control, negative control.
  function swab(x, colour) {
    return `<rect x="${x - 2}" y="46" width="4" height="62" rx="2" fill="#c3cad8"/><ellipse cx="${x}" cy="34" rx="10" ry="19" fill="${colour}" stroke="${INK}" stroke-width="1.5"/><path d="M${x - 5} 24q5 5 10 0M${x - 7} 34q7 6 14 0M${x - 5} 44q5 4 10 0" fill="none" stroke="${INK}" stroke-opacity=".28"/>`;
  }
  const spot = (x, colour) => `<rect x="${x - 21}" y="18" width="42" height="70" fill="#fbf9f1" stroke="${INK}" stroke-width="1.5"/><path d="M${x - 13} 52q-1-14 12-15 15-1 14 14 1 16-13 16-13 0-13-15z" fill="${colour}"/>`;
  const stick = (test, x, on, paper) => (paper ? spot : swab)(x, on ? POSITIVE[test] : PLAIN[test]);
  function card(c, on, faint) {
    const line = (y, show, o = 1) => (show ? `<rect x="35" y="${y}" width="22" height="4" fill="#b3265e" opacity="${o}"/>` : '');
    return svg(92, 150, `<rect x="12" y="4" width="68" height="142" rx="9" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="32" y="22" width="28" height="60" rx="4" fill="#f1f3f8" stroke="${INK}"/>
      ${line(36, c)}${line(60, on, faint ? 0.28 : 1)}<text x="69" y="43" font-size="13" text-anchor="middle" fill="${INK}">C</text><text x="69" y="67" font-size="13" text-anchor="middle" fill="${INK}">T</text>
      <ellipse cx="46" cy="114" rx="12" ry="15" fill="#e3e7f0" stroke="${INK}"/>`);
  }
  function strip(on) {
    return svg(92, 150, `<rect x="36" y="6" width="20" height="138" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="38" y="10" width="16" height="20" fill="${on ? '#1d6f73' : '#eebf3c'}"/>`);
  }
  function glow(on) {
    const blot = 'M58 74q-14-22 8-34 20-12 38 4 20 14 6 32-12 18-32 12-14-2-20-14z';
    return svg(160, 120, `<rect width="160" height="120" rx="6" fill="#080b18"/>${on ? `<g fill="#4aa8ff"><path d="${blot}" opacity=".28" stroke="#4aa8ff" stroke-width="16" stroke-linejoin="round"/><path d="${blot}"/><circle cx="126" cy="82" r="5"/><circle cx="38" cy="38" r="4"/></g>` : `<path d="${blot}" fill="#10152a"/>`}`);
  }
  function press(on) {
    return svg(150, 120, `<rect x="4" y="4" width="142" height="112" fill="#eef2fb" stroke="${INK}" stroke-width="1.5"/>${on ? '<path d="M48 66q-8-26 20-32 30-6 38 16 8 24-16 34-32 10-42-18z" fill="#2c62d6"/><path d="M60 62q2-14 18-16" stroke="#9db9f5" stroke-width="3" fill="none"/>' : '<path d="M50 66q-8-24 20-30 28-6 36 16 6 22-16 32-30 8-40-18z" fill="#e2e8f5"/>'}`);
  }
  function field(on) {
    const cell = (x, y, r) => `<path d="M${x - r} ${y}q${r * .2}-${r} ${r}-${r * .9} ${r * 1.1} 0 ${r} ${r} 0 ${r * .9}-${r} ${r * .9}-${r * .9} 0-${r}-${r}z" fill="#9fcdb4" stroke="#5d9477"/><circle cx="${x}" cy="${y}" r="${r * .27}" fill="#c43a50"/>`;
    const sperm = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0q9-6 17 0t17 0" fill="none" stroke="#2f8a4e" stroke-width="1.8"/><ellipse cx="-3" cy="0" rx="5" ry="3.3" fill="#d02b45"/></g>`;
    return svg(150, 150, `<circle cx="75" cy="75" r="71" fill="#f6f7f2" stroke="${INK}" stroke-width="3"/>${cell(46, 58, 20)}${cell(98, 100, 22)}${on ? '' : cell(100, 44, 15)}${on ? sperm(84, 36, 20) + sperm(42, 98, -35) + sperm(76, 72, 65) + sperm(112, 62, 140) + sperm(66, 122, 8) : ''}`);
  }
  // r: { test, draw, on, early, posControl, negControl, c, faint, minutes }
  function result(r) {
    if (r.draw === 'swab' || r.draw === 'paper') {
      const paper = r.draw === 'paper', one = (list) => svg(paper ? 150 : 120, 112, list.map((on, i) => stick(r.test, (paper ? 25 : 20) + i * (paper ? 50 : 40), on, paper)).join(''));
      return r.controls ? [one([r.early, false, false]), one([r.on, r.posControl, r.negControl])] : [svg(60, 112, stick(r.test, 30, r.on, paper))];
    }
    return [{ card: () => card(r.c !== false, r.on, r.faint), strip: () => strip(r.on), glow: () => glow(r.on), press: () => press(r.on), field: () => field(r.on) }[r.draw]()];
  }
  // The item: a cloth, tile or seat with a stain. The shape of the stain comes from the case, so it is not a clue.
  function item(kind, index, seed) {
    const rnd = Game.random(seed), base = kind === 'R' ? ['#dfe6ea', '#7f95b5', '#d8c48f', '#eceeee', '#8f9a8c'][index] : ['#dbe3f0', '#93a3bd', '#a9c0b4', '#6f7787', '#d5cde2'][index];
    const n = 11, cx = 160, cy = 92, pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI, d = 30 + rnd() * 22; return [cx + Math.cos(a) * d * 1.35, cy + Math.sin(a) * d]; });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => v.toFixed(1)).join(' ');
    const path = `M${mid(pts[n - 1], pts[0])}` + pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, pts[(i + 1) % n])}`).join('') + 'z';
    const tile = kind === 'R' && index === 3;
    const weave = tile ? '<path d="M0 150H320M250 0V180" stroke="#b9bfc4" stroke-width="5"/>' : '<path d="' + Array.from({ length: 23 }, (_, i) => `M0 ${i * 8}H320`).join('') + Array.from({ length: 41 }, (_, i) => `M${i * 8} 0V180`).join('') + '" stroke="#fff" stroke-opacity=".17"/>';
    const [fill, edge] = kind === 'R' ? ['#7d3326', '#5b2118'] : ['#f3e9b6', '#cdbb74'];
    return svg(320, 180, `<rect width="320" height="180" fill="${base}"/>${weave}<path d="${path}" fill="${fill}" fill-opacity="${kind === 'R' ? .88 : .72}" stroke="${edge}" stroke-width="3" stroke-opacity=".7"/>
      <g transform="translate(14 146)"><rect width="100" height="20" fill="#fff"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 20}" width="${i % 2 ? 0 : 20}" height="8" fill="#111827"/>`).join('')}<text x="96" y="18" font-size="10" text-anchor="end" fill="#111827">5 cm</text></g>`);
  }
  return { result, item };
})();
globalThis.Draw = Draw;
