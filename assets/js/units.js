/* Teacher's Compass: a page per unit, one box per lesson (2 Jan 2027).
   Data: window.TC_MATERIALS["<book>"] = { units, lessons, files }, one file per textbook in assets/js/materials/, loaded when the book opens.
   A unit that is listed there opens on its own page (#unit-<book>-<number>); every other unit keeps the folded list.
   Styles: assets/css/designs/33-units.css. Uses the site's own cards, viewer, audio player and shelf. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var put = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var slug = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };

  /* textbooks that have a file in assets/js/materials/ */
  var BOOKS = window.TC_MATERIALS_BOOKS || ["Outlook", "Visa to the World", "Al Massar", "Ticket to English 1", "Gateway to English 1", "Ticket to English 2", "Gateway to English 2", "Insight into English", "Spotlight 1", "Spotlight 2", "Spotlight 3"];
  /* a "way of teaching" is one column: PWP stands in for PPP, and TBL for ECRIF, in reading and listening lessons */
  var SLOT = { PPP: "A", PWP: "A", ESA: "B", ECRIF: "C", TBL: "C" };
  var SLOTS = [{ k: "A", label: "PPP", note: "PWP for reading and listening" }, { k: "B", label: "ESA" }, { k: "C", label: "ECRIF", note: "TBL for reading and listening" }];
  var LEVELS = [{ k: 1, label: "Support" }, { k: 2, label: "Core" }, { k: 3, label: "Challenge" }];
  var STYLES = { comic: "Comic page", board: "Game board", cards: "Pair cards", poster: "Choice poster" };
  var ART = {
    doc: '<path d="M11 4h18l9 9v31H11zM29 4v9h9M17 21h15M17 28h15M17 35h9"/>',
    slides: '<rect x="4" y="8" width="40" height="26" rx="2"/><path d="M12 17h16M12 24h10M24 34v7M17 41h14"/>',
    audio: '<path d="M6 20v8M12 14v20M18 8v32M24 16v16M30 11v26M36 17v14M42 21v6"/>'
  };
  var pick = { fw: get("tc-fw") || "A", lv: +get("tc-lv") || 2, info: !window.TC_UNITS_PREVIEW || get("tc-un-info") !== false };
  var state = null;   /* { book, unit } of the page on screen */

  function TC() { return window.TC || {}; }
  function bookOf(s) { return (TC().books || []).filter(function (b) { return slug(b.name) === s; })[0]; }
  function data(book) { return (window.TC_MATERIALS || {})[book]; }
  function load(book, done) {
    if (BOOKS.indexOf(book) < 0) return done(null);
    if (data(book)) return done(data(book));
    var s = document.createElement("script"); s.src = "assets/js/materials/" + slug(book) + ".js";
    s.onload = function () { done(data(book)); }; s.onerror = function () { done(null); };
    document.head.appendChild(s);
  }
  function hashFor(book, unit) { return "#unit-" + slug(book) + "-" + unit; }
  function parse() { var m = /^#unit-(.+)-(\d+)$/.exec(location.hash); var b = m && bookOf(m[1]); return b ? { book: b, unit: +m[2] } : null; }

  /* ---------- one file as a card ---------- */
  function main(f) { return f.pdf ? [f.pdf, "pdf"] : f.ppt ? [f.ppt, "pptx"] : f.docx ? [f.docx, "docx"] : f.mp3 ? [f.mp3, "mp3"] : null; }
  function dl(id) { return TC().fileUrl(id, ""); }
  /* a lesson without a skill name is known by the start of its title */
  function short(t) { t = String(t || ""); if (t.length <= 24) return t; var cut = t.slice(0, 24); return cut.slice(0, cut.lastIndexOf(" ") > 10 ? cut.lastIndexOf(" ") : 24).replace(/[\s,;:&-]+$/, "") + "\u2026"; }
  /* own covers (assets/thumbs, listed in thumbs-data.js) come before the picture Google makes */
  var OWN = null;
  function thumb(id) { if (!OWN) { OWN = {}; (window.OWN_THUMBS || []).forEach(function (x) { OWN[x] = 1; }); } return OWN[id] ? "assets/thumbs/" + id + ".webp" : "https://lh3.googleusercontent.com/d/" + id + "=w400-rw"; }
  function card(o) {
    /* o: { f, step, kind, note, title, levels } */
    var f = o.f, m = main(f); if (!m) return "";
    var id = m[0], ext = m[1], shape = ext === "mp3" ? "audio" : ext === "pptx" ? "slides" : "doc";
    var pdfCopy = false, both = f.pdf && f.ppt, badge = ext === "mp3" ? "AUDIO" : both ? "PDF + POWERPOINT" : ext === "pptx" ? "POWERPOINT" : ext === "docx" ? "WORD" : "PDF";
    var attrs = ' data-view="' + esc(id) + '" data-ext="' + ext + '" data-name="' + esc(o.title) + '" data-title="' + esc(o.title) + '"' + (both ? ' data-ppt="' + esc(dl(f.ppt)) + '"' : "");
    var href = esc(TC().viewUrl(id, ext, "view"));
    var pic = '<span class="pic pic-' + shape + '"><svg class="pic-tile" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ART[shape] + "</svg>" +
      (shape === "audio" ? "" : '<img src="' + esc(thumb(id)) + '" data-thumb="' + esc(id) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">') +
      '<span class="ext ext-' + (both ? "pdf" : ext) + '">' + badge + "</span></span>";
    var acts;
    if (ext === "docx" || ext === "mp3") {
      acts = TC().fileActions(id, ext, o.title);
      /* older files made in Word: PDF and Word, as he asked on 2 Jan 2027 */
      if (/has-two/.test(acts)) { badge = "PDF + WORD"; pdfCopy = true; }
    }
    else acts = '<span class="file-actions">' + TC().viewBtn(id, ext, o.title) +
      (f.pdf ? '<a class="btn-small btn-download" href="' + esc(dl(f.pdf)) + '" download rel="noopener" aria-label="Download ' + esc(o.title) + ' as PDF">PDF</a>' : "") +
      (f.ppt ? '<a class="btn-small btn-download" href="' + esc(dl(f.ppt)) + '" download rel="noopener" aria-label="Download ' + esc(o.title) + ' as PowerPoint">' + (f.pdf ? "PowerPoint" : "Download") + "</a>" : "") + "</span>";
    if (pdfCopy) pic = pic.replace('ext-docx">WORD', 'ext-pdf">PDF + WORD');
    return '<li class="fcard un-card un-' + o.key + '">' +
      '<a class="pic-link" href="' + href + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"' + attrs + ">" + pic + "</a>" +
      '<span class="lib-name"><b>' + (o.step ? '<i class="un-step">' + o.step + "</i>" : "") + esc(o.kind) + "</b>" + (o.note ? '<span class="muted">' + esc(o.note) + "</span>" : "") + (o.levels || "") + "</span>" + acts + "</li>";
  }

  /* ---------- which files a lesson shows for the current choice ---------- */
  function lessonFiles(M, u, n) { return M.files.filter(function (f) { return f.u === u && (f.n === n || (f.also || []).indexOf(n) >= 0); }); }
  function slotsOf(files) { var s = {}; files.forEach(function (f) { if (f.kind === "plan" && SLOT[f.fw]) s[SLOT[f.fw]] = f.fw; }); return s; }
  function chosen(files) {
    var have = slotsOf(files), slot = have[pick.fw] ? pick.fw : have.A ? "A" : Object.keys(have)[0] || "";
    var inSlot = function (f) { return !f.fw || SLOT[f.fw] === slot; };
    var one = function (kind, test) { return files.filter(function (f) { return f.kind === kind && inSlot(f) && (!test || test(f)); })[0]; };
    var sheets = files.filter(function (f) { return f.kind === "worksheet" && inSlot(f) && (!f.st || f.st === "classic"); });
    var lv = sheets.some(function (f) { return f.lv === pick.lv; }) ? pick.lv : (sheets[0] || {}).lv;
    return {
      slot: slot, fw: have[slot] || "", missed: !!have.A && !have[pick.fw] && pick.fw !== "A", lv: lv, sheets: sheets,
      plan: one("plan"), warmup: one("warmup"), deck: one("deck"), sheet: sheets.filter(function (f) { return f.lv === lv; })[0] || sheets[0],
      key: one("key", function (f) { return f.st !== "styles"; }), audio: files.filter(function (f) { return f.kind === "audio"; }), exit: one("exit"),
      styles: files.filter(function (f) { return f.kind === "worksheet" && STYLES[f.st]; }), stylesKey: one("key", function (f) { return f.st === "styles"; }),
      zip: files.filter(function (f) { return f.kind === "zip" && (!f.fw || SLOT[f.fw] === slot); })[0]
    };
  }
  function also(f, n) { var l = [f.n].concat(f.also || []).filter(function (x) { return x !== n; }); return l.length ? "Also for Lesson" + (l.length > 1 ? "s " : " ") + l.join(" and ") : ""; }
  function shown(c, n) {
    /* the cards of the box, in teaching order */
    var out = [];
    if (c.plan) out.push({ key: "plan", f: c.plan, kind: "Lesson plan", note: c.fw });
    if (c.warmup) out.push({ key: "warmup", f: c.warmup, kind: "Warm-up", note: also(c.warmup, n) || c.warmup.label });
    if (c.deck) out.push({ key: "deck", f: c.deck, kind: "PowerPoint", note: also(c.deck, n) || "The lesson on slides" });
    if (c.sheet) out.push({ key: "sheet", f: c.sheet, kind: "Worksheet", note: c.sheets.length > 1 ? "Level " + c.lv + ": " + (LEVELS[c.lv - 1] || {}).label : "" });
    if (c.key) out.push({ key: "key", f: c.key, kind: "Answer key", note: c.sheets.length > 1 ? "For the three levels" : "" });
    if (c.audio.length <= 2) c.audio.forEach(function (a) { out.push({ key: "audio", f: a, kind: "Audio", note: a.label }); });   /* more tracks than that fold into one line under the cards */
    if (c.exit) out.push({ key: "exit", f: c.exit, kind: "Exit ticket", note: also(c.exit, n) || "Last five minutes" });
    return out;
  }
  function recordText(L, c) {
    var r = L.record || {}, steps = (r.steps || {})[c.fw] || (r.steps || {}).PPP || (r.steps || {}).PWP || "";
    return [r.lesson ? "Lesson: " + r.lesson : "", (r.objective || L.objective) ? "Objective: " + (r.objective || L.objective) : "", steps ? "Steps: " + steps : "", r.materials ? "Materials: " + r.materials : ""].filter(Boolean);
  }

  function lessonBox(M, b, u, L) {
    var files = lessonFiles(M, u, L.n), c = chosen(files), cards = shown(c, L.n), name = b.name + " U" + u + " L" + L.n;
    var levels = c.sheets.length > 1 ? '<span class="un-lv" role="group" aria-label="Level of the worksheet">' + LEVELS.filter(function (l) { return c.sheets.some(function (f) { return f.lv === l.k; }); }).map(function (l) {
      return '<button type="button" data-lv="' + l.k + '" aria-pressed="' + (l.k === c.lv) + '" aria-label="Level ' + l.k + ": " + l.label + '" title="Level ' + l.k + ": " + l.label + '">' + l.k + "</button>";
    }).join("") + "</span>" : "";
    var html = cards.map(function (x, i) {
      return card({ f: x.f, key: x.key, step: i + 1, kind: x.kind, note: x.note, title: name + " \u00b7 " + x.kind + (x.key === "sheet" && c.lv ? ", level " + c.lv : "") + (x.f.fw ? " (" + x.f.fw + ")" : ""), levels: x.key === "sheet" ? levels : "" });
    }).join("");
    var rec = recordText(L, c);
    var info = !pick.info || (!L.objective && !rec.length) ? "" : '<div class="un-info">' +
      (L.objective ? '<p class="un-obj"><b>Objective</b> ' + esc(L.objective) + "</p>" : "") +
      (rec.length ? '<details class="un-rec"><summary><b>Record book entry</b><span>Read</span></summary><div class="un-rec-text">' + rec.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") + "</div></details>" +
        '<button type="button" class="un-copy" data-copy="' + esc(rec.join("\n")) + '">Copy the entry</button>' : "") + "</div>";
    var styles = !c.styles.length ? "" : '<details class="un-more"><summary><b>' + c.styles.length + " more worksheet styles</b><span>" + c.styles.map(function (f) { return STYLES[f.st]; }).join(", ") + '</span></summary><ul class="fcards fcards-sm un-files">' +
      c.styles.map(function (f) { return card({ f: f, key: "style", kind: STYLES[f.st], note: "Worksheet", title: name + " \u00b7 " + STYLES[f.st] }); }).join("") +
      (c.stylesKey ? card({ f: c.stylesKey, key: "key", kind: "Answer key", note: "For the four styles", title: name + " \u00b7 Answer key of the four styles" }) : "") + "</ul></details>";
    var tracks = c.audio.length <= 2 ? "" : '<details class="un-more un-tracks"><summary><b>' + c.audio.length + ' audio tracks</b><span>Listen here or download</span></summary><ul class="fcards fcards-sm un-files">' +
      c.audio.map(function (f) { return card({ f: f, key: "audio", kind: "Audio", note: f.label, title: name + " \u00b7 Audio " + (f.label || "") }); }).join("") + "</ul></details>";
    var all = c.zip ? '<a class="un-all" href="' + esc(dl(c.zip.zip)) + '" download rel="noopener">' + ICON_DL + "<span>Download the whole lesson" + (c.zip.kb ? "<small>One file, " + size(c.zip.kb) + "</small>" : "<small>One zip file</small>") + "</span></a>" :
      cards.length > 1 ? '<button type="button" class="un-all" data-all aria-expanded="false">' + ICON_DL + "<span>Download the whole lesson<small>" + (cards.length + (tracks ? c.audio.length : 0)) + " files</small></span></button>" : "";
    return '<article class="un-lesson" id="un-l' + L.n + '" data-n="' + L.n + '"><header>' +
      '<span class="un-no" aria-hidden="true">' + L.n + "</span>" +
      '<div class="un-name"><small>Lesson ' + L.n + (L.skill ? " \u00b7 " + esc(L.skill) : "") + (L.minutes ? " \u00b7 " + L.minutes + " min" : "") + "</small><h2>" + esc(L.title) + "</h2>" + (L.topic && L.topic !== L.title ? "<p>" + esc(L.topic) + "</p>" : "") + "</div>" + all + "</header>" +
      '<div class="un-allbox" hidden></div>' + info +
      (c.missed ? '<p class="un-miss">This lesson has one plan so far: ' + esc(c.fw) + ".</p>" : "") +
      '<ul class="fcards fcards-sm un-files">' + html + "</ul>" + tracks + styles + "</article>";
  }
  var ICON_DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function size(kb) { return kb > 900 ? (Math.round(kb / 102.4) / 10) + " MB" : Math.round(kb) + " KB"; }

  /* ---------- after the numbered lessons: the unit in one file, and earlier lessons that have no new version ---------- */
  var ORDER = ["plan", "warmup", "deck", "worksheet", "key", "audio", "exit"];
  var KIND = { "unit-plans": "All lesson plans", "unit-worksheets": "All worksheets with keys", plan: "Lesson plan", worksheet: "Worksheet", key: "Answer key", warmup: "Warm-up", exit: "Exit ticket", deck: "PowerPoint", audio: "Audio" };
  function unitBlock(M, b, u, slot) {
    var fs = M.files.filter(function (f) { return f.u === u && !f.n && f.kind !== "zip"; }); if (!fs.length) return "";
    var whole = fs.filter(function (f) { return /^unit-/.test(f.kind) ? (!f.fw || SLOT[f.fw] === slot) : f.kind === "audio" || !f.label; });
    var rest = fs.filter(function (f) { return !/^unit-/.test(f.kind) && f.kind !== "audio" && f.label; }), groups = {}, names = [];
    rest.filter(function (f) { return f.kind !== "deck"; }).concat(rest.filter(function (f) { return f.kind === "deck"; })).forEach(function (f) {
      var k = f.label, short = k.replace(/^[^-]+ - /, "");
      if (!groups[k] && groups[short]) k = short;
      if (!groups[k]) { groups[k] = []; names.push(k); }
      groups[k].push(f);
    });
    /* files that stand alone (a review game, flash cards) share one box instead of a box each */
    var lone = [];
    names = names.filter(function (k) { if (groups[k].length > 1) return true; lone.push(groups[k][0]); delete groups[k]; return false; });
    var html = "";
    if (whole.length) html += '<section class="un-lesson un-whole"><header><span class="un-no" aria-hidden="true">\u2605</span><div class="un-name"><small>Unit ' + u + "</small><h2>" + (whole.every(function (f) { return f.kind === "audio"; }) ? "The unit's audio</h2><p>Listen here or download." : "The whole unit</h2><p>Every plan or every worksheet in one file" + (whole.some(function (f) { return f.kind === "audio"; }) ? ", and the unit's audio." : ".")) + "</p></div></header>" +
      '<ul class="fcards fcards-sm un-files">' + whole.map(function (f) {
        var kind = KIND[f.kind] || f.kind, note = f.kind === "audio" ? f.label : f.st === "styles" ? "The four extra styles" : f.fw ? f.fw + ", one file" : (f.label || "");
        return card({ f: f, key: "unit", kind: kind, note: note, title: b.name + " Unit " + u + " \u00b7 " + kind + (note ? " \u00b7 " + note : "") });
      }).join("") + "</ul></section>";
    names.forEach(function (k, gi) {
      var g = groups[k].slice().sort(function (x, y) { return ORDER.indexOf(x.kind) - ORDER.indexOf(y.kind); });
      html += '<article class="un-lesson un-extra" id="un-x' + gi + '"><header><span class="un-no" aria-hidden="true">+</span><div class="un-name"><small>Also in this unit</small><h2>' + esc(k) + "</h2></div>" +
        (g.length > 1 ? '<button type="button" class="un-all" data-all aria-expanded="false">' + ICON_DL + "<span>Download all the files<small>" + g.length + " files</small></span></button>" : "") + "</header>" +
        '<div class="un-allbox" hidden></div><ul class="fcards fcards-sm un-files">' + g.map(function (f, i) {
          var kind = KIND[f.kind] || f.kind;
          return card({ f: f, key: "extra", step: i + 1, kind: kind, note: f.label !== k ? f.label.replace(" - " + k, "") : "", title: b.name + " Unit " + u + " \u00b7 " + k + " \u00b7 " + kind });
        }).join("") + "</ul></article>";
    });
    if (lone.length) html += '<article class="un-lesson un-extra un-lone"><header><span class="un-no" aria-hidden="true">+</span><div class="un-name"><small>Also in this unit</small><h2>More for this unit</h2></div></header>' +
      '<ul class="fcards fcards-sm un-files">' + lone.map(function (f) {
        var kind = KIND[f.kind] || f.kind;
        return card({ f: f, key: "extra", kind: kind, note: f.label, title: b.name + " Unit " + u + " \u00b7 " + f.label });
      }).join("") + "</ul></article>";
    return html;
  }

  /* ---------- the page ---------- */
  function seg(group, list, cur) {
    return '<div class="rf-seg un-seg">' + list.map(function (x) { return '<button type="button" data-g="' + group + '" data-k="' + esc(x.k) + '" aria-pressed="' + (String(x.k) === String(cur)) + '">' + esc(x.label) + "</button>"; }).join("") + "</div>";
  }
  function render() {
    var root = $("#unitPage"); if (!root || !state) return;
    var b = state.book, u = state.unit, M = data(b.name);
    if (!M || !M.units[u]) { root.innerHTML = '<div class="wrap section"><p>This unit has no page yet. <a href="#teachers">Back to the lessons</a>.</p></div>'; return; }
    var lessons = M.lessons.filter(function (l) { return l.u === u; }).sort(function (a, c) { return a.n - c.n; });
    var nums = Object.keys(M.units).map(Number).sort(function (a, c) { return a - c; }), at = nums.indexOf(u), prev = nums[at - 1], next = nums[at + 1];
    var unitFiles = M.files.filter(function (f) { return f.u === u; }), have = slotsOf(unitFiles), slots = SLOTS.filter(function (s) { return have[s.k]; });
    var slot = have[pick.fw] ? pick.fw : "A", note = (slots.filter(function (s) { return s.k === slot; })[0] || {}).note;
    var link = function (n, cls, text) { return '<a class="' + cls + '" href="' + hashFor(b.name, n) + '">' + text + "</a>"; };
    root.innerHTML =
      '<div class="page-head head-teachers un-head"><div class="wrap">' +
        '<nav class="un-crumbs" aria-label="You are here"><a href="#teachers">Lessons</a><span aria-hidden="true">\u203a</span><a href="#teachers" data-un-book>' + esc(b.name) + '</a><span aria-hidden="true">\u203a</span><span aria-current="page">Unit ' + u + "</span></nav>" +
        '<p class="eyebrow">' + esc(b.name) + " \u00b7 " + esc(b.level || "") + "</p>" +
        '<h1><span class="un-h-no">Unit ' + u + "</span> " + esc(M.units[u]) + "</h1>" +
        '<nav class="un-units" aria-label="Units of ' + esc(b.name) + '">' +
          (prev ? link(prev, "un-arrow", "\u2039<span> Unit " + prev + "</span>") : '<span class="un-arrow" aria-hidden="true"></span>') +
          '<div class="un-nums">' + nums.map(function (n) { return n === u ? '<b aria-current="page" title="' + esc(M.units[n]) + '">' + n + "</b>" : '<a href="' + hashFor(b.name, n) + '" title="Unit ' + n + ": " + esc(M.units[n]) + '">' + n + "</a>"; }).join("") + "</div>" +
          (next ? link(next, "un-arrow", "<span>Unit " + next + " </span>\u203a") : '<span class="un-arrow" aria-hidden="true"></span>') +
        "</nav>" +
        (window.TC_UNITS_PREVIEW ? '<div class="un-pv"><span>Preview<span class="un-pv-long"> only</span>: objective and record entry</span>' + seg("info", [{ k: "1", label: "Shown" }, { k: "0", label: "Hidden" }], pick.info ? "1" : "0") + "</div>" : "") +
        "</div></div>" +
      '<div class="wrap section un-body">' +
        '<div class="un-bar">' +
          '<nav class="un-jump" aria-label="Lessons of this unit"><span>' + lessons.length + " lessons</span>" + lessons.map(function (l) { return '<button type="button" data-jump="' + l.n + '"><i>' + l.n + "</i>" + esc(l.skill || short(l.title)) + "</button>"; }).join("") + "</nav>" +
          (slots.length > 1 ? '<div class="un-fw"><span>Way of teaching</span>' + seg("fw", slots, slot) + (note ? "<small>" + esc(note) + "</small>" : "") + "</div>" : "") +
        "</div>" +
        lessons.map(function (l) { return lessonBox(M, b, u, l); }).join("") +
        unitBlock(M, b, u, slot) +
        '<nav class="un-next" aria-label="Other units">' +
          (prev ? link(prev, "un-step-link", "<small>\u2039 Previous unit</small><b>Unit " + prev + ": " + esc(M.units[prev]) + "</b>") : "<span></span>") +
          '<a class="un-step-link un-allunits" href="#teachers" data-un-book><small>' + esc(b.name) + "</small><b>All units</b></a>" +
          (next ? link(next, "un-step-link un-right", "<small>Next unit \u203a</small><b>Unit " + next + ": " + esc(M.units[next]) + "</b>") : "<span></span>") +
        "</nav></div>";
    document.title = b.name + " Unit " + u + ": " + M.units[u] + " \u00b7 Teacher's Compass";
    put("tc-last", { stage: b.stage || "", book: b.name, unit: String(u), title: M.units[u] });
  }
  /* redraw one lesson without moving the page */
  function redraw(keep) {
    var y = keep && keep.getBoundingClientRect().top, id = keep && keep.id;
    render();
    var el = id && document.getElementById(id); if (el) window.scrollBy(0, el.getBoundingClientRect().top - y);
  }

  /* ---------- the whole lesson without a zip: computers fetch the files one after the other, phones get a list to tap ---------- */
  function allBox(box, art) {
    var links = $$(".fcard", art).filter(function (c) { return !c.closest(".un-more:not(.un-tracks)"); }).map(function (c) {
      var a = $(".file-actions a[download]", c), name = $(".lib-name b", c); if (!a || !name) return null;
      return { href: a.getAttribute("href"), name: name.textContent.replace(/^\d+/, "").trim() };
    }).filter(Boolean);
    var touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
    box.innerHTML = "<p>" + (touch ? "<b>Tap each file to download it.</b>" : "<b>" + links.length + " files</b> download one after the other. Your browser may ask once to allow several downloads.") + "</p>" +
      "<ol>" + links.map(function (l, i) { return '<li><a href="' + esc(l.href) + '" download rel="noopener">' + esc(l.name) + "</a></li>"; }).join("") + "</ol>" +
      (touch ? "" : '<button type="button" class="un-go" data-go>Download the ' + links.length + " files</button>");
    var go = $("[data-go]", box);
    if (go) go.addEventListener("click", function () {
      var as = $$("ol a", box); go.disabled = true;
      as.forEach(function (a, i) { setTimeout(function () { var f = document.createElement("iframe"); f.hidden = true; f.src = a.href; document.body.appendChild(f); a.parentNode.classList.add("done"); setTimeout(function () { f.remove(); }, 60000); if (i === as.length - 1) go.textContent = "Started. Look in your Downloads folder."; }, i * 900); });
    });
  }

  function copy(btn) {
    var text = btn.getAttribute("data-copy"), was = "Copy the entry";
    function done(ok) { btn.textContent = ok ? "Copied" : "Select the text and copy it"; btn.classList.toggle("ok", ok); if (!ok) { var d = btn.parentNode.querySelector(".un-rec"); if (d) d.open = true; } setTimeout(function () { btn.textContent = was; btn.classList.remove("ok"); }, 2200); }
    function old() { try { var t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); var ok = document.execCommand("copy"); t.remove(); done(ok); } catch (e) { done(false); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, old); else old();
  }

  function clicks(e) {
    var t = e.target, art = t.closest(".un-lesson");
    var lv = t.closest("[data-lv]"); if (lv) { pick.lv = +lv.getAttribute("data-lv"); put("tc-lv", pick.lv); return redraw(art); }
    var g = t.closest("[data-g]");
    if (g) { var k = g.getAttribute("data-k"); if (g.getAttribute("data-g") === "fw") { pick.fw = k; put("tc-fw", k); } else { pick.info = k === "1"; put("tc-un-info", pick.info); } return redraw($(".un-bar")); }
    var j = t.closest("[data-jump]"); if (j) { var el = document.getElementById("un-l" + j.getAttribute("data-jump")), hd = $(".site-header"); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (hd ? hd.offsetHeight : 60) - 12, behavior: "smooth" }); return; }
    var c = t.closest("[data-copy]"); if (c) return copy(c);
    var all = t.closest("[data-all]");
    if (all) { var box = $(".un-allbox", art), open = box.hidden; box.hidden = !open; all.setAttribute("aria-expanded", String(open)); if (open) allBox(box, art); return; }
    var bk = t.closest("[data-un-book]"); if (bk && state) { e.preventDefault(); TC().openBook(state.book.stage || "", state.book.name); }
  }

  /* ---------- routing: #unit-<book>-<number> ---------- */
  function route() {
    var r = parse(), nav = $('[data-nav="teachers"]');
    if (!r) {
      /* Back from a unit's page: show that book's units again, not the bare list of books */
      var was = state; state = null;
      if (was && location.hash === "#teachers" && window.TC_goUnit) setTimeout(function () { var b = $("#bookUnits"); if (!b || b.hidden) window.TC_goUnit(was.book.stage || "", was.book.name, null); }, 60);
      return;
    }
    if (nav) nav.setAttribute("aria-current", "page");
    var same = state && state.book === r.book && state.unit === r.unit;
    state = r;
    load(r.book.name, function () { render(); if (!same) window.scrollTo(0, 0); });
  }

  /* ---------- the book's list of units: a unit with a page opens it ---------- */
  function unitList() {
    var box = $("#bookUnits"); if (!box) return;
    function current() { var c = $('#teacherShelf .book[aria-pressed="true"]'); return c && c.getAttribute("data-book"); }
    function no(d) { var n = $(".unit-no", d); return n ? +n.textContent.replace(/\D/g, "") : 0; }
    function dress() {
      var name = current(); if (!name || BOOKS.indexOf(name) < 0) return;
      load(name, function (M) {
        if (!M || current() !== name) return;
        $$(".unit:not(.dx-quiz)", box).forEach(function (d) {
          var n = no(d); if (!M.units[n] || d.classList.contains("un-link")) return;
          d.classList.add("un-link");
          var count = $(".unit-count", d), k = M.lessons.filter(function (l) { return l.u === n; }).length; if (count) count.textContent = k + " lessons";
        });
      });
    }
    new MutationObserver(dress).observe(box, { childList: true, subtree: true }); dress();
    box.addEventListener("click", function (e) {
      var s = e.target.closest(".unit.un-link > summary"); if (!s) return;
      e.preventDefault(); location.hash = hashFor(current(), no(s.parentNode));
    });
    /* "Continue" on the home page and My week open a unit by script */
    box.addEventListener("toggle", function (e) {
      var d = e.target; if (!d.classList || !d.classList.contains("unit") || d.classList.contains("dx-quiz") || !d.open) return;
      var name = current(), n = no(d); if (!name || BOOKS.indexOf(name) < 0) return;
      if (data(name)) { if (data(name).units[n]) { d.open = false; location.hash = hashFor(name, n); } return; }
      load(name, function (M) { if (M && M.units[n] && d.open && current() === name) { d.open = false; location.hash = hashFor(name, n); } });
    }, true);
  }

  function start() {
    if (!$("#unitPage") || !window.TC) return;
    $("#unitPage").addEventListener("click", clicks);
    window.addEventListener("hashchange", route);
    unitList(); route();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
