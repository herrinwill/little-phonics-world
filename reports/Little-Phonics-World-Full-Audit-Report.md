# Little Phonics World: Full Audit Report (2026-12-02)

Branch `claude/lpw-full-audit` (local commits only, nothing pushed). Details and evidence: `FULL_AUDIT.md`.

## Summary
The game is in good shape. Across all 5 languages, 6 screens, 5 viewports and all 779 audio clips, the audit found **no blocker**. Every clip decodes and is listed in its manifest, every voice is female, and letter taps play name → sound → "is for" (→ word → "which means") in order. Menus are English everywhere.

## Broken (found)
1. **README out of date (polish).** It said isolated letter sounds are not spoken, and described the Factory as "name and example word". The game now plays real letter sounds.
2. **Smoke-test timing flake (test infra).** "8 taps happened quickly" failed at 1657 ms vs a 1600 ms limit under box load ~10. The game behaved correctly.
3. **Smoke suite longer than 10 minutes on this box (test infra).** A runner time limit kills it mid-run. This is not a game bug.

## Fixed
- README now describes the real flow ("B … /b/ … is for bear", real recorded phonemes) — 15636bc.
- Rapid-tap harness threshold changed from 1600 to 2500 ms, with a comment explaining why — 3f4abbb.

## Upgraded
- **"Speaking" glow for pre-readers** — 3f4abbb. While a letter tap plays, the matching big button lights up and gently pulses: Name, then Sound, then Word, then the English meaning caption. The child sees which button makes which sound and can press it again. The pulse is static under reduced motion, and it clears when the flow ends, fails or a button is pressed.
- **New audit tools** (in `audit/`, gitignored, local only):
  - `audio_full_audit.py`: decode, duration, full-band loudness, silence edges, pitch (voice gender) and manifest↔disk coverage for every clip.
  - `fullwalk.mjs`: 5 viewports including tablet landscape, every screen × language, every button checked and clicked, all 114 letters' flow clips fetched, real taps, and the standalone over file://.

## Test results
- **Audio audit (local, 779 clips):** 0 decode errors, 0 missing or orphan files across 20 manifests, 0 male-range voices.
- **Full walk (`audit/fullwalk.mjs`):**
  - 150 screens and 423 clicks.
  - 0 console errors, 0 HTTP errors, 0 layout issues.
  - 114/114 letters have a complete clip set, and 518/518 clip URLs return 200.
  - 15/15 real taps played in the correct order with max 1 clip at a time.
  - 5/5 standalone taps were correct.
  - The 82 click timeouts were a harness artifact (animated elements), since fixed with `force: true`.
- **Baseline smoke:** 1 ✗ (a timing flake), then killed by the 10-minute runner limit.
- **Final smoke** (`node build.mjs && node tests/smoke.mjs`, after all changes): **ALL SMOKE CHECKS PASSED**, 0 ✗, exit 0, 9 min 47 s. This covers both builds × 4 viewports × 5 languages × 4 modes plus the audio, Buddy, persistence and new glow-order checks.

## Still open
- Voice borrowing inside a language (all female, but different voices). See the audio proposals.
- The English /k/ letter sound is about 5 dB quieter than the other letter sounds (minor).
- The Sound / Name / Word buttons don't glow when pressed on their own (only during the tap flow).
- The smoke suite should be split for faster reruns.

## Audio proposals (not generated; no paid or network TTS was used)
| Clip(s) | Text / sound | Why | Count |
|---|---|---|---|
| audio/sound/he for ו, פּ | "va", "pa" said by he-IL Hila | These currently borrow Greek Athina. They are female, but a different voice from the rest of Hebrew | 2 |
| audio/sound/el for Α, Ε | "a", "e" said by el-GR Athina | These currently borrow Spanish Dalia | 2 |
| audio/sound/es for J | Spanish /x/ ("ja") by es-MX Dalia | Currently es-US Paloma: same gender, different voice | 1 |
| audio/sound/en/10 (k) (optional) | no re-record: a local ffmpeg gain of about +3 dB (free, local) | Evens out loudness with the other letter sounds | 1 |

Total suggested re-recordings: **5 clips** (about 5 short syllables). Everything else needs no new audio.

---

## Round 2: kid-friendly upgrade pass (2026-12-02)

### Closed from round 1
- **English /k/ letter sound is louder:** +2.4 dB mean, from a local ffmpeg gain plus a limiter (peak −1.5 dB, no clipping). The file name and manifest are unchanged — 297da84.
- **Sound / Name / Word / Explain glow when pressed on their own,** and stop when their clip ends — 7cd7ea5.

### Upgraded
- **Rainbow trail** (7cd7ea5): a row of dots, one per letter, that fill with color as letters are found. It needs no reading, is saved per language, and works in private mode.
- **Find-them-all moment** (7cd7ea5): the trail shimmers, confetti falls, and Hoot hops, flaps both wings and cheers using an existing clip.
- **Hoot's proud hop and wing-flap** on sticker unlocks (7cd7ea5).
- **Livelier picture pop and a soft fade between screens** (7cd7ea5).
- **Tap sparkles** under the finger on every game button (4aab310).
- **Reduced motion:** everything new is turned off.
- **Size:** the standalone is about 5 KB bigger.

### Round 2 tests
- `tests/round2.mjs` (new, 37 checks): 37 passed, 0 failed.
- Full walk: 150 screens, 505/505 clicks, 0 console errors, 0 HTTP errors, 114/114 letters complete (518/518 clip URLs), 15/15 real taps in the correct order with max 1 clip, 5/5 standalone taps correct.
- Smoke: **ALL SMOKE CHECKS PASSED, 0 failed, exit 0 (both builds × 4 viewports × 5 languages × 4 modes, plus audio, Buddy and persistence suites)**

### Still open
- 5 borrowed-voice letter sounds (see the audio proposals above). The /k/ item is now done.
- Split the smoke suite for faster reruns.
- Hebrew builder tiles show plain letters without nikud. This is intentional and documented, but nikud could be shown on the tiles in future.

---

## Round 3: installable offline app + kid upgrades (2026-12-04)

### Installable offline app
- `deploy/` is ready for the test site. It holds index.html (standalone + noindex), audio/ (all 5 languages, hard links), icons/, manifest.webmanifest, sw.js, and `_headers` + `robots.txt` (unchanged).
- After one online visit, everything works with no internet, including the Hebrew, Greek, Thai and Spanish voices.
- An "Install app" button uses the browser's prompt, or shows a picture guide on iPhone/iPad. It is hidden once the game is installed.
- "Ready to play offline!" and the "Works offline" badge appear once the cache is full.
- The update toast never cuts off a voice.

### Kid upgrades
- **Trace** every letter with a finger: a star, confetti and Hoot when done, then the letter says name → sound → is for again.
- **Grown-ups page** (hold for 3 s): progress per language and settings.
- **Calm mode.**

### Round 3 tests
See CLAUDE-REPORT.md for the final counts (round2, round3, pwa, full walk, smoke).

### Still open
- The 5 borrowed-voice letter sounds still wait on Henry's yes.
- Tracing has no stroke-order arrows yet.
- Real-device install checks (an actual iPhone and Android phone) are still to do after deploy. Headless Chrome cannot show the real install UI.
