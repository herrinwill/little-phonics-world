# Little Phonics World — progress note (updated Dec 4, 2026, 4:55 PM ET)

Branch claude/lpw-full-audit (local commits only, nothing pushed/merged).

DONE
1. Installable offline app: f4c9edc (manifest, service worker, icons, deploy/), 53d33df (tests/pwa.mjs), 0f5247b (fix: Pages 308 /index.html -> / made offline reload fail on the live link), ed75c91 (tests mimic the 308 + tests/live-offline.mjs).
   Deployed to lpw-test-9xqw3j (latest deployment https://11ae8b10.lpw-test-9xqw3j.pages.dev). Live checks: /, /manifest.webmanifest, /sw.js, icons = 200; X-Robots-Tag noindex kept; live-offline.mjs 18/18 (806 files cached, 0 installability errors, offline reload 200 from SW, letter flow in all 5 languages from cache).
2. Upgrades: 52d7cd2 (letter tracing, Grown-ups page behind hold-3-seconds gate, Calm mode).
3. PDF: reports/Little-Phonics-World-Install-and-Upgrade-Report.pdf (4 pages, refreshed with the live offline result).

TESTS: pwa 65/65, round3 48/48, round2 37/37, full walk 150 screens/515 clicks/0 errors, smoke ALL PASSED (before the sw-only fix; smoke does not load sw.js), live 18/18.

DEPLOY HOW-TO: node build.mjs -> copy deploy/. into /workspace/game-links/sites/lpw (keep audio/sound/approved.json + CREDITS.md) -> wrangler pages deploy /workspace/game-links/sites/lpw --project-name lpw-test-9xqw3j --branch main (set WRANGLER_CACHE_DIR to a writable dir). Pre-PWA backup: /workspace/lpw-pwa-run/sites-lpw-backup-before-pwa.

HENRY ONLY: try the install on his real iPhone/Android/PC; yes/no on the 5 borrowed-voice re-records.

## Update Dec 4, 2026, ~7:40 PM ET (Henry: "yes to everything else move forward")
- 5 borrowed letter sounds replaced (42878a4). Edge voices could only say the letter NAMES on their own (checked by speech recognition), and ElevenLabs would have added yet another voice. So each sound was cut from the same language's own voice saying a real word: Hebrew ו "va" (וָרֹד) + פּ "pa" (פָּרָה), Hila; Greek Α "a" (αστέρι) + Ε "e" (ένα), Athina; Spanish J "ja" (pájaro), Dalia. Loudness matched. ElevenLabs credits used: 0. Old clips: /workspace/lpw-rerecord/old/.
- Tests after: pwa 65/65, round3 48/48, round2 37/37, smoke ALL PASSED (9 min), full walk 150 screens / 517 clicks / 0 console or HTTP errors / 114 letters (1 wording note: Spanish Ñ "which means a big bird called a rhea" vs caption "rhea (big bird)", unchanged by this work), live-offline 18/18.
- Redeployed lpw-test-9xqw3j (https://c9453717.lpw-test-9xqw3j.pages.dev): 200, noindex header + meta, new clips and sw.js live.

## LESSONS round — Dec 7, 2026 (branch claude/lessons, local commits only)
Henry: "little phonics needs lessons too schoolhouse rock style" (style only; everything original).
- 7298342 core engine + song + learn/quiz/stars/practice: src/lessons-data.js (9 en / 7 he / 8 el / 7 th / 7 es lessons, every letter once),
  src/lesson-song.js (WebAudio funk/disco/shuffle jingle, recorded clips on the beat, ducking, karaoke clock), src/lesson-art.js (Boomer the
  boombox + letter pals with bright afro-style hair + platform shoes, sunburst), src/mode-lessons.js, src/style5.css; save: ST.lessons/lessonsAll.
- a1c747e tests/lessons.mjs (342/342) + offline lessons in tests/pwa.mjs (80/80); celebration layout fix.
- NEXT: run round3, round2, fullwalk (now includes Lessons), smoke (nohup); README/CLAUDE-REPORT; PDF reports/Little-Phonics-World-Lessons-Report.pdf.
- a20d24e fix: delayed lesson steps only run while that lesson is on screen (full walk found a phone pageerror); regression test.
- FINAL TESTS (Dec 7): lessons 344/344, pwa 80/80 (incl. offline lessons x5 languages), round3 48/48, round2 37/37,
  full walk 175 screens / 576 clicks / 0 console + 0 HTTP errors (1 old Spanish Ñ wording note), smoke ALL PASSED
  (first run: 1 rapid-tap timing miss while another project's smoke test loaded the box to ~31; the rerun passed).
- DONE: README Lessons section, CLAUDE-REPORT Lessons round, reports/Little-Phonics-World-Lessons-Report.pdf (4 pages, source lessons-pdf-src.html).
- OPEN: real-device listen (song vs voice volume); deploy (orchestrator); ideas: words-only sing-along, mixed review songs, number/color lessons.
