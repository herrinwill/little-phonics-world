/* Lessons art (all original, inline SVG): a warm 70s cartoon look in bright kid colors.
   - sunburst(): orange / mustard / teal rays behind the stage
   - boombox(): "Boomer", the singing boombox narrator (speaker eyes, cassette smile, platform shoes)
   - letterPal(glyph, i, lang): a letter-band friend — a round letter body with big fluffy afro-style hair,
     bright round sunglasses-free eyes, and big platform shoes (each one a different bright color)
   - icon (home card), lock, star3(n) */
(function () {
  var NS = 'xmlns="http://www.w3.org/2000/svg"';
  var PAL = window.LPW_70S = { orange: '#ff8c1a', mustard: '#ffc93c', teal: '#1fb5a8', brown: '#7a3f1d', pink: '#ff5a8a', cream: '#fff3d6', purple: '#8e5bff', sky: '#4fc3f7', lime: '#9bd94a' };
  /* Hair and body pairs: never a brown blob — hair is bright (purple, pink, teal, orange, sky, lime). */
  var BODY = ['#ff8c1a', '#1fb5a8', '#ff5a8a', '#ffc93c', '#8e5bff', '#4fc3f7', '#9bd94a'];
  var HAIR = ['#8e5bff', '#ff5a8a', '#ffc93c', '#1fb5a8', '#ff8c1a', '#ff5a8a', '#8e5bff'];

  function sunburst() {
    var rays = '';
    for (var i = 0; i < 16; i++) {
      var a0 = (i / 16) * Math.PI * 2, a1 = ((i + 0.5) / 16) * Math.PI * 2, r = 160;
      var col = [PAL.orange, PAL.mustard, PAL.teal, PAL.pink][i % 4];
      rays += '<path d="M100 100L' + (100 + r * Math.cos(a0)).toFixed(1) + ' ' + (100 + r * Math.sin(a0)).toFixed(1) + 'L' +
        (100 + r * Math.cos(a1)).toFixed(1) + ' ' + (100 + r * Math.sin(a1)).toFixed(1) + 'Z" fill="' + col + '"/>';
    }
    return '<svg class="sunburst" ' + NS + ' viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="rays">' + rays + '</g>' +
      '<circle cx="100" cy="100" r="34" fill="' + PAL.mustard + '" stroke="#fff" stroke-width="5"/><circle cx="100" cy="100" r="20" fill="#ffe08a"/></svg>';
  }

  function shoes(cx, y, col) {
    return '<g class="shoes"><path d="M' + (cx - 30) + ' ' + y + 'h22a4 4 0 0 1 4 4v10h-30a6 6 0 0 1 4-14z" fill="' + col + '" stroke="' + PAL.brown + '" stroke-width="3"/>' +
      '<rect x="' + (cx - 32) + '" y="' + (y + 12) + '" width="28" height="8" rx="3" fill="' + PAL.cream + '" stroke="' + PAL.brown + '" stroke-width="3"/>' +
      '<path d="M' + (cx + 8) + ' ' + y + 'h22a6 6 0 0 1 4 14h-30v-10a4 4 0 0 1 4-4z" fill="' + col + '" stroke="' + PAL.brown + '" stroke-width="3"/>' +
      '<rect x="' + (cx + 4) + '" y="' + (y + 12) + '" width="28" height="8" rx="3" fill="' + PAL.cream + '" stroke="' + PAL.brown + '" stroke-width="3"/></g>';
  }

  function boombox() {
    return '<svg class="boomer" ' + NS + ' viewBox="0 0 200 190" role="img" aria-label="Boomer the singing boombox">' +
      '<path d="M60 40 Q100 4 140 40" fill="none" stroke="' + PAL.brown + '" stroke-width="9" stroke-linecap="round"/>' +
      '<line x1="150" y1="40" x2="176" y2="8" stroke="' + PAL.brown + '" stroke-width="4" stroke-linecap="round"/><circle cx="177" cy="7" r="6" fill="' + PAL.pink + '"/>' +
      '<g class="leg"><rect x="62" y="140" width="12" height="22" fill="' + PAL.brown + '"/><rect x="126" y="140" width="12" height="22" fill="' + PAL.brown + '"/></g>' +
      shoes(100, 158, PAL.teal) +
      '<rect x="14" y="36" width="172" height="110" rx="22" fill="' + PAL.orange + '" stroke="' + PAL.brown + '" stroke-width="5"/>' +
      '<rect x="24" y="46" width="152" height="18" rx="8" fill="' + PAL.mustard + '"/>' +
      '<g class="spk l"><circle cx="54" cy="96" r="30" fill="' + PAL.cream + '" stroke="' + PAL.brown + '" stroke-width="5"/><circle cx="54" cy="96" r="17" fill="#2b2350"/><circle cx="60" cy="89" r="6" fill="#fff"/></g>' +
      '<g class="spk r"><circle cx="146" cy="96" r="30" fill="' + PAL.cream + '" stroke="' + PAL.brown + '" stroke-width="5"/><circle cx="146" cy="96" r="17" fill="#2b2350"/><circle cx="152" cy="89" r="6" fill="#fff"/></g>' +
      '<rect class="mouth" x="82" y="100" width="36" height="26" rx="8" fill="#2b2350" stroke="' + PAL.brown + '" stroke-width="3"/>' +
      '<circle cx="92" cy="113" r="5" fill="' + PAL.mustard + '"/><circle cx="108" cy="113" r="5" fill="' + PAL.mustard + '"/>' +
      '<circle cx="36" cy="55" r="4" fill="' + PAL.pink + '"/><circle cx="50" cy="55" r="4" fill="' + PAL.teal + '"/><circle cx="164" cy="55" r="4" fill="' + PAL.pink + '"/></svg>';
  }

  /* Fluffy round hair made of overlapping circles (a bright "afro" puff), behind the round letter head. */
  function hair(col) {
    var c = '', pts = [[50, 22, 22], [28, 30, 18], [72, 30, 18], [18, 50, 15], [82, 50, 15], [36, 14, 15], [64, 14, 15], [50, 8, 14]];
    pts.forEach(function (p) { c += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="' + col + '"/>'; });
    return '<g class="hair">' + c + '<circle cx="40" cy="18" r="5" fill="#fff" opacity=".35"/></g>';
  }
  function letterPal(glyph, i, lang, dir) {
    var body = BODY[i % BODY.length], hc = HAIR[i % HAIR.length];
    return '<svg class="pal" ' + NS + ' viewBox="0 0 100 150" aria-hidden="true">' + hair(hc) +
      '<rect x="12" y="26" width="76" height="84" rx="34" fill="' + body + '" stroke="' + PAL.brown + '" stroke-width="4"/>' +
      '<g class="eyes"><circle cx="37" cy="42" r="8" fill="#fff" stroke="' + PAL.brown + '" stroke-width="2"/><circle cx="63" cy="42" r="8" fill="#fff" stroke="' + PAL.brown + '" stroke-width="2"/>' +
      '<circle cx="39" cy="44" r="4" fill="#2b2350"/><circle cx="65" cy="44" r="4" fill="#2b2350"/></g>' +
      '<path d="M42 54 Q50 62 58 54" fill="#fff" stroke="' + PAL.brown + '" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="86" rx="28" ry="19" fill="#fff" opacity=".28"/>' +
      '<g class="legs"><rect x="34" y="106" width="8" height="18" fill="' + PAL.brown + '"/><rect x="58" y="106" width="8" height="18" fill="' + PAL.brown + '"/></g>' +
      shoes(50, 122, hc) + '</svg>' +
      '<span class="pal-ch" lang="' + lang + '"' + (dir === 'rtl' ? ' dir="rtl"' : '') + '>' + glyph + '</span>';
  }

  var icon = '<svg ' + NS + ' viewBox="0 0 200 160" aria-hidden="true">' +
    '<g opacity=".95">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
      var a = Math.PI + (i / 7) * Math.PI, x = 100 + 95 * Math.cos(a), y = 150 + 95 * Math.sin(a), b = Math.PI + ((i + 0.5) / 7) * Math.PI;
      return i < 7 ? '<path d="M100 150L' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + (100 + 95 * Math.cos(b)).toFixed(1) + ' ' + (150 + 95 * Math.sin(b)).toFixed(1) + 'Z" fill="' + ['#ffc93c', '#fff3d6'][i % 2] + '"/>' : '';
    }).join('') + '</g>' +
    '<g transform="translate(38 46) scale(.62)">' +
    '<path d="M60 40 Q100 4 140 40" fill="none" stroke="#7a3f1d" stroke-width="9" stroke-linecap="round"/>' +
    '<rect x="14" y="36" width="172" height="110" rx="22" fill="#1fb5a8" stroke="#7a3f1d" stroke-width="6"/>' +
    '<circle cx="54" cy="96" r="30" fill="#fff3d6" stroke="#7a3f1d" stroke-width="5"/><circle cx="54" cy="96" r="16" fill="#2b2350"/>' +
    '<circle cx="146" cy="96" r="30" fill="#fff3d6" stroke="#7a3f1d" stroke-width="5"/><circle cx="146" cy="96" r="16" fill="#2b2350"/>' +
    '<rect x="82" y="100" width="36" height="24" rx="8" fill="#2b2350"/></g>' +
    '<g fill="#fff" stroke="#7a3f1d" stroke-width="3"><path d="M22 48v-30l16-4v30"/><circle cx="17" cy="48" r="7"/><circle cx="33" cy="44" r="7"/>' +
    '<path d="M170 40v-26l14-3v26"/><circle cx="165" cy="40" r="6"/><circle cx="179" cy="37" r="6"/></g></svg>';

  var lock = '<svg ' + NS + ' viewBox="0 0 48 48" aria-hidden="true"><path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#7a6fb0" stroke-width="5"/>' +
    '<rect x="9" y="20" width="30" height="22" rx="6" fill="#b9b0dd"/><circle cx="24" cy="30" r="3.5" fill="#fff"/></svg>';
  function star3(n) {
    var h = '';
    for (var i = 0; i < 3; i++) h += '<span class="st' + (i < n ? ' on' : '') + '">' + (window.ICON ? ICON.star : '★') + '</span>';
    return '<span class="stars3" aria-label="' + n + ' of 3 stars">' + h + '</span>';
  }
  var play = '<svg ' + NS + ' viewBox="0 0 48 48" aria-hidden="true"><path d="M16 10l24 14-24 14z" fill="#fff" stroke="#7a3f1d" stroke-width="3" stroke-linejoin="round"/></svg>';
  var replay = '<svg ' + NS + ' viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8a16 16 0 1 1-15 10" fill="none" stroke="#7a3f1d" stroke-width="5" stroke-linecap="round"/><path d="M4 10l6 10 10-6z" fill="#7a3f1d"/></svg>';
  var skip = '<svg ' + NS + ' viewBox="0 0 48 48" aria-hidden="true"><path d="M8 10l16 14-16 14zM24 10l16 14-16 14z" fill="#7a3f1d"/></svg>';
  var map = '<svg ' + NS + ' viewBox="0 0 48 48" aria-hidden="true"><path d="M6 40C14 30 10 22 20 20s16-8 22-14" fill="none" stroke="#7a3f1d" stroke-width="5" stroke-dasharray="6 5" stroke-linecap="round"/>' +
    '<circle cx="8" cy="38" r="6" fill="#ff8c1a"/><circle cx="24" cy="20" r="6" fill="#1fb5a8"/><circle cx="40" cy="8" r="6" fill="#ffc93c"/></svg>';

  window.LART = { sunburst: sunburst, boombox: boombox, letterPal: letterPal, icon: icon, lock: lock, star3: star3, play: play, replay: replay, skip: skip, map: map, PAL: PAL };
})();
