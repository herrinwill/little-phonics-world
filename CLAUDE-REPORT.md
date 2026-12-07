# CLAUDE-REPORT: Little Phonics World, branch `claude/lessons`

## Lessons round (2026-12-07): "little phonics needs lessons too schoolhouse rock style". Status: **DONE** (open items below)

Everything is original (tunes, lyrics, characters). Only the general 70s cartoon-musical style is borrowed. No new audio files, TTS or network audio: the music is made live with Web Audio, and the voices are the game's existing clips.

### Commits (local only, on top of eea37fe)
- `7298342` Core engine + song + learn/quiz/stars/practice: src/lessons-data.js, lesson-song.js, lesson-art.js, mode-lessons.js, style5.css; save fields `lessons` / `lessonsAll`; Hoot waits for songs; home Lessons card; Grown-ups "Unlock all lessons" + lessons line
- `a1c747e` tests/lessons.mjs + offline lessons in tests/pwa.mjs; celebration layout fix
- `a1f5709` README Lessons section, progress note, PDF source
- `a20d24e` Fix: delayed lesson steps only run while that lesson is still on screen (the full walk found a phone pageerror); regression test
- final: CLAUDE-REPORT, PDF

### What was built
- **38 lessons**: en 9 (short vowels A E · I O U, then consonants in threes), he 7, el 8, th 7, es 7. Every letter is in exactly one lesson (tested).
- **Path**: a winding road of bubbles with 0-3 stars; the next lesson unlocks after the previous one; the Grown-ups page can unlock all.
- **Song**: funk / disco / boogie-shuffle grooves that rotate, with a different key per lesson. Synth lead + bass + chord stabs + drums. The recorded name -> sound -> "is for" (-> word -> "which means") clips play on the beat, one at a time; the music ducks under them. Karaoke shows words one by one with a bouncing ball. Boomer the boombox and the letter pals dance on a sunburst stage. Replay and Skip buttons.
- **Learn**: tap a card to hear the same flow as the Letter Factory. **Quiz**: 3-5 picture-first questions (sound -> letter, word -> first letter, letter -> picture); wrong taps only giggle; a hint glows after 2 wrong tries. **Stars**: 3 / 2 / 1 by mistakes, saved per lesson per language (also in private mode) and added to the Star Jar. **Practice this** = Letter Factory with just the lesson's letters (+ "Show all letters").
- Calm mode: 0.8x tempo, softer and darker mix, no drums except a soft kick and hat, nothing bounces. Reduced motion: no bouncing. Buddy off is respected. Leaving the screen stops the music and voice.
- Standalone file growth: +68 KB (3.16 MB -> 3.23 MB). The deploy/ precache list is unchanged (806 files; no new assets).

### Test results (sequential, Playwright from /workspace/crypto-bros-3d/node_modules)
- tests/lessons.mjs: **344 passed, 0 failed** (5 languages x desktop 1280x800 + phone 390x844; calm, buddy on/off, private mode, standalone file://, leaving mid-lesson)
- tests/pwa.mjs: **80 passed, 0 failed** (was 65; +15 offline lesson checks: every language's lesson 1 song plays all its clips from the cache, in order, and the quiz saves its stars)
- tests/round3.mjs: **48 passed, 0 failed**; tests/round2.mjs: **37 passed, 0 failed**
- Full walk (now with the Lessons screen): **175 screens, 576 clicks, 0 console errors, 0 HTTP errors**, 114/114 letters, 518/518 clip URLs. 1 old wording note (Spanish Ñ "a big bird called a rhea" vs the caption "rhea (big bird)"), unchanged.
- tests/smoke.mjs: **ALL SMOKE CHECKS PASSED**, exit 0. The first run failed one rapid-tap timing check (8 taps took 3020 ms against the 2500 ms limit) while another project's smoke test ran on the shared box (load ~31). The rerun on a quieter box took 343 ms and passed everything.

### Screenshots
screenshots/lesson-song-<en|he|el|th|es>.png (desktop) and -phone.png, lesson-quiz-en(.png|-phone.png), lesson-path-en(-phone), lesson-done-en(-phone), lesson-song-calm.png

### Still open
- Real-device listen: is the song's volume balanced against the voice on phone speakers?
- Deploy is up to the orchestrator (nothing pushed).
- Ideas: a words-only sing-along, review songs that mix lessons, and lessons for numbers and colors.

---

# CLAUDE-REPORT: Little Phonics World, branch `claude/lpw-full-audit`

## Round 3 (2026-12-04): installable offline app + kid upgrades. Status: **DONE**

### Commits (local only, after 93ffd4b, which is kept)
- `f4c9edc` Installable offline app (PWA): manifest, service worker, icons, deploy/ staging folder
- `53d33df` tests/pwa.mjs: offline + installability + install button + iPhone guide + update flow (65 checks)
- `52d7cd2` Kid upgrades: letter tracing, Grown-ups page behind a hold-3-seconds gate, Calm mode (+ tests/round3.mjs)
- `5480479` Round 3 docs (README, FULL_AUDIT, report, PDF source)
- final: PDF + this report

### Test results (sequential, Playwright 1.65.1 from /workspace/crypto-bros-3d/node_modules; the old crypto-monster-rpg node_modules is gone)
- tests/round2.mjs: **37 passed, 0 failed**
- tests/round3.mjs: **48 passed, 0 failed**
- tests/pwa.mjs: **65 passed, 0 failed**. This includes a full offline playthrough of all 5 languages x every mode from the cache, 0 failed/external requests, and 0 installability errors in a real Chrome profile.
- Full walk: 150 screens, **515 clicks**, 0 console errors, 0 HTTP errors, 114/114 letters (518/518 clip URLs return 200), 15/15 taps in order
- tests/smoke.mjs: **ALL SMOKE CHECKS PASSED**, 0 failed, exit 0

### Staging folder for deploy: /workspace/little-phonics-world/deploy/
index.html (standalone + noindex meta + manifest/apple tags), audio/ (799 files: en, he, el, th, es, buddy, sound, explain, for, means; hard links, no extra disk), icons/ (icon-192, icon-512, icon-maskable-512, apple-touch-icon 180, favicon-32), manifest.webmanifest, sw.js (precaches all 806 files, 12.5 MB), _headers + robots.txt (byte-identical to /workspace/game-links/sites/lpw). Rebuild it with `node build.mjs`.

### Still open
- Real-device install check (iPhone Safari, Android Chrome) after deploy.
- The 5 borrowed-voice letter sounds (waiting on Henry's yes).
- Tracing stroke-order arrows (idea).

---

# CLAUDE-REPORT: full audit + upgrade (2026-12-02), branch `claude/lpw-full-audit`

Status: **DONE** (open items are listed below).

Local commits only (no push/merge/PR). Audit: `FULL_AUDIT.md`. Report: `reports/Little-Phonics-World-Full-Audit-Report.md`.

## Commits
- `15636bc` README: describe the current letter flow (name, real sound, is for)
- `3f4abbb` Letter tap: Name / Sound / Word buttons (and the English meaning) glow in step with the voice; smoke test for it; rapid-tap harness threshold 1600 → 2500 ms
- `96bd034`, `fb211ce`, + final: FULL_AUDIT.md, the report, this file

## Round 2 commits
- `297da84` Audio: English /k/ letter sound +2.4 dB mean (local ffmpeg gain + limiter)
- `7cd7ea5` Kid upgrades: rainbow trail of found letters, own-button glow, Hoot proud flap, softer screens (+ tests/round2.mjs)
- `4aab310` Tap feedback: star burst under the finger
- `f15a285` Round 2 docs; final commit adds the PDF + smoke results

## Round 2 test results
- tests/round2.mjs: **37 passed, 0 failed**
- Full walk: 150 screens, **505/505 clicks**, 0 console errors, 0 HTTP errors, 114/114 letters, 15/15 taps, 5/5 standalone
- Smoke: **ALL SMOKE CHECKS PASSED, 0 failed, exit 0 (both builds × 4 viewports × 5 languages × 4 modes, plus audio, Buddy and persistence suites)**

## Top changes (round 1)
1. No blockers found. All 779 clips decode, manifests match the disk exactly, every voice is female (pitch check), and the letter-tap order is correct.
2. New "speaking" glow on the letter spotlight buttons during the tap flow (tested per language).
3. README corrected. A load-sensitive smoke timing check was de-flaked.
4. New local audit tools: `audit/audio_full_audit.py`, `audit/fullwalk.mjs` (gitignored folder).

## Test results
- Baseline smoke (before changes): 1 ✗ ("8 taps happened quickly", 1657 ms, a load flake). The run was then killed by the 10-minute runner limit (log: audit/full/smoke-baseline.log).
- Full walk: 150 screens, 423 clicks, 0 console errors, 0 HTTP errors, 0 layout issues; 114/114 letters have complete clips (518/518 URLs return 200); 15/15 real taps and 5/5 standalone taps in the correct order with max 1 clip.
- **Final smoke (after all changes): ALL SMOKE CHECKS PASSED, 0 ✗, exit 0 (9 min 47 s)**. Log: audit/full/smoke-after.log

## Still open
See the "Still open" and "Audio proposals" sections of the report (5 proposed re-recordings, none generated).

## Resume
`NODE_PATH=/workspace/crypto-monster-rpg/node_modules node audit/fullwalk.mjs` (writes audit/full/fullwalk.log/json), then `node tests/smoke.mjs` with a timeout of at least 30 min.

## Round 3 follow-up (orchestrator, 2026-12-04)
- Live-link bug found after the first deploy: Cloudflare Pages answers /index.html with a 308 redirect to /, so the precached page was flagged "redirected" and Chrome refused it for an offline reload (net::ERR_FAILED). Fix in src/sw.js (store/serve a clean copy) + manifest start_url "./" (0f5247b).
- tests/pwa.mjs server now mimics that 308; new tests/live-offline.mjs checks the deployed link (18/18 passed on https://lpw-test-9xqw3j.pages.dev/: 806 files cached, 0 installability errors, offline reload 200 from the service worker, letter flow in all 5 languages from the cache, stars kept, 0 errors).
- After the fix: pwa 65/65, round3 48/48, round2 37/37.
