# LESSONS-STATE (orchestrator state file) — updated Dec 7, 2026, 8:15 AM ET

Brief: /workspace/lpw-lessons-run/BRIEF.md. Branch claude/lessons (from claude/lpw-full-audit @ eea37fe). Never merge; PR #1 stays as is.
Claude session: id in /workspace/lpw-lessons-run/session-id.txt, log claude-out-1.log. Do NOT relaunch while alive (pgrep -f "session-id <id>").

## Milestones
- [x] 7298342 core engine + song (path per language, stars/unlock, WebAudio jingle + recorded clips, karaoke, original SVG band "Boomer the boombox")
- [x] a1c747e tests/lessons.mjs (5 langs x desktop/phone) + offline lessons in tests/pwa.mjs
- [x] a1f5709 README, progress note, PDF source draft
- [x] a20d24e fix: delayed steps only run while lesson on screen (found by full walk)
- [x] final tests by Claude: lessons 344/344, pwa 80/80, round3 48/48, round2 37/37, full walk 175 screens/576 clicks/0 errors, smoke all passed (2nd run; 1st failed a load-sensitive quick-tap timing check while another project loaded the box)
- [x] PDF reports/Little-Phonics-World-Lessons-Report.pdf (095c9ff)
- [x] pushed claude/lessons; PR #2 https://github.com/herrinwill/little-phonics-world/pull/2 (base claude/lpw-full-audit; not merged)
- [x] DEPLOYED 8:08 AM (https://fba41701.lpw-test-9xqw3j.pages.dev); live: 200, noindex header+meta, index matches build; tests/live-offline.mjs 18/18; tests/live-lessons.mjs 12/12 (lesson 1 song offline in all 5 languages). Backup of previous site: /workspace/lpw-lessons-run/sites-lpw-backup-before-lessons. How: deploy (node build.mjs -> copy deploy/. to /workspace/game-links/sites/lpw keeping audio/sound/approved.json + CREDITS.md -> wrangler pages deploy with WRANGLER_CACHE_DIR=/workspace/lpw-pwa-run/wrcache) and verify live (200, noindex, tests/live-offline.mjs)
- [x] status Page updated 8:20 AM (Dec 7 row, PR 2 card, lesson screenshot): https://cursor.com/canvas/store-de0409a5-0654-4631-a173-203e4ec7552e/c90de1ea-6eab-491f-8b96-b265dd55e5c6 (other store; EditCanvas may not reach it)
- [x] final report sent
