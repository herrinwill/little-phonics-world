// Round 2 upgrade checks (fast, one headless Chrome): rainbow trail of found letters (per language, persisted,
// private mode, completion celebration with Hoot's proud flap), Sound/Name/Word glow when pressed on their own,
// soft screen fade, louder /k/ clip still decodes, layout at 390px and tablet landscape, Hebrew/Thai unaffected.
// Usage: NODE_PATH=/workspace/crypto-monster-rpg/node_modules node tests/round2.mjs   (screenshots -> screenshots/round2-*.png)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, mediaTracker } from './audio-checks.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire(import.meta.url)('playwright');
const shots = join(root, 'screenshots'); mkdirSync(shots, { recursive: true });
const { origin, server } = await serve(root);
const URL = origin + '/index.html';
let pass = 0; const fails = [];
const check = (c, m) => { if (c) pass++; else { fails.push(m); console.log('  ✗ ' + m); } };
const browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

async function open(vp, init) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true });
  await ctx.addInitScript(mediaTracker);
  if (init) await ctx.addInitScript(init.fn, init.arg);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => window.LPW);
  return { ctx, page, errs };
}
const trail = (page) => page.evaluate(() => {
  const t = document.getElementById('trail');
  return t ? { n: t.querySelectorAll('.dot').length, on: t.querySelectorAll('.dot.on').length, label: t.getAttribute('aria-label'), complete: t.classList.contains('complete') } : null;
});
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// 1. phone 390: trail per language, tap marks dot, own-button glow, fade, persistence
{
  const { ctx, page, errs } = await open({ width: 390, height: 844 });
  for (const [l, n] of [['en', 26], ['he', 22], ['el', 24], ['th', 21], ['es', 21]]) {
    await page.evaluate((l) => { window.LPW.setLang(l); window.LPW.goMode('letters'); }, l);
    const t = await trail(page);
    check(t && t.n === n && t.on === 0, `${l}: trail has ${n} empty dots (${JSON.stringify(t)})`);
    check(await noHScroll(page), `${l}: no horizontal scroll at 390px with the trail`);
    check(await page.evaluate(() => document.getElementById('screen').classList.contains('enter')), `${l}: screen fades in`);
  }
  await page.evaluate(() => { window.LPW.setLang('en'); window.LPW.goMode('letters'); });
  await page.locator('.lcard').nth(1).click();
  let t = await trail(page);
  check(t.on === 1 && t.label === 'Letters found: 1 of 26' && (await page.locator('#trail .dot[data-i="1"].on').count()) === 1, `tap B lights dot #2 (${JSON.stringify(t)})`);
  await page.waitForFunction(() => !window.CLIPS.busy(), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(shots, 'round2-phone-trail.png') });
  // own-button glow: Sound / Name / Word each glow while their clip plays, then stop
  for (const id of ['btnSound', 'btnName', 'btnWord']) {
    await page.waitForFunction(() => !window.CLIPS.busy(), null, { timeout: 15000 }).catch(() => {});
    await page.locator('#' + id).click();
    const on = await page.locator('#' + id + '.speaking').count();
    if (id === 'btnSound') await page.screenshot({ path: join(shots, 'round2-phone-sound-glow.png') });
    const others = await page.locator('#spot .speaking').count();
    await page.waitForFunction((id) => !document.querySelector('#' + id + '.speaking'), id, { timeout: 15000 }).catch(() => {});
    const after = await page.locator('#' + id + '.speaking').count();
    check(on === 1 && others === 1 && after === 0, `${id} pressed on its own glows while speaking, then stops (on=${on} others=${others} after=${after})`);
  }
  check(await page.evaluate(() => window.__media.max) <= 1, 'one clip at a time during glow checks');
  // rapid: Sound then Word: only Word glows
  await page.locator('#btnSound').click(); await page.locator('#btnWord').click();
  check((await page.locator('#spot .speaking').count()) === 1 && (await page.locator('#btnWord.speaking').count()) === 1, 'second button press moves the glow');
  // persistence across reload
  await page.reload(); await page.waitForFunction(() => window.LPW);
  await page.evaluate(() => window.LPW.goMode('letters'));
  t = await trail(page);
  check(t.on === 1, `trail progress persists across reload (${t.on})`);
  // Hebrew + Thai letters still render RTL / unchanged
  await page.evaluate(() => { window.LPW.setLang('he'); window.LPW.goMode('letters'); });
  check(await page.locator('.lcard .ch[dir="rtl"]').count() === 22, 'Hebrew cards still dir=rtl');
  check(errs.length === 0, 'phone: no console/page errors ' + errs.join(' | '));
  await ctx.close();
}

// 2. completing a language: seed all Spanish letters but the last; tapping it -> complete trail, confetti, Hoot proud flap
{
  const init = { fn: () => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    const es = ['Aa','Bb','Cc','Dd','Ee','Ff','Gg','Hh','Ii','Jj','Ll','Mm','Nn','Ññ','Oo','Pp','Rr','Ss','Tt','Uu','Vv'];
    localStorage.setItem('littlePhonicsWorld.v1', JSON.stringify({ stars: 30, lang: 'es', parent: false, buddy: true, prog: { es: { letters: es.slice(0, -1) } }, stickers: {} }));
  } };
  const { ctx, page, errs } = await open({ width: 1180, height: 820 }, init);
  await page.evaluate(() => window.LPW.goMode('letters'));
  const letters = await page.evaluate(() => window.LPW_DATA.es.letters.map((L) => L.ch));
  const seeded = await trail(page);
  const missing = await page.evaluate(() => [...document.querySelectorAll('#trail .dot:not(.on)')].map((d) => +d.dataset.i));
  check(seeded.n === letters.length && missing.length >= 1, `es seeded: ${seeded.on}/${seeded.n} found, missing ${missing}`);
  for (const i of missing) await page.locator('.lcard').nth(i).click();
  await page.waitForTimeout(300);
  const t = await trail(page);
  check(t.complete && t.on === t.n, `es: last letter completes the rainbow trail (${JSON.stringify(t)})`);
  const confetti = await page.evaluate(() => new Promise((r) => setTimeout(() => r(document.querySelectorAll('#fx > *').length), 500)));
  check(confetti > 10, `es: completion confetti (${confetti} pieces)`);
  const proud = await page.waitForFunction(() => document.querySelector('.buddy.proud'), null, { timeout: 4000 }).then(() => true).catch(() => false);
  check(proud, 'es: Hoot does the proud hop + wing flap');
  await page.screenshot({ path: join(shots, 'round2-tablet-land-complete.png') });
  // Hoot then cheers with an existing sticker-group line after the letter flow
  const said = await page.waitForFunction(() => window.CLIPS.buddyLog().length > 0, null, { timeout: 20000 }).then(() => page.evaluate(() => window.CLIPS.buddyLog())).catch(() => []);
  check(said.some((k) => /^buddy\/(new-sticker|stars|sticker-proud|awesome|you-did-it|superstar|woohoo|so-smart|nailed-it|great-listening|amazing)$/.test(k)), `es: Hoot cheers after completion (${said})`);
  check(await noHScroll(page), 'tablet landscape: no horizontal scroll');
  check(errs.length === 0, 'tablet: no errors ' + errs.join(' | '));
  await ctx.close();
}

// 3. private mode (localStorage throws) + reduced motion: trail works, no animation classes break
{
  const { ctx, page, errs } = await open({ width: 390, height: 844 }, { fn: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError'); } }); } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => window.LPW.goMode('letters'));
  await page.locator('.lcard').nth(0).click();
  const t = await trail(page);
  check(t && t.on === 1, `private mode: trail still fills (${JSON.stringify(t)})`);
  const anim = await page.evaluate(() => getComputedStyle(document.querySelector('.spot .pic')).animationName);
  check(anim === 'none', `reduced motion: picture pop disabled (${anim})`);
  check(await page.evaluate(() => document.querySelectorAll('#fx .sparkle').length) === 0, 'reduced motion: no tap sparkles');
  check(errs.length === 0, 'private mode: no errors ' + errs.join(' | '));
  await ctx.close();
}

// 3b. tap feedback: pressing a game button sparkles at the finger (and never with reduced motion: covered above + smoke)
{
  const { ctx, page } = await open({ width: 390, height: 844 });
  await page.evaluate(() => window.LPW.goMode('letters'));
  await page.locator('.lcard').nth(3).tap();
  const n = await page.evaluate(() => document.querySelectorAll('#fx .sparkle').length);
  check(n >= 5, `tap feedback: stars burst at the finger (${n})`);
  await ctx.close();
}

// 4. louder /k/ clip decodes and plays in the K letter flow
{
  const { ctx, page } = await open({ width: 1280, height: 800 });
  const r = await page.evaluate(() => new Promise((res) => { const e = window.CLIPS.sound('en', 'k'); const a = new Audio(e.src); a.onloadedmetadata = () => res({ key: e.key, dur: a.duration }); a.onerror = () => res({ key: e.key, err: true }); }));
  check(r.key === 'sound/en/10.mp3' && r.dur > 0.2, `/k/ clip loads (${JSON.stringify(r)})`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`round2: ${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
