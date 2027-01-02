/* Portfolio maker · what each design draws by itself, under the teacher's words.
   The timetable, the list of classes and the classroom rules are ordinary tables and lists that the teacher types in.
   This file looks at where the browser has put those words and draws the design around them: cards for the lessons,
   medallions for the rules, scenes inside the arches. Nothing here is stored: change a word, add a row or change the
   design, and the drawing follows. Every measure is in millimetres on an A4 page. pdf.js puts the same drawing in the PDF. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', MM = 96 / 25.4;
  var all = function (s, r) { return Array.prototype.slice.call(r.querySelectorAll(s)); };
  var r2 = function (v) { return Math.round(v * 100) / 100; };

  /* ---------------------------------------------------------------- a small pen */
  function Pen(sheet) {
    var r = sheet.getBoundingClientRect();
    this.sheet = sheet; this.k = r.width / 210; this.ox = r.left; this.oy = r.top;
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'deco'); this.svg.setAttribute('viewBox', '0 0 210 297');
    this.g = this.svg; this.words = []; this.n = 0;
    this.defs = document.createElementNS(NS, 'defs'); this.svg.appendChild(this.defs);
  }
  Pen.prototype = {
    box: function (el) { var r = el.getBoundingClientRect(); return { x: (r.left - this.ox) / this.k, y: (r.top - this.oy) / this.k, w: r.width / this.k, h: r.height / this.k }; },
    add: function (tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) if (a[k] != null) e.setAttribute(k, typeof a[k] === 'number' ? r2(a[k]) : a[k]); this.g.appendChild(e); return e; },
    group: function (a) { var o = this.g, e; this.g = this.svg; e = this.add('g', a || {}); this.g = e; return o; },     // one group = one picture in the PDF
    sub: function (a, fn) { var o = this.g; this.g = this.add('g', a); fn(); this.g = o; },
    rect: function (x, y, w, h, r, f, a) { return this.add('rect', Object.assign({ x: x, y: y, width: w, height: h, rx: r || null, fill: f }, a)); },
    path: function (d, f, a) { return this.add('path', Object.assign({ d: d, fill: f || 'none' }, a)); },
    circ: function (x, y, r, f, a) { return this.add('circle', Object.assign({ cx: x, cy: y, r: r, fill: f }, a)); },
    line: function (x1, y1, x2, y2, c, w, dash, a) { return this.add('path', Object.assign({ d: 'M' + r2(x1) + ' ' + r2(y1) + 'L' + r2(x2) + ' ' + r2(y2), stroke: c, 'stroke-width': w, 'stroke-dasharray': dash || null, 'stroke-linecap': 'round', fill: 'none' }, a)); },
    star4: function (x, y, r, f, a) { var q = r * 0.16; return this.path('M' + r2(x) + ' ' + r2(y - r) + 'Q' + r2(x + q) + ' ' + r2(y - q) + ' ' + r2(x + r) + ' ' + r2(y) + 'Q' + r2(x + q) + ' ' + r2(y + q) + ' ' + r2(x) + ' ' + r2(y + r) + 'Q' + r2(x - q) + ' ' + r2(y + q) + ' ' + r2(x - r) + ' ' + r2(y) + 'Q' + r2(x - q) + ' ' + r2(y - q) + ' ' + r2(x) + ' ' + r2(y - r) + 'Z', f, a); },
    poly: function (x, y, r, n, in_, rot, f, a) { var d = ''; for (var i = 0; i < n * 2; i++) { var t = (rot || 0) + Math.PI * i / n - Math.PI / 2, q = i % 2 ? r * in_ : r; d += (i ? 'L' : 'M') + r2(x + q * Math.cos(t)) + ' ' + r2(y + q * Math.sin(t)); } return this.path(d + 'Z', f, a); },
    khatim: function (x, y, r, f, a) { return this.poly(x, y, r, 8, 0.765, 0, f, a); },          // the eight-pointed star of the zellige
    arch: function (x, y, w, h, f, a) { var r = w / 2; return this.path('M' + r2(x) + ' ' + r2(y + h) + 'V' + r2(y + r) + 'A' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(x + w) + ' ' + r2(y + r) + 'V' + r2(y + h) + 'Z', f, a); },
    grad: function (x1, y1, x2, y2, stops) { var id = 'dg' + Math.random().toString(36).slice(2, 9), o = this.g, g; this.g = this.defs; g = this.add('linearGradient', { id: id, x1: x1, y1: y1, x2: x2, y2: y2 }); this.g = g; for (var i = 0; i < stops.length; i++) this.add('stop', { offset: stops[i][0], 'stop-color': stops[i][1] }); this.g = o; return 'url(#' + id + ')'; },
    clip: function (fn) { var id = 'dc' + Math.random().toString(36).slice(2, 9), o = this.g; this.g = this.defs; var c = this.add('clipPath', { id: id }); this.g = c; fn(); this.g = o; return 'url(#' + id + ')'; },
    word: function (t, x, y, w, size, css, big) {      // centred on x, y: real text, so it stays real text in the PDF
      var e = document.createElement('div'); e.className = 'dn' + (big ? ' dd' : ''); e.textContent = t;
      e.style.cssText = 'left:' + r2(x - w / 2) + 'mm;top:' + r2(y - size * 0.3528 * 0.6) + 'mm;width:' + r2(w) + 'mm;font-size:' + size + 'pt;' + (css || '');
      this.words.push(e); return e;
    },
    done: function () { var s = this.sheet, bg = s.querySelector('img.bg'); if (!this.svg.querySelector('path,rect,circle')) return; s.insertBefore(this.svg, bg.nextSibling); var at = this.svg.nextSibling; this.words.forEach(function (e) {
      s.insertBefore(e, at); var k = e.clientWidth / e.scrollWidth, t = e.textContent;
      if (k < 1) { e.style.fontSize = (parseFloat(e.style.fontSize) * Math.max(k, 0.6)).toFixed(2) + 'pt'; while (t.length > 4 && e.scrollWidth > e.clientWidth + 1) { t = t.slice(0, -1); e.textContent = t.trim() + '…'; } }
    }); }
  };
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------------------------------------------------------------- what the page says */
  function head(td) { var t = ''; for (var n = td.firstChild; n; n = n.nextSibling) { if (n.nodeType === 1 && /^(DIV|BR|P)$/.test(n.tagName)) { if (t.trim()) break; } t += n.textContent; } return t.trim(); }
  function grid(table) { return all('tr', table).map(function (tr) { return all('td', tr); }); }
  /* one colour per class, the same on the timetable and on the list of classes */
  function classOrder() {
    var seen = {}, out = [];
    var add = function (t) { t = t.replace(/\s+/g, ' ').trim().toUpperCase(); if (t && !seen[t]) { seen[t] = 1; out.push(t); } };
    all('#pages .sheet.k-class .tbw table', document).forEach(function (t) { grid(t).slice(1).forEach(function (r) { if (r[1]) add(head(r[1])); }); });
    all('#pages .sheet.k-time .tbw table', document).forEach(function (t) { grid(t).slice(1).forEach(function (r) { r.slice(1).forEach(function (c) { if (c.textContent.trim()) add(head(c)); }); }); });
    return out;
  }
  function colourOf(order, name, pal) { var i = order.indexOf(name.replace(/\s+/g, ' ').trim().toUpperCase()); return pal[(i < 0 ? 0 : i) % pal.length]; }
  /* a class name stays on one line: a little smaller when it is long, on two small lines when it is very long */
  var ctx2 = document.createElement('canvas').getContext('2d');
  function fitName(td, like) {
    var base = like.style.fontSize, num = /([\d.]+)pt/.exec(base); if (!num) return;
    td.style.fontSize = base;
    var cs = getComputedStyle(td), px = parseFloat(cs.fontSize), room = td.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 1;
    ctx2.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
    var nm = head(td), w = ctx2.measureText(nm).width * px / 100 + (parseFloat(cs.letterSpacing) || 0) * nm.length, k = room * 0.92 / w;
    if (k < 1) td.style.fontSize = base.replace(num[0], (num[1] * (k < 0.68 ? 0.72 : k)).toFixed(2) + 'pt');
  }
  function readWeek(p, table, pal) {
    var order = classOrder(), g = grid(table), W = { box: p.box(table), rows: g, cards: [], empty: [], breaks: [], head: g[0] || [], hours: {}, names: [] };
    g.slice(1).forEach(function (row, r) {
      if (!row.length) return;
      var t = row[0].textContent.trim(), full = row.slice(1).some(function (c) { return c.textContent.trim(); });
      if (!full && t && !/\d/.test(t)) { W.breaks.push({ r: r + 1, a: p.box(row[0]), b: p.box(row[row.length - 1]) }); row.forEach(function (c) { c.classList.add('br'); }); return; }
      row[0].classList.remove('br');
      row.slice(1).forEach(function (td, c) {
        var b = p.box(td), nm = head(td); b.r = r + 1; b.c = c + 1; b.td = td;
        td.classList.remove('br');
        if (!td.textContent.trim()) { W.empty.push(b); td.style.removeProperty('color'); return; }
        b.nm = nm; b.col = colourOf(order, nm, pal); td.classList.add('on'); fitName(td, row[0]); td.style.setProperty('color', b.col[1], 'important');
        W.cards.push(b);
        var K = nm.toUpperCase(); if (!W.hours[K]) { W.hours[K] = { n: 0, nm: nm, col: b.col }; W.names.push(K); } W.hours[K].n++;
      });
    });
    W.names.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    return W;
  }
  /* the classes and their hours under the timetable, when there is room */
  function key(p, W, top, bottom, draw) {
    var n = Math.min(W.names.length, 7); if (!n || bottom - top < 15) return;
    var w = W.box.w / n;
    W.names.slice(0, n).forEach(function (K, i) { draw(W.hours[K], W.box.x + w * i, top, w, i); });
  }

  /* ---------------------------------------------------------------- the designs */
  var LOOK = {};

  LOOK.Stars = {
    opt: { tint: '#E4E6F5', ink: '#141A3C', line: ['#F2C55C', 2.5], cover: { x: 77, y: 52, w: 56, h: 56, geom: 'ellipse' }, cv: { geom: 'ellipse' }, high: { geom: 'roundRect', adj: 0.08, line: null } },
    pal: [['#F2C55C', '#141A3C'], ['#7C8BFF', '#0E1230'], ['#DDE2FF', '#141A3C'], ['#F29C86', '#2A0F1C'], ['#86D6CF', '#0C2A33'], ['#C9A6F2', '#231140'], ['#F6DFA4', '#141A3C']],
    sky: function (p, x, y, w, h, r, seed, n) {
      p.rect(x, y, w, h, r, p.grad(0, 0, 1, 1, [[0, '#10163A'], [0.55, '#232C74'], [1, '#131943']]));
      var q = rnd(seed); for (var i = 0; i < n; i++) p.circ(x + 3 + q() * (w - 6), y + 3 + q() * (h - 6), 0.12 + q() * 0.22, '#FFFFFF', { opacity: 0.25 + q() * 0.5 });
    },
    tune: function (l) {
      if (l.name === 'Table and list') l.text.forEach(function (b) {
        if (b.id === '13') { b.x = 26; b.y = 152; b.w = 158; b.size = 19; }
        if (b.id === '12') { b.x = 52; b.y = 170; b.w = 132; b.h = 102; b.size = 15; b.bullet = null; b.aft = 0; }
      });
    },
    time: function (p, t) {
      var W = readWeek(p, t, this.pal), b = W.box, hb = p.box(W.head[0]);
      p.group();
      this.sky(p, b.x - 2, b.y - 1, b.w + 4, b.h + 4, 4, 77, 190);
      p.line(b.x + 3, b.y + hb.h, b.x + b.w - 3, b.y + hb.h, '#F2C55C', 0.25, '0.1 1.3');
      W.breaks.forEach(function (x) {
        var y = x.a.y + x.a.h / 2, x0 = x.a.x + x.a.w + 1, x1 = x.b.x + x.b.w - 3;
        p.line(x0, y, x1, y, '#F2C55C', 0.3, '1.2 1.4', { opacity: 0.8 });
        for (var i = 0; i < 6; i++) p.star4(x0 + (x1 - x0) * (i + 0.5) / 6, y + (i % 2 ? 1.3 : -1.3), 1.9, '#F2C55C');
      });
      W.empty.forEach(function (c) { p.star4(c.x + c.w / 2, c.y + c.h / 2, 1.1, '#AEB8FF', { opacity: 0.38 }); });
      // lessons that follow each other are joined, like the stars of one figure
      var by = {}; W.cards.forEach(function (c) { (by[c.c] = by[c.c] || []).push(c); });
      Object.keys(by).forEach(function (k) { by[k].forEach(function (c, i) { var d = by[k][i + 1]; if (d && d.r === c.r + 1) p.line(c.x + c.w / 2, c.y + c.h - 1, d.x + d.w / 2, d.y + 1, '#F2C55C', 0.35, '1.1 1.1', { opacity: 0.75 }); }); });
      W.cards.forEach(function (c) {
        p.rect(c.x + 0.9, c.y + 1, c.w - 1.8, c.h - 2, 2.4, c.col[0]);
        p.star4(c.x + c.w - 2.4, c.y + 2.5, 1.9, '#FFFFFF');
      });
      var me = this;
      key(p, W, b.y + b.h + 8, 277, function (o, x, y, w) {
        var n = Math.min(o.n, 8), sw = Math.min(4.6, (w - 6) / n), x0 = x + w / 2 - sw * (n - 1) / 2;
        p.group();
        p.rect(x + 1.5, y, w - 3, 19, 3, '#FFFFFF', { stroke: '#D5D8EF', 'stroke-width': 0.25 });
        p.rect(x + w / 2 - 6, y - 0.6, 12, 1.2, 0.6, o.col[0]);
        if (n > 1) p.line(x0, y + 13.5, x0 + sw * (n - 1), y + 13.5, '#4155EE', 0.25, '0.8 0.8');
        for (var i = 0; i < n; i++) p.star4(x0 + sw * i, y + 13.5 + (i % 2 ? -0.7 : 0.7), 2.1, '#D29A2A');
        p.word(o.nm, x + w / 2, y + 6.4, w - 4, 11.5, 'color:#141A3C', 1);
      });
    },
    classes: function (p, t) {
      var g = grid(t), order = classOrder(), me = this, hr = p.box(g[0][0]), tb = p.box(t);
      p.group();
      p.line(tb.x, hr.y + hr.h - 1, tb.x + tb.w, hr.y + hr.h - 1, '#4155EE', 0.3, '0.1 1.4');
      g.slice(1).forEach(function (row) {
        var a = p.box(row[0]), z = p.box(row[row.length - 1]), nm = row[1] ? head(row[1]) : '', col = nm ? colourOf(order, nm, me.pal) : ['#E4E6F5', '#141A3C'];
        var x = a.x, y = a.y + 0.9, w = z.x + z.w - a.x, h = a.h - 1.8, cy = y + h / 2;
        p.rect(x, y, w, h, 3, '#FFFFFF', { stroke: '#D9DCF0', 'stroke-width': 0.25 });
        p.circ(a.x + a.w / 2, cy, Math.min(4.6, h / 2 - 0.5), '#141A3C');
        p.star4(a.x + a.w / 2 + 3.6, cy - 3.4, 1.9, '#D29A2A');
        if (row[1]) { var c = p.box(row[1]); p.rect(c.x + 0.5, cy - Math.min(4, h / 2 - 1), c.w - 3.5, Math.min(8, h - 2), 2.2, col[0]); row[1].style.setProperty('color', col[1], 'important'); }
      });
    },
    rules: function (p, title, list) {
      var ps = all('p', list).filter(function (x) { return x.textContent.trim(); }), T = p.box(title.parentNode), L = p.box(list.parentNode), y0 = T.y - 6, y1 = 277;
      p.group();
      this.sky(p, 14, y0, 182, y1 - y0, 5, 31, 170);
      var pts = ps.map(function (e, i) { var b = p.box(e); return [34 + (i % 2 ? 7 : -3), b.y + b.h / 2]; });
      var tx = T.x + T.w - 62;
      [[0, 9], [13, 2], [27, 7], [41, 0], [55, 5]].forEach(function (q, i, A) { var x = tx + q[0], y = T.y + q[1]; if (A[i + 1]) p.line(x, y, tx + A[i + 1][0], T.y + A[i + 1][1], '#F2C55C', 0.25, '1 1'); p.star4(x, y, 2.2, '#F2C55C'); });
      pts.forEach(function (q, i) { if (pts[i + 1]) p.line(q[0], q[1], pts[i + 1][0], pts[i + 1][1], '#F2C55C', 0.35, '1.2 1.2'); });
      pts.forEach(function (q, i) {
        p.circ(q[0], q[1], 6, '#0D1230', { stroke: '#F2C55C', 'stroke-width': 0.45 }); p.star4(q[0] + 4.9, q[1] - 4.6, 2.5, '#F2C55C');
        p.word(String(i + 1), q[0], q[1], 12, 15, 'color:#F2C55C', 1);
        if (i) p.line(50, (pts[i - 1][1] + q[1]) / 2, 186, (pts[i - 1][1] + q[1]) / 2, '#8E99F0', 0.15, null, { opacity: 0.5 });
      });
    }
  };

  /* ---- Riad: arches, eight-pointed stars, and drawn scenes inside the arches */
  var RI = { blue: '#2447B8', deep: '#16307F', night: '#101E57', gold: '#F0A800', terra: '#C4512D', cream: '#F7F4EC', sand: '#E9DEC9', ink: '#14193A', green: '#2F7D5B', sky: '#BFD5F2' };
  var riad = {
    zellige: function (p, x, y, w, h, u) {          // stars and crosses, edge to edge
      p.rect(x, y, w, h, 0, RI.blue);
      var c = [RI.gold, RI.cream, RI.terra, RI.cream], nx = Math.ceil(w / u) + 1, ny = Math.ceil(h / u) + 1;
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
        var cx = x + i * u, cy = y + j * u;
        p.khatim(cx, cy, u * 0.5, c[(i + 2 * j) % 4]); p.khatim(cx, cy, u * 0.33, RI.blue); p.khatim(cx, cy, u * 0.17, c[(i + 2 * j) % 4] === RI.cream ? RI.gold : RI.cream);
        p.poly(cx + u / 2, cy + u / 2, u * 0.2, 4, 0.45, 0, RI.gold);
      }
    },
    lantern: function (p, x, y0, y, s) {            // hangs from y0, its centre at y
      p.line(x, y0, x, y - 9 * s, RI.gold, 0.3 * s + 0.1);
      p.circ(x, y, 15 * s, RI.gold, { opacity: 0.1 }); p.circ(x, y, 10.5 * s, RI.gold, { opacity: 0.16 });
      p.path('M' + (x - 3.4 * s) + ' ' + (y - 5 * s) + 'Q' + x + ' ' + (y - 8 * s) + ' ' + x + ' ' + (y - 9.6 * s) + 'Q' + x + ' ' + (y - 8 * s) + ' ' + (x + 3.4 * s) + ' ' + (y - 5 * s) + 'Z', RI.gold);
      p.path('M' + (x - 3.6 * s) + ' ' + (y - 5 * s) + 'H' + (x + 3.6 * s) + 'L' + (x + 5 * s) + ' ' + y + 'L' + (x + 2.8 * s) + ' ' + (y + 6 * s) + 'H' + (x - 2.8 * s) + 'L' + (x - 5 * s) + ' ' + y + 'Z', '#FFE3A1', { stroke: RI.gold, 'stroke-width': 0.55 * s });
      p.line(x - 5 * s, y, x + 5 * s, y, RI.gold, 0.45 * s); p.line(x, y - 5 * s, x, y + 6 * s, RI.gold, 0.35 * s);
      p.khatim(x - 2.3 * s, y - 2.4 * s, 1.3 * s, RI.terra); p.khatim(x + 2.3 * s, y - 2.4 * s, 1.3 * s, RI.blue);
      p.khatim(x - 1.9 * s, y + 2.7 * s, 1.2 * s, RI.blue); p.khatim(x + 1.9 * s, y + 2.7 * s, 1.2 * s, RI.terra);
      p.rect(x - 1.4 * s, y + 6 * s, 2.8 * s, 1.1 * s, 0.3 * s, RI.gold); p.circ(x, y + 8.2 * s, 0.8 * s, RI.gold);
    },
    tree: function (p, x, y, s) {                   // an orange tree in its pot, foot at y
      p.path('M' + (x - 4.4 * s) + ' ' + (y - 7 * s) + 'H' + (x + 4.4 * s) + 'L' + (x + 3.2 * s) + ' ' + y + 'H' + (x - 3.2 * s) + 'Z', RI.terra); p.rect(x - 5 * s, y - 8.2 * s, 10 * s, 1.8 * s, 0.4 * s, '#A63F20');
      p.rect(x - 0.6 * s, y - 16 * s, 1.2 * s, 8 * s, 0, '#6B4A2B');
      [[0, -23, 7.4], [-5, -19.5, 5.4], [5, -19.5, 5.4], [0, -17.5, 5]].forEach(function (c) { p.circ(x + c[0] * s, y + c[1] * s, c[2] * s, RI.green); });
      [[-3, -25, 4], [4, -22, 3]].forEach(function (c) { p.circ(x + c[0] * s, y + c[1] * s, c[2] * s, '#3E9470'); });
      [[-6, -18], [-1, -21], [4, -25], [6, -18.5], [1, -16], [-4, -24]].forEach(function (c) { p.circ(x + c[0] * s, y + c[1] * s, 1.15 * s, RI.gold); });
    },
    stars: function (p, x, y, w, h, n, seed) { var q = rnd(seed); for (var i = 0; i < n; i++) p.khatim(x + q() * w, y + q() * h, 0.35 + q() * 0.7, '#FFFFFF', { opacity: 0.35 + q() * 0.5 }); },
    door: function (p, x, y, w, h) {                // the door of the house: come in
      var c = x + w / 2, dw = w * 0.56, dx = c - dw / 2, top = y + h * 0.24, foot = y + h * 0.88, r = dw / 2;
      p.rect(x, y, w, h, 0, '#F3E3C6');
      for (var j = 0; j < 12; j++) p.line(x, y + h * j / 12, x + w, y + h * j / 12, '#E8D2AC', 0.3);
      var m = dw * 0.17, cl = p.clip(function () { p.arch(dx - m, top - m, dw + 2 * m, foot - top + m, '#000'); });
      p.sub({ 'clip-path': cl }, function () { riad.zellige(p, dx - m, top - m, dw + 2 * m, foot - top + m, m * 1.02); });
      p.arch(dx - 1, top - 1, dw + 2, foot - top + 1, RI.gold); p.arch(dx, top, dw, foot - top, RI.deep);
      for (var i = 0; i < 9; i++) { var t = Math.PI * (i + 0.5) / 9; p.line(c, top + r, c - Math.cos(t) * r * 0.9, top + r - Math.sin(t) * r * 0.9, RI.gold, 0.35); }
      p.khatim(c, top + r - 1, r * 0.34, RI.gold); p.khatim(c, top + r - 1, r * 0.2, RI.deep);
      p.rect(dx, top + r, dw, 1.4, 0, RI.gold);
      var py = top + r + 1.4, ph = foot - py, pw = dw / 2;
      [0, 1].forEach(function (s) {
        var px = dx + s * pw; p.rect(px + 0.5, py, pw - 1, ph, 0, RI.blue);
        for (var k = 0; k < 3; k++) { var bx = px + pw * 0.16, bw = pw * 0.68, bh = ph * 0.26, by = py + ph * (0.05 + k * 0.32); p.rect(bx, by, bw, bh, 0.8, RI.deep); p.khatim(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.38, RI.gold); p.khatim(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.24, RI.deep); }
      });
      p.circ(c - 2.6, py + ph * 0.5, 1.5, 'none', { stroke: RI.gold, 'stroke-width': 0.6 }); p.circ(c + 2.6, py + ph * 0.5, 1.5, 'none', { stroke: RI.gold, 'stroke-width': 0.6 });
      p.rect(x, foot, w, h * 0.12 + 1, 0, '#DCC294'); p.rect(dx - 5, foot, dw + 10, h * 0.035, 0, '#C9AA74'); p.rect(dx - 9, foot + h * 0.035, dw + 18, h * 0.04, 0, '#B99661');
      var ts = w / 78; this.tree(p, x + w * 0.1, foot + h * 0.06, ts); this.tree(p, x + w * 0.9, foot + h * 0.06, ts);
    },
    court: function (p, x, y, w, h) {               // the courtyard with its fountain: the class together
      var c = x + w / 2, f = y + h * 0.66, i;
      p.rect(x, y, w, h, 0, p.grad(0, 0, 0, 1, [[0, '#8FB6EC'], [0.5, '#E4EEFB']]));
      p.circ(x + w * 0.74, y + h * 0.2, w * 0.07, '#FFE3A1');
      p.rect(x, y + h * 0.33, w, f - y - h * 0.33, 0, '#F3E3C6'); p.rect(x, y + h * 0.33, w, h * 0.018, 0, '#2F7D5B');
      for (i = 0; i < 16; i++) p.path('M' + (x + w * i / 16) + ' ' + (y + h * 0.348) + 'h' + (w / 16) + 'a' + (w / 32) + ' ' + (w / 32) + ' 0 0 1 ' + (-w / 16) + ' 0Z', '#3E9470');
      for (i = 0; i < 3; i++) { var aw = w * 0.25, ax = x + w * (0.065 + 0.31 * i), ay = y + h * 0.42; p.arch(ax - 1, ay - 1, aw + 2, f - ay + 1, RI.gold); p.arch(ax, ay, aw, f - ay, i === 1 ? RI.blue : RI.deep); p.khatim(ax + aw / 2, ay + aw * 0.55, aw * 0.16, RI.gold, { opacity: 0.9 }); }
      var me = this, cl = p.clip(function () { p.rect(x, f, w, h, 0, '#000'); });
      p.sub({ 'clip-path': cl }, function () { me.zellige(p, x, f, w, h * 0.35, w / 9); p.rect(x, f, w, h * 0.35, 0, RI.cream, { opacity: 0.35 }); });
      p.rect(x, f, w, 1, 0, RI.gold);
      var by = y + h * 0.86, R = w * 0.27;
      p.add('ellipse', { cx: c, cy: by + 2.4, rx: R, ry: R * 0.3, fill: '#C9AA74' }); p.add('ellipse', { cx: c, cy: by, rx: R, ry: R * 0.3, fill: '#F7F4EC' }); p.add('ellipse', { cx: c, cy: by, rx: R * 0.86, ry: R * 0.23, fill: '#6FA0E8' });
      p.rect(c - 1.3, by - R * 0.62, 2.6, R * 0.66, 0, '#F7F4EC'); p.add('ellipse', { cx: c, cy: by - R * 0.62, rx: R * 0.42, ry: R * 0.12, fill: '#F7F4EC' }); p.add('ellipse', { cx: c, cy: by - R * 0.64, rx: R * 0.33, ry: R * 0.07, fill: '#6FA0E8' });
      [-1, 1].forEach(function (s) { p.path('M' + c + ' ' + (by - R * 0.95) + 'Q' + (c + s * R * 0.35) + ' ' + (by - R * 1.15) + ' ' + (c + s * R * 0.55) + ' ' + (by - R * 0.12), 'none', { stroke: '#FFFFFF', 'stroke-width': 0.5, 'stroke-linecap': 'round' }); p.path('M' + c + ' ' + (by - R * 0.95) + 'Q' + (c + s * R * 0.16) + ' ' + (by - R * 1.05) + ' ' + (c + s * R * 0.24) + ' ' + (by - R * 0.66), 'none', { stroke: '#FFFFFF', 'stroke-width': 0.5, 'stroke-linecap': 'round' }); });
      this.tree(p, x + w * 0.13, y + h * 0.84, w / 62); this.tree(p, x + w * 0.87, y + h * 0.84, w / 62);
    },
    books: function (p, x, y, w, h) {               // a low table: books, a glass of tea, a pen
      var c = x + w / 2, T = y + h * 0.76, s = w / 98, me = this, i;
      p.rect(x, y, w, h, 0, '#F3E3C6');
      var wy = y + h * 0.1, ww = w * 0.46, wh = h * 0.33;
      p.arch(c - ww / 2 - 2, wy - 2, ww + 4, wh + 4, RI.gold); p.arch(c - ww / 2, wy, ww, wh, p.grad(0, 0, 0, 1, [[0, RI.night], [1, RI.blue]]));
      var cl = p.clip(function () { p.arch(c - ww / 2, wy, ww, wh, '#000'); });
      p.sub({ 'clip-path': cl }, function () { me.stars(p, c - ww / 2, wy, ww, wh * 0.8, 16, 9); p.circ(c + ww * 0.18, wy + wh * 0.38, 4.6 * s, '#FFE3A1'); p.circ(c + ww * 0.18 + 2 * s, wy + wh * 0.36, 4 * s, '#172A75'); });
      p.rect(x, T, w, h, 0, '#8A5A34'); cl = p.clip(function () { p.rect(x, T + 2.4, w, h * 0.1, 0, '#000'); });
      p.sub({ 'clip-path': cl }, function () { me.zellige(p, x, T + 2.4, w, h * 0.1, h * 0.05); }); p.rect(x, T, w, 2.4, 0, '#A87044');
      var b = [[56, 9, RI.blue], [50, 8, RI.terra], [53, 7.5, RI.gold], [44, 8, RI.green]], by = T;
      b.forEach(function (q, k) { var bw = q[0] * s, bh = q[1] * s, bx = c - 31 * s + (k % 2 ? 3 : 0) * s; by -= bh; p.rect(bx, by, bw, bh, 1.2 * s, q[2]); p.rect(bx + bw - 3.2 * s, by + 1.1 * s, 3.2 * s, bh - 2.2 * s, 0, '#FFF9EA'); p.line(bx + 5 * s, by + 0.9 * s, bx + 5 * s, by + bh - 0.9 * s, '#FFFFFF', 0.5 * s, null, { opacity: 0.7 }); p.line(bx + 7 * s, by + 0.9 * s, bx + 7 * s, by + bh - 0.9 * s, '#FFFFFF', 0.3 * s, null, { opacity: 0.7 }); p.khatim(bx + bw / 2, by + bh / 2, bh * 0.27, '#FFF9EA', { opacity: 0.9 }); });
      // an open book on top
      var ox = c - 7 * s, oy = by; p.path('M' + ox + ' ' + (oy - 1.4 * s) + 'Q' + (ox - 11 * s) + ' ' + (oy - 9 * s) + ' ' + (ox - 23 * s) + ' ' + (oy - 4.6 * s) + 'L' + (ox - 21 * s) + ' ' + oy + 'H' + (ox + 21 * s) + 'L' + (ox + 23 * s) + ' ' + (oy - 4.6 * s) + 'Q' + (ox + 11 * s) + ' ' + (oy - 9 * s) + ' ' + ox + ' ' + (oy - 1.4 * s) + 'Z', '#FFFDF6', { stroke: '#D9C59A', 'stroke-width': 0.4 * s });
      [-1, 1].forEach(function (d) { for (i = 0; i < 2; i++) p.path('M' + (ox + d * 4 * s) + ' ' + (oy - (3.8 - i * 1.4) * s) + 'Q' + (ox + d * 11 * s) + ' ' + (oy - (7.2 - i * 1.6) * s) + ' ' + (ox + d * 18 * s) + ' ' + (oy - (5 - i * 1.5) * s), 'none', { stroke: '#9FB0DD', 'stroke-width': 0.35 * s }); });
      // the glass of tea
      var gx = c + 35 * s; p.path('M' + (gx - 5 * s) + ' ' + (T - 15 * s) + 'H' + (gx + 5 * s) + 'L' + (gx + 3.8 * s) + ' ' + T + 'H' + (gx - 3.8 * s) + 'Z', '#FFFFFF', { opacity: 0.75, stroke: RI.gold, 'stroke-width': 0.4 * s }); p.path('M' + (gx - 4.5 * s) + ' ' + (T - 11 * s) + 'H' + (gx + 4.5 * s) + 'L' + (gx + 3.7 * s) + ' ' + (T - 0.7 * s) + 'H' + (gx - 3.7 * s) + 'Z', '#D08A2A');
      p.line(gx - 5 * s, T - 13 * s, gx + 5 * s, T - 13 * s, RI.gold, 0.8 * s); [[-2, -12], [1, -13], [2.4, -11.6]].forEach(function (q) { p.add('ellipse', { cx: gx + q[0] * s, cy: T + q[1] * s, rx: 1.9 * s, ry: 0.9 * s, fill: '#3E9470' }); });
      [-1.6, 1.6].forEach(function (q) { p.path('M' + (gx + q * s) + ' ' + (T - 17 * s) + 'q' + 2 * s + ' ' + -3 * s + ' 0 ' + -6 * s + 'q' + -2 * s + ' ' + -3 * s + ' 0 ' + -6 * s, 'none', { stroke: '#C9AA74', 'stroke-width': 0.5 * s, 'stroke-linecap': 'round' }); });
    },
    roofs: function (p, x, y, w, h) {               // the medina in the evening
      var q = rnd(12), i, s = w / 98;
      p.rect(x, y, w, h, 0, p.grad(0, 0, 0, 1, [[0, '#2A4BB8'], [0.45, '#E9A07A'], [0.75, '#F7D69A']]));
      p.circ(x + w * 0.62, y + h * 0.5, w * 0.15, '#FFEFC4');
      p.path('M' + x + ' ' + (y + h * 0.62) + 'L' + (x + w * 0.2) + ' ' + (y + h * 0.5) + 'L' + (x + w * 0.38) + ' ' + (y + h * 0.58) + 'L' + (x + w * 0.62) + ' ' + (y + h * 0.47) + 'L' + (x + w * 0.84) + ' ' + (y + h * 0.58) + 'L' + (x + w) + ' ' + (y + h * 0.52) + 'V' + (y + h) + 'H' + x + 'Z', '#B98BA0', { opacity: 0.65 });
      var mx = x + w * 0.24, mw = w * 0.14, mt = y + h * 0.3;
      p.rect(mx, mt, mw, h * 0.6, 0, '#E3B577'); p.rect(mx - 1, mt, mw + 2, 2, 0, RI.terra);
      for (i = 0; i < 4; i++) p.rect(mx - 0.6 + i * (mw + 1.2) / 4 + 0.3, mt - 2.2 * s, mw * 0.17, 2.3 * s, 0, RI.terra);
      p.rect(mx + mw * 0.27, mt - h * 0.075, mw * 0.46, h * 0.075, 0, '#D9A563'); p.circ(mx + mw / 2, mt - h * 0.082, mw * 0.2, RI.green); p.line(mx + mw / 2, mt - h * 0.1, mx + mw / 2, mt - h * 0.135, RI.gold, 0.5); [0, 1, 2].forEach(function (k) { p.circ(mx + mw / 2, mt - h * (0.105 + k * 0.013), 0.9 * s, RI.gold); });
      p.arch(mx + mw * 0.3, mt + h * 0.05, mw * 0.4, h * 0.06, RI.blue); p.rect(mx, mt + h * 0.135, mw, h * 0.022, 0, RI.blue); for (i = 0; i < 3; i++) p.khatim(mx + mw * (i + 0.5) / 3, mt + h * 0.146, mw * 0.11, RI.gold);
      var row = function (by, n, cols, sc) { for (var k = 0, px = x - 3; px < x + w; k++) { var bw = w * (0.15 + q() * 0.1), bh = h * (0.1 + q() * 0.09) * sc; p.rect(px, by - bh, bw + 0.3, h, 0, cols[k % cols.length]); p.rect(px - 0.4, by - bh, bw + 1, 1.1 * s, 0, '#FFF4DC', { opacity: 0.8 }); var wn = Math.max(1, Math.round(bw / (9 * s))); for (var z = 0; z < wn; z++) p.arch(px + bw * (z + 0.5) / wn - 1.5 * s, by - bh + 4.5 * s, 3 * s, 5 * s, z % 2 ? '#FFE3A1' : RI.deep); px += bw; } };
      row(y + h * 0.8, 5, ['#E8C08A', '#D98E5F', '#F1D3A2', '#C4512D'], 1); row(y + h * 0.95, 5, ['#F7E6C6', '#E3A56B', '#FFF4DC', '#D9784F'], 1);
      [[0.7, 0.24], [0.78, 0.2], [0.83, 0.27], [0.6, 0.18]].forEach(function (b) { var bx = x + w * b[0], by = y + h * b[1], k = 2.4 * s; p.path('M' + (bx - k) + ' ' + (by - k * 0.5) + 'Q' + (bx - k * 0.4) + ' ' + (by - k * 0.7) + ' ' + bx + ' ' + by + 'Q' + (bx + k * 0.4) + ' ' + (by - k * 0.7) + ' ' + (bx + k) + ' ' + (by - k * 0.5), 'none', { stroke: '#FFFFFF', 'stroke-width': 0.5 * s, 'stroke-linecap': 'round' }); });
    },
    lamps: function (p, x, y, w, h) {               // lanterns in the night
      p.rect(x, y, w, h, 0, p.grad(0, 0, 0, 1, [[0, RI.night], [0.7, RI.blue], [1, '#3D63D6']]));
      this.stars(p, x, y, w, h * 0.8, Math.round(w * h / 150), 21);
      var s = Math.min(1.35, w / 60), me = this, tall = h / w > 2;
      if (tall) [[0.5, 0.3, 1.25], [0.27, 0.5, 0.8], [0.73, 0.62, 0.95]].forEach(function (q) { me.lantern(p, x + w * q[0], y, y + h * q[1], q[2]); });
      else [[0.5, 0.42, 1.5], [0.2, 0.55, 0.95], [0.8, 0.6, 1.05]].forEach(function (q) { me.lantern(p, x + w * q[0], y, y + h * q[1], q[2] * s); });
      var b = Math.min(w / 5, h * 0.09), cl = p.clip(function () { p.rect(x, y + h - b * 2, w, b * 2, 0, '#000'); });
      p.sub({ 'clip-path': cl }, function () { me.zellige(p, x, y + h - b * 2, w, b * 2, b); }); p.rect(x, y + h - b * 2 - 0.8, w, 0.8, 0, RI.gold);
    },
    tiles: function (p, x, y, w, h) { this.zellige(p, x, y, w, h, Math.min(w, h) / 3); }
  };
  LOOK.Riad = {
    pal: [['#2447B8', '#FFFFFF'], ['#F0A800', '#14193A'], ['#C4512D', '#FFFFFF'], ['#2F7D5B', '#FFFFFF'], ['#9DB7F0', '#14193A'], ['#F3C9A6', '#14193A'], ['#14193A', '#FFFFFF']],
    scene: { Contents: 'lamps', 'Section opener 1': 'door', 'Section opener 2': 'court', 'Section opener 3': 'books', 'Section opener 4': 'roofs', 'Section opener 5': 'lamps', Welcome: 'roofs', 'Statement and three points': 'tiles', 'Table, photo and list': 'court', 'Reflection and goals': 'door' },
    draw: riad,
    tune: function (l) {
      if (l.name === 'Table, photo and list') l.text.forEach(function (b) {
        if (b.id === '12') { b.x = 121; b.y = 174; b.w = 69; b.h = 92; b.size = 12; b.bullet = null; b.aft = 0; }
      });
    },
    time: function (p, t) {
      var W = readWeek(p, t, this.pal), b = W.box, hb = p.box(W.head[0]), me = this;
      p.group();
      var card = function (x, y, w, h, f, a) { var r = Math.min(w * 0.3, h * 0.45); return p.path('M' + r2(x) + ' ' + r2(y + h) + 'V' + r2(y + r) + 'Q' + r2(x) + ' ' + r2(y + r * 0.35) + ' ' + r2(x + w * 0.32) + ' ' + r2(y + r * 0.3) + 'Q' + r2(x + w * 0.45) + ' ' + r2(y + r * 0.22) + ' ' + r2(x + w / 2) + ' ' + r2(y) + 'Q' + r2(x + w * 0.55) + ' ' + r2(y + r * 0.22) + ' ' + r2(x + w * 0.68) + ' ' + r2(y + r * 0.3) + 'Q' + r2(x + w) + ' ' + r2(y + r * 0.35) + ' ' + r2(x + w) + ' ' + r2(y + r) + 'V' + r2(y + h) + 'Z', f, a); };
      p.rect(b.x, b.y + hb.h, b.w, b.h - hb.h + 1.5, 0, '#FFFDF8', { stroke: RI.gold, 'stroke-width': 0.4 });
      p.rect(b.x - 1.5, b.y - 0.5, b.w + 3, hb.h + 0.5, 0, RI.blue); p.rect(b.x - 1.5, b.y + hb.h, b.w + 3, 0.8, 0, RI.gold);
      W.head.forEach(function (c, i) { if (i) { var h = p.box(c); p.khatim(h.x, h.y + h.h / 2, 1.3, RI.gold); } });
      p.rect(b.x, b.y + hb.h + 0.8, hb.w, b.h - hb.h + 0.7, 0, '#F1E8D6');
      W.rows.slice(1).forEach(function (r) { var a = p.box(r[0]); p.line(b.x + hb.w, a.y + a.h, b.x + b.w, a.y + a.h, '#E4D9C2', 0.2); });
      W.empty.forEach(function (c) { p.khatim(c.x + c.w / 2, c.y + c.h / 2, 1.7, 'none', { stroke: '#D9C9A8', 'stroke-width': 0.25 }); });
      W.cards.forEach(function (c) { card(c.x + 0.8, c.y + 0.7, c.w - 1.6, c.h - 1.4, c.col[0]); });
      W.breaks.forEach(function (x) {
        var x0 = b.x, w = b.w, hh = Math.min(7, x.a.h - 6), y = x.a.y + x.a.h / 2 - hh / 2, cl = p.clip(function () { p.rect(x0 + hb.w, y, w - hb.w, hh, 0, '#000'); });
        p.rect(x0 + hb.w, x.a.y, w - hb.w, x.a.h, 0, '#FFFDF8');
        p.sub({ 'clip-path': cl }, function () { me.draw.zellige(p, x0 + hb.w, y + hh / 2, w, 0.1, hh); p.rect(x0 + hb.w, y, w, hh, 0, RI.blue); for (var i = 0; i * hh < w; i++) { var cx = x0 + hb.w + hh * (i + 0.5), f = [RI.gold, RI.cream, RI.terra, RI.cream][i % 4]; p.khatim(cx, y + hh / 2, hh * 0.47, f); p.khatim(cx, y + hh / 2, hh * 0.27, RI.blue); p.poly(cx + hh / 2, y, hh * 0.2, 4, 0.45, 0, RI.gold); p.poly(cx + hh / 2, y + hh, hh * 0.2, 4, 0.45, 0, RI.gold); } });
      });
      key(p, W, b.y + b.h + 9, 277, function (o, x, y, w) {
        var n = Math.min(o.n, 8), sw = Math.min(5, (w - 6) / n), x0 = x + w / 2 - sw * (n - 1) / 2;
        p.group(); p.rect(x + 1.5, y, w - 3, 18, 0, '#FFFDF8', { stroke: '#E4D9C2', 'stroke-width': 0.3 }); p.rect(x + 1.5, y, w - 3, 1.4, 0, o.col[0]);
        for (var i = 0; i < n; i++) { p.khatim(x0 + sw * i, y + 13, 2, o.col[0]); p.khatim(x0 + sw * i, y + 13, 0.9, '#FFFDF8'); }
        p.word(o.nm, x + w / 2, y + 6.3, w - 4, 12, 'color:#14193A', 1);
      });
    },
    classes: function (p, t) {
      var g = grid(t), order = classOrder(), me = this, tb = p.box(t), hr = p.box(g[0][0]);
      p.group();
      p.rect(tb.x, hr.y, tb.w, hr.h, 0, RI.blue); p.rect(tb.x, hr.y + hr.h, tb.w, 0.8, 0, RI.gold);
      g.slice(1).forEach(function (row) {
        var a = p.box(row[0]), nm = row[1] ? head(row[1]) : '', col = nm ? colourOf(order, nm, me.pal) : ['#D9C9A8', '#14193A'], cy = a.y + a.h / 2 + 0.4;
        p.rect(tb.x, a.y + 1.4, tb.w, a.h - 1.6, 0, '#FFFDF8', { stroke: '#E4D9C2', 'stroke-width': 0.25 }); p.rect(tb.x, a.y + 1.4, 1.2, a.h - 1.6, 0, col[0]);
        p.khatim(a.x + a.w / 2 + 0.4, cy, Math.min(5, a.h / 2 - 0.9), col[0]); row[0].style.setProperty('color', col[1], 'important');
        if (row[1]) row[1].style.setProperty('color', col[0] === '#F0A800' ? '#9A6A00' : col[0] === '#9DB7F0' ? '#2F55B5' : col[0] === '#F3C9A6' ? '#A4592A' : col[0], 'important');
      });
    },
    rules: function (p, title, list) {
      var ps = all('p', list).filter(function (x) { return x.textContent.trim(); }), me = this; p.group();
      ps.forEach(function (e, i) {
        var b = p.box(e), y = b.y + b.h / 2, c = [[RI.blue, '#FFFFFF'], [RI.gold, '#14193A'], [RI.terra, '#FFFFFF']][i % 3];
        p.khatim(112, y, 6, c[0]); p.khatim(112, y, 4.6, 'none', { stroke: c[1], 'stroke-width': 0.25, opacity: 0.7 }); p.word(String(i + 1), 112, y, 10, 13, 'color:' + c[1], 1);
        var n = ps[i + 1]; if (n) { var z = p.box(n), m = (b.y + b.h + z.y) / 2; p.line(121, m, 190, m, '#CDBB95', 0.25); }
      });
    }
  };

  /* ---------------------------------------------------------------- the other designs share one frame: each gives its own shapes */
  function words(list) { return all('p', list).filter(function (x) { return x.textContent.trim(); }); }
  function week(o) {
    return function (p, t) {
      var W = readWeek(p, t, this.pal), hb = p.box(W.head[0]), me = this; W.hb = hb; W.left = W.box.x + hb.w; W.right = W.box.x + W.box.w; W.top = W.box.y + hb.h; W.foot = W.box.y + W.box.h;
      p.group(); o.panel(p, W, me);
      W.breaks.forEach(function (x) { o.lunch(p, W.left, x.a.y, W.right - W.left, x.a.h, W, me); });
      W.empty.forEach(function (c, i) { if (o.empty) o.empty(p, c.x + c.w / 2, c.y + c.h / 2, c, i); });
      W.cards.forEach(function (c, i) { o.card(p, c, me, i); });
      key(p, W, W.foot + (o.gap || 9), o.end || 276, function (q, x, y, w, i) { p.group(); o.key(p, q, x, y, w, i, me); });
    };
  }
  function marks(p, n, x, y, w, max, fn) { n = Math.min(n, 8); var s = Math.min(max, (w - 6) / n), x0 = x - s * (n - 1) / 2; for (var i = 0; i < n; i++) fn(x0 + s * i, y, i); }
  function rowsOf(o) {
    return function (p, t) {
      var g = grid(t), order = classOrder(), me = this, tb = p.box(t), hr = p.box(g[0][0]); p.group();
      if (o.head) o.head(p, tb, hr);
      g.slice(1).forEach(function (row, i) {
        var a = p.box(row[0]), nm = row[1] ? head(row[1]) : '', col = nm ? colourOf(order, nm, me.pal) : [me.blank || '#DDDDDD', '#222222'];
        var ink = o.row(p, { x: tb.x, y: a.y, w: tb.w, h: a.h, cx: a.x + a.w / 2, cy: a.y + a.h / 2, c: row[1] ? p.box(row[1]) : a }, col, i) || [];
        if (ink[0]) row[0].style.setProperty('color', ink[0], 'important'); if (ink[1] && row[1]) row[1].style.setProperty('color', ink[1], 'important');
        if (row[1]) fitName(row[1], row[0]);
      });
    };
  }
  function listOf(o) {
    return function (p, title, list) {
      var ps = words(list), T = p.box(title.parentNode), L = p.box(list.parentNode), B = ps.map(function (e) { return p.box(e); }); p.group();
      if (o.panel) o.panel(p, T, L, B);
      B.forEach(function (b, i) { var n = B[i + 1]; if (n && o.between) o.between(p, L, (b.y + b.h + n.y) / 2, i); });
      B.forEach(function (b, i) { o.mark(p, L.x, b.y + b.h / 2, i, L, b); });
    };
  }
  function place(name, title, list, size) {      // new places for the title and the rules
    return function (l) { if (l.name === name) l.text.forEach(function (b) { var q = b.id === '13' ? title : b.id === '12' ? list : null; if (!q) return; if (q[0] != null) { b.x = q[0]; b.y = q[1]; b.w = q[2]; b.h = q[3]; } if (b.id === '12') { b.size = size; b.bullet = null; b.aft = 0; } }); };
  }
  var tile = function (p, x, y, s, k, a, b) {          // one tile of the Shapes mosaic
    if (b) p.rect(x, y, s, s, 0, b);
    if (k === 0) p.circ(x + s / 2, y + s / 2, s / 2, a);
    if (k === 1) p.path('M' + r2(x) + ' ' + r2(y) + 'H' + r2(x + s) + 'A' + r2(s) + ' ' + r2(s) + ' 0 0 1 ' + r2(x) + ' ' + r2(y + s) + 'Z', a);
    if (k === 2) p.path('M' + r2(x) + ' ' + r2(y + s) + 'L' + r2(x + s / 2) + ' ' + r2(y) + 'L' + r2(x + s) + ' ' + r2(y + s) + 'Z', a);
    if (k === 3) p.path('M' + r2(x + s / 2) + ' ' + r2(y) + 'L' + r2(x + s) + ' ' + r2(y + s / 2) + 'L' + r2(x + s / 2) + ' ' + r2(y + s) + 'L' + r2(x) + ' ' + r2(y + s / 2) + 'Z', a);
    if (k === 4) p.rect(x, y, s, s, 0, a);
    if (k === 5) p.path('M' + r2(x) + ' ' + r2(y + s) + 'A' + r2(s / 2) + ' ' + r2(s / 2) + ' 0 0 1 ' + r2(x + s) + ' ' + r2(y + s) + 'Z', a);
  };
  var leaf = function (p, x, y, r, ang, f, vein) { p.sub({ transform: 'translate(' + r2(x) + ' ' + r2(y) + ') rotate(' + r2(ang) + ')' }, function () { p.path('M0 0Q' + r2(r * 0.35) + ' ' + r2(-r * 0.42) + ' ' + r2(r) + ' 0Q' + r2(r * 0.35) + ' ' + r2(r * 0.42) + ' 0 0Z', f); if (vein) p.line(r * 0.08, 0, r * 0.86, 0, vein, r * 0.035); }); };
  var wave = function (p, x, y, w, foot, amp, seed, f, clip) { var q = rnd(seed), n = 5, d = 'M' + r2(x) + ' ' + r2(y), px = x, py = y; for (var i = 1; i <= n; i++) { var nx = x + w * i / n, ny = y + (q() - 0.5) * 2 * amp; d += 'C' + r2(px + w / n * 0.5) + ' ' + r2(py) + ' ' + r2(nx - w / n * 0.5) + ' ' + r2(ny) + ' ' + r2(nx) + ' ' + r2(ny); px = nx; py = ny; } return p.path(d + 'V' + r2(foot) + 'H' + r2(x) + 'Z', f, clip ? { 'clip-path': clip } : null); };
  var half = function (p, x, y, r, f) { p.path('M' + r2(x - r) + ' ' + r2(y) + 'A' + r2(r) + ' ' + r2(r) + ' 0 0 1 ' + r2(x + r) + ' ' + r2(y) + 'Z', f); };

  /* ---- Horizon: the day goes from sunrise to evening */
  LOOK.Horizon = {
    opt: { tint: '#F8EADB', ink: '#25264D', line: ['#FBE3C6', 4], cover: { x: 118.5, y: 64.5, w: 63, h: 63, geom: 'ellipse', line: ['#E8922C', 3] }, cv: { geom: 'ellipse', line: ['#E8922C', 2] }, high: { geom: 'roundRect', adj: 0.1, line: null } },
    pal: [['#B43B5C', '#FFFFFF'], ['#2E2F5E', '#FFFFFF'], ['#E8922C', '#25264D'], ['#FFF8EE', '#8F2E49'], ['#6B3E73', '#FFFFFF'], ['#F0B9A4', '#25264D'], ['#FFD98A', '#25264D']],
    tune: place('Table and list', [26, 153, 120, 12], [56, 170, 128, 76], 14.5),
    time: week({
      gap: 20, end: 290,
      panel: function (p, W) {
        var x = W.box.x - 2, y = W.box.y - 1, w = W.box.w + 4, h = W.box.h + 13, cl = p.clip(function () { p.rect(x, y, w, h, 4, '#000'); });
        p.rect(x, y, w, h, 4, p.grad(0, 0, 0, 1, [[0, '#FCE6C4'], [0.45, '#F7C096'], [1, '#EE9A86']]));
        p.sub({ 'clip-path': cl }, function () { var f = y + h; wave(p, x, f - 13, w, f, 5, 4, '#E58F95'); wave(p, x, f - 9, w, f, 4, 9, '#C34B6B'); wave(p, x, f - 5, w, f, 3, 23, '#2E2F5E'); });
        p.line(W.box.x + 2, W.top, W.right - 2, W.top, '#2E2F5E', 0.3);
      },
      lunch: function (p, x, y, w, h) { var b = y + h * 0.72, c = x + w / 2; p.circ(c, b, 0.1, '#FFF3D6'); half(p, c, b, h * 0.62, '#FFF0CF'); half(p, c, b, h * 0.46, '#E8922C'); p.line(x + 2, b, x + w - 2, b, '#2E2F5E', 0.35); for (var i = -4; i <= 4; i++) if (Math.abs(i) > 0) p.line(c + i * w / 10.5 - 3, b - 2.2, c + i * w / 10.5 + 3, b - 2.2, '#B43B5C', 0.25, null, { opacity: 0.55 }); },
      empty: function (p, x, y) { p.line(x - 2, y, x + 2, y, '#FFFFFF', 0.5, null, { opacity: 0.6 }); },
      card: function (p, c) { p.rect(c.x + 0.9, c.y + 1, c.w - 1.8, c.h - 2, 3, c.col[0]); },
      key: function (p, q, x, y, w) { var f = q.col[0] === '#FFF8EE' ? '#F0B9A4' : q.col[0]; p.rect(x + 1.5, y, w - 3, 19, 3, '#FFFDF8', { stroke: '#F0DCC8', 'stroke-width': 0.3 }); p.word(q.nm, x + w / 2, y + 6, w - 4, 12, 'color:#25264D'); p.line(x + 5, y + 15.4, x + w - 5, y + 15.4, '#2E2F5E', 0.3); marks(p, q.n, x + w / 2, y + 15.4, w, 6, function (a, b) { half(p, a, b, 2.4, f); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 3, '#2E2F5E'); },
      row: function (p, r, col) { p.rect(r.x, r.y + 1.2, r.w, r.h - 1.6, 3, '#FFFDF8', { stroke: '#F0DCC8', 'stroke-width': 0.25 }); var c = col[0] === '#FFF8EE' ? '#F3C9B0' : col[0]; p.circ(r.cx, r.cy + 0.4, r.h / 2 - 1.3, '#FBE3C6'); p.circ(r.cx, r.cy + 0.4, r.h / 2 - 2.4, c); return [col[0] === '#E8922C' || c === '#F3C9B0' ? '#25264D' : '#FFFFFF', col[0] === '#FFF8EE' ? '#8F2E49' : c === '#E8922C' ? '#A85A08' : c]; }
    }),
    rules: listOf({
      panel: function (p, T) {
        var x = 14, y = 147, w = 182, h = 127, cl = p.clip(function () { p.rect(x, y, w, h, 4, '#000'); });
        p.rect(x, y, w, h, 4, p.grad(0, 0, 0, 1, [[0, '#F9B891'], [0.6, '#FBDDB4'], [1, '#FCE6C4']]));
        p.circ(172, 166, 13, '#FBE3C6'); p.circ(172, 166, 9.6, '#E8922C');
        p.sub({ 'clip-path': cl }, function () { var f = y + h; wave(p, x, f - 23, w, f, 6, 4, '#E8A0A0'); wave(p, x, f - 16, w, f, 5, 9, '#C34B6B'); wave(p, x, f - 10, w, f, 4, 31, '#6B3E73'); wave(p, x, f - 5, w, f, 2, 23, '#2E2F5E'); });
      },
      between: function (p, L, y) { p.line(56, y, 186, y, '#E39A7C', 0.2); },
      mark: function (p, x, y, i) { var r = 5 + i * 0.7, c = ['#B43B5C', '#C4566A', '#D3705A', '#DF8442', '#E8922C'][Math.min(i, 4)]; half(p, 38, y + 4, r + 1, c); p.line(28, y + 4, 48, y + 4, '#2E2F5E', 0.45); p.word(String(i + 1), 38, y + 1.3, 12, 12, 'color:' + (i > 2 ? '#25264D' : '#FFFFFF')); }
    })
  };

  /* ---- Journal: a kept notebook, ribbons, a wax seal */
  LOOK.Journal = {
    opt: { tint: '#EBDCC0', ink: '#3A0F17', line: ['#E2C685', 2.5], cover: { x: 65, y: 50, w: 52, h: 52, geom: 'ellipse', move: { yr: { y: 34 }, title: { y: 106 } } }, cv: { geom: 'ellipse', line: ['#B8923F', 2] }, high: { line: ['#FFFFFF', 7] } },
    pal: [['#8C2F39', '#FFFFFF'], ['#B8923F', '#2A1D1B'], ['#3A0F17', '#F3E3BD'], ['#E9CFC9', '#5A1A24'], ['#6F7F5C', '#FFFFFF'], ['#EBDCC0', '#3A0F17'], ['#5B6F82', '#FFFFFF']],
    tune: place('Table and list', [66, 159, 100, 14], [66, 177, 117, 88], 18),
    ribbon: function (p, x, y, w, h, f) { p.path('M' + r2(x) + ' ' + r2(y) + 'H' + r2(x + w) + 'V' + r2(y + h) + 'L' + r2(x + w / 2) + ' ' + r2(y + h - 2.4) + 'L' + r2(x) + ' ' + r2(y + h) + 'Z', f); },
    seal: function (p, x, y, r, f) { p.circ(x, y, r, f); p.circ(x, y, r * 0.8, 'none', { stroke: '#F3E3BD', 'stroke-width': 0.3, 'stroke-dasharray': '0.8 0.7' }); },
    time: week({
      panel: function (p, W) {
        p.rect(W.box.x + 1, W.box.y + 1.2, W.box.w, W.box.h + 2, 1, '#DED2BF'); p.rect(W.box.x, W.box.y, W.box.w, W.box.h + 2, 1, '#FFFDF8');
        p.rect(W.box.x, W.box.y, W.box.w, W.hb.h, 1, '#5A1A24'); p.rect(W.box.x + 1, W.box.y + 1, W.box.w - 2, W.hb.h - 2, 0.5, 'none', { stroke: '#C7A55B', 'stroke-width': 0.25 });
        W.rows.slice(1).forEach(function (r) { var a = p.box(r[0]); p.line(W.box.x + 3, a.y + a.h, W.right - 3, a.y + a.h, '#D5DCE6', 0.2); });
        p.line(W.left, W.top + 1, W.left, W.foot + 1, '#D98E93', 0.3);
      },
      lunch: function (p, x, y, w, h) { var c = y + h / 2; p.line(x + 6, c, x + w / 2 - 6, c, '#B8923F', 0.35); p.line(x + w / 2 + 6, c, x + w - 6, c, '#B8923F', 0.35); p.poly(x + w / 2, c, 3.6, 2, 1, 0, 'none', { stroke: '#B8923F', 'stroke-width': 0.4 }); p.circ(x + 6, c, 0.9, '#B8923F'); p.circ(x + w - 6, c, 0.9, '#B8923F'); },
      empty: function (p, x, y) { p.circ(x, y, 0.45, '#D9CBB5'); },
      card: function (p, c, me) { me.ribbon(p, c.x + 1.2, c.y + 0.6, c.w - 2.4, c.h - 0.6, c.col[0]); p.line(c.x + 2.2, c.y + 1.7, c.x + c.w - 2.2, c.y + 1.7, c.col[1], 0.25, '0.8 0.7', { opacity: 0.7 }); },
      key: function (p, q, x, y, w, i, me) { p.rect(x + 2, y + 0.8, w - 3, 19, 0.6, '#DED2BF'); p.rect(x + 1.5, y, w - 3, 19, 0.6, '#FFFDF8'); me.ribbon(p, x + 4, y - 1.5, 5, 9, q.col[0]); p.word(q.nm, x + w / 2 + 2, y + 6, w - 10, 15, 'color:#3A0F17'); marks(p, q.n, x + w / 2, y + 14, w, 5, function (a, b) { me.seal(p, a, b, 1.9, q.col[0]); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 1, '#5A1A24'); p.rect(tb.x + 1, hr.y + 1, tb.w - 2, hr.h - 2, 0.5, 'none', { stroke: '#C7A55B', 'stroke-width': 0.25 }); },
      row: function (p, r, col) { p.rect(r.x + 0.7, r.y + 2, r.w, r.h - 1.6, 0.6, '#DED2BF'); p.rect(r.x, r.y + 1.3, r.w, r.h - 1.6, 0.6, '#FFFDF8'); LOOK.Journal.ribbon(p, r.cx - 4, r.y + 0.6, 8, r.h - 1.4, col[0]); return [col[1], '#5A1A24']; }
    }),
    rules: listOf({
      panel: function (p, T, L, B) {
        p.rect(23.5, 147, 167, 113.5, 0, '#F7F2E8');
        p.rect(30, 152.5, 156, 121, 0.8, '#DED2BF'); p.rect(28.5, 151, 156, 121, 0.8, '#FFFDF8');
        for (var y = 178; y < 268; y += 8.8) p.line(30, y, 183, y, '#DCE3EC', 0.2);
        p.line(62, 151, 62, 272, '#D98E93', 0.35);
        p.sub({ transform: 'rotate(-3 106 151)' }, function () { p.rect(90, 147, 32, 8.5, 0, '#E2C685', { opacity: 0.85 }); });
      },
      mark: function (p, x, y, i) { var c = ['#8C2F39', '#B8923F', '#3A0F17', '#8C2F39', '#B8923F'][i % 5]; LOOK.Journal.seal(p, 47, y, 6, c); p.word(String(i + 1), 47, y - 0.4, 12, 17, 'color:' + (c === '#B8923F' ? '#2A1D1B' : '#F3E3BD')); }
    })
  };

  /* ---- Letter: a type specimen in black and red */
  LOOK.Letter = {
    opt: { tint: '#D8CFC0', ink: '#16130F', cover: { x: 158, y: 204, w: 38, h: 48, move: { title: { w: 138 }, '10': { w: 138 } } }, cv: {}, high: {} },
    pal: [['#E5391F', '#FFFFFF'], ['#16130F', '#FFFFFF'], ['#FFFFFF', '#16130F', 1], ['#D9C7A3', '#16130F'], ['#8A8074', '#FFFFFF'], ['#F6B5A8', '#16130F'], ['#FFFFFF', '#C22D17', 1]],
    tune: place('Table and list', [26, 154, 120, 14], [56, 174, 130, 94], 14),
    time: week({
      panel: function (p, W) {
        p.rect(W.box.x, W.box.y - 0.4, W.box.w, 1.8, 0, '#16130F'); p.line(W.box.x, W.top, W.right, W.top, '#16130F', 0.35); p.rect(W.box.x, W.foot + 1, W.box.w, 0.9, 0, '#16130F');
        W.head.forEach(function (c, i) { if (!i) return; var b = p.box(c), L = c.textContent.trim().charAt(0).toUpperCase(); if (L) p.word(L, b.x + b.w / 2, W.top + (W.foot - W.top) * 0.9, b.w + 6, 62, 'color:#E6DCCB'); });
        W.rows.slice(1).forEach(function (r) { var a = p.box(r[0]); p.line(W.box.x, a.y + a.h, W.right, a.y + a.h, '#CFC5B6', 0.2); });
      },
      lunch: function (p, x, y, w, h) { var c = y + h / 2; p.rect(x, c - 1.2, w, 1.5, 0, '#E5391F'); p.rect(x, c + 1, w, 0.35, 0, '#E5391F'); },
      card: function (p, c) { p.rect(c.x + 0.6, c.y + 0.7, c.w - 1.2, c.h - 1.4, 0, c.col[0], c.col[2] ? { stroke: c.col[1], 'stroke-width': 0.5 } : null); },
      key: function (p, q, x, y, w) { p.rect(x + 1, y, w - 2, 1.2, 0, q.col[2] ? '#16130F' : q.col[0]); p.word(q.nm, x + w / 2, y + 6.4, w - 2, 13, 'color:#16130F'); marks(p, q.n, x + w / 2, y + 14, w, 4, function (a, b) { p.rect(a - 1.4, b - 1.4, 2.8, 2.8, 0, q.col[0], q.col[2] ? { stroke: q.col[1], 'stroke-width': 0.35 } : null); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y - 0.4, tb.w, 1.8, 0, '#16130F'); p.line(tb.x, hr.y + hr.h, tb.x + tb.w, hr.y + hr.h, '#16130F', 0.35); },
      row: function (p, r, col, i) { p.line(r.x, r.y + r.h, r.x + r.w, r.y + r.h, '#BDB5A8', 0.25); p.rect(r.c.x, r.cy - 4.2, r.c.w - 4, 8.4, 0, col[0], col[2] ? { stroke: col[1], 'stroke-width': 0.5 } : null); return ['#E5391F', col[1]]; }
    }),
    rules: listOf({
      panel: function (p) { p.rect(14, 147, 182, 127, 0, '#16130F'); p.line(24, 170, 186, 170, '#F7F3EC', 0.25); },
      between: function (p, L, y) { p.line(24, y, 186, y, '#5A544B', 0.2); },
      mark: function (p, x, y, i) { p.word(String(i + 1), 40, y - 0.6, 24, 32, 'color:#E5391F'); }
    })
  };

  /* ---- Shapes: every class has its own shape and colour */
  var SH = ['#0F7B5F', '#DB5A7B', '#F7CE46', '#1D1D1B'];
  LOOK.Shapes = {
    opt: { tint: '#ECE6D8', ink: '#1D1D1B', cover: { x: 50.4, y: 50.4, w: 72.8, h: 72.8 }, cv: { geom: 'ellipse' }, high: {} },
    pal: [['#0F7B5F', '#FFFFFF', 0, '#F7CE46'], ['#DB5A7B', '#FFFFFF', 1, '#1D1D1B'], ['#F7CE46', '#1D1D1B', 2, '#DB5A7B'], ['#1D1D1B', '#FFFFFF', 3, '#F7CE46'], ['#FFFFFF', '#1D1D1B', 5, '#0F7B5F'], ['#F3B9C8', '#1D1D1B', 1, '#0F7B5F'], ['#A9D3C6', '#1D1D1B', 2, '#1D1D1B']],
    tune: place('Table and list', [26, 153, 110, 13], [50, 172, 103, 94], 12.5),
    time: week({
      panel: function (p, W) { p.rect(W.box.x, W.box.y, W.box.w, W.hb.h, 0, '#1D1D1B'); p.rect(W.box.x, W.foot + 1, W.box.w, 0.8, 0, '#1D1D1B'); p.rect(W.box.x, W.top, W.hb.w, W.foot - W.top + 1, 0, '#E9E3D4'); },
      lunch: function (p, x, y, w, h) { var s = h - 7, n = Math.floor(w / s); s = w / n; var k0 = [0, 1, 4, 5, 3, 2, 1, 0, 5, 3]; for (var i = 0; i < n; i++) { var a = SH[(i * 3) % 4], b = ['#FFFFFF', '#E9E3D4'][i % 2]; tile(p, x + s * i, y + h / 2 - s / 2, s, k0[i % 10], a, b); } },
      empty: function (p, x, y, c, i) { tile(p, x - 1.3, y - 1.3, 2.6, [0, 2, 3, 4][(c.r + c.c) % 4], '#DDD5C3'); },
      card: function (p, c) { var x = c.x + 0.6, y = c.y + 0.6, w = c.w - 1.2, h = c.h - 1.2, s = 4.2; p.rect(x, y, w, h, 0, c.col[0], c.col[0] === '#FFFFFF' ? { stroke: '#1D1D1B', 'stroke-width': 0.3 } : null); tile(p, x + w - s, y, s, c.col[2] === 1 ? 4 : c.col[2], c.col[3]); },
      key: function (p, q, x, y, w) { p.rect(x + 1, y, w - 2, 19, 0, '#FFFFFF'); p.rect(x + 1, y, 1.6, 19, 0, q.col[0] === '#FFFFFF' ? q.col[3] : q.col[0]); p.word(q.nm, x + w / 2 + 0.8, y + 6, w - 4, 12, 'color:#1D1D1B'); marks(p, q.n, x + w / 2 + 0.8, y + 13.4, w, 5, function (a, b) { tile(p, a - 1.9, b - 1.9, 3.8, q.col[2], q.col[0] === '#FFFFFF' ? q.col[3] : q.col[0]); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 0, '#1D1D1B'); },
      row: function (p, r, col) { var c = col[0] === '#FFFFFF' ? col[3] : col[0], s = r.h - 1.6; p.rect(r.x, r.y + 1.2, r.w, s, 0, '#FFFFFF'); tile(p, r.cx - s / 2, r.y + 1.2, s, col[2] === 5 ? 1 : col[2], c, '#EFE9DB'); return [col[2] === 2 || c === '#F7CE46' ? '#1D1D1B' : '#FFFFFF', c === '#F7CE46' ? '#1D1D1B' : c]; }
    }),
    rules: listOf({
      panel: function (p) { p.rect(14, 147, 182, 126, 0, '#1D1D1B'); var s = 21, k = [[1, 0], [4, 3], [2, 1], [0, 5], [5, 2], [3, 4]], q = 0; for (var r = 0; r < 6; r++) for (var c = 0; c < 2; c++) { var a = ['#F7CE46', '#DB5A7B', '#0F7B5F', '#FFFFFF'][(r + c * 2 + (r > 2 ? 1 : 0)) % 4]; tile(p, 154 + c * s, 147 + r * s, s, k[r][c], a, (r + c) % 2 ? '#2F2F2C' : '#1D1D1B'); } },
      between: function (p, L, y) { p.line(50, y, 142, y, '#55534D', 0.2); },
      mark: function (p, x, y, i) { var c = ['#0F7B5F', '#DB5A7B', '#F7CE46', '#FFFFFF'][i % 4], k = [0, 1, 4, 3][i % 4]; tile(p, 26, y - 7, 14, k, c); p.word(String(i + 1), k === 1 ? 31.4 : 33, y - (k === 1 ? 1.4 : 0), 14, 15, 'color:' + (i % 4 > 1 ? '#1D1D1B' : '#FFFFFF')); }
    })
  };

  /* ---- Gallery: framed pictures and museum labels */
  var GA = { k: '#141414', y: '#F5C400', w: '#FFFFFF', s: '#CFC7B8', p: '#E6E2DA', r: '#D8492B', b: '#2B5D8C' };
  LOOK.Gallery = {
    pal: [['#F5C400', '#141414'], ['#141414', '#FFFFFF'], ['#FFFFFF', '#141414'], ['#CFC7B8', '#141414'], ['#D8492B', '#FFFFFF'], ['#2B5D8C', '#FFFFFF'], ['#FBE58F', '#141414']],
    scene: { Contents: 'tower', 'Section opener 1': 'sun', 'Section opener 2': 'people', 'Section opener 3': 'grid', 'Section opener 4': 'steps', 'Section opener 5': 'moon', Welcome: 'grid2', 'Statement and three points': 'target', 'Table, photo and list': 'bubbles' },
    draw: {                                       // modern paintings, hung in the frames
      sun: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, '#F3EBD8'); p.circ(x + w * 0.56, y + h * 0.34, w * 0.27, GA.y); p.rect(x, y + h * 0.56, w, h * 0.44, 0, GA.k); p.path('M' + x + ' ' + (y + h * 0.56) + 'L' + (x + w * 0.38) + ' ' + (y + h * 0.3) + 'L' + (x + w * 0.7) + ' ' + (y + h * 0.56) + 'Z', GA.b); for (var i = 0; i < 7; i++) p.rect(x + w * (0.56 - 0.24 + i * 0.022), y + h * (0.61 + i * 0.05), w * (0.48 - i * 0.044), h * 0.022, 0, GA.y); },
      people: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.y); var c = [GA.k, GA.r, GA.w, GA.b, GA.k, GA.w, GA.r, GA.b, GA.k], i, r; for (r = 0; r < 3; r++) for (i = 0; i < 4 - r % 2; i++) { var s = w / 4, cx = x + s * (i + 0.5 + (r % 2) * 0.5), by = y + h * (0.55 + r * 0.225), f = c[(r * 4 + i) % 9]; half(p, cx, by, s * 0.46, f); p.circ(cx, by - s * 0.66, s * 0.2, f); } p.rect(x + w * 0.16, y + h * 0.08, w * 0.68, h * 0.2, 0, GA.k); p.line(x + w * 0.22, y + h * 0.14, x + w * 0.62, y + h * 0.14, GA.w, 0.9); p.line(x + w * 0.22, y + h * 0.19, x + w * 0.5, y + h * 0.19, GA.y, 0.9); },
      grid: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.w); var v = [0, 0.3, 0.62, 1], u = [0, 0.2, 0.52, 0.78, 1], f = [GA.y, GA.w, GA.r, GA.w, GA.b, GA.w, GA.p, GA.y, GA.w, GA.w, GA.k, GA.p], n = 0, i, j; for (j = 0; j < 4; j++) for (i = 0; i < 3; i++) p.rect(x + w * v[i], y + h * u[j], w * (v[i + 1] - v[i]), h * (u[j + 1] - u[j]), 0, f[n++]); [1, 2].forEach(function (k) { p.rect(x + w * v[k] - 1.2, y, 2.4, h, 0, GA.k); }); [1, 2, 3].forEach(function (k) { p.rect(x, y + h * u[k] - 1.2, w, 2.4, 0, GA.k); }); },
      grid2: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.p); var s = w / 3, c = [GA.y, GA.k, GA.r, GA.w, GA.b], q = rnd(8), n = Math.ceil(h / s); for (var j = 0; j < n; j++) for (var i = 0; i < 3; i++) tile(p, x + s * i, y + s * j, s, Math.floor(q() * 6), c[(i * 2 + j * 3) % 5], (i + j) % 2 ? '#F3EBD8' : GA.p); },
      steps: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, '#F3EBD8'); var c = [GA.b, GA.r, GA.k, GA.y, GA.k]; for (var i = 0; i < 5; i++) p.rect(x + w * i / 5, y + h * (0.78 - i * 0.13), w / 5 + 0.2, h, 0, c[i]); p.circ(x + w * 0.26, y + h * 0.24, w * 0.13, GA.y); p.circ(x + w * 0.9, y + h * 0.2, w * 0.045, GA.r); p.line(x + w * 0.9, y + h * 0.26, x + w * 0.9, y + h * 0.17, GA.r, 0.01); },
      moon: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.b); p.circ(x + w * 0.5, y + h * 0.34, w * 0.3, GA.w); p.circ(x + w * 0.6, y + h * 0.31, w * 0.26, GA.b); var i; for (i = 0; i < 6; i++) p.path('M' + (x + w * i / 5 - w * 0.2) + ' ' + (y + h) + 'L' + (x + w * i / 5) + ' ' + (y + h * (0.66 - (i % 3) * 0.05)) + 'L' + (x + w * i / 5 + w * 0.2) + ' ' + (y + h) + 'Z', [GA.k, GA.y, GA.r][i % 3]); [[0.14, 0.12], [0.85, 0.1], [0.9, 0.44], [0.12, 0.5], [0.7, 0.55]].forEach(function (q) { p.star4(x + w * q[0], y + h * q[1], w * 0.035, GA.y); }); },
      tower: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, '#F3EBD8'); var n = 7, c = [GA.y, GA.k, GA.r, GA.w, GA.b, GA.y, GA.k], s = h / n; for (var i = 0; i < n; i++) { p.rect(x, y + s * i, w, s, 0, i % 2 ? GA.p : '#F3EBD8'); tile(p, x + (i % 2 ? w - s : 0), y + s * i, s, [1, 0, 2, 0, 3, 1, 5][i], c[i]); tile(p, x + (i % 2 ? 0 : w - s * 0.9), y + s * i + (i % 2 ? 0 : s * 0.1), s * 0.9, [5, 3, 4, 1, 0, 2, 0][i], c[(i + 3) % 7]); } },
      target: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.p); [GA.k, GA.y, GA.w, GA.r].forEach(function (c, i) { p.circ(x + w / 2, y + h / 2, w * (0.44 - i * 0.11), c); }); },
      bubbles: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, GA.y); var b = function (cx, cy, r, f, d) { p.circ(x + w * cx, y + h * cy, w * r, f); p.path('M' + (x + w * (cx - d * r * 0.2)) + ' ' + (y + h * cy + w * r * 0.7) + 'L' + (x + w * (cx - d * r * 1.05)) + ' ' + (y + h * cy + w * r * 1.35) + 'L' + (x + w * (cx - d * r * 0.85)) + ' ' + (y + h * cy + w * r * 0.3) + 'Z', f); }; b(0.38, 0.24, 0.27, GA.k, 1); b(0.66, 0.5, 0.25, GA.w, -1); b(0.34, 0.76, 0.24, GA.r, 1); [0, 1, 2].forEach(function (i) { p.circ(x + w * (0.27 + i * 0.11), y + h * 0.24, w * 0.032, GA.y); p.line(x + w * 0.54, y + h * (0.47 + i * 0.03), x + w * (0.78 - i * 0.04), y + h * (0.47 + i * 0.03), GA.k, 0.8); }); p.line(x + w * 0.25, y + h * 0.765, x + w * 0.31, y + h * 0.79, GA.w, 1.3); p.line(x + w * 0.31, y + h * 0.79, x + w * 0.44, y + h * 0.73, GA.w, 1.3); }
    },
    tune: place('Table, photo and list', [], [122, 178, 66, 90], 12),
    time: week({
      panel: function (p, W) { p.rect(W.box.x, W.box.y, W.box.w, W.hb.h, 0, GA.k); p.rect(W.box.x, W.top, W.box.w, 1, 0, GA.y); W.rows.slice(1).forEach(function (r) { var a = p.box(r[0]); p.line(W.box.x, a.y + a.h, W.right, a.y + a.h, '#CFCAC0', 0.2); }); p.rect(W.box.x, W.foot + 1, W.box.w, 0.8, 0, GA.k); },
      lunch: function (p, x, y, w, h) { p.rect(x, y + h / 2 - 2.6, w, 5.2, 0, GA.k); for (var i = 0; i < 24; i++) p.rect(x + w * i / 24 + w / 96, y + h / 2 - 1.1, w / 48, 2.2, 0, i % 4 ? '#5A5750' : GA.y); },
      empty: function (p, x, y) { p.rect(x - 1.3, y - 1.3, 2.6, 2.6, 0, 'none', { stroke: '#CFCAC0', 'stroke-width': 0.3 }); },
      card: function (p, c) { var x = c.x + 0.9, y = c.y + 0.9, w = c.w - 2.2, h = c.h - 2.2; p.rect(x + 0.7, y + 0.8, w, h, 0, '#C4BEB2'); p.rect(x, y, w, h, 0, GA.k); p.rect(x + 0.7, y + 0.7, w - 1.4, h - 1.4, 0, GA.w); p.rect(x + 1.4, y + 1.4, w - 2.8, h - 2.8, 0, c.col[0]); },
      key: function (p, q, x, y, w) { p.rect(x + 2, y + 0.8, w - 3, 19, 0, '#C4BEB2'); p.rect(x + 1.3, y, w - 3, 19, 0, GA.w); p.rect(x + 1.3, y, 1.7, 19, 0, q.col[0] === GA.w ? GA.p : q.col[0]); p.word(q.nm, x + w / 2 + 0.6, y + 6.2, w - 5, 12.5, 'color:#141414'); marks(p, q.n, x + w / 2 + 0.6, y + 13.6, w, 5.2, function (a, b) { p.rect(a - 1.9, b - 1.9, 3.8, 3.8, 0, GA.k); p.rect(a - 1.3, b - 1.3, 2.6, 2.6, 0, q.col[0]); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 0, GA.k); p.rect(tb.x, hr.y + hr.h, tb.w, 1, 0, GA.y); },
      row: function (p, r, col) { p.rect(r.x + 0.6, r.y + 2.6, r.w, r.h - 2, 0, '#CFCAC0'); p.rect(r.x, r.y + 2, r.w, r.h - 2, 0, GA.w); var s = r.h - 4.4, cy = r.y + 1 + r.h / 2; p.rect(r.cx - s / 2, cy - s / 2, s, s, 0, GA.k); p.rect(r.cx - s / 2 + 0.7, cy - s / 2 + 0.7, s - 1.4, s - 1.4, 0, col[0]); return [col[1], GA.k]; }
    }),
    rules: listOf({
      between: function (p, L, y) { p.line(106, y, 188, y, '#BDB6A8', 0.2); },
      mark: function (p, x, y, i) { var k = i % 2; p.rect(106, y - 5.5, 11, 11, 0, k ? GA.k : GA.y); p.word(String(i + 1), 111.5, y, 11, 15, 'color:' + (k ? GA.y : GA.k)); }
    })
  };

  /* ---- Herbarium: pressed plants */
  var HB = { d: '#22382B', g: '#6E8F72', l: '#A9BF9F', t: '#C86F4A', o: '#D9A441', c: '#F6F1E4', p: '#E4E9D8', s: '#EFE6D2' };
  var plant = {
    sprig: function (p, x, foot, h, n, size, cols, bend) {   // a stem with pairs of leaves
      var top = foot - h, b = bend || 0; p.path('M' + r2(x) + ' ' + r2(foot) + 'Q' + r2(x + b) + ' ' + r2(foot - h / 2) + ' ' + r2(x) + ' ' + r2(top), 'none', { stroke: HB.d, 'stroke-width': r2(Math.max(0.25, h / 130)), 'stroke-linecap': 'round' });
      for (var i = 0; i < n; i++) { var t = (i + 0.6) / (n + 0.2), y = foot - h * t, xx = x + b * 2 * t * (1 - t), s = size * (1 - t * 0.45); leaf(p, xx, y, s, -38, cols[i % cols.length], 'rgba(255,255,255,0.35)'); leaf(p, xx, y, s, 218, cols[(i + 1) % cols.length], 'rgba(255,255,255,0.35)'); }
      leaf(p, x, top + 0.3, size * 0.6, -90, cols[0]);
    },
    olive: function (p, x, foot, h, s, b) { plant.sprig(p, x, foot, h, 6, s, [HB.g, HB.d], b); [[0.3, 1], [0.48, -1], [0.66, 1]].forEach(function (q) { var y = foot - h * q[0], xx = x + (b || 0) * 2 * q[0] * (1 - q[0]) + q[1] * s * 0.3; p.add('ellipse', { cx: xx, cy: y + s * 0.3, rx: s * 0.13, ry: s * 0.19, fill: HB.t }); }); },
    flower: function (p, x, y, r, f, c) { for (var i = 0; i < 6; i++) { var a = Math.PI * i / 3; p.add('ellipse', { cx: x + Math.cos(a) * r * 0.58, cy: y + Math.sin(a) * r * 0.58, rx: r * 0.5, ry: r * 0.36, fill: f, transform: 'rotate(' + r2(i * 60) + ' ' + r2(x + Math.cos(a) * r * 0.58) + ' ' + r2(y + Math.sin(a) * r * 0.58) + ')' }); } p.circ(x, y, r * 0.32, c); },
    bloom: function (p, x, foot, h, r, f, c, b) { p.path('M' + r2(x) + ' ' + r2(foot) + 'Q' + r2(x + (b || 0)) + ' ' + r2(foot - h / 2) + ' ' + r2(x) + ' ' + r2(foot - h), 'none', { stroke: HB.d, 'stroke-width': r2(Math.max(0.25, h / 130)) }); [0.25, 0.45].forEach(function (t, i) { leaf(p, x + (b || 0) * 2 * t * (1 - t), foot - h * t, r * 1.5, i ? 215 : -35, i ? HB.g : HB.l, 'rgba(255,255,255,0.4)'); }); plant.flower(p, x, foot - h, r, f, c); },
    wheat: function (p, x, foot, h, s, b) { p.path('M' + r2(x) + ' ' + r2(foot) + 'Q' + r2(x + b) + ' ' + r2(foot - h / 2) + ' ' + r2(x) + ' ' + r2(foot - h), 'none', { stroke: '#B88A35', 'stroke-width': r2(h / 130) }); for (var i = 0; i < 7; i++) { var y = foot - h * (0.62 + i * 0.055); leaf(p, x + b * 0.25, y, s, -60, HB.o); leaf(p, x + b * 0.25, y, s, 240, '#C8923A'); } leaf(p, x, foot - h * 0.98, s, -90, HB.o); },
    fern: function (p, x, foot, h, s, b) { var n = 13; p.path('M' + r2(x) + ' ' + r2(foot) + 'Q' + r2(x + b) + ' ' + r2(foot - h / 2) + ' ' + r2(x) + ' ' + r2(foot - h), 'none', { stroke: HB.d, 'stroke-width': r2(h / 150) }); for (var i = 0; i < n; i++) { var t = 0.14 + 0.84 * i / n, k = Math.sin(Math.PI * (0.18 + t * 0.8)) * s, xx = x + b * 2 * t * (1 - t), y = foot - h * t; leaf(p, xx, y, k, -24, i % 2 ? HB.g : '#4F7358'); leaf(p, xx, y, k, 204, i % 2 ? HB.g : '#4F7358'); } },
    cactus: function (p, x, foot, h) { var w = h * 0.34, pad = function (cx, cy, rx, ry, a, f) { p.add('ellipse', { cx: cx, cy: cy, rx: rx, ry: ry, fill: f, transform: 'rotate(' + a + ' ' + r2(cx) + ' ' + r2(cy) + ')' }); for (var i = 0; i < 7; i++) p.circ(cx + Math.cos(i * 2.4) * rx * 0.55, cy + Math.sin(i * 2.4) * ry * 0.6, h * 0.008, '#F6F1E4'); }; pad(x, foot - h * 0.24, w * 0.5, h * 0.26, 0, '#4F7358'); pad(x - w * 0.55, foot - h * 0.6, w * 0.38, h * 0.2, -24, HB.g); pad(x + w * 0.5, foot - h * 0.64, w * 0.4, h * 0.22, 22, '#5E8264'); [[-0.85, -0.79], [-0.55, -0.83], [0.66, -0.88], [0.98, -0.8], [0.42, -0.87]].forEach(function (q, i) { p.add('ellipse', { cx: x + w * q[0], cy: foot + h * q[1], rx: h * 0.032, ry: h * 0.046, fill: i % 2 ? HB.t : HB.o }); }); }
  };
  var paper = function (p, x, y, w, h, f) { p.rect(x, y, w, h, 0, f || HB.p); };
  LOOK.Herbarium = {
    pal: [['#6E8F72', '#FFFFFF'], ['#C86F4A', '#FFFFFF'], ['#D9A441', '#1E2A22'], ['#22382B', '#FFFFFF'], ['#C9D6C4', '#1E2A22'], ['#EBC4A8', '#1E2A22'], ['#8E6C88', '#FFFFFF']],
    scene: { Contents: 'tall', 'Section opener 1': 'olive', 'Section opener 2': 'meadow', 'Section opener 3': 'wheat', 'Section opener 4': 'cactus', 'Section opener 5': 'bloom', Welcome: 'bouquet', 'Statement and three points': 'one', 'Table, photo and list': 'pots' },
    draw: {
      olive: function (p, x, y, w, h) { paper(p, x, y, w, h); p.circ(x + w / 2, y + h * 0.44, w * 0.3, HB.s); plant.olive(p, x + w / 2, y + h * 0.9, h * 0.76, w * 0.24, w * 0.06); plant.sprig(p, x + w * 0.24, y + h * 0.95, h * 0.42, 4, w * 0.13, [HB.l, HB.g], -3); plant.sprig(p, x + w * 0.76, y + h * 0.95, h * 0.42, 4, w * 0.13, [HB.g, HB.l], 3); },
      meadow: function (p, x, y, w, h) { paper(p, x, y, w, h); var f = y + h * 0.9, c = [[0.5, 0.64, HB.t, HB.o], [0.32, 0.5, HB.o, HB.d], [0.68, 0.52, '#E9C6B0', HB.t], [0.18, 0.34, HB.t, HB.o], [0.83, 0.36, HB.o, HB.t]]; c.forEach(function (q, i) { plant.bloom(p, x + w * q[0], f, h * q[1], w * 0.085, q[2], q[3], i % 2 ? 4 : -4); }); p.add('ellipse', { cx: x + w / 2, cy: y + h, rx: w * 0.5, ry: h * 0.13, fill: HB.g }); [0.25, 0.42, 0.6, 0.75].forEach(function (q) { leaf(p, x + w * q, y + h * 0.9, w * 0.09, -70, HB.d); leaf(p, x + w * q, y + h * 0.9, w * 0.08, -115, '#4F7358'); }); },
      wheat: function (p, x, y, w, h) { paper(p, x, y, w, h); p.circ(x + w * 0.5, y + h * 0.4, w * 0.2, '#EFC98A'); [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].forEach(function (q, i) { plant.wheat(p, x + w * q, y + h * 0.96, h * (0.6 + [0.02, 0.1, 0.18, 0.15, 0.09, 0][i]), w * 0.085, (q - 0.5) * 26); }); p.add('ellipse', { cx: x + w / 2, cy: y + h * 1.02, rx: w * 0.46, ry: h * 0.1, fill: HB.g }); },
      cactus: function (p, x, y, w, h) { paper(p, x, y, w, h); p.circ(x + w * 0.68, y + h * 0.3, w * 0.1, HB.o); p.add('ellipse', { cx: x + w / 2, cy: y + h * 1.02, rx: w * 0.5, ry: h * 0.22, fill: '#E3BE95' }); plant.cactus(p, x + w * 0.48, y + h * 0.86, h * 0.66); plant.cactus(p, x + w * 0.79, y + h * 0.88, h * 0.26); plant.cactus(p, x + w * 0.2, y + h * 0.88, h * 0.22); },
      bloom: function (p, x, y, w, h) { paper(p, x, y, w, h); p.circ(x + w / 2, y + h * 0.4, w * 0.3, HB.s); plant.bloom(p, x + w / 2, y + h * 0.95, h * 0.56, w * 0.19, HB.t, HB.o, 5); plant.sprig(p, x + w * 0.27, y + h * 0.95, h * 0.5, 5, w * 0.13, [HB.g, HB.d], -5); plant.sprig(p, x + w * 0.73, y + h * 0.95, h * 0.5, 5, w * 0.13, [HB.d, HB.g], 5); },
      bouquet: function (p, x, y, w, h) { paper(p, x, y, w, h); var f = y + h * 0.82; plant.sprig(p, x + w * 0.34, f, h * 0.5, 5, w * 0.15, [HB.d, HB.g], -6); plant.sprig(p, x + w * 0.66, f, h * 0.5, 5, w * 0.15, [HB.g, HB.d], 6); plant.bloom(p, x + w * 0.5, f, h * 0.56, w * 0.12, HB.t, HB.o, 2); plant.bloom(p, x + w * 0.36, f, h * 0.34, w * 0.09, HB.o, HB.t, -3); plant.bloom(p, x + w * 0.64, f, h * 0.36, w * 0.09, '#E9C6B0', HB.t, 3); p.path('M' + r2(x + w * 0.3) + ' ' + r2(f - h * 0.1) + 'H' + r2(x + w * 0.7) + 'L' + r2(x + w * 0.63) + ' ' + r2(f + h * 0.12) + 'H' + r2(x + w * 0.37) + 'Z', HB.t); p.rect(x + w * 0.28, f - h * 0.115, w * 0.44, h * 0.03, 0.5, '#A8573A'); p.path('M' + r2(x + w * 0.335) + ' ' + r2(f) + 'l' + [1, 2, 3, 4, 5, 6].map(function (i) { return r2(w * 0.055) + ' ' + r2(i % 2 ? -h * 0.025 : h * 0.025); }).join('l'), 'none', { stroke: HB.s, 'stroke-width': 0.5 }); },
      one: function (p, x, y, w, h) { paper(p, x, y, w, h); plant.olive(p, x + w / 2, y + h * 0.92, h * 0.78, w * 0.26, 2); },
      tall: function (p, x, y, w, h) { paper(p, x, y, w, h); plant.fern(p, x + w * 0.3, y + h * 0.97, h * 0.78, w * 0.36, -5); plant.bloom(p, x + w * 0.68, y + h * 0.97, h * 0.62, w * 0.17, HB.t, HB.o, 6); plant.bloom(p, x + w * 0.46, y + h * 0.97, h * 0.4, w * 0.12, HB.o, HB.d, 3); plant.sprig(p, x + w * 0.84, y + h * 0.97, h * 0.38, 6, w * 0.16, [HB.g, HB.d], 2); plant.bloom(p, x + w * 0.16, y + h * 0.97, h * 0.24, w * 0.1, '#E9C6B0', HB.t, -2); p.rect(x, y + h * 0.965, w, h * 0.04, 0, HB.g); },
      pots: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, '#F6F1E4'); var sh = function (sy) { p.rect(x, y + h * sy, w, h * 0.018, 0, '#B98E5A'); }, pot = function (cx, sy, s, f) { var b = y + h * sy; p.path('M' + r2(x + w * (cx - s)) + ' ' + r2(b - w * s * 1.7) + 'H' + r2(x + w * (cx + s)) + 'L' + r2(x + w * (cx + s * 0.72)) + ' ' + r2(b) + 'H' + r2(x + w * (cx - s * 0.72)) + 'Z', f); p.rect(x + w * (cx - s * 1.12), b - w * s * 2, w * s * 2.24, w * s * 0.42, 0.4, f); return b - w * s * 1.9; };
        var a = pot(0.27, 0.46, 0.12, HB.t); plant.sprig(p, x + w * 0.27, a, h * 0.25, 4, w * 0.15, [HB.g, HB.d], 1); a = pot(0.7, 0.46, 0.13, HB.d); plant.cactus(p, x + w * 0.7, a + 1, h * 0.19); sh(0.46); a = pot(0.3, 0.93, 0.13, HB.o); plant.bloom(p, x + w * 0.22, a, h * 0.2, w * 0.075, HB.t, HB.o, -2); plant.bloom(p, x + w * 0.38, a, h * 0.25, w * 0.085, '#E9C6B0', HB.t, 2); a = pot(0.73, 0.93, 0.12, HB.t); plant.sprig(p, x + w * 0.73, a, h * 0.27, 6, w * 0.13, [HB.d, HB.g], 1); sh(0.93); }
    },
    tune: place('Table, photo and list', [], [122, 175, 68, 91], 12),
    time: week({
      panel: function (p, W) { p.rect(W.box.x - 1.5, W.box.y - 0.5, W.box.w + 3, W.box.h + 3, 4, '#FBF8EF', { stroke: '#CFD6C2', 'stroke-width': 0.3 }); p.path('M' + r2(W.box.x - 1.5) + ' ' + r2(W.top) + 'V' + r2(W.box.y + 3.5) + 'q0 -4 4 -4H' + r2(W.right - 2.5) + 'q4 0 4 4V' + r2(W.top) + 'Z', HB.d); W.rows.slice(1, -1).forEach(function (r) { var a = p.box(r[0]); p.line(W.box.x + 3, a.y + a.h, W.right - 3, a.y + a.h, '#DEE2D0', 0.2); }); },
      lunch: function (p, x, y, w, h) { var c = y + h / 2; p.path('M' + r2(x) + ' ' + r2(c) + [0, 1, 2, 3, 4, 5].map(function (i) { return 'q' + r2(w / 12) + ' ' + (i % 2 ? 4 : -4) + ' ' + r2(w / 6) + ' 0'; }).join(''), 'none', { stroke: HB.d, 'stroke-width': 0.4 }); for (var i = 0; i < 18; i++) { var t = (i + 0.5) / 18, yy = c - Math.sin(t * 6 * Math.PI) * 2; leaf(p, x + w * t, yy, 5, i % 2 ? 40 : -45, [HB.g, HB.t, HB.d, HB.o][i % 4]); } },
      empty: function (p, x, y) { leaf(p, x - 1.6, y + 1, 3.6, -32, '#DEE5D3'); },
      card: function (p, c) { var x = c.x + 1, y = c.y + 1, w = c.w - 2, h = c.h - 2, r = 6; p.path('M' + r2(x + r) + ' ' + r2(y) + 'H' + r2(x + w - 1) + 'q1 0 1 1V' + r2(y + h - r) + 'q0 ' + r + ' ' + -r + ' ' + r + 'H' + r2(x + 1) + 'q-1 0 -1 -1V' + r2(y + r) + 'q0 ' + -r + ' ' + r + ' ' + -r + 'Z', c.col[0]); },
      key: function (p, q, x, y, w) { p.rect(x + 1.5, y, w - 3, 19, 3, '#FBF8EF', { stroke: '#CFD6C2', 'stroke-width': 0.3 }); p.word(q.nm, x + w / 2, y + 6, w - 4, 13, 'color:#22382B'); p.line(x + w / 2 - 9, y + 15, x + w / 2 + 9, y + 15, HB.d, 0.25); marks(p, q.n, x + w / 2, y + 15, w, 5, function (a, b, i) { leaf(p, a, b, 4.6, i % 2 ? -62 : -118, q.col[0]); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 3, HB.d); },
      row: function (p, r, col) { p.rect(r.x, r.y + 1.3, r.w, r.h - 1.6, 3, '#FBF8EF', { stroke: '#DEE2D0', 'stroke-width': 0.25 }); p.circ(r.cx, r.cy + 0.5, r.h / 2 - 1.8, col[0]); return [col[1], HB.d]; }
    }),
    rules: listOf({
      between: function (p, L, y) { p.line(106, y, 190, y, '#C3CDB4', 0.2); },
      mark: function (p, x, y, i) { var c = [HB.d, HB.t, HB.g, HB.o][i % 4]; leaf(p, 112, y + 1.5, 9.5, -28, c); leaf(p, 112, y + 1.5, 9.5, 208, c); p.circ(112, y, 5, c); p.word(String(i + 1), 112, y - 0.3, 10, 17, 'color:' + (i % 4 === 3 ? '#1E2A22' : '#FFFFFF')); }
    })
  };

  /* ---- Edition: a magazine, cut-paper pictures */
  var ED = { a: '#2B1B3D', c: '#FF5C4D', l: '#D9CCE8', e: '#F5EFE4', m: '#8F78AE', g: '#F3C06B' };
  var cut = {
    plant: function (p, x, foot, s, f) { [[-58, 1], [-90, 1.25], [-122, 1], [-30, 0.72], [-150, 0.72]].forEach(function (q, i) { leaf(p, x, foot, s * q[1], q[0], i % 2 ? f : ED.m); }); p.path('M' + r2(x - s * 0.3) + ' ' + r2(foot - s * 0.06) + 'H' + r2(x + s * 0.3) + 'L' + r2(x + s * 0.2) + ' ' + r2(foot + s * 0.45) + 'H' + r2(x - s * 0.2) + 'Z', ED.c); },
    books: function (p, x, foot, w, n) { var c = [ED.a, ED.c, ED.e, ED.m, ED.g], b = foot; for (var i = 0; i < n; i++) { var h = w * 0.16, ww = w * (1 - (i % 3) * 0.09), xx = x - w / 2 + (i % 2) * w * 0.07; b -= h; p.rect(xx, b, ww, h, 0.5, c[i % 5]); p.rect(xx + ww * 0.1, b, ww * 0.05, h, 0, c[(i + 1) % 5]); } return b; },
    bubble: function (p, x, y, w, h, f, d) { p.rect(x, y, w, h, h * 0.3, f); var t = d > 0 ? x + w * 0.24 : x + w * 0.76; p.path('M' + r2(t - w * 0.08) + ' ' + r2(y + h - 0.4) + 'H' + r2(t + w * 0.08) + 'L' + r2(t - d * w * 0.1) + ' ' + r2(y + h * 1.32) + 'Z', f); },
    pencil: function (p, x, foot, h, w, f) { p.rect(x - w / 2, foot - h * 0.82, w, h * 0.82, 0, f); p.path('M' + r2(x - w / 2) + ' ' + r2(foot - h * 0.82) + 'L' + r2(x) + ' ' + r2(foot - h) + 'L' + r2(x + w / 2) + ' ' + r2(foot - h * 0.82) + 'Z', '#F1D9B5'); p.path('M' + r2(x - w * 0.17) + ' ' + r2(foot - h * 0.94) + 'L' + r2(x) + ' ' + r2(foot - h) + 'L' + r2(x + w * 0.17) + ' ' + r2(foot - h * 0.94) + 'Z', ED.a); p.rect(x - w / 6, foot - h * 0.82, w / 3, h * 0.82, 0, '#FFFFFF', { opacity: 0.18 }); }
  };
  LOOK.Edition = {
    pal: [['#2B1B3D', '#FFFFFF'], ['#FF5C4D', '#1C1524'], ['#CDBBE2', '#1C1524'], ['#F3C06B', '#1C1524'], ['#8F78AE', '#FFFFFF'], ['#FFD0C8', '#1C1524'], ['#FFFFFF', '#1C1524']],
    scene: { Contents: 'strip', 'Section opener 1': 'window', 'Section opener 2': 'talk', 'Section opener 3': 'desk', 'Section opener 4': 'pens', 'Section opener 5': 'climb', Welcome: 'hello', 'Statement and three points': 'plant', 'Table, photo and list': 'talk2' },
    draw: {
      window: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); p.circ(x + w * 0.62, y + h * 0.34, w * 0.2, ED.c); wave(p, x, y + h * 0.56, w, y + h, h * 0.05, 4, ED.m); wave(p, x, y + h * 0.68, w, y + h, h * 0.04, 19, ED.a); p.rect(x + w * 0.49, y, w * 0.02, h * 0.84, 0, ED.e); p.rect(x, y + h * 0.46, w, h * 0.011, 0, ED.e); p.rect(x, y + h * 0.84, w, h * 0.16, 0, '#B9A5CF'); p.rect(x, y + h * 0.84, w, h * 0.014, 0, ED.c); cut.plant(p, x + w * 0.27, y + h * 0.775, w * 0.3, ED.g); cut.books(p, x + w * 0.7, y + h * 0.84, w * 0.34, 3); },
      talk: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); [[0.08, 0.24, 0.62, 0.13, ED.a, 1], [0.3, 0.42, 0.62, 0.13, ED.c, -1], [0.08, 0.6, 0.56, 0.12, ED.e, 1], [0.38, 0.77, 0.54, 0.11, ED.m, -1]].forEach(function (q, i) { cut.bubble(p, x + w * q[0], y + h * q[1], w * q[2], h * q[3], q[4], q[5]); var lc = i === 2 ? ED.a : '#FFFFFF'; [0, 1].forEach(function (k) { p.line(x + w * (q[0] + 0.09), y + h * (q[1] + q[3] * (0.38 + k * 0.27)), x + w * (q[0] + q[2] * (k ? 0.58 : 0.82)), y + h * (q[1] + q[3] * (0.38 + k * 0.27)), lc, 0.9, null, { opacity: 0.85 }); }); }); },
      talk2: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.e); p.circ(x + w * 0.82, y + h * 0.13, w * 0.24, ED.g); this.talkIn(p, x, y + h * 0.04, w, h * 0.96); },
      talkIn: function (p, x, y, w, h) { [[0.08, 0.1, 0.62, 0.2, ED.a, 1], [0.3, 0.38, 0.62, 0.2, ED.c, -1], [0.08, 0.66, 0.56, 0.18, ED.m, 1]].forEach(function (q) { cut.bubble(p, x + w * q[0], y + h * q[1], w * q[2], h * q[3], q[4], q[5]); [0, 1].forEach(function (k) { p.line(x + w * (q[0] + 0.09), y + h * (q[1] + q[3] * (0.38 + k * 0.27)), x + w * (q[0] + q[2] * (k ? 0.58 : 0.82)), y + h * (q[1] + q[3] * (0.38 + k * 0.27)), '#FFFFFF', 1, null, { opacity: 0.85 }); }); }); },
      desk: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); p.circ(x + w * 0.5, y + h * 0.36, w * 0.36, ED.e); p.rect(x, y + h * 0.78, w, h * 0.22, 0, ED.a); p.rect(x, y + h * 0.78, w, h * 0.012, 0, ED.c); var b = cut.books(p, x + w * 0.4, y + h * 0.78, w * 0.5, 5); p.circ(x + w * 0.4, b - w * 0.1, w * 0.1, ED.c); leaf(p, x + w * 0.41, b - w * 0.19, w * 0.1, -35, ED.m); [-1, 0, 1].forEach(function (k) { p.sub({ transform: 'rotate(' + k * 9 + ' ' + r2(x + w * 0.8) + ' ' + r2(y + h * 0.78) + ')' }, function () { cut.pencil(p, x + w * 0.8 + k * w * 0.03, y + h * 0.74, h * 0.24, w * 0.045, [ED.c, ED.g, ED.m][k + 1]); }); }); p.rect(x + w * 0.7, y + h * 0.66, w * 0.2, h * 0.12, 0.6, ED.a); p.rect(x + w * 0.7, y + h * 0.69, w * 0.2, h * 0.015, 0, ED.e); },
      pens: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); var c = [ED.a, ED.c, ED.g, ED.m, ED.e]; for (var i = 0; i < 5; i++) cut.pencil(p, x + w * (0.14 + i * 0.18), y + h, h * (0.38 + [0.02, 0.16, 0.3, 0.2, 0.07][i]), w * 0.13, c[i]); p.path('M' + r2(x + w * 0.36) + ' ' + r2(y + h * 0.2) + 'L' + r2(x + w * 0.46) + ' ' + r2(y + h * 0.25) + 'L' + r2(x + w * 0.66) + ' ' + r2(y + h * 0.14), 'none', { stroke: ED.c, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); },
      climb: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.a); p.circ(x + w * 0.64, y + h * 0.26, w * 0.18, ED.g); for (var i = 0; i < 6; i++) p.rect(x + w * i / 6, y + h * (0.9 - i * 0.085), w / 6 + 0.3, h, 0, [ED.m, ED.l, ED.c, ED.e, ED.m, ED.c][i]); cut.plant(p, x + w * 0.915, y + h * 0.41, w * 0.14, ED.l); [[0.2, 0.28], [0.32, 0.42], [0.14, 0.55], [0.88, 0.2], [0.42, 0.19]].forEach(function (q) { p.star4(x + w * q[0], y + h * q[1], w * 0.03, ED.e); }); },
      hello: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); p.circ(x + w * 0.66, y + h * 0.3, w * 0.24, ED.c); p.rect(x, y + h * 0.82, w, h * 0.18, 0, ED.a); cut.plant(p, x + w * 0.24, y + h * 0.7, w * 0.27, ED.g); var b = cut.books(p, x + w * 0.66, y + h * 0.82, w * 0.46, 4); p.path('M' + r2(x + w * 0.66) + ' ' + r2(b - 1) + 'Q' + r2(x + w * 0.56) + ' ' + r2(b - h * 0.1) + ' ' + r2(x + w * 0.44) + ' ' + r2(b - h * 0.05) + 'V' + r2(b) + 'H' + r2(x + w * 0.88) + 'V' + r2(b - h * 0.05) + 'Q' + r2(x + w * 0.76) + ' ' + r2(b - h * 0.1) + ' ' + r2(x + w * 0.66) + ' ' + r2(b - 1) + 'Z', ED.e); },
      strip: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); p.circ(x + w * 0.55, y + h * 0.15, w * 0.3, ED.c); wave(p, x, y + h * 0.3, w, y + h, 7, 5, ED.m); wave(p, x, y + h * 0.4, w, y + h, 6, 17, ED.a); cut.plant(p, x + w * 0.5, y + h * 0.58, w * 0.4, ED.l); var b = cut.books(p, x + w * 0.5, y + h * 0.9, w * 0.74, 7); p.rect(x, y + h * 0.9, w, h * 0.1, 0, ED.e); p.rect(x + w * 0.1, b, 0.01, 0.01, 0, ED.e); },
      plant: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, ED.l); p.circ(x + w * 0.6, y + h * 0.36, w * 0.28, ED.e); cut.plant(p, x + w / 2, y + h * 0.72, w * 0.42, ED.a); }
    },
    tune: place('Table, photo and list', [], [126, 172, 70, 92], 12),
    time: week({
      panel: function (p, W) { p.rect(W.box.x, W.box.y, W.box.w, W.hb.h, 0, ED.a); p.rect(W.box.x, W.top, 26, 1.4, 0, ED.c); W.rows.slice(1).forEach(function (r) { var a = p.box(r[0]); p.line(W.box.x, a.y + a.h, W.right, a.y + a.h, '#CBBFD6', 0.2); }); p.rect(W.box.x, W.foot + 1, W.box.w, 0.6, 0, ED.a); },
      lunch: function (p, x, y, w, h) { for (var j = 0; j < 3; j++) for (var i = 0; i < 37; i++) p.circ(x + 2 + (w - 4) * i / 36, y + h / 2 + (j - 1) * 3, 0.5, ED.a); p.rect(x + w / 2 - 14, y + h / 2 - 4.6, 28, 9.2, 0, '#EFE8DC'); p.circ(x + w / 2, y + h / 2, 3.3, ED.c); },
      card: function (p, c) { p.rect(c.x + 2, c.y + 2.2, c.w - 2.6, c.h - 3, 0, c.col[0] === '#FF5C4D' ? ED.a : ED.c); p.rect(c.x + 0.8, c.y + 1, c.w - 2.6, c.h - 3, 0, c.col[0]); },
      end: 273,
      key: function (p, q, x, y, w) { p.rect(x + 1, y, w - 3, 0.6, 0, ED.a); p.word(q.nm, x + w / 2 - 0.5, y + 6, w - 3, 13, 'color:#2B1B3D'); marks(p, q.n, x + w / 2 - 0.5, y + 13, w, 5, function (a, b) { p.circ(a + 0.6, b + 0.6, 1.8, q.col[0] === '#FF5C4D' ? ED.a : ED.c); p.circ(a, b, 1.8, q.col[0]); }); }
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 0, ED.a); p.rect(tb.x, hr.y + hr.h, 26, 1.4, 0, ED.c); },
      row: function (p, r, col) { p.line(r.x, r.y + r.h, r.x + r.w, r.y + r.h, '#CBBFD6', 0.25); p.rect(r.c.x + 1.1, r.cy - 2.9, r.c.w - 5, 7.6, 0, col[0] === '#FF5C4D' ? ED.a : ED.c); p.rect(r.c.x, r.cy - 3.9, r.c.w - 5, 7.6, 0, col[0]); return ['#BC2C1C', col[1]]; }
    }),
    rules: listOf({
      between: function (p, L, y) { p.line(112, y, 196, y, '#B9A5CF', 0.25); },
      mark: function (p, x, y, i) { p.word(String(i + 1), 117, y - 0.5, 14, 30, 'color:#FF5C4D;font-style:italic'); }
    })
  };

  /* ---- Journey: a departures board, postcards in the frames */
  var JO = { t: '#0F4C5C', d: '#0A333E', r: '#C8503A', g: '#E3A72F', c: '#F3EAD6', s: '#9CC7CF' };
  var sky = function (p, x, y, w, h, a, b) { p.rect(x, y, w, h, 0, p.grad(0, 0, 0, 1, [[0, a], [1, b]])); };
  var ridge = function (p, x, y, w, h, pts, f) { p.path('M' + r2(x) + ' ' + r2(y + h) + pts.map(function (q) { return 'L' + r2(x + w * q[0]) + ' ' + r2(y + h * q[1]); }).join('') + 'L' + r2(x + w) + ' ' + r2(y + h) + 'Z', f); };
  LOOK.Journey = {
    pal: [['#E3A72F', '#0A333E'], ['#C8503A', '#FFFFFF'], ['#9CC7CF', '#0A333E'], ['#F3EAD6', '#0A333E'], ['#5FA08A', '#0A262E'], ['#F0B7A4', '#0A333E'], ['#B9A9D6', '#0A333E']],
    scene: { Contents: 'blue', 'Section opener 1': 'blue', 'Section opener 2': 'atlas', 'Section opener 3': 'dunes', 'Section opener 4': 'sea', 'Section opener 5': 'wing', Welcome: 'atlas', 'Board, list and photo': 'dunes' },
    draw: {
      blue: function (p, x, y, w, h) { p.rect(x, y, w, h, 0, '#DCEAF3'); p.rect(x, y, w * 0.36, h, 0, '#5B93C9'); p.rect(x + w * 0.66, y, w * 0.34, h, 0, '#3F78B4'); p.rect(x + w * 0.36, y + h * 0.18, w * 0.3, h * 0.5, 0, '#8FB9DF'); p.arch(x + w * 0.42, y + h * 0.3, w * 0.18, h * 0.32, '#2A5C98'); p.circ(x + w * 0.57, y + h * 0.47, w * 0.008, JO.g); for (var i = 0; i < 7; i++) p.path('M' + r2(x + w * (0.36 - i * 0.05)) + ' ' + r2(y + h * (0.62 + i * 0.056)) + 'H' + r2(x + w * (0.66 + i * 0.05)) + 'V' + r2(y + h) + 'H' + r2(x + w * (0.36 - i * 0.05)) + 'Z', i % 2 ? '#B7D3EA' : '#E9F2F8'); p.arch(x + w * 0.1, y + h * 0.2, w * 0.14, h * 0.2, '#2A5C98'); p.arch(x + w * 0.76, y + h * 0.14, w * 0.14, h * 0.2, '#244F86'); [[0.05, 0.62], [0.13, 0.74], [0.87, 0.6], [0.93, 0.72]].forEach(function (q, k) { var px = x + w * q[0], py = y + h * q[1], s = w * 0.05; p.circ(px, py - s * 1.1, s, '#4E8A5A'); p.circ(px + s * 0.4, py - s * 1.5, s * 0.35, JO.r); p.circ(px - s * 0.4, py - s * 1.1, s * 0.3, JO.g); p.rect(px - s * 0.6, py - s * 0.3, s * 1.2, s, 0.3, k % 2 ? JO.g : JO.r); }); p.arch(x + w * 0.12, y + h * 0.5, 0.01, 0.01, '#000'); },
      atlas: function (p, x, y, w, h) { sky(p, x, y, w, h, '#8EC0CF', '#F8E3BE'); p.circ(x + w * 0.24, y + h * 0.24, w * 0.085, '#FFF3D0'); ridge(p, x, y, w, h, [[0, 0.52], [0.18, 0.36], [0.3, 0.46], [0.5, 0.24], [0.68, 0.44], [0.82, 0.32], [1, 0.5]], '#7D9DB0'); p.path('M' + r2(x + w * 0.5) + ' ' + r2(y + h * 0.24) + 'L' + r2(x + w * 0.6) + ' ' + r2(y + h * 0.35) + 'L' + r2(x + w * 0.53) + ' ' + r2(y + h * 0.33) + 'L' + r2(x + w * 0.49) + ' ' + r2(y + h * 0.37) + 'L' + r2(x + w * 0.42) + ' ' + r2(y + h * 0.32) + 'Z', '#FFFFFF'); ridge(p, x, y, w, h, [[0, 0.62], [0.25, 0.52], [0.45, 0.63], [0.72, 0.5], [1, 0.62]], '#B8694A'); wave(p, x, y + h * 0.74, w, y + h, h * 0.03, 6, '#6E8F58'); wave(p, x, y + h * 0.86, w, y + h, h * 0.025, 15, '#456B45'); [[0.56, 0.7], [0.64, 0.68], [0.72, 0.71], [0.6, 0.745], [0.68, 0.745]].forEach(function (q, i) { p.rect(x + w * q[0], y + h * q[1], w * 0.075, h * 0.06, 0, ['#E2B383', '#D0895F', '#EBC99C'][i % 3]); p.rect(x + w * (q[0] + 0.028), y + h * (q[1] + 0.022), w * 0.018, h * 0.02, 0, '#5B3526'); }); [0.1, 0.19, 0.3].forEach(function (q, i) { p.rect(x + w * q - 0.4, y + h * 0.82, 0.8, h * 0.06, 0, '#5B3526'); p.add('ellipse', { cx: x + w * q, cy: y + h * 0.79, rx: w * 0.03, ry: h * 0.06, fill: i % 2 ? '#2F5838' : '#3C6A44' }); }); },
      dunes: function (p, x, y, w, h) { sky(p, x, y, w, h, '#F2A65E', '#FBE0B0'); p.circ(x + w * 0.66, y + h * 0.36, w * 0.13, '#FFF1CC'); wave(p, x, y + h * 0.55, w, y + h, h * 0.05, 7, '#E08E4B'); wave(p, x, y + h * 0.68, w, y + h, h * 0.05, 21, '#C96F3B'); wave(p, x, y + h * 0.84, w, y + h, h * 0.04, 40, '#9C4B2C'); [[0.2, 0.5, 1], [0.29, 0.53, 0.75]].forEach(function (q) { var px = x + w * q[0], b = y + h * (q[1] + 0.12), s = w * 0.11 * q[2]; p.path('M' + r2(px) + ' ' + r2(b) + 'q' + r2(s * 0.15) + ' ' + r2(-s * 0.9) + ' 0 ' + r2(-s * 1.7), 'none', { stroke: '#5B3526', 'stroke-width': s * 0.09 }); [-160, -125, -90, -55, -20, 15, 165].forEach(function (a) { leaf(p, px, b - s * 1.7, s * 0.9, a, '#2F5838'); }); }); },
      sea: function (p, x, y, w, h) { sky(p, x, y, w, h, '#7FBFD0', '#FBEBCB'); p.circ(x + w * 0.74, y + h * 0.24, w * 0.08, '#FFF6DA'); p.rect(x, y + h * 0.5, w, h * 0.5, 0, '#1F6F86'); for (var i = 0; i < 9; i++) p.line(x + w * (0.08 + (i * 0.37) % 0.8), y + h * (0.55 + i * 0.035), x + w * (0.2 + (i * 0.37) % 0.8), y + h * (0.55 + i * 0.035), '#7FBFD0', 0.5); ridge(p, x, y + h * 0.3, w * 0.5, h * 0.21, [[0, 0.35], [0.3, 0.1], [0.7, 0.45]], '#C98B62'); p.rect(x + w * 0.1, y + h * 0.19, w * 0.07, h * 0.17, 0, '#F7F1E3'); p.rect(x + w * 0.09, y + h * 0.17, w * 0.09, h * 0.025, 0, JO.r); p.rect(x + w * 0.112, y + h * 0.13, w * 0.046, h * 0.04, 0, JO.g); var bx = x + w * 0.58, by = y + h * 0.7, s = w * 0.2; p.path('M' + r2(bx - s) + ' ' + r2(by) + 'H' + r2(bx + s) + 'L' + r2(bx + s * 0.7) + ' ' + r2(by + s * 0.42) + 'H' + r2(bx - s * 0.75) + 'Z', JO.r); p.rect(bx - s, by, s * 2, s * 0.08, 0, '#F7F1E3'); p.rect(bx - 0.4, by - s * 1.5, 0.8, s * 1.5, 0, '#5B3526'); p.path('M' + r2(bx + 1) + ' ' + r2(by - s * 1.45) + 'L' + r2(bx + s * 0.85) + ' ' + r2(by - s * 0.15) + 'H' + r2(bx + 1) + 'Z', '#F7F1E3'); p.path('M' + r2(bx - 1) + ' ' + r2(by - s * 1.2) + 'L' + r2(bx - s * 0.6) + ' ' + r2(by - s * 0.15) + 'H' + r2(bx - 1) + 'Z', JO.g); wave(p, x, y + h * 0.9, w, y + h, h * 0.02, 12, '#16566A'); },
      wing: function (p, x, y, w, h) { sky(p, x, y, w, h, '#2B6B86', '#F9CFA0'); p.circ(x + w * 0.3, y + h * 0.56, w * 0.1, '#FFF0CC'); var cl = function (cx, cy, s) { [[0, 0, 1], [0.9, 0.18, 0.75], [-0.9, 0.2, 0.7], [1.7, 0.38, 0.45], [-1.6, 0.38, 0.45]].forEach(function (q) { p.circ(x + w * cx + q[0] * s, y + h * cy + q[1] * s, s * q[2], '#FFFAF0'); }); p.rect(x + w * cx - s * 2, y + h * cy + s * 0.42, s * 4, s * 0.5, s * 0.25, '#FFFAF0'); }; cl(0.74, 0.28, w * 0.06); cl(0.22, 0.34, w * 0.045); cl(0.2, 0.92, w * 0.14); cl(0.62, 0.97, w * 0.16); cl(0.95, 0.9, w * 0.13); p.path('M' + r2(x + w) + ' ' + r2(y + h * 0.5) + 'L' + r2(x + w * 0.34) + ' ' + r2(y + h * 0.7) + 'L' + r2(x + w * 0.4) + ' ' + r2(y + h * 0.73) + 'L' + r2(x + w) + ' ' + r2(y + h * 0.68) + 'Z', '#E7EEF0'); p.path('M' + r2(x + w * 0.34) + ' ' + r2(y + h * 0.7) + 'L' + r2(x + w * 0.32) + ' ' + r2(y + h * 0.61) + 'L' + r2(x + w * 0.41) + ' ' + r2(y + h * 0.68) + 'Z', JO.r); p.line(x + w * 0.45, y + h * 0.695, x + w, y + h * 0.58, '#B5C4C9', 0.5); }
    },
    tune: function (l) { place('Board, list and photo', [], [40, 182, 72, 78], 12)(l); },
    time: week({
      panel: function (p, W) { p.line(W.box.x, W.top, W.right, W.top, JO.g, 0.3); W.rows.slice(1).forEach(function (r, i) { var a = p.box(r[0]); p.rect(W.box.x, a.y + 0.5, W.box.w, a.h - 1, 0.8, '#0D4352'); }); },
      lunch: function (p, x, y, w, h) { var c = y + h / 2; p.line(x + 3, c, x + w - 14, c, JO.g, 0.4, '1.6 1.5'); p.path('M' + r2(x + w - 4) + ' ' + r2(c) + 'l-8 -1l-3 -4.2h-1.4l1.6 4h-3.6l-1.2 -1.5h-1l0.8 2.7l-0.8 2.7h1l1.2 -1.5h3.6l-1.6 4h1.4l3 -4.2z', JO.g); p.circ(x + 3, c, 1.2, JO.g); },
      empty: function (p, x, y) { p.line(x - 1.6, y, x + 1.6, y, '#2B6B7A', 0.5); },
      card: function (p, c) { var x = c.x + 0.9, y = c.y + 1.4, w = c.w - 1.8, h = c.h - 2.8; p.rect(x, y, w, h, 1.2, c.col[0]); p.line(x + 0.3, y + h / 2, x + w - 0.3, y + h / 2, JO.d, 0.22, null, { opacity: 0.35 }); p.circ(x, y + h / 2, 0.9, '#0D4352'); p.circ(x + w, y + h / 2, 0.9, '#0D4352'); }, key: function () {}
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.line(tb.x, hr.y + hr.h, tb.x + tb.w, hr.y + hr.h, JO.g, 0.3); },
      row: function (p, r, col) { p.rect(r.x, r.y + 0.5, r.w, r.h - 1, 0.8, '#0D4352'); p.rect(r.c.x, r.cy - 3.3, r.c.w - 4, 6.6, 1, col[0]); return [JO.g, col[1]]; }
    }),
    rules: listOf({
      between: function (p, L, y) { p.line(24, y, 110, y, '#D9CBAE', 0.25, '1 1'); },
      mark: function (p, x, y, i) { var c = [JO.r, JO.t, '#B07A10'][i % 3]; p.circ(31, y, 5, 'none', { stroke: c, 'stroke-width': 0.5 }); p.circ(31, y, 4, 'none', { stroke: c, 'stroke-width': 0.3, 'stroke-dasharray': '0.9 0.7' }); p.word(String(i + 1), 31, y + 0.3, 12, 13, 'color:' + c); }
    })
  };

  /* Loom: everything is woven. Free hours are bare threads on the loom, a lesson is a piece of cloth in the colour of its class */
  var LO = { k: '#5B1F22', p: '#F8F2E6', wool: '#F0E5D0', warp: '#D3BE97', yarn: '#A5392B' };
  function cloth(p, x, y, w, h, f, seed) {
    var q = rnd(seed * 97 + 11), s = 0.75, n = Math.max(1, Math.round(h / s)), d = '', l = '', i; s = h / n;
    p.rect(x + 0.35, y + 0.55, w, h, 0, '#46231A', { opacity: 0.16 }); p.rect(x, y, w, h, 0, f);
    for (i = 0; i < n * w / 26; i++) { var a = q() * (w - 3), lw = 2 + q() * 7, r = Math.floor(q() * n); p.rect(x + a, y + r * s, Math.min(lw, w - a), s, 0, q() > 0.5 ? '#FFFFFF' : '#1E0A08', { opacity: 0.07 }); }
    for (i = 1; i < n; i++) d += 'M' + r2(x) + ' ' + r2(y + i * s) + 'h' + r2(w);
    for (i = 0; i < n; i++) l += 'M' + r2(x + (i % 2 ? 0.5 : 0)) + ' ' + r2(y + (i + 0.45) * s) + 'h' + r2(w - (i % 2 ? 0.5 : 0));
    p.path(l, 'none', { stroke: '#FFFFFF', 'stroke-width': 0.2, 'stroke-dasharray': '0.62 0.38', opacity: 0.16 });
    if (d) p.path(d, 'none', { stroke: '#1E0A08', 'stroke-width': 0.17, opacity: 0.3 });
  }
  function tassels(p, x, y, w, len, seed) {
    var q = rnd(seed * 31 + 7), n = Math.max(2, Math.round(w / 3.6)), st = w / n, d = '', i, j, ks = [];
    for (i = 0; i < n; i++) { var c = x + st * (i + 0.5), ky = y + len * 0.34; ks.push([c, ky]); for (j = -2; j <= 2; j++) d += 'M' + r2(c + j * st * 0.19) + ' ' + r2(y) + 'Q' + r2(c + j * st * 0.19) + ' ' + r2(y + len * 0.2) + ' ' + r2(c) + ' ' + r2(ky) + 'Q' + r2(c + j * 0.35) + ' ' + r2(y + len * 0.6) + ' ' + r2(c + j * 0.5 + (q() - 0.5) * 0.4) + ' ' + r2(y + len * (0.86 + q() * 0.14)); }
    p.path(d, 'none', { stroke: '#B79F74', 'stroke-width': 0.6, 'stroke-linecap': 'round' }); p.path(d, 'none', { stroke: '#EFE2C8', 'stroke-width': 0.4, 'stroke-linecap': 'round' });
    ks.forEach(function (k) { p.add('ellipse', { cx: k[0], cy: k[1], rx: 0.75, ry: 0.6, fill: '#EBDDC0', stroke: '#B79F74', 'stroke-width': 0.15 }); });
  }
  function yarn(p, x1, x2, y, c, w) { var d = 'M' + r2(x1) + ' ' + r2(y), n = Math.max(1, Math.round((x2 - x1) / 1.5)), s = (x2 - x1) / n; for (var i = 0; i < n; i++) d += 'q' + r2(s / 2) + ' ' + (i % 2 ? 0.5 : -0.5) + ' ' + r2(s) + ' 0'; p.path(d, 'none', { stroke: c, 'stroke-width': w || 0.6, 'stroke-linecap': 'round' }); }
  function stepped(p, x, y, r, f) {                 // a diamond with the steps of the weave; r = number of steps
    var s = r / 4, d = '', i; for (i = 0; i <= 4; i++) { var hw = (4 - i + 0.5) * s; d += 'M' + r2(x - hw) + ' ' + r2(y - (i + 0.5) * s) + 'h' + r2(hw * 2) + 'v' + r2((2 * i + 1) * s) + 'h' + r2(-hw * 2) + 'z'; } p.path(d, f);
  }
  LOOK.Loom = {
    pal: [['#A5392B', '#FFFFFF'], ['#2B3A5F', '#FFFFFF'], ['#DD9C36', '#3A1712'], ['#2C5C4B', '#FFFFFF'], ['#DB9482', '#3A1712'], ['#7A5068', '#FFFFFF'], ['#9DB0A0', '#22160F']],
    tune: place('Table and list', [28, 159, 154, 14], [46, 176, 138, 76], 14),
    time: week({
      panel: function (p, W) {
        var x0 = W.left, x1 = W.right, a = '', b = '', x, y1 = W.foot;
        for (x = x0 + 0.75; x < x1; x += 1.5) { a += 'M' + r2(x) + ' ' + r2(W.top) + 'V' + r2(y1 + 1); b += 'M' + r2(x - 0.1) + ' ' + r2(W.top) + 'V' + r2(y1 + 1); }
        p.path(a, 'none', { stroke: LO.warp, 'stroke-width': 0.42 }); p.path(b, 'none', { stroke: '#F0E4CB', 'stroke-width': 0.16 });
        p.rect(W.box.x, W.box.y, W.box.w, W.hb.h, 1.6, LO.k); p.rect(W.left - 2, y1 + 0.4, x1 - W.left + 2, 2.6, 1.3, LO.k);
        W.rows.slice(2).forEach(function (r) { var c = p.box(r[0]); p.line(W.box.x + 3, c.y, W.left - 3, c.y, '#DCC9A6', 0.25); });
      },
      lunch: function (p, x, y, w, h) { var c = y + h / 2; p.rect(x, y + 1, w, h - 2, 0, LO.p); [LO.yarn, '#DD9C36', '#2C5C4B'].forEach(function (f, i) { yarn(p, x - 1, x + w + 1, c - 1.5 + i * 1.5, f, 0.7); }); },
      card: function (p, c, me, i) { cloth(p, c.x + 0.7, c.y + 0.6, c.w - 1.4, c.h - 1.2, c.col[0], i + 1); },
      key: function (p, q, x, y, w, i) {
        var n = Math.min(q.n, 8), s = Math.min(4.4, (w - 6) / n), x0 = x + w / 2 - s * (n - 1) / 2;
        cloth(p, x + 1.5, y, w - 3, 5.5, q.col[0], i + 40); tassels(p, x + 1.5, y + 5.5, w - 3, 4.6, i + 3);
        p.word(q.nm, x + w / 2, y + 14, w - 3, 14, 'color:' + LO.k, 1); for (var k = 0; k < n; k++) stepped(p, x0 + s * k, y + 20, 1.5, q.col[0]);
      }, gap: 8, end: 277
    }),
    classes: rowsOf({
      head: function (p, tb, hr) { p.rect(tb.x, hr.y, tb.w, hr.h, 1.6, LO.k); },
      row: function (p, r, col, i) { var h = Math.min(7.6, r.h - 5); yarn(p, r.c.x, r.x + r.w, r.y + r.h, col[0], 0.55); cloth(p, r.x, r.cy - h / 2 - 0.8, r.c.x - r.x - 2, h, col[0], i + 60); tassels(p, r.x, r.cy + h / 2 - 0.8, r.c.x - r.x - 2, 3, i + 9); return [col[1], LO.k]; }
    }),
    rules: listOf({
      between: function (p, L, y, i) { yarn(p, 48, 180, y, ['#A5392B', '#2B3A5F', '#DD9C36', '#2C5C4B', '#DB9482'][i % 5], 0.45); },
      mark: function (p, x, y, i) { var c = [['#A5392B', '#FFFFFF'], ['#2B3A5F', '#FFFFFF'], ['#DD9C36', '#3A1712'], ['#2C5C4B', '#FFFFFF'], ['#DB9482', '#3A1712']][i % 5]; stepped(p, 36, y, 6.2, c[0]); p.word(String(i + 1), 36, y, 10, 13, 'color:' + c[1]); }
    })
  };

  /* ---------------------------------------------------------------- hooks */
  window.PF_LOOKS = LOOK;
  /* places for a picture in the designs without pictures: the teacher on the cover and the CV, the class on the highlights page */
  function options(l, o) {
    var base = { rot: 0, opt: 1, tint: o.tint, ink: o.ink, geom: 'rect', line: o.line || null }, out = [], box = {};
    l.text.forEach(function (b) { box[b.id] = b; });
    if (l.name === 'Cover') out.push(Object.assign({}, base, { id: 'oc', kind: 'me' }, o.cover));
    if (l.name === 'Curriculum vitae' && box['11'] && box['12']) {
      var x = box['11'].x, w = 26;
      out.push(Object.assign({}, base, { id: 'ov', kind: 'me', x: x, y: 50, w: w, h: w }, o.cv, { move: { '11': { x: x + w + 5, w: box['11'].w - w - 5 }, '12': { x: x + w + 5, w: box['12'].w - w - 1.5 } } }));
    }
    if (l.name === 'Highlights') for (var i = 0; i < 5; i++) {
      var a = box['3' + i], b = box['4' + i], m = {}; if (!a || !b) continue;
      m['3' + i] = { w: a.w - 51 }; m['4' + i] = { w: b.w - 51 };
      out.push(Object.assign({}, base, { id: 'h' + i, kind: 'photo', x: a.x + a.w - 46, y: a.y + 0.5, w: 46, h: 33 }, o.high, { move: m }));
    }
    return out.length ? out : null;
  }
  /* boxes that change place or size in the new drawing: called once for each design when it is loaded */
  window.PF_TUNE = function (d) {
    var k = LOOK[d.name]; if (!k) return;
    d.layouts.forEach(function (l) {
      if (k.tune) k.tune(l, d);
      if (k.opt) l.opt = options(l, k.opt);
      if (k.scene && k.scene[l.name]) l.pics.forEach(function (b) { if (b.kind === 'photo' && b.h > 18) b.scene = k.scene[l.name]; });
    });
  };
  function draw(sheet, again) {
    all('.deco, .dn', sheet).forEach(function (e) { e.parentNode.removeChild(e); });
    var m = /\bdn-(\w+)/.exec(sheet.className), k = m && LOOK[m[1]], kind = (/\bk-(\w+)/.exec(sheet.className) || [])[1];
    if (!k || !sheet.getBoundingClientRect().width) return;
    var p = new Pen(sheet), t = sheet.querySelector('.tbw table');
    try {
      if (kind === 'time' && k.time && t) k.time(p, t);
      if (kind === 'class') {
        if (k.classes && t) { k.classes(p, t); grid(t).slice(1).forEach(function (r) { if (r[1]) fitName(r[1], r[0]); }); }
        var a = sheet.querySelector('.b-13 .in'), b = sheet.querySelector('.b-12 .in');
        if (k.rules && a && b) k.rules(p, a, b);
        if (!again) all('#pages .sheet.k-time', document).forEach(function (s) { draw(s, 1); });
      }
      (sheet._scenes || []).forEach(function (o) {
        var b = o.b; p.group(b.rot ? { transform: 'rotate(' + b.rot + ' ' + r2(b.x + b.w / 2) + ' ' + r2(b.y + b.h / 2) + ')' } : null);
        var cl = p.clip(function () { p.path(o.d, '#000', { transform: 'translate(' + b.x + ' ' + b.y + ')' }); });
        p.sub({ 'clip-path': cl }, function () { k.draw[b.scene](p, b.x, b.y, b.w, b.h); });
      });
      if (k.any) k.any(p, kind, sheet);
      p.done();
    } catch (e) { if (window.console) console.error(e); }
  }
  window.PF_DRAW = function (sheet) { draw(sheet); };
})();
