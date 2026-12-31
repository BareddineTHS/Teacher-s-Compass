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
      if (val) g.text(val, st.x, y, Object.assign({ anchor: a, maxW: w }, o));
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
    if (parts.length < 2 || RBE.width(one, o.font, o.size * 0.3528, 0) <= w) { g.text(one, x, y, Object.assign({ maxW: w }, o)); return; }
    parts.forEach(function (t, i) { g.text(t, x, y + i * o.size * 0.3528 * 1.38, Object.assign({ maxW: w }, o)); });
  }
  RB.fillLine = fillLine;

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
        logoCard(g, X, 20, 20, 84, true);
        g.text(X.levelLine, 22, 186, { font: 'jo6', size: 8.5, fill: c.acc, upper: true, ls: 0.3 });
        g.text('Record Book', 21, 206, { font: 'pf7', size: 46, fill: c.onPri });
        g.text('دفتر النصوص', 22, 218, { font: 'jo4', size: 15, fill: c.acc });
        g.line(22, 226, 52, 226, { stroke: c.acc, sw: 0.9 });
        idBlock(g, X, { x: 22, y: 241, w: 120, name: { font: 'pfi', size: 18, fill: c.onPri }, role: { font: 'jo4', size: 7.5, fill: '#aab6d3' }, school: { font: 'jo6', size: 10.5, fill: c.onPri }, small: { font: 'jo4', size: 8.5, fill: '#aab6d3' } });
        g.text(X.year, 188, 271, { font: 'pf7', size: 19, fill: c.acc, anchor: 'end' });
      },
      divider: function (g, X, n, title, sub, items) {
        art.rose(g, 158, 226, 78, c.acc, { op: 0.45 });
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
        art.khatam(g, 105, 104, 11, c.pri, c.gold);
        g.text('Record', 105, 140, { font: 'ma4', size: 42, fill: c.pri, anchor: 'middle', upper: true, ls: 0.06 });
        g.text('Book', 105, 158, { font: 'ma4', size: 42, fill: c.pri, anchor: 'middle', upper: true, ls: 0.06 });
        g.text('دفتر النصوص', 105, 171, { font: 'jo4', size: 15, fill: c.acc, anchor: 'middle' });
        g.rect(84, 177, 42, 8.4, { fill: c.pri, r: 4.2 });
        g.text(X.year, 105, 182.9, { font: 'jo6', size: 9, fill: c.onPri, anchor: 'middle', ls: 0.1 });
        idBlock(g, X, { x: 105, y: 202, anchor: 'middle', w: 104, name: { font: 'ma4', size: 16, fill: c.ink }, role: { font: 'jo6', size: 7, fill: c.acc }, gapRole: 9, school: { font: 'jo6', size: 10, fill: c.pri }, small: { font: 'jo4', size: 8, fill: c.mute }, gapSchool: 5.5 });
        g.text(X.levelLine, 105, 256, { font: 'jo6', size: 8, fill: c.pri, anchor: 'middle', upper: true, ls: 0.3 });
      },
      divider: function (g, X, n, title, sub, items) {
        art.tiles(g, 0, 0, 210, 15, c); art.tiles(g, 0, 282, 210, 15, c);
        g.path(P.arch(75, 52, 60, 76), { fill: c.sand, stroke: c.pri, sw: 0.9 });
        g.path(P.arch(78, 55, 54, 73), { stroke: c.acc, sw: 0.3 });
        g.text('Part', 105, 92, { font: 'jo6', size: 8.5, fill: c.acc, anchor: 'middle', upper: true, ls: 0.35 });
        g.text(String(n), 105, 119, { font: 'ma4', size: 60, fill: c.pri, anchor: 'middle' });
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
      key: 'cahier', name: 'Cahier', blurb: 'The classic school notebook: serif type, burgundy rules, a red margin.',
      fonts: ['lo7', 'loi', 'lo4'], f: { h: 'lo7', hi: 'loi', b: 'lo4', bb: 'lo7' }, c: c,
      r: 0, th: 'line', lab: 'italic', rule: { sw: 0.2 }, entry: 'cahier',
      header: function (g, X, title, sub) {
        g.text(title, 105, 18.5, { font: 'lo7', size: 18, fill: c.pri, anchor: 'middle', maxW: 170 });
        g.text((sub ? sub + '  ·  ' : '') + 'School year ' + X.year, 105, 24.3, { font: 'loi', size: 9, fill: c.mute, anchor: 'middle' });
        g.line(14, 28, 196, 28, { stroke: c.pri, sw: 0.7 });
        g.line(14, 29.2, 196, 29.2, { stroke: c.pri, sw: 0.2 });
        return 36;
      },
      cover: function (g, X) {
        bg(g);
        if (X.logo) { g.rect(53, 24, 104, 25.5, { fill: '#ffffff', stroke: c.pri, sw: 0.25 }); g.image(X.logo, 56, 26.5, 98, 20.5, { contain: true }); }
        g.rect(30, 86, 150, 120, { fill: '#ffffff', stroke: c.pri, sw: 0.9, r: 7 });
        g.rect(32.6, 88.6, 144.8, 114.8, { stroke: c.pri, sw: 0.25, r: 5 });
        g.text('Record Book', 105, 114, { font: 'lo7', size: 34, fill: c.pri, anchor: 'middle' });
        g.text('دفتر النصوص', 105, 126, { font: 'lo4', size: 14, fill: c.pri, anchor: 'middle' });
        art.fleuron(g, 105, 134, 56, c.pri);
        [['Teacher', X.name], ['Subject', X.subject], ['School', X.school], ['School year', X.year]].forEach(function (r, i) {
          var y = 151 + i * 13.5, lw = g.text(r[0], 42, y, { font: 'loi', size: 11, fill: c.pri });
          g.line(44 + lw, y + 0.8, 168, y + 0.8, { stroke: c.rule, sw: 0.25, dash: [0.4, 1], cap: 1 });
          if (r[1]) g.text(r[1], 47 + lw, y - 0.3, { font: 'lo7', size: 12, fill: c.ink, maxW: 119 - lw });
        });
        g.text(X.levelLine, 105, 232, { font: 'lo7', size: 9.5, fill: c.pri, anchor: 'middle', upper: true, ls: 0.3 });
        art.fleuron(g, 105, 241, 80, c.pri);
        smallLines(g, X, 105, 254, 150, { font: 'loi', size: 10, fill: c.mute, anchor: 'middle' });
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(9, 9, 192, 279, { stroke: c.pri, sw: 0.9 }); g.rect(11.2, 11.2, 187.6, 274.6, { stroke: c.pri, sw: 0.25 });
        var words = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
        art.fleuron(g, 105, 96, 70, c.pri);
        g.text('Part ' + (words[n - 1] || n), 105, 110, { font: 'loi', size: 15, fill: c.mute, anchor: 'middle' });
        g.text(title, 105, 130, { font: 'lo7', size: 34, fill: c.pri, anchor: 'middle', maxW: 170 });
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
      fonts: ['sg7', 'sg5', 'in4', 'in6'], f: { h: 'sg7', hi: 'sg5', b: 'in4', bb: 'in6' }, c: c,
      r: 0, th: 'fill', lab: 'chip', rule: { sw: 0.2 }, entry: 'stack',
      header: function (g, X, title, sub) {
        var w = RBE.width(title.toUpperCase(), 'sg7', 13 * 0.3528, 0.04 * 13 * 0.3528);
        w = Math.min(w, 120);
        g.rect(14, 10, w + 9, 11.5, { fill: c.pri });
        g.text(title, 18.5, 18.1, { font: 'sg7', size: 13, fill: '#ffffff', upper: true, ls: 0.04, maxW: 120 });
        if (sub) {
          var sw = RBE.width(sub.toUpperCase(), 'in6', 6.6 * 0.3528, 0.12 * 6.6 * 0.3528);
          g.rect(14 + w + 9, 10, sw + 7, 11.5, { fill: c.acc });
          g.text(sub, 14 + w + 12.5, 17.2, { font: 'in6', size: 7, fill: c.ink, upper: true, ls: 0.12 });
        }
        g.text(X.yearShort, 196, 18.1, { font: 'sg7', size: 13, fill: c.ink, anchor: 'end' });
        g.line(14, 21.5, 196, 21.5, { stroke: c.pri, sw: 0.8 });
        return 30;
      },
      cover: function (g, X) {
        art.dots(g, 112, 22, 15, 13, 6, 0.45, '#c9c9c9');
        g.rect(0, 152, 210, 145, { fill: c.pri });
        logoCard(g, X, 14, 16, 84, false);
        g.text('RECORD', 12.5, 149.2, { font: 'sg7', size: 66, fill: c.ink });
        g.text('BOOK', 12.5, 176.5, { font: 'sg7', size: 66, fill: '#ffffff' });
        g.rect(150, 124, 46, 46, { fill: c.acc });
        g.text(X.yearShort.split('/')[0], 173, 147, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
        g.text(X.yearShort.split('/')[1] || '', 173, 163, { font: 'sg7', size: 34, fill: c.ink, anchor: 'middle' });
        g.line(14, 192, 40, 192, { stroke: c.acc, sw: 1.4 });
        idBlock(g, X, { x: 14, y: 209, w: 180, name: { font: 'sg5', size: 19, fill: '#ffffff' }, role: { font: 'in6', size: 7.5, fill: c.acc }, gapRole: 16, school: { font: 'in6', size: 10.5, fill: '#ffffff' }, small: { font: 'in4', size: 8.5, fill: '#bdbdbd' } });
        g.text(X.levelLine, 14, 283, { font: 'in6', size: 7.5, fill: '#bdbdbd', upper: true, ls: 0.25 });
        g.text('دفتر النصوص', 196, 283, { font: 'in4', size: 13, fill: '#ffffff', anchor: 'end' });
      },
      divider: function (g, X, n, title, sub, items) {
        g.text('0' + n, 10, 150, { font: 'sg7', size: 190, fill: c.pri });
        g.rect(150, 40, 46, 46, { fill: c.acc });
        g.text('PART', 173, 67, { font: 'sg7', size: 15, fill: c.ink, anchor: 'middle', ls: 0.1 });
        g.line(14, 166, 196, 166, { stroke: c.pri, sw: 1.4 });
        g.text(title, 14, 186, { font: 'sg7', size: 34, fill: c.ink, upper: true, maxW: 182 });
        g.text(sub, 14, 197, { font: 'sg5', size: 13, fill: c.mute });
        items.forEach(function (t, i) {
          g.rect(14, 211.2 + i * 8, 2.6, 2.6, { fill: c.acc });
          g.text(t, 20, 214 + i * 8, { font: 'in6', size: 8, fill: c.ink, upper: true, ls: 0.15 });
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
        art.branch(g, 4, 293, 42, 232, 14, leaf, { n: 8, s: 1.4, berries: 1 });
        art.branch(g, 204, 6, 150, 92, 22, leaf, { n: 12, s: 1.35, berries: 1 });
        logoCard(g, X, 28, 28, 86, false);
        g.text('Record Book', 105, 128, { font: 'fr6', size: 41, fill: c.pri, anchor: 'middle' });
        g.text('School year ' + X.year, 105, 141, { font: 'fri', size: 15, fill: c.acc, anchor: 'middle' });
        g.text('دفتر النصوص', 105, 154, { font: 'jo4', size: 14, fill: c.sage, anchor: 'middle' });
        g.rect(50, 170, 110, 44, { fill: c.soft, r: 7 });
        idBlock(g, X, { x: 105, y: 186, anchor: 'middle', w: 100, name: { font: 'fr6', size: 15.5, fill: c.pri }, gapName: 6.5, role: { font: 'jo6', size: 7, fill: c.acc }, gapRole: 9.5, school: { font: 'jo6', size: 10, fill: c.ink } });
        smallLines(g, X, 105, 226, 92, { font: 'jo4', size: 8.5, fill: c.mute, anchor: 'middle' });
        g.text(X.levelLine, 105, 266, { font: 'jo6', size: 7.5, fill: c.sage, anchor: 'middle', upper: true, ls: 0.3 });
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(14, 84, 182, 110, { fill: c.soft, r: 12 });
        art.branch(g, 20, 200, 78, 96, 18, leaf, { n: 10, s: 1.3, berries: 1 });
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
      fonts: ['pm6', 'pm4', 'in4', 'in6'], f: { h: 'pm6', hi: 'pm4', b: 'in4', bb: 'in6' }, c: c, bw: true,
      r: 0, th: 'box', lab: 'mono', rule: { sw: 0.2 }, entry: 'stack',
      header: function (g, X, title, sub) {
        art.ruler(g, 14, 8, 182, c.ink);
        g.text(title, 14, 21, { font: 'pm6', size: 13.5, fill: c.ink, upper: true, ls: 0.04, maxW: 120 });
        g.text((sub ? sub + ' / ' : '') + X.yearShort, 196, 21, { font: 'pm4', size: 7.5, fill: c.ink, anchor: 'end', upper: true, maxW: 60 });
        g.line(14, 24.5, 196, 24.5, { stroke: c.ink, sw: 0.6 });
        return 32;
      },
      cover: function (g, X) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 });
        art.ruler(g, 10, 10, 190, c.ink); art.ruler(g, 10, 287, 190, c.ink, true);
        logoCard(g, X, 59, 26, 92, false);
        g.text('RECORD BOOK', 105, 94, { font: 'pm6', size: 31, fill: c.ink, anchor: 'middle', ls: 0.04 });
        g.text(X.levelLine + '  /  ' + X.year, 105, 103, { font: 'pm4', size: 9, fill: c.ink, anchor: 'middle', upper: true, ls: 0.1 });
        g.line(40, 109, 170, 109, { stroke: c.ink, sw: 1.2 }); g.line(40, 111, 170, 111, { stroke: c.ink, sw: 0.25 });
        var rows = [['Teacher', X.name], ['Subject', X.subject], ['School', X.school], ['Directorate', X.dir], ['Academy', X.acad], ['School year', X.year]];
        g.rect(30, 130, 150, rows.length * 15, { stroke: c.ink, sw: 0.5 });
        g.line(72, 130, 72, 130 + rows.length * 15, { stroke: c.ink, sw: 0.25 });
        rows.forEach(function (r, i) {
          var y = 130 + i * 15;
          if (i) g.line(30, y, 180, y, { stroke: c.ink, sw: 0.25 });
          g.text(r[0], 34, y + 9.2, { font: 'pm6', size: 7.5, fill: c.ink, upper: true, ls: 0.08 });
          if (r[1]) g.text(r[1], 76, y + 9.6, { font: 'in6', size: 11, fill: c.ink, maxW: 100 });
        });
        var seed = 7, x = 68;
        while (x < 142) { seed = (seed * 73 + 11) % 97; var w = 0.3 + (seed % 4) * 0.3; g.rect(x, 243, w, 13, { fill: c.ink }); x += w + 0.5 + (seed % 3) * 0.35; }
        g.text('دفتر النصوص', 105, 268, { font: 'in4', size: 12, fill: c.ink, anchor: 'middle' });
      },
      divider: function (g, X, n, title, sub, items) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 });
        art.ruler(g, 10, 10, 190, c.ink);
        g.text('SECTION 0' + n, 24, 96, { font: 'pm4', size: 11, fill: c.ink, ls: 0.15 });
        g.line(24, 101, 186, 101, { stroke: c.ink, sw: 1.2 });
        g.text(title, 24, 120, { font: 'pm6', size: 27, fill: c.ink, upper: true, maxW: 162 });
        g.text(sub, 24, 130, { font: 'pm4', size: 10.5, fill: c.ink });
        g.line(24, 136, 186, 136, { stroke: c.ink, sw: 0.25 });
        items.forEach(function (t, i) {
          g.text(('0' + (i + 1)).slice(-2), 24, 150 + i * 8, { font: 'pm6', size: 8.5, fill: c.ink });
          g.text(t, 34, 150 + i * 8, { font: 'pm4', size: 8.5, fill: c.ink, upper: true });
        });
      },
      back: function (g, X) {
        g.rect(10, 10, 190, 277, { stroke: c.ink, sw: 0.7 }); art.ruler(g, 10, 287, 190, c.ink, true);
        g.text(X.year, 105, 150, { font: 'pm6', size: 14, fill: c.ink, anchor: 'middle', ls: 0.1 });
      }
    });
  })();

  RB.theme = function (key) { return themes.filter(function (t) { return t.key === key; })[0] || themes[0]; };
})();
