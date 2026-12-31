/* Portfolio maker · Teacher's Compass
   Everything happens in the visitor's browser: the text and the photos are kept in the
   browser's own storage (IndexedDB) and are never sent anywhere.
   A design is a folder designs/<key>/ made by tools/export_design.py from a PowerPoint template. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var PX_MM = 96 / 25.4;
  var INDEX = window.PF_INDEX || [];
  var BASE = 'designs/';
  var FILES = window.PF_FILES || null;   // single-file copy: every design file is inside the page
  function asset(path) { return FILES && FILES[path] ? FILES[path] : BASE + path; }
  var FIELDS = [
    ['name', 'Full name', 'text', 'name'],
    ['role', 'Subject and level', 'text', 'organization-title'],
    ['school', 'School', 'text', 'organization'],
    ['directorate', 'Provincial directorate', 'text', 'off'],
    ['academy', 'Regional academy', 'text', 'off'],
    ['year', 'School year', 'text', 'off'],
    ['email', 'Email', 'email', 'email'],
    ['phone', 'Phone', 'tel', 'tel'],
    ['city', 'City', 'text', 'address-level2']
  ];

  var FRAMED = false;
  try { FRAMED = window.self !== window.top; } catch (e) { FRAMED = true; }
  var designs = {};      // key -> design data
  var state = null;      // the teacher's portfolio
  var urls = {};         // image key -> object URL
  var sel = null;        // selected photo frame {pg, id, el}
  var lastCell = null;   // last table cell that had the cursor
  var saveT = 0;

  function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs || {}) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
    return e;
  }

  /* ------------------------------------------------------------------ storage (this device only) */
  var DB = {
    db: null, mem: {},
    open: function () {
      var self = this;
      return new Promise(function (res) {
        try {
          var r = indexedDB.open('tc-portfolio', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
          r.onsuccess = function () { self.db = r.result; res(); };
          r.onerror = r.onblocked = function () { res(); };
        } catch (e) { res(); }
      });
    },
    _rq: function (mode, fn) {
      var self = this;
      return new Promise(function (res) {
        try {
          var tx = self.db.transaction('kv', mode), rq = fn(tx.objectStore('kv'));
          rq.onsuccess = function () { res(rq.result); };
          rq.onerror = function () { res(undefined); };
        } catch (e) { res(undefined); }
      });
    },
    get: function (k) { return this.db ? this._rq('readonly', function (s) { return s.get(k); }) : Promise.resolve(this.mem[k]); },
    set: function (k, v) { if (!this.db) { this.mem[k] = v; return Promise.resolve(); } return this._rq('readwrite', function (s) { return s.put(v, k); }); },
    del: function (k) { if (!this.db) { delete this.mem[k]; return Promise.resolve(); } return this._rq('readwrite', function (s) { return s.delete(k); }); }
  };
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      DB.set('state', JSON.stringify(state)).then(function () {
        var t = new Date();
        $('#saved').textContent = (DB.db ? 'Saved on this device at ' : 'Kept while this page stays open (this browser does not allow saving), ') +
          ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
      });
    }, 500);
  }

  /* ------------------------------------------------------------------ safe HTML (also for backup files) */
  var OK_TAGS = { P: 1, SPAN: 1, BR: 1, DIV: 1, B: 1, I: 1, U: 1, STRONG: 1, EM: 1, TABLE: 1, COLGROUP: 1, COL: 1, TBODY: 1, TR: 1, TD: 1 };
  var DROP_TAGS = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, LINK: 1, META: 1, SVG: 1, MATH: 1, TEMPLATE: 1, NOSCRIPT: 1 };
  function clean(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html || '');
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 8) { n.remove(); return; }
        if (n.nodeType !== 1) return;
        var tag = n.tagName.toUpperCase();
        if (DROP_TAGS[tag]) { n.remove(); return; }
        walk(n);
        if (!OK_TAGS[tag]) { while (n.firstChild) node.insertBefore(n.firstChild, n); n.remove(); return; }
        Array.prototype.slice.call(n.attributes).forEach(function (a) {
          var nm = a.name.toLowerCase();
          if (nm === 'style') { if (/url\s*\(|expression|@import|javascript:|behavior|position\s*:\s*fixed/i.test(a.value)) n.removeAttribute(a.name); }
          else if (nm !== 'data-f' && nm !== 'data-d') n.removeAttribute(a.name);
        });
      });
    })(t.content);
    return t.innerHTML;
  }

  /* ------------------------------------------------------------------ designs */
  window.PF_DESIGN = function (d) { designs[d.key] = d; };
  function loadDesign(key) {
    if (designs[key]) return Promise.resolve(designs[key]);
    return new Promise(function (res, rej) {
      var s = h('script', { src: BASE + key + '/data.js' });
      s.onload = function () { designs[key] ? res(designs[key]) : rej(new Error('design')); };
      s.onerror = function () { rej(new Error('design')); };
      document.head.appendChild(s);
    });
  }
  function D() { return designs[state.design]; }
  function layoutOf(pg, d) {
    d = d || D();
    for (var i = 0; i < d.layouts.length; i++) if (d.layouts[i].name === pg.ln) return i;
    return d.pages[pg.sp] ? d.pages[pg.sp].l : d.layouts.length - 1;
  }
  function pageFromSample(d, i) {
    var p = d.pages[i], t = {};
    for (var k in p.t) t[k] = p.t[k];
    return { id: uid(), sp: i, ln: d.layouts[p.l].name, t: t, tb: p.tb.slice(), im: {} };
  }
  function newState(d) {
    return { v: 1, design: d.key, info: {}, me: null, pages: d.pages.map(function (_, i) { return pageFromSample(d, i); }) };
  }

  /* change the design, keep the teacher's words and photos */
  function styleList(html) { var out = []; String(html || '').replace(/style="([^"]*)"/g, function (_, s) { out.push(s); }); return out; }
  function restyle(html, from, to) {
    var a = styleList(from), b = styleList(to), map = {};
    if (!a.length || a.length !== b.length) return html;
    a.forEach(function (s, i) { map[s] = b[i]; });
    return String(html).replace(/style="([^"]*)"/g, function (m, s) { return map[s] != null ? 'style="' + map[s] + '"' : m; });
  }
  function splitParas(html) { var m = String(html || '').match(/<p[\s>][\s\S]*?<\/p>/g); return m || []; }
  function cellTexts(html) {
    var t = document.createElement('template'); t.innerHTML = html;
    return $$('tr', t.content).map(function (tr) { return $$('td', tr).map(function (td) { return td.innerHTML; }); });
  }
  function moveTable(oldHtml, oldSample, newSample) {
    // same grid of columns: keep the teacher's cell texts inside the new design's table
    var o = cellTexts(oldHtml), os = cellTexts(oldSample || ''), n = document.createElement('template');
    n.innerHTML = newSample;
    var rows = $$('tr', n.content);
    if (!rows.length || !o.length || $$('td', rows[0]).length !== o[0].length) return newSample;
    var body = rows[0].parentNode;
    while (rows.length < o.length) { var c = rows[rows.length - 1].cloneNode(true); body.appendChild(c); rows.push(c); }
    while (rows.length > o.length && rows.length > 2) { rows.pop().remove(); }
    rows.forEach(function (tr, r) {
      $$('td', tr).forEach(function (td, c) {
        if (!o[r] || o[r][c] == null) return;
        var same = os[r] && os[r][c] === o[r][c];
        if (same && r < cellTexts(newSample).length) return;        // untouched sample cell: take the new sample
        var tmp = document.createElement('div'); tmp.innerHTML = o[r][c];
        var lines = [];
        Array.prototype.slice.call(tmp.childNodes).forEach(function (x) { lines.push(x.textContent); });
        var sub = td.querySelector('div');
        var subStyle = sub ? sub.getAttribute('style') : '';
        td.textContent = '';
        var first = true;
        Array.prototype.slice.call(tmp.childNodes).forEach(function (x) {
          if (x.nodeType === 1 && x.tagName === 'DIV') { td.appendChild(h('div', { style: subStyle }, [x.textContent])); }
          else if (x.nodeType === 1 && x.tagName === 'BR') { td.appendChild(h('br')); }
          else { td.appendChild(x.cloneNode(true)); }
          first = false;
        });
      });
    });
    return n.innerHTML;
  }
  function switchDesign(nd) {
    var od = D();
    state.pages.forEach(function (pg) {
      var os = od.pages[pg.sp], ns = nd.pages[pg.sp];
      if (!ns || nd.layouts[ns.l].name !== pg.ln) {
        ns = nd.pages.filter(function (p) { return nd.layouts[p.l].name === pg.ln; })[0] || nd.pages[nd.pages.length - 1];
      }
      var lay = nd.layouts[ns.l];
      pg.ln = lay.name;
      var has = {}; lay.text.forEach(function (b) { has[b.id] = 1; });
      var t = {};
      // two-column designs keep their text in boxes 12 and 22, one-column designs in 12 only
      if (pg.t['22'] != null && !has['22']) { pg.t['12'] = (pg.t['12'] || '') + pg.t['22']; delete pg.t['22']; if (os) os = { t: Object.assign({}, os.t, { '12': (os.t['12'] || '') + (os.t['22'] || '') }), tb: os.tb }; }
      if (has['22'] && pg.t['22'] == null && pg.t['12'] != null) {
        var ps = splitParas(pg.t['12']), half = Math.ceil(ps.length / 2);
        if (ps.length > 1) { pg.t['12'] = ps.slice(0, half).join(''); pg.t['22'] = ps.slice(half).join(''); }
        if (os && os.t['12'] != null) { var q = splitParas(os.t['12']), hq = Math.ceil(q.length / 2); os = { t: Object.assign({}, os.t, { '12': q.slice(0, hq).join(''), '22': q.slice(hq).join('') }), tb: os.tb }; }
      }
      lay.text.forEach(function (b) {
        var mine = pg.t[b.id], was = os ? os.t[b.id] : null, now = ns.t[b.id];
        if (mine == null || mine === was) t[b.id] = now != null ? now : (mine || '');
        else t[b.id] = restyle(mine, was, now);
      });
      pg.t = t;
      pg.tb = ns.tb.map(function (tb, i) { return pg.tb[i] ? moveTable(pg.tb[i], os && os.tb[i], tb) : tb; });
    });
    state.design = nd.key;
  }

  /* ------------------------------------------------------------------ photos */
  function loadUrls() {
    var keys = {};
    if (state.me) keys[state.me.k] = 1;
    state.pages.forEach(function (p) { for (var i in p.im) if (p.im[i] && p.im[i].k) keys[p.im[i].k] = 1; });
    return Promise.all(Object.keys(keys).map(function (k) {
      if (urls[k]) return null;
      return DB.get('img:' + k).then(function (b) { if (b) urls[k] = URL.createObjectURL(b); });
    }));
  }
  function readImage(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res({ im: im, u: u }); };
      im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('image')); };
      im.src = u;
    });
  }
  function storeImage(file, kind) {
    return readImage(file).then(function (r) {
      var max = kind === 'doc' ? 2600 : 2000, w = r.im.naturalWidth, hh = r.im.naturalHeight;
      var k = Math.min(1, max / Math.max(w, hh));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(hh * k);
      var g = c.getContext('2d');
      var png = kind === 'logo' && /png|svg|webp|gif/.test(file.type);
      if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(r.im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(r.u);
      return new Promise(function (res) { c.toBlob(function (b) { res({ b: b, w: c.width, h: c.height }); }, png ? 'image/png' : 'image/jpeg', 0.9); });
    }).then(function (o) {
      var key = uid();
      urls[key] = URL.createObjectURL(o.b);
      return DB.set('img:' + key, o.b).then(function () { return { k: key, w: o.w, h: o.h }; });
    });
  }
  function geomPath(b) {
    var w = b.w, hh = b.h, m = Math.min(w, hh), g = b.geom, r;
    if (g === 'ellipse') return 'M0 ' + hh / 2 + 'A' + w / 2 + ' ' + hh / 2 + ' 0 1 1 ' + w + ' ' + hh / 2 + 'A' + w / 2 + ' ' + hh / 2 + ' 0 1 1 0 ' + hh / 2 + 'Z';
    if (g === 'roundRect') {
      r = (b.adj == null ? 0.16667 : b.adj) * m;
      return 'M' + r + ' 0H' + (w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + w + ' ' + r + 'V' + (hh - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - r) + ' ' + hh + 'H' + r + 'A' + r + ' ' + r + ' 0 0 1 0 ' + (hh - r) + 'V' + r + 'A' + r + ' ' + r + ' 0 0 1 ' + r + ' 0Z';
    }
    if (g === 'octagon') { r = (b.adj == null ? 0.29289 : b.adj) * m; return 'M' + r + ' 0H' + (w - r) + 'L' + w + ' ' + r + 'V' + (hh - r) + 'L' + (w - r) + ' ' + hh + 'H' + r + 'L0 ' + (hh - r) + 'V' + r + 'Z'; }
    if (g === 'diamond') return 'M' + w / 2 + ' 0L' + w + ' ' + hh / 2 + 'L' + w / 2 + ' ' + hh + 'L0 ' + hh / 2 + 'Z';
    if (g === 'triangle') return 'M' + w / 2 + ' 0L' + w + ' ' + hh + 'H0Z';
    if (g === 'hexagon') { r = (b.adj == null ? 0.25 : b.adj) * m; return 'M' + r + ' 0H' + (w - r) + 'L' + w + ' ' + hh / 2 + 'L' + (w - r) + ' ' + hh + 'H' + r + 'L0 ' + hh / 2 + 'Z'; }
    return 'M0 0H' + w + 'V' + hh + 'H0Z';
  }
  /* which picture does this frame show? */
  function shown(pg, b) {
    var own = pg.im[b.id] || {};
    var view = { x: own.x == null ? 50 : own.x, y: own.y == null ? (b.kind === 'me' ? 30 : 50) : own.y, z: own.z || 1, fit: own.fit };
    if (b.kind === 'me') {
      if (!state.me) return null;
      view.k = state.me.k; view.w = state.me.w; view.h = state.me.h; view.src = urls[state.me.k];
      return view.src ? view : null;
    }
    if (own.k) { view.k = own.k; view.w = own.w; view.h = own.h; view.src = urls[own.k]; return view.src ? view : null; }
    var smp = D().pages[pg.sp];
    if (!own.off && smp && smp.im[b.id] && D().layouts[smp.l].name === pg.ln) {
      view.src = asset(D().key + '/' + smp.im[b.id]); view.fit = 1; view.dflt = 1; return view;
    }
    return null;
  }
  function place(imgEl, b, v) {
    var iw = v.w || imgEl._nw || b.w, ih = v.h || imgEl._nh || b.h;
    var contain = v.fit || b.kind === 'logo';
    var s = (contain ? Math.min(b.w / iw, b.h / ih) : Math.max(b.w / iw, b.h / ih)) * (v.z || 1);
    var W = iw * s, H = ih * s;
    imgEl.setAttribute('width', W); imgEl.setAttribute('height', H);
    imgEl.setAttribute('x', (b.w - W) * v.x / 100); imgEl.setAttribute('y', (b.h - H) * v.y / 100);
    imgEl._W = W; imgEl._H = H;
  }
  function picEl(pg, b) {
    var el = h('div', { 'class': 'ph', 'data-b': b.id, style: 'left:' + b.x + 'mm;top:' + b.y + 'mm;width:' + b.w + 'mm;height:' + b.h + 'mm;' + (b.rot ? 'transform:rotate(' + b.rot + 'deg);' : '') });
    var s = svg('svg', { viewBox: '0 0 ' + b.w + ' ' + b.h, preserveAspectRatio: 'none' });
    var d = geomPath(b), cid = 'c' + pg.id + '_' + b.id;
    var cp = svg('clipPath', { id: cid }); cp.appendChild(svg('path', { d: d }));
    var defs = svg('defs'); defs.appendChild(cp); s.appendChild(defs);
    var v = shown(pg, b);
    if (!v || !v.dflt) s.appendChild(svg('path', { d: d, fill: b.tint }));
    if (v) {
      var im = svg('image', { 'clip-path': 'url(#' + cid + ')', preserveAspectRatio: 'none' });
      im.setAttribute('href', v.src);
      if (v.dflt) {   // picture that comes with the design (the logo): size read when it loads
        var probe = new Image();
        probe.onload = function () { im._nw = probe.naturalWidth; im._nh = probe.naturalHeight; place(im, b, v); };
        probe.src = v.src;
      }
      place(im, b, v);
      s.appendChild(im);
    }
    if (b.line) s.appendChild(svg('path', { d: d, fill: 'none', stroke: b.line[0], 'stroke-width': b.line[1] * 0.3528 }));
    el.appendChild(s);
    if (!v) {
      el.classList.add('none');
      var words = b.kind === 'doc' ? 'Add a photo or scan of your document' : b.kind === 'logo' ? 'Add a logo' : b.kind === 'me' ? 'Add your photo' : 'Add a photo';
      el.appendChild(h('div', { 'class': 'hint', style: 'color:' + b.ink }, [h('i', {}, ['+']), words]));
    }
    return el;
  }

  /* ------------------------------------------------------------------ pages */
  function textEl(pg, b) {
    var st = 'left:' + b.x + 'mm;top:' + b.y + 'mm;width:' + b.w + 'mm;height:' + b.h + 'mm;--fs:' + b.size + 'pt;--aft:' + b.aft + 'em;' +
      (b.rot ? 'transform:rotate(' + b.rot + 'deg);' : '') + (b.cols ? '--cols:' + b.cols + ';' : '') +
      (b.bullet ? "--bc:'" + b.bullet[0] + "';--bcol:" + (b.bullet[1] || 'inherit') + ';--bi:' + b.bullet[2] + 'em;' : '') + b.css;
    var el = h('div', { 'class': 'tx' + (b.cols ? ' cols' : '') + (b.bullet ? ' bul' : ''), style: st });
    var inn = h('div', { 'class': 'in', contenteditable: 'true', 'data-b': b.id, 'data-ph': b.prompt, spellcheck: 'true' });
    inn.innerHTML = clean(pg.t[b.id] || '');
    el._b = b;
    el.appendChild(inn);
    markEmpty(inn);
    return el;
  }
  function markEmpty(inn) { inn.classList.toggle('empty', !inn.textContent.replace(/\u200b/g, '').trim()); }
  function applyInfo(root) {
    $$('[data-f]', root).forEach(function (sp) {
      if (!sp.hasAttribute('data-d')) sp.setAttribute('data-d', sp.textContent);
      var v = state.info[sp.getAttribute('data-f')];
      var want = v || sp.getAttribute('data-d');
      if (sp.textContent !== want) sp.textContent = want;
    });
  }
  function fit(el) {
    var b = el._b, inn = el.firstChild, k = 1;
    el.style.setProperty('--k', 1);
    if (!b) return true;
    var over = function () { return b.cols ? inn.scrollWidth > inn.clientWidth + 1 : inn.offsetHeight > el.clientHeight + 1; };
    while (over() && k > 0.5) { k -= 0.03; el.style.setProperty('--k', k.toFixed(2)); }
    return !over();
  }
  function fitSheet(sheet) {
    var ok = true;
    $$('.tx', sheet).forEach(function (el) { if (!fit(el)) ok = false; });
    $$('.tbw table', sheet).forEach(function (t) { if (t.offsetTop + t.offsetHeight > sheet.clientHeight - 6 * PX_MM) ok = false; });
    sheet.classList.toggle('over', !ok);
  }
  function fitAll() { $$('.sheet').forEach(fitSheet); }

  function sheetEl(pg, n) {
    var d = D(), li = layoutOf(pg), lay = d.layouts[li];
    var sheet = h('div', { 'class': 'sheet' });
    sheet.appendChild(h('img', { 'class': 'bg', src: asset(d.key + '/bg-' + li + '.svg'), alt: '', draggable: 'false' }));
    lay.pics.forEach(function (b) { sheet.appendChild(picEl(pg, b)); });
    pg.tb.forEach(function (tb, i) {
      var w = h('div', { 'class': 'tbw', 'data-i': i });
      w.innerHTML = clean(tb);
      $$('td', w).forEach(function (td) { td.setAttribute('contenteditable', 'true'); });
      sheet.appendChild(w);
    });
    lay.text.forEach(function (b) { sheet.appendChild(textEl(pg, b)); });
    if (lay.num) {
      var nb = lay.num;
      sheet.appendChild(h('div', { 'class': 'num', style: 'left:' + nb.x + 'mm;top:' + nb.y + 'mm;width:' + nb.w + 'mm;height:' + nb.h + 'mm;' + nb.css }, [String(n + 1)]));
    }
    sheet.appendChild(h('div', { 'class': 'warn' }, ['Too much text on this page: shorten it a little']));
    applyInfo(sheet);
    return sheet;
  }
  function pageTitle(pg) {
    var t = document.createElement('div'); t.innerHTML = clean(pg.t.title || '');
    var s = t.textContent.trim();
    return s || pg.ln;
  }
  function pageEl(pg, n) {
    var sec = h('section', { 'class': 'pg', 'data-id': pg.id });
    var bar = h('div', { 'class': 'pg-bar' }, [
      h('span', { 'class': 'nm' }, [(n + 1) + ' · ' + pageTitle(pg)]),
      h('button', { type: 'button', 'data-pact': 'up', title: 'Move this page up', 'aria-label': 'Move this page up' }, ['↑']),
      h('button', { type: 'button', 'data-pact': 'down', title: 'Move this page down', 'aria-label': 'Move this page down' }, ['↓']),
      h('button', { type: 'button', 'data-pact': 'dup', title: 'Make a copy of this page' }, ['Copy']),
      h('button', { type: 'button', 'data-pact': 'del', title: 'Delete this page' }, ['Delete'])
    ]);
    if (n === 0) bar.children[1].disabled = true;
    if (n === state.pages.length - 1) bar.children[2].disabled = true;
    var wrap = h('div', { 'class': 'sheet-wrap' }, [sheetEl(pg, n)]);
    sec.appendChild(bar); sec.appendChild(wrap);
    sec.appendChild(h('button', { type: 'button', 'class': 'add-here', 'data-pact': 'add' }, ['+ Add a page here']));
    return sec;
  }
  function render(keepScroll) {
    var y = window.scrollY, box = $('#pages');
    box.textContent = '';
    state.pages.forEach(function (pg, i) { box.appendChild(pageEl(pg, i)); });
    setSel(null);
    fitSoon();
    if (keepScroll) window.scrollTo(0, y);
  }
  function rerenderPage(pg) {
    var i = state.pages.indexOf(pg), old = $('.pg[data-id="' + pg.id + '"]');
    if (!old) return;
    var wrap = $('.sheet-wrap', old);
    wrap.replaceChild(sheetEl(pg, i), wrap.firstChild);
    fitSheet(wrap.firstChild);
  }
  function fitSoon() {
    requestAnimationFrame(fitAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { requestAnimationFrame(fitAll); });
  }
  function pgOf(node) { var s = node.closest('.pg'); if (!s) return null; var id = s.getAttribute('data-id'); return state.pages.filter(function (p) { return p.id === id; })[0]; }
  function scale() {
    var w = Math.min(document.documentElement.clientWidth - 16, 900);
    document.documentElement.style.setProperty('--s', Math.min(1.1, w / (210 * PX_MM)).toFixed(4));
  }
  function curScale() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1; }

  /* ------------------------------------------------------------------ typing */
  function collect(node) {
    var pg = pgOf(node); if (!pg) return;
    var inn = node.closest('.in');
    if (inn) {
      pg.t[inn.getAttribute('data-b')] = clean(inn.innerHTML);
      markEmpty(inn);
      fitSheet(inn.closest('.sheet'));
      if (inn.getAttribute('data-b') === 'title') { var nm = $('.pg[data-id="' + pg.id + '"] .nm'); if (nm) nm.textContent = (state.pages.indexOf(pg) + 1) + ' · ' + pageTitle(pg); }
    }
    var tbw = node.closest('.tbw');
    if (tbw) {
      var c = tbw.cloneNode(true);
      $$('td', c).forEach(function (td) { td.removeAttribute('contenteditable'); });
      pg.tb[+tbw.getAttribute('data-i')] = clean(c.innerHTML);
      fitSheet(tbw.closest('.sheet'));
    }
    save();
  }
  function fieldSync(node) {
    // typing inside a name / school / ... word on a page updates it everywhere
    var s = window.getSelection();
    var n = s && s.anchorNode ? (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode) : null;
    var sp = n && n.closest ? n.closest('[data-f]') : null;
    if (!sp || !node.contains(sp)) return;
    var f = sp.getAttribute('data-f'), v = sp.textContent;
    if (v === sp.getAttribute('data-d')) v = '';
    if ((state.info[f] || '') === v) return;
    state.info[f] = v;
    var inp = $('#infoForm [name="' + f + '"]'); if (inp) inp.value = v;
    $$('.sheet').forEach(function (sh) {
      var touched = false;
      $$('[data-f="' + f + '"]', sh).forEach(function (o) { if (o !== sp) { var want = v || o.getAttribute('data-d'); if (o.textContent !== want) { o.textContent = want; touched = true; } } });
      if (touched) storeSheet(sh);
    });
  }
  function storeSheet(sh) {
    var pg = pgOf(sh); if (!pg) return;
    $$('.in', sh).forEach(function (inn) { pg.t[inn.getAttribute('data-b')] = clean(inn.innerHTML); });
    $$('.tbw', sh).forEach(function (tbw) {
      var c = tbw.cloneNode(true);
      $$('td', c).forEach(function (td) { td.removeAttribute('contenteditable'); });
      pg.tb[+tbw.getAttribute('data-i')] = clean(c.innerHTML);
    });
    fitSheet(sh);
  }
  function setInfo(f, v) {
    state.info[f] = v;
    $$('.sheet').forEach(function (sh) {
      if (!$('[data-f="' + f + '"]', sh)) return;
      applyInfo(sh); storeSheet(sh);
    });
    save();
  }

  /* ------------------------------------------------------------------ context bar */
  function setSel(s) {
    if (sel && sel.el) sel.el.classList.remove('sel');
    sel = s;
    if (sel) sel.el.classList.add('sel');
    ctx();
  }
  function ctx() {
    var bar = $('#ctx');
    bar.textContent = '';
    var a = document.activeElement;
    if (sel) {
      var b = sel.b, v = shown(sel.pg, b);
      bar.appendChild(h('b', {}, [b.kind === 'doc' ? 'Document' : b.kind === 'logo' ? 'Logo' : 'Photo']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'change' }, [v && !v.dflt ? 'Change' : 'Choose a picture']));
      if (v && !v.dflt) {
        var rng = h('input', { type: 'range', min: '1', max: '3', step: '0.02', value: String(v.z || 1), 'aria-label': 'Zoom' });
        rng.addEventListener('input', function () { view(sel.pg, b).z = +rng.value; redrawSel(); save(); });
        bar.appendChild(h('label', {}, ['Zoom', rng]));
        var fb = h('button', { type: 'button', 'data-cact': 'fit', 'class': v.fit ? 'on' : '' }, ['Show whole picture']);
        bar.appendChild(fb);
        bar.appendChild(h('span', { 'class': 'muted' }, ['Drag the picture to move it.']));
      }
      if (v) bar.appendChild(h('button', { type: 'button', 'data-cact': 'remove' }, ['Remove']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'done', 'class': 'end' }, ['Done']));
      bar.hidden = false;
    } else if (a && a.closest && a.closest('.tbw')) {
      bar.appendChild(h('b', {}, ['Table']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'row+' }, ['+ Add a row']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'row-' }, ['− Remove this row']));
      bar.hidden = false;
    } else if (a && a.classList && a.classList.contains('in')) {
      bar.appendChild(h('b', {}, ['Text']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'bold', style: 'font-weight:700' }, ['B']));
      bar.appendChild(h('button', { type: 'button', 'data-cact': 'italic', style: 'font-style:italic' }, ['I']));
      bar.appendChild(h('span', { 'class': 'muted' }, ['The text gets smaller by itself when the box is full.']));
      bar.hidden = false;
    } else bar.hidden = true;
  }
  function view(pg, b) { if (!pg.im[b.id]) pg.im[b.id] = {}; return pg.im[b.id]; }
  function redrawSel() {
    if (!sel) return;
    var v = shown(sel.pg, sel.b), im = $('image', sel.el);
    if (v && im) place(im, sel.b, v);
  }
  function pick(pg, b, cb) {
    var inp = $('#file');
    inp.value = '';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      storeImage(f, b ? b.kind : 'me').then(function (meta) {
        if (!b || b.kind === 'me') { state.me = meta; drawMe(); render(true); }
        else { pg.im[b.id] = { k: meta.k, w: meta.w, h: meta.h, x: 50, y: 50, z: 1, fit: b.kind === 'doc' ? 1 : 0 }; rerenderPage(pg); }
        save();
        if (cb) cb();
      }).catch(function () { say('This file is not a picture', 'Choose a photo or a picture file (JPG or PNG). For a document in Word or PDF, take a screenshot of the page first, or take a photo of the printed page.'); });
    };
    inp.click();
  }
  function reselect(pg, b) {
    var el = $('.pg[data-id="' + pg.id + '"] .ph[data-b="' + b.id + '"]');
    if (el) setSel({ pg: pg, b: b, el: el }); else setSel(null);
  }

  /* ------------------------------------------------------------------ dialogs */
  function modal(build) {
    var m = $('#modal'), box = $('#modalBox');
    box.textContent = '';
    build(box, function () { m.hidden = true; });
    m.hidden = false;
  }
  function say(title, text) {
    modal(function (box, close) {
      box.appendChild(h('h2', {}, [title]));
      box.appendChild(h('p', {}, [text]));
      var ok = h('button', { type: 'button', 'class': 'btn gold' }, ['OK']);
      ok.onclick = close;
      box.appendChild(h('div', { 'class': 'row' }, [ok]));
    });
  }
  function ask(title, text, yes, fn) {
    modal(function (box, close) {
      box.appendChild(h('h2', {}, [title]));
      box.appendChild(h('p', {}, [text]));
      var no = h('button', { type: 'button', 'class': 'btn line' }, ['Cancel']);
      var ok = h('button', { type: 'button', 'class': 'btn gold' }, [yes]);
      no.onclick = close;
      ok.onclick = function () { close(); fn(); };
      box.appendChild(h('div', { 'class': 'row' }, [no, ok]));
    });
  }
  function doPrint() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setSel(null);
    fitAll();
    setTimeout(function () { window.print(); }, 60);
  }
  function pdfDialog(printing) {
    modal(function (box, close) {
      box.appendChild(h('h2', {}, [printing ? 'Print your portfolio' : 'Download your portfolio as a PDF']));
      box.appendChild(h('p', {}, ['The next window is your device\'s own print window. Check these four things there:']));
      var ol = h('ol', {}, [
        h('li', {}, [printing ? 'Printer: choose your printer.' : 'Printer or Destination: choose "Save as PDF".']),
        h('li', {}, ['Paper size: A4.']),
        h('li', {}, ['Margins: None.']),
        h('li', {}, ['Background graphics: on (in "More settings").'])
      ]);
      box.appendChild(ol);
      if (FRAMED) box.appendChild(h('p', { style: 'background:#FFF4DA;border:1px solid #E6CF8F;padding:8px 10px;border-radius:3px' }, ['You are looking at the preview inside Claude, which cannot open the print window. On the website itself, and in the copy on your computer, this button works.']));
      var over = $$('.sheet.over').length;
      if (over) box.appendChild(h('p', { style: 'color:#A1261B;font-weight:700' }, [over + (over === 1 ? ' page has' : ' pages have') + ' too much text (red label at the top of the page). Shorten the text first, or it will be cut.']));
      box.appendChild(h('p', { 'class': 'muted small' }, ['Empty photo frames and grey sample hints are left out. Sample text that you did not change is printed as it is, so read every page first.']));
      var no = h('button', { type: 'button', 'class': 'btn line' }, ['Not yet']);
      var ok = h('button', { type: 'button', 'class': 'btn gold' }, [printing ? 'Open the print window' : 'Continue']);
      no.onclick = close;
      ok.onclick = function () { close(); doPrint(); };
      box.appendChild(h('div', { 'class': 'row' }, [no, ok]));
    });
  }
  function addDialog(after) {
    var d = D(), seen = {};
    modal(function (box, close) {
      box.appendChild(h('h2', {}, ['Add a page']));
      box.appendChild(h('p', { 'class': 'muted' }, ['Choose the kind of page. It is added below the page you were on.']));
      var list = h('div', { 'class': 'types' });
      d.pages.forEach(function (p, i) {
        var nm = d.layouts[p.l].name;
        if (seen[nm] || nm === 'Cover') return;
        seen[nm] = 1;
        var b = h('button', { type: 'button' }, [nm]);
        b.onclick = function () {
          var np = pageFromSample(d, i);
          state.pages.splice(state.pages.indexOf(after) + 1, 0, np);
          close(); render(true); save();
          var el = $('.pg[data-id="' + np.id + '"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        list.appendChild(b);
      });
      box.appendChild(list);
      var no = h('button', { type: 'button', 'class': 'btn line' }, ['Cancel']); no.onclick = close;
      box.appendChild(h('div', { 'class': 'row' }, [no]));
    });
  }

  /* ------------------------------------------------------------------ backup file */
  function blobToData(b) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.readAsDataURL(b); }); }
  function backup() {
    var keys = {};
    if (state.me) keys[state.me.k] = 1;
    state.pages.forEach(function (p) { for (var i in p.im) if (p.im[i] && p.im[i].k) keys[p.im[i].k] = 1; });
    var imgs = {};
    Promise.all(Object.keys(keys).map(function (k) {
      return DB.get('img:' + k).then(function (b) { return b ? blobToData(b).then(function (d) { imgs[k] = d; }) : null; });
    })).then(function () {
      var blob = new Blob([JSON.stringify({ app: 'tc-portfolio', v: 1, state: state, images: imgs })], { type: 'application/json' });
      var a = h('a', { href: URL.createObjectURL(blob), download: 'My portfolio - backup.json' });
      document.body.appendChild(a); a.click(); a.remove();
    });
  }
  function validState(s) {
    return s && typeof s === 'object' && Array.isArray(s.pages) && typeof s.design === 'string' && /^[\w-]+$/.test(s.design);
  }
  function tidy(s) {
    var out = { v: 1, design: s.design, info: {}, me: null, pages: [] };
    FIELDS.forEach(function (f) { if (s.info && typeof s.info[f[0]] === 'string') out.info[f[0]] = s.info[f[0]].slice(0, 300); });
    var img = function (m) { return m && typeof m.k === 'string' && /^\w+$/.test(m.k) ? { k: m.k, w: +m.w || 1, h: +m.h || 1 } : null; };
    out.me = img(s.me);
    s.pages.slice(0, 400).forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var np = { id: uid(), sp: +p.sp || 0, ln: String(p.ln || ''), t: {}, tb: [], im: {} };
      for (var k in p.t || {}) if (/^\w+$/.test(k)) np.t[k] = clean(p.t[k]);
      (p.tb || []).forEach(function (t) { np.tb.push(clean(t)); });
      for (var i in p.im || {}) {
        if (!/^\w+$/.test(i) || !p.im[i]) continue;
        var m = p.im[i], o = img(m) || {};
        ['x', 'y', 'z'].forEach(function (q) { if (isFinite(m[q])) o[q] = +m[q]; });
        if (m.fit) o.fit = 1; if (m.off) o.off = 1;
        np.im[i] = o;
      }
      out.pages.push(np);
    });
    return out;
  }
  function restore(file) {
    var r = new FileReader();
    r.onload = function () {
      var o;
      try { o = JSON.parse(r.result); } catch (e) { o = null; }
      if (!o || o.app !== 'tc-portfolio' || !validState(o.state) || !INDEX.some(function (d) { return d.key === o.state.design; })) {
        say('This is not a portfolio backup', 'Choose the file "My portfolio - backup.json" that you saved from this page.'); return;
      }
      var ns = tidy(o.state), jobs = [];
      for (var k in o.images || {}) {
        if (!/^\w+$/.test(k) || !/^data:image\/(png|jpeg);base64,/.test(o.images[k])) continue;
        (function (k) { jobs.push(fetch(o.images[k]).then(function (x) { return x.blob(); }).then(function (b) { urls[k] = URL.createObjectURL(b); return DB.set('img:' + k, b); })); })(k);
      }
      Promise.all(jobs).then(function () { return loadDesign(ns.design); }).then(function () {
        state = ns; openEditor(); save();
      });
    };
    r.readAsText(file);
  }

  /* ------------------------------------------------------------------ screens */
  function drawMe() {
    var p = $('#mePic');
    p.style.backgroundImage = state && state.me && urls[state.me.k] ? 'url(' + urls[state.me.k] + ')' : 'none';
    $('#meRemove').hidden = !(state && state.me);
  }
  function fillForm() {
    var f = $('#infoForm');
    f.textContent = '';
    var smp = {};
    $$('#pages [data-f]').forEach(function (sp) { var k = sp.getAttribute('data-f'); if (!smp[k]) smp[k] = sp.getAttribute('data-d'); });
    FIELDS.forEach(function (fd) {
      var id = 'f_' + fd[0];
      f.appendChild(h('label', { 'for': id }, [fd[1]]));
      var inp = h('input', { id: id, name: fd[0], type: fd[2], autocomplete: fd[3], placeholder: smp[fd[0]] || '', value: state.info[fd[0]] || '' });
      inp.addEventListener('input', function () { setInfo(fd[0], inp.value.trim() ? inp.value : ''); });
      f.appendChild(inp);
    });
    drawMe();
  }
  function drawer(open) {
    if (open) fillForm();
    $('#drawer').hidden = !open; $('#shade').hidden = !open;
    if (!open) fitSoon();
  }
  function showGallery() {
    $('#gallery').hidden = false; $('#editor').hidden = true; $('#tools').hidden = true; $('#ctx').hidden = true;
    $('#resume').hidden = !state;
    drawCards('');
    window.scrollTo(0, 0);
  }
  function drawCards(lv) {
    var box = $('#cards');
    box.textContent = '';
    $$('#chips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-lv') === lv)); });
    INDEX.filter(function (d) { return !lv || d.level === lv; }).forEach(function (d) {
      var img = h('img', { src: asset(d.key + '/thumb.jpg'), alt: 'Cover of the design ' + d.name, loading: 'lazy' });
      var go = h('button', { type: 'button', 'class': 'btn gold' }, [state ? (state.design === d.key ? 'Continue with this design' : 'Change to this design') : 'Fill it in online']);
      var use = function () { choose(d.key); };
      img.onclick = use; go.onclick = use;
      var kids = [img, h('div', {}, [h('h2', {}, [d.name]), h('span', { 'class': 'lv' }, [d.level === 'hs' ? 'High school' : 'Middle school'])])];
      if (state && state.design === d.key) kids.push(h('span', { 'class': 'now' }, ['✓ Your portfolio uses this design']));
      kids.push(go);
      if (d.pptx && !FRAMED && !FILES) kids.push(h('a', { 'class': 'btn line', href: BASE + d.key + '/' + d.pptx, download: d.pptx }, ['Download the PowerPoint']));
      box.appendChild(h('article', { 'class': 'card' }, kids));
    });
  }
  function choose(key) {
    loadDesign(key).then(function (d) {
      if (!state) state = newState(d);
      else if (state.design !== key) switchDesign(d);
      openEditor(); save();
    }).catch(function () { say('This design did not load', 'Check your internet connection and try again.'); });
  }
  function openEditor() {
    $('#gallery').hidden = true; $('#editor').hidden = false; $('#tools').hidden = false;
    scale();
    loadUrls().then(function () { render(); window.scrollTo(0, 0); });
  }

  /* ------------------------------------------------------------------ events */
  document.addEventListener('click', function (e) {
    var t = e.target, a;
    if (!t.closest('#menu') && !t.closest('[data-act="more"]')) $('#menu').hidden = true;
    if ((a = t.closest('[data-act]'))) {
      var act = a.getAttribute('data-act');
      if (act === 'designs') showGallery();
      else if (act === 'info') drawer(true);
      else if (act === 'info-close') drawer(false);
      else if (act === 'pdf') pdfDialog(false);
      else if (act === 'print') { $('#menu').hidden = true; pdfDialog(true); }
      else if (act === 'more') $('#menu').hidden = !$('#menu').hidden;
      else if (act === 'backup') { $('#menu').hidden = true; backup(); }
      else if (act === 'restore') { $('#menu').hidden = true; $('#fileBackup').value = ''; $('#fileBackup').click(); }
      else if (act === 'reset') {
        $('#menu').hidden = true;
        ask('Start again from empty?', 'Everything you typed and every photo you added is removed from this device. This cannot be undone.', 'Yes, remove everything', function () {
          var keys = Object.keys(urls);
          state = null; urls = {};
          Promise.all(keys.map(function (k) { return DB.del('img:' + k); }).concat([DB.del('state')])).then(showGallery);
        });
      }
      else if (act === 'tip-close') { $('#tip').hidden = true; try { localStorage.setItem('tc-pf-tip', '1'); } catch (x) {} }
      else if (act === 'me-photo') pick(null, null);
      else if (act === 'me-remove') { state.me = null; drawMe(); render(true); save(); }
      return;
    }
    if ((a = t.closest('[data-pact]'))) {
      var pg = pgOf(a), i = state.pages.indexOf(pg), p = a.getAttribute('data-pact');
      if (p === 'up' && i > 0) { state.pages.splice(i, 1); state.pages.splice(i - 1, 0, pg); render(true); save(); }
      else if (p === 'down' && i < state.pages.length - 1) { state.pages.splice(i, 1); state.pages.splice(i + 1, 0, pg); render(true); save(); }
      else if (p === 'dup') { var c = JSON.parse(JSON.stringify(pg)); c.id = uid(); state.pages.splice(i + 1, 0, c); render(true); save(); }
      else if (p === 'del') ask('Delete this page?', 'Page ' + (i + 1) + ' (' + pageTitle(pg) + ') and what you wrote on it are removed.', 'Delete the page', function () { state.pages.splice(i, 1); render(true); save(); });
      else if (p === 'add') addDialog(pg);
      return;
    }
    if ((a = t.closest('[data-cact]'))) {
      var c2 = a.getAttribute('data-cact');
      if (c2 === 'bold' || c2 === 'italic') { document.execCommand(c2); return; }
      if (c2 === 'row+' || c2 === 'row-') {
        var td = lastCell;
        if (!td || !td.isConnected) return;
        var tr = td.parentNode, body = tr.parentNode, rows = $$('tr', body);
        if (c2 === 'row+') {
          var model = rows.indexOf(tr) === 0 && rows[1] ? rows[1] : tr;
          var nr = model.cloneNode(true);
          $$('td', nr).forEach(function (x, ci) {
            var num = ci === 0 && /^\d+$/.test(x.textContent.trim());
            x.textContent = num ? String(rows.length) : '';
          });
          body.insertBefore(nr, tr.nextSibling);
          lastCell = nr.firstElementChild; lastCell.focus();
        } else if (rows.length > 2 && rows.indexOf(tr) > 0) { var nx = (tr.nextElementSibling || tr.previousElementSibling).firstElementChild; tr.remove(); lastCell = nx; nx.focus(); }
        collect(body);
        return;
      }
      if (!sel) return;
      var spg = sel.pg, sb = sel.b;
      if (c2 === 'done') setSel(null);
      else if (c2 === 'change') pick(spg, sb, function () { reselect(spg, sb); });
      else if (c2 === 'fit') { var v = view(spg, sb); v.fit = v.fit ? 0 : 1; v.x = 50; v.y = 50; redrawSel(); ctx(); save(); }
      else if (c2 === 'remove') {
        if (sb.kind === 'me') { state.me = null; drawMe(); render(true); }
        else { spg.im[sb.id] = { off: 1 }; rerenderPage(spg); reselect(spg, sb); }
        save();
      }
      return;
    }
    var ph = t.closest('.ph');
    if (ph) {
      var ppg = pgOf(ph), lay = D().layouts[layoutOf(ppg)], id = ph.getAttribute('data-b');
      var b = lay.pics.filter(function (x) { return x.id === id; })[0];
      var has = shown(ppg, b);
      if (!has) pick(ppg, b, function () { reselect(ppg, b); });
      else if (!sel || sel.el !== ph) setSel({ pg: ppg, b: b, el: ph });
      return;
    }
    if (sel && !t.closest('#ctx')) setSel(null);
    var tx = t.closest('.tx');
    if (tx && !t.closest('.in')) { var inn = tx.firstChild; inn.focus(); }
  });
  // drag a selected picture inside its frame
  var drag = null;
  document.addEventListener('pointerdown', function (e) {
    var ph = e.target.closest && e.target.closest('.ph.sel');
    if (!ph || !sel) return;
    var v = shown(sel.pg, sel.b), im = $('image', ph);
    if (!v || v.dflt || !im) return;
    drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, im: im };
    ph.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag || !sel) return;
    var b = sel.b, k = curScale() * PX_MM, v = view(sel.pg, b);
    var rot = (b.rot || 0) * Math.PI / 180;
    var dx0 = (e.clientX - drag.x) / k, dy0 = (e.clientY - drag.y) / k;
    var dx = dx0 * Math.cos(rot) + dy0 * Math.sin(rot), dy = -dx0 * Math.sin(rot) + dy0 * Math.cos(rot);
    var fx = b.w - drag.im._W, fy = b.h - drag.im._H;
    if (Math.abs(fx) > 0.01) v.x = Math.max(0, Math.min(100, drag.vx + dx / fx * 100));
    if (Math.abs(fy) > 0.01) v.y = Math.max(0, Math.min(100, drag.vy + dy / fy * 100));
    redrawSel();
  });
  document.addEventListener('pointerup', function () { if (drag) { drag = null; save(); } });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.closest || !t.closest('.sheet')) return;
    var inn = t.closest('.in');
    if (inn) {
      // keep paragraphs as <p>
      if (inn.firstChild && inn.firstChild.nodeType === 3 && inn.textContent.trim()) document.execCommand('formatBlock', false, 'p');
      fieldSync(inn);
    }
    collect(t);
  });
  document.addEventListener('paste', function (e) {
    var t = e.target.closest && e.target.closest('.in, .tbw td');
    if (!t) return;
    e.preventDefault();
    var s = (e.clipboardData || window.clipboardData).getData('text/plain') || '';
    if (t.tagName === 'TD') s = s.replace(/\s*\n\s*/g, ' ');
    document.execCommand('insertText', false, s);
  });
  document.addEventListener('drop', function (e) { if (e.target.closest && e.target.closest('.sheet')) e.preventDefault(); });
  document.addEventListener('focusin', function (e) {
    var td = e.target.closest && e.target.closest('.tbw td');
    if (td) lastCell = td;
    if (e.target.closest && e.target.closest('.sheet')) { if (sel) setSel(null); else ctx(); }
  });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!document.activeElement || !document.activeElement.closest('#ctx')) ctx(); }, 150); });
  $('#ctx').addEventListener('mousedown', function (e) { if (e.target.tagName === 'BUTTON') e.preventDefault(); });   // keep the cursor in the text
  $('#chips').addEventListener('click', function (e) { var c = e.target.closest('.chip'); if (c) drawCards(c.getAttribute('data-lv')); });
  $('#resume').addEventListener('click', openEditor);
  $('#shade').addEventListener('click', function () { drawer(false); });
  $('#fileBackup').addEventListener('change', function () { if (this.files[0]) restore(this.files[0]); });
  $('#modal').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $('#modal').hidden = true; drawer(false); setSel(null); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && !$('#editor').hidden) { e.preventDefault(); pdfDialog(true); }
  });
  window.addEventListener('resize', scale);
  window.addEventListener('beforeprint', function () { fitAll(); });

  /* ------------------------------------------------------------------ start */
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (x) {}
  try { if (localStorage.getItem('tc-pf-tip')) $('#tip').hidden = true; } catch (x) {}
  scale();
  DB.open().then(function () { return DB.get('state'); }).then(function (raw) {
    var s = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    var want = (location.hash.match(/design=([\w-]+)/) || [])[1];
    if (validState(s) && INDEX.some(function (d) { return d.key === s.design; })) {
      state = s;
      return loadDesign(s.design).then(function () { if (want && want !== s.design) showGallery(); else openEditor(); });
    }
    if (want && INDEX.some(function (d) { return d.key === want; })) return choose(want);
    showGallery();
  }).catch(function () { showGallery(); });
})();
