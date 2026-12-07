// Live-link check for Lessons (run AFTER a deploy): cache everything, go offline, open lesson 1 in all 5 languages.
// Usage: NODE_PATH=<dir with playwright> node tests/live-lessons.mjs [url]
import { createRequire } from 'node:module';
const pw = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url)('playwright');
const BASE = process.argv[2] || 'https://lpw-test-9xqw3j.pages.dev/';
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
const ctx = await pw.chromium.launchPersistentContext('/tmp/lpw-live-lessons-' + Date.now(), { executablePath: '/usr/bin/google-chrome', viewport: { width: 1280, height: 800 }, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = ctx.pages()[0] || await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(BASE, { waitUntil: 'load' });
const n = await page.evaluate(async () => { await navigator.serviceWorker.ready; for (let i = 0; i < 120; i++) { let c = 0; for (const k of await caches.keys()) c += (await (await caches.open(k)).keys()).length; if (c >= 800 && navigator.serviceWorker.controller) return c; await new Promise(r => setTimeout(r, 500)); } return -1; });
ok(n >= 800, `live: service worker cached ${n} files`);
await ctx.setOffline(true);
let resp; try { resp = await page.reload({ waitUntil: 'load' }); } catch (e) { console.log('reload err ' + e.message.split('\n')[0]); }
ok(resp && resp.status() === 200, 'offline reload 200');
for (const l of ['en', 'he', 'el', 'th', 'es']) {
  await page.evaluate((l) => { window.LPW.setLang(l); window.LPW.goMode('lessons'); }, l);
  await page.waitForSelector('#lessonPath');
  const stops = await page.locator('.lstop').count();
  await page.evaluate(() => window.LPW.lessonSpeed(4));
  const n0 = await page.evaluate(() => window.CLIPS.log().length);
  await page.locator('.lstop[data-i="0"]').click();
  await page.waitForFunction((n0) => window.CLIPS.log().length >= n0 + 2, n0, { timeout: 25000 }).catch(() => {});
  const s = await page.evaluate(() => window.LPW.songState());
  const played = await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0);
  ok(stops >= 7 && s.active && played.length >= 2, `offline ${l}: ${stops} lessons, song playing (${s.groove}, ${s.bpm} bpm), clips ${played.slice(0, 3).join(' > ')}`);
  if (l === 'es') await page.screenshot({ path: 'screenshots/live-offline-lesson-es.png' });
  await page.locator('#songSkip').click();
  await page.waitForTimeout(500);
  ok((await page.evaluate(() => window.LPW.lessonState().part)) === 'teach', `offline ${l}: Skip goes to Learn`);
}
ok(errs.length === 0, 'no page/console errors ' + errs.slice(0, 2).join(' | '));
await ctx.close();
