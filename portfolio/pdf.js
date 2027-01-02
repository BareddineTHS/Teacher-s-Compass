/* Portfolio maker · direct PDF download.
   The PDF is built from three layers, so that it stays sharp at any zoom and on A3 paper:
   1. the page artwork of the design, the template's own 300 dpi picture, put in the file once per page type;
   2. small pictures only where a page has something of its own (a photo in its frame, a table, a coloured box),
      drawn on the artwork's own pixel grid;
   3. every word as real text, in the same fonts as on screen, exactly where the browser laid it out.
   Text that the embedded fonts cannot write (Arabic, turned text, rare signs) is drawn as a picture at the
   same fine grid instead, so it always looks as it does on screen. Nothing leaves the device. */
(function () {
  'use strict';
  var W = 210 * 96 / 25.4, H = 297 * 96 / 25.4;   // A4 in CSS px
  var imgCache = {}, byteCache = {};

  function loadImg(url) {
    if (imgCache[url]) return imgCache[url];
    var direct = function (src) {
      return new Promise(function (res, rej) {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () { rej(new Error('picture')); };
        im.src = src;
      });
    };
    var p;
    if (/^(data|blob):/.test(url)) p = direct(url);
    else p = fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { return direct(URL.createObjectURL(b)); })
      .catch(function () { return direct(url); });
    imgCache[url] = p;
    return p;
  }
  function loadBytes(url) {
    if (!byteCache[url]) byteCache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error('file'); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); });
    return byteCache[url];
  }

  function rgba(c) { return c && c !== 'transparent' && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(c) ? c : null; }

  function roundRect(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
  }

  var ascents = {}, probe = null;
  function ascent(g, font) {
    if (ascents[font] == null) {
      if (!g) { probe = probe || document.createElement('canvas').getContext('2d'); g = probe; }
      g.font = font;
      var m = g.measureText('Hg');
      ascents[font] = m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : m.actualBoundingBoxAscent * 1.25;
    }
    return ascents[font];
  }

  /* ------------------------------------------------------------ fonts for real text */
  var FAMILY = { 'pf arial': 'arimo', 'pf georgia': 'gelasio', 'pf courier': 'cousine', 'pf barlow': 'barlow' };
  var STYLES = { barlow: ['700-normal'] };
  var PSNAME = { arimo: 'Arimo', gelasio: 'Gelasio', cousine: 'Cousine', barlow: 'BarlowCondensed' };
  (function () { var L = window.PF_FONTLIST || {}; for (var k in L) { FAMILY[k] = L[k].f; PSNAME[L[k].f] = L[k].ps; STYLES[L[k].f] = L[k].s; } })();
  var fonts = {}, famReady = {};
  function fontBase() { var s = document.querySelector('script[src*="pdf.js"]'); return (s ? s.getAttribute('src').replace(/pdf\.js.*$/, '') : '') + 'fonts/pdf/'; }
  function parseTTF(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = dv.getUint16(4), t = {}, i;
    for (i = 0; i < n; i++) {
      var o = 12 + i * 16, tag = String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
      t[tag] = { o: dv.getUint32(o + 8), l: dv.getUint32(o + 12) };
    }
    var f = { upm: dv.getUint16(t.head.o + 18), cmap: {}, adv: [] };
    f.bbox = [dv.getInt16(t.head.o + 36), dv.getInt16(t.head.o + 38), dv.getInt16(t.head.o + 40), dv.getInt16(t.head.o + 42)];
    f.asc = dv.getInt16(t.hhea.o + 4); f.desc = dv.getInt16(t.hhea.o + 6);
    var nh = dv.getUint16(t.hhea.o + 34), ng = dv.getUint16(t.maxp.o + 4);
    for (i = 0; i < ng; i++) f.adv.push(dv.getUint16(t.hmtx.o + 4 * Math.min(i, nh - 1)));
    f.ital = t.post ? dv.getInt32(t.post.o + 4) / 65536 : 0;
    f.cap = t['OS/2'] && dv.getUint16(t['OS/2'].o) >= 2 ? dv.getInt16(t['OS/2'].o + 88) : f.asc * 0.7;
    var c = t.cmap.o, nt = dv.getUint16(c + 2), sub = 0;
    for (i = 0; i < nt; i++) {
      var pid = dv.getUint16(c + 4 + i * 8), eid = dv.getUint16(c + 6 + i * 8), off = dv.getUint32(c + 8 + i * 8);
      if (dv.getUint16(c + off) === 4 && (pid === 3 && eid === 1 || (pid === 0 && !sub))) sub = c + off;
    }
    if (!sub) throw new Error('cmap');
    var sc = dv.getUint16(sub + 6) / 2, endO = sub + 14, startO = endO + sc * 2 + 2, deltaO = startO + sc * 2, rangeO = deltaO + sc * 2;
    for (i = 0; i < sc; i++) {
      var end = dv.getUint16(endO + i * 2), start = dv.getUint16(startO + i * 2), delta = dv.getInt16(deltaO + i * 2), ro = dv.getUint16(rangeO + i * 2);
      for (var cp = start; cp <= end && cp < 0xffff; cp++) {
        var gid = ro ? dv.getUint16(rangeO + i * 2 + ro + (cp - start) * 2) : (cp + delta) & 0xffff;
        if (ro && gid) gid = (gid + delta) & 0xffff;
        if (gid) f.cmap[cp] = gid;
      }
    }
    return f;
  }
  function loadFamily(fam) {
    if (famReady[fam]) return famReady[fam];
    famReady[fam] = Promise.all((STYLES[fam] || ['400-normal', '700-normal', '400-italic', '700-italic']).map(function (st) {
      var key = fam + '-' + st;
      var files = window.PF_FILES, url = files && files['@fonts/pdf/' + key + '.ttf'] ? files['@fonts/pdf/' + key + '.ttf'] : fontBase() + key + '.ttf';
      return loadBytes(url).then(function (u8) {
        var f = parseTTF(u8); f.key = key; f.bytes = u8;
        f.ps = PSNAME[fam] + (st === '400-normal' ? '-Regular' : st === '700-normal' ? '-Bold' : st === '400-italic' ? '-Italic' : '-BoldItalic');
        fonts[key] = f;
      }).catch(function () {});          // a font that does not load: its text is drawn as a picture instead
    }));
    return famReady[fam];
  }
  function familyOf(cs) { return FAMILY[cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase()]; }
  function loadFonts(sheets) {          // only the fonts these pages use
    var use = {};
    sheets.forEach(function (sh) {
      Array.prototype.forEach.call(sh.querySelectorAll('.in, .in *, td, td *, .num, .dn'), function (e) { var f = familyOf(getComputedStyle(e)); if (f) use[f] = 1; });
    });
    return Promise.all(Object.keys(use).map(loadFamily));
  }
  function fontOf(cs) {
    var fam = familyOf(cs);
    if (!fam) return null;
    return fonts[fam + '-' + (+cs.fontWeight >= 600 ? '700' : '400') + '-' + (cs.fontStyle === 'normal' ? 'normal' : 'italic')] || null;
  }
  function colorOf(c) {
    var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(c);
    if (!m || (m[4] != null && +m[4] < 0.999)) return null;
    return [m[1] / 255, m[2] / 255, m[3] / 255];
  }

  /* every word of root as real text: where the browser put it, in which font, size and colour.
     Returns null when something in it cannot be written with the embedded fonts. */
  /* Safari and every iPhone browser report the first letter of a new line twice: first as an empty box at the end of the line before.
     Only boxes with a width count. */
  function boxes(range) {
    var all = range.getClientRects(), real = Array.prototype.filter.call(all, function (r) { return r.width > 0; });
    return real.length ? real : all;
  }
  function runsOf(root, ox, oy, s) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), node, range = document.createRange(), out = [];
    while ((node = tw.nextNode())) {
      var txt = node.nodeValue;
      if (!txt || !txt.trim()) continue;
      var cs = getComputedStyle(node.parentElement);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var F = fontOf(cs), col = colorOf(cs.color), tt = cs.textTransform;
      if (!F || !col || (cs.textDecorationLine && cs.textDecorationLine !== 'none') || (tt !== 'none' && tt !== 'uppercase' && tt !== 'lowercase')) return null;
      var px = parseFloat(cs.fontSize), ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) || 0;
      var asc = ascent(null, cs.fontStyle + ' ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily);
      var re = /\S+/g, m;
      while ((m = re.exec(txt))) {
        var a = m.index, b = a + m[0].length, word = tt === 'uppercase' ? m[0].toUpperCase() : tt === 'lowercase' ? m[0].toLowerCase() : m[0];
        if (word.length !== m[0].length) return null;
        var gids = [], nat = 0, i;
        for (i = 0; i < word.length; i++) { var gid = F.cmap[word.charCodeAt(i)]; if (!gid) return null; gids.push(gid); nat += F.adv[gid] * px / F.upm; }
        var rects = null;
        if (!ls) { range.setStart(node, a); range.setEnd(node, b); rects = boxes(range); }
        if (rects && rects.length === 1) {
          var r = rects[0], diff = r.width / s - nat, tc = 0;
          if (Math.abs(diff) > 0.4) {                      // the browser shaped this word a little differently: spread the difference
            if (gids.length < 2 || Math.abs(diff) > nat * 0.06) return null;
            tc = diff / (gids.length - 1);
          }
          out.push({ F: F, px: px, col: col, x: (r.left - ox) / s, y: (r.top - oy) / s + asc, g: gids, u: word, tc: tc });
        } else {
          for (i = a; i < b; i++) {                         // letter-spaced text, or a word broken over two lines
            range.setStart(node, i); range.setEnd(node, i + 1);
            var cr = boxes(range)[0];
            if (!cr) return null;
            out.push({ F: F, px: px, col: col, x: (cr.left - ox) / s, y: (cr.top - oy) / s + asc, g: [gids[i - a]], u: word[i - a], tc: 0 });
          }
        }
      }
    }
    return out;
  }
  function bulletRuns(inn, ox, oy, s) {
    var out = [], ps = inn.querySelectorAll('p'), range = document.createRange();
    for (var k = 0; k < ps.length; k++) {
      var p = ps[k];
      if (!p.textContent.trim()) continue;
      var bs = getComputedStyle(p, '::before'), c = bs.content;
      if (!c || c === 'none' || c === 'normal') continue;
      c = c.replace(/^["']|["']$/g, '');
      var cs = getComputedStyle(p), px = parseFloat(cs.fontSize), F = fontOf({ fontFamily: cs.fontFamily, fontWeight: cs.fontWeight, fontStyle: 'normal' }), col = colorOf(bs.color);
      if (!F || !col) return null;
      var gids = [];
      for (var i = 0; i < c.length; i++) { var gid = F.cmap[c.charCodeAt(i)]; if (!gid) return null; gids.push(gid); }
      var tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), n, base = null;
      while ((n = tw.nextNode())) {
        var q = n.nodeValue.search(/\S/);
        if (q < 0) continue;
        range.setStart(n, q); range.setEnd(n, q + 1);
        var r = boxes(range)[0];
        if (r) { var f = getComputedStyle(n.parentElement); base = (r.top - oy) / s + ascent(null, f.fontStyle + ' ' + f.fontWeight + ' ' + parseFloat(f.fontSize) + 'px ' + f.fontFamily); }
        break;
      }
      if (base == null) continue;
      out.push({ F: F, px: px, col: col, x: (p.getBoundingClientRect().left - ox) / s, y: base, g: gids, u: c, tc: 0 });
    }
    return out;
  }

  /* ------------------------------------------------------------ drawing on a canvas (pictures of parts of a page) */
  function drawText(g, root, ox, oy, s) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), node, range = document.createRange();
    while ((node = tw.nextNode())) {
      var txt = node.nodeValue;
      if (!txt || !txt.trim()) continue;
      var cs = getComputedStyle(node.parentElement);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      var px = parseFloat(cs.fontSize);
      var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily;
      var asc = ascent(g, font);
      var upper = cs.textTransform === 'uppercase';
      var spaced = cs.letterSpacing !== 'normal' && parseFloat(cs.letterSpacing) !== 0;
      var RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/;
      g.font = font; g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
      if ('fontKerning' in g) g.fontKerning = 'none';
      var re = /[\u0590-\u08ff\ufb1d-\ufefc]+|[^\s\u0590-\u08ff\ufb1d-\ufefc]+/g, m;   // words; Arabic and Latin parts apart
      while ((m = re.exec(txt))) {
        var a = m.index, b = a + m[0].length, rects = null;
        var rtl = RTL.test(m[0]);
        // a bracket beside an Arabic word is mirrored only where the screen reads it right to left: compare their places
        var side = rtl, near = rtl || /[\p{L}\p{N}]/u.test(m[0]) ? -1 : a && RTL.test(txt[a - 1]) ? a - 1 : b < txt.length && RTL.test(txt[b]) ? b : -1;
        if (near >= 0) {
          range.setStart(node, a); range.setEnd(node, a + 1);
          var me = range.getBoundingClientRect().left;
          range.setStart(node, near); range.setEnd(node, near + 1);
          var it = range.getBoundingClientRect().left;
          side = near < a ? me < it : me > it;
        }
        if ('direction' in g) g.direction = side ? 'rtl' : 'ltr';
        g.textAlign = 'left';
        if (!spaced || rtl) {
          range.setStart(node, a); range.setEnd(node, b);
          rects = boxes(range);
        }
        if (rects && (rects.length === 1 || (rtl && rects.length))) {
          var r = rects[0];
          g.fillText(upper ? m[0].toUpperCase() : m[0], (r.left - ox) / s, (r.top - oy) / s + asc);
        } else {
          for (var i = a; i < b; i++) {     // letter-spaced text, or a word broken over two lines
            var ch = txt[i], j = i + 1;
            if (ch >= '\ud800' && ch <= '\udbff' && j < b) { ch += txt[j]; j++; }
            range.setStart(node, i); range.setEnd(node, j);
            var cr = boxes(range)[0];
            if (cr) g.fillText(upper ? ch.toUpperCase() : ch, (cr.left - ox) / s, (cr.top - oy) / s + asc);
            i = j - 1;
          }
        }
      }
    }
  }

  function bullets(g, inn, ox, oy, s) {
    Array.prototype.forEach.call(inn.querySelectorAll('p'), function (p) {
      if (!p.textContent.trim()) return;
      var bs = getComputedStyle(p, '::before'), c = bs.content;
      if (!c || c === 'none' || c === 'normal') return;
      c = c.replace(/^["']|["']$/g, '');
      var cs = getComputedStyle(p), px = parseFloat(cs.fontSize);
      var font = 'normal ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily;
      var tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), n, base = null, range = document.createRange();
      while ((n = tw.nextNode())) {
        var k = n.nodeValue.search(/\S/);
        if (k < 0) continue;
        range.setStart(n, k); range.setEnd(n, k + 1);
        var r = boxes(range)[0];
        if (r) {
          var fcs = getComputedStyle(n.parentElement);
          base = (r.top - oy) / s + ascent(g, fcs.fontStyle + ' ' + fcs.fontWeight + ' ' + parseFloat(fcs.fontSize) + 'px ' + fcs.fontFamily);
        }
        break;
      }
      if (base == null) return;
      g.font = font; g.fillStyle = bs.color; g.textBaseline = 'alphabetic';
      g.fillText(c, (p.getBoundingClientRect().left - ox) / s, base);
    });
  }

  function rotation(el) { var m = /rotate\(([-\d.]+)deg\)/.exec(el.style.transform || ''); return m ? parseFloat(m[1]) : 0; }
  function withRotation(g, el, fn) {
    var rot = rotation(el);
    if (!rot) { fn(); return; }
    var keep = el.style.transform;
    el.style.transform = 'none';
    var cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
    g.save(); g.translate(cx, cy); g.rotate(rot * Math.PI / 180); g.translate(-cx, -cy);
    try { fn(); } finally { g.restore(); el.style.transform = keep; }
  }

  function drawPhoto(g, ph) {
    var svg = ph.querySelector('svg'), vb = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    var image = svg.querySelector('image'), paths = svg.querySelectorAll(':scope > path'), clip = svg.querySelector('clipPath path');
    var job = image ? loadImg(image.getAttribute('href')) : Promise.resolve(null);
    return job.then(function (im) {
      withRotation(g, ph, function () {
        var k = ph.offsetWidth / vb[2], d = new Path2D(clip.getAttribute('d'));
        g.save();
        g.translate(ph.offsetLeft, ph.offsetTop); g.scale(k, ph.offsetHeight / vb[3]);
        Array.prototype.forEach.call(paths, function (p) {
          var f = p.getAttribute('fill');
          if (f && f !== 'none') { g.fillStyle = f; g.fill(d); }
        });
        if (im) {
          g.save(); g.clip(d);
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.drawImage(im, +image.getAttribute('x'), +image.getAttribute('y'), +image.getAttribute('width'), +image.getAttribute('height'));
          g.restore();
        }
        var orn = svg.querySelector('g.orn');          // frame without a photo: ornament or initials
        if (orn && !im) {
          g.save(); g.clip(d); g.globalAlpha = parseFloat(orn.getAttribute('opacity')) || 1;
          var op = orn.querySelector('path'), ot = orn.querySelector('text');
          if (op) {
            var tr = orn.getAttribute('data-t').split(' ').map(Number);
            g.translate(tr[0], tr[1]); g.scale(tr[2], tr[2]);
            g.fillStyle = op.getAttribute('fill'); g.fill(new Path2D(op.getAttribute('d')), 'evenodd');
          } else if (ot) {
            g.font = '700 ' + ot.getAttribute('font-size') + 'px ' + getComputedStyle(ot).fontFamily;
            g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = ot.getAttribute('fill');
            g.fillText(ot.textContent, +ot.getAttribute('x'), +ot.getAttribute('y'));
          }
          g.restore();
        }
        Array.prototype.forEach.call(paths, function (p) {
          var st = p.getAttribute('stroke');
          if (st) { g.strokeStyle = st; g.lineWidth = +p.getAttribute('stroke-width'); g.stroke(d); }
        });
        g.restore();
      });
    }).catch(function () {});
  }

  function drawTable(g, table, ox, oy, s, asPicture) {
    var cells = table.querySelectorAll('td');
    Array.prototype.forEach.call(cells, function (td) {
      var r = td.getBoundingClientRect(), cs = getComputedStyle(td);
      var bg = rgba(cs.backgroundColor);
      if (bg) { g.fillStyle = bg; g.fillRect((r.left - ox) / s, (r.top - oy) / s, r.width / s, r.height / s); }
    });
    Array.prototype.forEach.call(cells, function (td) {
      var r = td.getBoundingClientRect(), cs = getComputedStyle(td);
      var x = (r.left - ox) / s, y = (r.top - oy) / s, w = r.width / s, h = r.height / s;
      [['Top', x, y, x + w, y], ['Bottom', x, y + h, x + w, y + h], ['Left', x, y, x, y + h], ['Right', x + w, y, x + w, y + h]].forEach(function (e) {
        var bw = parseFloat(cs['border' + e[0] + 'Width']), st = cs['border' + e[0] + 'Style'];
        if (!bw || st === 'none' || st === 'hidden') return;
        g.strokeStyle = cs['border' + e[0] + 'Color']; g.lineWidth = bw;
        g.setLineDash(st === 'dashed' ? [bw * 3, bw * 2] : st === 'dotted' ? [bw, bw] : []);
        g.beginPath(); g.moveTo(e[1], e[2]); g.lineTo(e[3], e[4]); g.stroke();
      });
      g.setLineDash([]);
      if (asPicture(td)) drawText(g, td, ox, oy, s);
    });
  }

  function boxPaint(tx) {           // does this text box paint something of its own (a fill, a fade, a border)?
    var cs = getComputedStyle(tx), gi = cs.backgroundImage;
    return !!(rgba(cs.backgroundColor) || (gi && gi.indexOf('linear-gradient') === 0) || ((parseFloat(cs.borderTopWidth) || 0) && cs.borderTopStyle !== 'none'));
  }
  function drawBox(g, tx, sheet, s, withText) {
    withRotation(g, tx, function () {
      var sr = sheet.getBoundingClientRect(), ox = sr.left, oy = sr.top;
      var cs = getComputedStyle(tx), x = tx.offsetLeft, y = tx.offsetTop, w = tx.offsetWidth, h = tx.offsetHeight;
      var bg = rgba(cs.backgroundColor), bw = parseFloat(cs.borderTopWidth) || 0;
      var rad = cs.borderTopLeftRadius.indexOf('%') > 0 ? Math.min(w, h) / 2 : parseFloat(cs.borderTopLeftRadius) || 0;
      if (bg) { roundRect(g, x, y, w, h, rad); g.fillStyle = bg; g.fill(); }
      var gi = cs.backgroundImage;
      if (gi && gi.indexOf('linear-gradient') === 0) {          // top-to-bottom fades over a photo
        var lg = g.createLinearGradient(0, y, 0, y + h), re = /(rgba?\([^)]*\))\s*([\d.]+)%/g, m, any = false;
        while ((m = re.exec(gi))) { lg.addColorStop(Math.min(1, parseFloat(m[2]) / 100), m[1]); any = true; }
        if (any) { roundRect(g, x, y, w, h, rad); g.fillStyle = lg; g.fill(); }
      }
      if (bw && cs.borderTopStyle !== 'none') { roundRect(g, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, rad - bw / 2)); g.strokeStyle = cs.borderTopColor; g.lineWidth = bw; g.stroke(); }
      var inn = tx.querySelector('.in');
      if (!withText || !inn || inn.classList.contains('empty')) return;
      if (tx.classList.contains('bul')) bullets(g, inn, ox, oy, s);
      drawText(g, inn, ox, oy, s);
    });
  }

  /* ------------------------------------------------------------ one page: what is text, what is picture */
  function plan(sheet) {
    var sr = sheet.getBoundingClientRect(), s = sr.width / W, ox = sr.left, oy = sr.top;
    var P = { sheet: sheet, s: s, ox: ox, oy: oy, runs: [], pic: new Set(), rects: [] };
    var add = function (el, pad) {
      var r = el.getBoundingClientRect(); pad = pad == null ? 1.5 : pad;
      var x0 = Math.max(0, (r.left - ox) / s - pad), y0 = Math.max(0, (r.top - oy) / s - pad), x1 = Math.min(W, (r.right - ox) / s + pad), y1 = Math.min(H, (r.bottom - oy) / s + pad);
      if (x1 - x0 > 0.5 && y1 - y0 > 0.5) P.rects.push([x0, y0, x1, y1]);
    };
    P.deco = sheet.querySelector('svg.deco');
    if (P.deco) Array.prototype.forEach.call(P.deco.children, function (c) { if (c.tagName !== 'defs') add(c, 2); });
    Array.prototype.forEach.call(sheet.querySelectorAll('.ph'), function (ph) { add(ph, 2); });
    Array.prototype.forEach.call(sheet.querySelectorAll('.tbw table'), function (t) {
      add(t);
      Array.prototype.forEach.call(t.querySelectorAll('td'), function (td) {
        if (!td.textContent.trim()) return;
        var r = runsOf(td, ox, oy, s);
        if (r) P.runs = P.runs.concat(r); else P.pic.add(td);
      });
    });
    Array.prototype.forEach.call(sheet.querySelectorAll('.tx'), function (tx) {
      var inn = tx.querySelector('.in'), has = inn && !inn.classList.contains('empty') && inn.textContent.trim(), r = null;
      if (has && !rotation(tx)) {
        r = runsOf(inn, ox, oy, s);
        if (r && tx.classList.contains('bul')) { var b = bulletRuns(inn, ox, oy, s); r = b ? r.concat(b) : null; }
      }
      if (has && !r) { P.pic.add(tx); add(tx, 3); }
      else if (r) P.runs = P.runs.concat(r);
      if (boxPaint(tx)) add(tx);
    });
    Array.prototype.forEach.call(sheet.querySelectorAll('.num, .dn'), function (num) {
      if (!num.textContent.trim()) return;
      var nr = runsOf(num, ox, oy, s);
      if (nr) P.runs = P.runs.concat(nr); else { P.pic.add(num); add(num, 3); }
    });
    // pictures that touch become one
    var again = true;
    while (again) {
      again = false;
      for (var i = 0; i < P.rects.length && !again; i++) for (var j = i + 1; j < P.rects.length; j++) {
        var a = P.rects[i], c = P.rects[j];
        if (a[0] <= c[2] && c[0] <= a[2] && a[1] <= c[3] && c[1] <= a[3]) {
          P.rects[i] = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[2]), Math.max(a[3], c[3])];
          P.rects.splice(j, 1); again = true; break;
        }
      }
    }
    return P;
  }
  /* what the design draws by itself on this page (cards, stars, lines), as one picture at the page's own grid */
  function decoImg(P, K) {
    var key = 'i' + Math.round(K * 100);
    P.di = P.di || {};
    if (!P.di[key]) {
      var c = P.deco.cloneNode(true);
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', Math.round(W * K)); c.setAttribute('height', Math.round(H * K)); c.removeAttribute('class');
      P.di[key] = new Promise(function (res, rej) {
        var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error('deco')); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      });
    }
    return P.di[key];
  }
  function artOf(sheet, std) {
    var bg = sheet.querySelector('img.bg');
    var full = bg.getAttribute('data-full') || bg.getAttribute('src'), small = bg.getAttribute('data-small') || full;
    return std ? { url: small, w: +bg.getAttribute('data-sw') || 0, h: +bg.getAttribute('data-sh') || 0, bytes: +bg.getAttribute('data-sb') || 0 }
      : { url: full, w: +bg.getAttribute('data-aw') || 0, h: +bg.getAttribute('data-ah') || 0, bytes: +bg.getAttribute('data-ab') || 0 };
  }
  /* the part [x0,y0,x1,y1] of a page (CSS px) as a picture on the artwork's own pixel grid: artwork, photos, fills, and the text that cannot be real text */
  function patch(P, rect, art, q) {
    var up = 1, sheet = P.sheet;
    if (art.w < 2000) P.pic.forEach(function (el) {          // lighter file: text that must be a picture still gets the fine grid
      var r = el.getBoundingClientRect(), x0 = (r.left - P.ox) / P.s, y0 = (r.top - P.oy) / P.s, x1 = (r.right - P.ox) / P.s, y1 = (r.bottom - P.oy) / P.s;
      if (x0 <= rect[2] && rect[0] <= x1 && y0 <= rect[3] && rect[1] <= y1) up = 2;
    });
    var K = art.w * up / W, KY = art.h * up / H, AW = art.w * up, AH = art.h * up;
    var px0 = Math.floor(rect[0] * K), py0 = Math.floor(rect[1] * KY), px1 = Math.min(AW, Math.ceil(rect[2] * K)), py1 = Math.min(AH, Math.ceil(rect[3] * KY));
    var c = document.createElement('canvas');
    c.width = Math.max(1, px1 - px0); c.height = Math.max(1, py1 - py0);
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    return loadImg(art.url).then(function (im) {
      g.imageSmoothingQuality = 'high'; g.drawImage(im, -px0, -py0, AW, AH);               // same pixels as the artwork under it
    }).catch(function () {}).then(function () {
      return P.deco ? decoImg(P, K).then(function (im) { g.drawImage(im, -px0, -py0, AW, AH); }) : null;
    }).then(function () {
      g.setTransform(K, 0, 0, KY, -px0, -py0);
      var chain = Promise.resolve();
      Array.prototype.forEach.call(sheet.querySelectorAll('.ph:not(.top)'), function (ph) { chain = chain.then(function () { return drawPhoto(g, ph); }); });
      return chain;
    }).then(function () {
      Array.prototype.forEach.call(sheet.querySelectorAll('.tbw table'), function (t) { drawTable(g, t, P.ox, P.oy, P.s, function (td) { return P.pic.has(td); }); });
      Array.prototype.forEach.call(sheet.querySelectorAll('.tx'), function (tx) { if (boxPaint(tx) || P.pic.has(tx)) drawBox(g, tx, sheet, P.s, P.pic.has(tx)); });
      Array.prototype.forEach.call(sheet.querySelectorAll('.num, .dn'), function (num) { if (P.pic.has(num)) drawText(g, num, P.ox, P.oy, P.s); });
      var tops = Promise.resolve();
      Array.prototype.forEach.call(sheet.querySelectorAll('.ph.top'), function (ph) { tops = tops.then(function () { return drawPhoto(g, ph); }); });
      return tops;
    }).then(function () {
      return new Promise(function (res, rej) {
        c.toBlob(function (b) {
          if (!b) { rej(new Error('canvas')); return; }
          var w = c.width, h = c.height;
          c.width = c.height = 1;       // give the memory back (phones)
          b.arrayBuffer().then(function (buf) { res({ jpg: new Uint8Array(buf), w: w, h: h, x: px0 / K, y: py0 / KY, cw: w / K, ch: h / KY }); }, rej);
        }, 'image/jpeg', q);
      });
    });
  }

  /* ------------------------------------------------------------ the PDF file */
  function deflate(u8) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(null);
    try {
      var cs = new CompressionStream('deflate'), w = cs.writable.getWriter();
      w.write(u8); w.close();
      return new Response(cs.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function Writer() {
    this.enc = new TextEncoder(); this.objs = [null];
  }
  Writer.prototype.alloc = function () { this.objs.push(null); return this.objs.length - 1; };
  Writer.prototype.set = function (id, dict, stream) { this.objs[id] = { d: dict, s: stream || null }; return id; };
  Writer.prototype.add = function (dict, stream) { return this.set(this.alloc(), dict, stream); };
  Writer.prototype.stream = function (dict, u8, squeeze) {      // a stream object, deflated when the browser can
    var self = this, id = this.alloc();
    return (squeeze ? deflate(u8) : Promise.resolve(null)).then(function (z) {
      if (z && z.length < u8.length) self.set(id, dict + ' /Filter /FlateDecode /Length ' + z.length, z);
      else self.set(id, dict + ' /Length ' + u8.length, u8);
      return id;
    });
  };
  Writer.prototype.blob = function (root, info) {
    var parts = [], pos = 0, offs = [], enc = this.enc;
    var put = function (x) { var u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); pos += u.length; };
    put('%PDF-1.5\n%\u00e2\u00e3\u00cf\u00d3\n');
    for (var i = 1; i < this.objs.length; i++) {
      var o = this.objs[i]; offs[i] = pos;
      put(i + ' 0 obj\n<< ' + o.d + ' >>\n');
      if (o.s) { put('stream\n'); put(o.s); put('\nendstream\n'); }
      put('endobj\n');
    }
    var xref = pos, n = this.objs.length, out = 'xref\n0 ' + n + '\n0000000000 65535 f \n';
    for (i = 1; i < n; i++) out += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    put(out + 'trailer\n<< /Size ' + n + ' /Root ' + root + ' 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  };
  function hex4(n) { return ('000' + n.toString(16)).slice(-4); }
  function num(v) { return (Math.round(v * 100) / 100).toString(); }
  function latin(str) { var u = new Uint8Array(str.length); for (var i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 255; return u; }
  function pdfFont(wr, F, used) {     // used: gid -> unicode char
    var k = 1000 / F.upm, gids = Object.keys(used).map(Number).sort(function (a, b) { return a - b; });
    var wArr = gids.map(function (g) { return g + ' [' + Math.round(F.adv[g] * k) + ']'; }).join(' ');
    var cmap = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
    for (var i = 0; i < gids.length; i += 100) {
      var part = gids.slice(i, i + 100);
      cmap += part.length + ' beginbfchar\n' + part.map(function (g) { return '<' + hex4(g) + '> <' + hex4(used[g].charCodeAt(0)) + '>'; }).join('\n') + '\nendbfchar\n';
    }
    cmap += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
    var file, tu;
    return wr.stream('/Length1 ' + F.bytes.length, F.bytes, true).then(function (id) { file = id; return wr.stream('', latin(cmap), true); }).then(function (id) {
      tu = id;
      var fd = wr.add('/Type /FontDescriptor /FontName /' + F.ps + ' /Flags ' + (F.ital ? 96 : 32) + ' /FontBBox [' + F.bbox.map(function (v) { return Math.round(v * k); }).join(' ') + '] /ItalicAngle ' + num(F.ital) +
        ' /Ascent ' + Math.round(F.asc * k) + ' /Descent ' + Math.round(F.desc * k) + ' /CapHeight ' + Math.round(F.cap * k) + ' /StemV ' + (/700/.test(F.key) ? 140 : 80) + ' /FontFile2 ' + file + ' 0 R');
      var cid = wr.add('/Type /Font /Subtype /CIDFontType2 /BaseFont /' + F.ps + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' + fd + ' 0 R /DW 1000 /W [' + wArr + '] /CIDToGIDMap /Identity');
      return wr.add('/Type /Font /Subtype /Type0 /BaseFont /' + F.ps + ' /Encoding /Identity-H /DescendantFonts [' + cid + ' 0 R] /ToUnicode ' + tu + ' 0 R');
    });
  }
  function jpegObj(wr, u8, w, h) {
    return wr.add('/Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + u8.length, u8);
  }
  function jpegSize(u8) {             // width and height from the file itself
    var i = 2;
    while (i < u8.length - 9) {
      if (u8[i] !== 0xff) { i++; continue; }
      var m = u8[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: u8[i + 5] * 256 + u8[i + 6], w: u8[i + 7] * 256 + u8[i + 8], n: u8[i + 9] };
      i += 2 + u8[i + 2] * 256 + u8[i + 3];
    }
    return null;
  }

  /* "best": the artwork as it is in the template (300 dots per inch on A4, 212 on A3), pictures of photos and tables on
     the same grid. "std": the light copy of the artwork (150 on A4), a file about a quarter of the size.
     The text is real text in both, so it is equally sharp. */
  function build(sheets, opts, progress) {
    var std = opts.quality === 'std', a3 = opts.size === 'A3', q = std ? 0.84 : 0.92;
    var PW = a3 ? 841.89 : 595.28, PH = a3 ? 1190.55 : 841.89, f = PW / W;
    var wr = new Writer(), catalog = wr.alloc(), pagesId = wr.alloc(), info = wr.alloc();
    var artIds = {}, fontUse = {}, fontRef = {}, fontN = 0, kids = [], pageJobs = [], i = 0;
    var esc = function (t) { return String(t).replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1'); };
    function artObj(art) {
      if (artIds[art.url]) return artIds[art.url];
      artIds[art.url] = loadBytes(art.url).then(function (u8) {
        var sz = jpegSize(u8);
        if (!sz || sz.n !== 3) throw new Error('art');
        art.w = sz.w; art.h = sz.h;
        return { id: jpegObj(wr, u8, sz.w, sz.h), w: sz.w, h: sz.h };
      }).catch(function () {
        // the file could not be read as it is (an old browser, a blocked request): draw it once and store that
        return loadImg(art.url).then(function (im) {
          var c = document.createElement('canvas'); c.width = art.w || im.naturalWidth; c.height = art.h || im.naturalHeight;
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (buf) { res({ id: jpegObj(wr, new Uint8Array(buf), c.width, c.height), w: c.width, h: c.height }); }); }, 'image/jpeg', 0.92); });
        });
      });
      return artIds[art.url];
    }
    function onePage(sheet) {
      var art = artOf(sheet, std), P = plan(sheet), body = '', xo = '', pid = wr.alloc(), n = 0;
      return artObj(art).then(function (a) {
        art.w = a.w; art.h = a.h;
        xo += '/A ' + a.id + ' 0 R ';
        body += 'q ' + num(PW) + ' 0 0 ' + num(PH) + ' 0 0 cm /A Do Q\n';
        var chain = Promise.resolve();
        P.rects.forEach(function (rect) {
          chain = chain.then(function () { return patch(P, rect, art, q); }).then(function (p) {
            var id = jpegObj(wr, p.jpg, p.w, p.h), nm = 'P' + (n++);
            xo += '/' + nm + ' ' + id + ' 0 R ';
            body += 'q ' + num(p.cw * f) + ' 0 0 ' + num(p.ch * f) + ' ' + num(p.x * f) + ' ' + num(PH - (p.y + p.ch) * f) + ' cm /' + nm + ' Do Q\n';
          });
        });
        return chain;
      }).then(function () {
        var last = '', fr = '';
        P.runs.forEach(function (r) {
          var key = r.F.key;
          if (!fontRef[key]) { fontRef[key] = { nm: 'F' + (++fontN), id: wr.alloc(), F: r.F }; fontUse[key] = {}; }
          for (var k = 0; k < r.g.length; k++) fontUse[key][r.g[k]] = r.u[k];
          var st = '/' + fontRef[key].nm + ' ' + num(r.px * f) + ' Tf ' + r.col.map(function (v) { return (Math.round(v * 1000) / 1000).toString(); }).join(' ') + ' rg ' + num(r.tc * f) + ' Tc ';
          if (fr.indexOf('/' + fontRef[key].nm + ' ') < 0) fr += '/' + fontRef[key].nm + ' ' + fontRef[key].id + ' 0 R ';
          body += 'BT ' + (st === last ? '' : st) + '1 0 0 1 ' + num(r.x * f) + ' ' + num(PH - r.y * f) + ' Tm <' + r.g.map(hex4).join('') + '> Tj ET\n';
          last = '';                   // each BT starts clean in some viewers: state is written again
        });
        return wr.stream('', latin(body), true).then(function (cid) {
          wr.set(pid, '/Type /Page /Parent ' + pagesId + ' 0 R /MediaBox [0 0 ' + num(PW) + ' ' + num(PH) + '] /Resources << /XObject << ' + xo + '>> /Font << ' + fr + '>> >> /Contents ' + cid + ' 0 R');
          kids.push(pid);
        });
      });
    }
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.all([ready, loadFonts(sheets)]).then(function step() {
      if (i >= sheets.length) return null;
      if (progress) progress(i + 1, sheets.length);
      return new Promise(function (r) { setTimeout(r, 0); }).then(function () { return onePage(sheets[i]); }).then(function () { i++; return step(); });
    }).then(function () {
      var jobs = Object.keys(fontRef).map(function (key) {
        return pdfFont(wr, fontRef[key].F, fontUse[key]).then(function (id) { wr.set(fontRef[key].id, wr.objs[id].d); });   // the page resources point at the reserved number
      });
      return Promise.all(jobs);
    }).then(function () {
      wr.set(catalog, '/Type /Catalog /Pages ' + pagesId + ' 0 R');
      wr.set(pagesId, '/Type /Pages /Count ' + kids.length + ' /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + ']');
      wr.set(info, '/Title (' + esc(opts.title || 'Teaching portfolio') + ') /Creator (Teacher\'s Compass portfolio maker)');
      return wr.blob(catalog, info);
    });
  }

  window.PF_PDF = {
    /* size of the file before it is made: the artwork of the page types in use, plus a few of the pictures drawn in both qualities */
    estimate: function (sheets, size) {
      var out = { std: 0, best: 0 }, chain = loadFonts(Array.prototype.slice.call(sheets));
      ['std', 'best'].forEach(function (ql) {
        var std = ql === 'std', seen = {}, area = 0, list = [];
        sheets.forEach(function (sh) {
          var art = artOf(sh, std);
          if (!seen[art.url]) { seen[art.url] = 1; out[ql] += art.bytes || (std ? 250000 : 1100000); }
          var P = plan(sh), K = (art.w || (std ? 1240 : 2481)) / W;
          P.rects.forEach(function (r) { var a = (r[2] - r[0]) * (r[3] - r[1]) * K * K; area += a; list.push({ P: P, r: r, art: art, a: a }); });
        });
        list.sort(function (a, b) { return b.a - a.a; });
        var pick = list.filter(function (_, k) { return k % Math.max(1, Math.floor(list.length / 4)) === 0; }).slice(0, 4), got = 0, px = 0;
        pick.forEach(function (it) {
          chain = chain.then(function () { if (!it.art.w) { it.art.w = std ? 1240 : 2481; it.art.h = std ? 1754 : 3509; } return patch(it.P, it.r, it.art, std ? 0.84 : 0.92); })
            .then(function (p) { got += p.jpg.length; px += p.w * p.h; }).catch(function () {});
        });
        chain = chain.then(function () { out[ql] += 350000 + (px ? area * got / px : 0); });
      });
      return chain.then(function () { return out; });
    },
    /* sheets: the .sheet elements in page order. Returns a Promise of a PDF Blob. */
    make: function (sheets, opts, progress) { return build(Array.prototype.slice.call(sheets), opts || {}, progress); }
  };
})();
