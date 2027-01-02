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
      var self = this, read = mode === 'readonly';
      return new Promise(function (res) {
        try {
          var tx = self.db.transaction('kv', mode), rq = fn(tx.objectStore('kv'));
          if (read) { rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(undefined); }; }
          else { tx.oncomplete = function () { res(true); }; tx.onerror = tx.onabort = function () { res(false); }; }
        } catch (e) { res(read ? undefined : false); }
      });
    },
    get: function (k) { return this.db ? this._rq('readonly', function (s) { return s.get(k); }) : Promise.resolve(this.mem[k]); },
    set: function (k, v) { if (!this.db) { this.mem[k] = v; return Promise.resolve(true); } return this._rq('readwrite', function (s) { return s.put(v, k); }); },
    del: function (k) { if (!this.db) { delete this.mem[k]; return Promise.resolve(true); } return this._rq('readwrite', function (s) { return s.delete(k); }); },
    clear: function () { if (!this.db) { this.mem = {}; return Promise.resolve(true); } return this._rq('readwrite', function (s) { return s.clear(); }); }
  };
  var TAB = uid0(), chan = null, asked = false;
  function uid0() { return Math.random().toString(36).slice(2); }
  try {
    chan = new BroadcastChannel('tc-portfolio');
    chan.onmessage = function (e) {
      var d = e.data || {};
      if (d.id === TAB) return;
      if (d.t === 'reset') { state = null; urls = {}; showGallery(); }
      else if (d.t === 'saved' && !saveT) {        // the same portfolio was changed in another tab: show that version
        DB.get('state').then(function (raw) {
          var ns = null; try { ns = JSON.parse(raw); } catch (x) {}
          if (!validState(ns)) return;
          state = ns;
          loadDesign(ns.design).then(function () { if (!$('#editor').hidden) loadUrls().then(function () { render(true); }); });
        });
      }
    };
  } catch (e) { chan = null; }
  function saveFailed() {
    var el = $('#saved');
    el.classList.add('bad');
    el.textContent = 'Not saved: this device refused (its storage is full, or this is a private window). Use "Save my work to a file" in the ⋯ menu to keep your work.';
  }
  function saveNow() {
    clearTimeout(saveT); saveT = 0;
    if (!state) return Promise.resolve();
    return DB.set('state', JSON.stringify(state)).then(function (ok) {
      if (!ok) { saveFailed(); return; }
      var t = new Date(), el = $('#saved');
      el.classList.remove('bad');
      try { localStorage.removeItem('tc-pf-pending'); } catch (e) {}
      el.textContent = (DB.db ? 'Saved on this device at ' : 'Kept only while this page stays open (this browser does not allow saving), ') +
        ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2);
      if (chan) chan.postMessage({ t: 'saved', id: TAB });
    });
  }
  var firstDirty = 0;
  function save() {
    // shortly after the last change, and never later than 1.5 seconds after the first one
    var now = Date.now();
    if (!saveT) firstDirty = now;
    if (state) state.ts = now;
    if (guide) { guide.soon(); stripSoon(); }
    clearTimeout(saveT);
    saveT = setTimeout(saveNow, Math.max(0, Math.min(500, firstDirty + 1500 - now)));
    if (!asked) { asked = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }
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
  /* sample sentences that tell the teacher what to do in PowerPoint have no place in a printed page */
  function neutral(html) {
    return html.replace(/Type the names of your (students|pupils)\.\s*/g, 'The $1 of this class.')
      .replace(/One certificate per page\.\s*/g, 'A certificate from my training.')
      .replace(/\s*[^.<>]*\bduplicate this page\b[^.<>]*\./gi, '');
  }
  function inkCells(root) {
    var rows = $$('tr', root), fixed = false;
    var get = function (td, k) { var m = new RegExp('(?:^|;)\\s*' + k + ':([^;]+)').exec(td.getAttribute('style') || ''); return m ? m[1] : null; };
    rows.forEach(function (tr, r) {
      var tds = $$('td', tr);
      tds.forEach(function (td, c) {
        if (get(td, 'color')) return;
        var donor = null, bg = get(td, 'background');
        var ok = function (x) { return x && x !== td && get(x, 'color') && get(x, 'background') === bg; };
        tds.forEach(function (x, j) { if (!donor && j > 0 && ok(x)) donor = x; });
        if (!donor) rows.forEach(function (row, rr) { var x = $$('td', row)[c]; if (!donor && rr > 0 && ok(x)) donor = x; });
        if (!donor) rows.forEach(function (row, rr) { if (rr > 0) $$('td', row).forEach(function (x, j) { if (!donor && j > 0 && ok(x)) donor = x; }); });
        if (!donor) return;
        var st = td.getAttribute('style') || '';
        ['font-family', 'font-weight', 'font-size'].forEach(function (k) { var v = get(donor, k); if (v) st = st.replace(new RegExp('(^|;)\\s*' + k + ':[^;]+'), '$1' + k + ':' + v); });
        td.setAttribute('style', st + ';color:' + get(donor, 'color'));
        fixed = true;
      });
    });
    return fixed;
  }
  function inked(html) { var t = document.createElement('template'); t.innerHTML = html; return inkCells(t.content) ? t.innerHTML : html; }
  window.PF_DESIGN = function (d) {
    d.pages.forEach(function (p) { p.tb = p.tb.map(inked); });
    // boxes whose artwork takes a corner: the text must end above it
    if (d.name === 'Shapes') d.layouts.forEach(function (l) { if (l.name === 'Welcome') l.text.forEach(function (b) { if (b.id === '13') b.fitH = 0.8; }); });
    d.layouts.forEach(function (l) {
      // how far down a table may reach: the panel, board or footer line below it
      l.room = { 'Table, photo and list': d.name === 'Edition' ? 139 : 145, 'Table and list': 145, 'Board, list and photo': 141, 'Board page': 254, 'Table and note': d.name === 'Edition' ? 240.5 : 242.5 }[l.name] || 279.5;
      if (l.name === 'Year at a glance') {
        var mo = { Riad: 9.5, Herbarium: 10, Letter: 9 }[d.name];      // month names: large enough to read on paper
        if (mo) l.text.forEach(function (b) { if (/^3\d$/.test(b.id)) b.size = mo; });
      }
      if (d.name === 'Letter' && l.name === 'Reflection and goals') l.text.forEach(function (b) {   // the big 3 hangs below the line: the goals start under it
        if (/^1[345]$/.test(b.id)) b.y += 4.5;
        if (/^1[678]$/.test(b.id)) { b.y += 4.5; b.h -= 4.5; }
      });
    });
    d.pages.forEach(function (p) { for (var k in p.t) p.t[k] = neutral(p.t[k]); });
    if (window.PF_TUNE) window.PF_TUNE(d);
    designs[d.key] = d;
  };
  /* ornaments for frames that stay without a photo (drawn in a 100 x 100 box, in the frame's own ink colour) */
  var ORN = {
    Herbarium: 'M49 96C49 70 49 50 50 22L52 22C51 50 51 70 51 96ZM50 22C42 14 44 6 50 2C56 6 58 14 50 22ZM49 46C36 44 30 36 30 28C40 28 47 34 49 46ZM51 56C64 54 70 46 70 38C60 38 53 44 51 56ZM49 70C36 68 30 60 30 52C40 52 47 58 49 70ZM51 80C64 78 70 70 70 62C60 62 53 68 51 80Z',
    Journey: 'M50 2L57 43L98 50L57 57L50 98L43 57L2 50L43 43ZM50 30L54 46L70 50L54 54L50 70L46 54L30 50L46 46Z M22 22L40 36L36 40ZM78 22L64 40L60 36ZM78 78L60 64L64 60ZM22 78L36 60L40 64Z',
    Riad: 'M50 4L63.5 17.5H82.5V36.5L96 50L82.5 63.5V82.5H63.5L50 96L36.5 82.5H17.5V63.5L4 50L17.5 36.5V17.5H36.5ZM50 30L58 42H70L64 52L70 62H58L50 74L42 62H30L36 52L30 42H42Z',
    Loom: 'M47 5h6v6h-6ZM41 11h6v6h-6ZM53 11h6v6h-6ZM35 17h6v6h-6ZM59 17h6v6h-6ZM29 23h6v6h-6ZM47 23h6v6h-6ZM65 23h6v6h-6ZM23 29h6v6h-6ZM41 29h6v6h-6ZM53 29h6v6h-6ZM71 29h6v6h-6ZM17 35h6v6h-6ZM35 35h6v6h-6ZM59 35h6v6h-6ZM77 35h6v6h-6ZM11 41h6v6h-6ZM29 41h6v6h-6ZM47 41h6v6h-6ZM65 41h6v6h-6ZM83 41h6v6h-6ZM5 47h6v6h-6ZM23 47h6v6h-6ZM41 47h18v6h-18ZM71 47h6v6h-6ZM89 47h6v6h-6ZM11 53h6v6h-6ZM29 53h6v6h-6ZM47 53h6v6h-6ZM65 53h6v6h-6ZM83 53h6v6h-6ZM17 59h6v6h-6ZM35 59h6v6h-6ZM59 59h6v6h-6ZM77 59h6v6h-6ZM23 65h6v6h-6ZM41 65h6v6h-6ZM53 65h6v6h-6ZM71 65h6v6h-6ZM29 71h6v6h-6ZM47 71h6v6h-6ZM65 71h6v6h-6ZM35 77h6v6h-6ZM59 77h6v6h-6ZM41 83h6v6h-6ZM53 83h6v6h-6ZM47 89h6v6h-6Z',
    '': 'M50 24C40 16 24 14 8 18V80C24 76 40 78 50 86C60 78 76 76 92 80V18C76 14 60 16 50 24ZM47 30V78C38 73 26 72 14 74V23C26 21 38 23 47 30ZM53 30C62 23 74 21 86 23V74C74 72 62 73 53 78Z'
  };
  function initials() {
    var n = (state.info.name || '').replace(/[^\p{L}\s'-]/gu, ' ').trim().split(/\s+/).filter(function (w) { return w && !/^(el|al|ben|bou|ait|aït|de|d|l)$/i.test(w); });
    if (!n.length) return '';
    return (n[0][0] + (n.length > 1 ? n[n.length - 1][0] : '')).toUpperCase();
  }
  function titleFont() {
    var t = D().layouts[0].text.filter(function (b) { return b.id === 'title'; })[0], m = t && /font-family:([^;]+)/.exec(t.css);
    return m ? m[1] : "'PF Georgia',Georgia,serif";
  }
  /* what an empty frame shows: the teacher's initials on "my photo" frames, else an ornament of the design */
  function ornament(b) {
    if (b.kind === 'doc' || b.kind === 'logo') return null;
    var m = Math.min(b.w, b.h), g = svg('g', { 'class': 'orn', opacity: '0.34' }), ini = b.kind === 'me' ? initials() : '';
    if (ini) {
      var size = m * (ini.length > 1 ? 0.36 : 0.46);
      var t = svg('text', { x: b.w / 2, y: b.h / 2 + size * 0.35, 'text-anchor': 'middle', 'font-size': size, 'font-weight': '700', fill: b.ink });
      t.setAttribute('style', 'font-family:' + titleFont());
      t.textContent = ini;
      g.appendChild(t);
    } else {
      var s = m * 0.4 / 100;
      var p = svg('path', { d: ORN[D().name] || ORN[''], fill: b.ink, 'fill-rule': 'evenodd', transform: 'translate(' + (b.w / 2 - 50 * s) + ' ' + (b.h / 2 - 50 * s) + ') scale(' + s + ')' });
      g.setAttribute('data-t', (b.w / 2 - 50 * s) + ' ' + (b.h / 2 - 50 * s) + ' ' + s);
      g.appendChild(p);
    }
    return g;
  }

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
  function setCell(td, html, subStyle) {
    var tmp = document.createElement('div'); tmp.innerHTML = html;
    td.textContent = '';
    Array.prototype.slice.call(tmp.childNodes).forEach(function (x) {
      if (x.nodeType === 1 && x.tagName === 'DIV') td.appendChild(subStyle ? h('div', { style: subStyle }, [x.textContent]) : h('div', {}, [x.textContent]));
      else if (x.nodeType === 1 && x.tagName === 'BR') td.appendChild(h('br'));
      else td.appendChild(document.createTextNode(x.textContent));
    });
  }
  function subStyleOf(root) { var d = root.querySelector('td div'); return d ? d.getAttribute('style') || '' : ''; }
  function norm(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent.replace(/[\s\u2013\u2014-]+/g, '').toLowerCase(); }
  function turnTable(oldHtml, oldSample, newSample) {
    // the same table laid out the other way round (a timetable with the days across, or down)
    if (!oldSample) return newSample;
    var o = cellTexts(oldHtml), os = cellTexts(oldSample), ns = cellTexts(newSample), n = document.createElement('template');
    n.innerHTML = newSample;
    if (!os.length || !ns.length) return newSample;
    var oRow = {}, oCol = {};
    os.forEach(function (r, i) { if (i) oRow[norm(r[0])] = i; });
    os[0].forEach(function (c, j) { if (j) oCol[norm(c)] = j; });
    var colMap = ns[0].map(function (c, j) { return j ? oRow[norm(c)] : null; });
    var rowMap = ns.map(function (r, i) { return i ? oCol[norm(r[0])] : null; });
    var okc = colMap.filter(function (x) { return x != null; }).length, okr = rowMap.filter(function (x) { return x != null; }).length;
    if (okc < (ns[0].length - 1) / 2 || okr < (ns.length - 1) / 2) return newSample;
    var sub = subStyleOf(n.content);
    $$('tr', n.content).forEach(function (tr, i) {
      $$('td', tr).forEach(function (td, j) {
        if (!i && !j) return;
        var src = null;
        if (!i) { if (colMap[j] != null && o[colMap[j]]) src = o[colMap[j]][0]; }
        else if (!j) { if (rowMap[i] != null && o[0]) src = o[0][rowMap[i]]; }
        else if (colMap[j] != null && rowMap[i] != null && o[colMap[j]]) src = o[colMap[j]][rowMap[i]];
        if (src != null) setCell(td, src, sub);
      });
    });
    return n.innerHTML;
  }
  function moveTable(oldHtml, oldSample, newSample) {
    // same grid of columns: keep the teacher's cell texts inside the new design's table
    var o = cellTexts(oldHtml), os = cellTexts(oldSample || ''), nsT = cellTexts(newSample), n = document.createElement('template');
    n.innerHTML = newSample;
    var rows = $$('tr', n.content);
    if (!rows.length || !o.length) return newSample;
    if ($$('td', rows[0]).length !== o[0].length) return turnTable(oldHtml, oldSample, newSample);
    var body = rows[0].parentNode, sub = subStyleOf(n.content);
    while (rows.length < o.length) { var c = rows[rows.length - 1].cloneNode(true); body.appendChild(c); rows.push(c); }
    while (rows.length > o.length && rows.length > 2) { body.removeChild(rows.pop()); }
    rows.forEach(function (tr, r) {
      $$('td', tr).forEach(function (td, c) {
        if (!o[r] || o[r][c] == null) return;
        if (os[r] && os[r][c] === o[r][c] && r < nsT.length) return;        // untouched sample cell: take the new sample
        setCell(td, o[r][c], sub);
      });
    });
    return n.innerHTML;
  }
  function typeKey(d, i) {
    var pp = d.pages[i]; if (!pp) return null;
    var ln = d.layouts[pp.l].name;
    if (/^(Cover|Contents|Section opener \d+)$/.test(ln)) return ln;
    return plain(pp.t.title).split('\u00b7')[0].replace(/\bsample\b/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function targetPage(od, nd, pg) {
    var want = typeKey(od, pg.sp), i;
    if (want != null) {
      if (typeKey(nd, pg.sp) === want) return pg.sp;
      for (i = 0; i < nd.pages.length; i++) if (typeKey(nd, i) === want) return i;
    }
    if (nd.pages[pg.sp]) return pg.sp;                       // no such page in the new design: the page at the same place
    for (i = 0; i < nd.pages.length; i++) if (nd.layouts[nd.pages[i].l].name === pg.ln) return i;
    return nd.pages.length - 1;
  }
  function dom(html) { var t = document.createElement('div'); t.innerHTML = html || ''; return t; }
  function canon(html) {             // the text without what "Your information" filled in
    if (html == null) return null;
    var t = dom(html);
    $$('[data-f]', t).forEach(function (x) { x.removeAttribute('data-d'); x.textContent = '\u00a7' + x.getAttribute('data-f'); });
    return t.innerHTML;
  }
  function sig(html) {               // what a box is for: its information fields, or else its example words
    var t = dom(html), f = $$('[data-f]', t).map(function (x) { return x.getAttribute('data-f'); }).sort();
    return f.length ? 'f:' + f.join(',') : 't:' + t.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function reflow(mine, now) {       // the teacher's lines in the new design's paragraph styles
    var lines = paras(mine).map(plain).filter(Boolean), nps = paras(now || '');
    if (!lines.length) return now || '';
    return lines.map(function (l, i) { var sh = shell(nps[Math.min(i, nps.length - 1)] || ''); return sh[0] + esc(l) + sh[1]; }).join('');
  }
  function pairsOf(root) {           // "LABEL value" lists, written as one or as two paragraphs per entry
    var ps = Array.prototype.slice.call(root.children), out = [];
    for (var i = 0; i < ps.length; i++) {
      var pp = ps[i], first = pp.firstChild;
      if (pp.tagName !== 'P' || !first || first.nodeType !== 1 || first.tagName !== 'SPAN' || !/uppercase/.test(first.getAttribute('style') || '')) return null;
      var rest = Array.prototype.slice.call(pp.childNodes, 1), has = rest.some(function (x) { return x.textContent.trim(); });
      if (has) out.push({ label: first.textContent.trim().toLowerCase(), inline: true, p: pp });
      else { if (!ps[i + 1]) return null; out.push({ label: first.textContent.trim().toLowerCase(), inline: false, p: ps[i + 1] }); i++; }
    }
    return out.length >= 3 ? out : null;
  }
  function pairValue(e) {
    if (!e.inline) return e.p.innerHTML;
    var t = document.createElement('div');
    Array.prototype.slice.call(e.p.childNodes, 1).forEach(function (x) { t.appendChild(x.cloneNode(true)); });
    return t.innerHTML;
  }
  function relabel(mine, was, now) { // same list of labelled details, laid out differently in the new design
    var m = dom(mine), w = dom(was), q = dom(now), pm = pairsOf(m), pw = pairsOf(w), pq = pairsOf(q);
    if (!pm || !pw || !pq) return null;
    var byLabel = {}; pm.forEach(function (e) { byLabel[e.label] = e; });
    var hit = 0;
    pq.forEach(function (e) {
      var src = byLabel[e.label]; if (!src) return;
      hit++;
      var v = pairValue(src);
      if (e.inline) { while (e.p.childNodes.length > 1) e.p.removeChild(e.p.lastChild); var t = dom(v); while (t.firstChild) e.p.appendChild(t.firstChild); }
      else e.p.innerHTML = v;
    });
    return hit >= pq.length / 2 ? q.innerHTML : null;
  }
  function switchDesign(nd) {
    var od = D(), aside = 0, memo = state.toc || (state.toc = {});
    state.pages.forEach(function (pg) {
      var os = od.pages[pg.sp], ni = targetPage(od, nd, pg), ns = nd.pages[ni];
      var same = os && typeKey(od, pg.sp) === typeKey(nd, ni) && pg.ln !== 'Cover';
      var lay = nd.layouts[ns.l], list = /^(Contents|Section opener)/.test(lay.name);
      pg.sp = ni;
      pg.ln = lay.name;
      for (var hi = 0; hi < 5; hi++) {           // class photos go along: the four frames of a photo page, or the added pictures of a page without frames
        var fr = String(20 + hi), ad = 'h' + hi, four = lay.pics.filter(function (b) { return b.kind === 'photo' && !b.scene; }).length >= 4;
        if (four && pg.im[ad] && pg.im[ad].k && hi < 4 && !pg.im[fr]) { pg.im[fr] = pg.im[ad]; delete pg.im[ad]; if (pg.op) delete pg.op[ad]; }
        if ((lay.opt || []).some(function (o) { return o.id === ad; }) && pg.im[fr] && pg.im[fr].k && !pg.im[ad]) { pg.im[ad] = pg.im[fr]; delete pg.im[fr]; (pg.op = pg.op || {})[ad] = 1; }
      }
      var has = {}; lay.text.forEach(function (b) { has[b.id] = 1; });
      var t = {}, keep = pg.x || {}, id;
      if (!same && os) {
        // a cover, or a page the new design does not have: boxes are matched by what they hold, not by their number
        var used = {}, t2 = {}, os2 = {};
        lay.text.forEach(function (b) {
          var want = sig(ns.t[b.id]);
          for (var oid in os.t) if (!used[oid] && pg.t[oid] != null && sig(os.t[oid]) === want) { used[oid] = 1; t2[b.id] = pg.t[oid]; os2[b.id] = os.t[oid]; break; }
        });
        for (id in pg.t) {
          if (used[id] || pg.t[id] == null || canon(os.t[id]) === canon(pg.t[id])) continue;
          var ls = splitParas(pg.t[id]).map(plain).filter(Boolean);
          if (ls.length) { keep[id] = { d: od.name, l: ls }; aside++; }
        }
        pg.t = t2; os = { t: os2, tb: os.tb };
      } else {
        // two-column designs keep their text in boxes 12 and 22, one-column designs in 12 only
        if (pg.t['22'] != null && !has['22']) { pg.t['12'] = (pg.t['12'] || '') + pg.t['22']; delete pg.t['22']; if (os) os = { t: Object.assign({}, os.t, { '12': (os.t['12'] || '') + (os.t['22'] || '') }), tb: os.tb }; }
        if (has['22'] && pg.t['22'] == null && pg.t['12'] != null) {
          var ps = splitParas(pg.t['12']), half = Math.ceil(ps.length / 2);
          if (ps.length > 1) { pg.t['12'] = ps.slice(0, half).join(''); pg.t['22'] = ps.slice(half).join(''); }
          if (os && os.t['12'] != null) { var q = splitParas(os.t['12']), hq = Math.ceil(q.length / 2); os = { t: Object.assign({}, os.t, { '12': q.slice(0, hq).join(''), '22': q.slice(hq).join('') }), tb: os.tb }; }
        }
        // what the teacher wrote in a box this design does not have is put aside, and comes back with a design that has it
        for (id in pg.t) {
          if (has[id] || pg.t[id] == null || (os && canon(os.t[id]) === canon(pg.t[id]))) continue;
          var lines = splitParas(pg.t[id]).map(plain).filter(Boolean);
          if (lines.length) { keep[id] = { d: od.name, l: lines }; aside++; }
        }
      }
      lay.text.forEach(function (b) {
        var mine = pg.t[b.id], was = os ? os.t[b.id] : null, now = ns.t[b.id], k = keep[b.id];
        if (mine == null && k && (Array.isArray(k) || k.d === nd.name)) {
          var sh = shell(paras(now || '')[0]);
          t[b.id] = (Array.isArray(k) ? k : k.l).map(function (l) { return sh[0] + esc(l) + sh[1]; }).join('');
          delete keep[b.id];
        }
        else if (list && mine != null) {
          // contents and section lists: what the maker wrote is written again; what the teacher typed is kept
          var cid = 'c' + pg.id + b.id, oid2 = 'o' + pg.id, mp = paras(mine), wp = paras(was || '');
          if (memo[cid] != null && norm(mp.length > 1 ? plain(mp[mp.length - 1]) : '') === norm(memo[cid]) && plain(mp[0] || '') === plain(wp[0] || '')) { t[b.id] = now != null ? now : mine; delete memo[cid]; }
          else if (memo[oid2] != null && norm(plain(mine)) === norm(memo[oid2])) { t[b.id] = now != null ? now : mine; delete memo[oid2]; }
          else if (canon(mine) === canon(was)) t[b.id] = now != null ? now : mine;
          else t[b.id] = reflow(mine, now);
        }
        else if (mine == null || canon(mine) === canon(was)) t[b.id] = now != null ? now : (mine || '');
        else t[b.id] = (paras(was || '').length !== paras(now || '').length && relabel(mine, was, now)) || restyle(mine, was, now);
      });
      pg.t = t;
      if (Object.keys(keep).length) pg.x = keep; else delete pg.x;
      var olds = pg.tb.concat(pg.xb || []);
      pg.tb = ns.tb.map(function (tb, i) { return olds[i] ? moveTable(olds[i], os && os.tb[i], tb) : tb; });
      if (olds.length > ns.tb.length) pg.xb = olds.slice(ns.tb.length); else delete pg.xb;
    });
    state.design = nd.key;
    return aside;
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
  /* a file that was only partly copied opens as an empty or half grey picture: is its end missing? */
  function cutOff(file) {
    if (!file.arrayBuffer) return Promise.resolve(false);
    return file.arrayBuffer().then(function (b) {
      var u = new Uint8Array(b), i = 2, n = u.length;
      if (u[0] === 0xFF && u[1] === 0xD8) {
        while (i < n - 4 && u[i] === 0xFF && u[i + 1] !== 0xDA) i += u[i + 1] === 0xFF ? 1 : 2 + (u[i + 2] << 8 | u[i + 3]);
        for (; i < n - 1; i++) if (u[i] === 0xFF && u[i + 1] === 0xD9) return false;
        return true;
      }
      if (u[0] === 0x89 && u[1] === 0x50) {
        for (i = n - 8; i > 0 && i > n - 4096; i--) if (u[i] === 73 && u[i + 1] === 69 && u[i + 2] === 78 && u[i + 3] === 68) return false;
        return true;
      }
      return false;
    }).catch(function () { return false; });
  }
  function halfEmpty(im) {             // the last lines of the picture are one flat colour
    try {
      var c = document.createElement('canvas'), g; c.width = 40; c.height = 40; g = c.getContext('2d'); g.drawImage(im, 0, 0, 40, 40);
      var d = g.getImageData(0, 36, 40, 4).data;
      for (var i = 4; i < d.length; i++) if (Math.abs(d[i] - d[i % 4]) > 2) return false;
      return true;
    } catch (e) { return false; }
  }
  /* print sharpness of a photo in its frame, in dots per inch on A4 */
  function dpiOf(b, v) {
    if (!v || v.dflt || !v.w) return 999;
    var contain = v.fit || b.kind === 'logo';
    return 25.4 / ((contain ? Math.min(b.w / v.w, b.h / v.h) : Math.max(b.w / v.w, b.h / v.h)) * (v.z || 1));
  }
  var WEAK = 100;
  function weakPages() {
    var out = [];
    state.pages.forEach(function (pg, i) {
      var l = D().layouts[layoutOf(pg)];
      if (l && picsOf(pg, l).some(function (b) { return dpiOf(b, shown(pg, b)) < WEAK; })) out.push(i + 1);
    });
    return out;
  }
  function storeImage(file, kind) {
    return Promise.all([readImage(file), cutOff(file)]).then(function (a) {
      if (a[1] && halfEmpty(a[0].im)) { URL.revokeObjectURL(a[0].u); throw new Error('damaged'); }
      var r = a[0];
      var max = kind === 'doc' ? 2600 : 3200, w = r.im.naturalWidth, hh = r.im.naturalHeight;
      var k = Math.min(1, max / Math.max(w, hh));
      var c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(hh * k);
      var g = c.getContext('2d');
      var png = kind === 'logo' && /png|svg|webp|gif/.test(file.type);
      if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(r.im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(r.u);
      return new Promise(function (res) { c.toBlob(function (b) { res({ b: b, w: c.width, h: c.height }); }, png ? 'image/png' : 'image/jpeg', 0.92); });
    }).then(function (o) {
      var key = uid();
      urls[key] = URL.createObjectURL(o.b);
      return DB.set('img:' + key, o.b).then(function (ok) { if (!ok) setTimeout(saveFailed, 700); return { k: key, w: o.w, h: o.h }; });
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
    if (g === 'round2SameRect') { r = Math.min((b.adj == null ? 0.16667 : b.adj) * m, w / 2, hh); return 'M0 ' + hh + 'V' + r + 'A' + r + ' ' + r + ' 0 0 1 ' + r + ' 0H' + (w - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + w + ' ' + r + 'V' + hh + 'Z'; }
    if (g === 'diamond') return 'M' + w / 2 + ' 0L' + w + ' ' + hh / 2 + 'L' + w / 2 + ' ' + hh + 'L0 ' + hh / 2 + 'Z';
    if (g === 'triangle') return 'M' + w / 2 + ' 0L' + w + ' ' + hh + 'H0Z';
    if (g === 'hexagon') { r = (b.adj == null ? 0.25 : b.adj) * m; return 'M' + r + ' 0H' + (w - r) + 'L' + w + ' ' + hh / 2 + 'L' + (w - r) + ' ' + hh + 'H' + r + 'L0 ' + hh / 2 + 'Z'; }
    return 'M0 0H' + w + 'V' + hh + 'H0Z';
  }
  /* Designs made without pictures: the teacher may still add one (a button above the page). The places and what moves for
     them are in looks.js. Nothing shows until a picture is chosen, and removing it gives the page its first form back. */
  function optOf(pg, lay) { lay = lay || D().layouts[layoutOf(pg)]; return lay.opt || []; }
  function optOn(pg, o) { return !!(pg.op && pg.op[o.id] && (o.kind === 'me' ? state.me : pg.im[o.id] && pg.im[o.id].k)); }
  function picsOf(pg, lay) { lay = lay || D().layouts[layoutOf(pg)]; return lay.pics.concat(optOf(pg, lay).filter(function (o) { return optOn(pg, o); })); }
  function addPic(pg) {
    var o = optOf(pg).filter(function (x) { return !optOn(pg, x); })[0]; if (!o) return;
    var on = function () { (pg.op = pg.op || {})[o.id] = 1; render(true); save(); reselect(pg, o); };
    if (o.kind === 'me' && state.me) on(); else pick(pg, o, on);
  }
  /* which picture does this frame show? */
  function shown(pg, b) {
    var own = pg.im[b.id] || {};
    var view = { x: own.x == null ? 50 : own.x, y: own.y == null ? (b.kind === 'doc' || b.kind === 'logo' ? 50 : 0) : own.y, z: own.z || 1, fit: own.fit };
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
    var el = h('div', { 'class': 'ph' + (b.top ? ' top' : ''), 'data-b': b.id, style: 'left:' + b.x + 'mm;top:' + b.y + 'mm;width:' + b.w + 'mm;height:' + b.h + 'mm;' + (b.rot ? 'transform:rotate(' + b.rot + 'deg);' : '') });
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
      var orn = ornament(b);
      if (orn) { s.appendChild(orn); el.classList.add('has-orn'); }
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
    var el = h('div', { 'class': 'tx' + (b.cols ? ' cols' : '') + (b.bullet ? ' bul' : '') + (b.thru ? ' thru' : '') + (b.id === 'title' ? ' disp ttl' : b.size >= 12.5 && /font-weight:700/.test(b.css) && /PF Georgia/.test(b.css) ? ' disp' : '') + ' b-' + b.id, style: st });
    var inn = h('div', { 'class': 'in', contenteditable: 'true', 'data-b': b.id, 'data-ph': b.prompt, spellcheck: 'true' });
    var smp = D().pages[pg.sp], st0 = smp && D().layouts[smp.l].name === pg.ln ? smp.t[b.id] : null;
    if (st0 != null && (pg.t[b.id] == null || (/data-f="role"/.test(st0) && /^<p>English Teacher<\/p><p>(High|Middle) School<\/p>$/.test(pg.t[b.id])))) pg.t[b.id] = st0;   // work saved before this line followed "Your information"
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
    var big = !b.cols && parseFloat(getComputedStyle(el).fontSize) >= 22;
    var mails = $$('[data-f="email"]', inn);
    mails.forEach(function (m) { m.style.fontSize = ''; m.style.width = ''; m.classList.remove('two'); });
    inn.style.overflowWrap = big ? 'normal' : '';
    var over = function () { return b.cols ? inn.scrollWidth > inn.clientWidth + 1 : (inn.offsetHeight > el.clientHeight * (b.fitH || 1) + 1 || (big && inn.scrollWidth > el.clientWidth + 1)); };
    while (over() && k > 0.5) { k -= 0.03; el.style.setProperty('--k', k.toFixed(2)); }
    if (big && over()) { inn.style.overflowWrap = ''; big = false; }
    mails.forEach(function (m) {                 // an e-mail address stays in one piece: a long one is set a little smaller instead of being broken
      var room = (m.closest('p') || inn).clientWidth, w = m.offsetWidth, at = m.textContent.indexOf('@');
      if (room > 0 && w > room * 1.15 && at > 0) {       // much too long: two lines, the second starts with the @
        if (!$('wbr', m) && !inn.contains(document.activeElement)) { var tx = m.textContent; m.textContent = tx.slice(0, at); m.appendChild(h('wbr')); m.appendChild(document.createTextNode(tx.slice(at))); }
        if ($('wbr', m)) { m.classList.add('two'); m.style.width = room + 'px'; w = m.scrollWidth; }
      }
      if (room > 0 && w > room) m.style.fontSize = Math.max(0.55, Math.floor(room / w * 100) / 100) + 'em';
    });
    while (over() && k > 0.5) { k -= 0.03; el.style.setProperty('--k', k.toFixed(2)); }
    return !over();
  }
  /* tables: sizes are written so that a long table can close up (rows, then letters) before it reaches what is below it */
  function flexTable(html) {
    return html.replace(/style="([^"]*)"/g, function (_, st) {
      return 'style="' + st.replace(/(^|;)(\s*height:)([\d.]+mm)/g, '$1$2calc($3*var(--rk,1))')
        .replace(/(^|;)(\s*padding:)([\d.]+mm)/g, '$1$2calc($3*var(--pk,1))')
        .replace(/(^|;)(\s*font-size:)([\d.]+pt)/g, '$1$2calc($3*var(--tk,1))') + '"';
    });
  }
  function stiffTable(html) { return html.replace(/calc\(\s*([\d.]+(?:mm|pt))\s*\*\s*var\(--[rpt]k,\s*1\)\s*\)/g, '$1'); }
  var TIGHT = [[1, 1, 1], [0.92, 1, 1], [0.84, 0.9, 1], [0.76, 0.75, 1], [0.68, 0.6, 1], [0.6, 0.45, 1], [0.56, 0.4, 0.96], [0.52, 0.35, 0.92], [0.5, 0.3, 0.88], [0.48, 0.25, 0.84], [0.46, 0.2, 0.8], [0.44, 0.15, 0.76]];
  function fitTable(t, room) {
    var w = t.closest('.tbw'), i = 0, set = function (v) { w.style.setProperty('--rk', v[0]); w.style.setProperty('--pk', v[1]); w.style.setProperty('--tk', v[2]); };
    set(TIGHT[0]);
    while (t.offsetTop + t.offsetHeight > room + 1 && i < TIGHT.length - 1) set(TIGHT[++i]);
    return t.offsetTop + t.offsetHeight <= room + 1;
  }
  /* rows that were added or removed: the colour bands, the lines and the numbers follow the design's own table */
  function restripe(tbw, sample, always) {
    if (!sample) return;
    var rows = $$('tr', tbw), t = document.createElement('template'); t.innerHTML = inked(clean(sample));
    var sr = $$('tr', t.content), cells = function (tr) { return $$('td', tr); };
    if (sr.length < 6 || (rows.length === sr.length && !always) || !rows.length || cells(rows[0]).length !== cells(sr[0]).length) return;
    var deco = function (td) { return (td.getAttribute('style') || '').split(';').filter(function (x) { return /^\s*(background|border)/.test(x); }); };
    var key = function (tr) { return cells(tr).map(function (td) { return deco(td).join(';'); }).join('|'); };
    if (key(sr[1]) !== key(sr[3]) || key(sr[2]) !== key(sr[4])) return;
    var last = sr.length - 1;
    rows.forEach(function (tr, r) {
      if (!r) return;
      var band = sr[r % 2 ? 1 : 2], end = r === rows.length - 1;
      cells(tr).forEach(function (td, c) {
        var d = deco(cells(band)[c]);
        if (end) d = d.filter(function (x) { return !/^\s*border/.test(x); }).concat(deco(cells(sr[last])[c]).filter(function (x) { return /^\s*border/.test(x); }));
        var own = (td.getAttribute('style') || '').split(';').filter(function (x) { return x.trim() && !/^\s*(background|border)/.test(x); });
        td.setAttribute('style', own.concat(d).join(';'));
      });
    });
    if (rows.slice(1).every(function (tr) { return /^\d*$/.test(cells(tr)[0].textContent.trim()); }) && /^\d+$/.test(cells(sr[1])[0].textContent.trim()))
      rows.slice(1).forEach(function (tr, r) { var f = cells(tr)[0]; if (f.textContent.trim() !== String(r + 1)) f.textContent = r + 1; });
  }
  function fitSheet(sheet) {
    var ok = true;
    $$('.tx', sheet).forEach(function (el) { if (!fit(el)) ok = false; });
    var room = (+sheet.getAttribute('data-room') || 279.5) * PX_MM, tall = false;
    $$('.tbw table', sheet).forEach(function (t) { if (!fitTable(t, room)) tall = true; });
    var wn = $('.warn', sheet);
    if (wn) wn.textContent = tall && ok ? 'This table is too long for the page: take out a row, or use "Copy" above the page and continue there' : 'Too much text on this page: shorten it a little';
    sheet.classList.toggle('over', !ok || tall);
    if (window.PF_DRAW) window.PF_DRAW(sheet);
  }
  function fitAll() { $$('#pages .sheet').forEach(fitSheet); }

  var KINDS = [[/timetable/, 'time'], [/^my classes/, 'class'], [/^class list/, 'list'], [/^training/, 'train'], [/assessment plan/, 'plan'], [/^annual planning/, 'year'], [/^contents/, 'toc'], [/^welcome/, 'hello'], [/philosophy/, 'phil'], [/reflection/, 'refl']];
  function kindOfSheet(d, pg) {       // what this page is for, from the design's own example page
    var ln = pg.ln; if (/^Section opener/.test(ln)) return 'open'; if (ln === 'Cover') return 'cover';
    var smp = d.pages[pg.sp]; if (!smp || d.layouts[smp.l].name !== ln) return '';
    var k = typeKey(d, pg.sp).toLowerCase(), i;
    for (i = 0; i < KINDS.length; i++) if (KINDS[i][0].test(k)) return KINDS[i][1];
    return '';
  }

  function sheetEl(pg, n) {
    var d = D(), li = layoutOf(pg), lay = d.layouts[li];
    var kind = kindOfSheet(d, pg);
    var sheet = h('div', { 'class': 'sheet dn-' + d.name + ' lv-' + d.level + (window.PF_LOOKS && window.PF_LOOKS[d.name] ? ' nl' : '') + (kind ? ' k-' + kind : ''), 'data-room': lay.room });
    var small = asset('art/' + lay.art + '-s.jpg'), full = asset('art/' + lay.art + '.jpg');
    var bg = h('img', { 'class': 'bg', src: small, alt: '', draggable: 'false', decoding: 'async',
      'data-small': small, 'data-full': full, 'data-aw': lay.aw, 'data-ah': lay.ah, 'data-ab': lay.ab, 'data-sw': lay.sw, 'data-sh': lay.sh, 'data-sb': lay.sb });
    if (n > 2) bg.setAttribute('loading', 'lazy');
    sheet.appendChild(bg);
    watchSharp(sheet);
    sheet._scenes = [];
    picsOf(pg, lay).forEach(function (b) {
      if (b.scene && !shown(pg, b)) { sheet._scenes.push({ b: b, d: geomPath(b) }); return; }     // the design's own drawing; a photo put there before stays
      sheet.appendChild(picEl(pg, b));
    });
    pg.tb.forEach(function (tb, i) {
      var w = h('div', { 'class': 'tbw', 'data-i': i });
      w.innerHTML = flexTable(clean(tb));
      inkCells(w);
      var smp = D().pages[pg.sp];
      restripe(w, smp && flexTable(smp.tb[i] || ''));
      $$('td', w).forEach(function (td) { td.setAttribute('contenteditable', 'true'); });
      sheet.appendChild(w);
    });
    var moved = {};                     // words that make room for a picture the teacher added
    picsOf(pg, lay).forEach(function (b) { for (var id in b.move || {}) moved[id] = Object.assign(moved[id] || {}, b.move[id]); });
    lay.text.forEach(function (b) { sheet.appendChild(textEl(pg, moved[b.id] ? Object.assign({}, b, moved[b.id]) : b)); });
    if (lay.num) {
      var nb = lay.num;
      sheet.appendChild(h('div', { 'class': 'num', style: 'left:' + nb.x + 'mm;top:' + nb.y + 'mm;width:' + nb.w + 'mm;height:' + nb.h + 'mm;' + nb.css }, [String(n + 1)]));
    }
    sheet.appendChild(h('div', { 'class': 'warn' }, ['Too much text on this page: shorten it a little']));
    applyInfo(sheet);
    return sheet;
  }
  function pageTitle(pg) {
    var t = document.createElement('div'); t.innerHTML = clean(pg.t.title || '').replace(/<\/p>|<br\s*\/?>/gi, ' $&');
    var s = t.textContent.replace(/\s+/g, ' ').trim();
    return s || pg.ln;
  }
  function pageEl(pg, n) {
    var sec = h('section', { 'class': 'pg', 'data-id': pg.id });
    var bar = h('div', { 'class': 'pg-bar' }, [
      h('span', { 'class': 'nm' }, [(n + 1) + ' · ' + pageTitle(pg)]),
      h('button', { type: 'button', 'class': 'zoom', 'data-pact': 'zoom', title: 'Make this page bigger or smaller' }, ['Zoom']),
      h('button', { type: 'button', 'data-pact': 'up', title: 'Move this page up', 'aria-label': 'Move this page up' }, ['↑']),
      h('button', { type: 'button', 'data-pact': 'down', title: 'Move this page down', 'aria-label': 'Move this page down' }, ['↓']),
      h('button', { type: 'button', 'data-pact': 'dup', title: 'Make a copy of this page' }, ['Copy']),
      h('button', { type: 'button', 'data-pact': 'del', title: 'Delete this page' }, ['Delete'])
    ]);
    var dk = kindOfPage(pg, docKinds());
    if (dk) bar.insertBefore(h('button', { type: 'button', 'class': 'many', 'data-pact': 'docs', title: 'Add many ' + dk.name.toLowerCase() + ' at once' }, ['+ Add many']), bar.children[1]);
    var free = optOf(pg).filter(function (o) { return !optOn(pg, o); });
    if (free.length) bar.insertBefore(h('button', { type: 'button', 'class': 'addpic', 'data-pact': 'pic', title: free[0].kind === 'me' ? 'This design has no pictures. You can add your photo here if you want one.' : 'This design has no pictures. You can add one to each part of this page if you want.' }, [free[0].kind === 'me' ? '+ Add your photo' : '+ Add a picture']), bar.children[1]);
    if (n === 0) $('[data-pact=up]', bar).disabled = true;
    if (n === state.pages.length - 1) $('[data-pact=down]', bar).disabled = true;
    var wrap = h('div', { 'class': 'sheet-wrap' }, [sheetEl(pg, n)]);
    sec.appendChild(bar); sec.appendChild(wrap);
    sec.appendChild(h('button', { type: 'button', 'class': 'add-here', 'data-pact': 'add' }, ['+ Add a page here']));
    return sec;
  }

  /* ------------------------------------------------------------------ contents that follow the pages
     The Contents page and each section opener list the pages of their section. The lists are rewritten when
     pages are added, moved or deleted. A list the teacher rewrote by hand is left alone. */
  function plain(html) { var t = document.createElement('div'); t.innerHTML = clean(html || '').replace(/<\/p>|<br\s*\/?>/gi, ' $&'); return t.textContent.replace(/\s+/g, ' ').trim(); }
  function paras(html) { return (html || '').match(/<p[\s\S]*?<\/p>/g) || []; }
  function shell(p) { var m = /^(<p[^>]*>(?:<span[^>]*>)*)[\s\S]*?((?:<\/span>)*<\/p>)$/.exec(p || ''); return m ? [m[1], m[2]] : ['<p>', '</p>']; }
  function entryName(t) {
    t = t.replace(/^Sample\s+/i, '');
    return t.replace(/(\S+)/g, function (w, _, at) { return at > 0 && /^[A-Z][a-z]+$/.test(w) ? w.toLowerCase() : w; });
  }
  function sectionLists() {
    var d = D(), kinds = docKinds(), secs = [], cur = null;
    state.pages.forEach(function (pg, at) {
      if (/^Section opener/.test(pg.ln)) { cur = { pg: pg, items: [] }; secs.push(cur); return; }
      if (!cur || pg.ln === 'Contents' || pg.ln === 'Cover') return;
      var name = entryName(pageTitle(pg)), k = kindOfPage(pg, kinds), unit = null;
      if (k) {
        var cap = captionBox(k.l), m = cap && /\bUnit\s+(\d+)/i.exec(plain(pg.t[cap.id]));
        if (m) unit = m[1];
      }
      var key = unit ? name + '|' + unit : name, last = cur.items[cur.items.length - 1];
      if (last && last.key === key) last.n++;
      else cur.items.push({ key: key, name: name, unit: unit, n: 1, at: at + 1, doc: !!k });
    });
    return secs.map(function (s) {
      // "Lesson plan" x 12 of Unit 4 -> "Lesson plans, Unit 4 (12)"
      var labels = s.items.map(function (it) {
        var pp = ', p. ' + it.at + (it.n > 1 ? '\u2013' + (it.at + it.n - 1) : '');
        if (it.unit) return it.name + 's, Unit ' + it.unit + pp;
        return it.name + (it.doc && it.n > 1 && !/s$/.test(it.name) ? 's' : '') + pp;
      });
      return { pg: s.pg, labels: labels };
    });
  }
  function norm(s) { return s.toLowerCase().replace(/\bsample\s+/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function syncContents() {
    if (!state || !D()) return false;
    var secs = sectionLists(), changed = false, memo = state.toc || (state.toc = {});
    function mine(id, now) { return memo[id] == null ? true : norm(now) === norm(memo[id]); }   // untouched since the maker wrote it
    secs.forEach(function (s, i) {
      // the opener's own list: one line per entry
      var lay = D().layouts[layoutOf(s.pg)], boxes = lay.text.filter(function (b) { return b.id !== 'title'; }).sort(function (a, b) { return a.y - b.y; });
      var listBox = null;
      boxes.forEach(function (b) { if (!listBox && paras(s.pg.t[b.id]).length > 1) listBox = b; });
      if (!listBox) listBox = D().pages[s.pg.sp] && boxes.filter(function (b) { return paras(D().pages[s.pg.sp].t[b.id]).length > 1; })[0];
      if (listBox) {
        var old = s.pg.t[listBox.id] || '', id = 'o' + s.pg.id, want = s.labels.join(' ');
        if (mine(id, plain(old)) && norm(plain(old)) !== norm(want) && s.labels.length) {
          var sh = shell(paras(old)[0]);
          s.pg.t[listBox.id] = s.labels.map(function (l) { return sh[0] + esc(l) + sh[1]; }).join('');
          changed = true;
          memo[id] = plain(s.pg.t[listBox.id]);
        }
        else if (norm(plain(old)) === norm(want)) memo[id] = plain(old);
      }
    });
    state.pages.forEach(function (pg) {
      if (pg.ln !== 'Contents') return;
      var lay = D().layouts[layoutOf(pg)];
      var lists = lay.text.filter(function (b) { return paras((D().pages[pg.sp] || { t: {} }).t[b.id]).length === 2; }).sort(function (a, b) { return a.y - b.y; });
      lists.forEach(function (b, i) {
        var s = secs[i]; if (!s) return;
        var ps = paras(pg.t[b.id]), old = ps.length > 1 ? plain(ps[ps.length - 1]) : '', id = 'c' + pg.id + b.id, want = s.labels.join('  ·  ');
        if (ps.length && mine(id, old) && norm(old) !== norm(want) && s.labels.length) {
          var sh = shell(ps[ps.length - 1] || ps[0]);
          pg.t[b.id] = ps[0] + sh[0] + esc(want) + sh[1];
          changed = true;
          var np = paras(pg.t[b.id]);
          memo[id] = np.length > 1 ? plain(np[np.length - 1]) : '';
        }
        else if (norm(old) === norm(want)) memo[id] = old;
      });
    });
    return changed;
  }
  function render(keepScroll) {
    try { syncContents(); } catch (x) {}
    var y = window.scrollY, box = $('#pages');
    box.textContent = '';
    state.pages.forEach(function (pg, i) { box.appendChild(pageEl(pg, i)); });
    setSel(null);
    fitSoon();
    if (keepScroll) window.scrollTo(0, y);
    if (guide) { guide.update(); stripSoon(); }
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
    var full = document.documentElement.clientWidth, w = Math.min(wide() ? Math.min(full, 1500) - 454 : full - 16, 900);      // beside the pages: the strip and the list
    document.documentElement.style.setProperty('--s', Math.min(1.1, w / (210 * PX_MM)).toFixed(4));
    sharpenSeen();
  }
  /* The page artwork comes in two weights: a light copy for the normal view, and the template's own 300 dpi
     picture, taken only for pages on screen that are shown larger than the light copy can fill sharply
     (zoomed pages, large or dense screens). */
  var sharpIO = null, sharpT = 0;
  function sharpen(sheet) {
    var bg = sheet.querySelector('img.bg'); if (!bg || bg.getAttribute('data-up')) return;
    var need = sheet.getBoundingClientRect().width * (window.devicePixelRatio || 1) * ((window.visualViewport && window.visualViewport.scale) || 1);
    if (need <= (+bg.getAttribute('data-sw') || 1240) * 1.08) return;
    bg.setAttribute('data-up', '1');
    var im = new Image();
    im.onload = function () { bg.removeAttribute('loading'); bg.src = im.src; };
    im.onerror = function () { bg.removeAttribute('data-up'); };
    im.src = bg.getAttribute('data-full');
  }
  function watchSharp(sheet) {
    if (!('IntersectionObserver' in window)) return;
    if (!sharpIO) sharpIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target._seen = e.isIntersecting; if (e.isIntersecting) sharpen(e.target); });
    }, { rootMargin: '300px' });
    sharpIO.observe(sheet);
  }
  function sharpenSeen() {
    clearTimeout(sharpT);
    sharpT = setTimeout(function () { $$('.sheet').forEach(function (sh) { if (sh._seen) sharpen(sh); }); }, 250);
  }
  function scaleOf(node) { var sh = node.closest('.sheet'); return sh ? sh.getBoundingClientRect().width / (210 * PX_MM) : 1; }
  function zoom(sec, on, target) {
    $$('.pg.zoomed').forEach(function (x) { if (x !== sec) x.classList.remove('zoomed'); });
    sec.classList.toggle('zoomed', on);
    var b = $('.pg-bar .zoom', sec); if (b) b.textContent = on ? 'Whole page' : 'Zoom';
    sharpenSeen();
    if (on && target) requestAnimationFrame(function () { target.scrollIntoView({ block: 'center', inline: 'center' }); });
  }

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
      pg.tb[+tbw.getAttribute('data-i')] = stiffTable(clean(c.innerHTML));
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
      pg.tb[+tbw.getAttribute('data-i')] = stiffTable(clean(c.innerHTML));
    });
    fitSheet(sh);
  }
  function setInfo(f, v) {
    state.info[f] = v;
    $$('.sheet').forEach(function (sh) {
      if (!$('[data-f="' + f + '"]', sh)) return;
      applyInfo(sh); storeSheet(sh);
    });
    if (f === 'name' && !state.me) { clearTimeout(iniT); iniT = setTimeout(function () { render(true); }, 700); }   // initials in empty "my photo" frames
    save();
  }
  var iniT;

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
    inp.setAttribute('accept', b && b.kind === 'doc' ? 'image/*,application/pdf,.pdf' : 'image/*');
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      if (b && b.kind === 'doc' && isPdf({ file: f })) {
        var kk = docKinds(), kd = kindOfPage(pg, kk) || kk[0];
        if (kd) { addDocs(kd, [{ file: f, label: labelOf(f.name) }], { first: pg }).then(function () { if (cb) cb(); }); return; }
      }
      storeImage(f, b ? b.kind : 'me').then(function (meta) {
        if (b && b.kind === 'doc') unsample(pg);
        if (!b || b.kind === 'me') { state.me = meta; drawMe(); render(true); }
        else { pg.im[b.id] = { k: meta.k, w: meta.w, h: meta.h, x: 50, y: b.kind === 'doc' ? 50 : 0, z: 1, fit: b.kind === 'doc' ? 1 : 0 }   /* a new photo starts from its top: no head cut off */; rerenderPage(pg); }
        save();
        if (cb) cb();
        var weak = b && b.kind !== 'me' ? dpiOf(b, shown(pg, b)) < WEAK : state.pages.some(function (q) { return picsOf(q).some(function (x) { return x.kind === 'me' && dpiOf(x, shown(q, x)) < WEAK; }); });
        if (weak) toast('This picture is small (' + meta.w + ' × ' + meta.h + ' pixels), so it will look blurred on paper. Use the original photo from your phone if you have it.');
      }).catch(function (err) { if (err && err.message === 'damaged') { say('This photo is damaged', '"' + f.name + '" was not copied completely: part of the picture is missing. Copy or download it again, then add it.'); return; } say('This file could not be opened', '"' + f.name + '": ' + (/\.(heic|heif)$/i.test(f.name) ? 'this browser cannot open HEIC photos from an iPhone. Send or save the photo as JPG first.' : b && b.kind === 'doc' ? 'choose a PDF or a picture file (JPG or PNG). Save Word and PowerPoint files as PDF first.' : 'choose a photo or a picture file (JPG or PNG).')); });
    };
    inp.click();
  }
  function reselect(pg, b) {
    var el = $('.pg[data-id="' + pg.id + '"] .ph[data-b="' + b.id + '"]');
    if (el) setSel({ pg: pg, b: b, el: el }); else setSel(null);
  }

  /* ------------------------------------------------------------------ dialogs */
  function modal(build, stay) {
    var m = $('#modal'), box = $('#modalBox');
    m._stay = !!stay;
    box.textContent = '';
    build(box, function () { m.hidden = true; });
    m.hidden = false;
  }
  var toastT = 0;
  function toast(text, label, fn) {
    var t = $('#toast');
    if (!t) { t = h('div', { id: 'toast', 'class': 'toast', role: 'status' }); document.body.appendChild(t); }
    t.textContent = '';
    t.appendChild(h('span', {}, [text]));
    if (label) { var b = h('button', { type: 'button' }, [label]); b.onclick = function () { t.hidden = true; fn(); }; t.appendChild(b); }
    t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 12000);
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
  /* hand a file to the visitor: the browser's own download, or the host's save box when the page is shown inside Claude */
  var hostSave = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { hostSave = d; }, function () {});
  function download(blob, name) {
    if (hostSave) return hostSave.save({ filename: name, data: blob });
    if (FRAMED) return Promise.reject({ code: 'unavailable' });
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    return Promise.resolve();
  }
  function fileName() {
    var n = (state.info.name || '').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    return 'Teaching portfolio' + (n ? ' - ' + n : '');
  }
  var pdfSize = 'A4';
  function makePdf(size, quality) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setSel(null);
    fitAll();
    modal(function (box, close) {
      var line = h('p', {}, ['Getting ready…']);
      box.appendChild(h('h2', {}, ['Making your PDF']));
      box.appendChild(line);
      box.appendChild(h('p', { 'class': 'muted small' }, ['It is made on your device. Keep this page open.']));
      var end = function () { var ok = h('button', { type: 'button', 'class': 'btn gold' }, ['OK']); ok.onclick = close; box.appendChild(h('div', { 'class': 'row' }, [ok])); };
      window.PF_PDF.make($$('#pages .sheet'), { size: size, quality: quality || 'best', title: fileName() }, function (i, n) { line.textContent = 'Page ' + i + ' of ' + n; })
        .then(function (blob) {
          var again = null;
          var save = function () {
            return download(blob, fileName() + ' (' + size + ').pdf').then(function () {
              line.textContent = 'Done. Your PDF is in your downloads.'; guide.got();
              if (again) again.hidden = true;
            }, function (e) {
              var c = e && e.code;
              if (c === 'declined' || c === 'rate_limited') {
                line.textContent = 'Your PDF is ready, but it is not saved yet.';
                if (!again) { again = h('button', { type: 'button', 'class': 'btn line' }, ['Save the PDF']); again.onclick = save; box.appendChild(again); }
              } else line.textContent = 'Your PDF is ready, but this preview cannot save files here. Open the preview in a browser, or on a computer.';
            });
          };
          return save().then(end);
        })
        .catch(function () {
          line.textContent = 'The PDF could not be made on this device. Try again, or try on a computer.';
          end();
        });
    });
  }

  /* short list of what is still example text, shown beside the download buttons */
  var FIELD = { name: 'your name', school: 'your school', directorate: 'your directorate', academy: 'your academy', email: 'your email', phone: 'your phone number', city: 'your city' };
  function bare(html) {
    var t = document.createElement('div'); t.innerHTML = clean(html || '');
    $$('[data-f]', t).forEach(function (x) { x.parentNode.removeChild(x); });
    return t.textContent.replace(/\s+/g, '').toLowerCase();
  }
  function untouched(pg) {            // a page whose tables, or whose whole text, are still the design's example
    var sp = pg && D().pages[pg.sp];
    if (!sp || typeKey(D(), pg.sp) == null || /^(Cover|Contents|Section opener)/.test(pg.ln)) return false;
    if (D().layouts[sp.l].pics.some(function (b) { return b.kind === 'doc'; })) return false;
    if (pg.tb.length) return pg.tb.every(function (tb, i) { return sp.tb[i] != null && bare(tb) === bare(sp.tb[i]); });
    var ids = Object.keys(sp.t).filter(function (id) { return id !== 'title' && bare(sp.t[id]).length > 12; });
    return ids.length > 0 && ids.every(function (id) { return bare(pg.t[id]) === bare(sp.t[id]); });
  }
  function unfilled() {
    var out = [], miss = {}, order = ['name', 'school', 'directorate', 'academy', 'email', 'phone', 'city'];
    $$('#pages [data-f]').forEach(function (sp) { var f = sp.getAttribute('data-f'); if (sp.getAttribute('data-d') === sp.textContent) miss[f] = 1; });
    var m = order.filter(function (f) { return miss[f]; }).map(function (f) { return FIELD[f]; });
    if (m.length) out.push('Still the example: ' + m.join(', ') + '. Fill them in under "Your information".');
    var ex = [];
    $$('#pages .pg').forEach(function (pg, i) {
      var t = '';
      $$('.tx .in, .tbw td', pg).forEach(function (e) { t += ' ' + e.textContent; });
      if (/20XX|name@email\.com|Replace this text|Write here|Title of the|Name of the platform|Change the units to match/.test(t) || untouched(state.pages[i])) ex.push(i + 1);
    });
    if (ex.length) out.push('The example content is still on page' + (ex.length > 1 ? 's ' : ' ') + ex.join(', ') + '. Change it to yours or delete the page.');
    var docs = $$('#pages .ph.none').filter(function (p) { return /document/.test(p.textContent); }).length;
    var wk = weakPages();
    if (wk.length) out.push('A small picture will look blurred on page' + (wk.length > 1 ? 's ' : ' ') + wk.join(', ') + '. Use a larger photo if you can.');
    if (docs) out.push(docs + (docs === 1 ? ' document page is' : ' document pages are') + ' empty. Add the document or delete the page.');
    return out;
  }
  var estRun = 0;
  function pdfMenu(open) {
    var m = $('#pdfMenu');
    if (open) {
      var over = $$('.sheet.over').length, w = $('#pdfWarn'), lines = unfilled();
      if (over) lines.unshift(over + (over === 1 ? ' page has' : ' pages have') + ' too much text or a table that is too long (red label). It would be cut or cover what is below: shorten it first.');
      $$('#pdfMenu [data-act=pdf-a4], #pdfMenu [data-act=pdf-a3]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-act') === (pdfSize === 'A3' ? 'pdf-a3' : 'pdf-a4')); });
      var ss = $('#pdfStdSize'), sb = $('#pdfBestSize'), mine = ++estRun;
      ss.textContent = sb.textContent = '';
      window.PF_PDF.estimate($$('#pages .sheet'), pdfSize).then(function (e) {
        if (mine !== estRun) return;
        var mb = function (n) { n = n / 1e6; return 'about ' + (n < 10 ? Math.max(1, Math.round(n * 2) / 2) : Math.round(n)) + ' MB'; };
        ss.textContent = mb(e.std); sb.textContent = mb(e.best);
      }).catch(function () {});
      w.hidden = !lines.length;
      w.textContent = lines.length ? 'Before you download:\n' + lines.map(function (l) { return '• ' + l; }).join('\n') : '';
    }
    m.hidden = !open;
  }
  function addDialog(after) {
    var d = D(), seen = {};
    modal(function (box, close) {
      box.appendChild(h('h2', {}, ['Add a page']));
      box.appendChild(h('p', { 'class': 'muted' }, ['Choose the kind of page. It is added below the page you were on, with example text you can change, title included.']));
      var list = h('div', { 'class': 'types' });
      d.pages.forEach(function (p, i) {
        var ln = d.layouts[p.l].name;
        if (ln === 'Cover' || ln === 'Contents') return;
        var nm = plain(p.t.title).split('\u00b7')[0].replace(/^Sample\s+/i, '').trim();
        if (/^Section opener/.test(ln)) nm = 'Section title page: ' + nm;
        else { nm = nm.replace(/^(My|Our)\s+/i, ''); nm = nm.charAt(0).toUpperCase() + nm.slice(1); }
        if (p.tb.length) nm += ' (table)';
        else if (d.layouts[p.l].pics.some(function (x) { return x.kind === 'doc'; })) nm += ' (a document or scan)';
        if (seen[nm]) return;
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


  /* ------------------------------------------------------------------ many documents at once
     Lesson plans, worksheets, tests and certificates: the teacher chooses many files together (pictures or PDFs),
     or picks plans from the website's library. Every sheet becomes one portfolio page of the right kind. */
  var ROOT = 'vendor/';
  function root(path) { return FILES && FILES['@' + path] ? FILES['@' + path] : path; }
  var pdfLib = null;
  function loadPdfLib() {
    if (pdfLib) return pdfLib;
    pdfLib = new Promise(function (res, rej) {
      var s = h('script', { src: root(ROOT + 'pdf.min.js') });
      s.onload = function () {
        var lib = window.pdfjsLib;
        if (!lib) { rej(new Error('pdf')); return; }
        lib.GlobalWorkerOptions.workerSrc = root(ROOT + 'pdf.worker.min.js');
        res(lib);
      };
      s.onerror = function () { pdfLib = null; rej(new Error('pdf')); };
      document.head.appendChild(s);
    });
    return pdfLib;
  }
  /* the kinds of document page this design has: [{ i: sample page, name: 'Lesson plans', one: 'Lesson plan' }] */
  function unsample(pg) { if (pg.t.title) pg.t.title = pg.t.title.replace(/(>|^)\s*Sample\s+(?=\S)/, '$1'); }
  function docKinds() {
    var d = D(), out = [];
    d.pages.forEach(function (p, i) {
      var lay = d.layouts[p.l];
      if (!lay.pics.some(function (b) { return b.kind === 'doc'; })) return;
      var t = pageTitle({ t: p.t, ln: lay.name }).replace(/^Sample\s+/i, '');
      var one = t.replace(/s$/, ''), low = one.toLowerCase(); one = one.charAt(0) + low.slice(1);
      out.push({ i: i, l: p.l, one: one, name: one + 's', low: low });
    });
    return out;
  }
  function kindOfPage(pg, kinds) {
    for (var i = 0; i < kinds.length; i++) if (pg.sp === kinds[i].i && D().layouts[D().pages[kinds[i].i].l].name === pg.ln) return kinds[i];
    return null;
  }
  function docFrame(l) { return D().layouts[l].pics.filter(function (b) { return b.kind === 'doc'; })[0]; }
  function captionBox(l) {       // the small line under the frame: the last text box below it
    var f = docFrame(l), best = null;
    D().layouts[l].text.forEach(function (b) { if (b.id !== 'title' && b.y >= f.y + f.h - 2 && (!best || b.y > best.y)) best = b; });
    return best;
  }
  /* canvas -> stored picture; wide sheets are turned so that they fill a tall page */
  function storeCanvas(c, turn) {
    var out = c;
    if (turn && c.width > c.height * 1.12) {
      out = document.createElement('canvas'); out.width = c.height; out.height = c.width;
      var g = out.getContext('2d'); g.translate(0, out.height); g.rotate(-Math.PI / 2); g.drawImage(c, 0, 0);
    }
    return new Promise(function (res, rej) {
      out.toBlob(function (b) {
        if (!b) { rej(new Error('canvas')); return; }
        var key = uid(), meta = { k: key, w: out.width, h: out.height };
        urls[key] = URL.createObjectURL(b);
        c.width = c.height = 1; out.width = out.height = 1;
        DB.set('img:' + key, b).then(function (ok) { if (!ok) setTimeout(saveFailed, 700); res(meta); });
      }, 'image/jpeg', 0.88);
    });
  }
  function isPdf(src) { return src.pdf != null ? src.pdf : src.file ? (/pdf/i.test(src.file.type) || /\.pdf$/i.test(src.file.name)) : /\.pdf($|\?)/i.test(src.url); }
  function bytesOf(src) {
    if (src.file) return src.file.arrayBuffer();
    return fetch(src.url).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.arrayBuffer(); });
  }
  /* one source (file or library entry) -> sheets, handed over one by one so that memory stays low */
  function sheetsOf(src, turn, each) {
    if (!isPdf(src)) {
      var job = src.file ? Promise.resolve(src.file) : fetch(src.url).then(function (r) { return r.blob(); });
      return job.then(readImage).then(function (r) {
        var w = r.im.naturalWidth, hh = r.im.naturalHeight, k = Math.min(1, 2200 / Math.max(w, hh));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hh * k);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(r.im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(r.u);
        return storeCanvas(c, turn);
      }).then(function (meta) { return each(meta, 1, 1); });
    }
    return Promise.all([loadPdfLib(), bytesOf(src)]).then(function (a) {
      return a[0].getDocument({ data: new Uint8Array(a[1]), isEvalSupported: false }).promise;
    }).then(function (doc) {
      var n = doc.numPages, chain = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) {
        chain = chain.then(function () { return doc.getPage(i); }).then(function (page) {
          var v0 = page.getViewport({ scale: 1 }), sc = Math.min(2000 / Math.max(v0.width, v0.height), 4);
          var v = page.getViewport({ scale: sc }), c = document.createElement('canvas');
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          return page.render({ canvasContext: g, viewport: v }).promise.then(function () { page.cleanup(); return storeCanvas(c, turn); });
        }).then(function (meta) { return each(meta, i, n); });
      })(i);
      return chain.then(function () { return doc.destroy(); });
    });
  }
  /* add the sources as pages of one kind. `first` (optional) is an empty page to fill before new ones are made */
  function addDocs(kind, sources, opt) {
    opt = opt || {};
    var kinds = docKinds();
    kind = kinds.filter(function (k) { return k.i === kind.i; })[0] || kind;
    var d = D(), frame = docFrame(kind.l), cap = captionBox(kind.l);
    var made = 0, failed = [], locked = [], cancelled = false;
    // empty pages of this kind are filled first; new pages go after the last page of this kind
    var empties = state.pages.filter(function (pg) { return kindOfPage(pg, kinds) === kind && !(pg.im[frame.id] && pg.im[frame.id].k); });
    if (opt.first) { empties = empties.filter(function (p) { return p !== opt.first; }); empties.unshift(opt.first); }
    var last = null;
    state.pages.forEach(function (pg) { if (kindOfPage(pg, kinds) === kind) last = pg; });
    if (opt.first) last = opt.first;
    return new Promise(function (done) {
      modal(function (box, close) {
        var line = h('p', {}, ['Getting ready…']);
        box.appendChild(h('h2', {}, ['Adding your ' + kind.name.toLowerCase()]));
        box.appendChild(line);
        box.appendChild(h('p', { 'class': 'muted small' }, ['Everything is prepared on your device. Keep this page open.']));
        var stop = h('button', { type: 'button', 'class': 'btn line' }, ['Stop']);
        stop.onclick = function () { cancelled = true; stop.disabled = true; };
        var row = h('div', { 'class': 'row' }, [stop]); box.appendChild(row);
        var chain = Promise.resolve();
        sources.forEach(function (src, si) {
          chain = chain.then(function () {
            if (cancelled) return;
            line.textContent = 'File ' + (si + 1) + ' of ' + sources.length + ': ' + src.label;
            return sheetsOf(src, opt.turn !== false, function (meta, i, n) {
              var pg = empties.shift();
              if (!pg) {
                pg = pageFromSample(d, kind.i);
                state.pages.splice((last ? state.pages.indexOf(last) : state.pages.length - 1) + 1, 0, pg);
              }
              last = pg; unsample(pg);
              pg.im[frame.id] = { k: meta.k, w: meta.w, h: meta.h, x: 50, y: 50, z: 1, fit: 1 };
              if (cap) pg.t[cap.id] = '<p>' + esc(src.label + (n > 1 ? ' · page ' + i + ' of ' + n : '')) + '</p>';
              made++;
              if (n > 1) line.textContent = 'File ' + (si + 1) + ' of ' + sources.length + ': ' + src.label + ' (page ' + i + ' of ' + n + ')';
            }).catch(function (e) { (e && e.name === 'PasswordException' ? locked : failed).push(src.file ? src.file.name : src.label); });
          });
        });
        chain.then(function () {
          render(true); saveNow();
          row.textContent = '';
          line.textContent = made + (made === 1 ? ' page was added' : ' pages were added') + (cancelled ? ' before you stopped.' : '.') +
            (locked.length ? ' Locked with a password, so it could not be opened: ' + locked.join(', ') + '. Save a copy without the password first.' : '') +
            (failed.length ? ' Could not be read: ' + failed.join(', ') + '. ' + why(failed) : '');
          var ok = h('button', { type: 'button', 'class': 'btn gold' }, ['OK']);
          ok.onclick = function () { close(); if (last) { var el = $('.pg[data-id="' + last.id + '"]'); if (el) el.scrollIntoView({ block: 'start' }); } done(made); };
          row.appendChild(ok);
        });
      }, true);
    });
  }
  function why(names) {
    var t = names.join(' ');
    if (/\.(docx?|pptx?|odt|odp|rtf)\b/i.test(t)) return 'Save Word and PowerPoint files as PDF first, then add the PDF.';
    if (/\.(heic|heif)\b/i.test(t)) return 'This browser cannot open HEIC photos from an iPhone. Send or save the photo as JPG first.';
    return 'Use PDF files or pictures (JPG or PNG).';
  }
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function labelOf(name) { return name.replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim(); }

  /* the dialog: kind, then "Upload mine" or "From the library" */
  function docsDialog(preKind) {
    var kinds = docKinds();
    if (!kinds.length) { say('Not in this design', 'This design has no document pages.'); return; }
    var LIB = window.PF_LIBRARY || null;
    var kind = (preKind && kinds.filter(function (k) { return k.i === preKind.i; })[0]) || kinds[0], tab = 'mine', files = [], pickSet = {};
    modal(function (box, close) {
      function draw() {
        box.textContent = '';
        box.appendChild(h('h2', {}, ['Add documents']));
        box.appendChild(h('p', { 'class': 'muted' }, ['Each sheet becomes one page of your portfolio, in your design. The page numbers and the contents page follow by themselves.']));
        var ks = h('div', { 'class': 'chips sm' });
        kinds.forEach(function (k) {
          var b = h('button', { type: 'button', 'class': 'chip' + (k === kind ? ' on' : '') }, [k.name]);
          b.onclick = function () { kind = k; draw(); };
          ks.appendChild(b);
        });
        box.appendChild(ks);
        var isPlan = /lesson plan/.test(kind.low);
        if (LIB && isPlan) {
          var tabs = h('div', { 'class': 'tabs' });
          [['mine', 'Upload mine'], ['lib', 'From the library']].forEach(function (t) {
            var b = h('button', { type: 'button', 'class': tab === t[0] ? 'on' : '' }, [t[1]]);
            b.onclick = function () { tab = t[0]; draw(); };
            tabs.appendChild(b);
          });
          box.appendChild(tabs);
        } else tab = 'mine';
        var turn = h('input', { type: 'checkbox', id: 'docTurn' }); turn.checked = true;
        var go = h('button', { type: 'button', 'class': 'btn gold' }, ['Add']);
        var no = h('button', { type: 'button', 'class': 'btn line' }, ['Cancel']); no.onclick = close;
        if (tab === 'mine') {
          var inp = h('input', { type: 'file', accept: 'image/*,application/pdf,.pdf', multiple: 'multiple', hidden: 'hidden' });
          var choose = h('button', { type: 'button', 'class': 'btn line wide' }, [files.length ? 'Choose more files' : 'Choose files (PDF or pictures, as many as you like)']);
          choose.onclick = function () { inp.value = ''; inp.click(); };
          inp.onchange = function () {
            var add = Array.prototype.slice.call(inp.files || []);
            add.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
            files = files.concat(add); draw();
          };
          box.appendChild(inp); box.appendChild(choose);
          if (files.length) {
            var list = h('ol', { 'class': 'flist' });
            files.forEach(function (f, i) {
              var up = h('button', { type: 'button', title: 'Move up', 'aria-label': 'Move up' }, ['↑']);
              var dn = h('button', { type: 'button', title: 'Move down', 'aria-label': 'Move down' }, ['↓']);
              var rm = h('button', { type: 'button', title: 'Remove', 'aria-label': 'Remove' }, ['×']);
              up.disabled = i === 0; dn.disabled = i === files.length - 1;
              up.onclick = function () { files.splice(i - 1, 0, files.splice(i, 1)[0]); draw(); };
              dn.onclick = function () { files.splice(i + 1, 0, files.splice(i, 1)[0]); draw(); };
              rm.onclick = function () { files.splice(i, 1); draw(); };
              list.appendChild(h('li', {}, [h('span', {}, [f.name]), up, dn, rm]));
            });
            box.appendChild(list);
            box.appendChild(h('p', { 'class': 'muted small' }, ['They are added in this order. Word and PowerPoint files: save them as PDF first.']));
          }
          go.textContent = files.length ? 'Add ' + files.length + (files.length === 1 ? ' file' : ' files') : 'Add';
          go.disabled = !files.length;
          go.onclick = function () {
            var srcs = files.map(function (f) { return { file: f, label: labelOf(f.name) }; });
            addDocs(kind, srcs, { turn: turn.checked });
          };
        } else {
          libraryPicker(box, LIB, pickSet, function (n) { go.textContent = n ? 'Add ' + n + (n === 1 ? ' lesson plan' : ' lesson plans') : 'Add'; go.disabled = !n; });
          go.onclick = function () {
            var srcs = LIB.items.filter(function (it) { return pickSet[it.f]; }).map(function (it) {
              return { url: root(LIB.base + it.f), pdf: /\.pdf$/i.test(it.f), label: it.book + ' · Unit ' + it.u + ' · Lesson ' + it.n + ': ' + it.t + ' (' + it.fw + ')' };
            });
            addDocs(kind, srcs, { turn: turn.checked });
          };
        }
        box.appendChild(h('label', { 'class': 'check', 'for': 'docTurn' }, [turn, ' Turn wide pages so they fill the page']));
        box.appendChild(h('div', { 'class': 'row' }, [no, go]));
      }
      draw();
    }, true);
  }
  /* library: book, framework, then units to tick */
  function libraryPicker(box, LIB, pickSet, onCount) {
    var books = [], fws = [];
    LIB.items.forEach(function (it) { if (books.indexOf(it.book) < 0) books.push(it.book); if (fws.indexOf(it.fw) < 0) fws.push(it.fw); });
    fws = Object.keys(LIB.frameworks || {}).filter(function (f) { return fws.indexOf(f) >= 0; }).concat(fws.filter(function (f) { return !(LIB.frameworks || {})[f]; }));
    var st = libraryPicker.st || (libraryPicker.st = { book: books[0], fw: fws[0] });
    if (books.indexOf(st.book) < 0) st.book = books[0];
    var wrap = h('div', { 'class': 'lib' });
    function count() { var n = 0; for (var k in pickSet) if (pickSet[k]) n++; onCount(n); }
    function draw() {
      wrap.textContent = '';
      var sb = h('select', { 'aria-label': 'Textbook' }), sf = h('select', { 'aria-label': 'Framework' });
      books.forEach(function (b) { var o = h('option', { value: b }, [b]); if (b === st.book) o.selected = true; sb.appendChild(o); });
      fws.forEach(function (f) { var o = h('option', { value: f }, [LIB.frameworks[f] || f]); if (f === st.fw) o.selected = true; sf.appendChild(o); });
      sb.onchange = function () { st.book = sb.value; for (var k in pickSet) delete pickSet[k]; draw(); };
      sf.onchange = function () { st.fw = sf.value; for (var k in pickSet) delete pickSet[k]; draw(); };
      wrap.appendChild(h('div', { 'class': 'lib-row' }, [h('label', {}, ['Textbook ', sb]), h('label', {}, ['Lesson plan style ', sf])]));
      var units = {}, order = [];
      LIB.items.forEach(function (it) {
        if (it.book !== st.book || it.fw !== st.fw) return;
        if (!units[it.u]) { units[it.u] = []; order.push(it.u); }
        units[it.u].push(it);
      });
      var all = h('button', { type: 'button', 'class': 'link' }, ['Tick every unit']);
      all.onclick = function () { order.forEach(function (u) { units[u].forEach(function (it) { pickSet[it.f] = 1; }); }); draw(); };
      wrap.appendChild(all);
      order.forEach(function (u) {
        var its = units[u], on = its.filter(function (it) { return pickSet[it.f]; }).length;
        var cb = h('input', { type: 'checkbox' }); cb.checked = on === its.length; cb.indeterminate = on > 0 && on < its.length;
        cb.onchange = function () { its.forEach(function (it) { if (cb.checked) pickSet[it.f] = 1; else delete pickSet[it.f]; }); draw(); };
        var det = h('details', {}, [h('summary', {}, [h('label', { 'class': 'check' }, [cb, ' Unit ' + u + (its[0].un ? ' · ' + its[0].un : '') + ' (' + its.length + ' lessons)'])])]);
        its.forEach(function (it) {
          var c = h('input', { type: 'checkbox' }); c.checked = !!pickSet[it.f];
          c.onchange = function () { if (c.checked) pickSet[it.f] = 1; else delete pickSet[it.f]; count(); cb.checked = its.every(function (x) { return pickSet[x.f]; }); };
          det.appendChild(h('label', { 'class': 'check sub' }, [c, ' ' + it.n + '. ' + it.t]));
        });
        wrap.appendChild(det);
      });
      if (LIB.note) wrap.appendChild(h('p', { 'class': 'muted small' }, [LIB.note]));
      count();
    }
    draw();
    box.appendChild(wrap);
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
      download(blob, 'My portfolio - saved work.json').catch(function (e) {
        if (!e || e.code !== 'declined') say('The file was not saved', 'This preview cannot save files here. Open it in a browser, or on a computer.');
      });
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
    s.pages.forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var np = { id: uid(), sp: +p.sp || 0, ln: String(p.ln || ''), t: {}, tb: [], im: {} };
      for (var k in p.t || {}) if (/^\w+$/.test(k)) np.t[k] = clean(p.t[k]);
      (p.tb || []).forEach(function (t) { np.tb.push(clean(t)); });
      if (p.x && typeof p.x === 'object') { for (var xk in p.x) { var xv = p.x[xk], xl = Array.isArray(xv) ? xv : (xv && Array.isArray(xv.l) ? xv.l : null); if (!/^\w+$/.test(xk) || !xl) continue; np.x = np.x || {}; xl = xl.slice(0, 200).map(function (l) { return String(l).slice(0, 4000); }); np.x[xk] = Array.isArray(xv) ? xl : { d: String(xv.d || '').slice(0, 40), l: xl }; } }
      if (Array.isArray(p.xb)) np.xb = p.xb.map(function (t) { return clean(t); });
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
        say('This is not a saved portfolio', 'Choose the file "My portfolio - saved work.json" that you saved from this page.'); return;
      }
      var ns = tidy(o.state);
      clearTimeout(saveT); saveT = 0;
      DB.clear().then(function () {        // the portfolio that was here before goes, with its photos
        var jobs = [];
        urls = {};
        for (var k in o.images || {}) {
          if (!/^\w+$/.test(k) || !/^data:image\/(png|jpeg);base64,/.test(o.images[k])) continue;
          (function (k) { jobs.push(fetch(o.images[k]).then(function (x) { return x.blob(); }).then(function (b) { urls[k] = URL.createObjectURL(b); return DB.set('img:' + k, b); })); })(k);
        }
        return Promise.all(jobs);
      }).then(function () { return loadDesign(ns.design); }).then(function () {
        state = ns; openEditor(); saveNow();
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
  var galLv = '';
  var NOPH = /^(Letter|Shapes|Journal|Horizon|Stars)$/;       // designs made for teachers who add no photos
  var NOFILE = /^(Loom)$/;       // designs whose PowerPoint is not on the GitHub release yet: no button. Take the name out once both files are there.
  function showGallery() {
    $('#gallery').hidden = false; $('#editor').hidden = true; $('#tools').hidden = true; $('#ctx').hidden = true;
    $('#resume').hidden = !state;
    if (guide) guide.update();
    drawCards('');
    window.scrollTo(0, 0);
  }
  function drawCards(lv) {
    var box = $('#cards');
    box.textContent = '';
    $$('#chips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-lv') === lv)); });
    lv = lv || galLv || (state && D() ? D().level : 'hs'); galLv = lv;
    INDEX.filter(function (d) { return d.level === lv; }).sort(function (a, b) { return (NOPH.test(a.name) ? 1 : 0) - (NOPH.test(b.name) ? 1 : 0); }).forEach(function (d) {
      var img = h('img', { src: asset(d.key + '/thumb.jpg'), alt: 'Cover of the design ' + d.name, loading: 'lazy' });
      var go = h('button', { type: 'button', 'class': 'btn gold' }, [state ? (state.design === d.key ? 'Continue with this design' : 'Change to this design') : 'Fill it in online']);
      var use = function () { choose(d.key); };
      img.onclick = use; go.onclick = use;
      var kids = [img, h('div', {}, [h('h2', {}, [d.name]), h('span', { 'class': 'lv' }, [NOPH.test(d.name) ? 'A photo only if you want one' : 'Two photos of you'])])];
      if (state && state.design === d.key) kids.push(h('span', { 'class': 'now' }, ['✓ Your portfolio uses this design']));
      kids.push(go);
      if (NOFILE.test(d.name)) d.pptx = '';
      var lite = window.PF_FILES && !window.PF_FILES[d.key + '/' + d.pptx];   // preview file packed without the PowerPoints
      if (d.pptx && lite) {
        var pb = h('button', { type: 'button', 'class': 'btn line' }, ['Download the PowerPoint']);
        pb.onclick = function () { say('Not in this preview', 'To keep this preview file small, the PowerPoint files are not packed inside it. On the website itself this button downloads the PowerPoint file.'); };
        kids.push(pb);
      } else if (d.pptx) kids.push(h('a', { 'class': 'btn line', href: pptxUrl(d.pptx), target: '_blank', rel: 'noopener' }, ['Download the PowerPoint']));
      box.appendChild(h('article', { 'class': 'card' }, kids));
    });
  }
  /* The PowerPoint files are not part of the website (they would fill GitHub Pages' 1 GB): they are in the
     GitHub release "portfolio-powerpoints". Names there have hyphens instead of spaces and brackets. */
  function pptxUrl(name) {
    return 'https://github.com/bareddineths/teacher-s-compass/releases/download/portfolio-powerpoints/' +
      name.replace(/[^A-Za-z0-9_.]+/g, '-').replace(/-\./g, '.');
  }
  function choose(key) {
    var tt = $('#toast'); if (tt) tt.hidden = true;
    loadDesign(key).then(function (d) {
      if (!state) state = newState(d);
      else if (state.design !== key) {
        var from = D().name, aside = switchDesign(d);
        var hid = 0;
        state.pages.forEach(function (pg) {
          var ids = {}; var la = d.layouts[layoutOf(pg, d)]; la.pics.concat(la.opt || []).forEach(function (b) { ids[b.id] = 1; });
          for (var i in pg.im) if (pg.im[i] && pg.im[i].k && !ids[i]) hid++;
        });
        var note = [];
        if (hid) note.push(hid + (hid === 1 ? ' photo has' : ' photos have') + ' no place in this design. Nothing is deleted: they come back when you choose a design with photos.');
        if (aside) note.push(aside + (aside === 1 ? ' text you typed has' : ' texts you typed have') + ' no place in this design. Nothing is deleted: ' + (aside === 1 ? 'it comes' : 'they come') + ' back when you return to ' + from + '.');
        if (note.length) setTimeout(function () { toast(note.join(' ')); }, 600);
      }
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
    if (!t.closest('#pdfMenu') && !t.closest('[data-act="pdf"]')) $('#pdfMenu').hidden = true;
    if ((a = t.closest('[data-act]'))) {
      var act = a.getAttribute('data-act');
      if (act === 'designs') showGallery();
      else if (act === 'info') drawer(true);
      else if (act === 'info-close') drawer(false);
      else if (act === 'pdf') pdfMenu($('#pdfMenu').hidden);
      else if (act === 'pdf-a4' || act === 'pdf-a3') { pdfSize = act === 'pdf-a3' ? 'A3' : 'A4'; pdfMenu(true); }
      else if (act === 'pdf-std' || act === 'pdf-best') { pdfMenu(false); makePdf(pdfSize, act === 'pdf-std' ? 'std' : 'best'); }
      else if (act === 'more') $('#menu').hidden = !$('#menu').hidden;
      else if (act === 'docs') { $('#menu').hidden = true; docsDialog(); }
      else if (act === 'backup') { $('#menu').hidden = true; backup(); }
      else if (act === 'restore') { $('#menu').hidden = true; $('#fileBackup').value = ''; $('#fileBackup').click(); }
      else if (act === 'reset') {
        $('#menu').hidden = true;
        ask('Start again from empty?', 'Everything you typed and every photo you added is removed from this device. This cannot be undone.', 'Yes, remove everything', function () {
          clearTimeout(saveT); saveT = 0;
          state = null; urls = {}; guide.reset();
          DB.clear().then(function () { if (chan) chan.postMessage({ t: 'reset', id: TAB }); showGallery(); });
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
      else if (p === 'del') {
        state.pages.splice(i, 1); render(true); save();
        toast('Page ' + (i + 1) + ' (' + pageTitle(pg) + ') was deleted.', 'Undo', function () {
          state.pages.splice(Math.min(i, state.pages.length), 0, pg); render(true); save();
          var el = $('.pg[data-id="' + pg.id + '"]'); if (el) el.scrollIntoView({ block: 'center' });
        });
      }
      else if (p === 'add') addDialog(pg);
      else if (p === 'pic') addPic(pg);
      else if (p === 'docs') docsDialog(kindOfPage(pg, docKinds()));
      else if (p === 'zoom') { var sec = a.closest('.pg'); zoom(sec, !sec.classList.contains('zoomed')); }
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
          body.insertBefore(nr, rows.indexOf(tr) === 0 ? null : tr.nextSibling);
          lastCell = nr.firstElementChild; lastCell.focus();
        } else if (rows.length > 2 && rows.indexOf(tr) > 0) { var nx = (tr.nextElementSibling || tr.previousElementSibling).firstElementChild; tr.remove(); lastCell = nx; nx.focus(); }
        var rpg = pgOf(body), rw = body.closest('.tbw'), rs = D().pages[rpg.sp];
        restripe(rw, rs && flexTable(rs.tb[+rw.getAttribute('data-i')] || ''), true);
        collect(body);
        return;
      }
      if (!sel) return;
      var spg = sel.pg, sb = sel.b;
      if (c2 === 'done') setSel(null);
      else if (c2 === 'change') pick(spg, sb, function () { reselect(spg, sb); });
      else if (c2 === 'fit') { var v = view(spg, sb); v.fit = v.fit ? 0 : 1; v.x = 50; v.y = v.fit || sb.kind === 'doc' ? 50 : 0; redrawSel(); ctx(); save(); }
      else if (c2 === 'remove') {
        if (sb.opt) { delete spg.op[sb.id]; delete spg.im[sb.id]; render(true); }
        else if (sb.kind === 'me') { state.me = null; drawMe(); render(true); }
        else { spg.im[sb.id] = { off: 1 }; rerenderPage(spg); reselect(spg, sb); }
        save();
      }
      return;
    }
    var ph = t.closest('.ph');
    if (ph) {
      var ppg = pgOf(ph), lay = D().layouts[layoutOf(ppg)], id = ph.getAttribute('data-b');
      var b = picsOf(ppg, lay).filter(function (x) { return x.id === id; })[0];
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
    var b = sel.b, k = scaleOf(sel.el) * PX_MM, v = view(sel.pg, b);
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
    var ed = e.target.closest && e.target.closest('.sheet .in, .sheet td');
    if (ed && scaleOf(ed) < 0.7) zoom(ed.closest('.pg'), true, ed);
    if (e.target.closest && e.target.closest('.sheet')) { if (sel) setSel(null); else ctx(); }
  });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!document.activeElement || !document.activeElement.closest('#ctx')) ctx(); }, 150); });
  $('#ctx').addEventListener('mousedown', function (e) { if (e.target.tagName === 'BUTTON') e.preventDefault(); });   // keep the cursor in the text
  $('#chips').addEventListener('click', function (e) { var c = e.target.closest('.chip'); if (c) drawCards(c.getAttribute('data-lv')); });
  $('#resume').addEventListener('click', openEditor);
  $('#shade').addEventListener('click', function () { drawer(false); });
  $('#fileBackup').addEventListener('change', function () {
    var f = this.files[0];
    if (!f) return;
    if (state) ask('Replace your portfolio with the saved one?', 'The portfolio that is on this device now is replaced by the one in the file. If you want to keep it, cancel and save it to a file first.', 'Replace it', function () { restore(f); });
    else restore(f);
  });
  $('#modal').addEventListener('click', function (e) { if (e.target === this && !this._stay) this.hidden = true; });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!$('#modal')._stay) $('#modal').hidden = true; drawer(false); setSel(null); }
  });
  window.addEventListener('resize', function () { scale(); stripSoon(); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', sharpenSeen);
  window.addEventListener('beforeprint', function () { fitAll(); });
  // a font that arrives after the page was drawn changes the width of the text: fit again
  var fontT = 0;
  try { document.fonts.addEventListener('loadingdone', function () { clearTimeout(fontT); fontT = setTimeout(function () { fitAll(); thumbKeys = {}; stripSoon(); }, 80); }); } catch (x) {}
  // leaving the page with unsaved typing: keep the text at once (the browser may stop a slower save), then save properly
  function leaving() {
    if (!saveT || !state) return;
    try { localStorage.setItem('tc-pf-pending', JSON.stringify(state)); } catch (e) {}
    saveNow();
  }
  window.addEventListener('pagehide', leaving);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leaving(); });

  /* ------------------------------------------------------------------ the path, and the strip of small pages
     Tasks are read from the portfolio itself, never stored: what is done is what is really on the pages.
     A page the teacher deleted takes its task with it. */
  function wide() { return window.innerWidth >= 1200; }
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function pageOfKind(k) { return state.pages.filter(function (pg) { return kindOfSheet(D(), pg) === k; })[0]; }
  function goPage(pg) {
    var el = pg && $('#pages .pg[data-id="' + pg.id + '"]'); if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
    el.classList.remove('hello'); void el.offsetWidth; el.classList.add('hello');
    setTimeout(function () { el.classList.remove('hello'); }, 1400);
  }
  function docOf(pg) { return picsOf(pg).filter(function (b) { return b.kind === 'doc'; }); }
  function example(pg) { return untouched(pg) || docOf(pg).some(function (b) { return !shown(pg, b); }); }
  function tasks() {
    var out = [{ id: 'design', step: 1, label: 'Choose a design', next: 'Designs', done: true, go: showGallery }];
    out.push({ id: 'info', step: 2, label: 'Add your name and school', next: 'My information', done: !!((state.info.name || '').trim() && (state.info.school || '').trim()), go: function () {
      drawer(true); var i = $$('#infoForm input').filter(function (x) { return !x.value; })[0]; if (i) i.focus(); } });
    if (!NOPH.test(D().name)) out.push({ id: 'photo', step: 2, label: 'Add your photo', next: 'Choose my photo', done: !!state.me, go: function () { if (state.me) drawer(true); else pick(null, null); } });
    [['hello', 'Write your welcome page', 'Write it'], ['time', 'Fill in your timetable', 'My timetable']].forEach(function (k) {
      var pg = pageOfKind(k[0]);
      if (pg) out.push({ id: k[0], step: 3, label: k[1], next: k[2], done: !untouched(pg), go: function () { goPage(pg); } });
    });
    var dp = state.pages.filter(function (pg) { return docOf(pg).length; });
    if (dp.length) out.push({ id: 'docs', step: 3, label: 'Add a lesson plan, worksheet or test', next: 'Add documents', done: dp.some(function (pg) { return docOf(pg).some(function (b) { return !!shown(pg, b); }); }), go: function () { docsDialog(); } });
    return out;
  }
  function firstExample() { return state.pages.filter(example)[0] || state.pages[0]; }
  var guide = window.MakerGuide({
    key: 'pf', tasks: tasks,
    ready: function () { return !!state && !$('#editor').hidden; },
    steps: [{ label: 'Design', go: showGallery }, { label: 'Your information', go: function () { drawer(true); } }, { label: 'Your pages', go: function () { goPage(firstExample()); } }, { label: 'Download', go: function () { pdfMenu(true); } }],
    note: function () { return wide() && state.pages.some(example) ? '<i></i>A dot marks a page that still shows the example.' : ''; },
    after: function () { var t = $('#tip').children[1]; if (t) t.hidden = NOPH.test(D().name); }
  });

  var thumbKeys = {}, stripT = 0;
  function stripSoon() { clearTimeout(stripT); stripT = setTimeout(strip, 500); }
  function strip() {
    var box = $('#strip');
    if (!state || $('#editor').hidden || !wide()) { box.textContent = ''; thumbKeys = {}; return; }
    var have = {}, common = JSON.stringify([state.design, state.info, state.me]);
    $$('button', box).forEach(function (b) { have[b.getAttribute('data-id')] = b; });
    state.pages.forEach(function (pg, i) {
      var b = have[pg.id], src = $('#pages .pg[data-id="' + pg.id + '"] .sheet'); delete have[pg.id];
      if (!src) return;
      if (!b) { b = h('button', { type: 'button', 'data-id': pg.id }, [h('span', { 'class': 'tnail' }), h('b')]); b.onclick = function () { goPage(pgById(b.getAttribute('data-id'))); }; thumbKeys[pg.id] = ''; }
      if (box.children[i] !== b) box.insertBefore(b, box.children[i] || null);
      var key = common + i + JSON.stringify(pg);
      if (thumbKeys[pg.id] !== key) {
        thumbKeys[pg.id] = key;
        var c = src.cloneNode(true), im = $('.bg', c);
        if (im) im.src = im.getAttribute('data-small');
        $$('[contenteditable]', c).forEach(function (x) { x.removeAttribute('contenteditable'); });
        $$('[tabindex]', c).forEach(function (x) { x.removeAttribute('tabindex'); });
        c.setAttribute('aria-hidden', 'true'); c.inert = true;
        b.firstChild.textContent = ''; b.firstChild.appendChild(c);
      }
      var ex = example(pg), name = pageTitle(pg);
      b.lastChild.textContent = i + 1; b.classList.toggle('ex', ex);
      b.title = name + (ex ? ' (still the example)' : ''); b.setAttribute('aria-label', 'Page ' + (i + 1) + ', ' + b.title);
    });
    for (var id in have) { have[id].remove(); delete thumbKeys[id]; }
    here();
  }
  function pgById(id) { return state.pages.filter(function (p) { return p.id === id; })[0]; }
  var hereT = 0;
  function here() {
    hereT = 0;
    if (!wide() || !$('#strip').firstChild) return;
    var mid = window.innerHeight * .45, on = null;
    $$('#pages .pg').some(function (s) { on = s; return s.getBoundingClientRect().bottom > mid; });
    $$('#strip button').forEach(function (b) {
      var is = !!on && b.getAttribute('data-id') === on.getAttribute('data-id');
      if (is && !b.classList.contains('on')) { var box = $('#strip'), y = b.offsetTop - box.offsetTop; if (y < box.scrollTop + 20 || y > box.scrollTop + box.clientHeight - 140) box.scrollTop = y - box.clientHeight / 2 + 60; }
      b.classList.toggle('on', is);
    });
  }
  window.addEventListener('scroll', function () { if (!hereT) hereT = requestAnimationFrame(here); }, { passive: true });

  /* ------------------------------------------------------------------ start */
  try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (x) {}
  try { if (localStorage.getItem('tc-pf-tip')) $('#tip').hidden = true; } catch (x) {}
  scale();
  DB.open().then(function () { return DB.get('state'); }).then(function (raw) {
    var s = null, pend = null;
    try { s = raw ? JSON.parse(raw) : null; } catch (e) { s = null; }
    try { pend = JSON.parse(localStorage.getItem('tc-pf-pending')); localStorage.removeItem('tc-pf-pending'); } catch (e) { pend = null; }
    if (validState(pend) && (!validState(s) || (pend.ts || 0) > (s.ts || 0))) { s = pend; DB.set('state', JSON.stringify(s)); }
    var want = (location.hash.match(/design=([\w-]+)/) || [])[1];
    if (validState(s) && INDEX.some(function (d) { return d.key === s.design; })) {
      state = s;
      return loadDesign(s.design).then(function () { if (want && want !== s.design) showGallery(); else openEditor(); });
    }
    if (want && INDEX.some(function (d) { return d.key === want; })) return choose(want);
    showGallery();
  }).catch(function () { showGallery(); });
})();
