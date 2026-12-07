/* Lesson songs: an original 70s-style jingle synthesised with Web Audio (lead + bass + chord stabs + drums), with the
   game's own recorded clips (letter name, real letter sound, "is for", native word, "which means") dropped in on the beat,
   and karaoke timing for the lyrics. No audio files: every note is made here. Clips play through the shared CLIPS
   player (one at a time); the music ducks while a clip plays. window.SONG = { compose, play, stop, active, state }.
   Song shape (one bar = one lyric line, 4 beats):
     intro: "Let's rock the letters!"
     per letter (4 bars): "Hey, hey, it's [NAME]!" / "B goes [SOUND]!" / "B [is for bear]!" (others: "[is for] [WORD]")
                          / "Bear, bear, B-B-bear!" (others: "[which means house], yeah!")
     chorus: the lesson's letters, one per beat / "Now you know them!" / "Yeah!"                                   */
(function () {
  var PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  var Q = { dom: [0, 4, 7, 10], maj: [0, 4, 7], six: [0, 4, 7, 9] };
  var KEYS = [48, 53, 50, 55, 51, 46, 52, 49, 54]; /* lesson n picks its key (C, F, D, G, ...) */
  var GROOVES = {
    funk: { bpm: 112, kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ghost: [9, 15], stab: [2, 6, 11, 14],
      bass: [[0, 0, 3], [3, 0, 1], [6, 12, 1], [8, 0, 2], [10, 7, 2], [14, 10, 1]] },
    disco: { bpm: 118, kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], open: true, ghost: [], stab: [2, 6, 10, 14],
      bass: [[0, 0, 2], [2, 12, 2], [4, 0, 2], [6, 12, 2], [8, 0, 2], [10, 12, 2], [12, 7, 2], [14, 12, 2]] },
    shuffle: { bpm: 104, swing: true, kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ghost: [], stab: [4, 12],
      bass: [[0, 0, 3], [4, 4, 3], [8, 7, 3], [12, 9, 3]] }
  };
  var GROOVE_ORDER = ['funk', 'disco', 'shuffle'];

  var ctx = null, bus = null, noise = null, timer = null, S = null, speed = 1, uid = 0;

  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function copy(e) { var o = {}; for (var k in e) o[k] = e[k]; delete o.pause; delete o.paused; delete o.onStart; return o; }

  /* ---------- composition: bars of lyric words (+ clip entries) and chords ---------- */
  function compose(D, lesson) {
    var n = lesson.n || 1, en = D.code === 'en', bars = [];
    var W = function (beat, text, o) { var w = { s: Math.round(beat * 4), t: text }; if (o) for (var k in o) w[k] = o[k]; return w; };
    var E = function (L) { return window.LPWLetters && LPWLetters.entries ? LPWLetters.entries(D, L) : {}; };
    bars.push({ part: 'intro', ch: [0, 'six'], words: [W(0, "Let's", { m: 2 }), W(1, 'rock', { m: 3 }), W(2, 'the', { m: 4 }), W(3, 'letters!', { m: 5, len: 4 })] });
    lesson.letters.forEach(function (L, li) {
      var e = E(L), nm = en ? L.name : L.ch, nmTr = en ? '' : L.nameTr;
      var snd = en ? ((D.tileTr && D.tileTr[L.name.toLowerCase()]) || L.snd.split(' ')[0]) : '“' + String(L.snd).split(' ')[0] + '”';
      var nameW = { clip: e.name, native: !en, tr: nmTr, kind: 'name' };
      bars.push({ part: 'verse', li: li, ch: [0, 'dom'], words: [W(0, 'Hey,', { m: 4 }), W(1, 'hey,', { m: 4 }), W(2, "it's", { m: 3 }), W(3, nm, nameW)] });
      bars.push({ part: 'verse', li: li, ch: [5, 'dom'], words: [W(0, nm, { m: 5, native: !en }), W(1, 'goes', { m: 4 }), W(2, snd, { clip: e.sound || e.name, kind: 'sound' })] });
      if (en) {
        var fc = e.forClip || e.word, txt = (window.CLIPS && CLIPS.forMeta && (CLIPS.forMeta('en', L.ch) || {}).text) || 'is for ' + L.word;
        bars.push({ part: 'verse', li: li, ch: [0, 'dom'], pic: true, words: [W(0, nm, { m: 5 }), W(1, txt + '!', { clip: fc, kind: 'for' })] });
        var wd = cap(L.word), first = L.name.toUpperCase();
        bars.push({ part: 'verse', li: li, ch: [7, 'dom'], pic: true, words: [W(0, wd + ',', { m: 3 }), W(1, String(L.word) + ',', { m: 3 }),
          W(2, first + '-' + first + '-', { m: 6 }), W(3, String(L.word) + '!', { m: 7, len: 4 })] });
      } else {
        var mt = (window.CLIPS && CLIPS.meansMeta && (CLIPS.meansMeta(D.code, L.ch) || {}).text) || 'which means ' + L.en;
        bars.push({ part: 'verse', li: li, ch: [0, 'dom'], pic: true, words: [W(0, 'is for', { clip: e.isFor, kind: 'for' }), W(2, L.word, { clip: e.word, native: true, tr: L.tr, mean: L.en, kind: 'word' })] });
        bars.push({ part: 'verse', li: li, ch: [7, 'dom'], pic: true, words: [W(0, mt + ',', { clip: e.means, kind: 'means' }), W(3, 'yeah!', { m: 7, len: 4 })] });
      }
    });
    var L = lesson.letters, step = L.length <= 2 ? 2 : 1, cw = [];
    L.forEach(function (x, i) { cw.push(W(i * step, (en ? x.name : x.ch) + (i === L.length - 1 ? '!' : ','), { m: 5 + (i % 3), native: !en })); });
    bars.push({ part: 'chorus', ch: [5, 'six'], words: cw });
    bars.push({ part: 'chorus', ch: [7, 'dom'], words: [W(0, 'Now', { m: 4 }), W(1, 'you', { m: 5 }), W(2, 'know', { m: 6 }), W(3, 'them!', { m: 7, len: 4 })] });
    bars.push({ part: 'end', ch: [0, 'six'], words: [W(0, 'Yeah!', { m: 7, len: 8 })] });
    var key = KEYS[(n - 1) % KEYS.length], groove = GROOVE_ORDER[(n - 1) % GROOVE_ORDER.length];
    return { key: key, groove: groove, bpm: GROOVES[groove].bpm, bars: bars };
  }

  /* ---------- synth ---------- */
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function noiseBuf() {
    if (noise) return noise;
    var b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (noise = b);
  }
  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function osc(type, f, t, dur, peak, dest, a, detune) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.setValueAtTime(detune, t);
    env(g, t, a || 0.01, peak, dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function kick(t, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    env(g, t, 0.004, 0.9 * v, 0.24); o.connect(g); g.connect(S.drums); o.start(t); o.stop(t + 0.3);
  }
  function hiss(t, dur, peak, type, freq) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(); f.type = type; f.frequency.value = freq;
    env(g, t, 0.002, peak, dur); s.connect(f); f.connect(g); g.connect(S.drums); s.start(t); s.stop(t + dur + 0.05);
  }
  function snare(t, v) { hiss(t, 0.16, 0.45 * v, 'bandpass', 1900); osc('triangle', 190, t, 0.09, 0.25 * v, S.drums); }
  function hat(t, v, open) { hiss(t, open ? 0.2 : 0.045, (open ? 0.16 : 0.12) * v, 'highpass', 7500); }

  function chordNotes(c) { var root = S.song.key + c[0]; return Q[c[1]].map(function (iv) { return root + iv; }); }
  function snap(target, c) {
    var best = target, bd = 99, tones = chordNotes(c).map(function (x) { return ((x % 12) + 12) % 12; });
    for (var m = target - 3; m <= target + 3; m++) {
      if (tones.indexOf(((m % 12) + 12) % 12) >= 0 && Math.abs(m - target) < bd) { bd = Math.abs(m - target); best = m; }
    }
    return best;
  }

  /* Schedule every note of one 16th step (absolute step index k, at time t). */
  function scheduleStep(k, t) {
    var song = S.song, bar = song.bars[Math.floor(k / 16)], s = k % 16, G = GROOVES[song.groove], calm = S.calm, sd = S.stepDur;
    if (!bar) return;
    var c = bar.ch, root = song.key + c[0], end = bar.part === 'end';
    if (end && s > 0) return; /* final hit only */
    var dv = calm ? 0.35 : 1;
    if (G.kick.indexOf(s) >= 0) kick(t, dv);
    if (!calm && G.snare.indexOf(s) >= 0) snare(t, 1);
    if (!calm && G.ghost.indexOf(s) >= 0) snare(t, 0.25);
    if (G.hat.indexOf(s) >= 0) hat(t, calm ? 0.4 : 1, G.open && !calm);
    if (end) { hat(t, 1, true); if (!calm) snare(t, 1); }
    G.bass.forEach(function (b) {
      if (b[0] !== s || (end && s)) return;
      var f = mtof(root - 12 + b[1]), d = Math.max(0.08, b[2] * sd * 0.9);
      osc('triangle', f, t, d, 0.42, S.bass, 0.008); osc('square', f, t, d, 0.07, S.bass, 0.008);
    });
    if (G.stab.indexOf(s) >= 0 || end) {
      chordNotes(c).forEach(function (m, i) {
        osc(calm ? 'sine' : 'square', mtof(m + 12), t, end ? 1.2 : sd * 1.4, calm ? 0.05 : 0.035, S.keys, 0.006, i * 3);
      });
    }
    bar.words.forEach(function (w) {
      if (w.s !== s || w.m == null) return;
      var m = snap(song.key + 24 + PENT[Math.min(PENT.length - 1, w.m)], c), d = (w.len || 3.4) * sd;
      osc('square', mtof(m), t, d, calm ? 0.05 : 0.09, S.lead, 0.02, 6);
      osc('triangle', mtof(m), t, d, calm ? 0.12 : 0.16, S.lead, 0.02, -6);
    });
  }

  function now() { return S.clock(); }

  function tick() {
    if (!S) return;
    var t = now(), G = GROOVES[S.song.groove];
    /* music: schedule ahead */
    if (S.audio) {
      while (S.next < S.total && S.t0 + S.next * S.stepDur < t + 0.12) {
        var st = S.t0 + S.next * S.stepDur;
        if (G.swing && S.next % 2 === 1) st += S.stepDur * 0.33;
        try { scheduleStep(S.next, Math.max(st, ctx.currentTime)); } catch (e) { /* ignore: one note */ }
        S.next++;
      }
      /* duck under a voice clip */
      var busy = !!(window.CLIPS && CLIPS.busy());
      if (busy !== S.ducked) { S.ducked = busy; try { S.mix.gain.setTargetAtTime(busy ? S.vol * 0.28 : S.vol, ctx.currentTime, 0.04); } catch (e) { /* ignore */ } }
    }
    /* karaoke + clips */
    var pos = (t - S.t0) / S.stepDur;
    var beat = Math.floor(pos / 4);
    if (beat > S.beat && pos >= 0) { S.beat = beat; if (S.hooks.onBeat) S.hooks.onBeat(beat); }
    while (S.wi < S.words.length && S.words[S.wi].abs <= pos) {
      /* words stay in order: anything after a clip that is still waiting for the player waits too */
      if (S.words[S.wi].clip || S.queue.length) S.queue.push(S.wi);
      else hl(S.wi);
      S.wi++;
    }
    while (S && S.queue.length) {
      var qw = S.words[S.queue[0]];
      if (!qw.clip) { hl(S.queue.shift()); continue; }
      if (window.CLIPS && CLIPS.busy()) break;
      hl(S.queue.shift());
      S.played.push(qw.clip.key);
      if (window.CLIPS) CLIPS.run([copy(qw.clip)], function () { /* a clip that cannot play is skipped: the lyric still shows */ });
      break;
    }
    if (!S) return;
    if (pos >= S.total && !S.queue.length && !(window.CLIPS && CLIPS.busy())) finish();
  }
  function hl(i) {
    S.cur = i;
    var w = S.words[i];
    if (S.hooks.onWord) try { S.hooks.onWord(i, w); } catch (e) { if (window.console) console.warn(e); }
  }
  function finish() {
    var h = S.hooks; teardown(false);
    if (h.onEnd) h.onEnd();
  }
  function teardown(stopClips) {
    if (!S) return;
    clearInterval(timer); timer = null;
    var s = S; S = null;
    if (s.audio) {
      try { s.mix.gain.cancelScheduledValues(ctx.currentTime); s.mix.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); } catch (e) { /* ignore */ }
      setTimeout(function () { try { s.mix.disconnect(); } catch (e) { /* ignore */ } }, 200);
    }
    if (stopClips && window.CLIPS && s.played.length) CLIPS.stop();
  }

  /* Start a composed song. hooks: onWord(i, word), onBeat(beat), onEnd(). Returns the flat word list. */
  function play(song, hooks) {
    stop();
    var calm = false; try { calm = !!(window.LPWCore && LPWCore.ST.calm); } catch (e) { /* ignore */ }
    try { ctx = window.SFX && SFX.ensure ? SFX.ensure() : null; } catch (e) { ctx = null; }
    var audio = !!(ctx && ctx.state === 'running');
    var bpm = song.bpm * (calm ? 0.8 : 1) * speed;
    var words = [];
    song.bars.forEach(function (b, bi) { b.words.forEach(function (w) { w.bar = bi; w.abs = bi * 16 + w.s; words.push(w); }); });
    var t0perf = performance.now() / 1000;
    S = { id: ++uid, song: song, hooks: hooks || {}, calm: calm, audio: audio, stepDur: 60 / bpm / 4, total: song.bars.length * 16,
      words: words, wi: 0, cur: -1, beat: -1, queue: [], played: [], next: 0, ducked: false, vol: calm ? 0.32 : 0.6,
      clock: audio ? function () { return ctx.currentTime; } : function () { return performance.now() / 1000 - t0perf; } };
    S.t0 = S.clock() + 0.15;
    if (audio) {
      S.mix = ctx.createGain(); S.mix.gain.value = S.vol; S.mix.connect(ctx.destination);
      var tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = calm ? 1800 : 5200; tone.connect(S.mix);
      S.drums = ctx.createGain(); S.drums.gain.value = 0.5; S.drums.connect(tone);
      S.bass = ctx.createGain(); S.bass.gain.value = 0.55; S.bass.connect(tone);
      S.keys = ctx.createGain(); S.keys.gain.value = 0.7; S.keys.connect(tone);
      S.lead = ctx.createGain(); S.lead.gain.value = 0.55; S.lead.connect(tone);
    }
    timer = setInterval(tick, 25);
    tick();
    return words;
  }
  function stop() { teardown(true); }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden && S) { var h = S.hooks; teardown(true); if (h.onStop) h.onStop('hidden'); }
  });

  window.SONG = {
    compose: compose, play: play, stop: stop,
    active: function () { return !!S; },
    setSpeed: function (k) { speed = Math.max(0.25, Math.min(16, +k || 1)); return speed; },
    speed: function () { return speed; },
    state: function () {
      return S ? { active: true, word: S.cur, words: S.words.length, beat: S.beat, bar: S.cur >= 0 ? S.words[S.cur].bar : -1, bars: S.song.bars.length,
        groove: S.song.groove, bpm: Math.round(60 / S.stepDur / 4), calm: S.calm, music: S.audio, played: S.played.slice(), ducked: S.ducked } : { active: false };
    }
  };
})();
