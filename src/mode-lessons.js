/* Lessons: a winding path of lesson stops per language (0-3 stars each; the next one unlocks when the previous one is done;
   the Grown-ups page can unlock all). Each lesson = 1. SONG (original 70s-style jingle with the game's recorded clips on the
   beat + karaoke) -> 2. LEARN (tap each letter friend: name -> sound -> "is for" (-> "which means")) -> 3. QUIZ (3-5 picture-first
   questions, wrong taps only giggle) -> stars (saved per lesson per language) -> "Practice this" (Letter Factory with
   just this lesson's letters). Menus are plain English in every language; nothing needs reading to play. */
(function () {
  var C = window.LPWCore, ST = C.ST;
  var V = null; /* current view state */

  function lessonsOf(code) { return (window.LPW_LESSONS || {})[code] || []; }
  function best(code, id) { var m = ST.lessons[code]; return (m && typeof m[id] === 'number') ? m[id] : 0; }
  function done(code, id) { var m = ST.lessons[code]; return !!m && typeof m[id] === 'number' && m[id] > 0; }
  function unlocked(code, i) { var Ls = lessonsOf(code); return i === 0 || ST.lessonsAll || (i > 0 && Ls[i - 1] && done(code, Ls[i - 1].id)); }
  function tap() { try { SFX.tap(); } catch (e) { /* ignore */ } }
  function la(D) { return 'lang="' + D.code + '"' + (D.dir === 'rtl' ? ' dir="rtl"' : ''); }
  /* A delayed step only runs if the same lesson part is still on screen (leaving via Home / language / Map cancels it). */
  function alive(my) { return !!V && V.my === my && !!document.getElementById('lesson') && !!document.getElementById('lbody'); }
  function waitIdle(fn, my, min) {
    var t0 = Date.now();
    (function w() {
      if (!alive(my)) return;
      var busy = (window.CLIPS && CLIPS.busy()) || (window.BUDDY && BUDDY.busy());
      if ((busy && Date.now() - t0 < 12000) || Date.now() - t0 < (min || 0)) { setTimeout(w, 120); return; }
      fn();
    })();
  }

  /* ---------------- the path (map) ---------------- */
  function renderPath(root, D) {
    var Ls = lessonsOf(D.code);
    V = { view: 'path', lang: D.code, my: Math.random() };
    root.innerHTML = '<div class="screen-title lessons-title"><span class="ico">' + LART.icon + '</span><h1>Lessons</h1></div>' +
      '<p class="lpath-sub" lang="en">Sing, learn and play! Tap a bubble to start.</p>';
    var ROW = 118, H = Ls.length * ROW + 40, X = [24, 50, 76, 50];
    var path = C.el('div', { class: 'lpath', id: 'lessonPath', style: 'height:' + H + 'px', 'data-count': Ls.length });
    var d = '';
    Ls.forEach(function (L, i) { var x = X[i % 4], y = 62 + i * ROW; d += (i ? ' S' + ((X[(i - 1) % 4] + x) / 2 + (i % 2 ? 8 : -8)) + ' ' + (y - ROW / 2) + ' ' : 'M') + x + ' ' + y; });
    path.innerHTML = '<svg class="road" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + d + '" fill="none" stroke="#c98a4b" stroke-width="34" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<path d="' + d + '" fill="none" stroke="#ffe7a8" stroke-width="5" stroke-dasharray="12 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>';
    var nextIdx = -1;
    Ls.forEach(function (L, i) { if (nextIdx < 0 && unlocked(D.code, i) && !done(D.code, L.id)) nextIdx = i; });
    Ls.forEach(function (L, i) {
      var open = unlocked(D.code, i), stars = best(D.code, L.id);
      var b = C.el('button', {
        class: 'lstop' + (open ? '' : ' locked') + (i === nextIdx ? ' next' : '') + (stars ? ' done' : ''), type: 'button',
        style: 'left:' + X[i % 4] + '%;top:' + (62 + i * ROW) + 'px;--c:' + ['#ff8c1a', '#1fb5a8', '#ff5a8a', '#8e5bff', '#ffc93c', '#4fc3f7'][i % 6],
        'data-i': i, 'data-id': L.id, 'data-stars': stars, 'aria-label': 'Lesson ' + (i + 1) + (open ? '' : ' (locked)') + ': ' + L.chs.join(' ')
      });
      b.innerHTML = '<span class="lnum" lang="en">' + (i + 1) + '</span><span class="lchs" ' + la(D) + '>' +
        L.chs.map(function (c) { return '<b>' + C.esc(c.charAt(0)) + '</b>'; }).join('') + '</span>' +
        (open ? '' : '<span class="llock">' + LART.lock + '</span>') + LART.star3(stars);
      b.addEventListener('click', function () {
        if (!unlocked(D.code, i)) { try { SFX.boing(); } catch (e) { /* ignore */ } C.restart(b, 'nope'); return; }
        tap(); openLesson(i);
      });
      path.appendChild(b);
    });
    root.appendChild(path);
    var total = Ls.reduce(function (n, L) { return n + best(D.code, L.id); }, 0);
    root.appendChild(C.el('div', { class: 'ptxt parent', lang: 'en' }, 'Each lesson: a short song with the real letter sounds, then tap-to-hear letters, then a 3-5 question picture quiz. ' +
      total + ' of ' + (Ls.length * 3) + ' lesson stars in ' + D.en + '. Grown-ups page: “Unlock all lessons”.'));
    if (nextIdx > 2 && path.querySelector('.lstop.next')) {
      setTimeout(function () { var n = path.querySelector('.lstop.next'); try { if (n) n.scrollIntoView({ block: 'center', behavior: C.reduced() ? 'auto' : 'smooth' }); } catch (e) { /* ignore */ } }, 60);
    }
  }

  /* ---------------- lesson shell ---------------- */
  var PARTS = [['song', 'Song'], ['teach', 'Learn'], ['quiz', 'Quiz']];
  function openLesson(i) {
    var D = C.D(), Ls = lessonsOf(D.code), L = Ls[i];
    if (!L) return false;
    try { if (window.SONG) SONG.stop(); } catch (e) { /* ignore */ }
    try { SPEECH.stop(); } catch (e) { /* ignore */ }
    var root = document.getElementById('screen');
    root.innerHTML = '';
    root.setAttribute('data-sub', 'lesson');
    V = { view: 'lesson', lang: D.code, idx: i, lesson: L, D: D, part: null, my: Math.random(), mistakes: 0, quiz: null };
    var wrap = C.el('div', { class: 'lesson', id: 'lesson', 'data-lesson': L.id, dir: 'ltr' });
    var head = C.el('div', { class: 'lhead' });
    var mapB = C.el('button', { class: 'lmap', id: 'lessonMap', type: 'button', lang: 'en', 'aria-label': 'Back to the lesson map' }, LART.map + '<span>Map</span>');
    mapB.addEventListener('click', function () { tap(); backToMap(); });
    head.appendChild(mapB);
    head.appendChild(C.el('div', { class: 'lsteps', lang: 'en' }, PARTS.map(function (p, k) {
      return '<span class="lstep" data-part="' + p[0] + '"><i>' + (k + 1) + '</i>' + p[1] + '</span>';
    }).join('')));
    head.appendChild(C.el('div', { class: 'ltitle', lang: 'en' }, 'Lesson ' + (i + 1) + ' <span ' + la(D) + '>' + L.chs.map(function (c) { return C.esc(c); }).join(' ') + '</span>'));
    wrap.appendChild(head);
    wrap.appendChild(C.el('div', { class: 'lbody', id: 'lbody' }));
    root.appendChild(wrap);
    window.scrollTo(0, 0);
    showSong();
    return true;
  }
  function backToMap() {
    try { if (window.SONG) SONG.stop(); } catch (e) { /* ignore */ }
    try { SPEECH.stop(); } catch (e) { /* ignore */ }
    var root = document.getElementById('screen');
    root.removeAttribute('data-sub');
    root.innerHTML = '';
    renderPath(root, C.D());
    window.scrollTo(0, 0);
  }
  function setPart(p) {
    V.part = p; V.my = Math.random();
    var w = document.getElementById('lesson'); if (w) w.setAttribute('data-part', p);
    Array.prototype.forEach.call(document.querySelectorAll('.lstep'), function (s) {
      var k = PARTS.map(function (x) { return x[0]; }).indexOf(s.getAttribute('data-part')), cur = PARTS.map(function (x) { return x[0]; }).indexOf(p);
      s.classList.toggle('on', s.getAttribute('data-part') === p);
      s.classList.toggle('past', p === 'done' || (cur >= 0 && k < cur));
    });
    try { if (window.SONG) SONG.stop(); } catch (e) { /* ignore */ }
    try { SPEECH.stop(); } catch (e) { /* ignore */ }
    var b = document.getElementById('lbody'); b.innerHTML = ''; b.setAttribute('data-part', p);
    return b;
  }

  /* ---------------- 1. song ---------------- */
  function showSong() {
    var D = V.D, L = V.lesson, body = setPart('song');
    var stage = C.el('div', { class: 'stage70', id: 'stage70' });
    var band = L.letters.map(function (x, k) { return '<div class="palw" data-k="' + k + '">' + LART.letterPal(C.esc(x.ch), k + V.idx, D.code, D.dir) + '</div>'; }).join('');
    stage.innerHTML = LART.sunburst() + '<div class="boomw">' + LART.boombox() + '</div><div class="band">' + band + '</div><div class="picpop" id="picpop"></div>';
    body.appendChild(stage);
    var kar = C.el('div', { class: 'karaoke', id: 'karaoke', lang: 'en', dir: 'ltr' },
      '<div class="ball" id="kball"></div><div class="kline cur" id="kcur"></div><div class="kline nxt" id="knext"></div>');
    body.appendChild(kar);
    var ctr = C.el('div', { class: 'lctrls' });
    var rep = C.el('button', { class: 'lbig replay', id: 'songReplay', type: 'button', lang: 'en', 'aria-label': 'Replay the song' }, LART.replay + '<span>Replay</span>');
    var skip = C.el('button', { class: 'lbig skip', id: 'songSkip', type: 'button', lang: 'en', 'aria-label': 'Skip the song' }, LART.skip + '<span>Skip</span>');
    rep.addEventListener('click', function () { tap(); startSong(); });
    skip.addEventListener('click', function () { tap(); showTeach(); });
    ctr.appendChild(rep); ctr.appendChild(skip);
    body.appendChild(ctr);
    startSong();
  }
  function startSong() {
    var D = V.D, L = V.lesson, my = V.my;
    var song = SONG.compose(D, L);
    V.song = { bars: song.bars, shownBar: -1, words: null, ended: false, hl: [] };
    var stage = document.getElementById('stage70');
    if (stage) stage.style.setProperty('--beat', (60 / (song.bpm * (ST.calm ? 0.8 : 1) * SONG.speed())).toFixed(3) + 's');
    V.song.words = SONG.play(song, {
      onWord: function (i, w) { if (alive(my)) karaoke(i, w); },
      onBeat: function () {
        if (!alive(my) || C.reduced()) return;
        Array.prototype.forEach.call(document.querySelectorAll('#stage70 .palw, #stage70 .boomw'), function (n) { C.restart(n, 'beat'); });
      },
      onEnd: function () {
        if (!alive(my)) return;
        V.song.ended = true;
        var s = document.getElementById('songSkip');
        if (s) { s.querySelector('span').textContent = 'Next'; s.setAttribute('aria-label', 'Next: learn the letters'); s.classList.add('glow'); }
        setTimeout(function () { if (alive(my)) showTeach(); }, 1400);
      },
      onStop: function () { /* tab hidden: the song stops; Replay starts it again */ }
    });
    V.song.words.forEach(function (x, k) { x.idx = k; });
  }
  function wordHtml(w, D) {
    var t = C.esc(w.t);
    if (w.native) t = '<span ' + la(D) + '>' + t + '</span>';
    var sub = w.mean ? '<small class="kmean">' + C.esc(w.mean) + '</small>' : (w.tr ? '<small class="ktr">' + C.esc(w.tr) + '</small>' : '');
    return '<span class="kw' + (w.clip ? ' voice' : '') + (w.kind ? ' k-' + w.kind : '') + '" data-w="' + w.idx + '">' + t + sub + '</span>';
  }
  function lineHtml(bar, D) { return bar ? bar.words.map(function (w) { return wordHtml(w, D); }).join(' ') : ''; }
  function karaoke(i, w) {
    var S = V.song, D = V.D;
    if (S.words && S.words[0] && S.words[0].idx == null) S.words.forEach(function (x, k) { x.idx = k; });
    var cur = document.getElementById('kcur'), nxt = document.getElementById('knext');
    if (!cur) return;
    if (w.bar !== S.shownBar) {
      S.shownBar = w.bar;
      cur.innerHTML = lineHtml(S.bars[w.bar], D);
      nxt.innerHTML = lineHtml(S.bars[w.bar + 1], D);
      var bar = S.bars[w.bar], stage = document.getElementById('stage70');
      if (stage) {
        Array.prototype.forEach.call(stage.querySelectorAll('.palw'), function (p) { p.classList.toggle('lit', bar.li != null && +p.getAttribute('data-k') === bar.li); });
        stage.classList.toggle('all', bar.part === 'chorus' || bar.part === 'end');
        var pp = document.getElementById('picpop');
        if (pp) {
          if (bar.pic && bar.li != null) {
            var Lx = V.lesson.letters[bar.li];
            if (pp.getAttribute('data-pic') !== Lx.pic) { pp.setAttribute('data-pic', Lx.pic); pp.innerHTML = pic(Lx.pic, 'pic'); C.restart(pp, 'show'); }
          } else { pp.classList.remove('show'); pp.removeAttribute('data-pic'); }
        }
      }
    }
    S.hl.push(i);
    Array.prototype.forEach.call(cur.querySelectorAll('.kw'), function (n) {
      var k = +n.getAttribute('data-w');
      n.classList.toggle('now', k === i); n.classList.toggle('sung', k < i);
    });
    var now = cur.querySelector('.kw.now'), ball = document.getElementById('kball'), box = document.getElementById('karaoke');
    if (now && ball && box) {
      var r = now.getBoundingClientRect(), b = box.getBoundingClientRect();
      ball.style.transform = 'translate(' + Math.round(r.left - b.left + r.width / 2 - 11) + 'px,' + Math.round(r.top - b.top - 26) + 'px)';
      ball.classList.add('on');
      if (!C.reduced()) C.restart(ball, 'hop');
    }
    if (w.clip) { var bm = document.querySelector('#stage70 .boomw'); if (bm) C.restart(bm, 'sing'); }
  }

  /* ---------------- 2. teach ---------------- */
  function showTeach() {
    var D = V.D, L = V.lesson, body = setPart('teach'), my = V.my;
    body.appendChild(C.el('div', { class: 'linstr', lang: 'en' }, (window.ICON ? ICON.lSound : '') + '<span>Tap each letter friend to hear it!</span>'));
    var grid = C.el('div', { class: 'tgrid', id: 'teachGrid' });
    V.tapped = {};
    L.letters.forEach(function (x, k) {
      var b = C.el('button', { class: 'tcard', type: 'button', 'data-k': k, 'aria-label': x.nameTr + ' — ' + x.en, style: '--c:' + ['#ff8c1a', '#1fb5a8', '#ff5a8a', '#8e5bff'][k % 4] });
      b.innerHTML = '<div class="tpal">' + LART.letterPal(C.esc(x.ch), k + V.idx, D.code, D.dir) + '</div>' +
        '<div class="tpic">' + pic(x.pic, 'pic') + '</div>' +
        '<div class="tword" ' + la(D) + '>' + C.esc(x.word) + '</div>' + C.mean(D, x.en, 'block') +
        '<div class="ptxt parent" lang="en">' + C.esc(x.nameTr) + ' · ' + C.esc(x.snd) + (D.code === 'en' ? '' : ' · ' + C.esc(x.tr)) + '</div>';
      b.addEventListener('click', function () {
        tap(); C.restart(b, 'dance');
        V.tapped[k] = 1; b.classList.add('heard');
        LPWLetters.playTap(D, x);
        if (Object.keys(V.tapped).length === L.letters.length) { var q = document.getElementById('toQuiz'); if (q) q.classList.add('glow'); }
      });
      grid.appendChild(b);
    });
    body.appendChild(grid);
    var go = C.el('button', { class: 'lbig go', id: 'toQuiz', type: 'button', lang: 'en', 'aria-label': 'Quiz time' }, (window.ICON ? ICON.star : '') + '<span>Quiz time!</span>');
    go.addEventListener('click', function () { tap(); showQuiz(); });
    body.appendChild(go);
    void my;
  }

  /* ---------------- 3. quiz ---------------- */
  function startsWith(D, x) { return D.code !== 'en' || String(x.word).charAt(0).toLowerCase() === x.name.toLowerCase(); }
  function makeQuiz(D, Lsn) {
    var Ls = Lsn.letters, types = ['sound', 'word', 'pic'], qs = [], n = Ls.length;
    var want = Math.min(5, Math.max(3, n));
    for (var k = 0; k < want; k++) {
      var x = Ls[k % n], t = types[(k + Lsn.n) % 3], e = LPWLetters.entries(D, x);
      if (k >= n) t = types[(k + Lsn.n + 1) % 3];
      if (!startsWith(D, x)) t = 'sound';
      if (t === 'sound' && !e.sound) t = 'word';
      if (t === 'word' && !e.word) t = 'pic';
      qs.push({ type: t, L: x, opts: options(D, Ls, x, t) });
    }
    return qs;
  }
  function options(D, Ls, x, type) {
    var pool = C.shuffle(Ls.filter(function (y) { return y !== x; })).concat(C.shuffle(D.letters.filter(function (y) { return Ls.indexOf(y) < 0; })));
    var out = [x];
    pool.forEach(function (y) {
      if (out.length >= 3) return;
      if (type === 'pic' && (out.some(function (o) { return o.pic === y.pic || o.en === y.en; }) || !startsWith(D, y))) return;
      out.push(y);
    });
    return C.shuffle(out);
  }
  var QTEXT = { sound: 'Which letter makes this sound?', word: 'Which letter does it start with?', pic: 'Which picture starts with this letter?' };
  function showQuiz() {
    var D = V.D, body = setPart('quiz');
    V.quiz = { qs: makeQuiz(D, V.lesson), qi: 0, mistakes: 0, wrongHere: 0, locked: false, answers: [] };
    body.appendChild(C.el('div', { class: 'qdots', id: 'qdots' }, V.quiz.qs.map(function (q, k) { return '<span class="qd" data-k="' + k + '"></span>'; }).join('')));
    body.appendChild(C.el('div', { class: 'qcard', id: 'qcard' }));
    showQ();
  }
  function promptSeq(D, q) {
    var e = LPWLetters.entries(D, q.L);
    if (q.type === 'sound') return [e.sound || e.name];
    if (q.type === 'word') return [e.word];
    var s = [e.name]; if (e.sound) { var o = {}; for (var k in e.sound) o[k] = e.sound[k]; o.pause = 300; s.push(o); }
    return s;
  }
  function playPrompt() {
    var D = V.D, q = V.quiz.qs[V.quiz.qi], seq = promptSeq(D, q).filter(Boolean).map(function (e) { var o = {}; for (var k in e) if (k !== 'paused') o[k] = e[k]; return o; });
    var hb = document.getElementById('qHear'); if (hb) C.restart(hb, 'talking');
    if (seq.length && window.CLIPS) CLIPS.run(seq, function () { if (q.type === 'word') C.say([{ text: q.L.word, tr: q.L.tr }], { quiet: true, clip: C.wordKey(q.L.word) }); });
    else if (q.type === 'word') C.say([{ text: q.L.word, tr: q.L.tr }], { quiet: true, clip: C.wordKey(q.L.word) });
  }
  function showQ() {
    var D = V.D, Q = V.quiz, q = Q.qs[Q.qi], card = document.getElementById('qcard'), my = V.my;
    Q.wrongHere = 0; Q.locked = false;
    Array.prototype.forEach.call(document.querySelectorAll('#qdots .qd'), function (d) { var k = +d.getAttribute('data-k'); d.classList.toggle('on', k === Q.qi); d.classList.toggle('ok', k < Q.qi); });
    var promptArt = q.type === 'word' ? '<div class="qpic">' + pic(q.L.pic, 'pic') + C.mean(D, q.L.en, 'block') + '</div>'
      : q.type === 'pic' ? '<div class="qletter" ' + la(D) + '>' + C.esc(q.L.ch) + '</div>' : '';
    card.innerHTML = '<div class="qprompt" data-type="' + q.type + '"><button class="hear" id="qHear" type="button" lang="en" aria-label="Hear it again">' + (window.ICON ? ICON.speaker : '') + '<span>Hear it</span></button>' +
      promptArt + '<div class="qtext" lang="en">' + QTEXT[q.type] + '</div></div><div class="qopts" id="qopts"></div>';
    document.getElementById('qHear').addEventListener('click', function () { tap(); playPrompt(); });
    var box = document.getElementById('qopts');
    q.opts.forEach(function (o, k) {
      var right = o === q.L;
      var b = C.el('button', { class: 'qopt' + (q.type === 'pic' ? ' picopt' : ''), type: 'button', 'data-right': right ? '1' : '0', 'data-k': k,
        style: '--c:' + C.COLORS[(k * 3 + Q.qi) % C.COLORS.length], 'aria-label': q.type === 'pic' ? o.en : o.nameTr });
      b.innerHTML = q.type === 'pic' ? pic(o.pic, 'pic') : '<span class="qch" ' + la(D) + '>' + C.esc(o.ch) + '</span>';
      b.addEventListener('click', function () { answer(b, o, right); });
      box.appendChild(b);
    });
    setTimeout(function () { if (alive(my)) playPrompt(); }, 350);
  }
  function answer(b, o, right) {
    var Q = V.quiz, D = V.D, q = Q.qs[Q.qi], my = V.my;
    if (Q.locked) return;
    if (!right) {
      Q.mistakes++; Q.wrongHere++;
      Q.answers.push({ q: Q.qi, right: false });
      try { SFX.giggle(); } catch (e) { /* ignore */ }
      C.restart(b, 'wiggle');
      C.buddy('retry', { quiet: true });
      if (Q.wrongHere >= 2) { var r = document.querySelector('#qopts .qopt[data-right="1"]'); if (r) r.classList.add('hint'); playPrompt(); }
      return;
    }
    Q.locked = true;
    Q.answers.push({ q: Q.qi, right: true });
    b.classList.add('right');
    try { SFX.star(); } catch (e) { /* ignore */ }
    var c = C.center(b); C.sparkle(c.x, c.y, 10);
    /* reinforce: the right letter's own sound (or name) */
    var e = LPWLetters.entries(D, q.L), s = e.sound || e.name;
    if (s && window.CLIPS) { var o2 = {}; for (var k in s) if (k !== 'paused' && k !== 'pause') o2[k] = s[k]; CLIPS.run([o2]); }
    C.buddy('cheer', { maxRuns: 1, maxWait: 6000 });
    waitIdle(function () {
      Q.qi++;
      if (Q.qi >= Q.qs.length) showDone(); else showQ();
    }, my, 900);
  }

  /* ---------------- stars + practice ---------------- */
  function starsFor(m) { return m === 0 ? 3 : m <= 2 ? 2 : 1; }
  function showDone() {
    var D = V.D, L = V.lesson, Q = V.quiz, n = starsFor(Q.mistakes), body = setPart('done');
    var m = ST.lessons[D.code] = ST.lessons[D.code] || {};
    var before = typeof m[L.id] === 'number' ? m[L.id] : 0;
    m[L.id] = Math.max(before, n); C.save();
    V.earned = n;
    var Ls = lessonsOf(D.code), nxt = Ls[V.idx + 1];
    body.innerHTML = '<div class="ldone"><div class="boomw dance">' + LART.boombox() + '</div>' +
      '<div class="dstars" id="doneStars" data-stars="' + n + '">' + LART.star3(n) + '</div>' +
      '<div class="dtext" lang="en">You did it!</div></div>';
    var row = C.el('div', { class: 'lctrls done-ctrls' });
    var pr = C.el('button', { class: 'lbig practice', id: 'practiceBtn', type: 'button', lang: 'en', 'aria-label': 'Practice this' }, ICON.mLetters + '<span>Practice this</span>');
    pr.addEventListener('click', function () { tap(); practice(); });
    row.appendChild(pr);
    if (nxt) {
      var nb = C.el('button', { class: 'lbig go', id: 'nextLesson', type: 'button', lang: 'en', 'aria-label': 'Next lesson' }, LART.play + '<span>Next lesson</span>');
      nb.addEventListener('click', function () { tap(); openLesson(V.idx + 1); });
      row.appendChild(nb);
    }
    var mp = C.el('button', { class: 'lbig mapb', id: 'doneMap', type: 'button', lang: 'en', 'aria-label': 'Back to the lesson map' }, LART.map + '<span>Map</span>');
    mp.addEventListener('click', function () { tap(); backToMap(); });
    row.appendChild(mp);
    body.appendChild(row);
    try { SFX.win(); } catch (e) { /* ignore */ }
    C.addStar(document.getElementById('doneStars'), n);
    if (!C.reduced()) C.confetti(80);
    C.buddy(n === 3 ? 'sticker' : 'cheer', n === 3 ? 'sticker-proud' : { maxRuns: 0, maxWait: 6000 });
  }
  function practice() {
    var D = V.D, L = V.lesson;
    window.LPWLetters.focus = { lang: D.code, chs: L.chs.slice() };
    window.LPW.goMode('letters');
  }

  MODES.lessons = {
    title: 'Lessons',
    render: function (root, D) { root.removeAttribute('data-sub'); renderPath(root, D); }

  };

  window.LPWLessons = {
    open: function (i) { if (!document.querySelector('#screen[data-mode="lessons"]')) window.LPW.goMode('lessons'); return openLesson(i); },
    lessons: lessonsOf, unlocked: unlocked, starsFor: starsFor,
    setUnlockAll: function (v) { ST.lessonsAll = !!v; C.save(); return ST.lessonsAll; },
    state: function () {
      if (!V) return { view: null };
      var o = { view: V.view, lang: V.lang, part: V.part || null, stars: JSON.parse(JSON.stringify(ST.lessons[V.lang] || {})), all: ST.lessonsAll };
      if (V.lesson) { o.lesson = V.lesson.id; o.idx = V.idx; o.chs = V.lesson.chs.slice(); }
      if (V.song) o.song = { hl: V.song.hl.slice(), ended: V.song.ended, words: V.song.words ? V.song.words.length : 0, bars: V.song.bars.length };
      if (V.quiz) {
        var q = V.quiz.qs[V.quiz.qi];
        o.quiz = { qi: V.quiz.qi, total: V.quiz.qs.length, mistakes: V.quiz.mistakes, type: q ? q.type : null, answer: q ? q.L.ch : null,
          types: V.quiz.qs.map(function (x) { return x.type; }), answers: V.quiz.answers.slice() };
      }
      if (V.earned != null) o.earned = V.earned;
      return o;
    }
  };
})();
