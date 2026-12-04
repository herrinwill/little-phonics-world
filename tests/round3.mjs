// Round 3 kid upgrades (fast, one headless Chrome): letter tracing (en / he / th), Grown-ups page behind a
// hold-for-3-seconds gate, Calm mode (saved, no confetti), layout at 390px and tablet landscape.
// Usage: NODE_PATH=<node_modules with playwright> node tests/round3.mjs   (screenshots -> screenshots/round3-*.png)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, mediaTracker } from './audio-checks.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire(import.meta.url)('playwright');
const shots = join(root, 'screenshots'); mkdirSync(shots, { recursive: true });
const { origin, server } = await serve(root);
let pass = 0; const fails = [];
const check = (c, m) => { if (c) pass++; else { fails.push(m); console.log('  ✗ ' + m); } };
const browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const noHScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

async function open(vp) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true });
  await ctx.addInitScript(mediaTracker);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(origin + '/index.html'); await page.waitForFunction(() => window.LPW);
  return { ctx, page, errs };
}
async function drag(page, pts) {
  await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
  for (const [x, y] of pts) await page.mouse.move(x, y, { steps: 1 });
  await page.mouse.up();
}

// 1. tracing at phone width in en / he / th
{
  const { ctx, page, errs } = await open({ width: 390, height: 844 });
  for (const [l, i] of [['en', 1], ['he', 1], ['th', 0]]) {
    await page.evaluate((l) => { window.LPW.setLang(l); window.LPW.goMode('letters'); }, l);
    await page.locator('.lcard').nth(i).click();
    await page.waitForFunction(() => !window.CLIPS.busy(), null, { timeout: 20000 }).catch(() => {});
    const tb = await page.locator('#btnTrace').boundingBox();
    check(tb && tb.width >= 64 && tb.height >= 64 && (await page.locator('#btnTrace span').textContent()) === 'Trace', `${l}: big "Trace" button (${tb && Math.round(tb.width)}x${tb && Math.round(tb.height)})`);
    await page.locator('#btnTrace').click();
    check(await page.locator('#traceBoard').isVisible(), `${l}: tracing board opens`);
    check(await noHScroll(page), `${l}: tracing board fits at 390px`);
    const t0 = await page.evaluate(() => window.LPWExtras.trace());
    check(t0.glyphCells > 20, `${l}: letter guide drawn (${t0.glyphCells} cells, char ${JSON.stringify(await page.evaluate(() => window.LPWExtras.trace().ch))})`);
    // a short scribble is not enough
    const box = await page.locator('#traceCanvas').boundingBox();
    await drag(page, [[box.x + 10, box.y + 10], [box.x + 40, box.y + 20]]);
    check(!(await page.evaluate(() => window.LPWExtras.trace().done)), `${l}: a short scribble does not count`);
    await page.locator('#traceClear').click();
    // trace along the letter, row by row
    const stars0 = await page.evaluate(() => window.LPW.state().stars), n0 = await page.evaluate(() => window.CLIPS.log().length);
    const pts = await page.evaluate(() => window.LPWExtras.trace().points(2));
    const rows = {}; pts.forEach(([x, y]) => { (rows[Math.round(y)] = rows[Math.round(y)] || []).push([x, y]); });
    for (const r of Object.values(rows)) await drag(page, r.length > 1 ? r : [r[0], [r[0][0] + 1, r[0][1]]]);
    const t1 = await page.evaluate(() => window.LPWExtras.trace());
    check(t1.done && t1.coverage >= 0.6, `${l}: tracing the letter wins (coverage ${t1.coverage.toFixed(2)}, outside ${t1.outside.toFixed(2)})`);
    check((await page.evaluate(() => window.LPW.state().stars)) > stars0, `${l}: tracing earns a star`);
    if (l === 'en') await page.screenshot({ path: join(shots, 'round3-trace-phone.png') });
    const want = l === 'en' ? 3 : 5;
    await page.waitForFunction(({ n0, want }) => window.CLIPS.log().length >= n0 + want, { n0, want }, { timeout: 20000 }).catch(() => {});
    const seq = await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0);
    check(seq.length >= want && /^(tile-|he\/|th\/)/.test(seq[0]) && /^sound\//.test(seq[1]) && /^for\//.test(seq[2]), `${l}: then the letter says name -> sound -> is for again (${seq.slice(0, want).join(' > ')})`);
    check(await page.evaluate((l) => (window.LPWCore.ST.prog[l].traced || []).length >= 1, l), `${l}: traced letter saved`);
    await page.locator('#traceDone').click();
    check((await page.locator('#traceBoard').count()) === 0, `${l}: "Done" closes the board`);
  }
  check(await page.evaluate(() => window.__media.max) <= 1, 'one clip at a time while tracing');
  check(errs.length === 0, 'tracing: no console errors ' + errs.join(' | '));
  await ctx.close();
}

// 2. Grown-ups gate + page + Calm mode (tablet landscape)
{
  const { ctx, page, errs } = await open({ width: 1180, height: 820 });
  await page.evaluate(() => window.LPW.goMode('home'));
  const g = page.locator('#grownupsBtn');
  check(await g.isVisible() && /Hold for 3 seconds/.test(await g.textContent()), 'home: "Grown-ups — Hold for 3 seconds" button');
  const gb = await g.boundingBox();
  check(gb.height >= 64, `gate button >= 64px (${Math.round(gb.height)})`);
  await g.click();
  await page.waitForTimeout(400);
  check((await page.evaluate(() => window.LPW.state().mode)) === 'home', 'a quick tap does not open the Grown-ups page');
  await page.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await page.mouse.down(); await page.waitForTimeout(1500); await page.mouse.up();
  await page.waitForTimeout(2000);
  check((await page.evaluate(() => window.LPW.state().mode)) === 'home', 'letting go after 1.5 s does not open it');
  await page.mouse.down(); await page.waitForTimeout(3300); await page.mouse.up();
  check((await page.evaluate(() => window.LPW.state().mode)) === 'grownups', 'holding 3 seconds opens the Grown-ups page');
  check((await page.locator('.gu-card').count()) === 5, '5 language progress cards');
  const txt = await page.locator('#screen').textContent();
  check(/letters found/.test(txt) && /letters traced/.test(txt) && /words built/.test(txt) && /stickers/.test(txt) && /Nothing is sent anywhere/.test(txt), 'progress shown in clear English');
  await page.screenshot({ path: join(shots, 'round3-grownups-tablet.png') });
  // Calm mode
  await page.locator('#calmToggle').click();
  check(await page.evaluate(() => document.body.classList.contains('calm') && window.LPWCore.ST.calm === true && window.LPWCore.reduced()), 'Calm mode on: body.calm, counts as reduced motion');
  check((await page.locator('#calmToggle').getAttribute('aria-pressed')) === 'true', 'Calm toggle shows On');
  await page.reload(); await page.waitForFunction(() => window.LPW);
  check(await page.evaluate(() => document.body.classList.contains('calm')), 'Calm mode saved across reload');
  await page.evaluate(() => { window.LPW.setLang('es'); window.LPW.goMode('letters'); });
  await page.locator('.lcard').nth(0).tap();
  check((await page.evaluate(() => document.querySelectorAll('#fx .sparkle, #fx .confetti, #fx .flystar').length)) === 0, 'Calm mode: no sparkles / confetti / flying stars');
  // turn it back off + Buddy toggle from the page
  await page.evaluate(() => window.LPW.goMode('grownups'));
  await page.locator('#calmToggle').click();
  check(await page.evaluate(() => !document.body.classList.contains('calm')), 'Calm mode off again');
  await page.locator('#guBuddy').click();
  check(await page.evaluate(() => window.LPWCore.ST.buddy === false), 'Phonics Buddy can be turned off from the Grown-ups page');
  await page.locator('#guBuddy').click();
  await page.locator('#guBack').click();
  check((await page.evaluate(() => window.LPW.state().mode)) === 'home', '"Back to the games" goes home');
  check(errs.length === 0, 'grown-ups: no console errors ' + errs.join(' | '));
  await ctx.close();
}
// 3. Grown-ups page at phone width
{
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.evaluate(() => window.LPW.goMode('grownups'));
  check(await noHScroll(page), 'Grown-ups page fits at 390px');
  await ctx.close();
}
await browser.close(); server.close();
console.log(`round3: ${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
