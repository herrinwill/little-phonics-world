// Installable offline app (deploy/) checks, one headless Chrome:
//  - deploy/ contents, noindex meta + _headers/robots.txt unchanged, manifest fields, installability (CDP)
//  - service worker precaches every file -> "Ready to play offline!" + "Works offline" badge, no external requests
//  - OFFLINE (context.setOffline): reload, play every language x every mode, all audio from the cache (Range/206),
//    no failed requests, no console errors, progress (localStorage) survives
//  - Install button (beforeinstallprompt), hidden when installed; iPhone picture guide
//  - update flow: new build -> waiting SW -> "New version ready" toast -> tap -> reload on the new build, old cache gone
//  - file:// standalone still works with no service worker
// Usage: node build.mjs && NODE_PATH=/workspace/crypto-monster-rpg/node_modules node tests/pwa.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, extname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mediaTracker } from './audio-checks.mjs';
import { expectedSongClips, waitPart, playQuiz } from './lesson-helpers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dep = join(root, 'deploy');
const pw = createRequire(import.meta.url)('playwright');
const shots = join(root, 'screenshots'); mkdirSync(shots, { recursive: true });
let pass = 0; const fails = [];
const check = (c, m) => { if (c) pass++; else { fails.push(m); console.log('  ✗ ' + m); } };
const STAGED = '/workspace/game-links/sites/lpw';

// ---- 0. static checks on deploy/ ----
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', '_headers', 'robots.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'])
  check(existsSync(join(dep, f)), `deploy/${f} exists`);
for (const f of ['_headers', 'robots.txt']) if (existsSync(join(STAGED, f))) check(readFileSync(join(dep, f), 'utf8') === readFileSync(join(STAGED, f), 'utf8'), `deploy/${f} identical to the staged site's`);
const html = readFileSync(join(dep, 'index.html'), 'utf8');
check(html.includes('<meta name="robots" content="noindex, nofollow">'), 'index.html has the noindex meta');
check(/<link rel="manifest" href="manifest.webmanifest">/.test(html) && /apple-touch-icon/.test(html) && /apple-mobile-web-app-capable/.test(html), 'index.html links manifest + apple-touch-icon + apple-mobile-web-app-capable');
check(!/https?:\/\/(?!www\.w3\.org|herrinwill\.github\.io\/little-phonics-world\/audio\/)/.test(html), 'index.html references no external URL (only the SVG namespace and the file:// fallback site)');
const man = JSON.parse(readFileSync(join(dep, 'manifest.webmanifest'), 'utf8'));
check(man.name === 'Little Phonics World' && man.short_name && man.display === 'standalone' && man.scope === './' && /^\.\/(index\.html)?$/.test(man.start_url) && man.lang === 'en' && man.orientation === 'any', 'manifest: name, short_name, display, scope, start_url, lang, orientation');
check(['192x192', '512x512'].every((s) => man.icons.some((i) => i.sizes === s && i.purpose === 'any')) && man.icons.some((i) => i.purpose === 'maskable'), 'manifest: icons 192 + 512 + maskable');
const sw = readFileSync(join(dep, 'sw.js'), 'utf8');
const FILES = JSON.parse(/var FILES = (\[[\s\S]*?\]);/.exec(sw)[1]);
const audioOnDisk = (function walk(d, b) { return require('fs').readdirSync(d).flatMap((n) => statSync(join(d, n)).isDirectory() ? walk(join(d, n), b + n + '/') : [b + n]); });
function require(m) { return createRequire(import.meta.url)(m); }
const disk = audioOnDisk(join(root, 'audio'), './audio/').filter((f) => f.endsWith('.mp3'));
check(disk.every((f) => FILES.includes(f)), `sw.js precaches every mp3 on disk (${disk.filter((f) => !FILES.includes(f)).slice(0, 3)})`);
check(FILES.every((f) => existsSync(join(dep, f))), 'every precached file exists in deploy/');
check(FILES.length === JSON.parse(/window\.LPW_PWA = (\{[^<]*\});/.exec(html)[1]).count, 'LPW_PWA.count matches the precache list');

// ---- static server mimicking the staged site: _headers, Range support, optional "next build" rewrite ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };
const hdr = {}; readFileSync(join(dep, '_headers'), 'utf8').split('\n').filter((l) => /^\s+\S+:/.test(l)).forEach((l) => { const [k, ...v] = l.trim().split(':'); hdr[k] = v.join(':').trim(); });
const BUILD = /var BUILD = '([^']+)'/.exec(sw)[1];
let next = false; const log = [];
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Like Cloudflare Pages: /index.html is a 308 redirect to / (the cached copy must not stay flagged 'redirected', or offline reloads fail).
  if (p.endsWith('/index.html')) { log.push(p); res.writeHead(308, { Location: p.slice(0, -'index.html'.length) }); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const f = normalize(join(dep, p)); log.push(p);
  if (!f.startsWith(dep) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  let body = readFileSync(f);
  if (next && (p === '/sw.js' || p === '/index.html')) body = Buffer.from(body.toString('utf8').split(BUILD).join(BUILD + 'n2'));
  const h = { ...hdr, 'Content-Type': TYPES[extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (m) {
    const s = m[1] ? +m[1] : 0, e = m[2] ? Math.min(+m[2], body.length - 1) : body.length - 1;
    res.writeHead(206, { ...h, 'Content-Range': `bytes ${s}-${e}/${body.length}`, 'Content-Length': e - s + 1 }); return res.end(body.subarray(s, e + 1));
  }
  res.writeHead(200, { ...h, 'Content-Length': body.length }); res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });

// ---- 1. online first load -> SW installs everything ----
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
await ctx.addInitScript(mediaTracker);
const page = await ctx.newPage();
const errs = [], failed = [], external = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure() || {}).errorText));
ctx.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) external.push(r.url()); });
const resp = await page.goto(origin + '/');
check(resp.headers()['x-robots-tag'] === 'noindex, nofollow, noarchive', `served with X-Robots-Tag from _headers (${resp.headers()['x-robots-tag']})`);
const cdp = await ctx.newCDPSession(page);
const inst = await cdp.send('Page.getInstallabilityErrors').catch((e) => ({ err: e.message }));
const t0 = Date.now();
const ready = await page.waitForFunction(() => window.LPWPWA && window.LPWPWA.state().ready, null, { timeout: 180000, polling: 500 }).then(() => true).catch(() => false);
console.log(`  offline cache filled in ${Date.now() - t0} ms`);
check(ready, `every file cached (${JSON.stringify(await page.evaluate(() => window.LPWPWA.state()))})`);
const inst2 = await cdp.send('Page.getInstallabilityErrors').catch((e) => ({ err: e.message }));
const realErrs = (inst2.installabilityErrors || []).filter((e) => e.errorId !== 'in-incognito'); /* Playwright contexts are incognito; real profile checked in step 6 */
check(inst2.installabilityErrors && realErrs.length === 0, `installable (apart from the test's incognito profile): ${JSON.stringify(inst2)}`);
const am = await cdp.send('Page.getAppManifest').catch(() => ({}));
check(am.url && am.url.endsWith('/manifest.webmanifest') && (!am.errors || am.errors.length === 0), `manifest parses in Chrome (${JSON.stringify(am.errors)})`);
const toastTxt = await page.locator('#pwaToast').textContent();
check(/Ready to play offline!/.test(toastTxt), `"Ready to play offline!" toast (${toastTxt})`);
check(await page.locator('#offlineBadge').isVisible(), '"Works offline" badge on the home screen');
check(await page.evaluate(() => !!navigator.serviceWorker.controller), 'service worker controls the page');
await page.screenshot({ path: join(shots, 'pwa-ready-phone.png') });
// some progress so we can check it survives offline
await page.evaluate(() => window.LPW.goMode('letters'));
await page.locator('.lcard').nth(0).click();
const starsOnline = await page.evaluate(() => window.LPW.state().stars);
await page.waitForFunction(() => !window.CLIPS.busy(), null, { timeout: 15000 }).catch(() => {});

// ---- 2. OFFLINE: reload and play everything from the cache ----
await ctx.setOffline(true);
log.length = 0; failed.length = 0;
await page.reload(); await page.waitForFunction(() => window.LPW);
check((await page.evaluate(() => window.LPW.state().stars)) === starsOnline, `progress survives an offline reload (${starsOnline} stars)`);
check(log.length === 0, `offline: no request reached the server (${log.slice(0, 3)})`);
for (const l of ['en', 'he', 'el', 'th', 'es']) {
  await page.evaluate((l) => { window.LPW.setLang(l); window.__media.errors.length = 0; window.__media.max = 0; }, l);
  // letters: full tap flow from the cache
  await page.evaluate(() => window.LPW.goMode('letters'));
  const n0 = await page.evaluate(() => window.CLIPS.log().length);
  await page.locator('.lcard').nth(2).click();
  const want = l === 'en' ? 3 : 5;
  await page.waitForFunction(({ n0, want }) => window.CLIPS.log().length >= n0 + want && !window.CLIPS.busy(), { n0, want }, { timeout: 25000 }).catch(() => {});
  const seq = await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0);
  check(seq.length === want, `offline ${l} letters: full tap flow plays (${seq.join(' > ')})`);
  // every clip of that letter decodes from the cache
  const dec = await page.evaluate(async (keys) => Promise.all(keys.map((k) => new Promise((r) => {
    const D = window.LPW_DATA[window.LPW.state().lang], L = D.letters[2];
    const srcs = { name: null }; const a = new Audio();
    const e = k === 'sound' ? window.CLIPS.sound(D.code, window.LPWLetters.soundKey(D, L)) : window.CLIPS.native(D.code, L.word) || window.CLIPS.sound(D.code, window.LPWLetters.soundKey(D, L));
    a.oncanplaythrough = () => r(true); a.onerror = () => r(false); a.src = e.src; a.load(); setTimeout(() => r(false), 8000);
  }))), ['sound', 'word']);
  check(dec.every(Boolean), `offline ${l}: clips decode from the cache`);
  // builder, bubbles, stage, stickers: tap something in each
  await page.evaluate(() => window.LPW.goMode('builder'));
  await page.locator('#tray .tile').first().click({ force: true });
  await page.evaluate(() => window.LPW.goMode('bubbles'));
  await page.locator('.bubble[data-ok]').click({ force: true });
  await page.evaluate(() => window.LPW.goMode('stage'));
  await page.locator('.bar').nth(4).click({ force: true });
  await page.waitForFunction(() => !window.CLIPS.busy(), null, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => window.LPW.goMode('stickers'));
  const m = await page.evaluate(() => ({ errs: window.__media.errors.slice(), max: window.__media.max, missing: window.CLIPS.missing() }));
  check(m.errs.length === 0 && m.max <= 1, `offline ${l}: all modes play with no media errors, one clip at a time (${JSON.stringify(m)})`);
  if (l === 'he') await page.screenshot({ path: join(shots, 'pwa-offline-he.png') });
  // lessons offline: lesson 1 song (every recorded clip from the cache, in order) -> learn -> quiz -> stars
  await page.evaluate(() => { window.LPW.goMode('lessons'); window.LPW.lessonSpeed(5); });
  const ln0 = await page.evaluate(() => window.CLIPS.log().length);
  await page.locator('.lstop[data-i="0"]').click();
  const lwant = await expectedSongClips(page, 0);
  const toTeach = await waitPart(page, 'teach', 120000);
  const lplayed = await page.evaluate((n) => window.CLIPS.log().slice(n), ln0);
  check(toTeach && JSON.stringify(lplayed) === JSON.stringify(lwant), `offline ${l} lessons: song plays all ${lwant.length} clips from the cache in order (${lplayed.length})`);
  await page.locator('#toQuiz').click();
  const lfin = await playQuiz(page);
  check(lfin.part === 'done' && lfin.earned === 3 && lfin.stars[l + '-1'] === 3, `offline ${l} lessons: quiz done, 3 stars saved`);
  const lm = await page.evaluate(() => ({ errs: window.__media.errors.slice(), max: window.__media.max }));
  check(lm.errs.length === 0 && lm.max <= 1, `offline ${l} lessons: no media errors, one clip at a time (${JSON.stringify(lm)})`);
  await page.evaluate(() => window.LPW.lessonSpeed(1));
}
check(failed.length === 0, `offline: no failed requests (${failed.slice(0, 3)})`);
check(errs.length === 0, `no console/page errors (${errs.slice(0, 3)})`);
check(external.length === 0, `no external requests at all (${external.slice(0, 3)})`);
await ctx.setOffline(false);

// ---- 3. update flow: a new build waits; toast; tap -> new version, old cache deleted ----
next = true;
await page.evaluate(() => window.LPW.goMode('home'));
await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
const toastUp = await page.waitForSelector('#pwaUpdate', { timeout: 120000 }).then(() => true).catch(() => false);
check(toastUp, '"New version ready — tap to update" toast appears');
check(/New version ready/.test(await page.locator('#pwaToast').textContent()), 'update toast text in clear English');
await page.screenshot({ path: join(shots, 'pwa-update-toast.png') });
if (toastUp) {
  await Promise.all([page.waitForNavigation({ timeout: 60000 }).catch(() => {}), page.locator('#pwaUpdate').click()]);
  await page.waitForFunction(() => window.LPW_PWA, null, { timeout: 20000 });
  const b = await page.evaluate(() => window.LPW_PWA.build);
  check(b === BUILD + 'n2', `reloaded on the new build (${b})`);
  const keys = await page.waitForFunction((B) => caches.keys().then((k) => k.length === 1 && k[0] === 'lpw-' + B + 'n2' ? k : null), BUILD, { timeout: 30000 }).then((h) => h.jsonValue()).catch(() => page.evaluate(() => caches.keys()));
  check(Array.isArray(keys) && keys.length === 1, `old cache deleted on activate (${keys})`);
}
next = false;

// ---- 4. Install button: beforeinstallprompt -> visible -> prompt(); hidden when installed ----
await page.evaluate(() => window.LPW.goMode('home'));
check(!(await page.locator('#installBtn').isVisible()), 'Install button hidden until the browser offers install');
await page.evaluate(() => {
  const e = new Event('beforeinstallprompt'); window.__prompted = 0;
  e.prompt = () => { window.__prompted++; return Promise.resolve(); }; e.userChoice = Promise.resolve({ outcome: 'accepted' });
  window.dispatchEvent(e);
});
check(await page.locator('#installBtn').isVisible(), 'Install button appears with beforeinstallprompt');
const ib = await page.locator('#installBtn').boundingBox();
check(ib.height >= 64, `Install button is a big tap target (${Math.round(ib.height)}px)`);
check((await page.locator('#installBtn').textContent()).trim() === 'Install app', 'Install button label in English');
await page.screenshot({ path: join(shots, 'pwa-install-button.png') });
await page.locator('#installBtn').click();
await page.waitForTimeout(300);
check((await page.evaluate(() => window.__prompted)) === 1 && !(await page.locator('#installBtn').isVisible()), 'tapping it opens the browser install prompt, then hides');
await ctx.close();

// installed (display-mode: standalone): no Install button even if offered
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => { const mm = window.matchMedia; window.matchMedia = (q) => /display-mode: standalone/.test(q) ? { matches: true, addListener() {}, addEventListener() {} } : mm.call(window, q); });
  const p = await c.newPage(); await p.goto(origin + '/index.html'); await p.waitForFunction(() => window.LPW);
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => Promise.resolve(); window.dispatchEvent(e); });
  check(!(await p.locator('#installBtn').isVisible()) && (await p.evaluate(() => window.LPWPWA.state().installed)), 'running installed: Install button stays hidden');
  await c.close();
}
// iPhone: picture guide
{
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const p = await c.newPage(); await p.goto(origin + '/index.html'); await p.waitForFunction(() => window.LPW);
  check(await p.locator('#installBtn').isVisible(), 'iPhone: Install button shown (no beforeinstallprompt on iOS)');
  await p.locator('#installBtn').click();
  check(await p.locator('#iosGuide').isVisible() && (await p.locator('#iosGuide li').count()) === 3, 'iPhone: 3-step picture guide opens');
  const gt = await p.locator('#iosGuide').textContent();
  check(/Share/.test(gt) && /Add to Home Screen/.test(gt) && /Add\b/.test(gt), 'guide says Share > Add to Home Screen > Add');
  await p.screenshot({ path: join(shots, 'pwa-ios-guide.png') });
  await p.locator('#iosGuideClose').click();
  check((await p.locator('#iosGuide').count()) === 0, 'guide closes with "Got it!"');
  await c.close();
}

// ---- 5. file:// standalone: no service worker, still plays ----
{
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await c.newPage(); const e2 = [];
  p.on('pageerror', (e) => e2.push(e.message));
  await p.goto(pathToFileURL(join(root, 'Little-Phonics-World.html')).href); await p.waitForFunction(() => window.LPW);
  check((await p.evaluate(() => window.LPWPWA.state().active)) === false && (await p.locator('#installBtn').count()) === 0, 'file:// standalone: PWA inactive, no Install button');
  await p.evaluate(() => window.LPW.goMode('letters')); await p.locator('.lcard').nth(1).click();
  await p.waitForTimeout(800);
  check((await p.evaluate(() => window.CLIPS.log().length)) >= 1 && e2.length === 0, 'file:// standalone still plays');
  await c.close();
}
// The GitHub Pages index.html never registers a service worker either
check(!readFileSync(join(root, 'index.html'), 'utf8').includes('<script>window.LPW_PWA ='), 'repo index.html does not turn on the PWA');
check(!readFileSync(join(root, 'Little-Phonics-World.html'), 'utf8').includes('<script>window.LPW_PWA ='), 'repo standalone does not turn on the PWA');
await browser.close();

// ---- 6. installability in a real (non-incognito) Chrome profile: zero errors ----
{
  const { mkdtempSync, rmSync } = await import('node:fs');
  const dir = mkdtempSync('/tmp/lpw-pwa-profile-');
  const c = await pw.chromium.launchPersistentContext(dir, { executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  const p = c.pages()[0] || await c.newPage();
  await p.goto(origin + '/index.html');
  await p.waitForFunction(() => window.LPWPWA && window.LPWPWA.state().ready, null, { timeout: 180000, polling: 500 }).catch(() => {});
  const s2 = await c.newCDPSession(p);
  const ie = await s2.send('Page.getInstallabilityErrors').catch((e) => ({ err: e.message }));
  check(ie.installabilityErrors && ie.installabilityErrors.length === 0, `installable in a real Chrome profile: zero installability errors (${JSON.stringify(ie)})`);
  await c.close(); rmSync(dir, { recursive: true, force: true });
}
server.close();
console.log(`pwa: ${pass} passed, ${fails.length} failed`);
process.exit(fails.length ? 1 : 0);
