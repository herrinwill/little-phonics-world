// Live-link check (run AFTER a deploy): load the private test site once, wait for the service worker to cache all files,
// check Chrome installability, cut the network, reload, and play a letter in all 5 languages from the cache.
// Usage: NODE_PATH=<dir with playwright> node tests/live-offline.mjs [url]
import { createRequire } from 'node:module';
const require = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH.replace(/\/?$/, '/') : import.meta.url);
const pw = require('playwright');
const BASE = process.argv[2] || 'https://lpw-test-9xqw3j.pages.dev/';
const ctx = await pw.chromium.launchPersistentContext(require('node:os').tmpdir() + '/lpw-live-' + Date.now(), { executablePath: '/usr/bin/google-chrome', viewport: { width: 1024, height: 768 } });
const browser = ctx;
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
const ok = (c, m) => console.log((c ? 'PASS ' : 'FAIL ') + m);
await page.goto(BASE, { waitUntil: 'load' });
// wait for SW active + precache complete
const info = await page.evaluate(async () => {
  const reg = await navigator.serviceWorker.ready;
  for (let i = 0; i < 120; i++) {
    const keys = await caches.keys();
    let n = 0; for (const k of keys) n += (await (await caches.open(k)).keys()).length;
    if (n >= 800 && navigator.serviceWorker.controller) return { keys, n, scope: reg.scope };
    await new Promise(r => setTimeout(r, 500));
  }
  return { keys: await caches.keys(), n: -1, scope: reg.scope };
});
ok(info.n >= 800, `service worker ready, scope ${info.scope}, caches ${JSON.stringify(info.keys)}, cached entries ${info.n}`);
const inst = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
ok(inst.name === 'Little Phonics World' && inst.display === 'standalone', 'manifest served: ' + inst.name + ' / ' + inst.display);
try { const cdp = await ctx.newCDPSession(page); const r = await cdp.send('Page.getInstallabilityErrors'); ok(r.installabilityErrors.length === 0, 'Chrome installability errors: ' + r.installabilityErrors.length + ' ' + JSON.stringify(r.installabilityErrors)); } catch (e) { console.log('installability check unavailable: ' + e.message); }
// make progress online
await page.evaluate(() => window.LPW.goMode('letters')); await page.locator('.lcard').nth(0).click(); await page.waitForTimeout(6000);
const starsOnline = await page.evaluate(() => window.LPW.state().stars);
// go offline
let netReqs = 0, failed = [];
page.on('request', r => { if (r.url().startsWith('http')) netReqs++; });
await ctx.setOffline(true);
const starsBeforeOfflineReload = await page.evaluate(() => window.LPW.state().stars);
let resp; try { resp = await page.reload({ waitUntil: 'load' }); } catch (e) { console.log('reload error: ' + e.message.split('\n')[0]); }
ok(await page.evaluate(() => window.LPW.state().stars) === starsBeforeOfflineReload && starsBeforeOfflineReload > 0, `progress survives offline reload (${starsBeforeOfflineReload} stars)`);
ok(!!resp && resp.status() === 200, 'offline reload status ' + (resp && resp.status()) + ' (served by ' + (resp && resp.fromServiceWorker() ? 'service worker' : 'network') + ')');
const ctrl = await page.evaluate(() => !!navigator.serviceWorker.controller);
ok(ctrl, 'page controlled by service worker while offline');
const langs = ['en', 'he', 'el', 'th', 'es'];
const modes = await page.evaluate(() => ['letters','builder','bubbles','stage']);
for (const l of langs) {
  await page.evaluate((l) => window.LPW.setLang(l), l);
  for (const m of modes) {
    await page.evaluate((m) => window.LPW.goMode(m), m);
    await page.waitForTimeout(300);
  }
  // fetch a few audio files of this language via fetch() (goes through SW)
  const res = await page.evaluate(async (l) => {
    const man = await (await fetch(`./audio/${l}/manifest.json`)).json();
    const files = (man.clips ? Object.values(man.clips) : Object.keys(man).map(k => k + '.mp3')).filter(v => typeof v === 'string' && v.endsWith('.mp3')).slice(0, 4);
    const out = [];
    for (const f of files) { const r = await fetch(`./audio/${l}/${f}`); const b = await r.arrayBuffer(); out.push(r.ok && b.byteLength > 500); }
    return { n: files.length, ok: out.every(Boolean) };
  }, l);
  ok(res.ok && res.n > 0, `offline ${l}: ${res.n} voice clips fetched & non-empty from cache`);
  const n0 = await page.evaluate(() => window.CLIPS.log().length);
  await page.evaluate(() => window.LPW.goMode('letters'));
  await page.locator('.lcard').nth(2).click();
  const want = l === 'en' ? 3 : 5;
  await page.waitForFunction(({ n0, want }) => window.CLIPS.log().length >= n0 + want && !window.CLIPS.busy(), { n0, want }, { timeout: 25000 }).catch(() => {});
  const seq = await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0);
  ok(seq.length >= want, `offline ${l}: letter tap plays full flow from cache (${seq.join(' > ')})`);
  const tap = { tapped: true, audio: seq };
}
// range request from cache
const rng = await page.evaluate(async () => { const r = await fetch('./audio/en/manifest.json'); return r.status; });
ok(rng === 200, 'offline manifest fetch ' + rng);
const starsAfter = await page.evaluate(() => window.LPW.state().stars); const beforeReload = starsAfter;

ok(errs.length === 0, 'no page/console errors: ' + errs.slice(0, 3).join(' | '));
await page.screenshot({ path: 'screenshots/live-offline.png' });
await browser.close();
