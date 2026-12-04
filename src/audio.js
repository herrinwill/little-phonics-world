/* Sound effects (Web Audio synth) + speech (Web Speech API) with a no-voice fallback badge. */
(function () {
  var ctx = null, master = null, muted = false, calmOn = false;
  function ensure() {
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = calmOn ? 0.22 : 0.5; master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      return ctx;
    } catch (e) { return null; }
  }
  /* AudioContext only starts on a user gesture. */
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { ensure(); }, { capture: true, passive: true });
  });

  function tone(freq, dur, type, vol, when, slideTo) {
    try {
      var c = ctx; if (!c || muted || c.state !== 'running') return;
      var t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* ignore */ }
  }
  var SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
  var S = window.SFX = {
    /* Calm mode: softer sound effects (voices are unchanged). */
    calm: function (on) { calmOn = !!on; if (master) master.gain.value = calmOn ? 0.22 : 0.5; },
    ensure: ensure,
    xylo: function (i) { var f = SCALE[i % SCALE.length]; tone(f, 0.9, 'sine', 0.35); tone(f * 4, 0.25, 'sine', 0.06); tone(f * 2.76, 0.4, 'triangle', 0.05); },
    chime: function () { [0, 4, 7, 12].forEach(function (s, i) { tone(1046.5 * Math.pow(2, s / 12), 0.5, 'sine', 0.18, i * 0.07); }); },
    pop: function () { tone(900, 0.12, 'sine', 0.35, 0, 180); tone(1600, 0.05, 'triangle', 0.12); },
    star: function () { [0, 7, 12, 19].forEach(function (s, i) { tone(1318 * Math.pow(2, s / 12), 0.25, 'triangle', 0.1, i * 0.05); }); },
    giggle: function () { [0, 1, 2, 3, 4].forEach(function (i) { tone(620 + (i % 2) * 180 + i * 40, 0.09, 'square', 0.05, i * 0.085, 540 + i * 30); }); },
    boing: function () { tone(220, 0.35, 'sine', 0.3, 0, 520); tone(330, 0.2, 'triangle', 0.08, 0.05, 160); },
    tap: function () { tone(740, 0.08, 'triangle', 0.15); },
    win: function () { [0, 4, 7, 12, 7, 12, 16].forEach(function (s, i) { tone(523.25 * Math.pow(2, s / 12), 0.3, i < 4 ? 'triangle' : 'sine', 0.2, i * 0.11); }); },
    animal: function () { tone(330, 0.25, 'sawtooth', 0.06, 0, 440); tone(440, 0.3, 'triangle', 0.12, 0.2, 300); },
    mute: function (m) { muted = !!m; }
  };

  /* ---------------- Speech ---------------- */
  var voices = [];
  function loadVoices() {
    try { if (window.speechSynthesis) voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
  }
  try {
    if (window.speechSynthesis) {
      loadVoices();
      if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      else window.speechSynthesis.onvoiceschanged = loadVoices;
      setTimeout(loadVoices, 600); setTimeout(loadVoices, 2000);
    }
  } catch (e) { /* ignore */ }

  var PREFER = { en: ['en-US'], he: ['he-IL', 'iw-IL'], el: ['el-GR'], th: ['th-TH'], es: ['es-ES', 'es-MX', 'es-US'] };
  function norm(l) { return String(l || '').replace('_', '-').toLowerCase(); }
  /* English: prefer warm natural/neural voices, avoid old robotic ones. */
  var NICE = /natural|neural|online|google|samantha|ava|jenny|aria|emma|allison|karen|moira/i;
  var ROBOT = /david|zira|mark|espeak|robot|fred|albert/i;
  function englishVoice() {
    var best = null, bestScore = -1e9;
    voices.forEach(function (v, idx) {
      var l = norm(v.lang);
      if (l !== 'en' && l.indexOf('en-') !== 0) return;
      var s = (l === 'en-us' ? 40 : 0) + (NICE.test(v.name || '') ? 30 : 0) - (ROBOT.test(v.name || '') ? 60 : 0) - idx * 0.01;
      if (s > bestScore) { bestScore = s; best = v; }
    });
    return best;
  }
  function findVoice(code) {
    if (!voices.length) loadVoices();
    var D = (window.LPW_DATA || {})[code]; if (!D) return null;
    if (code === 'en') return englishVoice();
    var prefs = (PREFER[code] || []).map(norm), i, v;
    for (i = 0; i < prefs.length; i++) {
      for (var j = 0; j < voices.length; j++) if (norm(voices[j].lang) === prefs[i]) return voices[j];
    }
    for (i = 0; i < voices.length; i++) {
      v = norm(voices[i].lang);
      for (var k = 0; k < D.speech.length; k++) { var sp = norm(D.speech[k]); if (v === sp || v.indexOf(sp + '-') === 0) return voices[i]; }
    }
    return null;
  }

  var badgeTimer = null;
  function showBadge(native, tr, dir) {
    try {
      var b = document.getElementById('badge'); if (!b) return;
      b.innerHTML = (window.ICON ? ICON.badgeStar : '') + '<div class="bw"><span>' + esc(tr || native) + '</span>' +
        (tr && native ? '<small dir="' + (dir || 'ltr') + '">' + esc(native) + '</small>' : '') + '</div>';
      b.classList.add('show'); b.setAttribute('data-shown', '1');
      clearTimeout(badgeTimer);
      badgeTimer = setTimeout(function () { b.classList.remove('show'); }, 2400);
    } catch (e) { /* ignore */ }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var Speech = window.SPEECH = {
    hasVoice: function (code) { return !!findVoice(code); },
    voiceName: function (code) { var v = findVoice(code); return v ? v.name + ' (' + v.lang + ')' : ''; },
    /* items: [{text, tr}] spoken in order in language `code`. Never uses a wrong-language voice. */
    say: function (code, items, opts) {
      opts = opts || {};
      if (!Array.isArray(items)) items = [items];
      var C = window.CLIPS;
      /* English: natural pre-recorded clips; Web Speech only as a fallback for a clip that cannot play. */
      if (code === 'en' && opts.clip && C) {
        var o2 = {}; Object.keys(opts).forEach(function (k) { if (k !== 'clip') o2[k] = opts[k]; });
        var D0 = (window.LPW_DATA || {}).en || {};
        if (document.body.classList.contains('parent-on')) showBadge(items.map(function (it) { return it.text; }).join(' · '), items.map(function (it) { return it.tr || it.text; }).join(' · '), D0.dir);
        return C.play(opts.clip, function (rest) {
          var txt = rest.map(function (k) { return { text: C.text(k) || '', tr: C.text(k) }; }).filter(function (it) { return it.text; });
          Speech.say(code, txt.length ? txt : items, o2);
        });
      }
      /* Hebrew / Greek / Thai / Spanish: native neural-voice clips in order; any item without a clip,
         or a clip that fails (e.g. offline), falls back to the device voice / sound-out badge from there on. */
      if (code !== 'en' && C && C.native && !opts.noNative) {
        var ents = [], j;
        for (j = 0; j < items.length; j++) { var en = C.native(code, items[j].text); if (!en) break; ents.push(en); }
        if (ents.length) {
          var D1 = (window.LPW_DATA || {})[code] || {};
          var o3 = {}; Object.keys(opts).forEach(function (k) { if (k !== 'clip') o3[k] = opts[k]; });
          o3.noNative = true;
          showBadge(items.map(function (it) { return it.text; }).join(' · '), items.map(function (it) { return it.tr || it.text; }).join(' · '), D1.dir);
          var rest = items.slice(ents.length);
          return C.run(ents, function (i) { Speech.say(code, items.slice(i), o3); },
            rest.length ? function () { Speech.say(code, rest, o3); } : null);
        }
      }
      if (!opts.queue && C) C.stop();
      var D = (window.LPW_DATA || {})[code] || {};
      var v = findVoice(code);
      var trs = items.map(function (it) { return it.tr || it.text; }).join(' · ');
      var natives = items.map(function (it) { return it.text; }).join(' · ');
      if (!v || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        if (!opts.quiet) S.chime();
        showBadge(natives, trs, D.dir);
        return false;
      }
      try {
        var ss = window.speechSynthesis;
        if (!opts.queue) ss.cancel();
        if (C && C.noteSpeech) C.noteSpeech(trs);
        items.forEach(function (it) {
          var u = new SpeechSynthesisUtterance(it.text);
          u.voice = v; u.lang = v.lang; u.rate = opts.rate || 0.8; u.pitch = 1.1; u.volume = 1;
          ss.speak(u);
        });
        if (document.body.classList.contains('parent-on')) showBadge(natives, trs, D.dir);
        return true;
      } catch (e) {
        showBadge(natives, trs, D.dir);
        return false;
      }
    },
    badge: showBadge,
    stop: function () { if (window.CLIPS) CLIPS.stop(); else try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  };
})();
