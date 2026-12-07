// Shared Lessons helpers (tests/lessons.mjs + tests/pwa.mjs offline check).

/** Clip keys lesson i's song should play, in order (name -> sound -> "is for" (-> word -> "which means")) per letter. */
export async function expectedSongClips(page, i = 0) {
  return page.evaluate((i) => {
    const D = window.LPWCore.D(), L = window.LPW_LESSONS[D.code][i], out = [];
    L.letters.forEach((x) => {
      const e = window.LPWLetters.entries(D, x);
      const seq = D.code === 'en' ? [e.name, e.sound || e.name, e.forClip || e.word] : [e.name, e.sound || e.name, e.isFor, e.word, e.means];
      seq.forEach((c) => { if (c) out.push(c.key); });
    });
    return out;
  }, i);
}

/** Expected letter-tap flow for a lesson letter (same as the Letter Factory). */
export async function expectedTap(page, i, k) {
  return page.evaluate(({ i, k }) => {
    const D = window.LPWCore.D(), x = window.LPW_LESSONS[D.code][i].letters[k], e = window.LPWLetters.entries(D, x);
    return (D.code === 'en' ? [e.name, e.sound, e.forClip] : [e.name, e.sound, e.isFor, e.word, e.means]).filter(Boolean).map((c) => c.key);
  }, { i, k });
}

export const lstate = (page) => page.evaluate(() => window.LPW.lessonState());
export const waitPart = (page, part, timeout = 60000) =>
  page.waitForFunction((p) => (window.LPW.lessonState() || {}).part === p, part, { timeout }).then(() => true).catch(() => false);

/** Answer every quiz question (optionally one wrong tap on the first question). Returns the answers log. */
export async function playQuiz(page, { wrongFirst = false } = {}) {
  let guard = 0;
  while ((await lstate(page)).part === 'quiz' && guard++ < 12) {
    const s = await lstate(page);
    if (wrongFirst && s.quiz.qi === 0 && s.quiz.mistakes === 0) {
      await page.locator('#qopts .qopt[data-right="0"]').first().click();
      await page.waitForTimeout(150);
    }
    await page.locator('#qopts .qopt[data-right="1"]').click();
    await page.waitForFunction((qi) => { const t = window.LPW.lessonState(); return t.part !== 'quiz' || t.quiz.qi > qi; }, s.quiz.qi, { timeout: 30000 }).catch(() => {});
  }
  return lstate(page);
}
