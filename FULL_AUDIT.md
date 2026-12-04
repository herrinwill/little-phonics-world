# Little Phonics World: Full Audit (2026-12-02)

Branch `claude/lpw-full-audit`. Severity: **blocker** (breaks a child's play or a rule), **polish** (noticeable, non-breaking), **nice** (upgrade).
Every finding below has evidence: a command, log or file. Raw outputs are in `audit/full/` (gitignored).

## Inventory
- **Languages (5):** en (26 letters, default), he (22, RTL), el (24), th (21 consonants, syllable tiles), es (21 incl. Ñ).
- **Screens (6 per language):** Home, Letter & Sound Factory, Word Builder Monsters, Listen & Pop Bubbles, Rainbow Sound Stage, Sticker Book.
- **Controls:**
  - Top bar: Home, 5 language pills, star counter, Parent Info toggle.
  - Footer: Phonics Buddy On/Off (Parent Info only), sound credits.
  - Home: 4 mode cards and the Sticker Book button.
  - Letters: 1 card per letter, plus Sound / Name / Word (+ Explain in English for non-English).
  - Builder: tiles (tap or drag) and slots.
  - Bubbles: 3–4 bubbles, replay.
  - Stage: 10 xylophone bars, color swatches, animal board.
  - Hoot (tap for a giggle).
- **Audio:** 779 MP3s across 20 manifests.

| Folder | Clips | Voice (manifest / credits) |
|---|---|---|
| en | 119 | en-US Ava |
| he / el / th / es | 72 / 72 / 91 / 87 | Hila / Athina / Premwadee / Dalia |
| sound/en | 26 | Open Letter Sounds (CC0), female |
| sound/he, el, th, es | 22 / 24 / 21 / 21 | Edge female voices (see "voice borrowing" below) |
| explain/he, el, th, es | 88 total | en-US Ava |
| means/he, el, th, es | 88 total | en-US Ava |
| for/en + is-for | 27 | en-US Ava |
| buddy | 21 | en-US Ava |

## WORKS (verified)
- **Audio files are all sound.** `python3 -I audit/audio_full_audit.py` decoded all 779 clips with 0 errors.
  - No clip is under 0.25 s.
  - No leading silence over 0.35 s and no trailing silence over 0.8 s.
- **Manifests match the disk exactly.** All 20 manifests have 0 missing files, 0 orphans and 0 duplicate file references.
- **One voice gender (female) in every language and every clip type.** The rough per-clip median F0 (pitch) is female in every folder (audit/full/audio_full_audit.json):
  - buddy: 250 Hz
  - en: 211
  - he: 201
  - el: 229
  - es: 201
  - th: 168
  - explain/*: about 205
  - means/*: 216
  - for/en: 191
  - sound/*: 163–255

  No folder shows a male-range voice. The 5 clips that came out between 144 and 150 Hz are all Thai, low/falling-tone syllables in the same Premwadee voice (sound/th/01, 18, 19; th/004, 087). Pitch is in range, so this is not a second speaker.
- **Loudness is consistent.** At full bandwidth, speech sits at about −17.5 dB mean and letter sounds at about −21 dB (sound/en ranges from −26 to −20).
  - Note: an earlier 16 kHz measurement wrongly suggested /s/, /x/ and /f/ were 10 dB too quiet. The full-band re-check showed this was a measurement artifact (sibilant energy sits above 8 kHz), so no audio was changed. The audit script now measures loudness at 44.1 kHz.
- **The letter-tap flow is in the right order:** NAME → SOUND → "is for <word>" in en, and NAME → SOUND → "is for" → native WORD → "which means <English>" in the others.
  - Verified per language by `tests/smoke.mjs` (CLIPS log order, max 1 clip, no device voice).
  - Verified for every letter (114) by `audit/fullwalk.mjs` (all clips resolve and fetch 200, "is for"/"means" texts match the word/meaning). See the walk results below.
- **Menus and instructions are English in every language.** Smoke checks the instruction lines and button labels (Sound / Name / Word / Explain in English) per language.
- **Thai Word Builder:** every tile in all 9 Thai words is a whole syllable. No tile starts with a combining vowel or tone mark, the tiles join back into the word, and every `say` syllable has a recorded clip (node data check).
- **RTL (Hebrew):** dir=rtl on the greeting, cards, word and slots; the first builder slot is right-most (smoke).
- **Already covered by smoke:**
  - Sticker Book: 20 stickers that unlock as you play.
  - localStorage persistence across reload; works when localStorage throws (private mode); bad/legacy saves are sanitised.
  - Parent Info: transliteration, IPA, full credits.
  - Hoot on/off, saved across reload.
  - The standalone over file:// (embedded en clips, other languages from the site).
  - The good-try line was re-recorded as "Good try! Let's try again!" (the old "try another one" mismatch is resolved).
- **Accessibility basics:**
  - Toggles have aria-pressed; there is a focus-visible outline and aria-live regions.
  - touch-action: manipulation; prefers-reduced-motion is respected.
  - Tap targets are at least 64 px (smoke).

## BROKEN
| # | Severity | Finding | Evidence | Status |
|---|---|---|---|---|
| B1 | polish (docs) | README contradicted the game: "Isolated letter sounds … are not spoken", and the Factory/English rows said "name and an example word", although taps now play real letter sounds | README.md lines 20, 32, 42 at a295901 | **Fixed** in 15636bc |
| B2 | polish (test infra) | `tests/smoke.mjs` failed "standalone: 8 taps happened quickly (1657 ms)". This is a harness-speed check (threshold 1600 ms) that flakes under box load ~10; the game behaved correctly (max 1 clip, ended on the last letter) | audit/full/smoke-baseline.log | **Fixed** (threshold 2500 ms, commented) in 3f4abbb |
| B3 | polish (test infra) | The full smoke suite needs more than 10 minutes on this busy box, so a 10-minute runner limit kills it mid-`buddySuite` ("Target page … closed"). Not a game bug | audit/full/smoke-baseline.log | Noted: run with a longer timeout |

No blocker was found: no missing or broken clip, no 404, no console error, no order violation in the paths walked. (Walk results below.)

## UPGRADEABLE
| # | Severity | Item | Evidence / reason | Status |
|---|---|---|---|---|
| U1 | nice | Visual cue: during the letter-tap flow the Name / Sound / Word button (and the English meaning) glows while its part is speaking, so a pre-reader links sound to button | New; `tests/smoke.mjs` checks the glow order per language | **Done** in 3f4abbb |
| U2 | nice | Per-language voice borrowing: all female, but not one single voice per language. Hebrew ו and פּ sounds use Greek Athina; Greek Α and Ε use Spanish Dalia; Spanish J uses es-US Paloma (not es-MX Dalia) | audio/sound/CREDITS.md | Open. Audio proposal (re-record with the language's own voice when a voice can say it) |
| U3 | nice | English letter-sound loudness spread of about 6 dB (/k/ ≈ −26 dB vs others ≈ −21 dB full band) | full-band volumedetect | Open, minor; optional local ffmpeg gain |
| U4 | nice | The Sound / Name / Word buttons glow during the tap flow but not when pressed on their own | code read (playName/playWord go through C.say without an onStart hook) | Open |
| U5 | nice | The smoke suite is slow (>10 min under load). Split it into suites (layout / audio / buddy) for faster reruns | B3 | Open |

## Walk results (audit/fullwalk.mjs, 7 min 23 s, log audit/full/fullwalk.log)
- **Coverage:** 150 screens (5 viewports × 5 languages × 6 screens), 423 real button clicks.
  - Viewports: phone 390×844, phone landscape 844×390, tablet 820×1180, tablet landscape 1180×820, desktop 1280×800.
  - The full click-through ran on phone and tablet landscape; screenshots are in audit/full/*.png.
- **Errors and requests:** 0 console/page errors and 0 HTTP responses ≥ 400.
- **Layout:** 0 layout issues on any screen at any viewport: no horizontal overflow, no off-screen, covered, unlabelled or under-44 px buttons.
- **All 114 letters (en 26, he 22, el 24, th 21, es 21):** every name, sound, "is for", word, "which means" and explain clip resolves, and all 518 distinct clip URLs fetch with HTTP 200. Every English "is for" text matches its word.
  - The one text difference is intentional kid-friendly phrasing, not a bug: Spanish Ñ means "which means a big bird called a rhea" vs the data meaning "rhea (big bird)".
- **Real taps (first / middle / last letter per language, 15 taps):** every one played exactly name → sound → is-for (→ word → means), with max 1 clip at a time and no media errors.
  - Example: `he/001.mp3 > sound/he/00.mp3 > for/is-for.mp3 > he/002.mp3 > means/he/00.mp3`.
  - The full flow takes about 3 s in en and about 5–6 s in other languages.
- **Standalone over file:// (phone):** a letter tap in each of the 5 languages played the full correct sequence, with no errors.
- **Harness note:** 82 "click timeout" lines are a walker artifact, not a game bug. Builder tiles and bubbles animate forever (bob/float), so Playwright's stability wait never settles; `tests/smoke.mjs` taps them with `force: true` and completes words and pops bubbles normally.

---

# Round 2: kid-friendly upgrade pass (2026-12-02)

## Open items closed
| # | Item | Change | Evidence |
|---|---|---|---|
| U3 | English /k/ letter sound quiet | `audio/sound/en/10.mp3`: local ffmpeg `volume=3.5dB` + limiter. Mean −26.0 → −23.6 dB (+2.4 dB), peak −1.5 dB (no clipping). Same file name and manifest; original kept at audit/full/orig-r2/10.mp3 | volumedetect before/after; tests/round2.mjs "/k/ clip loads" |
| U4 | Buttons glow only during the tap flow | Sound / Name / Word / Explain pressed on their own glow while their clip plays, then stop (also when Hoot starts) | tests/round2.mjs (3 glow checks + "second press moves the glow") |

## New upgrades (ages 4+)
- **Rainbow trail of found letters** (Letter & Sound Factory).
  - One dot per letter in the current language, which fills in that letter's rainbow color once found.
  - It is picture-only; the aria-label "Letters found: N of M" is there for parents and screen readers.
  - Progress is saved in the existing `prog[lang].letters`, so it persists across reloads and works in private mode.
- **Find-them-all celebration.** When the last letter is found, the trail shimmers, 70 confetti pieces fall, and Hoot does a proud hop and wing-flap, then says an existing sticker-group line.
- **Hoot "proud" reaction:** a hop plus both wings flapping, used for sticker unlocks and completions. It reuses the existing 21 lines and existing no-repeat `pick()`; Hoot never scolds, and it respects Buddy On/Off.
- **Tap feedback:** a 5-star burst under the finger on every game button.
- **Livelier spotlight picture pop** (spin-bounce) and a **soft opacity fade** between screens.
  - The fade is opacity-only on purpose: a transform would break the fixed sticker toast.
- **Reduced motion:** every new animation is disabled, and the tap sparkles are suppressed (tested).
- **Size:** the standalone grew by about 5 KB (well under the +300 KB budget).

## Round 2 harness note
- My round 1 edit that added `force: true` to `audit/fullwalk.mjs` accidentally commented out its `.catch()`, so the round 2 walk crashed on a forced click on an off-screen card. That was a harness bug, not a game bug, and it is now fixed: scroll into view first, then click. The round 1 walk ran before that edit, so its results stand.

---

# Round 3: installable offline app (PWA) + kid upgrades (2026-12-04)

## Verified before changes
- **Staged site** (`/workspace/game-links/sites/lpw`, read only):
  - `index.html` is a standalone build with `<meta name="robots" content="noindex, nofollow">` inserted at the top of `<head>`. It is an older build (09:51, from before 93ffd4b).
  - `_headers` sets `X-Robots-Tag: noindex, nofollow, noarchive`, `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`.
  - `robots.txt` is `Disallow: /`.
  - Its `audio/` file list is identical to the repo's.
- **The standalone over http(s) already loads the he/el/th/es clips from `./audio/`** (same origin), not from the GitHub site. So a service-worker cache makes every language work offline.

## Added
- **`deploy/` staging folder** (built by `node build.mjs`, gitignored):
  - index.html: the standalone + noindex meta + manifest/apple tags + `window.LPW_PWA`.
  - audio/: 799 files, hard-linked, so no extra disk.
  - icons/ (5 PNGs), manifest.webmanifest and sw.js.
  - `_headers` and `robots.txt` copied byte-for-byte from the staged site.
- **sw.js:**
  - Precaches all 806 files (12.5 MB) into `lpw-<content hash>`.
  - On activate it deletes old `lpw-` caches. An update waits for the page's SKIP_WAITING.
  - Cache-first, with navigation falling back to index.html.
  - Range requests get a 206 sliced from the cached full file.
- **In-game PWA layer (src/pwa.js)**, active only in deploy/ over http(s):
  - Offline progress, then "Ready to play offline!" and a "Works offline" badge.
  - "Install app" button: the browser prompt, or a 3-step picture guide on iPhone/iPad. Hidden when installed.
  - Update toast; the switch waits until no voice is playing.
- **Kid upgrades:**
  - Letter **tracing** (all 5 languages): on success, a star, confetti, a Hoot cheer and the name → sound → is-for replay.
  - **Grown-ups page** behind a hold-3-seconds gate: progress per language plus settings.
  - **Calm mode:** counts as reduced motion, with softer SFX.

## Environment note
- `/workspace/crypto-monster-rpg/node_modules` (the old Playwright location) is gone from the shared box; I didn't touch it. The tests now use Playwright 1.65.1 from `/workspace/crypto-bros-3d/node_modules`.
