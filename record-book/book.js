/* Record book maker · the pages.
   RB.build(state) returns every page of the book as drawing steps (see engine.js).
   Pages are drawn from what the teacher typed; empty answers leave lines to fill in by hand. */
(function () {
  'use strict';
  var RB = window.RB = window.RB || {}, P = RBE.P;
  var X0 = 14, W = 182, BOT = 285, PT = 0.3528;

  RB.HOLIDAYS = {
    '2026/2027': [
      ['First mid-term holiday', 'Sun 18 to Sun 25 October 2026', [2026, 10, 18, 25]],
      ['Unity Day', 'Saturday 31 October 2026', [2026, 10, 31, 31]],
      ['Green March', 'Friday 6 November 2026', [2026, 11, 6, 6]],
      ['Independence Day', 'Wednesday 18 November 2026', [2026, 11, 18, 18]],
      ['Second mid-term holiday', 'Sun 6 to Sun 13 December 2026', [2026, 12, 6, 13]],
      ['New Year\'s Day', 'Friday 1 January 2027', [2027, 1, 1, 1]],
      ['Independence Manifesto', 'Monday 11 January 2027', [2027, 1, 11, 11]],
      ['Amazigh New Year', 'Thursday 14 January 2027', [2027, 1, 14, 14]],
      ['Mid-year holiday', 'Sun 24 to Sun 31 January 2027', [2027, 1, 24, 31]],
      ['Eid al-Fitr', '29 Ramadan to 2 Shawwal 1448, by the lunar calendar', null],
      ['Third mid-term holiday', 'Sun 21 to Sun 28 March 2027', [2027, 3, 21, 28]],
      ['Labour Day', 'Saturday 1 May 2027', [2027, 5, 1, 1]],
      ['Fourth mid-term holiday', 'Sun 9 to Sun 16 May 2027', [2027, 5, 9, 16]],
      ['Eid al-Adha', '9 to 11 Dhu al-Hijjah 1448, by the lunar calendar', null],
      ['Hijri New Year', '1 Muharram 1449, by the lunar calendar', null]
    ]
  };
  RB.DEFAULT_RULES = [
    'Come to class on time and ready to learn.',
    'Bring your book, your copybook and your pens to every lesson.',
    'Speak English as much as you can.',
    'Listen when the teacher or a classmate is speaking.',
    'Raise your hand before you speak.',
    'Respect your classmates, your teacher and the classroom.',
    'Keep your phone switched off and out of sight.',
    'Do your homework and hand it in on time.'
  ];
  RB.DEFAULT_QUOTE = 'Tell me and I forget. Teach me and I remember. Involve me and I learn.';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  RB.DAYS = DAYS;
  RB.SLOTS = {
    a: ['8 – 9', '9 – 10', '10 – 11', '11 – 12', '2 – 3', '3 – 4', '4 – 5', '5 – 6'],
    b: ['8:30 – 9:30', '9:30 – 10:30', '10:30 – 11:30', '11:30 – 12:30', '2:30 – 3:30', '3:30 – 4:30', '4:30 – 5:30', '5:30 – 6:30'],
    c: ['', '', '', '', '', '', '', '']
  };
  var ARABIC = /[\u0590-\u08ff\ufb1d-\ufefc]/;

  /* the names of a class, from whatever was pasted: a column from Excel, a Massar list with its numbers, codes and dates.
     Kept: the words of the name. Dropped: heading lines, row numbers, Massar codes, dates, boy/girl columns. */
  var NUM = '0-9\u0660-\u0669\u06f0-\u06f9';
  var RE_NUM = new RegExp('^[' + NUM + ']+$'), RE_LEAD = new RegExp('^\\(?[' + NUM + ']+[.)\\-–—:،,/]+');
  var RE_DATE = new RegExp('^[' + NUM + ']{1,4}[/.\\-][' + NUM + ']{1,2}[/.\\-][' + NUM + ']{1,4}$'), RE_CODE = /^[A-Za-z]{1,2}\d{7,11}$/;
  var RE_PUNCT = /^[\-–—.:،,;|/\\()°*#]+$/;
  var HEAD_STRONG = /^(nom|noms|prenom|prenoms|name|names|n|no|num|numero|nr|code|massar|eleve|eleves|student|students|id|matricule|اسم|الاسم|الإسم|النسب|رقم|الرقم|التلميذ|التلاميذ|ر\.ت|رت)$/;
  var HEAD_WEAK = /^(et|and|de|du|of|the|full|first|last|family|complet|date|naissance|birth|sexe|genre|gender|list|liste|ordre|order|lieu|place|des|les|la|le|classe|class|الكامل|الولادة|مكان|رمز|و|الترتيبي|الشخصي|العائلي|مسار|تاريخ|الازدياد|الجنس|النوع|لائحة)$/;
  var RE_SEX = /^(m|f|g|h|garcon|fille|male|female|boy|girl|ذكر|أنثى|انثى)$/;
  var RE_NAMECOL = /^(nom|noms|prenom|prenoms|name|names|الاسم|الإسم|النسب)$/;
  var RE_TITLE = /^\s*(classe|class|groupe|group|niveau|level|ann[ée]e scolaire|school year|[ée]tablissement|school|mati[èe]re|subject|professeur|teacher|القسم|المستوى|السنة الدراسية|المؤسسة|المادة|الأستاذ|الأستاذة)\s*[:：]/i;
  function plainWord(w) { return w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[°º.:]+$/, '').replace(/^و?(?=(ال)?[إأ]?(الاسم|الإسم|النسب))/, '').replace(/^(ال)?إ(?=سم$|زدياد$)/, '$1ا'); }
  function headWords(text) {
    var strong = 0, head = 0, n = 0, name = 0;
    text.replace(/\u00a0/g, ' ').split(/[\s\t;|/]+/).forEach(function (w) {
      var pw = plainWord(w.replace(/^[\-–(]+|[)\-–]+$/g, ''));
      if (!pw || RE_PUNCT.test(pw)) return;
      n++; if (HEAD_STRONG.test(pw)) { strong++; head++; } else if (HEAD_WEAK.test(pw)) head++;
      if (RE_NAMECOL.test(pw)) name++;
    });
    return { is: strong > 0 && head === n, name: name };
  }
  RB.students = function (cls) {
    var out = [], keep = null;
    String(cls.students || '').split(/\r?\n/).forEach(function (line) {
      if (RE_TITLE.test(line)) return;
      var cells = line.split(/\t|;|\|/), words = [];
      if (headWords(line).is) {                       // a heading line: remember which columns hold the name
        keep = null;
        if (cells.length > 1) { var k = []; cells.forEach(function (c, i) { if (headWords(c).name) k.push(i); }); if (k.length) keep = { cols: k, n: cells.length }; }
        return;
      }
      function read(use) {
        words = [];
        use.forEach(function (cell) {
        cell.replace(/\u00a0/g, ' ').trim().split(/\s+/).forEach(function (w) {
          if (!RE_DATE.test(w)) w = w.replace(RE_LEAD, '');
          if (!w || RE_NUM.test(w) || RE_DATE.test(w) || RE_CODE.test(w) || RE_PUNCT.test(w)) return;
            if (cells.length > 1 && RE_SEX.test(plainWord(w)) && cell.trim() === w) return;
            words.push(w);
          });
        });
      }
      if (keep && cells.length === keep.n) read(keep.cols.map(function (i) { return cells[i]; }));
      if (!words.length) read(cells);
      if (words.length) out.push(words.join(' ').replace(/^[\-–—.:،,]+\s*|\s*[\-–—:،,]+$/g, ''));
    });
    return out.filter(Boolean);
  };
  RB.perPage = function (p) { return +String(p.layout || 'b4').slice(1) || 4; };
  RB.lessons = function (p) { return (p.daily || 0) * RB.perPage(p); };
  /* the levels taught, one yearly plan each: from the classes, else as many empty sets as asked */
  RB.levels = function (S) {
    var seen = {}, out = [];
    (S.classes || []).forEach(function (c) {
      var lv = (c.level || '').trim(), bk = (c.book || '').trim(), k = (lv + '|' + bk).toLowerCase();
      if ((lv || bk) && !seen[k]) { seen[k] = 1; out.push({ level: lv, book: bk }); }
    });
    if (!out.length) for (var i = 0; i < Math.max(1, S.p.planSets || 1); i++) out.push({ level: '', book: '' });
    return out;
  };

  /* ------------------------------------------------------------ building blocks, in the look of the design */
  function Kit(g, T, X) {
    var c = T.c, f = T.f, K = {};
    function ruleSt(col) { return { stroke: col || c.rule, sw: T.rule.sw, dash: T.rule.dash, cap: T.rule.cap }; }
    K.rule = function (x1, y, x2, col) { g.line(x1, y, x2, y, ruleSt(col)); };
    /* a small label; returns its width */
    K.lab = function (text, x, y, o) {
      o = o || {}; var w;
      if (T.lab === 'pill' || T.lab === 'chip') {
        if (o.plain) return g.text(text, x, y, { font: f.bb, size: o.size || 7, fill: T.lab === 'pill' ? c.acc : c.ink, upper: true, ls: 0.1 });
        w = RBE.width(text.toUpperCase(), f.bb, 7 * PT, 0.1 * 7 * PT);
        g.rect(x, y - 3.7, w + 4.4, 5.2, { fill: T.lab === 'pill' ? c.acc : c.acc, r: T.lab === 'pill' ? 2.6 : 0 });
        g.text(text, x + 2.2, y, { font: f.bb, size: 7, fill: T.lab === 'pill' ? '#ffffff' : c.ink, upper: true, ls: 0.1 });
        return w + 4.4;
      }
      if (T.lab === 'italic') return g.text(text + (o.colon === false ? '' : ' :'), x, y, { font: f.hi, size: o.size || 9, fill: c.pri });
      if (T.lab === 'mono') return g.text(text, x, y, { font: f.bb, size: o.size || 7, fill: c.ink, upper: true, ls: 0.1 });
      return g.text(text, x, y, { font: f.bb, size: o.size || 7, fill: o.fill || c.pri, upper: true, ls: 0.12 });
    };
    /* section heading with a line; returns the y where content can start */
    K.sub = function (text, x, y, w) {
      var lw;
      if (T.lab === 'italic') lw = g.text(text, x, y, { font: f.h, size: 13.5, fill: c.pri });
      else if (T.lab === 'chip') { lw = RBE.width(text.toUpperCase(), f.h, 8.5 * PT, 0.06 * 8.5 * PT); g.rect(x, y - 4.6, lw + 5, 6.4, { fill: c.acc }); g.text(text, x + 2.5, y, { font: f.h, size: 8.5, fill: c.ink, upper: true, ls: 0.06 }); lw += 5; }
      else if (T.lab === 'mono') lw = g.text(text, x, y, { font: f.h, size: 11.5, fill: c.ink, upper: true, ls: 0.06 });
      else if (T.lab === 'pill') lw = g.text(text, x, y, { font: f.h, size: 12.5, fill: c.acc });
      else lw = g.text(text, x, y, { font: f.h === 'fr6' ? f.h : f.bb, size: f.h === 'fr6' ? 11.5 : 8.6, fill: c.pri, upper: f.h !== 'fr6', ls: f.h === 'fr6' ? 0 : 0.16 });
      g.line(x + lw + 2.5, y - 1.2, x + w, y - 1.2, { stroke: T.lab === 'chip' ? c.ink : c.grid, sw: T.lab === 'chip' ? 0.5 : 0.25 });
      return y + 3.6;
    };
    /* label, then a line to write on (or the typed value) */
    K.field = function (label, x, y, w, value) {
      var lw = K.lab(label, x, y, { plain: true });
      K.rule(x + lw + 1.6, y + 0.9, x + w);
      if (value) g.text(value, x + lw + 3, y - 0.1, { font: f.bb, size: 9.5, fill: c.ink, maxW: w - lw - 4 });
    };
    K.lines = function (x, y, w, n, gap) { for (var i = 1; i <= n; i++) K.rule(x, y + i * gap, x + w); return y + n * gap; };
    K.check = function (label, x, y) {
      g.rect(x, y - 2.5, 2.7, 2.7, { stroke: c.ink, sw: 0.25, r: T.r ? 0.5 : 0 });
      return 4 + g.text(label, x + 4, y, { font: f.b, size: 7.8, fill: c.ink }) + 4;
    };
    /* a framed box with a label; returns the y of its first free line */
    K.card = function (x, y, w, h, label) {
      if (T.key === 'garden') g.rect(x, y, w, h, { fill: c.soft, r: 3 });
      else g.rect(x, y, w, h, { stroke: T.th === 'box' || T.lab === 'chip' ? c.ink : T.lab === 'italic' ? c.pri : c.grid, sw: T.lab === 'chip' ? 0.5 : 0.3, r: T.r });
      if (!label) return y + 3;
      if (T.lab === 'pill') { K.lab(label, x + 3, y + 1.4); return y + 7; }
      if (T.lab === 'chip') { K.lab(label, x, y + 3.5); return y + 8; }
      K.lab(label, x + 2.6, y + 5.2, { colon: false });
      return y + 8;
    };
    /* table. cols: [{l, w, a, v}] (w in mm, missing = share the rest; a = 'l' left; v = heading written upwards)
       rows: a number of empty rows, or an array of arrays. o: rowH, headH, size, noHead, bold (first column) */
    K.table = function (x, y, w, cols, rows, o) {
      o = o || {};
      var fixed = 0, flex = 0, i, j;
      cols.forEach(function (cl) { if (cl.w) fixed += cl.w; else flex++; });
      var fw = flex ? (w - fixed) / flex : 0, xs = [x];
      cols.forEach(function (cl) { xs.push(xs[xs.length - 1] + (cl.w || fw)); });
      var n = typeof rows === 'number' ? rows : rows.length, rowH = o.rowH || 7, headH = o.noHead ? 0 : (o.headH || 7.5), H = headH + n * rowH;
      var hs = o.headSize || 7, hcol = T.th === 'fill' ? c.onPri : T.th === 'soft' ? c.pri : c.ink;
      if (!o.noHead) {
        if (T.th === 'fill' || T.th === 'soft') {
          g.path(RBE.P.toprect(x, y, w, headH, T.r), { fill: T.th === 'fill' ? c.pri : c.soft });   // one shape: no white patch laid over it, so no ghost line under the heading
        } else if (T.th === 'line') { g.line(x, y, x + w, y, { stroke: c.pri, sw: 0.7 }); g.line(x, y + headH, x + w, y + headH, { stroke: c.pri, sw: 0.4 }); }
        cols.forEach(function (cl, k) {
          var cx = (xs[k] + xs[k + 1]) / 2, cw = xs[k + 1] - xs[k], st = { font: f.bb, size: hs, fill: hcol, upper: T.lab !== 'italic', ls: T.lab === 'italic' ? 0 : 0.06 };
          if (T.lab === 'italic') { st.font = f.bb; st.size = hs + 1.2; }
          if (!cl.l) return;
          if (cl.v) { g.text(cl.l, cx + st.size * PT * 0.36, y + headH - 1.6, Object.assign(st, { rot: -90, maxW: headH - 2.6 })); return; }
          var parts = cl.l.split('\n'), z = st.size * PT, y0 = y + headH / 2 + z * 0.36 - (parts.length - 1) * z * 0.62;
          parts.forEach(function (pt, q) {
            if (cl.a === 'l') g.text(pt, xs[k] + 1.8, y0 + q * z * 1.24, Object.assign({ maxW: cw - 3 }, st));
            else g.text(pt, cx, y0 + q * z * 1.24, Object.assign({ anchor: 'middle', maxW: cw - 1.6 }, st));
          });
        });
      }
      if (!o.noHead && T.th !== 'line' && T.th !== 'box') cols.forEach(function (cl, k) {
        if (cl.open) g.rect(xs[k], y + 0.3, xs[k + 1] - xs[k], headH - 0.3, { fill: '#ffffff', stroke: c.grid, sw: 0.2 });
      });
      if (!o.noHead && T.th === 'fill') {                    // the date boxes of a filled heading get a firm foot line
        var o1 = -1, o2 = -1; cols.forEach(function (cl, k) { if (cl.open) { if (o1 < 0) o1 = k; o2 = k; } });
        if (o1 >= 0) g.line(xs[o1], y + headH, xs[o2 + 1], y + headH, { stroke: c.pri, sw: 0.3 });
      }
      if (o.zebra && !T.bw) for (i = 1; i < n; i += 2) g.rect(x, y + headH + i * rowH, w, rowH, { fill: c.soft, op: T.key === 'garden' ? 0.6 : 0.55 });
      for (i = 1; i < n; i++) g.line(x, y + headH + i * rowH, x + w, y + headH + i * rowH, { stroke: c.grid, sw: 0.2 });
      for (j = 1; j < cols.length; j++) {
        g.line(xs[j], y + headH, xs[j], y + H, { stroke: c.grid, sw: 0.2 });
        if (!o.noHead && T.th === 'line' && cols.some(function (cl) { return cl.open; })) g.line(xs[j], y, xs[j], y + headH, { stroke: c.grid, sw: 0.2 });   // a table with date boxes: every column line runs through the heading
        if (!o.noHead && T.th !== 'line') g.line(xs[j], y, xs[j], y + headH, (T.th === 'fill' && !cols[j].open && !cols[j - 1].open) ? { stroke: '#ffffff', sw: 0.2, op: 0.55 } : { stroke: c.grid, sw: 0.2 });   // the same line as in the rows, from the top edge to the heading's foot
      }
      if (T.th === 'line') { g.line(x, y + H, x + w, y + H, { stroke: c.pri, sw: 0.4 }); if (o.noHead) g.line(x, y, x + w, y, { stroke: c.pri, sw: 0.4 }); }
      else {
        g.rect(x, y, w, H, { stroke: T.th === 'box' ? c.ink : T.th === 'soft' ? c.rule : c.pri, sw: T.th === 'box' ? 0.45 : 0.3, r: T.r });
        if (!o.noHead && T.th !== 'fill') g.line(x, y + headH, x + w, y + headH, { stroke: T.th === 'box' ? c.ink : c.rule, sw: T.th === 'box' ? 0.45 : 0.3 });
      }
      if (typeof rows !== 'number') rows.forEach(function (row, ri) {
        row.forEach(function (v, k) {
          if (v == null || v === '') return;
          var cw = xs[k + 1] - xs[k], size = o.size || 8, by = y + headH + ri * rowH + rowH / 2 + size * PT * 0.36;
          var st = { font: (k === 0 && o.bold) || cols[k].b ? f.bb : f.b, size: size, fill: cols[k].mute ? c.mute : c.ink, maxW: cw - 2.4 };
          v = String(v);
          if (cols[k].wrap && v.indexOf(' ') > 0 && RBE.width(v, st.font, size * PT, 0) > st.maxW * Math.max(1, Math.min(1.12, size / 7))) {
            if (cols[k].a !== 'l') { var hh = (xs[k] + xs[k + 1]) / 2; g.fit(v, hh, by, Object.assign(st, { anchor: 'middle', grow: 'mid', lines: rowH > 12 && RBE.wrap(v, st.font, 7 * PT, st.maxW).length > 2 ? 3 : 2 })); return; }
            /* a very long name: two lines instead of tiny letters */
            var ws = v.split(' '), best = 1, bd = 1e9, full = RBE.width(v, st.font, size * PT, 0);
            for (var q = 1; q < ws.length; q++) { var d = Math.abs(RBE.width(ws.slice(0, q).join(' '), st.font, size * PT, 0) - full / 2); if (d < bd) { bd = d; best = q; } }
            var z2 = Math.min(size, Math.max(6.2, rowH / 2 / PT * 0.9)), cy = y + headH + ri * rowH + rowH / 2, ar = ARABIC.test(v);
            [ws.slice(0, best).join(' '), ws.slice(best).join(' ')].forEach(function (ln, li) {
              g.text(ln, ar ? xs[k + 1] - 1.6 : xs[k] + 1.6, cy + (li ? 0.92 : -0.14) * z2 * PT, Object.assign({}, st, { size: z2, anchor: ar ? 'end' : 'start' }));
            });
            return;
          }
          if (ARABIC.test(v)) g.text(v, xs[k + 1] - 1.6, by, Object.assign(st, { anchor: 'end', size: size + 1 }));
          else if (cols[k].a === 'l') g.text(v, xs[k] + 1.6, by, st);
          else g.text(v, (xs[k] + xs[k + 1]) / 2, by, Object.assign(st, { anchor: 'middle' }));
        });
      });
      K.xs = xs;
      return y + H;
    };
    K.g = g; K.T = T; K.c = c; K.f = f;
    return K;
  }

  /* ------------------------------------------------------------ the pages */
  function mk(X, title, sub, draw) {
    var g = new RBE.G(), K = Kit(g, X.T, X), top = X.T.header(g, X, title, sub);
    draw(K, g, top);
    return g;
  }
  function bare(X, fn) { var g = new RBE.G(); fn(g, X); return g; }

  function pgQuote(X) {
    return bare(X, function (g) {
      var T = X.T, c = T.c, q = X.S.quote || RB.DEFAULT_QUOTE;
      if (T.key === 'atlas') RB.art.needle(g, 105, 96, 7, c.pri, c.acc);
      else if (T.key === 'zellige') RB.art.khatam(g, 105, 96, 7, c.pri, c.gold);
      else if (T.key === 'garden') RB.art.branch(g, 92, 100, 118, 92, 3, [c.sage, c.pri, c.acc], { n: 5, s: 0.9 });
      else if (T.key === 'studio') g.rect(98, 89, 14, 14, { fill: c.acc });
      else RB.art.fleuron(g, 105, 96, 60, c.pri);
      var qt = '“' + q + '”', qs = 19, room = 148, lines = function () { return RBE.wrap(qt, T.f.hi, qs * PT, 130).length; };
      while (qs > 9.5 && lines() * qs * PT * 1.5 > (qs > 15 ? 82 : room)) qs -= 0.5;            // a long quotation is set smaller instead of being cut
      var mx = Math.floor(room / (qs * PT * 1.5)); if (lines() > mx) RBE.cuts.push(q);
      var y = g.para(qt, 40, 124, 130, { font: T.f.hi, size: qs, lh: 1.5, fill: c.pri, anchor: 'middle', maxLines: mx });
      g.line(93, y + 2, 117, y + 2, { stroke: c.acc, sw: 0.8 });
      g.text('A teacher\'s promise', 105, y + 12, { font: T.f.bb, size: 7.5, fill: c.mute, anchor: 'middle', upper: true, ls: 0.3 });
    });
  }

  function pgTeacher(X) {
    var t = X.S.t;
    return mk(X, 'The Teacher', 'Information card', function (K, g, y) {
      var cols = [{ w: 54, a: 'l', b: 1 }, { a: 'l' }], ph = X.photo ? 44 : 0, r1, r2, r3;
      r1 = [['Full name', X.name], ['Professional number (PPR)', t.ppr], ['National identity card (CIN)', ''], ['Subject', X.subject], ['Cycle', X.level], ['Date of recruitment', t.recruit], ['Grade and step', t.grade], ['Last inspection mark and date', '']];
      r2 = [['Regional academy', X.acad], ['Provincial directorate', X.dir], ['School', X.school], ['Town or commune', t.city], ['Headmaster', ''], ['Inspector', ''], ['School year', X.year]];
      r3 = [['Phone', t.phone], ['Email', t.email], ['Address', '']];
      y = K.sub('Personal and professional information', X0, y + 2, W);
      if (ph) {
        var py = y + 1, pw = 38, pxx = X0 + W - pw, phh = 8.6 * 6 - 2;
        g.image(X.photo, pxx, py, pw, phh, { clip: X.T.r ? P.rrect(pxx, py, pw, phh, 3) : P.rect(pxx, py, pw, phh), fy: 0 });
        g.path(X.T.r ? P.rrect(pxx, py, pw, phh, 3) : P.rect(pxx, py, pw, phh), { stroke: K.c.pri, sw: 0.4 });
        K.table(X0, y + 1, W - ph, cols, r1.slice(0, 6), { noHead: true, rowH: 8.6, size: 9 });
        y = K.table(X0, y + 1 + 8.6 * 6 + 0.0, W, cols, r1.slice(6), { noHead: true, rowH: 8.6, size: 9 });
      } else y = K.table(X0, y + 1, W, cols, r1, { noHead: true, rowH: 8.6, size: 9 });
      y = K.sub('School', X0, y + 11, W);
      y = K.table(X0, y + 1, W, cols, r2, { noHead: true, rowH: 8.6, size: 9 });
      y = K.sub('Contact', X0, y + 11, W);
      y = K.table(X0, y + 1, W, cols, r3, { noHead: true, rowH: 8.6, size: 9 });
      var cy = K.card(X0, y + 8, W, BOT - y - 8, 'Qualifications and training');
      K.lines(X0 + 4, cy + 1, W - 8, Math.floor((BOT - cy - 4) / 7.4), 7.4);
    });
  }

  function holidaySet(X) {
    var set = {}, list = RB.HOLIDAYS[X.S.year] || [];
    list.forEach(function (h) { if (h[2]) for (var d = h[2][2]; d <= h[2][3]; d++) set[h[2][0] + '-' + h[2][1] + '-' + d] = 1; });
    return set;
  }
  function pgCalendar(X) {
    return mk(X, 'School Calendar', X.year, function (K, g, y) {
      var c = K.c, f = K.f, hol = holidaySet(X), y1 = X.y1, cw = 56, gapx = 7, ch = 60.5, accT = X.T.key === 'studio' ? c.ink : (c.accT || c.acc);
      for (var m = 0; m < 12; m++) {
        var mon = (8 + m) % 12, yr = mon >= 8 ? y1 : y1 + 1, x = X0 + (m % 3) * (cw + gapx), yy = y + Math.floor(m / 3) * ch;
        var lw = g.text(MONTHS[mon], x, yy + 5, { font: f.h, size: 11.5, fill: c.pri, upper: X.T.lab === 'chip' || X.T.lab === 'mono' });
        g.text(String(yr), x + cw, yy + 5, { font: f.b, size: 7.5, fill: c.mute, anchor: 'end' });
        g.line(x, yy + 7.2, x + cw, yy + 7.2, { stroke: c.acc, sw: 0.5 });
        'MTWTFSS'.split('').forEach(function (d, i) { g.text(d, x + (i + 0.5) * 8, yy + 13, { font: f.bb, size: 7, fill: i === 6 ? accT : c.mute, anchor: 'middle' }); });
        var first = (new Date(yr, mon, 1).getDay() + 6) % 7, nd = new Date(yr, mon + 1, 0).getDate();
        for (var d = 1; d <= nd; d++) {
          var k = first + d - 1, cx = x + (k % 7 + 0.5) * 8, cy = yy + 19.6 + Math.floor(k / 7) * 6.7, isH = hol[yr + '-' + (mon + 1) + '-' + d], sun = k % 7 === 6;
          if (isH) g.circle(cx, cy - 1.25, 3, X.T.bw ? { stroke: c.ink, sw: 0.3 } : { fill: X.T.key === 'studio' ? c.acc : c.soft, stroke: X.T.key === 'studio' ? null : c.acc, sw: 0.25 });
          g.text(String(d), cx, cy, { font: isH || sun ? f.bb : f.b, size: 7.6, fill: sun && !X.T.bw ? accT : c.ink, anchor: 'middle' });
        }
      }
      var ly = y + 4 * ch + 3;
      if (RB.HOLIDAYS[X.S.year]) {
        g.circle(X0 + 2.5, ly - 1.1, 2.4, X.T.bw ? { stroke: c.ink, sw: 0.3 } : { fill: X.T.key === 'studio' ? c.acc : c.soft, stroke: X.T.key === 'studio' ? null : c.acc, sw: 0.25 });
        g.text('School holiday. Religious holidays follow the lunar calendar: add them when the dates are announced.', X0 + 7, ly, { font: f.b, size: 7.6, fill: c.mute });
      } else g.text('Circle the school holidays when the official calendar is published.', X0, ly, { font: f.b, size: 7.6, fill: c.mute });
    });
  }
  function pgHolidays(X) {
    return mk(X, 'Holidays', X.year, function (K, g, y) {
      var list = RB.HOLIDAYS[X.S.year], cols = [{ l: 'Holiday', w: 80, a: 'l', b: 1 }, { l: 'Dates', a: 'l' }];
      y = K.sub('School holidays', X0, y + 2, W);
      y = K.table(X0, y + 1, W, cols, list ? list.map(function (h) { return [h[0], h[1]]; }) : 14, { rowH: 8.8, size: 9 });
      if (list) g.text('Taken from the ministry\'s school calendar. Check it against the copy your school received.', X0, y + 5, { font: K.f.b, size: 7.4, fill: K.c.mute });
      y = K.sub('My own dates to remember', X0, y + 15, W);
      K.table(X0, y + 1, W, [{ l: 'Date', w: 36 }, { l: 'Event', a: 'l' }], Math.floor((BOT - y - 9) / 9.2), { rowH: 9.2 });
    });
  }

  function pgTimetable(X) {
    var S = X.S;
    return mk(X, 'Timetable and Classes', '', function (K, g, y) {
      var slots = RB.SLOTS[S.slots] || RB.SLOTS.b, cols = [{ l: 'Time', w: 24, b: 1 }].concat(DAYS.map(function (d) { return { l: d, wrap: 3 }; }));
      function rows(a, b) {
        var out = [];
        for (var s = a; s < b; s++) out.push([slots[s]].concat(DAYS.map(function (d, di) { return (S.tt || {})[di + '-' + s] || ''; })));
        return out;
      }
      y = K.sub('Weekly timetable', X0, y + 2, W);
      y = K.table(X0, y + 1, W, cols, rows(0, 4), { rowH: 14, size: 9.5 });
      g.text('Midday break', 105, y + 4.3, { font: K.f.bb, size: 7, fill: K.c.mute, anchor: 'middle', upper: true, ls: 0.3 });
      y = K.table(X0, y + 6.4, W, cols, rows(4, 8), { rowH: 14, size: 9.5, noHead: true });
      y = K.sub('My classes', X0, y + 12, W);
      var cl = S.classes.map(function (c, i) { var n = RB.students(c).length; return [i + 1, c.name, c.level, c.book, n || '', '', '']; });
      while (cl.length < 8) cl.push([cl.length + 1, '', '', '', '', '', '']);
      y = K.table(X0, y + 1, W, [{ l: 'No.', w: 10 }, { l: 'Class', w: 30, b: 1, wrap: 1 }, { l: 'Level and stream', a: 'l', wrap: 1 }, { l: 'Textbook', w: 42, a: 'l', wrap: 1 }, { l: 'Students', w: 18 }, { l: 'Room', w: 16 }, { l: 'Hours\na week', w: 16 }], cl, { rowH: 8.6, headH: 9, size: 8.6 });
      K.field('Total hours a week', X0, y + 9, 70); K.field('Coordinator of the subject', X0 + 80, y + 9, 102);
    });
  }

  function pgPlan(X, sem, lv) {
    return mk(X, 'Yearly Plan', 'Semester ' + sem, function (K, g, y) {
      K.field('Level', X0, y + 3, 96, lv && lv.level); K.field('Textbook', X0 + 102, y + 3, 80, lv && lv.book);
      var n = 21, top = y + 9;
      K.table(X0, top, W, [{ l: 'Week', w: 13 }, { l: 'Dates', w: 26 }, { l: 'Unit and theme', a: 'l' }, { l: 'Lessons and skills', w: 58, a: 'l' }, { l: 'Assessment', w: 30 }], n, { rowH: (BOT - top - 7.5) / n });
    });
  }

  function pgRules(X) {
    return mk(X, 'Classroom Rules', 'Our agreement', function (K, g, y) {
      var c = K.c, f = K.f, rules = X.S.rules && X.S.rules.length ? X.S.rules : RB.DEFAULT_RULES, n = Math.max(10, rules.length), top = y + 4, space = BOT - 30 - y - 4, tw = W - 12;
      /* every rule is printed in full: as many lines as it needs, smaller letters when there are many, never a cut */
      var size = 11.5, rows, sum, need = function () {
        rows = []; sum = 0;
        for (var i = 0; i < n; i++) {
          var r = rules[i], z = r && ARABIC.test(r) ? size + 0.5 : size, ln = r ? RBE.wrap(r, f.b, z * PT, tw - 1) : [], hh = Math.max(size * 0.72, ln.length * z * PT * 1.3 + size * 0.24);
          rows.push({ t: ln, z: z, h: hh, ar: r && ARABIC.test(r) }); sum += hh;
        }
        return sum;
      };
      while (need() > space && size > 7.5) size -= 0.25;
      if (sum > space) {                                            // more than one page can hold: say so, print what fits
        var used = 0, keep = 0; while (keep < n && used + rows[keep].h <= space) used += rows[keep++].h;
        rules.slice(keep).forEach(function (r) { RBE.cuts.push(r); });
        n = keep; rows.length = n; sum = used;
      }
      var even = Math.min(18.5, space / n), fits = rows.every(function (r) { return r.h <= even; }), extra = Math.max(0, Math.min(18.5 * n, space) - sum) / n, yy = top;
      rows.forEach(function (r, i) {
        var step = fits ? even : r.h + extra, mid = yy + step / 2, m = Math.min(1, step / 9.4), by = mid + 1.6 * m;
        if (X.T.lab === 'chip') { g.rect(X0 + 4 - 4 * m, mid - 4 * m, 8 * m, 8 * m, { fill: c.pri }); g.text(String(i + 1), X0 + 4, by, { font: f.h, size: 10 * m, fill: '#ffffff', anchor: 'middle' }); }
        else if (X.T.th === 'box' || X.T.lab === 'italic') g.text((i + 1) + '.', X0 + 7, by, { font: f.h, size: 13 * m, fill: c.pri, anchor: 'end' });
        else { g.circle(X0 + 4, mid, 4 * m, { fill: X.T.key === 'garden' ? c.soft : c.pri }); g.text(String(i + 1), X0 + 4, by - 0.2 * m, { font: f.bb, size: 9.5 * m, fill: X.T.key === 'garden' ? c.pri : c.onPri, anchor: 'middle' }); }
        if (r.t.length) {
          var lh = r.z * PT * 1.3, y1 = mid + 1.6 * (size / 11.5) - (r.t.length - 1) * lh / 2;
          r.t.forEach(function (ln, q) { g.text(ln, r.ar ? X0 + W : X0 + 12, y1 + q * lh, { font: f.b, size: r.z, fill: c.ink, anchor: r.ar ? 'end' : 'start' }); });
        } else K.rule(X0 + 12, by + 1, X0 + W);
        if (i < n - 1 && r.t.length) g.line(X0 + 12, yy + step, X0 + W, yy + step, { stroke: c.grid, sw: 0.15 });
        yy += step;
      });
      K.field('Teacher\'s signature', X0, BOT - 6, 82); K.field('Headmaster\'s signature', X0 + 96, BOT - 6, 86);
    });
  }

  function pgMeetings(X) {
    return mk(X, 'Meetings and Leave', '', function (K, g, y) {
      y = K.sub('Meetings and training days', X0, y + 2, W);
      y = K.table(X0, y + 1, W, [{ l: 'Date', w: 24 }, { l: 'Topic and action points', a: 'l' }, { l: 'Led by', w: 36 }, { l: 'Place', w: 30 }], 8, { rowH: 14.5 });
      y = K.sub('Absences and leave', X0, y + 12, W);
      K.table(X0, y + 1, W, [{ l: 'From', w: 24 }, { l: 'To', w: 24 }, { l: 'Days', w: 14 }, { l: 'Reason', a: 'l' }, { l: 'Make-up sessions', w: 52, a: 'l' }], Math.floor((BOT - y - 9) / 11), { rowH: 11 });
    });
  }
  function pgVisits(X) {
    return mk(X, 'Visits and Remarks', '', function (K, g, y) {
      y = K.sub('Inspector\'s visits', X0, y + 2, W);
      y = K.table(X0, y + 1, W, [{ l: 'Date', w: 24 }, { l: 'Class', w: 24 }, { l: 'Lesson observed', w: 46, a: 'l' }, { l: 'Remarks and recommendations', a: 'l' }], 5, { rowH: 23 });
      y = K.sub('Headmaster\'s remarks', X0, y + 12, W);
      K.table(X0, y + 1, W, [{ l: 'Date', w: 24 }, { l: 'Remarks', a: 'l' }, { l: 'Signature and stamp', w: 52 }], Math.floor((BOT - y - 9) / 15.5), { rowH: 15.5 });
    });
  }

  /* pages that list the students of one class: one page, or more when the class is very large */
  function studentPages(X, cls, title, sub, extraCols, o) {
    o = o || {};
    var names = RB.students(cls), pages = [], start = 0;
    var count = names.length > 50 ? Math.ceil(names.length / 45) : 1, per = count > 1 ? Math.ceil(names.length / count) : 50;
    for (var p = 0; p < count; p++) {
      (function (from) {
        pages.push(mk(X, title, sub, function (K, g, y) {
                    var cw = cls.name ? Math.max(46, Math.min(70, RBE.width(cls.name, K.f.bb, 9.5 * PT, 0) * 0.8 + 18)) : 46;      // a long class name takes room from the level
          K.field('Class', X0, y + 3, cw, cls.name); K.field('Level', X0 + cw + 4, y + 3, 138 - cw, cls.level); K.field('Students', X0 + 146, y + 3, 36, names.length ? String(names.length) : '');
          if (o.note) g.text(o.note, X0 + W, y + 9.6, { font: K.f.b, size: 7.2, fill: K.c.mute, anchor: 'end' });
          var top = y + (o.note ? 11.5 : 8), headH = o.headH || 9, chunk = names.slice(from, from + per);
          var n = !names.length ? 40 : count > 1 ? per + 3 : Math.min(50, Math.max(chunk.length + 2, 30));
          var rowH = Math.min(6.6, (BOT - top - headH) / n), rows = [];
          for (var i = 0; i < n; i++) rows.push([from + i + 1, chunk[i] || ''].concat(extraCols.map(function () { return ''; })));
          K.table(X0, top, W, [{ l: 'No.', w: 8, mute: 1 }, { l: 'Full name', w: o.nameW || 56, a: 'l', wrap: 1 }].concat(extraCols), rows, { rowH: rowH, headH: headH, size: Math.min(8.4, rowH * 1.55), zebra: true, headSize: o.headSize });
        }));
      })(start);
      start += per;
    }
    return pages;
  }

  function pgTestPlan(X) {
    return mk(X, 'Tests Plan', 'Continuous assessment', function (K, g, y) {
      var cols = [{ l: 'Test', w: 22, b: 1 }, { l: 'Date', w: 24 }, { l: 'Classes', w: 30 }, { l: 'Units and lessons covered', a: 'l' }, { l: 'Skills tested', w: 40, a: 'l' }];
      var n = X.S.p.tests || 3, h = Math.min(24, (BOT - y - 40) / (2 * n));
      [1, 2].forEach(function (sem) {
        y = K.sub('Semester ' + sem, X0, y + 2, W);
        var rows = []; for (var i = 1; i <= n; i++) rows.push(['Test ' + i, '', '', '', '']);
        y = K.table(X0, y + 1, W, cols, rows, { rowH: h, size: 9 }) + 12;
      });
    });
  }
  function pgTestReport(X) {
    return mk(X, 'Test Report', 'Results and remedial work', function (K, g, y) {
      var half = (W - 6) / 2;
      K.field('Test', X0, y + 3, half); K.field('Date', X0 + half + 6, y + 3, half);
      K.field('Class', X0, y + 11, half); K.field('Units covered', X0 + half + 6, y + 11, half);
      y = K.sub('Results', X0, y + 22, W);
      var ty = y + 1;
      var end = K.table(X0, ty, 104, [{ l: 'Marks out of 20', w: 40, b: 1 }, { l: 'Number of students' }, { l: 'Percentage', w: 28 }],
        [['0 to 4.75', '', ''], ['5 to 9.75', '', ''], ['10 to 13.75', '', ''], ['14 to 16.75', '', ''], ['17 to 20', '', '']], { rowH: 9, size: 9 });
      var cy = K.card(X0 + 110, ty, W - 110, end - ty, 'Summary'), st = (end - cy - 2) / 5;
      ['Students present', 'Highest mark', 'Lowest mark', 'Class average', 'Marks of 10 or more'].forEach(function (l, i) { K.field(l, X0 + 114, cy + (i + 0.72) * st, W - 118); });
      var rest = BOT - end - 10, h1 = rest * 0.45, c1 = K.card(X0, end + 8, W, h1, 'Most common mistakes');
      K.lines(X0 + 4, c1 + 0.5, W - 8, Math.floor((h1 - (c1 - end - 8) - 3) / 7.6), 7.6);
      var y2 = end + 8 + h1 + 6, h2 = BOT - y2, c2 = K.card(X0, y2, W, h2, 'Remedial work plan');
      K.lines(X0 + 4, c2 + 0.5, W - 8, Math.floor((h2 - (c2 - y2) - 3) / 7.6), 7.6);
    });
  }

  /* ---------------- daily lesson record */
  function entry(K, g, x, y, w, h, style) {
    var c = K.c, f = K.f, T = K.T, gap = 6.9, n, i, yy;
    function body(bx, by, bw, bh) {            // lesson, objective, procedure, homework, remarks
      K.field('Unit', bx, by + 5.6, bw * 0.34); K.field('Lesson', bx + bw * 0.34 + 3, by + 5.6, bw * 0.66 - 3);
      K.field('Objective', bx, by + 5.6 + gap, bw);
      var py = by + 5.6 + gap * 2;
      K.lab('Procedure', bx, py, { plain: true });
      var free = by + bh - py - gap - 1.5; n = Math.max(1, Math.floor(free / gap));
      var st = free / n;
      for (i = 1; i <= n; i++) K.rule(bx, py + 0.9 + i * st, bx + bw);
      K.field('Homework', bx, by + bh - 1.8, bw * 0.6); K.field('Remarks', bx + bw * 0.6 + 3, by + bh - 1.8, bw * 0.4 - 3);
    }
    if (style === 'cahier') {
      g.line(x, y, x + w, y, { stroke: c.pri, sw: 0.6 }); g.line(x, y + 1, x + w, y + 1, { stroke: c.pri, sw: 0.2 });
      g.line(x + 36, y + 1, x + 36, y + h, { stroke: '#c0392b', sw: 0.3 });
      ['Date', 'Class', 'Hour'].forEach(function (l, k) { K.lab(l, x, y + 7 + k * 12.5); K.rule(x, y + 13 + k * 12.5, x + 32); });
      body(x + 40, y + 1.5, w - 40, h - 4.5);
      return;
    }
    if (style === 'side') {
      var sw = 36;
      if (T.key === 'garden') { g.rect(x, y, w, h, { stroke: c.grid, sw: 0.3, r: 4 }); g.rect(x + 1.5, y + 1.5, sw - 1.5, h - 3, { fill: c.soft, r: 3 }); }
      else { g.rect(x, y, sw, h, { fill: c.soft }); g.rect(x, y, w, h, { stroke: c.pri, sw: 0.35 }); g.line(x + sw, y, x + sw, y + h, { stroke: c.pri, sw: 0.25 }); }
      ['Date', 'Class', 'Time'].forEach(function (l, k) { K.lab(l, x + 4, y + 7.5 + k * 13.5, { plain: true }); K.rule(x + 4, y + 14 + k * 13.5, x + sw - 4, c.rule); });
      if (h > 62) { K.lab('Signature', x + 4, y + h - 13, { plain: true }); }
      body(x + sw + 4, y + 2, w - sw - 8, h - 6);
      return;
    }
    /* stack */
    var hh = 9.5, tab = 20, cells = ['Date', 'Class', 'Time'], cw = (w - tab) / 3;
    if (T.th === 'box') g.rect(x, y, tab, hh, { stroke: c.ink, sw: 0.45 }); else g.rect(x, y, tab, hh, { fill: c.pri, r: T.r });
    if (T.r && T.th !== 'box') g.rect(x + tab - T.r, y, T.r, hh, { fill: c.pri }), g.rect(x, y + hh - T.r, T.r, T.r, { fill: c.pri });
    g.text('Lesson', x + tab / 2, y + hh / 2 + 0.9, { font: f.bb, size: 7, fill: T.th === 'box' ? c.ink : c.onPri, anchor: 'middle', upper: true, ls: 0.08 });
    g.rect(x, y, w, h, { stroke: T.th === 'box' ? c.ink : c.pri, sw: T.th === 'box' ? 0.45 : 0.4, r: T.r });
    g.line(x + tab, y + hh, x + w, y + hh, { stroke: T.th === 'box' ? c.ink : c.pri, sw: 0.3 });
    cells.forEach(function (l, k) {
      var cx = x + tab + k * cw;
      if (k) g.line(cx, y, cx, y + hh, { stroke: T.th === 'box' ? c.ink : c.pri, sw: 0.25 });
      K.lab(l, cx + 2, y + 4.1, { plain: true });
    });
    body(x + 4, y + hh + 0.6, w - 8, h - hh - 4.6);
  }
  function pgDaily(X) {
    var S = X.S, per = RB.perPage(S.p), style = String(S.p.layout || '')[0] === 't' ? 'register' : X.T.entry;
    return mk(X, 'Daily Lesson Record', '', function (K, g, y) {
      var visa = S.p.visas !== false ? 24 : 0, i;
      if (style === 'register') {
        var n = per, top = y + 1, avail = BOT - visa - top - (visa ? 4 : 0);
        K.table(X0, top, W, [{ l: 'Date', w: 20 }, { l: 'Class', w: 20 }, { l: 'Hour', w: 15 }, { l: 'Unit and lesson', w: 36, a: 'l' }, { l: 'Objectives, content and activities', a: 'l' }, { l: 'Homework', w: 28, a: 'l' }], n, { rowH: (avail - 8.5) / n, headH: 8.5 });
      } else {
        var top2 = y + 0.5, gapE = style === 'cahier' ? 3 : 4.5, av = BOT - visa - top2 - (visa ? 4.5 : 0), eh = (av - gapE * (per - 1)) / per;
        for (i = 0; i < per; i++) entry(K, g, X0, top2 + i * (eh + gapE), W, eh, style);
      }
      if (visa) {
        var bw = (W - 8) / 3;
        ['Inspector\'s remarks', 'Headmaster\'s remarks', 'My own notes'].forEach(function (l, k) { K.card(X0 + k * (bw + 4), BOT - visa + 1, bw, visa - 1, l); });
      }
    });
  }

  function pgGoals(X) {
    return mk(X, 'My Goals', 'For this school year', function (K, g, y) {
      var h = (BOT - y - 2 - 3 * 6) / 4;
      for (var i = 0; i < 4; i++) {
        var yy = y + 2 + i * (h + 6), cy = K.card(X0, yy, W, h, 'Goal ' + (i + 1)), st = (h - (cy - yy) - 3) / 6;
        K.field('What I want to improve', X0 + 4, cy + st * 0.8, W - 8); K.rule(X0 + 4, cy + st * 1.8 + 0.9, X0 + W - 4);
        K.field('What I will try', X0 + 4, cy + st * 2.8, W - 8); K.rule(X0 + 4, cy + st * 3.8 + 0.9, X0 + W - 4);
        K.field('How I will know it worked', X0 + 4, cy + st * 4.8, W - 8); K.rule(X0 + 4, cy + st * 5.8 + 0.9, X0 + W - 4);
      }
    });
  }
  function pgReview(X, sem) {
    return mk(X, 'Semester Review', 'Semester ' + sem, function (K, g, y) {
      var labs = ['What worked well with my classes', 'What did not work as I hoped', 'What my students still find hard', 'What I will change next'], h = (BOT - y - 2 - 3 * 6) / 4;
      labs.forEach(function (l, i) {
        var yy = y + 2 + i * (h + 6), cy = K.card(X0, yy, W, h, l);
        K.lines(X0 + 4, cy + 0.5, W - 8, Math.floor((h - (cy - yy) - 3) / 7.6), 7.6);
      });
    });
  }
  function pgNotes(X) {
    return mk(X, 'Notes', '', function (K, g, y) { K.lines(X0, y - 2, W, Math.floor((BOT - y + 2) / 8), 8); });
  }

  /* ------------------------------------------------------------ the whole book */
  var AT = { t: 0, m: 0.5, b: 1 };
  RB.context = function (S) {
    var t = S.t || {}, T = RB.theme(S.theme), yr = /^(\d{4})\D+(\d{4})$/.exec(S.year || '') || [0, 2026, 2027];
    var lvl = t.level === 'ms' ? 'Middle school' : t.level === 'hs' ? 'High school' : '';
    var name = [(t.title || ''), (t.name || '').trim()].filter(Boolean).join(' ');
    if (!(t.name || '').trim()) name = '';
    var subj = (t.subject || 'English').trim();
    return {
      S: S, T: T, year: yr[1] + ' / ' + yr[2], yearShort: String(yr[1]).slice(2) + '/' + String(yr[2]).slice(2), y1: +yr[1],
      name: name, subject: subj, role: 'Teacher of ' + subj, level: lvl, levelLine: [subj, lvl].filter(Boolean).join('  ·  '),
      school: (t.school || '').trim(), dir: (t.dir || '').trim(), acad: (t.acad || '').trim(),
      logo: S.logo && S.logo !== 'none' && RBE.images['logo-' + S.logo] ? 'logo-' + S.logo : null,
      photo: S.photo && RBE.images.photo ? 'photo' : null,
      /* pictures the teacher chose to add, in the designs without photographs: one on the cover, one on the first title page */
      pic: { cover: S.pics && S.pics.cover && RBE.images['pic-cover'] ? 'pic-cover' : null, part: S.pics && S.pics.part && RBE.images['pic-part'] ? 'pic-part' : null,
        at: { cover: AT[S.pics && S.pics.coverAt] || 0, part: AT[S.pics && S.pics.partAt] || 0 } }
    };
  };

  /* returns { sheets: [{label, page, n}], pages: [page, …] in print order } */
  RB.build = function (S) {
    RBE.cuts = [];
    var X = RB.context(S), T = X.T, p = S.p, sheets = [], part = 0;
    function add(label, page, n) { if (n !== 0) sheets.push({ label: label, page: page, n: n == null ? 1 : n }); }
    function div(title, sub, items) {
      part++;
      if (p.dividers !== false) { var n = part; sheets.push({ label: 'Part ' + n + ' · ' + title, page: bare(X, function (g) { T.divider(g, X, n, title, sub, items); }), n: 1, opener: true }); }
    }
    add('Cover', bare(X, function (g) { T.cover(g, X); }));
    if (p.quote) add('Opening page', pgQuote(X));

    var a = [];
    if (p.info) a.push(['Information card', function () { add('The teacher', pgTeacher(X)); }]);
    if (p.calendar) a.push(['School calendar', function () { add('School calendar', pgCalendar(X)); }]);
    if (p.holidays) a.push(['Holidays', function () { add('Holidays', pgHolidays(X)); }]);
    if (p.timetable) a.push(['Timetable and classes', function () { add('Timetable and classes', pgTimetable(X)); }]);
    if (p.plan) a.push(['Yearly plan', function () {
      var lvs = RB.levels(S);
      lvs.forEach(function (lv) { [1, 2].forEach(function (sem) { add('Yearly plan' + (lv.level || lv.book ? ' · ' + (lv.level || lv.book) : lvs.length > 1 ? ' ' + (lvs.indexOf(lv) + 1) : '') + ' · semester ' + sem, pgPlan(X, sem, lv)); }); });
    }]);
    if (p.rules) a.push(['Classroom rules', function () { add('Classroom rules', pgRules(X)); }]);
    if (p.meetings) a.push(['Meetings and leave', function () { add('Meetings and leave', pgMeetings(X)); }]);
    if (p.visits) a.push(['Visits and remarks', function () { add('Visits and remarks', pgVisits(X)); }]);
    if (a.length) { div('The Teacher', 'Who I am, my school and my year', a.map(function (q) { return q[0]; })); a.forEach(function (q) { q[1](); }); }

    var classes = S.classes.length ? S.classes : [{ name: '', level: '', students: '' }];
    var blankClasses = !S.classes.length, copies = blankClasses ? (p.blankClasses || 4) : 1;
    if (p.lists || p.attendance || p.grades) {
      var items = [];
      if (p.lists) items.push('Class lists'); if (p.attendance) items.push('Attendance registers'); if (p.grades) items.push('Marks sheets');
      div('My Classes', 'Lists, attendance and marks', items);
      classes.forEach(function (cls) {
        var nm = cls.name || 'class';
        if (p.lists) studentPages(X, cls, 'Class List', cls.name, [{ l: 'Date of birth', w: 26 }, { l: 'Repeater', w: 17 }, { l: 'Parent\'s phone', w: 32 }, { l: 'Remarks', a: 'l' }]).forEach(function (pg) { add('Class list · ' + nm, pg, copies); });
        [1, 2].forEach(function (sem) {
          if (p.attendance) {
            var cols = []; for (var i = 0; i < 30; i++) cols.push({ l: '', w: 3.9, open: 1 });
            cols.push({ l: 'Total', v: 1 });
            studentPages(X, cls, 'Attendance', 'Semester ' + sem, cols, { nameW: 48, headH: 13, note: 'Write the date at the top of each column.   A = absent   L = late' })
              .forEach(function (pg) { add('Attendance · ' + nm + ' · semester ' + sem, pg, copies * (p.attSheets || 1)); });
          }
        });
        [1, 2].forEach(function (sem) {
          if (p.grades) {
            var cols = []; for (var i = 1; i <= (p.tests || 3); i++) cols.push({ l: 'Test ' + i + '\nout of 20', w: 17 });
            cols.push({ l: 'Activities\nout of 20', w: 18 }, { l: 'Average\nout of 20', w: 18 }, { l: 'Remarks', a: 'l' });
            studentPages(X, cls, 'Marks Sheet', 'Semester ' + sem, cols, { nameW: 52, headH: 10.5 }).forEach(function (pg) { add('Marks · ' + nm + ' · semester ' + sem, pg, copies); });
          }
        });
      });
    }
    if (p.testPlan || p.reports > 0) {
      var it = []; if (p.testPlan) it.push('Tests plan'); if (p.reports > 0) it.push('Test reports and remedial work');
      div('Assessment', 'Tests, results and remedial work', it);
      if (p.testPlan) add('Tests plan', pgTestPlan(X));
      if (p.reports > 0) add('Test report', pgTestReport(X), p.reports);
    }
    if (p.daily > 0) {
      div('Daily Lesson Record', 'Every lesson, every class', [RB.lessons(p) + ' lessons to record']);
      add('Daily lesson record', pgDaily(X), p.daily);
    }
    if (p.reflect || p.notes > 0) {
      var it2 = []; if (p.reflect) it2.push('My goals', 'Semester reviews'); if (p.notes > 0) it2.push('Notes');
      div('Reflection and Notes', 'Looking back to teach better', it2);
      if (p.reflect) { add('My goals', pgGoals(X)); add('Semester review 1', pgReview(X, 1)); add('Semester review 2', pgReview(X, 2)); }
      if (p.notes > 0) add('Notes', pgNotes(X), p.notes);
    }
    if (p.back !== false) sheets.push({ label: 'Back cover', page: bare(X, function (g) { T.back(g, X); }), n: 1, back: true });

    /* print order; for printing on both sides, parts open on a right-hand page */
    var pages = [], blank = new RBE.G(), notes = null;
    sheets.forEach(function (s, i) {
      if (S.duplex) {
        if (s.opener && pages.length % 2 === 1) { notes = notes || pgNotes(X); pages.push(notes); }
        if (s.back && pages.length % 2 === 0) { pages.push(blank); }
      }
      for (var k = 0; k < s.n; k++) pages.push(p.pageNums && i > 0 && !s.opener && !s.back ? { base: s.page, num: 1 } : s.page);
      if (S.duplex && i === 0) pages.push(blank);
    });
    if (p.pageNums) pages.forEach(function (pg, i) {
      if (!pg.num) return;
      var g = new RBE.G();
      g.text(String(i + 1), 105, 291.2, { font: T.f.b, size: 7.5, fill: T.c.mute, anchor: 'middle' });
      pg.over = g; pg.w = pg.base.w; pg.h = pg.base.h;
    });
    return { sheets: sheets, pages: pages, X: X, cuts: RBE.cuts.filter(function (t, i, a) { return a.indexOf(t) === i; }) };
  };
})();
