# Little Phonics World 🌈

A joyful, picture-first phonics and early-language game for little learners (ages 4+), made for a child who **can't read yet** to play with a grown-up reading along.

It has **zero external dependencies**: no CDNs, web fonts or third-party requests. All pictures are inline SVG and sound effects are synthesised with the Web Audio API. **Each letter card has big Sound, Name and Word buttons** (plus **Explain in English** for Hebrew, Greek, Thai and Spanish); tapping a letter card says its name, then its sound, then its word, with a short pause between each: in English "B … /b/ … is for bear"; in Hebrew, Greek, Thai and Spanish the name and sound in that language, then "is for" (in English), the native word, and "which means house" (in English). Tapping another letter or any button stops it at once. Sound credits are in the footer and Parent Info. **All 5 languages now have natural, pre-recorded native voices**: English (119 clips in `audio/en/`), Hebrew, Greek, Thai and Spanish (native neural voices in `audio/he/`, `audio/el/`, `audio/th/`, `audio/es/`).

## How to play

- **Online:** open the GitHub Pages URL for this repository. It serves `index.html`, which loads every voice clip from `./audio/<language>/`.
- **Offline / to share:** double-click `Little-Phonics-World.html`. It is a single file (about 3.0 MB) with every English voice clip (plus Hoot's lines and the English "is for …" clips) embedded, so it works from `file://` with no internet and needs no other files. The Hebrew, Greek, Thai and Spanish voices are streamed from this game's website when you are online. Offline, those languages quietly fall back to the device voice or the sound-out badge.

Tap the big picture buttons. Nothing has to be read, there are no timers and no lives, and a wrong tap only makes a giggle.

## Install it like an app (works with no internet)

The private test site build (`deploy/`, made by `node build.mjs`) is an installable app (PWA). Open it online once and it saves **every** file, including all 5 languages' voices (806 files, 12.5 MB). After that it plays with no internet at all. The home screen shows **"Works offline"** when it's ready.

- **iPhone / iPad (Safari):** tap the **Install app** button for a picture guide, or tap **Share**, then **Add to Home Screen**, then **Add**.
- **Android (Chrome):** tap **Install app**, or open the ⋮ menu and choose **Install app** / **Add to Home screen**.
- **Windows / Mac (Chrome or Edge):** tap **Install app**, or click the install icon in the address bar.

When a new version is ready, a small "New version ready — tap to update" note appears. It only switches once no voice is playing.

**Grown-ups page:** on the home screen, press and **hold** "Grown-ups" for 3 seconds. It shows progress per language and has the settings: **Calm mode** (fewer animations, softer sounds), Phonics Buddy and Parent Info. **Trace:** every letter has a Trace button for tracing the letter with a finger.

## Five languages (American English is the default)

The game starts in **American English** for every new visitor, and English is the first language button. Saved progress carries over between visits; if a saved language is missing or invalid, the game falls back to English.

| | Language | Letters | Highlights |
|---|---|---|---|
| Aa | **English (American)** | all 26 letters A–Z | Classic phonics with short-vowel sounds: A apple, B bear, C cat … X fox, Y yo-yo, Z zebra. Each letter says its name, its real sound, then its word in a natural voice ("B … /b/ … is for bear") |
| א | **Hebrew (עברית)** | all 22 letters | Words with full nikud (אַרְיֵה, בַּיִת, גָּמָל, דָּג…), right-to-left text, final letters (ף ץ) handled |
| Α | **Greek (Ελληνικά)** | all 24 letters | Monotonic accents (αστέρι, βάρκα, γάτα, δέντρο…), final sigma ς |
| ก | **Thai (ภาษาไทย)** | 21 classic consonants | The traditional ก ไก่, ข ไข่, ค ควาย… rhyme, Thai digits ๑–๑๐ |
| Ñ | **Spanish (Español)** | 21 letters incl. Ñ | Syllable sound-out (ma-má, ga-to, pe-rro) |

Each language also has word-builder words, numbers 1–10, 7 colors and 8 animals. English Word Builder uses short CVC words (cat, dog, sun, pig, hat, bus, fox, mom, dad, frog). Each tile says its letter, and the finished word is spelled and then spoken ("C, A, T... Cat!").

**English meanings everywhere:** in Hebrew, Greek, Thai and Spanish, every spotlight word, builder word, bubble, number, color and animal shows a small, always-visible English caption (e.g. "= cat"). An American child and parent always know what the word means.

## Lessons (sing, learn, quiz) 🎵

The big **Lessons** card on the home screen opens a winding road of lesson bubbles for the current language. Each bubble shows its letters and 0–3 stars. Lesson 1 is open; finishing a lesson unlocks the next one. Grown-ups can open every lesson with **Unlock all lessons** on the Grown-ups page.

| Language | Lessons | Letters per lesson |
|---|---|---|
| English | 9 | A E · I O U (short vowels) · B C D · F G H · J K L · M N P · Q R S · T V W · X Y Z |
| Hebrew | 7 | 3 letters each in alphabet order (the last lesson has ק ר שׁ ת) |
| Greek | 8 | 3 letters each, Α to Ω |
| Thai | 7 | 3 consonants each, ก to อ |
| Spanish | 7 | 3 letters each, A to Z (Ñ included) |

Every letter of every language is in exactly one lesson. A lesson has three parts:

1. **Song** (about 25–45 seconds): an original, bouncy 70s-style jingle (synth melody, funky bass, chord stabs and drums, all made live with Web Audio, no music files). The game's own recorded clips drop in on the beat: the letter's name, its real sound, "is for …" (and in other languages the native word and "which means …"). The lyrics are shown karaoke-style, word by word, with a bouncing ball. Boomer the singing boombox and the letter pals (round letter friends with big fluffy hair and platform shoes) dance on a sunburst stage. The music gets quieter whenever a voice clip plays. **Replay** and **Skip** buttons.
2. **Learn**: one card per letter with its picture and word (plus the English meaning). Tapping a card plays the same flow as the Letter Factory: name, then sound, then "is for …" (then "which means …").
3. **Quiz**: 3–5 picture-first questions: hear a sound and pick the letter, hear a word and pick its first letter, or pick the picture that starts with a letter. The big **Hear it** button replays the question. A wrong tap only giggles and wiggles. After two wrong tries the right answer glows.

Then come the stars (3 with no mistakes, 2 with one or two, 1 otherwise). They are saved per lesson and per language on the device, and private mode works too. The stars also go into the Star Jar. Hoot cheers with his own recorded lines, but he never talks during a song. **Practice this** opens the Letter Factory with just that lesson's letters, and a **Show all letters** button brings the rest back. **Next lesson** and **Map** buttons are there too.

Only one clip plays at a time. Leaving the screen (Home, Map or language switch) stops the music and the voice. **Calm mode** makes the song slower and softer, with no bouncing or spinning. Reduced-motion settings also turn off the bouncing. Lessons work offline in the installed app, because they use only the clips that are already cached.

## Four games and a sticker book

1. **Letter & Sound Factory**: letter friends with blinking eyes. Tap one and it dances, says its name, its sound and "is for <word>" (other languages add "which means <English word>"), its picture pops up, and you earn a star.
2. **Word Builder Monsters**: bouncing letter monsters. Tap or drag them into the glowing slots. Each tile says its letter, and a finished word gets confetti, is spoken aloud and earns stars. A tile in the wrong slot gently bounces back. Hebrew fills from right to left, and Thai uses whole-syllable tiles so vowel and tone marks never break apart.
3. **Listen & Pop Bubble Hunt**: hear a word and pop the matching picture bubble. Wrong taps only giggle and wiggle. After two wrong taps the word is replayed and the right bubble glows.
4. **Rainbow Sound Stage** (free play): a rainbow xylophone for numbers 1–10 (each bar plays a note and says the number), plus color and animal boards.
- **Hoot, the Phonics Buddy**: a friendly owl in the bottom-left corner. Hoot waves hello after your first tap, dances and cheers when you finish a word, pop the right bubble, find every 5th new letter or play the xylophone 1 → 10, and tilts its head and says "Almost! You've got this!" after a wrong tap (only after the tile's own sound has finished). Tap Hoot for a giggle. Hoot speaks English in every language, never talks over a letter, word or explanation, and can be turned off in Parent Info.
- **Sticker Book & Star Jar**: stars fill a jar, and 20 stickers (4 games × 5 languages) unlock as you play. Progress is saved on the device (`localStorage`), and the game still works in private mode.

## Parent notes

- **Parent Info button** (top right, two people): shows transliterations, letter sounds (e.g. "/a/ as in apple") and English meanings, so you can read along and model the pronunciation.
- **English voice:** natural pre-recorded clips. Only one clip ever plays at a time: a new tap or a screen change stops the previous one. Letter sounds are real recorded phonemes (Open Letter Sounds, CC0) played by the Sound button and in every letter tap; Parent Info also shows them in writing (e.g. "/a/ as in apple", plus IPA). If a clip can't play, the game falls back to the device voice, preferring natural/neural English voices.
- **Hebrew, Greek, Thai, Spanish:** each word, letter name, syllable sound-out and number plays its native-speaker clip, in order, with the same one-clip-at-a-time rule. The sound-out badge still pops up so a parent can read along.
- **Fallback (no clip / offline):** the game only speaks with a voice in the right language (`he-IL`, `el-GR`, `th-TH`, `es-ES`/`es-MX`), at a slow, kid-friendly rate. If your device has no voice for a language, it never uses a wrong-language voice. Instead a bouncing **sound-out badge** shows the pronunciation (e.g. "ar-YEH") with a chime, so you can say it together. Voices for Thai, Hebrew and Greek can be added in your OS speech settings.
- Respects **reduced-motion** settings. Every tap target is at least 64 px, and the layout fits phones, tablets and desktops in portrait and landscape.
- The **house button** (top left) always goes back home.
- **Phonics Buddy on/off:** with Parent Info on, the footer shows a "Phonics Buddy: On/Off" button. The choice is saved on the device.
- **All voices are female:** Open Letter Sounds (CC0) for the English letter sounds, and Microsoft Edge neural voices for everything else (English: Ava; Hebrew: Hila; Greek: Athina; Thai: Premwadee; Spanish: Dalia).

## Inspired by

Classic, research-backed early-literacy games: **LeapFrog Letter Factory** and **Starfall ABCs** (letters that come alive), **Endless Alphabet** (dragging letter monsters into words), **Gus on the Go** and **Duolingo ABC** (picture matching with gentle, no-penalty feedback), and **Hooked on Phonics** (repetition with letter, sound, word and picture shown together). All characters, art and code here are original.

## Development

```
src/            source files (CSS, per-language data, SVG art, audio, modes, app; lessons-data.js, lesson-song.js, lesson-art.js, mode-lessons.js, style5.css)
audio/en/       natural English voice clips (MP3) + manifest.json (key -> spoken text)
audio/he|el|th|es/  native voice clips NNN.mp3 + manifest.json (exact spoken text -> file; embedded into both builds)
audio/sound/<lang>/  letter SOUND clips NN.mp3 + manifest.json (114: en 26, he 22, el 24, th 21, es 21); approved.json; CREDITS.md
audio/buddy/     Hoot's 21 English lines (en-US Ava) + manifest.json {voice, clips: {key: {file, text, group}}}; streamed by index.html, embedded in the standalone
audio/explain/<lang>/ English "Explain in English" clips NN.mp3 + manifest.json (88: he/el/th/es)
audio/for/en/    English "is for <word>" clips NN.mp3 (NN = letter index) + manifest.json {ch: {file, text}}; audio/for/is-for.mp3 = "is for" (embedded in the standalone)
audio/means/<lang>/ English "which means <meaning>" clips NN.mp3 + manifest.json {ch: {file, text}} (88: he/el/th/es; streamed like other non-English clips)
build.mjs       builds index.html (clips by relative URL) and Little-Phonics-World.html (clips embedded) from the same source
tests/          headless-Chrome smoke tests (Playwright): index.html over a local HTTP server, the standalone file over file://
```

```
node build.mjs
node tests/smoke.mjs        # screenshots go to screenshots/
node tests/round2.mjs; node tests/round3.mjs; node tests/pwa.mjs   # upgrades, tracing/grown-ups, offline app (incl. offline lessons)
node tests/lessons.mjs      # Lessons: 5 languages x desktop/phone (song, karaoke, learn, quiz, stars, practice, calm)
# deploy/ = installable offline app: index.html (standalone + noindex + manifest), audio/ (hard links), icons/, manifest.webmanifest, sw.js, _headers, robots.txt
```

A small test hook is exposed as `window.LPW` (`setLang(code)`, `goMode(name)`, `state()`, `audioState()`, plus for Lessons `lessonState()`, `songState()`, `lessonSpeed(k)` (fast-forwards the song), `openLesson(i)`, `unlockAllLessons(on)`).

## Credits

Original game, characters, art and code, built with Claude.
