/* Record book maker · the designs.
   A design gives colours, fonts, the look of tables and labels, and draws its own cover,
   part openers and page headings. To add a design, add one more object to RB.themes. */
(function () {
  'use strict';
  var RB = window.RB = window.RB || {}, P = RBE.P;

  /* ------------------------------------------------------------ shared ornaments */
  var art = RB.art = {};
  /* compass rose, line work */
  art.rose = function (g, cx, cy, R, c, o) {
    o = o || {}; var op = o.op == null ? 1 : o.op, sw = o.sw || 0.3, i, a;
    g.circle(cx, cy, R, { stroke: c, sw: sw, op: op });
    g.circle(cx, cy, R * 0.93, { stroke: c, sw: sw * 0.6, op: op });
    g.circle(cx, cy, R * 0.52, { stroke: c, sw: sw * 0.6, op: op });
    if (!o.plain) for (i = 0; i < 72; i++) {
      a = i * Math.PI / 36;
      var r1 = R * (i % 9 === 0 ? 0.84 : i % 3 === 0 ? 0.88 : 0.905);
      g.line(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), cx + R * 0.93 * Math.cos(a), cy + R * 0.93 * Math.sin(a), { stroke: c, sw: sw * 0.6, op: op });
    }
    function point(ang, len, wid, solid) {
      var tip = [cx + len * Math.cos(ang), cy + len * Math.sin(ang)], l = ang - Math.PI / 2, r = ang + Math.PI / 2;
      var pl = [cx + wid * Math.cos(l), cy + wid * Math.sin(l)], pr = [cx + wid * Math.cos(r), cy + wid * Math.sin(r)];
      g.path(P.poly([tip, pl, [cx, cy]]), { fill: c, op: op * (solid ? 1 : 0.55) });
      g.path(P.poly([tip, pr, [cx, cy]]), { stroke: c, sw: sw * 0.7, op: op });
    }
    for (i = 0; i < 4; i++) point(Math.PI / 4 + i * Math.PI / 2, R * 0.6, R * 0.085, false);
    for (i = 0; i < 4; i++) point(-Math.PI / 2 + i * Math.PI / 2, R * (i === 0 ? 1.12 : 0.98), R * 0.11, true);
    g.circle(cx, cy, R * 0.045, { fill: o.hub || '#ffffff', stroke: c, sw: sw });
  };
  /* small filled compass mark for page headings */
  art.needle = function (g, cx, cy, R, c1, c2) {
    g.circle(cx, cy, R, { stroke: c1, sw: 0.35 });
    g.path(P.poly([[cx, cy - R * 0.78], [cx + R * 0.26, cy], [cx, cy + R * 0.78], [cx - R * 0.26, cy]]), { fill: c1 });
    g.path(P.poly([[cx, cy - R * 0.78], [cx + R * 0.26, cy], [cx - R * 0.26, cy]]), { fill: c2 });
    g.circle(cx, cy, R * 0.09, { fill: '#ffffff' });
  };
  /* a band of Moroccan star tiles */
  art.tiles = function (g, x, y, w, h, c) {
    g.rect(x, y, w, h, { fill: c.pri });
    var n = Math.round(w / h), cw = w / n, i, R = h * 0.4;
    for (i = 0; i < n; i++) {
      var cx = x + cw * (i + 0.5), cy = y + h / 2;
      g.path(P.star(cx, cy, R, R * 0.765, 8), { fill: c.sand });
      g.path(P.star(cx, cy, R * 0.62, R * 0.62 * 0.765, 8, Math.PI / 8), { fill: i % 2 ? c.acc : c.gold });
      g.path(P.star(cx, cy, R * 0.26, R * 0.26 * 0.5, 4), { fill: c.sand });
    }
    for (i = 0; i <= n; i++) {
      var dx = x + cw * i, d = h * 0.15;
      g.path(P.poly([[dx, y + h / 2 - d], [dx + d, y + h / 2], [dx, y + h / 2 + d], [dx - d, y + h / 2]]), { fill: c.gold });
      g.path(P.poly([[dx, y], [dx + d, y], [dx, y + d], [dx - d, y]]), { fill: c.acc });
      g.path(P.poly([[dx, y + h], [dx + d, y + h], [dx, y + h - d], [dx - d, y + h]]), { fill: c.acc });
    }
  };
  /* eight-point star, outline over fill */
  art.khatam = function (g, cx, cy, R, fill, line) {
    g.path(P.star(cx, cy, R, R * 0.765, 8), { fill: fill });
    g.path(P.star(cx, cy, R * 0.6, R * 0.6 * 0.765, 8, Math.PI / 8), { fill: line });
    g.path(P.star(cx, cy, R * 0.25, R * 0.25 * 0.5, 4), { fill: fill });
  };
  /* a leafy branch from (x0,y0) to (x1,y1), bending by `bend` mm */
  var LEAF = P.parse('M0 0 C2.2 -2.6 6.6 -2.9 9.5 0 C6.6 2.9 2.2 2.6 0 0 Z');
  art.branch = function (g, x0, y0, x1, y1, bend, c, o) {
    o = o || {};
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy);
    var qx = mx - dy / L * bend, qy = my + dx / L * bend, n = o.n || Math.max(4, Math.round(L / 9)), s = o.s || 1, i;
    g.path([['M', x0, y0], ['C', x0 + 2 / 3 * (qx - x0), y0 + 2 / 3 * (qy - y0), x1 + 2 / 3 * (qx - x1), y1 + 2 / 3 * (qy - y1), x1, y1]], { stroke: c[0], sw: 0.45 * s, cap: 1 });
    for (i = 1; i <= n; i++) {
      var t = i / (n + 0.4), u = 1 - t;
      var px = u * u * x0 + 2 * u * t * qx + t * t * x1, py = u * u * y0 + 2 * u * t * qy + t * t * y1;
      var tx = 2 * u * (qx - x0) + 2 * t * (x1 - qx), ty = 2 * u * (qy - y0) + 2 * t * (y1 - qy), ang = Math.atan2(ty, tx);
      var side = i % 2 ? 1 : -1, k = s * (0.75 + 0.45 * Math.sin(t * Math.PI));
      g.path(P.at(LEAF, px, py, k, ang + side * 0.85), { fill: c[i % 3 === 0 ? 1 : 0], op: o.op });
      if (o.berries && i % 3 === 1) g.circle(px - side * Math.sin(ang) * -3.2 * s, py + side * Math.cos(ang) * -3.2 * s, 0.9 * s, { fill: c[2], op: o.op });
    }
    g.path(P.at(LEAF, x1, y1, s * 0.8, Math.atan2(y1 - qy, x1 - qx)), { fill: c[1], op: o.op });
  };
  /* diamond between two short rules */
  art.fleuron = function (g, cx, cy, w, c) {
    g.line(cx - w / 2, cy, cx - 3.2, cy, { stroke: c, sw: 0.3 }); g.line(cx + 3.2, cy, cx + w / 2, cy, { stroke: c, sw: 0.3 });
    g.path(P.poly([[cx, cy - 1.7], [cx + 1.7, cy], [cx, cy + 1.7], [cx - 1.7, cy]]), { fill: c });
    g.circle(cx - 4.6, cy, 0.45, { fill: c }); g.circle(cx + 4.6, cy, 0.45, { fill: c });
  };
  /* ruler marks */
  art.ruler = function (g, x, y, w, c, up) {
    for (var i = 0; i <= w / 2 + 0.01; i++) {
      var l = i % 10 === 0 ? 3.4 : i % 5 === 0 ? 2.4 : 1.4;
      g.line(x + i * 2, y, x + i * 2, y + (up ? -l : l), { stroke: c, sw: i % 5 === 0 ? 0.3 : 0.18 });
    }
  };
  art.dots = function (g, x, y, cols, rows, gap, r, c) {
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) g.circle(x + i * gap, y + j * gap, r, { fill: c });
  };

  /* cover helpers: what the teacher typed, or a line to fill in by hand */
  function logoCard(g, X, x, y, w, card) {
    if (!X.logo) return;
    var h = w * 0.2;
    if (card) g.rect(x - 3, y - 2.5, w + 6, h + 5, { fill: '#ffffff', r: card === true ? 1.5 : card });
    g.image(X.logo, x, y, w, h, { contain: true });
  }
  function fillLine(g, x, y, w, c, anchor) {
    var x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    g.line(x0, y + 0.6, x0 + w, y + 0.6, { stroke: c, sw: 0.25, dash: [0.4, 1] , cap: 1});
  }
  /* name, role, school … one under the other. st: {x, y, anchor, w, name:{}, role:{}, school:{}, small:{}, gap} */
  function idBlock(g, X, st) {
    var y = st.y, a = st.anchor || 'start', w = st.w || 110;
    function row(val, o, lineW, step) {
      if (val) g.fit(val, st.x, y, Object.assign({ anchor: a, maxW: w, grow: 'up' }, o));
      else if (lineW) fillLine(g, st.x, y, lineW, o.fill, a);
      y += step;
    }
    row(X.name, st.name, 70, st.gapName || 7);
    g.text(X.role, st.x, y, Object.assign({ anchor: a, upper: true, ls: 0.22 }, st.role)); y += st.gapRole || 11;
    row(X.school, st.school, 70, st.gapSchool || 6);
    if (st.small) smallLines(g, X, st.x, y, w, Object.assign({ anchor: a }, st.small));
    return y;
  }
  /* directorate and academy: on one line when they fit, else one under the other */
  function smallLines(g, X, x, y, w, o) {
    var parts = [X.dir, X.acad].filter(Boolean), one = parts.join('  ·  ');
    if (!one) return;
    if (parts.length < 2 || RBE.width(one, o.font, o.size * 0.3528, 0) <= w) { g.fit(one, x, y, Object.assign({ maxW: w }, o)); return; }
    parts.forEach(function (t) { var n = g.fit(t, x, y, Object.assign({ maxW: w, lh: 1.3 }, o)); y += Math.max(n, 0) > o.size * 0.3528 * 1.38 * 1.2 && RBE.width(t, o.font, o.size * 0.3528, 0) > w ? n + o.size * 0.3528 * 0.2 : o.size * 0.3528 * 1.38; });
  }
  RB.fillLine = fillLine;
  /* the teacher's own picture, when there is one. c: the shape it is cut to */
  function myPic(g, X, w, x, y, pw, ph, c) { g.image(X.pic[w], x, y, pw, ph, { clip: c, fy: X.pic.at[w] }); }

  var themes = RB.themes = [];

  /* ============================================================ 1 · ATLAS */
  (function () {
    var c = { ink: '#1c2433', pri: '#16284a', acc: '#b8923a', accT: '#86661c', soft: '#f4eee1', rule: '#8e99b0', mute: '#5b6478', onPri: '#f6efe0', grid: '#b9c1d1' };
    function bg(g) {
      g.rect(0, 0, 210, 297, { fill: c.pri });
      g.rect(8, 8, 194, 281, { stroke: c.acc, sw: 0.4 });
      g.rect(10.2, 10.2, 189.6, 276.6, { stroke: c.acc, sw: 0.15 });
    }
    themes.push({
      key: 'atlas', name: 'Atlas', blurb: 'Navy and gold, with the compass. Classic and formal.',
      fonts: ['pf7', 'pfi', 'jo4', 'jo6'], f: { h: 'pf7', hi: 'pfi', b: 'jo4', bb: 'jo6' }, c: c,
      r: 0, th: 'fill', lab: 'caps', rule: { sw: 0.2 }, entry: 'side',
      header: function (g, X, title, sub) {
        art.needle(g, 19, 17.5, 5, c.pri, c.acc);
        g.text(title, 28, 20.6, { font: 'pf7', size: 19, fill: c.pri, maxW: 110 });
        g.text('Record book  ·  ' + X.year, 196, 15.5, { font: 'jo6', size: 7, fill: c.accT, anchor: 'end', upper: true, ls: 0.2 });
        if (sub) g.text(sub, 196, 21, { font: 'pfi', size: 10, fill: c.mute, anchor: 'end', maxW: 70 });
        g.line(14, 25.5, 196, 25.5, { stroke: c.acc, sw: 0.3 });
        g.line(14, 25.5, 44, 25.5, { stroke: c.pri, sw: 1.1 });
        return 33;
      },
      cover: function (g, X) {
        bg(g);
        art.rose(g, 142, 110, 52, c.acc, { op: 0.9, hub: c.pri });
        if (X.pic.cover) { g.circle(142, 110, 41, { fill: c.pri, stroke: c.acc, sw: 0.5 }); myPic(g, X, 'cover', 103.5, 71.5, 77, 77, P.circle(142, 110, 38.5)); }
        logoCard(g, X, 20, 20, 84, true);
        g.text(X.levelLine, 22, 186, { font: 'jo6', size: 8.5, fill: c.acc, upper: true, ls: 0.3 });
        g.text('Record Book', 21, 206, { font: 'pf7', size: 46, fill: c.onPri });
        g.line(22, 217, 52, 217, { stroke: c.acc, sw: 0.9 });
        idBlock(g, X, { x: 22, y: 236, w: 120, name: { font: 'pfi', size: 18, fill: c.onPri }, role: { font: 'jo4', size: 7.5, fill: '#aab6d3' }, school: { font: 'jo6', size: 10.5, fill: c.onPri }, small: { font: 'jo4', size: 8.5, fill: '#aab6d3' } });
        g.text(X.year, 188, 271, { font: 'pf7', size: 19, fill: c.acc, anchor: 'end' });
      },
      divider: function (g, X, n, title, sub, items) {
        art.rose(g, 158, 226, 78, c.acc, { op: 0.45 });
        if (n === 1 && X.pic.part) { g.circle(146, 214, 48, { fill: '#ffffff', stroke: c.acc, sw: 0.5 }); myPic(g, X, 'part', 101, 169, 90, 90, P.circle(146, 214, 45)); }
        g.rect(0, 0, 7, 297, { fill: c.pri });
        g.text('Part ' + n, 24, 72, { font: 'jo6', size: 10, fill: c.accT, upper: true, ls: 0.35 });
        g.text(title, 23, 94, { font: 'pf7', size: 40, fill: c.pri, maxW: 165 });
        g.text(sub, 24, 106, { font: 'pfi', size: 14, fill: c.mute });
        g.line(24, 114, 54, 114, { stroke: c.pri, sw: 1.1 });
        items.forEach(function (t, i) { g.text(t, 24, 128 + i * 7, { font: 'jo4', size: 8.5, fill: c.mute, upper: true, ls: 0.18 }); });
      },
      back: function (g, X) {
        bg(g); art.rose(g, 105, 128, 34, c.acc, { op: 0.9, hub: c.pri });
        g.text('Find your way, lesson by lesson.', 105, 196, { font: 'pfi', size: 17, fill: c.onPri, anchor: 'middle' });
        g.text(X.year, 105, 210, { font: 'jo6', size: 9, fill: c.acc, anchor: 'middle', ls: 0.3 });
      }
    });
  })();

  /* ============================================================ 2 · ZELLIGE */
  (function () {
    var c = { ink: '#20302f', pri: '#0f5c5c', acc: '#c2562e', soft: '#f3ead9', rule: '#7f9a98', mute: '#51615f', onPri: '#fbf5e9', grid: '#b5c7c4', sand: '#f3ead9', gold: '#d9a441' };
    function bg(g) {
      g.rect(0, 0, 210, 297, { fill: c.sand });
      art.tiles(g, 0, 0, 210, 26.25, c); art.tiles(g, 0, 270.75, 210, 26.25, c);
      g.rect(0, 26.25, 210, 1.3, { fill: c.acc }); g.rect(0, 269.45, 210, 1.3, { fill: c.acc });
    }
    themes.push({
      key: 'zellige', name: 'Zellige', blurb: 'Moroccan tile bands in teal and terracotta, with an arch.',
      fonts: ['ma4', 'jo4', 'jo6'], f: { h: 'ma4', hi: 'jo4', b: 'jo4', bb: 'jo6' }, c: c,
      r: 1.6, th: 'fill', lab: 'pill', rule: { sw: 0.2 }, entry: 'stack',
      header: function (g, X, title, sub) {
        art.tiles(g, 0, 0, 210, 7, c);
        g.text(title, 14, 21, { font: 'ma4', size: 19, fill: c.pri, maxW: 115 });
        if (sub) g.text(sub, 196, 21, { font: 'jo6', size: 7, fill: c.acc, anchor: 'end', upper: true, ls: 0.2, maxW: 64 });
        g.line(14, 25.5, 196, 25.5, { stroke: c.pri, sw: 0.35 });
        art.khatam(g, 105, 25.5, 2.2, c.pri, c.gold);
        return 33;
      },
      cover: function (g, X) {
        bg(g);
        logoCard(g, X, 59, 35, 92, 2);
        g.path(P.arch(42, 68, 126, 172), { fill: '#fbf5e9', stroke: c.pri, sw: 1.1 });
        g.path(P.arch(46, 72, 118, 168), { stroke: c.acc, sw: 0.35 });
        if (X.pic.cover) { myPic(g, X, 'cover', 76, 78, 58, 50, P.arch(76, 78, 58, 50)); g.path(P.arch(76, 78, 58, 50), { stroke: c.pri, sw: 0.9 }); }
        else art.khatam(g, 105, 106, 11, c.pri, c.gold);
        g.text('Record', 105, 145, { font: 'ma4', size: 42, fill: c.pri, anchor: 'middle', upper: true, ls: 0.06 });
        g.text('Book', 105, 163, { font: 'ma4', size: 42, fill: c.pri, anchor: 'middle', upper: true, ls: 0.06 });
        g.rect(84, 177, 42, 8.4, { fill: c.pri, r: 4.2 });
        g.text(X.year, 105, 182.9, { font: 'jo6', size: 9, fill: c.onPri, anchor: 'middle', ls: 0.1 });
        idBlock(g, X, { x: 105, y: 202, anchor: 'middle', w: 104, name: { font: 'ma4', size: 16, fill: c.ink }, role: { font: 'jo6', size: 7, fill: c.acc }, gapRole: 9, school: { font: 'jo6', size: 10, fill: c.pri }, small: { font: 'jo4', size: 8, fill: c.mute }, gapSchool: 5.5 });
        g.text(X.levelLine, 105, 256, { font: 'jo6', size: 8, fill: c.pri, anchor: 'middle', upper: true, ls: 0.3 });
      },
      divider: function (g, X, n, title, sub, items) {
        art.tiles(g, 0, 0, 210, 15, c); art.tiles(g, 0, 282, 210, 15, c);
        if (n === 1 && X.pic.part) {
          g.path(P.arch(65, 26, 80, 102), { fill: c.sand, stroke: c.pri, sw: 0.9 });
          myPic(g, X, 'part', 69, 30, 72, 98, P.arch(69, 30, 72, 98)); g.path(P.arch(69, 30, 72, 98), { stroke: c.acc, sw: 0.4 });
          g.text('Part ' + n, 105, 139, { font: 'jo6', size: 8.5, fill: c.acc, anchor: 'middle', upper: true, ls: 0.35 });
        } else {
          g.path(P.arch(75, 52, 60, 76), { fill: c.sand, stroke: c.pri, sw: 0.9 });
          g.path(P.arch(78, 55, 54, 73), { stroke: c.acc, sw: 0.3 });
          g.text('Part', 105, 92, { font: 'jo6', size: 8.5, fill: c.acc, anchor: 'middle', upper: true, ls: 0.35 });
          g.text(String(n), 105, 119, { font: 'ma4', size: 60, fill: c.pri, anchor: 'middle' });
        }
        g.text(title, 105, 156, { font: 'ma4', size: 32, fill: c.pri, anchor: 'middle', maxW: 180 });
        g.text(sub, 105, 167, { font: 'jo4', size: 11.5, fill: c.mute, anchor: 'middle' });
        art.khatam(g, 105, 180, 3.2, c.acc, c.gold);
        items.forEach(function (t, i) { g.text(t, 105, 197 + i * 7, { font: 'jo6', size: 8, fill: c.pri, anchor: 'middle', upper: true, ls: 0.2 }); });
      },
      back: function (g, X) {
        bg(g); art.khatam(g, 105, 136, 20, c.pri, c.gold);
        g.text(X.year, 105, 176, { font: 'ma4', size: 16, fill: c.pri, anchor: 'middle', ls: 0.1 });
      }
    });
  })();

  /* ============================================================ 3 · CAHIER */
  (function () {
    var c = { ink: '#2a2320', pri: '#7a1f2b', acc: '#7a1f2b', soft: '#f6efe4', rule: '#7d879c', mute: '#5f5550', onPri: '#ffffff', grid: '#a9b0c0', paper: '#fbf6ea' };
    function bg(g) {
      g.rect(0, 0, 210, 297, { fill: c.paper });
      g.rect(9, 9, 192, 279, { stroke: c.pri, sw: 1.2 });
      g.rect(11.6, 11.6, 186.8, 273.8, { stroke: c.pri, sw: 0.3 });
    }
    themes.push({
      key: 'cahier', name: 'Cahier', blurb: 'The classic school notebook: a handwritten label, burgundy rules, a red margin.',
      fonts: ['co7', 'ca7', 'lo7', 'loi', 'lo4'], f: { h: 'co7', hi: 'loi', b: 'lo4', bb: 'lo7' }, c: c,
      r: 0, th: 'line', lab: 'italic', rule: { sw: 0.2 }, entry: 'cahier',
      header: function (g, X, title, sub) {
        g.text(title, 105, 18.5, { font: 'co7', size: 22, fill: c.pri, anchor: 'middle', maxW: 170 });
        g.text((sub ? sub + '  ·  ' : '') + 'School year ' + X.year, 105, 24.3, { font: 'loi', size: 9, fill: c.mute, anchor: 'middle' });
        g.line(14, 28, 196, 28, { stroke: c.pri, sw: 0.7 });
        g.line(14, 29.2, 196, 29.2, { stroke: c.pri, sw: 0.2 });
        return 36;
      },
      cover: function (g, X) {
        bg(g);
        if (X.logo) { g.rect(53, 24, 104, 25.5, { fill: '#ffffff', stroke: c.pri, sw: 0.25 }); g.image(X.logo, 56, 26.5, 98, 20.5, { contain: true }); }
        var d = 0;                                   // with a picture, the label moves down
        if (X.pic.cover) {
          d = 42; g.rect(78, 56, 54, 64, { fill: '#ffffff', stroke: c.pri, sw: 0.9 }); myPic(g, X, 'cover', 81, 59, 48, 58, P.rect(81, 59, 48, 58)); g.rect(81, 59, 48, 58, { stroke: c.pri, sw: 0.25 });
        }
        g.rect(30, 86 + d, 150, 120, { fill: '#ffffff', stroke: c.pri, sw: 0.9, r: 7 });
        g.rect(32.6, 88.6 + d, 144.8, 114.8, { stroke: c.pri, sw: 0.25, r: 5 });
        g.text('Record Book', 105, 117 + d, { font: 'co7', size: 44, fill: c.pri, anchor: 'middle' });
        art.fleuron(g, 105, 131 + d, 56, c.pri);
        [['Teacher', X.name], ['Subject', X.subject], ['School', X.school], ['School year', X.year]].forEach(function (r, i) {
          var y = 151 + d + i * 13.5, lw = g.text(r[0], 42, y, { font: 'loi', size: 11, fill: c.pri });
          g.line(44 + lw, y + 0.8, 168, y + 0.8, { stroke: c.rule, sw: 0.25, dash: [0.4, 1], cap: 1 });
          if (r[1]) g.fit(r[1], 47 + lw, y - 0.3, { font: 'ca7', size: 17, fill: '#27406f', maxW: 119 - lw, grow: 'up' });
        });
        if (d) d = 28;
        g.text(X.levelLine, 105, 232 + d, { font: 'lo7', size: 9.5, fill: c.pri, anchor: 'middle', upper: true, ls: 0.3 });
        art.fleuron(g, 105, 241 + d * 0.9, 80, c.pri);
        smallLines(g, X, 105, 254 + d * 0.78, 150, { font: 'loi', size: 10, fill: c.mute, anchor: 'middle' });
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(9, 9, 192, 279, { stroke: c.pri, sw: 0.9 }); g.rect(11.2, 11.2, 187.6, 274.6, { stroke: c.pri, sw: 0.25 });
        var words = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
        if (n === 1 && X.pic.part) { g.rect(73, 20, 64, 68, { fill: '#ffffff', stroke: c.pri, sw: 0.9 }); myPic(g, X, 'part', 76, 23, 58, 62, P.rect(76, 23, 58, 62)); g.rect(76, 23, 58, 62, { stroke: c.pri, sw: 0.25 }); }
        art.fleuron(g, 105, 96, 70, c.pri);
        g.text('Part ' + (words[n - 1] || n), 105, 110, { font: 'loi', size: 15, fill: c.mute, anchor: 'middle' });
        g.text(title, 105, 130, { font: 'co7', size: 42, fill: c.pri, anchor: 'middle', maxW: 170 });
        g.line(70, 138, 140, 138, { stroke: c.pri, sw: 0.7 }); g.line(70, 139.2, 140, 139.2, { stroke: c.pri, sw: 0.2 });
        g.text(sub, 105, 150, { font: 'loi', size: 13, fill: c.ink, anchor: 'middle' });
        items.forEach(function (t, i) { g.text(t, 105, 170 + i * 7.5, { font: 'lo4', size: 10, fill: c.mute, anchor: 'middle' }); });
        art.fleuron(g, 105, 176 + items.length * 7.5, 70, c.pri);
      },
      back: function (g, X) {
        bg(g); art.fleuron(g, 105, 140, 80, c.pri);
        g.text(X.year, 105, 154, { font: 'loi', size: 14, fill: c.pri, anchor: 'middle' });
      }
    });
  })();

  /* ============================================================ 4 · STUDIO */
  (function () {
    var c = { ink: '#111111', pri: '#111111', acc: '#f4b41a', soft: '#f1f1ee', rule: '#8a8a8a', mute: '#555555', onPri: '#ffffff', grid: '#bdbdbd' };
    themes.push({
      key: 'studio', name: 'Studio', blurb: 'Bold black type with one yellow accent. Modern planner look.',
      fonts: ['sg7', 'sg5', 'ou4', 'ou6'], f: { h: 'sg7', hi: 'sg5', b: 'ou4', bb: 'ou6' }, c: c,
      r: 0, th: 'fill', lab: 'chip', rule: { sw: 0.2 }, entry: 'stack',
      header: function (g, X, title, sub) {
        var w = RBE.width(title.toUpperCase(), 'sg7', 13 * 0.3528, 0.04 * 13 * 0.3528);
        w = Math.min(w, 120);
        g.rect(14, 10, w + 9, 11.5, { fill: c.pri });
        g.text(title, 18.5, 18.1, { font: 'sg7', size: 13, fill: '#ffffff', upper: true, ls: 0.04, maxW: 120 });
        if (sub) {
          var sw = RBE.width(sub.toUpperCase(), 'ou6', 6.6 * 0.3528, 0.12 * 6.6 * 0.3528);
          g.rect(14 + w + 9, 10, sw + 7, 11.5, { fill: c.acc });
          g.text(sub, 14 + w + 12.5, 17.2, { font: 'ou6', size: 7, fill: c.ink, upper: true, ls: 0.12 });
        }
        g.text(X.yearShort, 196, 18.1, { font: 'sg7', size: 13, fill: c.ink, anchor: 'end' });
        g.line(14, 21.5, 196, 21.5, { stroke: c.pri, sw: 0.8 });
        return 30;
      },
      cover: function (g, X) {
        g.rect(0, 152, 210, 145, { fill: c.pri });
        if (X.pic.cover) myPic(g, X, 'cover', 112, 16, 84, 124, P.rect(112, 16, 84, 124));
        else art.dots(g, 112, 22, 15, 13, 6, 0.45, '#c9c9c9');
        logoCard(g, X, 14, 16, 84, false);
        g.text('RECORD', 12.5, 149.2, { font: 'sg7', size: 66, fill: c.ink });
        g.text('BOOK', 12.5, 176.5, { font: 'sg7', size: 66, fill: '#ffffff' });
        g.rect(150, 124, 46, 46, { fill: c.acc });
        g.text(X.yearShort.split('/')[0], 173, 147, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
        g.text(X.yearShort.split('/')[1] || '', 173, 163, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
        g.line(14, 192, 40, 192, { stroke: c.acc, sw: 1.4 });
        idBlock(g, X, { x: 14, y: 209, w: 180, name: { font: 'sg5', size: 19, fill: '#ffffff' }, role: { font: 'ou6', size: 7.5, fill: c.acc }, gapRole: 16, school: { font: 'ou6', size: 10.5, fill: '#ffffff' }, small: { font: 'ou4', size: 8.5, fill: '#bdbdbd' } });
        g.text(X.levelLine, 14, 283, { font: 'ou6', size: 7.5, fill: '#bdbdbd', upper: true, ls: 0.25 });
      },
      divider: function (g, X, n, title, sub, items) {
        g.text('0' + n, 10, 150, { font: 'sg7', size: 190, fill: c.pri });
        var q = 0;
        if (n === 1 && X.pic.part) { q = 80; myPic(g, X, 'part', 104, 20, 92, 130, P.rect(104, 20, 92, 130)); }
        g.rect(150, 40 + q, 46, 46, { fill: c.acc });
        g.text('PART', 173, 67 + q, { font: 'sg7', size: 15, fill: c.ink, anchor: 'middle', ls: 0.1 });
        g.line(14, 166, 196, 166, { stroke: c.pri, sw: 1.4 });
        g.text(title, 14, 186, { font: 'sg7', size: 34, fill: c.ink, upper: true, maxW: 182 });
        g.text(sub, 14, 197, { font: 'sg5', size: 13, fill: c.mute });
        items.forEach(function (t, i) {
          g.rect(14, 211.2 + i * 8, 2.6, 2.6, { fill: c.acc });
          g.text(t, 20, 214 + i * 8, { font: 'ou6', size: 8, fill: c.ink, upper: true, ls: 0.15 });
        });
      },
      back: function (g, X) {
        g.rect(0, 0, 210, 297, { fill: c.pri }); g.rect(82, 122, 46, 46, { fill: c.acc });
        g.text(X.yearShort.split('/')[0], 105, 145, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
        g.text(X.yearShort.split('/')[1] || '', 105, 161, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
      }
    });
  })();

  /* ============================================================ 5 · GARDEN */
  (function () {
    var c = { ink: '#26332b', pri: '#2f4a3a', acc: '#b86b4b', soft: '#e9efe4', rule: '#7f937f', mute: '#586a5c', onPri: '#ffffff', grid: '#b7c5b6', sage: '#6f8d70', bgc: '#dfe8da' };
    var leaf = [c.sage, c.pri, c.acc];
    function bg(g) {
      g.rect(0, 0, 210, 297, { fill: c.bgc });
      g.rect(16, 16, 178, 265, { fill: '#ffffff', r: 11 });
    }
    themes.push({
      key: 'garden', name: 'Garden', blurb: 'Soft sage green, rounded cards and a leafy branch. Calm and warm.',
      fonts: ['fr6', 'fri', 'jo4', 'jo6'], f: { h: 'fr6', hi: 'fri', b: 'jo4', bb: 'jo6' }, c: c,
      r: 2.6, th: 'soft', lab: 'caps', rule: { sw: 0.22, dash: [0.3, 1.1], cap: 1 }, entry: 'side',
      header: function (g, X, title, sub) {
        art.branch(g, 14, 22, 26, 12, -2.5, leaf, { n: 4, s: 0.62 });
        var w = g.text(title, 30, 20.5, { font: 'fr6', size: 19, fill: c.pri, maxW: 110 });
        if (sub) {
          var sw = RBE.width(sub, 'fri', 9.5 * 0.3528, 0);
          sw = Math.min(sw, 62);
          g.rect(196 - sw - 8, 13.6, sw + 8, 8.4, { fill: c.soft, r: 4.2 });
          g.text(sub, 192, 19.4, { font: 'fri', size: 9.5, fill: c.pri, anchor: 'end', maxW: 62 });
        }
        g.line(14, 26, 196, 26, { stroke: c.sage, sw: 0.4, dash: [0.3, 1.4], cap: 1 });
        return 33;
      },
      cover: function (g, X) {
        bg(g);
        if (X.pic.cover) { g.circle(105, 84, 34, { fill: c.soft }); myPic(g, X, 'cover', 74, 53, 62, 62, P.circle(105, 84, 31)); }
        art.branch(g, 4, 293, 42, 232, 14, leaf, { n: 8, s: 1.4, berries: 1 });
        art.branch(g, 204, 6, 150, 92, 22, leaf, { n: 12, s: 1.35, berries: 1 });
        logoCard(g, X, 28, 28, 86, false);
        g.text('Record Book', 105, 134, { font: 'fr6', size: 41, fill: c.pri, anchor: 'middle' });
        g.text('School year ' + X.year, 105, 148, { font: 'fri', size: 15, fill: c.acc, anchor: 'middle' });
        g.rect(50, 170, 110, 44, { fill: c.soft, r: 7 });
        idBlock(g, X, { x: 105, y: 186, anchor: 'middle', w: 100, name: { font: 'fr6', size: 15.5, fill: c.pri }, gapName: 6.5, role: { font: 'jo6', size: 7, fill: c.acc }, gapRole: 9.5, school: { font: 'jo6', size: 10, fill: c.ink } });
        smallLines(g, X, 105, 226, 92, { font: 'jo4', size: 8.5, fill: c.mute, anchor: 'middle' });
        g.text(X.levelLine, 105, 266, { font: 'jo6', size: 7.5, fill: c.sage, anchor: 'middle', upper: true, ls: 0.3 });
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(14, 84, 182, 110, { fill: c.soft, r: 12 });
        if (n === 1 && X.pic.part) { myPic(g, X, 'part', 22, 92, 72, 94, P.rrect(22, 92, 72, 94, 8)); art.branch(g, 12, 200, 50, 172, 8, leaf, { n: 7, s: 1.1, berries: 1 }); }
        else art.branch(g, 20, 200, 78, 96, 18, leaf, { n: 10, s: 1.3, berries: 1 });
        g.text('Part ' + n, 104, 116, { font: 'jo6', size: 9, fill: c.acc, upper: true, ls: 0.35 });
        g.text(title, 103, 137, { font: 'fr6', size: 30, fill: c.pri, maxW: 88 });
        g.text(sub, 104, 148, { font: 'fri', size: 12.5, fill: c.mute, maxW: 86 });
        items.forEach(function (t, i) {
          g.circle(105.2, 213 + i * 7.6, 0.9, { fill: c.acc });
          g.text(t, 109, 214.2 + i * 7.6, { font: 'jo4', size: 9.5, fill: c.ink });
        });
      },
      back: function (g, X) {
        bg(g); art.branch(g, 80, 170, 130, 120, 12, leaf, { n: 8, s: 1.4, berries: 1 });
        g.text(X.year, 105, 196, { font: 'fri', size: 15, fill: c.pri, anchor: 'middle' });
      }
    });
  })();

  /* ============================================================ 6 · LEDGER */
  (function () {
    var c = { ink: '#000000', pri: '#000000', acc: '#000000', soft: '#ffffff', rule: '#555555', mute: '#333333', onPri: '#000000', grid: '#777777' };
    themes.push({
      key: 'ledger', name: 'Ledger', blurb: 'Pure black and white, no filled areas. Uses the least ink and photocopies well.',
      fonts: ['bo7', 'boi', 'jo4', 'jo6'], f: { h: 'bo7', hi: 'boi', b: 'jo4', bb: 'jo6' }, c: c, bw: true,
      r: 0, th: 'box', lab: 'mono', rule: { sw: 0.2 }, entry: 'stack',
      header: function (g, X, title, sub) {
        art.ruler(g, 14, 8, 182, c.ink);
        g.text(title, 14, 21, { font: 'bo7', size: 15.525, fill: c.ink, upper: true, ls: 0.04, maxW: 120 });
        g.text((sub ? sub + ' / ' : '') + X.yearShort, 196, 21, { font: 'jo4', size: 7.5, fill: c.ink, anchor: 'end', upper: true, maxW: 60 });
        g.line(14, 24.5, 196, 24.5, { stroke: c.ink, sw: 0.6 });
        return 32;
      },
      cover: function (g, X) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 });
        art.ruler(g, 10, 10, 190, c.ink); art.ruler(g, 10, 287, 190, c.ink, true);
        logoCard(g, X, 59, 26, 92, false);
        g.text('RECORD BOOK', 105, 94, { font: 'bo7', size: 35.65, fill: c.ink, anchor: 'middle', ls: 0.04 });
        g.text(X.levelLine + '  /  ' + X.year, 105, 103, { font: 'jo4', size: 9, fill: c.ink, anchor: 'middle', upper: true, ls: 0.1 });
        g.line(40, 109, 170, 109, { stroke: c.ink, sw: 1.2 }); g.line(40, 111, 170, 111, { stroke: c.ink, sw: 0.25 });
        var rows = [['Teacher', X.name], ['Subject', X.subject], ['School', X.school], ['Directorate', X.dir], ['Academy', X.acad], ['School year', X.year]];
        var pc = X.pic.cover;                        // a picture sits in the form like a passport photo
        g.rect(30, 130, 150, rows.length * 15, { stroke: c.ink, sw: 0.5 });
        g.line(72, 130, 72, 130 + rows.length * 15, { stroke: c.ink, sw: 0.25 });
        rows.forEach(function (r, i) {
          var y = 130 + i * 15;
          if (i) g.line(30, y, pc && i < 4 ? 136 : 180, y, { stroke: c.ink, sw: 0.25 });
          g.text(r[0], 34, y + 9.2, { font: 'jo6', size: 7.5, fill: c.ink, upper: true, ls: 0.08 });
          if (r[1]) g.fit(r[1], 76, y + 9.6 - 0.4, { font: 'jo6', size: 11, fill: c.ink, maxW: pc && i < 4 ? 57 : 100, grow: 'mid' });
        });
        if (pc) { g.line(136, 130, 136, 190, { stroke: c.ink, sw: 0.25 }); myPic(g, X, 'cover', 138.5, 132.5, 39, 55, P.rect(138.5, 132.5, 39, 55)); g.rect(138.5, 132.5, 39, 55, { stroke: c.ink, sw: 0.25 }); }
        var seed = 7, x = 68;
        while (x < 142) { seed = (seed * 73 + 11) % 97; var w = 0.3 + (seed % 4) * 0.3; g.rect(x, 243, w, 13, { fill: c.ink }); x += w + 0.5 + (seed % 3) * 0.35; }
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 });
        art.ruler(g, 10, 10, 190, c.ink);
        if (n === 1 && X.pic.part) { myPic(g, X, 'part', 112, 146, 74, 96, P.rect(112, 146, 74, 96)); g.rect(112, 146, 74, 96, { stroke: c.ink, sw: 0.5 }); }
        g.text('SECTION 0' + n, 24, 96, { font: 'boi', size: 12.65, fill: c.ink, ls: 0.15 });
        g.line(24, 101, 186, 101, { stroke: c.ink, sw: 1.2 });
        g.text(title, 24, 120, { font: 'bo7', size: 31.05, fill: c.ink, upper: true, maxW: 162 });
        g.text(sub, 24, 130, { font: 'boi', size: 12.075, fill: c.ink });
        g.line(24, 136, 186, 136, { stroke: c.ink, sw: 0.25 });
        items.forEach(function (t, i) {
          g.text(('0' + (i + 1)).slice(-2), 24, 150 + i * 8, { font: 'jo6', size: 8.5, fill: c.ink });
          g.text(t, 34, 150 + i * 8, { font: 'jo4', size: 8.5, fill: c.ink, upper: true });
        });
      },
      back: function (g, X) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 }); art.ruler(g, 10, 287, 190, c.ink, true);
        g.text(X.year, 105, 150, { font: 'bo7', size: 16.1, fill: c.ink, anchor: 'middle', ls: 0.1 });
      }
    });
  })();

  /* ============================================================ designs with a photograph
     Each photo is stored twice in photos/: name.jpg (300 dpi at A3, placed as it is in the PDF) and name.s.jpg (light copy for the screen). */
  function photoTheme(o) {
    var c = o.c, f = o.f;
    function bar(g, x, y, w) { g.rect(x, y, w, 1.1, { fill: c.acc }); }
    themes.push({
      key: o.key, name: o.name, blurb: o.blurb, photo: true, photos: { cover: 'photos/' + o.key + '-cover', part: 'photos/' + o.key + '-part' },
      fonts: o.fonts, f: f, c: c, r: o.r, th: o.th, lab: o.lab, rule: o.rule || { sw: 0.2 }, entry: o.entry,
      header: function (g, X, title, sub) { return o.header(g, X, title, sub, bar); },
      cover: function (g, X) { o.cover(g, X, 'ph-' + o.key + '-cover', bar); },
      divider: function (g, X, n, title, sub, items) { o.divider(g, X, n, title, sub, items, 'ph-' + o.key + '-part', bar); },
      back: function (g, X) { o.back(g, X, 'ph-' + o.key + '-part', bar); }
    });
  }

  /* 7 · BLUE CITY: a street of Chefchaouen down the left of the cover */
  (function () {
    var c = { ink: '#1b2434', pri: '#1d4f9e', acc: '#c9772e', accT: '#a45a17', soft: '#e8f0fb', rule: '#8093b5', mute: '#55617a', onPri: '#ffffff', grid: '#b6c3da', deep: '#143a78' };
    photoTheme({
      key: 'bluecity', name: 'Blue City', blurb: 'A blue street of Chefchaouen beside a clean white title page.',
      fonts: ['pf7', 'pfi', 'mu4', 'mu6'], f: { h: 'pf7', hi: 'pfi', b: 'mu4', bb: 'mu6' }, c: c, r: 1.2, th: 'soft', lab: 'caps', entry: 'stack',
      header: function (g, X, title, sub) {
        g.rect(14, 13.2, 2.2, 9.4, { fill: c.pri });
        g.text(title, 19.5, 21, { font: 'pf7', size: 18, fill: c.deep, maxW: 115 });
        if (sub) g.text(sub, 196, 20.6, { font: 'pfi', size: 10.5, fill: c.mute, anchor: 'end', maxW: 64 });
        g.line(14, 26, 196, 26, { stroke: c.pri, sw: 0.35 }); g.rect(14, 25.6, 22, 0.9, { fill: c.acc });
        return 33;
      },
      cover: function (g, X, ph) {
        g.image(ph, 0, 0, 96, 297);
        g.rect(96, 0, 2.2, 297, { fill: c.acc });
        if (X.logo) g.image(X.logo, 112, 20, 84, 19, { contain: true, fx: 1 });
        g.text(X.levelLine, 112, 112, { font: 'mu6', size: 8, fill: c.accT, upper: true, ls: 0.3 });
        g.text('Record', 111, 134, { font: 'pf7', size: 50, fill: c.deep });
        g.text('Book', 111, 155, { font: 'pf7', size: 50, fill: c.pri });
        g.rect(112, 165, 30, 1.2, { fill: c.acc });
        g.text('School year ' + X.year, 112, 177, { font: 'pfi', size: 14, fill: c.mute });
        idBlock(g, X, { x: 112, y: 236, w: 84, name: { font: 'pf7', size: 15.5, fill: c.ink }, role: { font: 'mu6', size: 7, fill: c.accT }, gapRole: 12, school: { font: 'mu6', size: 10, fill: c.deep }, gapSchool: 5.5, small: { font: 'mu4', size: 8, fill: c.mute } });
      },
      divider: function (g, X, n, title, sub, items, ph) {
        g.image(ph, 0, 0, 210, 118);
        g.rect(0, 118, 210, 2.2, { fill: c.acc });
        g.text('Part ' + n, 24, 152, { font: 'mu6', size: 9.5, fill: c.accT, upper: true, ls: 0.35 });
        g.text(title, 23, 172, { font: 'pf7', size: 38, fill: c.deep, maxW: 165 });
        g.text(sub, 24, 184, { font: 'pfi', size: 13.5, fill: c.mute });
        g.rect(24, 192, 30, 1.2, { fill: c.pri });
        items.forEach(function (t, i) {
          g.rect(24, 205.6 + i * 8, 2.2, 2.2, { fill: c.pri });
          g.text(t, 30, 208 + i * 8, { font: 'mu4', size: 9.5, fill: c.ink });
        });
      },
      back: function (g, X, ph) {
        g.rect(0, 0, 210, 297, { fill: c.deep });
        g.rect(94, 140, 22, 1.2, { fill: c.acc });
        g.text(X.year, 105, 156, { font: 'pfi', size: 15, fill: '#ffffff', anchor: 'middle' });
      }
    });
  })();

  /* 8 · SAHARA: dunes at sunrise under a sand-coloured title */
  (function () {
    var c = { ink: '#2b2119', pri: '#8a4a1f', acc: '#d98b3a', accT: '#a85f17', soft: '#f6ecdc', rule: '#a08c78', mute: '#6a5a4c', onPri: '#fff8ee', grid: '#cdbfae', sand: '#f6ecdc' };
    photoTheme({
      key: 'sahara', name: 'Sahara', blurb: 'Dunes at sunrise, warm sand colours and wide, calm pages.',
      fonts: ['ma4', 'jo4', 'jo6'], f: { h: 'ma4', hi: 'jo4', b: 'jo4', bb: 'jo6' }, c: c, r: 0, th: 'line', lab: 'caps', entry: 'side',
      header: function (g, X, title, sub) {
        g.circle(18, 17.5, 4, { fill: c.acc });
        g.path(P.parse('M14 19.5 Q17 16.5 20 19 T26 18.6 L26 21.5 L14 21.5 Z'), { fill: '#ffffff' });
        g.text(title, 27, 21, { font: 'ma4', size: 17.5, fill: c.pri, upper: true, ls: 0.06, maxW: 110 });
        if (sub) g.text(sub, 196, 20.6, { font: 'jo6', size: 7.5, fill: c.accT, anchor: 'end', upper: true, ls: 0.22, maxW: 60 });
        g.line(14, 26, 196, 26, { stroke: c.pri, sw: 0.3 });
        return 33;
      },
      cover: function (g, X, ph) {
        g.rect(0, 0, 210, 112, { fill: c.sand });
        g.image(ph, 0, 112, 210, 185);
        logoCard(g, X, 61, 16, 88, 1.5);
        g.text('Record Book', 105, 70, { font: 'ma4', size: 44, fill: c.pri, anchor: 'middle', upper: true, ls: 0.08 });
        g.rect(93, 79, 24, 1, { fill: c.acc });
        g.text(X.levelLine + '   ·   ' + X.year, 105, 92, { font: 'jo6', size: 9, fill: c.accT, anchor: 'middle', upper: true, ls: 0.3 });
        g.rect(45, 196, 120, 62, { fill: '#fffaf2', r: 2 });
        g.rect(47, 198, 116, 58, { stroke: c.acc, sw: 0.3, r: 1.2 });
        idBlock(g, X, { x: 105, y: 215, anchor: 'middle', w: 106, name: { font: 'ma4', size: 16, fill: c.ink }, role: { font: 'jo6', size: 7, fill: c.accT }, gapRole: 10, school: { font: 'jo6', size: 10, fill: c.pri }, gapSchool: 5.5, small: { font: 'jo4', size: 8, fill: c.mute } });
      },
      divider: function (g, X, n, title, sub, items, ph) {
        g.rect(0, 0, 210, 170, { fill: c.sand });
        g.image(ph, 0, 170, 210, 127);
        g.circle(105, 40, 9, { fill: c.acc });
        g.text(String(n), 105, 42.1, { font: 'ma4', size: 17, fill: '#ffffff', anchor: 'middle' });
        g.text('Part ' + n, 105, 62, { font: 'jo6', size: 9, fill: c.accT, anchor: 'middle', upper: true, ls: 0.35 });
        g.text(title, 105, 84, { font: 'ma4', size: 34, fill: c.pri, anchor: 'middle', upper: true, ls: 0.05, maxW: 180 });
        g.text(sub, 105, 96, { font: 'jo4', size: 12.5, fill: c.mute, anchor: 'middle' });
        g.rect(93, 103, 24, 1, { fill: c.acc });
        var half = Math.ceil(items.length / 2), two = items.length > 4;
        items.forEach(function (t, i) {
          if (two) g.text(t, i < half ? 100 : 110, 118 + (i % half) * 7.6, { font: 'jo4', size: 9.5, fill: c.ink, anchor: i < half ? 'end' : 'start' });
          else g.text(t, 105, 118 + i * 7.6, { font: 'jo4', size: 9.5, fill: c.ink, anchor: 'middle' });
        });
        if (two) g.line(105, 112, 105, 112 + half * 7.6, { stroke: c.acc, sw: 0.3 });
      },
      back: function (g, X) {
        g.rect(0, 0, 210, 297, { fill: c.sand });
        g.circle(105, 138, 9, { fill: c.acc });
        g.text(X.year, 105, 162, { font: 'jo6', size: 9.5, fill: c.pri, anchor: 'middle', ls: 0.3 });
      }
    });
  })();

  /* 9 · LIBRARY: a wall of old books framed on deep green */
  (function () {
    var c = { ink: '#1d2620', pri: '#1f3d2e', acc: '#b08a3c', accT: '#86661c', soft: '#eef1ea', rule: '#8a968c', mute: '#566259', onPri: '#f6f1e2', grid: '#bcc6bd', cream: '#f6f1e2' };
    photoTheme({
      key: 'library', name: 'Library', blurb: 'Shelves of old books on deep green with brass lines. Scholarly and quiet.',
      fonts: ['fr6', 'fri', 'mu4', 'mu6'], f: { h: 'fr6', hi: 'fri', b: 'mu4', bb: 'mu6' }, c: c, r: 0, th: 'fill', lab: 'caps', entry: 'side',
      header: function (g, X, title, sub) {
        g.rect(0, 0, 210, 5, { fill: c.pri }); g.rect(0, 5, 210, 0.7, { fill: c.acc });
        g.text(title, 14, 21, { font: 'fr6', size: 18, fill: c.pri, maxW: 120 });
        if (sub) g.text(sub, 196, 20.6, { font: 'fri', size: 10.5, fill: c.accT, anchor: 'end', maxW: 60 });
        g.line(14, 26, 196, 26, { stroke: c.acc, sw: 0.5 }); g.line(14, 27, 196, 27, { stroke: c.acc, sw: 0.15 });
        return 34;
      },
      cover: function (g, X, ph) {
        g.rect(0, 0, 210, 297, { fill: c.pri });
        g.rect(9, 9, 192, 279, { stroke: c.acc, sw: 0.35 });
        logoCard(g, X, 62, 22, 86, 1.2);
        g.rect(22.5, 63.5, 165, 115, { stroke: c.acc, sw: 0.5 });
        g.image(ph, 25, 66, 160, 110);
        g.text('Record Book', 105, 206, { font: 'fr6', size: 42, fill: c.cream, anchor: 'middle' });
        g.text('School year ' + X.year, 105, 218, { font: 'fri', size: 14, fill: c.acc, anchor: 'middle' });
        g.rect(95, 225, 20, 0.8, { fill: c.acc });
        idBlock(g, X, { x: 105, y: 241, anchor: 'middle', w: 160, name: { font: 'fr6', size: 15, fill: c.cream }, gapName: 6.5, role: { font: 'mu6', size: 7, fill: c.acc }, gapRole: 9.5, school: { font: 'mu6', size: 9.5, fill: c.cream }, gapSchool: 5.5, small: { font: 'mu4', size: 8, fill: '#b9c6bb' } });
      },
      divider: function (g, X, n, title, sub, items, ph) {
        g.rect(0, 0, 60, 297, { fill: c.pri }); g.rect(60, 0, 0.9, 297, { fill: c.acc });
        g.image(ph, 60.9, 0, 149.1, 130);
        g.text('Part', 30, 150, { font: 'mu6', size: 9, fill: c.acc, anchor: 'middle', upper: true, ls: 0.35 });
        g.text(String(n), 30, 180, { font: 'fr6', size: 64, fill: c.cream, anchor: 'middle' });
        g.text(title, 74, 166, { font: 'fr6', size: 32, fill: c.pri, maxW: 122 });
        g.text(sub, 74.5, 178, { font: 'fri', size: 13, fill: c.mute, maxW: 122 });
        g.rect(74.5, 186, 26, 0.9, { fill: c.acc });
        items.forEach(function (t, i) {
          g.text(String(i + 1) + '.', 74.5, 202 + i * 8, { font: 'fri', size: 10, fill: c.accT });
          g.text(t, 82, 202 + i * 8, { font: 'mu4', size: 9.5, fill: c.ink });
        });
      },
      back: function (g, X) {
        g.rect(0, 0, 210, 297, { fill: c.pri }); g.rect(9, 9, 192, 279, { stroke: c.acc, sw: 0.35 });
        g.text(X.year, 105, 152, { font: 'fri', size: 15, fill: c.acc, anchor: 'middle' });
      }
    });
  })();

  /* 10 · VALLEY: the High Atlas above a modern title block, round photo on the openers */
  (function () {
    var c = { ink: '#1c2a2a', pri: '#1f5d5a', acc: '#d97a3c', accT: '#a85518', soft: '#e7f1ee', rule: '#7d9793', mute: '#52625f', onPri: '#ffffff', grid: '#b4c8c4' };
    photoTheme({
      key: 'valley', name: 'Valley', blurb: 'The High Atlas in spring, with a modern title block and round photos.',
      fonts: ['sg7', 'sg5', 'fg4', 'fg6'], f: { h: 'sg7', hi: 'sg5', b: 'fg4', bb: 'fg6' }, c: c, r: 2.4, th: 'soft', lab: 'pill', entry: 'stack',
      header: function (g, X, title, sub) {
        g.circle(18.5, 17.6, 4.5, { fill: c.pri }); g.circle(22.5, 17.6, 4.5, { fill: c.acc, op: 0.85 });
        g.text(title, 31, 20.8, { font: 'sg7', size: 16.5, fill: c.ink, maxW: 110 });
        if (sub) {
          var sw = Math.min(RBE.width(sub.toUpperCase(), 'fg6', 7 * 0.3528, 0.12 * 7 * 0.3528), 56);
          g.rect(196 - sw - 7, 13.4, sw + 7, 8, { fill: c.soft, r: 4 });
          g.text(sub, 192.5, 19.1, { font: 'fg6', size: 7, fill: c.pri, anchor: 'end', upper: true, ls: 0.12, maxW: 56 });
        }
        g.line(14, 26, 196, 26, { stroke: c.grid, sw: 0.4 });
        return 33;
      },
      cover: function (g, X, ph) {
        g.image(ph, 0, 0, 210, 160);
        g.rect(18, 138, 132, 58, { fill: '#ffffff', r: 3 });
        g.rect(18, 138, 3, 58, { fill: c.acc });
        g.text('Record Book', 29, 166, { font: 'sg7', size: 34, fill: c.ink });
        g.text(X.levelLine, 29.5, 150, { font: 'fg6', size: 7.5, fill: c.accT, upper: true, ls: 0.28 });
        g.rect(29.5, 176, 34, 9, { fill: c.pri, r: 4.5 });
        g.text(X.year, 46.5, 182.2, { font: 'fg6', size: 8.5, fill: '#ffffff', anchor: 'middle', ls: 0.06 });
        if (X.logo) g.image(X.logo, 112, 172, 84, 19, { contain: true, fx: 1 });
        idBlock(g, X, { x: 29, y: 226, w: 160, name: { font: 'sg7', size: 17, fill: c.ink }, role: { font: 'fg6', size: 7, fill: c.accT }, gapRole: 12, school: { font: 'fg6', size: 10.5, fill: c.pri }, gapSchool: 6, small: { font: 'fg4', size: 8.5, fill: c.mute } });
        g.rect(0, 291, 210, 6, { fill: c.pri });
      },
      divider: function (g, X, n, title, sub, items, ph) {
        g.circle(150, 82, 64, { fill: c.soft });
        g.image(ph, 86, 18, 120, 120, { clip: P.circle(146, 78, 60) });
        g.circle(64, 132, 15, { fill: c.acc });
        g.text(String(n), 64, 135.3, { font: 'sg7', size: 26, fill: '#ffffff', anchor: 'middle' });
        g.text('Part ' + n, 24, 176, { font: 'fg6', size: 8.5, fill: c.accT, upper: true, ls: 0.3 });
        g.text(title, 23.5, 194, { font: 'sg7', size: 32, fill: c.ink, maxW: 165 });
        g.text(sub, 24, 205, { font: 'fg4', size: 12, fill: c.mute });
        var x = 24, y = 218;
        items.forEach(function (t) {
          var w = RBE.width(t, 'fg6', 8.5 * 0.3528, 0) + 9;
          if (x + w > 190) { x = 24; y += 11; }
          g.rect(x, y, w, 8, { fill: c.soft, r: 4 });
          g.text(t, x + 4.5, y + 5.5, { font: 'fg6', size: 8.5, fill: c.pri });
          x += w + 3;
        });
        g.rect(0, 291, 210, 6, { fill: c.pri });
      },
      back: function (g, X) {
        g.rect(0, 0, 210, 297, { fill: c.pri });
        g.circle(101, 140, 7, { fill: '#ffffff' }); g.circle(109, 140, 7, { fill: c.acc, op: 0.9 });
        g.text(X.year, 105, 162, { font: 'fg6', size: 9.5, fill: '#ffffff', anchor: 'middle', ls: 0.2 });
      }
    });
  })();

  RB.theme = function (key) { return themes.filter(function (t) { return t.key === key; })[0] || themes[0]; };
})();
