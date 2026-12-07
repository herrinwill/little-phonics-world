/* Round 3 kid upgrades:
   1. Letter tracing: a "Trace" button on the letter spotlight opens a big tracing board. The child traces the letter
      with a finger (or mouse); once most of the letter is covered it celebrates (star, confetti, Hoot) and replays the
      letter's own name -> sound -> "is for" flow. A light scribble only gets a gentle "keep going" wiggle.
   2. Grown-ups page behind a parent gate (press and HOLD the button for 3 seconds): progress per language (letters
      found as a dot trail, words built, bubbles popped, notes played, letters traced, stickers), and settings:
      Calm mode, Phonics Buddy, Parent Info.
   3. Calm mode (saved): no confetti / sparkles / bounces (it counts as reduced motion) and softer sound effects. */
(function () {
  var C = window.LPWCore, ST = C.ST;
  var MARKS = /^.[̀-֑ͯ-ׇัิ-ฺ็-๎]*/;

  /* ---------------- 1. tracing ---------------- */
  function traceChar(L) { var m = MARKS.exec(String(L.ch)); return m ? m[0] : String(L.ch).charAt(0); }
  var T = null; /* current tracing state (exposed for tests) */
  function openTrace(D, L, onWin) {
    closeTrace();
    var size = Math.max(220, Math.min(420, Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.62)));
    var ov = C.el('div', { id: 'traceBoard', class: 'trace-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Trace the letter', lang: 'en' });
    ov.innerHTML = '<div class="trace-card"><div class="trace-title">Trace the letter with your finger!</div>' +
      '<div class="trace-wrap" style="width:' + size + 'px;height:' + size + 'px"><canvas id="traceCanvas" width="' + size * 2 + '" height="' + size * 2 + '" style="width:' + size + 'px;height:' + size + 'px"></canvas></div>' +
      '<div class="trace-btns"><button type="button" class="tbtn" id="traceClear" aria-label="Try again">' + ICON_AGAIN + '<span>Try again</span></button>' +
      '<button type="button" class="tbtn done" id="traceDone" aria-label="Done">' + ICON_DONE + '<span>Done</span></button></div></div>';
    document.body.appendChild(ov);
    var cv = document.getElementById('traceCanvas'), g = cv.getContext('2d');
    var ch = traceChar(L), font = '900 ' + Math.round(size * 1.4) + 'px "Nunito","Segoe UI",Arial,"Noto Sans Hebrew","Noto Sans Thai",sans-serif';
    /* glyph mask on a coarse grid (cell = 6 css px) */
    var mk = document.createElement('canvas'); mk.width = size; mk.height = size;
    var mg = mk.getContext('2d');
    mg.font = font.replace(Math.round(size * 1.4) + 'px', Math.round(size * 0.7) + 'px'); mg.textAlign = 'center'; mg.textBaseline = 'middle';
    mg.fillStyle = '#000'; mg.fillText(ch, size / 2, size * 0.54);
    var px = mg.getImageData(0, 0, size, size).data, CELL = 6, W = Math.ceil(size / CELL), glyph = new Uint8Array(W * W), painted = new Uint8Array(W * W), gN = 0;
    for (var y = 0; y < W; y++) for (var x = 0; x < W; x++) {
      var sx = Math.min(size - 1, x * CELL + 3), sy = Math.min(size - 1, y * CELL + 3);
      if (px[(sy * size + sx) * 4 + 3] > 100) { glyph[y * W + x] = 1; gN++; }
    }
    function drawGuide() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ece7fb'; g.fillText(ch, size, size * 1.08);
      g.setLineDash([14, 14]); g.lineWidth = 5; g.strokeStyle = '#b9aef0'; g.strokeText(ch, size, size * 1.08); g.setLineDash([]);
    }
    drawGuide();
    T = { lang: D.code, ch: L.ch, size: size, glyphCells: gN, coverage: 0, outside: 0, done: false, strokes: 0 };
    var R = Math.max(2, Math.round(size * 0.05 / CELL)), last = null, hue = 0, down = false;
    function mark(x, y) {
      var cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
      for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
        var gx = cx + dx, gy = cy + dy; if (gx < 0 || gy < 0 || gx >= W || gy >= W || dx * dx + dy * dy > R * R) continue;
        painted[gy * W + gx] = 1;
      }
    }
    function score() {
      var hit = 0, all = 0;
      for (var i = 0; i < painted.length; i++) if (painted[i]) { all++; if (glyph[i]) hit++; }
      T.coverage = gN ? hit / gN : 0; T.outside = all ? (all - hit) / all : 0;
      return T;
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * size / r.width, y: (e.clientY - r.top) * size / r.height }; }
    function line(a, b) {
      g.setTransform(2, 0, 0, 2, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = size * 0.085;
      g.strokeStyle = 'hsl(' + (hue = (hue + 4) % 360) + ',90%,60%)';
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      var n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2)));
      for (var i = 0; i <= n; i++) mark(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n);
    }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); down = true; T.strokes++; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } last = pos(e); line(last, last); });
    cv.addEventListener('pointermove', function (e) { if (!down) return; var p = pos(e); line(last, p); last = p; });
    var up = function () {
      if (!down) return; down = false; score();
      if (T.done) return;
      if (T.coverage >= 0.6 && T.outside <= 0.7) win();
      else if (T.strokes >= 3 && T.coverage < 0.6) C.restart(cv.parentNode, 'wiggle'); /* gentle "keep going", never a buzzer */
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
    function win() {
      T.done = true;
      ov.classList.add('won');
      var p = ST.prog[D.code] = ST.prog[D.code] || {};
      p.traced = Array.isArray(p.traced) ? p.traced : [];
      if (p.traced.indexOf(L.ch) < 0) p.traced.push(L.ch);
      C.save();
      try { SFX.star(); } catch (e) { /* ignore */ }
      C.addStar(cv, 1);
      if (!C.reduced()) { var r = cv.getBoundingClientRect(); C.burst(r.left + r.width / 2, r.top + r.height / 2); C.confetti(40); }
      C.buddy('cheer', { maxRuns: 1, maxWait: 16000 });
      if (onWin) onWin();
    }
    document.getElementById('traceClear').addEventListener('click', function () {
      try { SFX.tap(); } catch (e) { /* ignore */ }
      painted.fill(0); T.coverage = T.outside = 0; T.done = false; T.strokes = 0; ov.classList.remove('won'); drawGuide();
    });
    document.getElementById('traceDone').addEventListener('click', function () { try { SFX.tap(); } catch (e) { /* ignore */ } closeTrace(); });
    /* test helper: centres of glyph cells in viewport coordinates, row by row */
    T.points = function (step) {
      var r = cv.getBoundingClientRect(), out = [], s = step || 1;
      for (var yy = 0; yy < W; yy += s) for (var xx = 0; xx < W; xx += s) if (glyph[yy * W + xx]) out.push([r.left + (xx * CELL + 3) * r.width / size, r.top + (yy * CELL + 3) * r.height / size]);
      return out;
    };
  }
  function closeTrace() { var o = document.getElementById('traceBoard'); if (o) o.remove(); }
  var ICON_AGAIN = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 24a14 14 0 1 1-4.1-9.9" fill="none" stroke="#7c5cff" stroke-width="6" stroke-linecap="round"/><path d="M36 6v10H26" fill="none" stroke="#7c5cff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_DONE = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#3ddc84"/><path d="M14 25l7 7 13-15" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_TRACE = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M20 80c10-30 25-50 40-55" fill="none" stroke="#ff9f1c" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 14"/><path d="M58 70l26-44 10 6-26 44-13 6z" fill="#ffc928" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/><path d="M84 26l4-6 10 6-4 6z" fill="#ff5a8a" stroke="#2b2350" stroke-width="4" stroke-linejoin="round"/></svg>';

  /* ---------------- 2. Grown-ups page + hold-for-3-seconds gate ---------------- */
  var HOLD = 3000;
  function gateButton() {
    var b = C.el('button', { type: 'button', id: 'grownupsBtn', class: 'gate-btn', 'aria-label': 'Grown-ups: hold for 3 seconds', lang: 'en' },
      '<span class="ring"></span>' + ICON.parent + '<span class="gl"><b>Grown-ups</b><small>Hold for 3 seconds</small></span>');
    var t = null, t0 = 0;
    function start(e) {
      if (e && e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      if (t) return;
      if (e && e.preventDefault) e.preventDefault();
      t0 = Date.now(); b.classList.add('holding');
      t = setTimeout(function () { t = null; b.classList.remove('holding'); try { SFX.tap(); } catch (x) { /* ignore */ } window.LPW.goMode('grownups'); }, HOLD);
    }
    function stop() {
      if (!t) return;
      clearTimeout(t); t = null; b.classList.remove('holding');
      if (Date.now() - t0 < HOLD) C.restart(b, 'wiggle'); /* let go early: a little wiggle, nothing opens */
    }
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, stop); });
    b.addEventListener('keydown', function (e) { if (!e.repeat) start(e); });
    b.addEventListener('keyup', stop);
    b.addEventListener('click', function (e) { e.preventDefault(); }); /* a quick tap does nothing */
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return b;
  }
  function toggleRow(id, label, on, fn) {
    var b = C.el('button', { type: 'button', id: id, class: 'gu-toggle', 'aria-pressed': String(!!on) }, '<span>' + label + '</span><b>' + (on ? 'On' : 'Off') + '</b>');
    b.addEventListener('click', function () { try { SFX.tap(); } catch (e) { /* ignore */ } var v = fn(); b.setAttribute('aria-pressed', String(v)); b.querySelector('b').textContent = v ? 'On' : 'Off'; });
    return b;
  }
  function lessonLine(code) {
    var Ls = (window.LPW_LESSONS || {})[code] || [], m = ST.lessons[code] || {};
    if (!Ls.length) return '';
    var doneN = Ls.filter(function (L) { return m[L.id] > 0; }).length, stars = Ls.reduce(function (n, L) { return n + (m[L.id] || 0); }, 0);
    return '<li class="gu-lessons"><b>' + doneN + ' of ' + Ls.length + '</b> lessons done (' + stars + ' of ' + (Ls.length * 3) + ' lesson stars)</li>';
  }
  MODES.grownups = {
    title: 'Grown-ups',
    render: function (root) {
      var langs = ['en', 'he', 'el', 'th', 'es'];
      var h = '<div class="screen-title"><span class="ico">' + ICON.parent + '</span><h1>Grown-ups</h1></div>' +
        '<p class="gu-intro" lang="en">Your child\'s progress on this device. Nothing is sent anywhere.</p><div class="gu-grid" lang="en">';
      langs.forEach(function (code) {
        var D = window.LPW_DATA[code], p = ST.prog[code] || {}, found = Array.isArray(p.letters) ? p.letters : [], traced = Array.isArray(p.traced) ? p.traced.length : 0;
        var stickers = ['letters', 'builder', 'bubbles', 'stage'].filter(function (m) { return ST.stickers[code + '-' + m]; }).length;
        var dots = D.letters.map(function (L, i) { return '<span class="dot' + (found.indexOf(L.ch) >= 0 ? ' on' : '') + '" style="--c:' + C.COLORS[i % C.COLORS.length] + '"></span>'; }).join('');
        h += '<section class="gu-card" data-lang="' + code + '"><h2><span class="gu-pill" style="background:' + D.color + '">' + C.esc(D.letters[0].ch.charAt(0)) + '</span>' + C.esc(D.en) + '</h2>' +
          '<div class="trail mini">' + dots + '</div><ul>' +
          '<li><b>' + found.length + ' of ' + D.letters.length + '</b> letters found</li>' +
          '<li><b>' + traced + '</b> letters traced</li>' +
          '<li><b>' + (p.builder || 0) + '</b> words built</li>' +
          '<li><b>' + (p.bubbles || 0) + '</b> bubbles popped</li>' +
          '<li><b>' + (p.stage || 0) + '</b> notes played</li>' +
          '<li><b>' + stickers + ' of 4</b> stickers</li>' + lessonLine(code) + '</ul></section>';
      });
      h += '</div><div class="gu-total" lang="en">' + ICON.star + '<span><b>' + ST.stars + '</b> stars in the Star Jar</span></div>' +
        '<h2 class="gu-h" lang="en">Settings</h2>';
      root.innerHTML = h;
      var set = C.el('div', { class: 'gu-settings', lang: 'en' });
      set.appendChild(toggleRow('calmToggle', 'Calm mode (fewer animations, softer sounds)', ST.calm, function () { C.setCalm(!ST.calm); return ST.calm; }));
      set.appendChild(toggleRow('guBuddy', 'Phonics Buddy (Hoot)', ST.buddy !== false, function () { var t = document.getElementById('buddyToggle'); if (t) t.click(); return ST.buddy !== false; }));
      set.appendChild(toggleRow('guLessons', 'Unlock all lessons', ST.lessonsAll, function () { ST.lessonsAll = !ST.lessonsAll; C.save(); return ST.lessonsAll; }));
      set.appendChild(toggleRow('guParent', 'Parent Info (transliterations and sounds)', ST.parent, function () { var t = document.getElementById('parentBtn'); if (t) t.click(); return ST.parent; }));
      root.appendChild(set);
      var back = C.el('button', { type: 'button', id: 'guBack', class: 'gu-back', lang: 'en', 'aria-label': 'Back to the games' }, ICON.home + '<span>Back to the games</span>');
      back.addEventListener('click', function () { try { SFX.tap(); } catch (e) { /* ignore */ } window.LPW.goMode('home'); });
      root.appendChild(back);
    }
  };

  window.LPWExtras = {
    openTrace: openTrace, closeTrace: closeTrace, traceChar: traceChar, ICON_TRACE: ICON_TRACE,
    gateButton: gateButton, HOLD: HOLD,
    trace: function () { return T; }
  };
})();
