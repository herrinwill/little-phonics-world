/* Lessons: which letters each lesson teaches, per language (every letter of every language is covered exactly once).
   Letters are listed by their `ch` in src/data-<lang>.js; the lesson path shows them in this order.
   English starts with the short vowels, then the consonants in A–Z order; the other languages follow their own alphabet order. */
(function () {
  var G = {
    en: [['Aa', 'Ee'], ['Ii', 'Oo', 'Uu'], ['Bb', 'Cc', 'Dd'], ['Ff', 'Gg', 'Hh'], ['Jj', 'Kk', 'Ll'], ['Mm', 'Nn', 'Pp'],
      ['Qq', 'Rr', 'Ss'], ['Tt', 'Vv', 'Ww'], ['Xx', 'Yy', 'Zz']],
    he: [['א', 'בּ', 'ג'], ['ד', 'ה', 'ו'], ['ז', 'ח', 'ט'], ['י', 'כּ', 'ל'], ['מ', 'נ', 'ס'], ['ע', 'פּ', 'צ'], ['ק', 'ר', 'שׁ', 'ת']],
    el: [['Αα', 'Ββ', 'Γγ'], ['Δδ', 'Εε', 'Ζζ'], ['Ηη', 'Θθ', 'Ιι'], ['Κκ', 'Λλ', 'Μμ'], ['Νν', 'Ξξ', 'Οο'], ['Ππ', 'Ρρ', 'Σσς'],
      ['Ττ', 'Υυ', 'Φφ'], ['Χχ', 'Ψψ', 'Ωω']],
    th: [['ก', 'ข', 'ค'], ['ง', 'จ', 'ช'], ['ด', 'ต', 'น'], ['บ', 'ป', 'พ'], ['ฟ', 'ม', 'ย'], ['ร', 'ล', 'ว'], ['ส', 'ห', 'อ']],
    es: [['Aa', 'Bb', 'Cc'], ['Dd', 'Ee', 'Ff'], ['Gg', 'Ii', 'Jj'], ['Ll', 'Mm', 'Nn'], ['Ññ', 'Oo', 'Pp'], ['Rr', 'Ss', 'Tt'], ['Uu', 'Vv', 'Zz']]
  };
  /* A few lessons get a friendlier English title than "A, E". */
  var NAMES = { 'en-1': 'Short vowels A and E', 'en-2': 'Short vowels I, O and U' };
  var OUT = {};
  Object.keys(G).forEach(function (code) {
    var D = window.LPW_DATA[code];
    OUT[code] = G[code].map(function (chs, i) {
      var letters = chs.map(function (ch) {
        for (var k = 0; k < D.letters.length; k++) if (D.letters[k].ch === ch) return D.letters[k];
        throw new Error('Lesson letter ' + ch + ' is not in ' + code);
      });
      var id = code + '-' + (i + 1);
      return { id: id, n: i + 1, chs: chs, letters: letters,
        title: NAMES[id] || 'Letters ' + chs.map(function (c) { return c.charAt(0); }).join(', ') };
    });
  });
  window.LPW_LESSONS = OUT;
})();
