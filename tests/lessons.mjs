// Lessons (song -> learn -> quiz -> stars -> practice) in every language, desktop (1280x800) and phone (390x844).
// Usage: NODE_PATH=<node_modules with playwright> node tests/lessons.mjs   (screenshots -> screenshots/lesson-*.png)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, mediaTracker } from './audio-checks.mjs';
import { expectedSongClips, expectedTap, lstate, waitPart, playQuiz } from './lesson-helpers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pw = createRequire(import.meta.url)('playwright');
const shots = join(root, 'screenshots'); mkdirSync(shots, { recursive: true });
const { origin, server, log: httpLog } = await serve(root);
let pass = 0; const fails = [];
const check = (c, m) => { if (c) pass++; else { fails.push(m); console.log('  ✗ ' + m); } };
const browser = await pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const VPS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844 }];
const LANGS = ['en', 'he', 'el', 'th', 'es'];
const WANT = { en: 9, he: 7, el: 8, th: 7, es: 7 };

async function open(vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.name === 'phone' });
  await ctx.addInitScript(mediaTracker);
  const page = await ctx.newPage(); const errs = [], failed = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('requestfailed', (r) => failed.push(r.url() + ' ' + (r.failure() || {}).errorText));
  page.on('response', (r) => { if (r.status() >= 400) failed.push(r.url() + ' ' + r.status()); });
  await page.goto(origin + '/index.html'); await page.waitForFunction(() => window.LPW);
  return { ctx, page, errs, failed };
}
const noHScroll = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

// ---- data: every letter of every language is in exactly one lesson ----
{
  const { ctx, page } = await open(VPS[0]);
  const cov = await page.evaluate(() => Object.keys(window.LPW_DATA).map((l) => {
    const all = window.LPW_DATA[l].letters.map((x) => x.ch), ls = window.LPW_LESSONS[l] || [], seen = ls.flatMap((L) => L.chs);
    return { l, n: ls.length, missing: all.filter((c) => !seen.includes(c)), dup: seen.filter((c, i) => seen.indexOf(c) !== i), sizes: ls.map((L) => L.chs.length) };
  }));
  for (const c of cov) {
    check(c.n === WANT[c.l] && c.missing.length === 0 && c.dup.length === 0 && c.sizes.every((s) => s >= 2 && s <= 4),
      `${c.l}: ${c.n} lessons cover every letter once, 2-4 letters each (${c.sizes.join(',')}; missing ${c.missing}; dup ${c.dup})`);
  }
  await ctx.close();
}

for (const vp of VPS) {
  for (const l of LANGS) {
    const tag = `${l}/${vp.name}`;
    const { ctx, page, errs, failed } = await open(vp);
    await page.evaluate((l) => window.LPW.setLang(l), l);
    // home card -> path
    const card = page.locator('.lessons-btn');
    check(await card.isVisible() && (await card.locator('.lbl').textContent()) === 'Lessons', `${tag}: home has a big "Lessons" card`);
    const cb = await card.boundingBox();
    check(cb.height >= 64, `${tag}: Lessons card is a big tap target (${Math.round(cb.height)}px)`);
    if (l === 'en') {
      const sb = await page.locator('.sticker-btn').boundingBox();
      check(sb.y + sb.height <= vp.height, `${tag}: Sticker Book still fully visible on the home screen (bottom ${Math.round(sb.y + sb.height)})`);
    }
    await card.click();
    await page.waitForSelector('#lessonPath');
    const nStops = await page.locator('.lstop').count(), nLocked = await page.locator('.lstop.locked').count();
    check(nStops === WANT[l] && nLocked === WANT[l] - 1, `${tag}: path shows ${nStops} lessons, ${nLocked} locked (first open)`);
    check(await noHScroll(page), `${tag}: path fits the width`);
    await page.locator('.lstop[data-i="1"]').click();
    check((await lstate(page)).view === 'path', `${tag}: a locked lesson does not open`);
    if (l === 'en') await page.screenshot({ path: join(shots, `lesson-path-en${vp.name === 'phone' ? '-phone' : ''}.png`) });

    // 1. song (fast-forwarded with the test hook; the clips still play at their real speed, one at a time)
    await page.evaluate((k) => window.LPW.lessonSpeed(k), vp.name === 'desktop' ? 3 : 4);
    const n0 = await page.evaluate(() => window.CLIPS.log().length);
    await page.locator('.lstop[data-i="0"]').click();
    check(await waitPart(page, 'song', 5000), `${tag}: lesson 1 opens on the song`);
    const want = await expectedSongClips(page, 0);
    const s1 = await page.evaluate(() => window.LPW.songState());
    check(s1.active && s1.music, `${tag}: song playing with synth music (${s1.groove}, ${s1.bpm} bpm)`);
    await page.waitForFunction(() => window.LPW.lessonState().song.hl.length >= 6, null, { timeout: 20000 }).catch(() => {});
    const h1 = (await lstate(page)).song.hl;
    await page.waitForTimeout(1500);
    const h2 = (await lstate(page)).song.hl;
    check(h2.length > h1.length && h2.every((v, i) => i === 0 || v > h2[i - 1]), `${tag}: karaoke highlight advances word by word (${h1.length} -> ${h2.length})`);
    check(await page.locator('#kcur .kw.now').count() === 1, `${tag}: one karaoke word lit`);
    // screenshot while a voice clip word is lit
    await page.waitForFunction(() => !!document.querySelector('#kcur .kw.now.voice') && window.CLIPS.state().playing, null, { timeout: 20000 }).catch(() => {});
    await page.screenshot({ path: join(shots, `lesson-song-${l}${vp.name === 'phone' ? '-phone' : ''}.png`) });
    check(await noHScroll(page), `${tag}: song screen fits the width`);
    const ducked = await page.waitForFunction(() => window.LPW.songState().ducked === true && window.CLIPS.state().playing, null, { timeout: 15000 }).then(() => true).catch(() => false);
    check(ducked, `${tag}: music ducks under the voice clip`);
    if (vp.name === 'desktop') {
      // whole song: every clip in order, then on to Learn by itself
      const ok = await waitPart(page, 'teach', 120000);
      const played = (await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0));
      check(ok, `${tag}: song ends and moves on to Learn`);
      check(JSON.stringify(played) === JSON.stringify(want), `${tag}: song clips in order (${played.length}/${want.length}: ${played.slice(0, 5).join(' > ')} ...)`);
    } else {
      const played = (await page.evaluate((n0) => window.CLIPS.log().slice(n0), n0));
      check(played.length >= 2 && JSON.stringify(played) === JSON.stringify(want.slice(0, played.length)), `${tag}: song clips so far in order (${played.join(' > ')})`);
      await page.locator('#songSkip').click();
      check(await waitPart(page, 'teach', 3000), `${tag}: Skip goes to Learn`);
      check(!(await page.evaluate(() => window.LPW.songState().active)) && !(await page.evaluate(() => window.CLIPS.state().playing)), `${tag}: Skip stops the music and voice`);
    }
    // 2. learn: tap a letter friend -> name -> sound -> is for (-> word -> which means)
    const cards = await page.locator('.tcard').count();
    check(cards === (await lstate(page)).chs.length, `${tag}: Learn shows ${cards} letter friends with pictures`);
    check(await page.locator('.tcard .tpic svg').count() === cards, `${tag}: every letter friend has its picture`);
    const t0 = await page.evaluate(() => window.CLIPS.log().length);
    const tapWant = await expectedTap(page, 0, 1);
    await page.locator('.tcard').nth(1).click();
    await page.waitForFunction(({ t0, n }) => window.CLIPS.log().length >= t0 + n && !window.CLIPS.busy(), { t0, n: tapWant.length }, { timeout: 25000 }).catch(() => {});
    const tapSeq = await page.evaluate((t0) => window.CLIPS.log().slice(t0), t0);
    check(JSON.stringify(tapSeq.slice(0, tapWant.length)) === JSON.stringify(tapWant), `${tag}: Learn tap = name -> sound -> is for${l === 'en' ? '' : ' -> word -> which means'} (${tapSeq.join(' > ')})`);
    // 3. quiz
    await page.locator('#toQuiz').click();
    check(await waitPart(page, 'quiz', 3000), `${tag}: Quiz time!`);
    const q = (await lstate(page)).quiz;
    check(q.total >= 3 && q.total <= 5, `${tag}: ${q.total} quiz questions (${q.types.join(', ')})`);
    check(await page.locator('#qopts .qopt').count() === 3 && await page.locator('#qopts .qopt[data-right="1"]').count() === 1, `${tag}: 3 picture-first choices, 1 right`);
    const qp = await page.locator('#qHear').boundingBox();
    check(qp && qp.height >= 64, `${tag}: big "Hear it" button`);
    await page.waitForTimeout(600);
    if (l === 'en') await page.screenshot({ path: join(shots, `lesson-quiz-en${vp.name === 'phone' ? '-phone' : ''}.png`) });
    // one wrong tap: a giggle, no scolding, same question
    const before = await lstate(page);
    await page.locator('#qopts .qopt[data-right="0"]').first().click();
    const after = await lstate(page);
    check(after.part === 'quiz' && after.quiz.qi === before.quiz.qi && after.quiz.mistakes === 1, `${tag}: a wrong tap only giggles (same question, mistakes ${after.quiz.mistakes})`);
    const fin = await playQuiz(page);
    check(fin.part === 'done' && fin.earned === 2, `${tag}: quiz done, 1 mistake = 2 stars (${fin.part}, ${fin.earned})`);
    check(fin.stars[`${l}-1`] === 2, `${tag}: stars saved for lesson ${l}-1 (${JSON.stringify(fin.stars)})`);
    check(await page.locator('#doneStars .st.on').count() === 2, `${tag}: celebration shows 2 stars`);
    check(await page.locator('#practiceBtn').isVisible() && await page.locator('#nextLesson').isVisible(), `${tag}: "Practice this" and "Next lesson" buttons`);
    if (l === 'en') await page.screenshot({ path: join(shots, `lesson-done-en${vp.name === 'phone' ? '-phone' : ''}.png`) });
    // practice -> Letter Factory with just this lesson's letters
    const chs = fin.chs;
    await page.locator('#practiceBtn').click();
    const st = await page.evaluate(() => window.LPW.state());
    const shown = await page.$$eval('.lcard .ch', (n) => n.map((x) => x.textContent));
    check(st.mode === 'letters' && JSON.stringify(shown) === JSON.stringify(chs) && await page.locator('#showAll').isVisible(), `${tag}: "Practice this" opens Letter Factory with ${shown.join(' ')}`);
    // reload: stars persist, lesson 2 unlocked
    await page.reload(); await page.waitForFunction(() => window.LPW);
    await page.evaluate(() => window.LPW.goMode('lessons'));
    const s0 = await page.locator('.lstop[data-i="0"]').getAttribute('data-stars');
    const l2 = await page.locator('.lstop[data-i="1"]').getAttribute('class');
    check(s0 === '2' && !/locked/.test(l2) && /next/.test(l2), `${tag}: after reload lesson 1 keeps 2 stars and lesson 2 is unlocked (${s0}, ${l2})`);
    check(await page.locator('.lstop.locked').count() === WANT[l] - 2, `${tag}: the rest stay locked`);
    if (vp.name === 'desktop' && l === 'en') {
      // leaving the screen mid-song stops all audio
      await page.evaluate(() => window.LPW.lessonSpeed(1));
      await page.locator('.lstop[data-i="1"]').click();
      await page.waitForFunction(() => window.CLIPS.state().playing, null, { timeout: 15000 }).catch(() => {});
      await page.locator('#homeBtn').click();
      await page.waitForTimeout(300);
      const lessonVoice = () => page.evaluate(() => { const c = window.CLIPS.state(); return c.playing && !String(c.key).startsWith('buddy/'); });
      check(!(await page.evaluate(() => window.LPW.songState().active)) && !(await lessonVoice()), `${tag}: leaving the song (Home) stops music and lesson voice`);
      // the Map button also stops it
      await page.evaluate(() => window.LPW.goMode('lessons'));
      await page.locator('.lstop[data-i="1"]').click();
      await page.waitForTimeout(800);
      await page.locator('#lessonMap').click();
      check((await lstate(page)).view === 'path' && !(await page.evaluate(() => window.LPW.songState().active)), `${tag}: Map button goes back and stops the song`);
      // Replay restarts the song from the top
      await page.locator('.lstop[data-i="1"]').click();
      await page.waitForFunction(() => window.LPW.lessonState().song.hl.length >= 3, null, { timeout: 15000 }).catch(() => {});
      await page.locator('#songReplay').click();
      await page.waitForTimeout(100);
      const r = await lstate(page);
      check(r.part === 'song' && r.song.hl.length <= 1 && (await page.evaluate(() => window.LPW.songState().active)), `${tag}: Replay starts the song again (${r.song.hl.length})`);
      await page.locator('#lessonMap').click();
      // Grown-ups: unlock all lessons
      await page.evaluate(() => window.LPW.goMode('grownups'));
      check(await page.locator('#guLessons').isVisible() && /1 of 9/.test(await page.locator('.gu-card[data-lang="en"] .gu-lessons').textContent()), 'Grown-ups: "Unlock all lessons" toggle + lessons done per language');
      await page.locator('#guLessons').click();
      await page.evaluate(() => window.LPW.goMode('lessons'));
      check(await page.locator('.lstop.locked').count() === 0, 'Grown-ups "Unlock all lessons" opens every lesson');
      await page.evaluate(() => window.LPW.unlockAllLessons(false));
    }
    check(await page.evaluate(() => window.__media.max) <= 1, `${tag}: never more than 1 clip at a time (max ${await page.evaluate(() => window.__media.max)})`);
    check(errs.length === 0, `${tag}: no console errors ${errs.slice(0, 3).join(' | ')}`);
    check(failed.length === 0, `${tag}: no failed requests ${failed.slice(0, 3).join(' | ')}`);
    await ctx.close();
    console.log(`${tag}: done (${pass} passed, ${fails.length} failed so far)`);
  }
}

// ---- Calm mode + Phonics Buddy off ----
{
  const { ctx, page, errs } = await open(VPS[0]);
  await page.evaluate(() => { window.LPWCore.setCalm(true); window.LPW.setBuddy(false); window.LPW.lessonSpeed(1); });
  await page.locator('.lessons-btn').click();
  await page.locator('.lstop[data-i="0"]').click();
  await page.waitForFunction(() => window.LPW.lessonState().song.hl.length >= 3, null, { timeout: 15000 }).catch(() => {});
  const s = await page.evaluate(() => window.LPW.songState());
  check(s.calm && s.bpm < 100, `calm: slower song (${s.bpm} bpm, groove ${s.groove})`);
  await page.waitForTimeout(1200);
  const anim = await page.evaluate(() => {
    const els = [...document.querySelectorAll('#stage70 .palw .pal, #stage70 .boomw svg, #stage70 .rays, #kball')];
    return { beat: document.querySelectorAll('#stage70 .beat').length, names: els.map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none') };
  });
  check(anim.beat === 0 && anim.names.length === 0, `calm: nothing bounces or spins (${JSON.stringify(anim)})`);
  await page.screenshot({ path: join(shots, 'lesson-song-calm.png') });
  await page.locator('#songSkip').click();
  await page.locator('#toQuiz').click();
  const b0 = await page.evaluate(() => window.CLIPS.buddyLog().length);
  const fin = await playQuiz(page);
  check(fin.part === 'done' && fin.earned === 3, `calm: no mistakes = 3 stars (${fin.earned})`);
  await page.waitForTimeout(2500);
  check((await page.evaluate(() => window.CLIPS.buddyLog().length)) === b0, 'Buddy off: Hoot stays quiet in lessons');
  check(await page.evaluate(() => document.querySelectorAll('#fx .confetti').length) === 0, 'calm: no confetti');
  check(errs.length === 0, `calm: no console errors ${errs.join(' | ')}`);
  await ctx.close();
}

// ---- Buddy on: Hoot cheers with his own clips after a lesson, never during the song ----
{
  const { ctx, page, errs } = await open(VPS[0]);
  await page.locator('.lessons-btn').click();
  await page.evaluate(() => window.LPW.lessonSpeed(4));
  await page.locator('.lstop[data-i="0"]').click();
  const bStart = await page.evaluate(() => window.CLIPS.buddyLog().length);
  // sample while the song runs: Hoot's clip never plays while the song is active
  let overlap = 0;
  while ((await lstate(page)).part === 'song') {
    if (await page.evaluate(() => window.SONG.active() && String(window.CLIPS.state().key).startsWith('buddy/') && window.CLIPS.state().playing)) overlap++;
    await page.waitForTimeout(200);
  }
  const duringSong = (await page.evaluate(() => window.CLIPS.buddyLog().length)) - bStart;
  check(duringSong === 0 && overlap === 0, `Hoot never talks over the song (${duringSong}, ${overlap})`);
  await page.locator('#toQuiz').click();
  await playQuiz(page);
  await page.waitForFunction(() => window.CLIPS.buddyLog().length > 0, null, { timeout: 15000 }).catch(() => {});
  const bl = await page.evaluate(() => window.CLIPS.buddyLog());
  check(bl.length > 0, `Hoot cheers with his recorded clips (${bl.join(', ')})`);
  check(await page.evaluate(() => window.__media.max) <= 1, 'one clip at a time with Hoot');
  check(errs.length === 0, `buddy: no console errors ${errs.join(' | ')}`);
  await ctx.close();
}

// ---- leaving mid-step: no delayed lesson step runs on another screen ----
{
  const { ctx, page, errs } = await open(VPS[1]);
  await page.locator('.lessons-btn').click();
  await page.evaluate(() => window.LPW.lessonSpeed(16));
  await page.locator('.lstop[data-i="0"]').click();
  await page.waitForFunction(() => window.LPW.lessonState().song && window.LPW.lessonState().song.ended, null, { timeout: 60000 }).catch(() => {});
  await page.locator('#homeBtn').click(); // song ended, "go to Learn" is pending
  await page.waitForTimeout(2000);
  const m1 = await page.evaluate(() => window.LPW.state().mode);
  await page.locator('.lessons-btn').click();
  await page.locator('.lstop[data-i="0"]').click();
  await page.locator('#songSkip').click();
  await page.locator('#toQuiz').click();
  await page.locator('#qopts .qopt[data-right="1"]').click(); // next question is pending
  await page.locator('#homeBtn').click();
  await page.waitForTimeout(3000);
  const m2 = await page.evaluate(() => ({ mode: window.LPW.state().mode, home: !!document.querySelector('.lessons-btn'), clip: window.CLIPS.state().key }));
  check(m1 === 'home' && m2.mode === 'home' && m2.home && !/^(sound|tile|for|means)/.test(String(m2.clip)), `leaving mid-lesson: home stays home, no lesson step afterwards (${JSON.stringify(m2)})`);
  check(errs.length === 0, `leaving mid-lesson: no console errors ${errs.join(' | ')}`);
  await page.evaluate(() => window.LPW.lessonSpeed(1));
  await ctx.close();
}

// ---- private mode: no localStorage -> lessons still play, stars kept in memory ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(origin + '/index.html'); await page.waitForFunction(() => window.LPW);
  await page.locator('.lessons-btn').click();
  await page.evaluate(() => window.LPW.lessonSpeed(8));
  await page.locator('.lstop[data-i="0"]').click();
  await page.locator('#songSkip').click();
  await page.locator('#toQuiz').click();
  const fin = await playQuiz(page);
  await page.locator('#doneMap').click();
  check(fin.earned === 3 && !/locked/.test(await page.locator('.lstop[data-i="1"]').getAttribute('class')), 'private mode: lesson done, next lesson unlocked (kept in memory)');
  check(errs.length === 0, `private mode: no errors ${errs.join(' | ')}`);
  await ctx.close();
}

// ---- standalone file (file://): English lesson plays from the embedded clips ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(mediaTracker);
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + join(root, 'Little-Phonics-World.html')); await page.waitForFunction(() => window.LPW);
  await page.locator('.lessons-btn').click();
  await page.evaluate(() => window.LPW.lessonSpeed(4));
  await page.locator('.lstop[data-i="0"]').click();
  const want = await expectedSongClips(page, 0);
  await waitPart(page, 'teach', 90000);
  const played = await page.evaluate(() => window.CLIPS.log());
  check(JSON.stringify(played) === JSON.stringify(want) && (await page.evaluate(() => window.__media.errors.length)) === 0, `standalone: English lesson song plays every embedded clip (${played.length}/${want.length})`);
  check(errs.length === 0, `standalone: no console errors ${errs.join(' | ')}`);
  await ctx.close();
}

const bad = httpLog.filter(([, s]) => s >= 400);
check(bad.length === 0, `server: no 4xx/5xx (${bad.slice(0, 3)})`);
server.close();
await browser.close();
console.log(`\nlessons: ${pass} passed, ${fails.length} failed`);
if (fails.length) { console.log(fails.map((f) => ' - ' + f).join('\n')); process.exit(1); }
console.log('ALL LESSON CHECKS PASSED');
