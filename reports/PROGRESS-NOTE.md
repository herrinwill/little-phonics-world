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
