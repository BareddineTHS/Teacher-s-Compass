/* Record book maker · drawing engine.
   A page is a list of simple drawing steps (shapes, words, pictures) measured in millimetres.
   The same list is shown on screen (as SVG) and written into the PDF as real lines and real text,
   so the download is small and sharp at any paper size. Nothing leaves the device. */
(function () {
  'use strict';
  var RBE = window.RBE = {};
  var PT = 25.4 / 72;                 // one point in mm
  RBE.cuts = [];
  var fonts = RBE.fonts = {};         // key -> parsed font
  var images = RBE.images = {};       // key -> {url,w,h,bytes}
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '');

  /* ------------------------------------------------------------ bytes */
  function b64bytes(b64) {
    var s = atob(b64), n = s.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = s.charCodeAt(i);
    return u;
  }
  function getBytes(path) {
    var inl = window.RB_INLINE && window.RB_INLINE[path];
    if (inl) return Promise.resolve(b64bytes(inl));
    return fetch(BASE + path).then(function (r) { if (!r.ok) throw new Error(path); return r.arrayBuffer(); })
      .then(function (b) { return new Uint8Array(b); });
  }
  function bytesUrl(u8, type) {
    var s = '', i, n = u8.length;
    for (i = 0; i < n; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
    return 'data:' + type + ';base64,' + btoa(s);
  }

  /* ------------------------------------------------------------ fonts */
  function parseTTF(key, u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), tabs = {}, i;
    var nt = dv.getUint16(4);
    for (i = 0; i < nt; i++) {
      var o = 12 + i * 16;
      tabs[String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3])] = dv.getUint32(o + 8);
    }
    var head = tabs.head, hhea = tabs.hhea, os2 = tabs['OS/2'], post = tabs.post;
    var f = { key: key, bytes: u8, upm: dv.getUint16(head + 18) };
    f.bbox = [dv.getInt16(head + 36), dv.getInt16(head + 38), dv.getInt16(head + 40), dv.getInt16(head + 42)];
    f.asc = dv.getInt16(hhea + 4); f.desc = dv.getInt16(hhea + 6);
    var nh = dv.getUint16(hhea + 34), ng = dv.getUint16(tabs.maxp + 4);
    f.cap = os2 && dv.getUint16(os2) >= 2 ? dv.getInt16(os2 + 88) : Math.round(f.asc * 0.7);
    f.italic = post ? dv.getInt32(post + 4) / 65536 : 0;
    f.adv = new Uint16Array(ng);
    for (i = 0; i < ng; i++) f.adv[i] = dv.getUint16(tabs.hmtx + Math.min(i, nh - 1) * 4);
    f.cmap = {};
    var cm = tabs.cmap, n = dv.getUint16(cm + 2), sub = 0;
    for (i = 0; i < n; i++) {
      var pid = dv.getUint16(cm + 4 + i * 8), eid = dv.getUint16(cm + 6 + i * 8), off = dv.getUint32(cm + 8 + i * 8);
      if (dv.getUint16(cm + off) === 4 && (pid === 3 && eid === 1 || (pid === 0 && !sub))) sub = cm + off;
    }
    if (sub) {
      var sc = dv.getUint16(sub + 6) / 2, end = sub + 14, start = end + sc * 2 + 2, delta = start + sc * 2, ro = delta + sc * 2;
      for (i = 0; i < sc; i++) {
        var e = dv.getUint16(end + i * 2), s = dv.getUint16(start + i * 2), d = dv.getInt16(delta + i * 2), r = dv.getUint16(ro + i * 2);
        for (var c = s; c <= e && c < 0xffff; c++) {
          var g = r ? dv.getUint16(ro + i * 2 + r + (c - s) * 2) : (c + d) & 0xffff;
          if (r && g) g = (g + d) & 0xffff;
          if (g) f.cmap[c] = g;
        }
      }
    }
    return f;
  }

  var pending = {};
  RBE.loadFont = function (key) {
    if (fonts[key]) return Promise.resolve(fonts[key]);
    if (pending[key]) return pending[key];
    var arabic = /^naskh/.test(key), path = 'fonts/' + key + (arabic ? '.woff2' : '.ttf');
    return (pending[key] = getBytes(path).then(function (u8) {
      var face = new FontFace('rb-' + key, u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength));
      return face.load().then(function () {
        document.fonts.add(face);
        fonts[key] = arabic ? { key: key, raster: true } : parseTTF(key, u8);
        return fonts[key];
      });
    }));
  };
  RBE.loadFonts = function (keys) { return Promise.all(keys.map(RBE.loadFont)); };

  var mctx = document.createElement('canvas').getContext('2d');
  function css(key) { return '"rb-' + key + '","rb-naskh' + (/[679]$/.test(key) ? '7' : '4') + '","Segoe UI",Tahoma,Arial,sans-serif'; }
  function plain(str, f) {              // every letter is in the font
    for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); if (c !== 32 && !f.cmap[c]) return false; }
    return true;
  }
  /* a line that starts with an Arabic letter is read from right to left: its full stop, commas, brackets and quotation marks go with it */
  function rtl(str) { var m = /[A-Za-z\u00c0-\u024f\u0590-\u08ff\ufb1d-\ufefc]/.exec(str); return !!m && m[0] >= '\u0590'; }
  /* width of a string in mm, z = letter size in mm, ls = extra space between letters in mm */
  RBE.width = function (str, key, z, ls) {
    var f = fonts[key];
    if (f && !f.raster && plain(str, f)) {
      var w = 0, sp = f.cmap[32] || 0;
      for (var i = 0; i < str.length; i++) w += f.adv[f.cmap[str.charCodeAt(i)] || sp];
      return w / f.upm * z + (ls || 0) * str.length;
    }
    mctx.font = '100px ' + css(key);
    return mctx.measureText(str).width / 100 * z;
  };

  /* ------------------------------------------------------------ pictures */
  RBE.addImage = function (key, src) {          // src: data URL, or a path beside this script
    var p = /^data:/.test(src)
      ? Promise.resolve({ url: src, bytes: b64bytes(src.slice(src.indexOf(',') + 1)) })
      : getBytes(src).then(function (u8) { return { url: bytesUrl(u8, 'image/jpeg'), bytes: u8 }; });
    return p.then(function (im) {
      return new Promise(function (res, rej) {
        var el = new Image();
        el.onload = function () { im.w = el.naturalWidth; im.h = el.naturalHeight; images[key] = im; res(im); };
        el.onerror = function () { rej(new Error('picture')); };
        el.src = im.url;
      });
    });
  };

  /* ------------------------------------------------------------ paths */
  var P = RBE.P = {};
  P.rect = function (x, y, w, h) { return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]; };
  P.rrect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (!r) return P.rect(x, y, w, h);
    var k = r * 0.5523;
    return [['M', x + r, y], ['L', x + w - r, y], ['C', x + w - r + k, y, x + w, y + r - k, x + w, y + r],
      ['L', x + w, y + h - r], ['C', x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h],
      ['L', x + r, y + h], ['C', x + r - k, y + h, x, y + h - r + k, x, y + h - r],
      ['L', x, y + r], ['C', x, y + r - k, x + r - k, y, x + r, y], ['Z']];
  };
  P.ellipse = function (cx, cy, rx, ry) {
    var kx = rx * 0.5523, ky = ry * 0.5523;
    return [['M', cx + rx, cy], ['C', cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry], ['C', cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy],
      ['C', cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry], ['C', cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy], ['Z']];
  };
  P.circle = function (cx, cy, r) { return P.ellipse(cx, cy, r, r); };
  P.poly = function (pts, open) {
    var c = pts.map(function (p, i) { return [i ? 'L' : 'M', p[0], p[1]]; });
    if (!open) c.push(['Z']);
    return c;
  };
  P.star = function (cx, cy, R, r, n, rot) {
    var pts = [], a0 = (rot || 0) - Math.PI / 2;
    for (var i = 0; i < n * 2; i++) { var a = a0 + i * Math.PI / n, q = i % 2 ? r : R; pts.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
    return P.poly(pts);
  };
  /* arch: straight sides, round top */
  P.arch = function (x, y, w, h) {
    var r = w / 2, k = r * 0.5523;
    return [['M', x, y + h], ['L', x, y + r], ['C', x, y + r - k, x + r - k, y, x + r, y], ['C', x + r + k, y, x + w, y + r - k, x + w, y + r], ['L', x + w, y + h], ['Z']];
  };
  function arcToCubics(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
    var out = [], sin = Math.sin(phi), cos = Math.cos(phi);
    var dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    if (!rx || !ry) return [['L', x2, y2]];
    var l = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
    if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
    var num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    var co = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
    var cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
    var cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
    var a1 = Math.atan2((y1p - cyp) / ry, (x1p - cxp) / rx), a2 = Math.atan2((-y1p - cyp) / ry, (-x1p - cxp) / rx), da = a2 - a1;
    if (fs && da < 0) da += 2 * Math.PI; if (!fs && da > 0) da -= 2 * Math.PI;
    var n = Math.ceil(Math.abs(da) / (Math.PI / 2) - 1e-9), st = da / n, t = 4 / 3 * Math.tan(st / 4);
    for (var i = 0; i < n; i++) {
      var b1 = a1 + i * st, b2 = b1 + st;
      var p = function (a, k) { var ex = rx * (Math.cos(a) - k * Math.sin(a)), ey = ry * (Math.sin(a) + k * Math.cos(a)); return [cx + cos * ex - sin * ey, cy + sin * ex + cos * ey]; };
      var c1 = p(b1, t), c2 = p(b2, -t), e = p(b2, 0);
      out.push(['C', c1[0], c1[1], c2[0], c2[1], e[0], e[1]]);
    }
    return out;
  }
  P.parse = function (d) {
    var tok = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e-?\d+)?/g) || [], i = 0, out = [], x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, cmd = '', last = '';
    function num() { return parseFloat(tok[i++]); }
    while (i < tok.length) {
      if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
      var rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0, a, b, c, e, f2, g;
      if (C === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; out.push(['M', x, y]); cmd = rel ? 'l' : 'L'; }
      else if (C === 'L') { x = ox + num(); y = oy + num(); out.push(['L', x, y]); }
      else if (C === 'H') { x = ox + num(); out.push(['L', x, y]); }
      else if (C === 'V') { y = oy + num(); out.push(['L', x, y]); }
      else if (C === 'C') { a = ox + num(); b = oy + num(); c = ox + num(); e = oy + num(); f2 = ox + num(); g = oy + num(); out.push(['C', a, b, c, e, f2, g]); px = c; py = e; x = f2; y = g; }
      else if (C === 'S') { a = /[CS]/.test(last) ? 2 * x - px : x; b = /[CS]/.test(last) ? 2 * y - py : y; c = ox + num(); e = oy + num(); f2 = ox + num(); g = oy + num(); out.push(['C', a, b, c, e, f2, g]); px = c; py = e; x = f2; y = g; }
      else if (C === 'Q') { a = ox + num(); b = oy + num(); f2 = ox + num(); g = oy + num(); out.push(['C', x + 2 / 3 * (a - x), y + 2 / 3 * (b - y), f2 + 2 / 3 * (a - f2), g + 2 / 3 * (b - g), f2, g]); px = a; py = b; x = f2; y = g; }
      else if (C === 'A') { a = num(); b = num(); c = num() * Math.PI / 180; e = num(); f2 = num(); var ex = ox + num(), ey = oy + num(); out.push.apply(out, arcToCubics(x, y, a, b, c, e, f2, ex, ey)); x = ex; y = ey; }
      else if (C === 'Z') { out.push(['Z']); x = sx; y = sy; }
      else i++;
      last = C;
    }
    return out;
  };
  /* a box with only its top corners rounded (table headings) */
  P.toprect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h));
    if (!r) return P.rect(x, y, w, h);
    var k = r * 0.5523;
    return [['M', x, y + h], ['L', x, y + r], ['C', x, y + r - k, x + r - k, y, x + r, y], ['L', x + w - r, y],
      ['C', x + w - r + k, y, x + w, y + r - k, x + w, y + r], ['L', x + w, y + h], ['Z']];
  };
  /* move, scale and turn a path: m = [a,b,c,d,e,f] */
  P.tf = function (cmds, m) {
    return cmds.map(function (c) {
      var o = [c[0]];
      for (var i = 1; i < c.length; i += 2) o.push(m[0] * c[i] + m[2] * c[i + 1] + m[4], m[1] * c[i] + m[3] * c[i + 1] + m[5]);
      return o;
    });
  };
  P.at = function (cmds, x, y, s, rot) {
    s = s == null ? 1 : s; var co = Math.cos(rot || 0) * s, si = Math.sin(rot || 0) * s;
    return P.tf(cmds, [co, si, -si, co, x, y]);
  };
  function r3(v) { return +v.toFixed(3); }
  function dstr(cmds) {
    return cmds.map(function (c) { return c[0] + c.slice(1).map(r3).join(' '); }).join('');
  }

  /* ------------------------------------------------------------ a page being drawn */
  function G(w, h) { this.w = w || 210; this.h = h || 297; this.ops = []; }
  RBE.G = G;
  G.prototype.path = function (cmds, st) {
    if (typeof cmds === 'string') cmds = P.parse(cmds);
    this.ops.push({ t: 'p', c: cmds, s: st || {} });
    return this;
  };
  G.prototype.rect = function (x, y, w, h, st) { return this.path(st && st.r ? P.rrect(x, y, w, h, st.r) : P.rect(x, y, w, h), st); };
  G.prototype.line = function (x1, y1, x2, y2, st) { return this.path([['M', x1, y1], ['L', x2, y2]], st); };
  G.prototype.circle = function (cx, cy, r, st) { return this.path(P.circle(cx, cy, r), st); };
  /* text on one line. y is the baseline. o: font, size (pt), fill, anchor, ls (em), rot (degrees), maxW (mm), upper */
  G.prototype.text = function (str, x, y, o) {
    str = String(str == null ? '' : str);
    if (o.upper) str = str.toUpperCase();
    if (!str) return 0;
    var z = o.size * PT, ls = (o.ls || 0) * z, f = fonts[o.font], w = RBE.width(str, o.font, z, ls);
    if (o.maxW && w > o.maxW) {
      var k = Math.max(o.minK || 0.6, Math.min(1, 7 / o.size), o.maxW / w);      // never under 7 pt: cut the text instead
      z *= k; ls *= k; w = RBE.width(str, o.font, z, ls);
      if (w > o.maxW + 0.02 && str.length > 2) RBE.cuts.push(String(o.full || str));            // the maker tells the teacher before anything is cut
      while (w > o.maxW + 0.02 && str.length > 2) { str = str.slice(0, -2).replace(/\s+$/, '') + '…'; w = RBE.width(str, o.font, z, ls); }
    }
    var vis = w - (ls ? ls : 0);
    var x0 = o.anchor === 'middle' ? x - vis / 2 : o.anchor === 'end' ? x - vis : x;
    var op = { s: str, x: x0, y: y, f: o.font, z: z, fill: o.fill || '#000000', ls: ls, rot: o.rot || 0, w: vis };
    if (o.rot) { op.cx = x; op.cy = y; }
    op.t = f && !f.raster && plain(str, f) ? 't' : 'r';
    this.ops.push(op);
    return vis;
  };
  /* words spread over lines of at most w mm */
  RBE.wrap = function (str, font, z, w) {
    var out = [];
    String(str || '').split('\n').forEach(function (par) {
      var line = '';
      par.trim().split(/\s+/).forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (line && RBE.width(t, font, z, 0) > w) { out.push(line); line = wd; } else line = t; });
      out.push(line);
    });
    return out;
  };
  /* text that must never be cut: one line while it stays at 78% of its size or more, else two or three lines.
     o.grow: 'up' (the last line keeps the baseline), 'mid', or down. */
  G.prototype.fit = function (str, x, y, o) {
    str = String(str == null ? '' : str).trim(); if (!str) return 0;
    var z = o.size * PT, ls = (o.ls || 0) * z, t = o.upper ? str.toUpperCase() : str, w = RBE.width(t, o.font, z, ls), max = o.lines || 2;
    if (!o.maxW || w <= o.maxW / 0.78 && o.size * o.maxW / w >= 7 || w <= o.maxW || str.indexOf(' ') < 0) return this.text(str, x, y, o);
    var k = 1, ls2;
    while (k > 0.6 && ((ls2 = RBE.wrap(t, o.font, z * k, o.maxW)).length > max || ls2.some(function (l) { return RBE.width(l, o.font, z * k, ls * k) > o.maxW; })) && o.size * k > 7) k -= 0.03;
    ls2 = RBE.wrap(str, o.font, z * k, o.maxW);
    if (ls2.length > max) ls2 = ls2.slice(0, max - 1).concat(ls2.slice(max - 1).join(' '));
    if (ls2.length === 2) {                                     // two lines of about the same length
      var ws = str.split(/\s+/), best = null, bd = 1e9;
      for (var q = 1; q < ws.length; q++) { var a = RBE.width(ws.slice(0, q).join(' '), o.font, z * k, ls * k), b = RBE.width(ws.slice(q).join(' '), o.font, z * k, ls * k); if (Math.max(a, b) < bd) { bd = Math.max(a, b); best = q; } }
      if (bd <= o.maxW) ls2 = [ws.slice(0, best).join(' '), ws.slice(best).join(' ')];
    }
    var lh = z * k * (o.lh || 1.22), y0 = o.grow === 'up' ? y - (ls2.length - 1) * lh : o.grow === 'mid' ? y - (ls2.length - 1) * lh / 2 : y, self = this, o2 = Object.assign({}, o, { size: o.size * k, full: str });
    ls2.forEach(function (l, i) { self.text(l, x, y0 + i * lh, o2); });
    return ls2.length * lh;
  };
  /* wrapped text. returns the y of the line after the last one */
  G.prototype.para = function (str, x, y, w, o) {
    var z = o.size * PT, lh = (o.lh || 1.35) * z, self = this, max = o.maxLines || 99, n = 0;
    String(str || '').split('\n').forEach(function (par) {
      var words = par.split(/\s+/), line = '';
      words.forEach(function (wd) {
        var t = line ? line + ' ' + wd : wd;
        if (line && RBE.width(t, o.font, z, 0) > w) { if (n < max) self.text(line, o.anchor === 'middle' ? x + w / 2 : o.anchor === 'end' ? x + w : x, y, o); n++; y += lh; line = wd; }
        else line = t;
      });
      if (n < max) self.text(line, o.anchor === 'middle' ? x + w / 2 : o.anchor === 'end' ? x + w : x, y, o);
      n++; y += lh;
    });
    return y;
  };
  /* picture that fills its box (cover), cut to a shape. o: clip path, fx, fy (which part to keep, 0..1) */
  G.prototype.image = function (key, x, y, w, h, o) {
    var im = images[key]; if (!im) return this;
    o = o || {};
    var k = o.contain ? Math.min(w / im.w, h / im.h) : Math.max(w / im.w, h / im.h), dw = im.w * k, dh = im.h * k;
    var fx = o.fx == null ? 0.5 : o.fx, fy = o.fy == null ? 0.5 : o.fy;
    this.ops.push({ t: 'i', k: key, x: x + (w - dw) * fx, y: y + (h - dh) * fy, w: dw, h: dh, clip: o.clip || P.rect(x, y, w, h) });
    return this;
  };

  /* ------------------------------------------------------------ screen */
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var uid = 0;
  RBE.svg = function (page) {
    var o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + page.w + ' ' + page.h + '" style="font-kerning:none;font-variant-ligatures:none" text-rendering="geometricPrecision">'];
    o.push('<rect width="' + page.w + '" height="' + page.h + '" fill="#fff"/>');
    page.ops.forEach(function (op) {
      if (op.t === 'p') {
        var s = op.s, a = ' fill="' + (s.fill || 'none') + '"';
        if (s.stroke) { a += ' stroke="' + s.stroke + '" stroke-width="' + (s.sw || 0.25) + '"'; if (s.dash) a += ' stroke-dasharray="' + s.dash.join(' ') + '"'; if (s.cap) a += ' stroke-linecap="round" stroke-linejoin="round"'; }
        if (s.op != null) a += ' opacity="' + s.op + '"';
        if (s.eo) a += ' fill-rule="evenodd"';
        o.push('<path d="' + dstr(op.c) + '"' + a + '/>');
      } else if (op.t === 't' || op.t === 'r') {
        var back = rtl(op.s), t = '<text xml:space="preserve"' + (back ? ' direction="rtl"' : '') + ' x="' + r3(back ? op.x + op.w : op.x) + '" y="' + r3(op.y) + '" font-size="' + r3(op.z) + '" fill="' + op.fill + '" font-family=\'' + (op.t === 't' ? '"rb-' + op.f + '"' : css(op.f)) + '\'';
        if (op.ls) t += ' letter-spacing="' + r3(op.ls) + '"';
        if (op.rot) t += ' transform="rotate(' + op.rot + ' ' + r3(op.cx) + ' ' + r3(op.cy) + ')"';
        o.push(t + '>' + esc(op.s) + '</text>');
      } else if (op.t === 'i') {
        var id = 'rbc' + (++uid), im = images[op.k];
        o.push('<clipPath id="' + id + '"><path d="' + dstr(op.clip) + '"/></clipPath><image href="' + im.url + '" x="' + r3(op.x) + '" y="' + r3(op.y) + '" width="' + r3(op.w) + '" height="' + r3(op.h) + '" preserveAspectRatio="none" clip-path="url(#' + id + ')"/>');
      }
    });
    o.push('</svg>');
    return o.join('');
  };

  /* ------------------------------------------------------------ PDF */
  function deflate(u8) {
    if (!window.CompressionStream) return Promise.resolve(null);
    try {
      var cs = new CompressionStream('deflate'), w = cs.writable.getWriter();
      w.write(u8); w.close();
      return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function latin(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function col(hex) {
    if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
    return [1, 3, 5].map(function (i) { return r3(parseInt(hex.substr(i, 2), 16) / 255); }).join(' ');
  }
  function hex4(n) { return ('000' + n.toString(16)).slice(-4); }
  function pdfPath(c) {
    return c.map(function (q) {
      return q[0] === 'Z' ? 'h' : q.slice(1).map(r3).join(' ') + (q[0] === 'M' ? ' m' : q[0] === 'L' ? ' l' : ' c');
    }).join(' ');
  }

  /* pages: [{w,h,ops}] in order (the same page object may come many times), or {base: page, over: page} to add a page number. opt: {scale, title} */
  RBE.pdf = function (pages, opt) {
    opt = opt || {};
    var scale = opt.scale || 1, K = 72 / 25.4 * scale;
    var objs = [null];                                    // 1-based
    function alloc() { objs.push(null); return objs.length - 1; }
    function put(id, dict, stream) { objs[id] = { d: dict, s: stream || null }; return id; }
    var jobs = [];
    function putStream(id, dict, u8, squeeze) {
      if (squeeze === false) { put(id, dict + ' /Length ' + u8.length, u8); return; }
      jobs.push(deflate(u8).then(function (z) {
        if (z) put(id, dict + ' /Filter /FlateDecode /Length ' + z.length, z);
        else put(id, dict + ' /Length ' + u8.length, u8);
      }));
    }
    var usedFonts = {}, usedImgs = {}, usedGs = {}, rasters = {}, nR = 0, canFlate = !!window.CompressionStream;

    function content(page) {
      var o = ['q /GSA gs ' + r3(K) + ' 0 0 ' + r3(-K) + ' 0 ' + r3(page.h * K) + ' cm'];   // GSA: thin lines keep one even width on screen and in print
      page.ops.forEach(function (op) {
        if (op.t === 'p') {
          var s = op.s, wrap = s.dash || s.op != null || s.cap, a = [];
          if (!s.fill && !s.stroke) return;
          if (wrap) a.push('q');
          if (s.op != null) { usedGs[s.op] = 1; a.push('/G' + Math.round(s.op * 100) + ' gs'); }
          if (s.fill) a.push(col(s.fill) + ' rg');
          if (s.stroke) { a.push(col(s.stroke) + ' RG ' + r3(s.sw || 0.25) + ' w'); if (s.dash) a.push('[' + s.dash.join(' ') + '] 0 d'); if (s.cap) a.push('1 J 1 j'); }
          a.push(pdfPath(op.c));
          a.push(s.fill && s.stroke ? (s.eo ? 'B*' : 'B') : s.fill ? (s.eo ? 'f*' : 'f') : 'S');
          if (wrap) a.push('Q');
          o.push(a.join(' '));
        } else if (op.t === 't') {
          var f = fonts[op.f], u = usedFonts[op.f] || (usedFonts[op.f] = {}), hx = '', sp = f.cmap[32] || 0;
          for (var i = 0; i < op.s.length; i++) { var cp = op.s.charCodeAt(i), g = f.cmap[cp] || sp; u[g] = cp; hx += hex4(g); }
          var tm;
          if (op.rot) {
            var th = op.rot * Math.PI / 180, co = Math.cos(th), si = Math.sin(th), dx = op.x - op.cx, dy = op.y - op.cy;
            tm = [co, si, si, -co, op.cx + co * dx - si * dy, op.cy + si * dx + co * dy];
          } else tm = [1, 0, 0, -1, op.x, op.y];
          o.push('BT /F' + op.f + ' ' + r3(op.z) + ' Tf ' + col(op.fill) + ' rg ' + r3(op.ls || 0) + ' Tc ' + tm.map(r3).join(' ') + ' Tm <' + hx + '> Tj ET');
        } else if (op.t === 'r') {
          var key = [op.s, op.f, op.fill].join('|'), R = rasters[key];
          if (!R) R = rasters[key] = raster(op);
          var hgt = R.hmm * op.z, wid = R.wmm * op.z, top = op.y - R.asc * op.z, m;
          if (op.rot) {
            var t2 = op.rot * Math.PI / 180, c2 = Math.cos(t2), s2 = Math.sin(t2), ax = op.x - R.pad * op.z - op.cx, ay = top + hgt - op.cy;
            m = [c2 * wid, s2 * wid, s2 * hgt, -c2 * hgt, op.cx + c2 * ax - s2 * ay, op.cy + s2 * ax + c2 * ay];
          } else m = [wid, 0, 0, -hgt, op.x - R.pad * op.z, top + hgt];
          o.push('q ' + m.map(r3).join(' ') + ' cm /R' + R.n + ' Do Q');
        } else if (op.t === 'i') {
          usedImgs[op.k] = 1;
          o.push('q ' + pdfPath(op.clip) + ' W n ' + r3(op.w) + ' 0 0 ' + r3(-op.h) + ' ' + r3(op.x) + ' ' + r3(op.y + op.h) + ' cm /I' + op.k + ' Do Q');
        }
      });
      o.push('Q');
      return o.join('\n');
    }

    /* words the embedded fonts cannot write (Arabic names, rare letters) are drawn by the browser and stored as a small picture */
    function raster(op) {
      var ppm = canFlate ? 14 : 7, px = Math.max(8, op.z * ppm), pad = 0.25, asc = 1.25, desc = 0.7;
      var wem = op.w / op.z + pad * 2, W = Math.ceil(wem * px), H = Math.ceil((asc + desc) * px);
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var g = cv.getContext('2d');
      g.font = px + 'px ' + css(op.f); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
      if ('direction' in g) g.direction = rtl(op.s) ? 'rtl' : 'ltr';
      g.textAlign = 'left';
      g.fillText(op.s, pad * px, asc * px);
      var d = g.getImageData(0, 0, W, H).data, alpha = new Uint8Array(W * H), rgb = new Uint8Array(W * H * 3);
      var c = col(op.fill).split(' ').map(function (v) { return Math.round(v * 255); });
      for (var i = 0, n = W * H; i < n; i++) { alpha[i] = d[i * 4 + 3]; rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2]; }
      var id = alloc(), mid = alloc();
      putStream(mid, '/Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceGray /BitsPerComponent 8', alpha);
      putStream(id, '/Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + H + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /SMask ' + mid + ' 0 R', rgb);
      return { n: ++nR, id: id, wmm: W / px, hmm: H / px, asc: asc, pad: pad };
    }

    var catalog = alloc(), pagesId = alloc(), resId = alloc();
    var seen = new Map(), kids = [], mb = '[0 0 ' + r3(210 * K) + ' ' + r3(297 * K) + ']';
    pages.forEach(function (pg) {
      var base = pg.base || pg, cid = seen.get(base), over = '';
      if (!cid) { cid = alloc(); seen.set(base, cid); putStream(cid, '', latin(content(base))); }
      if (pg.over) { var oid = alloc(); putStream(oid, '', latin(content(pg.over)), false); over = ' ' + oid + ' 0 R'; }   // a few words of its own on a shared page
      var id = alloc();
      put(id, '/Type /Page /Parent ' + pagesId + ' 0 R /MediaBox ' + mb + ' /Resources ' + resId + ' 0 R /Contents ' + (over ? '[' + cid + ' 0 R' + over + ']' : cid + ' 0 R'));
      kids.push(id + ' 0 R');
    });

    var fres = Object.keys(usedFonts).map(function (k) {
      var f = fonts[k], s = 1000 / f.upm, gids = Object.keys(usedFonts[k]).map(Number).sort(function (a, b) { return a - b; });
      var file = alloc(), desc = alloc(), cidf = alloc(), tou = alloc(), top = alloc(), name = '/RB' + k;
      putStream(file, '/Length1 ' + f.bytes.length, f.bytes);
      put(desc, '/Type /FontDescriptor /FontName ' + name + ' /Flags 4 /FontBBox [' + f.bbox.map(function (v) { return Math.round(v * s); }).join(' ') + '] /ItalicAngle ' + r3(f.italic) +
        ' /Ascent ' + Math.round(f.asc * s) + ' /Descent ' + Math.round(f.desc * s) + ' /CapHeight ' + Math.round(f.cap * s) + ' /StemV 80 /FontFile2 ' + file + ' 0 R');
      put(cidf, '/Type /Font /Subtype /CIDFontType2 /BaseFont ' + name + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' + desc +
        ' 0 R /DW 1000 /CIDToGIDMap /Identity /W [' + gids.map(function (g) { return g + ' [' + Math.round(f.adv[g] * s) + ']'; }).join(' ') + ']');
      var cm = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
      for (var i = 0; i < gids.length; i += 100) {
        var part = gids.slice(i, i + 100);
        cm += part.length + ' beginbfchar\n' + part.map(function (g) { return '<' + hex4(g) + '> <' + hex4(usedFonts[k][g]) + '>'; }).join('\n') + '\nendbfchar\n';
      }
      cm += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
      putStream(tou, '', latin(cm));
      put(top, '/Type /Font /Subtype /Type0 /BaseFont ' + name + ' /Encoding /Identity-H /DescendantFonts [' + cidf + ' 0 R] /ToUnicode ' + tou + ' 0 R');
      return '/F' + k + ' ' + top + ' 0 R';
    });
    var xres = Object.keys(usedImgs).map(function (k) {
      var im = images[k], id = alloc();
      putStream(id, '/Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', im.bytes, false);
      return '/I' + k + ' ' + id + ' 0 R';
    });
    Object.keys(rasters).forEach(function (k) { xres.push('/R' + rasters[k].n + ' ' + rasters[k].id + ' 0 R'); });
    var gres = Object.keys(usedGs).map(function (v) { return '/G' + Math.round(v * 100) + ' << /ca ' + v + ' /CA ' + v + ' >>'; });
    gres.push('/GSA << /SA true >>');
    put(resId, '/Font << ' + fres.join(' ') + ' >> /XObject << ' + xres.join(' ') + ' >> /ExtGState << ' + gres.join(' ') + ' >>');
    put(pagesId, '/Type /Pages /Count ' + kids.length + ' /Kids [' + kids.join(' ') + ']');
    put(catalog, '/Type /Catalog /Pages ' + pagesId + ' 0 R');
    var info = alloc(), title = opt.title || 'Record book', th = 'FEFF';
    for (var i = 0; i < title.length; i++) th += hex4(title.charCodeAt(i));
    put(info, '/Title <' + th + '> /Producer (Teacher\'s Compass record book maker)');

    return Promise.all(jobs).then(function () {
      var parts = [], pos = 0, offs = [];
      function add(x) { var u = typeof x === 'string' ? latin(x) : x; parts.push(u); pos += u.length; }
      add('%PDF-1.5\n%\xe2\xe3\xcf\xd3\n');
      for (var id = 1; id < objs.length; id++) {
        var ob = objs[id]; offs[id] = pos;
        add(id + ' 0 obj\n<< ' + ob.d + ' >>\n');
        if (ob.s) { add('stream\n'); add(ob.s); add('\nendstream\n'); }
        add('endobj\n');
      }
      var xref = pos, x = 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
      for (id = 1; id < objs.length; id++) x += ('0000000000' + offs[id]).slice(-10) + ' 00000 n \n';
      add(x + 'trailer\n<< /Size ' + objs.length + ' /Root ' + catalog + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      return new Blob(parts, { type: 'application/pdf' });
    });
  };
})();
