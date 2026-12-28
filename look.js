// node look.js    (needs Playwright, which is not part of the tool)
// Plays cases, a round and the table in a real browser and saves pictures in shots/.
// Fails on an error in the program, a refused connection, a wrong score, a missing text or a page that is wider than the screen.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
const views = [['nl-NL', 'light', 1280, 800], ['en-GB', 'dark', 1280, 800], ['nl-NL', 'dark', 390, 844], ['en-GB', 'light', 390, 844]];
(async () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const browser = await chromium.launch(), problems = [];
  await Promise.all(views.map(async ([locale, colorScheme, width, height]) => {
    const id = `${locale.slice(0, 2)}-${colorScheme}-${width}`;
    const context = await browser.newContext({ locale, colorScheme, viewport: { width, height } });
    await context.route(/^https?:/, (r) => r.abort()); // no real requests during a test
    const page = await context.newPage();
    const check = (ok, what) => { if (!ok) problems.push(`${id}: ${what}`); };
    page.on('pageerror', (e) => problems.push(`${id}: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) problems.push(`${id}: ${m.text()}`); });
    await page.goto(`file://${__dirname}/dist/${TOOL.file}`);
    const shot = async (part) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(over <= 0, `${part}: ${over} px too wide`);
      const text = await page.innerText('body');
      check(!/undefined|\bnull\b|NaN|\{\w+\}/.test(text), `${part}: a text is missing`);
      await page.waitForTimeout(550);
      await page.screenshot({ path: `${__dirname}/shots/${id}-${part}.png`, fullPage: true });
    };
    const act = () => page.locator('#task .step:last-child .act').click();

    // One blood case and one body fluid case; the wide views answer correctly, the narrow ones make mistakes.
    const good = width > 900;
    for (const code of ['R-4821', 'L-0310']) {
      await page.fill('#code', code);
      await page.press('#code', 'Enter');
      await shot(`case-${code}-start`);
      let right = 0, tests = 0;
      while (!(await page.evaluate(() => current.ending))) {
        const s = await page.evaluate(() => { // the test that leaves the fewest samples
          const c = current, rest = (id) => c.left.filter((x) => Game.possible(id, x, c.results[id]));
          const next = c.usable.filter((i) => !c.steps.some((x) => x.id === i)).sort((a, b) => rest(a).length - rest(b).length)[0];
          return { next, out: c.left.filter((x) => !rest(next).includes(x)), first: rest(next)[0] };
        });
        await page.click(`.shelf button[value=${s.next}]`);
        check(await page.evaluate(() => document.activeElement.tagName === 'H2'), 'focus does not follow to the next step');
        if (tests === 0) await shot(`case-${code}-read`);
        for (const v of good ? s.out : [s.first]) await page.uncheck(`#task input[value="${v}"]`);
        await act();
        tests++;
        if (good) right++;
        if (tests === 2 && await page.locator('.shelf').count()) await shot(`case-${code}-two`);
      }
      check(await page.evaluate(() => current.left.join() === current.candidates.filter((x) => current.left.includes(x)).join() && current.left.includes(current.truth)), 'case: the truth dropped out');
      await shot(`case-${code}-end`);
      const end = await page.evaluate(() => Game.conclusions(current, current.left).order.find((k) => k !== 'fits'));
      await page.check(`#task input[value=${good ? 'fits' : end}]`);
      await act();
      check(await page.evaluate(() => current.steps.filter((s) => s.right).length + (current.final === 'fits' ? 1 : 0)) === (good ? tests + 1 : 0), 'case: wrong score');
      await shot(`case-${code}-done`);
    }
    await page.fill('#code', 'X-1');
    await page.press('#code', 'Enter');
    check(await page.locator('#status').innerText() !== '', 'no message for a wrong code');

    await page.click('[data-mode=round]');
    const kinds = new Set();
    for (let i = 0; i < 10; i++) {
      const q = await page.evaluate(() => { const x = round.list[round.i]; return { kind: x.kind, right: x.answer, wrong: x.options.find((o) => o !== x.answer) }; });
      const miss = i === 4, fresh = !kinds.has(q.kind);
      if (fresh) await shot(`round-${q.kind}`);
      await page.check(`#task input[value="${miss ? q.wrong : q.right}"]`);
      await act();
      if (fresh || miss) await shot(`round-${q.kind}-${miss ? 'miss' : 'done'}`);
      kinds.add(q.kind);
      await act();
    }
    check(await page.evaluate(() => round.right === 9 && missed.length === 1), 'round: wrong score');
    await shot('round-end');
    // Every question of the bank renders, before and after answering, in both languages.
    const empty = await page.evaluate(() => {
      const bad = [];
      for (const q of Game.bank) {
        newRound();
        round.list = Array.from({ length: 400 }, () => Game.makeRound(Math.random, [q.key])).flat().filter((x) => x.key === q.key).slice(0, 1);
        if (!round.list.length) { bad.push(`not drawn ${q.key}`); continue; }
        for (const value of [null, round.list[0].answer]) for (const l of ['nl', 'en']) {
          const was = lang; lang = l; round.value = value; renderRound(); lang = was;
          if (/undefined|\bnull\b|NaN|\{\w+\}/.test(document.querySelector('#practice').innerText)) bad.push(q.key);
        }
      }
      newRound(); render();
      return [...new Set(bad)];
    });
    check(!empty.length, `questions with a missing text: ${empty.join(', ')}`);

    await page.click('[data-mode=table]');
    await shot('table');
    const texts = await page.evaluate(() => { const bad = []; for (const id of Game.testIds) for (const s of [null, ...Data.samples]) { if (s && !Game.cell(id, s).mark) continue; choose(id, s); if (/undefined|\bnull\b|\{\w+\}/.test($('detail').innerText) || (s && !$('detail').querySelector('a') && !Game.cell(id, s).own)) bad.push(`${id}|${s}`); } return bad; });
    check(!texts.length, `table: ${texts.join(', ')}`);
    await page.evaluate(() => choose('ap', 'tea'));
    await shot('table-cell');
    await page.fill('#find', locale === 'nl-NL' ? 'thee' : 'tea');
    check(await page.locator('#grid tbody tr').count() >= 1 && await page.locator('#grid tbody tr').count() < 6, 'search in the table');
    await page.click('#help');
    check(await page.locator('#results tr').count() > 1 && await page.locator('#limits li').count() > 2, 'no results or limits in the help window');
    await page.screenshot({ path: `${__dirname}/shots/${id}-help.png` });
    await context.close();
  }));
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'No problems. Now look at the pictures in shots/.');
  process.exitCode = problems.length ? 1 : 0;
})();
