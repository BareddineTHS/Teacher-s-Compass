/* Portfolio maker · direct PDF download.
   Each page on screen is redrawn on a canvas exactly where the browser laid it out
   (decoration, photos in their frames, tables, every word of text), then the pictures of the
   pages are packed into one A4 PDF file. Nothing leaves the device. */
(function () {
  'use strict';
  var W = 210 * 96 / 25.4, H = 297 * 96 / 25.4;   // A4 in CSS px
  var imgCache = {};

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

  function rgba(c) { return c && c !== 'transparent' && !/rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(c) ? c : null; }

  function roundRect(g, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
    g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
    g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath();
  }

  var ascents = {};
  function ascent(g, font) {
    if (ascents[font] == null) {
      g.font = font;
      var m = g.measureText('Hg');
      ascents[font] = m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : m.actualBoundingBoxAscent * 1.25;
    }
    return ascents[font];
  }

  /* draw every word of root where the browser put it */
  function drawText(g, root, ox, oy, s, layer) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), node, range = document.createRange();
    var firstBase = null;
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
      var re = /[\u0590-\u08ff\ufb1d-\ufefc]+|[^\s\u0590-\u08ff\ufb1d-\ufefc]+/g, m;   // words; Arabic and Latin parts apart
      while ((m = re.exec(txt))) {
        var a = m.index, b = a + m[0].length, rects = null;
        var rtl = RTL.test(m[0]);
        if (!spaced || rtl) {
          range.setStart(node, a); range.setEnd(node, b);
          rects = range.getClientRects();
        }
        if (rects && (rects.length === 1 || (rtl && rects.length))) {
          var r = rects[0], y = (r.top - oy) / s + asc, word = upper ? m[0].toUpperCase() : m[0];
          g.fillText(word, (r.left - ox) / s, y);
          if (layer) layer.push({ t: word, x: (r.left - ox) / s, y: y, w: r.width / s, px: px });
          if (firstBase == null) firstBase = y;
        } else {
          var run = null;
          for (var i = a; i < b; i++) {     // letter-spaced text, or a word broken over two lines
            var ch = txt[i], j = i + 1;
            if (ch >= '\ud800' && ch <= '\udbff' && j < b) { ch += txt[j]; j++; }
            range.setStart(node, i); range.setEnd(node, j);
            var cr = range.getClientRects()[0];
            if (cr) {
              var cy = (cr.top - oy) / s + asc;
              var cx = (cr.left - ox) / s, cc = upper ? ch.toUpperCase() : ch;
              g.fillText(cc, cx, cy);
              if (firstBase == null) firstBase = cy;
              if (run && Math.abs(run.y - cy) < 0.5) { run.t += cc; run.w = cx + cr.width / s - run.x; }
              else { if (run && layer) layer.push(run); run = { t: cc, x: cx, y: cy, w: cr.width / s, px: px }; }
            }
            i = j - 1;
          }
          if (run && layer) layer.push(run);
        }
      }
    }
    return firstBase;
  }

  function bullets(g, inn, ox, oy, s) {
    Array.prototype.forEach.call(inn.querySelectorAll('p'), function (p) {
      if (!p.textContent.trim()) return;
      var bs = getComputedStyle(p, '::before'), c = bs.content;
      if (!c || c === 'none' || c === 'normal') return;
      c = c.replace(/^["']|["']$/g, '');
      var cs = getComputedStyle(p), px = parseFloat(cs.fontSize);
      var font = 'normal ' + cs.fontWeight + ' ' + px + 'px ' + cs.fontFamily;
      // baseline of the first line of this paragraph
      var tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), n, base = null, range = document.createRange();
      while ((n = tw.nextNode())) {
        var k = n.nodeValue.search(/\S/);
        if (k < 0) continue;
        range.setStart(n, k); range.setEnd(n, k + 1);
        var r = range.getClientRects()[0];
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
          g.imageSmoothingQuality = 'high';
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

  function drawTable(g, table, ox, oy, s, layer) {
    var cells = table.querySelectorAll('td');
    Array.prototype.forEach.call(cells, function (td) {
      var r = td.getBoundingClientRect(), cs = getComputedStyle(td);
      var x = (r.left - ox) / s, y = (r.top - oy) / s, w = r.width / s, h = r.height / s;
      var bg = rgba(cs.backgroundColor);
      if (bg) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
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
    });
    drawText(g, table, ox, oy, s, layer);
  }

  function drawBox(g, tx, sheet, s, layer) {
    if (rotation(tx)) layer = null;     // turned text is drawn, but left out of the selectable layer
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
      if (!inn || inn.classList.contains('empty')) return;
      if (tx.classList.contains('bul')) bullets(g, inn, ox, oy, s);
      drawText(g, inn, ox, oy, s, layer);
    });
  }

  function drawSheet(sheet, dpi, q) {
    var K = dpi / 96;
    var c = document.createElement('canvas');
    c.width = Math.round(W * K); c.height = Math.round(H * K);
    var g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    var bg = sheet.querySelector('img.bg');
    var chain = loadImg(bg.getAttribute('src')).then(function (im) { g.drawImage(im, 0, 0, W, H); }).catch(function () {});
    Array.prototype.forEach.call(sheet.querySelectorAll('.ph:not(.top)'), function (ph) { chain = chain.then(function () { return drawPhoto(g, ph); }); });
    return chain.then(function () {
      var sr = sheet.getBoundingClientRect(), s = sr.width / W;
      var layer = [];
      Array.prototype.forEach.call(sheet.querySelectorAll('.tbw table'), function (t) { drawTable(g, t, sr.left, sr.top, s, layer); });
      Array.prototype.forEach.call(sheet.querySelectorAll('.tx'), function (tx) { drawBox(g, tx, sheet, s, layer); });
      var num = sheet.querySelector('.num');
      if (num) drawText(g, num, sr.left, sr.top, s, layer);
      var tops = Promise.resolve();
      Array.prototype.forEach.call(sheet.querySelectorAll('.ph.top'), function (ph) { tops = tops.then(function () { return drawPhoto(g, ph); }); });
      return tops.then(function () { return layer; });
    }).then(function (layer) {
      return new Promise(function (res, rej) {
        c.toBlob(function (b) {
          if (!b) { rej(new Error('canvas')); return; }
          var w = c.width, h = c.height;
          c.width = c.height = 1;       // give the memory back (phones)
          b.arrayBuffer().then(function (buf) { res({ jpg: new Uint8Array(buf), w: w, h: h, text: layer }); }, rej);
        }, 'image/jpeg', q || 0.9);
      });
    });
  }

  /* widths of Helvetica (the invisible text layer is stretched to the real width of each word) */
  var HV = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,
    667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,
    556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var WIN = { '\u2018': 145, '\u2019': 146, '\u201c': 147, '\u201d': 148, '\u2022': 149, '\u2013': 150, '\u2014': 151, '\u2026': 133, '\u20ac': 128, '\u0153': 156, '\u0152': 140 };
  function winAnsi(str) {
    var out = '', w = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i), ch = str[i];
      if (WIN[ch]) c = WIN[ch];
      else if (c < 32 || (c > 126 && c < 160) || c > 255) return null;    // not a Latin word (Arabic...): shown, not selectable
      w += c <= 126 ? HV[c - 32] : 556;
      out += (c === 40 || c === 41 || c === 92 ? '\\' : '') + String.fromCharCode(c);
    }
    return { s: out, w: w };
  }

  /* a small PDF: one full-page picture per page */
  function pdf(pages, title, a3) {
    var enc = new TextEncoder(), parts = [], offs = [], pos = 0;
    var put = function (x) { var u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); pos += u.length; };
    var obj = function (n, body) { offs[n] = pos; put(n + ' 0 obj\n'); body(); put('\nendobj\n'); };
    var esc = function (t) { return String(t).replace(/[^\x20-\x7e]/g, '?').replace(/([\\()])/g, '\\$1'); };
    var N = pages.length, PW = a3 ? 841.89 : 595.28, PH = a3 ? 1190.55 : 841.89;
    put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    obj(1, function () { put('<< /Type /Catalog /Pages 2 0 R >>'); });
    var kids = []; for (var i = 0; i < N; i++) kids.push((5 + i * 3) + ' 0 R');
    obj(2, function () { put('<< /Type /Pages /Count ' + N + ' /Kids [' + kids.join(' ') + '] >>'); });
    obj(3, function () { put('<< /Title (' + esc(title) + ') /Creator (Teacher\'s Compass portfolio maker) >>'); });
    obj(4, function () { put('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); });
    var f = PW / W;
    pages.forEach(function (p, i) {
      var a = 5 + i * 3, stream = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q\n';
      // the same words again, invisible, so that the text can be selected, searched and copied
      (p.text || []).forEach(function (t) {
        var e = winAnsi(t.t);
        if (!e || !t.w) return;
        var size = t.px * f, nat = e.w * size / 1000;
        stream += 'BT 3 Tr /F1 ' + size.toFixed(2) + ' Tf ' + (100 * t.w * f / nat).toFixed(1) + ' Tz 1 0 0 1 ' + (t.x * f).toFixed(2) + ' ' + (PH - t.y * f).toFixed(2) + ' Tm (' + e.s + ') Tj ET\n';
      });
      var bytes = new Uint8Array(stream.length);
      for (var q = 0; q < stream.length; q++) bytes[q] = stream.charCodeAt(q) & 255;
      obj(a, function () { put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (a + 2) + ' 0 R >> /Font << /F1 4 0 R >> >> /Contents ' + (a + 1) + ' 0 R >>'); });
      obj(a + 1, function () { put('<< /Length ' + bytes.length + ' >>\nstream\n'); put(bytes); put('endstream'); });
      obj(a + 2, function () {
        put('<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n');
        put(p.jpg); put('\nendstream');
      });
    });
    var total = 5 + N * 3, xref = pos, out = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var n = 1; n < total; n++) out += ('0000000000' + offs[n]).slice(-10) + ' 00000 n \n';
    put(out + 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }

  /* "best": 200 dots per inch on A4 paper (170 on small devices). "std": 144, a file about a third of the size.
     The canvas is measured on the A4 layout and A3 paper is 1.414 times larger. */
  function mode(opts, small, a3) {
    var std = opts.quality === 'std';
    var dpi = opts.dpi || (std ? (a3 ? 104 : 144) : a3 ? (small ? 115 : 150) : (small ? 170 : 200));
    if (a3) dpi = dpi * Math.SQRT2;
    return { dpi: dpi, q: std ? 0.8 : 0.9 };
  }
  window.PF_PDF = {
    /* size of the file before it is made: a few pages are drawn in both qualities and the rest is estimated */
    estimate: function (sheets, size) {
      var small = Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
      var a3 = size === 'A3', n = sheets.length, pick = [], out = { std: 0, best: 0 };
      for (var k = 0; k < Math.min(4, n); k++) pick.push(sheets[Math.floor((k + 0.5) * n / Math.min(4, n))]);
      var chain = Promise.resolve();
      ['std', 'best'].forEach(function (ql) {
        var m = mode({ quality: ql }, small, a3);
        pick.forEach(function (sh) {
          chain = chain.then(function () { return drawSheet(sh, m.dpi, m.q); }).then(function (p) { out[ql] += p.jpg.length * n / pick.length; });
        });
      });
      return chain.then(function () { return out; });
    },
    /* sheets: the .sheet elements in page order. Returns a Promise of a PDF Blob. */
    make: function (sheets, opts, progress) {
      opts = opts || {};
      var small = Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
      var a3 = opts.size === 'A3';
      // dots per inch on the paper. The canvas is measured on the A4 layout and A3 is 1.414 times larger.
      var m = mode(opts, small, a3), dpi = m.dpi, q = m.q;
      var out = [], i = 0;
      var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      return fonts.then(function step() {
        if (i >= sheets.length) return pdf(out, opts.title || 'Teaching portfolio', a3);
        if (progress) progress(i + 1, sheets.length);
        return new Promise(function (r) { setTimeout(r, 0); })
          .then(function () { return drawSheet(sheets[i], dpi, q); })
          .then(function (p) { out.push(p); i++; return step(); });
      });
    }
  };
})();
