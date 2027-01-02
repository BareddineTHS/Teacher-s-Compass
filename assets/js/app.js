/* Teacher's Compass · site behaviour. Content lives in content.js. */
(function () {
  "use strict";
  var S = window.SITE || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function isSet(v) { return typeof v === "string" && v.trim() !== "" && v.indexOf("PASTE_") !== 0; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function bookColor(name) {
    var b = (S.books || []).filter(function (x) { return x.name === name; })[0];
    return b ? b.color : "#0E5361";
  }
  /* One-click downloads: turn a Google Drive or Docs share link into a direct download link.
     Folders cannot be downloaded in one click, so they still open in Drive. */
  function driveId(url) {
    var m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
    return m ? m[1] : "";
  }
  function directLink(url) {
    if (!isSet(url)) return { href: "", kind: "none" };
    if (/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(url)) return { href: url, kind: "folder" };
    var id = driveId(url);
    if (/docs\.google\.com\/document\//.test(url) && id) return { href: "https://docs.google.com/document/d/" + id + "/export?format=docx", kind: "file" };
    if (/docs\.google\.com\/presentation\//.test(url) && id) return { href: "https://docs.google.com/presentation/d/" + id + "/export/pptx", kind: "file" };
    if (/docs\.google\.com\/spreadsheets\//.test(url) && id) return { href: "https://docs.google.com/spreadsheets/d/" + id + "/export?format=xlsx", kind: "file" };
    if (/drive\.google\.com/.test(url) && id) return { href: fileUrl(id, ""), kind: "file" };
    return { href: url, kind: /\.(pdf|docx?|pptx?|xlsx?|zip|mp3|m4a)(\?|$)/i.test(url) ? "file" : "page" };
  }
  /* Direct download address for a Drive file. Google Docs, Slides and Sheets are exported to Office formats;
     everything else downloads straight away, with no Drive page and no large-file warning. */
  function fileUrl(id, ext) {
    if (ext === "gdoc") return "https://docs.google.com/document/d/" + id + "/export?format=docx";
    if (ext === "gslides") return "https://docs.google.com/presentation/d/" + id + "/export/pptx";
    if (ext === "gsheet") return "https://docs.google.com/spreadsheets/d/" + id + "/export?format=xlsx";
    return "https://drive.usercontent.google.com/download?id=" + id + "&export=download&confirm=t";
  }
  /* What kind of material a file is. Reads the folder path as well as the name, so a file in a
     "Lesson Plan" folder, or a lesson file inside a unit folder, counts as a lesson plan even when its name doesn't say so. */
  var KINDS = ["Lesson plan", "Master lesson plan", "Worksheet", "Master worksheet", "Remedial worksheet", "Warm-up", "Exit ticket",
    "Lesson PPT", "Review game", "Test & quiz", "Answer key", "Annual planning", "Textbook", "Flashcards", "Audio", "Video"];
  function kindsOf(path, name, ext) {
    var p = String(path || "").toLowerCase(), nm = String(name || "").toLowerCase(), all = p + " / " + nm, k = [];
    var doc = /^(docx?|gdoc|odt|pdf)$/.test(ext), slides = /^(pptx?|gslides)$/.test(ext);
    var master = /\bmaster (lesson plans?|worksheets?)\b|compilation|\ball lesson plans\b/.test(nm) || /compilation/.test(p);
    var key = /\b(answer )?keys?\b|corrections?\b/.test(nm) || /answer keys?/.test(p);
    if (ext === "txt") return [];
    if (/^(mp3|m4a|wav|ogg)$/.test(ext)) return ["Audio"];
    if (/^(url|mp4|mov|webm)$/.test(ext) || (/videos?\b/.test(p) && !doc && !slides)) return ["Video"];
    if (/all ppts/.test(p)) return [];                       /* copies of the warm-ups and exit tickets kept for the compilation */
    if (/annual plan/.test(all)) k.push("Annual planning");
    var inLesson = /(^|\/ )(\d+ - )?(unit|lesson) ?\d/.test(p) &&
      !/warm|exit|ppt|audio|remedial|assessment|answer|worksheet|test|quiz|review|video|flash|extra/.test(p);
    var lp = /lesson plans?\b/.test(all) || (doc && inLesson && !/worksheet|\bkey\b|test|quiz|review|exit|warm|planning/.test(nm));
    if (lp && !key) k.push(master ? "Master lesson plan" : "Lesson plan");
    var remedial = /remedial/.test(p.replace(/assessment & remedial work/g, "assessment") + " / " + nm);
    var ws = /work ?sheets?|activity sheets?|practice sheets?|exercise sheets?|handouts?/.test(all);
    if (remedial && !key) k.push("Remedial worksheet");
    else if (ws && !key && !(lp && !/work ?sheet/.test(nm))) k.push(master ? "Master worksheet" : "Worksheet");
    if (/warm.?ups?|lead.?in/.test(all)) k.push("Warm-up");
    if (/exit.?tickets?|plenary/.test(all)) k.push("Exit ticket");
    if (slides && /\blessons?\b/.test(nm) && !k.length) k.push("Lesson PPT");
    /* a lesson plan or worksheet about "Review of Tenses" or "Exam Tips" is not a game or a test: only its folder can say so */
    var where = k.some(function (x) { return /lesson plan|worksheet/i.test(x); }) ? p : all;
    if (/review|games?\b|millionaire|jeopardy|kahoot|wordwall/.test(where)) k.push("Review game");
    if (/\b(quiz|quizzes|tests?|exams?)\b/.test(where)) k.push("Test & quiz");
    if (key) k.push("Answer key");
    if (/textbook|student'?s book|teacher'?s book|workbook|activity book/.test(all)) k.push("Textbook");
    if (/flash ?cards?/.test(all)) k.push("Flashcards");
    return k;
  }
  /* View in the browser (Google's viewer) without downloading */
  function viewUrl(id, ext, mode) {
    mode = mode || "preview";
    if (ext === "gdoc") return "https://docs.google.com/document/d/" + id + "/" + mode;
    if (ext === "gslides") return "https://docs.google.com/presentation/d/" + id + "/" + mode;
    if (ext === "gsheet") return "https://docs.google.com/spreadsheets/d/" + id + "/" + mode;
    return "https://drive.google.com/file/d/" + id + "/" + mode;
  }
  var AUDIO_EXT = /^(mp3|m4a|wav|ogg|aac)$/;
  function viewBtn(id, ext, name) {
    if (AUDIO_EXT.test(ext)) return '<a class="btn-small btn-view btn-play" href="' + esc(viewUrl(id, ext, "view")) + '" target="_blank" rel="noopener" data-view="' + esc(id) + '" data-ext="' + esc(ext) + '" data-name="' + esc(name) + '" aria-label="Play ' + esc(name) + '">Play</a>';
    return '<a class="btn-small btn-view" href="' + esc(viewUrl(id, ext, "view")) + '" target="_blank" rel="noopener" data-view="' + esc(id) + '" data-ext="' + esc(ext) + '" data-name="' + esc(name) + '" aria-label="View ' + esc(name) + '">View</a>';
  }
  /* Word documents download as PDF or Word. If the same folder holds a PDF with the same name, the two become one card
     and the PDF button gives that file; otherwise Google makes the PDF from the Word document on the spot. */
  var WORD_EXT = /^(docx?|gdoc|odt)$/, pdfTwin = {}, tooBig = {};
  [window.DRIVE].concat(Object.keys(window.DRIVES || {}).map(function (k) { return window.DRIVES[k]; })).forEach(function (snap) {
    var pdfs = {}, items = (snap && snap.items) || [];
    var key = function (n) { return n[2] + "|" + n[1].toLowerCase().trim(); };
    items.forEach(function (n) { if (n[3] === "pdf") pdfs[key(n)] = n; });
    items.forEach(function (n) {
      if (n[4] > 10240) tooBig[n[0]] = 1;   /* Google converts files up to about 10 MB */
      var t = WORD_EXT.test(n[3]) && pdfs[key(n)];
      if (t && t[2] !== -1) { pdfTwin[n[0]] = t[0]; t[2] = -1; }   /* parent -1 takes the PDF out of the lists */
    });
  });
  /* Files listed in pdf-data.js have their own PDF in assets/pdf, because Google breaks their layout */
  var ownPdf = {};
  (window.OWN_PDFS || []).forEach(function (id) { ownPdf[id] = 1; });
  function pdfUrl(id) {
    if (pdfTwin[id]) return fileUrl(pdfTwin[id], "pdf");
    if (ownPdf[id]) return "assets/pdf/" + id + ".pdf";
    return tooBig[id] ? "" : "https://docs.google.com/document/d/" + id + "/export?format=pdf";
  }
  function pdfName(name) { return name.replace(/\.(docx?|odt)$/i, "").replace(/[\\/:*?"<>|]+/g, "-").trim() + ".pdf"; }
  function downloadBtn(href, text, label, file) { return '<a class="btn-small btn-download" href="' + esc(href) + '" download' + (file ? '="' + esc(file) + '"' : "") + ' rel="noopener" aria-label="' + esc(label) + '">' + text + "</a>"; }
  function fileActions(id, ext, name) {
    var pdf = WORD_EXT.test(ext) ? pdfUrl(id) : "";
    return '<span class="file-actions' + (pdf ? " has-two" : "") + '">' + viewBtn(id, ext, name) +
      (pdf ? downloadBtn(pdf, "PDF", "Download " + name + " as PDF", pdfName(name)) + downloadBtn(fileUrl(id, ext), "Word", "Download " + name + " as Word") :
        downloadBtn(fileUrl(id, ext), "Download", "Download " + name)) + "</span>";
  }
  /* ---------- Thumbnails: every file is shown as a card with a picture of its first page or slide ----------
     Google makes the picture from the file itself, so new Drive files get one with no extra work here.
     A drawn tile sits under each picture: it shows while the picture loads, and stays for audio, links
     and the few files Google has no picture for. */
  var thumbWidth = (navigator.connection || {}).saveData ? 240 : 400;
  /* Files listed in thumbs-data.js have their own picture in assets/thumbs */
  var ownThumbs = {};
  (window.OWN_THUMBS || []).forEach(function (id) { ownThumbs[id] = 1; });
  function thumbUrl(id) { if (ownThumbs[id]) return "assets/thumbs/" + id + ".webp"; return "https://lh3.googleusercontent.com/d/" + id + "=w" + thumbWidth + "-rw"; }
  function thumbUrl2(id) { return "https://drive.google.com/thumbnail?id=" + id + "&sz=w" + thumbWidth; }
  function shapeOf(ext) {
    return AUDIO_EXT.test(ext) ? "audio" : /^(mp4|mov|webm|url)$/.test(ext) ? "video" : /^(pptx?|gslides)$/.test(ext) ? "slides" :
      /^(xlsx?|gsheet)$/.test(ext) ? "sheet" : /^(jpe?g|png|gif|webp)$/.test(ext) ? "image" : "doc";
  }
  var tileArt = {
    audio: '<path d="M6 20v8M12 14v20M18 8v32M24 16v16M30 11v26M36 17v14M42 21v6"/>',
    video: '<rect x="4" y="9" width="40" height="30" rx="4"/><path d="M20 18v12l10-6z" fill="currentColor"/>',
    slides: '<rect x="4" y="8" width="40" height="26" rx="2"/><path d="M12 17h16M12 24h10M24 34v7M17 41h14"/>',
    sheet: '<rect x="6" y="7" width="36" height="34" rx="2"/><path d="M6 17h36M6 29h36M18 7v34"/>',
    image: '<rect x="5" y="8" width="38" height="32" rx="2"/><circle cx="16" cy="18" r="3.5"/><path d="m5 35 12-10 8 7 7-6 11 9"/>',
    folder: '<path d="M4 38V11h14l4 5h22v22z"/>',
    doc: '<path d="M11 4h18l9 9v31H11zM29 4v9h9M17 21h15M17 28h15M17 35h9"/>'
  };
  function filePic(id, ext, inner) {
    var shape = ext === "d" ? "folder" : shapeOf(ext);
    return '<span class="pic pic-' + shape + '"><svg class="pic-tile" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + tileArt[shape] + "</svg>" +
      (id && shape !== "audio" && ext !== "url" && ext !== "txt" ? '<img src="' + esc(thumbUrl(id)) + '" data-thumb="' + esc(id) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : "") + (inner || "") + "</span>";
  }
  document.addEventListener("load", function (e) {
    var t = e.target; if (!t.getAttribute || !t.getAttribute("data-thumb")) return;
    t.classList.toggle("is-wide", t.naturalWidth > t.naturalHeight * 1.2);
    t.classList.add("is-in");
  }, true);
  /* No picture at the first address: try the second one once, then leave the drawn tile */
  document.addEventListener("error", function (e) {
    var t = e.target; if (!t.getAttribute || !t.getAttribute("data-thumb")) return;
    if (t.hasAttribute("data-retry") || ownThumbs[t.getAttribute("data-thumb")]) { t.remove(); return; }
    t.setAttribute("data-retry", "1"); t.src = thumbUrl2(t.getAttribute("data-thumb"));
  }, true);
  function extBadge(ext, two) { return two ? '<span class="ext ext-docx">PDF + WORD</span>' : '<span class="ext ext-' + esc(ext) + '">' + esc(extLabel[ext] || (ext || "file").toUpperCase()) + "</span>"; }
  /* The picture opens the file, like the View button (so keyboards and screen readers skip it) */
  function picLink(id, ext, name) {
    return '<a class="pic-link" href="' + esc(viewUrl(id, ext, "view")) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true" data-view="' + esc(id) + '" data-ext="' + esc(ext) + '" data-name="' + esc(name) + '">' +
      filePic(id, ext, extBadge(ext, WORD_EXT.test(ext) && pdfUrl(id))) + "</a>";
  }
  /* n = a Drive item; label = the name to show; note = extra HTML under the name (folder path) */
  function fileCard(n, label, note) {
    return '<li class="fcard">' + picLink(n[0], n[3], n[1]) +
      '<span class="lib-name" title="' + esc(n[1]) + '"><b>' + esc(label || n[1]) + "</b>" + (note ? '<span class="muted">' + note + "</span>" : "") +
      (n[4] ? '<span class="muted lib-size">' + fmtKB(n[4]) + "</span>" : "") + "</span>" + fileActions(n[0], n[3], n[1]) + "</li>";
  }
  function fileRow(n, note) {
    return '<li class="lib-file">' + extBadge(n[3]) + '<span class="lib-name"><b>' + esc(n[1]) + "</b>" + (note ? '<span class="muted">' + note + "</span>" : "") + "</span>" +
      '<span class="muted lib-size">' + fmtKB(n[4]) + "</span>" + fileActions(n[0], n[3], n[1]) + "</li>";
  }
  /* A list of files: [{ n: item, note: html }]. Cards with pictures, or plain rows when they are all sound files. */
  function fileList(list) {
    if (list.every(function (f) { return AUDIO_EXT.test(f.n[3]); }))
      return '<ul class="lib-files">' + list.map(function (f) { return fileRow(f.n, f.note); }).join("") + "</ul>";
    return '<ul class="fcards">' + list.map(function (f) { return fileCard(f.n, "", f.note); }).join("") + "</ul>";
  }
  /* Page numbers under long lists: Previous 1 2 3 ... Next */
  var PER_PAGE = 25;
  function pager(total, pg, per) {
    per = per || PER_PAGE;
    var n = Math.ceil(total / per); if (n <= 1) return "";
    var from = (pg - 1) * per + 1, to = Math.min(total, pg * per), nums = [], last = 0;
    for (var i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - pg) <= 2) nums.push(i);
    var html = nums.map(function (i) {
      var gap = i - last > 1 ? '<span class="pg-gap" aria-hidden="true">…</span>' : ""; last = i;
      return gap + '<button type="button" class="pg-num" data-pg="' + i + '"' + (i === pg ? ' aria-current="page"' : "") + ">" + i + "</button>";
    }).join("");
    return '<nav class="pager" aria-label="Pages"><p class="pg-info">Page ' + pg + " of " + n + " · files " + from + "–" + to + " of " + total + "</p>" +
      '<div class="pg-row"><button type="button" class="pg-step" data-pg="' + (pg - 1) + '"' + (pg === 1 ? " disabled" : "") + ">‹ Previous</button>" + html +
      '<button type="button" class="pg-step" data-pg="' + (pg + 1) + '"' + (pg === n ? " disabled" : "") + ">Next ›</button></div></nav>";
  }
  function pageSlice(list, pg, per) { per = per || PER_PAGE; return list.slice((pg - 1) * per, pg * per); }
  function clampPage(pg, total, per) { var n = Math.max(1, Math.ceil(total / (per || PER_PAGE))); return Math.min(Math.max(1, pg), n); }
  function openButton(link, label) {
    var d = directLink(link);
    if (d.kind === "file") return '<a class="btn-small btn-download" href="' + esc(d.href) + '" download rel="noopener">' + esc(label || "Download") + "</a>";
    if (d.kind !== "none") return '<a class="btn-small" href="' + esc(d.href) + '" target="_blank" rel="noopener">' + (d.kind === "folder" ? "Open folder" : "Open") + "</a>";
    return '<span class="btn-small" aria-disabled="true" title="Link not added yet">Coming soon</span>';
  }
  var sampleBadge = function (item) { return item.sample ? ' <span class="badge-sample">Sample</span>' : ""; };

  /* ---------- Router: one page per #hash ---------- */
  var pages = $$(".page").map(function (p) { return p.getAttribute("data-page"); });
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = null, leaveTimer = null;
  /* Each page can register a reset, so coming back to it starts fresh */
  var resets = {};
  var pendingAfter = null;   /* something to do once a page has opened and reset (used by layout menus) */
  function show() {
    var id = (location.hash || "#home").slice(1);
    if (/^unit-/.test(id)) id = "unit";   /* a unit's own page: #unit-<book>-<number>, drawn by units.js */
    if (pages.indexOf(id) === -1) id = "home";
    $$("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#nav").classList.remove("open");
    $("#menuBtn").setAttribute("aria-expanded", "false");
    if (id === current) return;
    var from = current && $('.page[data-page="' + current + '"]');
    var to = $('.page[data-page="' + id + '"]');
    if (current && resets[id]) resets[id]();
    if (pendingAfter && pendingAfter.page === id) { var pf = pendingAfter.fn; pendingAfter = null; pf(); }
    current = id;
    clearTimeout(leaveTimer);
    var enter = function () {
      $$(".page").forEach(function (p) { p.hidden = p !== to; p.classList.remove("page-leave", "page-enter"); });
      window.scrollTo(0, 0);
      if (!reduceMotion) { void to.offsetWidth; to.classList.add("page-enter"); }
      loadComments(id);
      crumbsFor(id);
    };
    if (from && !reduceMotion) { from.classList.add("page-leave"); leaveTimer = setTimeout(enter, 180); }
    else enter();
  }
  window.addEventListener("hashchange", show);

  /* ---------- Breadcrumbs: where you are, on every page but the home page ---------- */
  var pageNames = { teachers: "Lessons", applicants: "Recruitment exam", crmef: "CRMEF training year", communication: "Speaking and general English",
    improvement: "Improve your own English", forum: "Share your material", schools: "Schools by region", leave: "Leave and absence", howto: "How to use the site", contact: "Contact", browse: "Browse all files", explore: "Explore" };
  var crumbExtra = {};
  function crumbsFor(id) {
    var bar = $("#crumbbar"); if (!bar) return;
    bar.hidden = id === "home" || !pageNames[id];
    if (bar.hidden) return;
    var group = { schools: "Teacher tools", leave: "Teacher tools", applicants: "Become a teacher", crmef: "Become a teacher" }[id];
    var parts = ['<a href="#home">Home</a>'].concat(group ? ["<span>" + group + "</span>"] : [], ['<a href="#' + id + '">' + esc(pageNames[id]) + "</a>"]).concat((crumbExtra[id] || []).map(function (t) { return "<span>" + esc(t) + "</span>"; }));
    parts[parts.length - 1] = parts[parts.length - 1].replace(/^<a [^>]*>(.*)<\/a>$/, "<span>$1</span>").replace("<span>", '<span aria-current="page">');
    $("#crumbs").innerHTML = parts.join('<span class="crumb-sep" aria-hidden="true">›</span>');
  }
  function setCrumbs(id, extra) { crumbExtra[id] = extra; if (current === id) crumbsFor(id); }
  $("#menuBtn").addEventListener("click", function () {
    var open = $("#nav").classList.toggle("open");
    this.setAttribute("aria-expanded", String(open));
  });

  /* ---------- Drive buttons ---------- */
  $$("[data-drive]").forEach(function (a) {
    var link = (S.drives || {})[a.getAttribute("data-drive")];
    if (isSet(link)) { a.href = link; a.target = "_blank"; a.rel = "noopener"; }
    else {
      a.setAttribute("aria-disabled", "true");
      a.textContent += " (link coming soon)";
      a.addEventListener("click", function (e) { e.preventDefault(); });
    }
  });

  /* ---------- Materials ---------- */
  function thumb(m) {
    if (isSet(m.thumb)) return '<span class="thumb"><img src="' + esc(m.thumb) + '" alt=""></span>';
    return '<span class="thumb" aria-hidden="true"><svg viewBox="0 0 56 56" width="100%" height="100%">' +
      '<rect width="56" height="56" fill="' + esc(bookColor(m.book)) + '"/>' +
      '<g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"><rect x="16" y="16" width="24" height="24"/>' +
      '<rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)"/></g>' +
      '<path d="M24 20v13.5a3.5 3.5 0 1 1-2-3.2V20l10-2.5v11a3.5 3.5 0 1 1-2-3.2v-6.3z" fill="#fff"/></svg></span>';
  }
  function materialCard(m) {
    var audio = m.type === "Audio";
    var player = !audio ? "" : '<div class="player">' + (isSet(m.src) ?
      '<audio controls preload="none" src="' + esc(m.src) + '"></audio>' : '<p class="muted">Audio file not added yet.</p>') + "</div>";
    return '<article class="material' + (audio ? " material-audio" : "") + '">' +
      '<span class="material-bar" style="background:' + esc(bookColor(m.book)) + '"></span>' +
      (audio ? thumb(m) : "") +
      '<div class="material-body">' +
        '<div class="meta"><span class="type">' + esc(m.type) + "</span>" + sampleBadge(m) + "</div>" +
        "<h3>" + esc(m.title) + "</h3>" +
        '<div class="meta"><span>' + esc(m.level) + "</span><span>" + esc(m.book) + "</span><span>" + esc(m.unit || "") + "</span></div>" +
      "</div>" + (audio ? player : openButton(m.link)) +
    "</article>";
  }

  /* Annual plannings come from the books list, one per textbook */
  function allMaterials() {
    var plans = (S.books || []).map(function (b) {
      return { title: "Annual planning 2026–27", type: "Annual planning", book: b.name, level: b.level || "", unit: "Whole year", link: b.annualPlanning };
    });
    return plans.concat(S.materials || []);
  }
  /* ---------- Drive library: the High School and Middle School Program Drives, browsable on the site ----------
     The file lists come from assets/js/drive-data.js and middle-data.js. Every file downloads in one click. */
  var stageDrives = { "High School": window.DRIVE, "Middle School": (window.DRIVES || {}).middle };
  var DR, drIndex, drKids, hasDrive, lib = { scope: 0, at: 0 };
  function loadDrive(snap) {
    DR = (snap && snap.items) || []; drIndex = {}; drKids = {};
    DR.forEach(function (n, i) { drIndex[n[0]] = i; if (i) (drKids[n[2]] = drKids[n[2]] || []).push(i); });
    hasDrive = DR.length > 1; lib.scope = 0; lib.at = 0;
  }
  loadDrive(window.DRIVE);
  function drIsDir(i) { return DR[i][3] === "d"; }
  /* Folder names lose their sorting number ("4 - Tests & Quizzes" shows as "Tests & Quizzes") */
  function drName(i) { return i === 0 ? DR[0][1] : drIsDir(i) ? DR[i][1].replace(/^\d+\s*[-.]\s*/, "") : DR[i][1]; }
  function drByLink(link) { var id = isSet(link) ? (link.match(/folders\/([\w-]{10,})/) || [])[1] || driveId(link) : ""; return id && drIndex[id] !== undefined ? drIndex[id] : -1; }
  function drFind(parent, re, dir) {
    var k = (drKids[parent] || []).filter(function (i) { return drIsDir(i) === !!dir && re.test(DR[i][1]); });
    return k.length ? k[0] : -1;
  }
  function drTrail(i, upTo) {
    var t = [];
    while (i > 0 && i !== upTo) { t.unshift(i); i = DR[i][2]; }
    if (i === upTo) t.unshift(upTo);
    return t;
  }
  function drUnder(i, root) { while (i > 0 && i !== root) i = DR[i][2]; return i === root; }
  function drPathText(i, root) { return drTrail(DR[i][2], root).slice(1).map(drName).join(" / "); }
  function fmtKB(kb) { return !kb ? "" : kb >= 1024 ? (kb / 1024).toFixed(kb >= 10240 ? 0 : 1) + " MB" : kb + " KB"; }
  var extLabel = { gdoc: "DOCX", gslides: "PPTX", gsheet: "XLSX", url: "LINK" };
  function drFiles(list, root, showPath) {
    return fileList(list.map(function (i) { return { n: DR[i], note: showPath ? esc(drPathText(i, root)) : "" }; }));
  }
  function drCount(i) {
    var c = 0, st = [i];
    while (st.length) { var p = st.pop(); (drKids[p] || []).forEach(function (k) { if (drIsDir(k)) st.push(k); else c++; }); }
    return c;
  }
  /* Kinds of material, matched against a file's folder path and name */
  var typeMatch = {
    "Annual planning": /annual plan/i, "Lesson plan": /lesson plan/i, "Worksheet": /^(?!.*remedial).*worksheet/i,
    "Warm-up": /warm.?up/i, "Lead-in": /lead.?in/i, "Exit ticket": /exit.?ticket/i, "Plenary": /plenary/i,
    "Review game": /review|game/i, "Test & quiz": /\b(quiz|quizzes|test|tests)\b/i, "Remedial work": /remedial/i
  };
  function drMatches(i, root, q, type) {
    var n = DR[i], hay = (drPathText(i, root) + " " + n[1]).toLowerCase();
    if (type === "Audio") { if (!/^(mp3|m4a|wav|ogg)$/.test(n[3])) return false; }
    else if (type && kindsOf(drPathText(i, 0), n[1], n[3]).indexOf(type) === -1) return false;
    return q.every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function renderLibrary() {
    var box = $("#materialList"), root = lib.scope, q = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
    var crumbs = drTrail(lib.at, root).map(function (j, k, all) {
      var name = drName(j);
      return k === all.length - 1 ? '<span aria-current="page">' + esc(name) + "</span>" : '<button type="button" data-open="' + j + '">' + esc(name) + "</button>";
    }).join('<span class="sep" aria-hidden="true">/</span>');
    if (q.length || filter.type) {
      var hits = [], st = [lib.at];
      while (st.length) { var p = st.shift(); (drKids[p] || []).forEach(function (k) { if (drIsDir(k)) st.push(k); else if (drMatches(k, lib.at, q, filter.type)) hits.push(k); }); }
      var key = filter.q + "|" + filter.type + "|" + lib.at;
      if (lib.pgKey !== key) { lib.pgKey = key; lib.pg = 1; }
      lib.pg = clampPage(lib.pg || 1, hits.length);
      var shown = pageSlice(hits, lib.pg);
      box.innerHTML = '<div class="lib"><nav class="lib-crumbs" aria-label="Folder">' + crumbs + '</nav>' +
        (shown.length ? drFiles(shown, lib.at, true) :
          '<p class="empty">Nothing matches yet. Try another word, or clear the filters.</p>') +
        pager(hits.length, lib.pg) + "</div>";
      $("#fCount").textContent = hits.length + (hits.length === 1 ? " file" : " files");
      return;
    }
    var kids = drKids[lib.at] || [], dirs = kids.filter(drIsDir), files = kids.filter(function (i) { return !drIsDir(i); });
    box.innerHTML = '<div class="lib"><nav class="lib-crumbs" aria-label="Folder">' + crumbs + "</nav>" +
      (dirs.length ? '<div class="lib-folders">' + dirs.map(function (i) {
        var c = drCount(i);
        return '<button type="button" class="lib-folder" data-open="' + i + '"><b>' + esc(drName(i)) + '</b><span class="muted">' + c + (c === 1 ? " file" : " files") + "</span></button>";
      }).join("") + "</div>" : "") +
      (files.length ? drFiles(files, root, false) : "") +
      (!dirs.length && !files.length ? '<p class="empty">This folder is empty for now.</p>' : "") + "</div>";
    var total = drCount(lib.at);
    $("#fCount").textContent = total + (total === 1 ? " file in this folder" : " files in this folder");
  }
  function libOpen(i, asScope) {
    if (asScope) lib.scope = i;
    else if (!drUnder(i, lib.scope)) lib.scope = 0;
    lib.at = i;
    renderLibrary();
  }
  function levelFolder(level) {
    var re = { "Common Core": /common core/i, "1BAC": /1\s?bac/i, "2BAC": /2\s?bac/i, "1AC": /spotlight 1/i, "2AC": /spotlight 2/i, "3AC": /spotlight 3/i }[level];
    return re ? drFind(0, re, true) : -1;
  }
  function scopeFromFilters() {
    var b = (S.books || []).filter(function (x) { return x.name === filter.book; })[0];
    var i = b ? drByLink(b.folder) : -1;
    if (i < 0 && filter.level) i = levelFolder(filter.level);
    lib.scope = i < 0 ? 0 : i; lib.at = lib.scope;
  }
  function useLibrary() { return hasDrive; }
  /* The parts of a book: its textbooks, audio and annual planning, found in its Drive folder */
  function bookParts(b) {
    var f = drByLink(b.folder), out = {};
    if (f < 0) return out;
    var tb = drFind(f, /textbook/i, true), au = drFind(f, /audio/i, true);
    if (tb >= 0) {
      out.studentsBook = drFind(tb, /student/i); out.teachersBook = drFind(tb, /teacher/i); out.workbook = drFind(tb, /workbook|activity book/i);
    }
    out.audio = au; out.annualPlanning = drFind(f, /annual plan/i); out.folder = f;
    if (out.annualPlanning < 0) {
      /* Middle School keeps its plannings together in one "Annual Plannings" folder */
      var ap = drFind(0, /annual plan/i, true);
      if (ap >= 0) out.annualPlanning = drFind(ap, new RegExp(b.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i"));
    }
    return out;
  }

  function versionTile(label, note, link) {
    var d = directLink(link), ok = d.kind !== "none";
    var attrs = d.kind === "file" ? ' download rel="noopener"' : ' target="_blank" rel="noopener"';
    note = d.kind === "file" ? "Download" : d.kind === "folder" ? "Open folder" : note;
    return (ok ? '<a class="version" href="' + esc(d.href) + '"' + attrs + ">" : '<div class="version" aria-disabled="true">') +
      "<b>" + esc(label) + '</b><span class="muted">' + (ok ? esc(note) : "Coming soon") + "</span>" + (ok ? "</a>" : "</div>");
  }
  /* A book tile: a file in the Drive library downloads, a folder opens below, otherwise the link from content.js */
  function partTile(label, i, link) {
    if (i === undefined || i < 0) return versionTile(label, "Open in Drive", link);
    if (drIsDir(i)) return '<button type="button" class="version" data-open="' + i + '">' + filePic("", /audio/i.test(label) ? "mp3" : "d") + '<b>' + esc(label) + '</b><span class="muted">Browse ' + drCount(i) + " files</span></button>";
    return '<div class="version version-file">' + picLink(DR[i][0], DR[i][3], DR[i][1]) + '<b>' + esc(label) + '</b><span class="muted">' + (fmtKB(DR[i][4]) || "File") + "</span>" + fileActions(DR[i][0], DR[i][3], label) + "</div>";
  }
  function renderBookPanel(name) {
    var panel = $("#bookPanel");
    var b = (S.books || []).filter(function (x) { return x.name === name; })[0];
    if (!b) { panel.hidden = true; panel.innerHTML = ""; return; }
    var parts = useLibrary() ? bookParts(b) : {};
    panel.style.setProperty("--book", b.color);
    panel.innerHTML = '<div class="book-panel-head"><p class="eyebrow">' + esc(b.stage) + " · " + esc(b.level) + "</p><h2>" + esc(b.name) + "</h2>" +
      (b.subtitle ? '<p class="muted">' + esc(b.subtitle) + "</p>" : "") + "</div>" +
      '<div class="versions">' +
        partTile("All materials", parts.folder, b.folder) +
        partTile("Student's Book", parts.studentsBook, b.studentsBook) +
        partTile("Teacher's Book", parts.teachersBook, b.teachersBook) +
        /* some books have no workbook at all (Insight, Al Massar): no empty tile for them */
        (parts.workbook >= 0 || directLink(b.workbook).kind !== "none" ? partTile("Workbook", parts.workbook, b.workbook) : "") +
        partTile("Official audio", parts.audio, b.audio) +
        partTile("Annual planning", parts.annualPlanning, b.annualPlanning) +
      "</div>";
    panel.hidden = false;
  }


  /* ---------- Units: a textbook laid out unit by unit, lesson by lesson ----------
     Each unit folder becomes an expandable row; its lesson (or skill) folders become lines with their files.
     Book-wide folders sorted by unit (audio, warm-ups, exit tickets) are pulled into the matching unit. */
  var unitNo = function (t) { var m = String(t).match(/^(?:\d+\s*[-.]\s*)?unit\s*(\d+)/i); return m ? +m[1] : -1; };
  function cleanName(t) {
    return String(t).replace(/^U\d+\s*L?\d*\s*-\s*/i, "").replace(/^\d+\s*[-.]\s*/, "").replace(/^(lesson|unit)\s*\d+\s*-\s*/i, "") || t;
  }
  function filesUnder(i) {
    var out = [], st = [i];
    while (st.length) { var p = st.shift(); (drKids[p] || []).forEach(function (k) { if (drIsDir(k)) st.push(k); else out.push(k); }); }
    return out;
  }
  var isAudio = function (i) { return /^(mp3|m4a|wav|ogg)$/.test(DR[i][3]); };
  function unitLine(title, files, folder) {
    /* A layout can draw the unit sections its own way (Journey groups each lesson's plan, worksheet and audio) */
    if (window.TC_unitLine) return window.TC_unitLine(title, files, folder, { DR: DR, esc: esc, cleanName: cleanName, fileUrl: fileUrl, viewUrl: viewUrl, kindsOf: kindsOf, extLabel: extLabel });
    var audio = files.filter(isAudio), other = files.filter(function (i) { return !isAudio(i); });
    var cards = other.map(function (i) { return fileCard(DR[i], cleanName(DR[i][1])); }).join("") +
      (audio.length ? '<li class="fcard"><button type="button" class="fcard-open" data-open="' + folder + '">' + filePic("", "mp3", '<span class="ext ext-mp3">AUDIO</span>') +
        '<span class="lib-name"><b>Audio</b><span class="muted">' + audio.length + (audio.length === 1 ? " track" : " tracks") + '</span></span><span class="link-arrow">Open</span></button></li>' : "");
    return '<div class="unit-line"><h4>' + esc(title) + "</h4>" + (cards ? '<ul class="fcards fcards-sm">' + cards + "</ul>" : '<span class="muted">Coming soon</span>') + "</div>";
  }
  function sharedTitle(t) {
    return /warm/i.test(t) ? "Warm-ups" : /exit/i.test(t) ? "Exit tickets" : /audio/i.test(t) ? "Audio" : /flash/i.test(t) ? "E-Flashcards" : /video/i.test(t) ? "Video links" : t;
  }
  function renderUnits(name) {
    var box = $("#bookUnits");
    var b = (S.books || []).filter(function (x) { return x.name === name; })[0];
    var f = b && useLibrary() ? drByLink(b.folder) : -1;
    var units = f < 0 ? [] : (drKids[f] || []).filter(function (i) { return drIsDir(i) && unitNo(DR[i][1]) >= 0; })
      .sort(function (a, c) { return unitNo(DR[a][1]) - unitNo(DR[c][1]); });
    if (!units.length) { box.hidden = true; box.innerHTML = ""; return; }
    /* Book-wide folders that hold one sub-folder per unit, e.g. "3 - Warm Up PPTs / Unit 4" */
    var shared = {};
    (drKids[f] || []).forEach(function (d) {
      if (!drIsDir(d) || unitNo(DR[d][1]) >= 0 || /textbook/i.test(DR[d][1])) return;
      var byFolder = (drKids[d] || []).some(function (u) { return drIsDir(u) && unitNo(DR[u][1]) >= 0; });
      if (!byFolder) {
        /* Filed by skill instead of by unit (e.g. "4 - Exit Ticket PPTs / Grammar"): sort the files by the unit in their name */
        var groups = {};
        filesUnder(d).forEach(function (i) { var no = unitNo(DR[i][1]); if (no >= 0) (groups[no] = groups[no] || []).push(i); });
        Object.keys(groups).forEach(function (no) { (shared[no] = shared[no] || []).push({ title: sharedTitle(drName(d)), i: d, files: groups[no] }); });
        return;
      }
      (drKids[d] || []).forEach(function (u) {
        var no = unitNo(DR[u][1]); if (!drIsDir(u) || no < 0) return;
        (shared[no] = shared[no] || []).push({ title: sharedTitle(drName(d)).replace(new RegExp("^" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*-\\s*", "i"), "").replace(/^00\s*-\s*/, ""), i: u });
      });
    });
    box.innerHTML = '<h2 class="section-title"><span class="step-no">3</span> Choose a unit</h2>' +
      '<div class="unit-list">' + units.map(function (u) {
        var no = unitNo(DR[u][1]), title = DR[u][1].replace(/^(?:\d+\s*[-.]\s*)?unit\s*\d+\s*[-.:]?\s*/i, "");
        var count = drCount(u) + (shared[no] || []).reduce(function (t, x) { return t + (x.files ? x.files.length : drCount(x.i)); }, 0);
        return '<details class="unit" data-unit="' + u + '"><summary><span class="unit-no">Unit ' + no + '</span><span class="unit-title">' + esc(title || "Unit " + no) +
          '</span><span class="muted unit-count">' + count + (count === 1 ? " file" : " files") + "</span></summary><div class=\"unit-body\"></div></details>";
      }).join("") + "</div>";
    box.hidden = false;
    $$(".unit", box).forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (!d.open || d.getAttribute("data-ready")) return;
        var u = +d.getAttribute("data-unit"), no = unitNo(DR[u][1]);
        var kids = drKids[u] || [], dirs = kids.filter(drIsDir), loose = kids.filter(function (i) { return !drIsDir(i); });
        var html = dirs.map(function (i) { return unitLine(cleanName(DR[i][1]), filesUnder(i), i); }).join("") +
          (loose.length ? unitLine("Unit files", loose, u) : "") +
          (shared[no] || []).map(function (x) { return unitLine(x.title, x.files || filesUnder(x.i), x.i); }).join("") +
          '<div class="unit-foot"><button type="button" class="link-arrow" data-open="' + u + '">Open the unit folder</button></div>';
        $(".unit-body", d).innerHTML = html;
        d.setAttribute("data-ready", "1");
      });
    });
  }

  /* ---------- Stage switch: Middle School / High School ---------- */
  var stages = S.stages || [{ name: "High School", levels: S.levels || [] }];
  var stage = stages[0].name;
  function stageLevels() { return (stages.filter(function (s) { return s.name === stage; })[0] || stages[0]).levels; }
  function setStage(name) {
    stage = name;
    loadDrive(stageDrives[name]);
    $$("#stageSwitch button").forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-stage") === name)); });
    $("#fLevel").innerHTML = '<option value="">All levels</option>' + stageLevels().map(function (l) { return "<option>" + esc(l) + "</option>"; }).join("");
    filter.level = "";
    $$("#teacherShelf .book").forEach(function (b) {
      var book = (S.books || []).filter(function (x) { return x.name === b.getAttribute("data-book"); })[0];
      b.hidden = !!(book && book.stage && book.stage !== name);
    });
    $("#fBook").innerHTML = '<option value="">All textbooks</option>' + (S.books || []).filter(function (b) { return !b.stage || b.stage === name; })
      .map(function (b) { return "<option>" + esc(b.name) + "</option>"; }).join("");
    $$("[data-stage-only]").forEach(function (el) { el.hidden = el.getAttribute("data-stage-only") !== name; });
    $("#quickFolders").innerHTML = (S.teacherFolders || []).filter(function (f) { return !f.stage || f.stage === name; }).map(function (f) {
      var i = useLibrary() ? drByLink(f.link) : -1;
      if (i >= 0) return '<button type="button" class="quick-folder" data-open="' + i + '" data-scope="1">' + esc(f.label) + "</button>";
      return isSet(f.link) ? '<a class="quick-folder" href="' + esc(f.link) + '" target="_blank" rel="noopener">' + esc(f.label) + "</a>" : "";
    }).join("");
    var cur = (S.books || []).filter(function (x) { return x.name === filter.book; })[0];
    countRealms();
    setBook(cur && cur.stage && cur.stage !== name ? "" : filter.book);
  }

  var filter = { q: "", level: "", book: "", type: "" };
  function renderMaterials() {
    if (useLibrary()) { renderLibrary(); return; }
    var q = filter.q.toLowerCase();
    var list = allMaterials().filter(function (m) {
      if (stageLevels().indexOf(m.level) === -1) return false;
      if (filter.level && m.level !== filter.level) return false;
      if (filter.book && m.book !== filter.book) return false;
      if (filter.type && m.type !== filter.type) return false;
      if (q && (m.title + " " + m.unit + " " + m.book + " " + m.type).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    $("#materialList").innerHTML = list.length ? list.map(materialCard).join("") :
      '<p class="empty">No materials match these filters yet. Try another level or textbook.</p>';
    $("#fCount").textContent = list.length + (list.length === 1 ? " material" : " materials");
  }

  $("#fTypes").innerHTML = ['<button class="chip" type="button" data-type="" aria-pressed="true">All types</button>']
    .concat((S.types || []).map(function (t) { return '<button class="chip" type="button" data-type="' + esc(t) + '" aria-pressed="false">' + esc(t) + "</button>"; })).join("");
  $("#fTypes").addEventListener("click", function (e) {
    var btn = e.target.closest(".chip"); if (!btn) return;
    filter.type = btn.getAttribute("data-type");
    $$(".chip", this).forEach(function (c) { c.setAttribute("aria-pressed", String(c === btn)); });
    renderMaterials();
  });
  function setType(t) {
    filter.type = t;
    $$("#fTypes .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.getAttribute("data-type") === t)); });
    renderMaterials();
  }
  /* Shortcut chips on other pages ("Also useful from the teachers' library"): open the Teachers page
     already filtered to that kind of file. Opening the page resets it, so the filter is applied after the reset. */
  var pendingType = null;
  function applyPendingType() {
    if (pendingType === null) return;
    var t = pendingType; pendingType = null;
    setType(t);
    setTimeout(function () { var f = $(".filters"); if (f) f.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 260);
  }
  $$("[data-goto-type]").forEach(function (a) {
    a.addEventListener("click", function () {
      pendingType = a.getAttribute("data-goto-type");
      if (location.hash === "#teachers") applyPendingType();
    });
  });
  $("#fSearch").addEventListener("input", function () { filter.q = this.value; renderMaterials(); });
  $("#fLevel").addEventListener("change", function () { filter.level = this.value; scopeFromFilters(); renderMaterials(); });
  /* Folder buttons anywhere on the Teachers page open that folder in the library */
  $('[data-page="teachers"]').addEventListener("click", function (e) {
    var pb = e.target.closest("#materialList [data-pg]");
    if (pb) { lib.pg = +pb.getAttribute("data-pg"); renderLibrary(); $(".filters").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); return; }
    var b = e.target.closest("[data-open]"); if (!b || !useLibrary()) return;
    libOpen(+b.getAttribute("data-open"), b.hasAttribute("data-scope"));
    if (b.closest("#bookPanel, #quickFolders, #bookUnits")) $(".filters").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });
  $("#fBook").addEventListener("change", function () { setBook(this.value); });
  /* Realm tabs: the Textbook Realm is the library; the PPT Realm is coming soon */
  function countRealms() {
    var c = 0;
    DR.forEach(function (n, i) { if (i && !drIsDir(i) && n[2] !== -1) c++; });
    $('.realm-count[data-count="textbook"]').textContent = hasDrive ? c.toLocaleString("en") + " files" : "";
  }
  $("#realms").addEventListener("click", function (e) {
    var b = e.target.closest(".realm"); if (!b) return;
    var k = b.getAttribute("data-realm");
    $$("#realms .realm").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
    $("#realmTextbook").hidden = k !== "textbook";
    $("#realmPpt").hidden = k !== "ppt";
  });
  function bookTile(b) {
    return '<button class="book" type="button" data-book="' + esc(b.name) + '" aria-pressed="false" style="background:' + esc(b.color) + '">' +
      "<small>" + esc(b.level || "Textbook") + "</small><span>" + esc(b.name) + (b.subtitle ? "<em>" + esc(b.subtitle) + "</em>" : "") + "</span></button>";
  }
  function setBook(name) {
    filter.book = name;
    $("#fBook").value = name;
    $$("#teacherShelf .book").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-book") === name)); });
    renderBookPanel(name);
    renderUnits(name);
    setCrumbs("teachers", [stage].concat(name ? [name] : []));
    scopeFromFilters();
    renderMaterials();
  }
  $("#teacherShelf").innerHTML = (S.books || []).map(bookTile).join("");
  $("#teacherShelf").addEventListener("click", function (e) {
    var btn = e.target.closest(".book"); if (!btn) return;
    setBook(btn.getAttribute("aria-pressed") === "true" ? "" : btn.getAttribute("data-book"));
  });
  renderMaterials();

  $("#stageSwitch").innerHTML = stages.map(function (s) {
    return '<button type="button" role="tab" data-stage="' + esc(s.name) + '" aria-selected="false">' + esc(s.name) + "</button>";
  }).join("");
  $("#stageSwitch").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setStage(b.getAttribute("data-stage")); });
  setStage(stage);
  resets.teachers = function () {
    filter.q = ""; filter.type = ""; filter.book = ""; $("#fSearch").value = "";
    $$("#fTypes .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(!c.getAttribute("data-type"))); });
    $$("#realms .realm").forEach(function (x) { x.setAttribute("aria-selected", String(x.getAttribute("data-realm") === "textbook")); });
    $("#realmTextbook").hidden = false; $("#realmPpt").hidden = true;
    setStage(stages[0].name);
    applyPendingType();
  };

  /* ---------- Home ---------- */
  $("#homeTypes").innerHTML = (S.types || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  if (hasDrive) {
    var plans = DR.map(function (n, i) { return i; }).filter(function (i) { return !drIsDir(i) && /^annual plan/i.test(DR[i][1]); });
    $(".section-title", $("#homeRecent").parentNode).textContent = "Annual plannings 2026–27";
    $("#homeRecent").innerHTML = drFiles(plans, 0, true);
  } else {
    $("#homeRecent").innerHTML = (S.materials || []).slice(0, 6).map(materialCard).join("");
  }
  $("#homeShelf").innerHTML = (S.books || []).map(bookTile).join("");
  $("#homeShelf").addEventListener("click", function (e) {
    var btn = e.target.closest(".book"); if (!btn) return;
    var book = (S.books || []).filter(function (x) { return x.name === btn.getAttribute("data-book"); })[0];
    if (book && book.stage && book.stage !== stage) setStage(book.stage);
    setBook(btn.getAttribute("data-book"));
    location.hash = "#teachers";
  });

  /* ---------- Applicants and CRMEF ---------- */

  /* A section with its own Drive snapshot (assets/js/<section>-data.js) becomes a browsable library:
     the chips are its main folders, search looks through every file, and every file downloads in one click. */
  var sectionOpeners = {};
  /* Clearer names for a few Drive folders (display only; the old name still works in the search box) */
  var folderNames = { "S1": "Semester 1", "S2": "Semester 2", "Useful Materials (Books, Lesson Plans, Etc)": "Books, lesson plans and more",
    "Reports (Presentations + Practicum)": "Practicum and presentation reports", "Extras (Mainly Advice)": "Advice and extras" };
  function folderName(t) { return folderNames.hasOwnProperty(t) ? folderNames[t] : t; }
  function sectionLibrary(key, items) {
    var kids = {}, open = 0, q = "", pg = 1, pgKey = "";
    items.forEach(function (n, i) { if (i) (kids[n[2]] = kids[n[2]] || []).push(i); });
    var chips = $("#" + key + "Chips"), list = $("#" + key + "List"), count = $("#" + key + "Count");
    var isDir = function (i) { return items[i][3] === "d"; };
    var name = function (i) { return isDir(i) ? folderName(items[i][1].replace(/^\d+\s*[-.]\s*/, "")) : items[i][1]; };
    var trail = function (i) { var t = []; while (i > 0) { t.unshift(i); i = items[i][2]; } t.unshift(0); return t; };
    var where = function (i, from) { return trail(items[i][2]).filter(function (j) { return j && trail(j).indexOf(from) !== -1 && j !== from; }).map(name).join(" / "); };
    function total(i) { var c = 0, st = [i]; while (st.length) (kids[st.pop()] || []).forEach(function (k) { if (isDir(k)) st.push(k); else c++; }); return c; }
    function render() {
      var crumbs = trail(open).map(function (j, k, all) {
        var label = j ? name(j) : "All folders";
        return k === all.length - 1 ? '<span aria-current="page">' + esc(label) + "</span>" : '<button type="button" data-open="' + j + '">' + esc(label) + "</button>";
      }).join('<span class="sep" aria-hidden="true">/</span>');
      var words = q.split(/\s+/).filter(Boolean), html;
      if (words.length) {
        var hits = [], st = [open];
        while (st.length) (kids[st.shift()] || []).forEach(function (k) {
          if (isDir(k)) st.push(k);
          else { var hay = (where(k, open) + " " + trail(k).filter(function (j) { return j && j !== open && trail(j).indexOf(open) !== -1; }).map(function (j) { return items[j][1]; }).join(" ")).toLowerCase(); if (words.every(function (w) { return hay.indexOf(w) !== -1; })) hits.push(k); }
        });
        if (pgKey !== q + "|" + open) { pgKey = q + "|" + open; pg = 1; }
        pg = clampPage(pg, hits.length);
        html = hits.length ? fileList(pageSlice(hits, pg).map(function (i) { return { n: items[i], note: esc(where(i, open)) }; })) + pager(hits.length, pg) :
          '<p class="empty">Nothing matches yet. Try another word.</p>';
        count.textContent = hits.length + (hits.length === 1 ? " file" : " files");
      } else {
        var k = kids[open] || [], dirs = k.filter(isDir), files = k.filter(function (i) { return !isDir(i); });
        html = (dirs.length ? '<div class="lib-folders">' + dirs.map(function (i) {
            var c = total(i);
            return '<button type="button" class="lib-folder" data-open="' + i + '"><b>' + esc(name(i)) + '</b><span class="muted">' + (c ? c + (c === 1 ? " file" : " files") : "Coming soon") + "</span></button>";
          }).join("") + "</div>" : "") +
          (files.length ? fileList(files.map(function (i) { return { n: items[i] }; })) : "") +
          (!dirs.length && !files.length ? '<p class="empty">Nothing here yet. New files will appear soon.</p>' : "");
        var t = total(open);
        count.textContent = t + (t === 1 ? " file" : " files") + (open ? " in this folder" : "");
      }
      list.innerHTML = '<div class="lib">' + (open ? '<nav class="lib-crumbs" aria-label="Folder">' + crumbs + "</nav>" : "") + html + "</div>";
      var top = trail(open)[1] || 0;
      $$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", String(+c.getAttribute("data-open") === top)); });
    }
    list.className = "";
    chips.innerHTML = ['<button class="chip" type="button" data-open="0" aria-pressed="true">All</button>']
      .concat((kids[0] || []).filter(isDir).map(function (i) { return '<button class="chip" type="button" data-open="' + i + '" aria-pressed="false">' + esc(name(i)) + "</button>"; })).join("");
    $("#" + key + "Search").placeholder = "Search every file by name or folder...";
    $("#" + key + "Search").addEventListener("input", function () { q = this.value.trim().toLowerCase(); render(); });
    [chips, list].forEach(function (el) {
      el.addEventListener("click", function (e) {
        var pb = e.target.closest("[data-pg]");
        if (pb && el === list) { pg = +pb.getAttribute("data-pg"); render(); chips.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); return; }
        var b = e.target.closest("[data-open]"); if (!b) return;
        open = +b.getAttribute("data-open"); render();
        if (el === list && b.closest(".lib-crumbs, .lib-folders")) chips.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
      });
    });
    resets[key] = function () { open = 0; q = ""; $("#" + key + "Search").value = ""; render(); };
    sectionOpeners[key] = function (i) { open = i; q = ""; $("#" + key + "Search").value = ""; render(); };
    render();
  }

  /* English Communication and English Improvement: category chips + cards */
  function libraryPage(key) {
    var snap = (window.DRIVES || {})[key];
    if (snap && snap.items && snap.items.length > 1) { sectionLibrary(key, snap.items); return; }
    var data = S[key] || {}, active = "", q = "";
    var chips = $("#" + key + "Chips"), list = $("#" + key + "List"), count = $("#" + key + "Count");
    $("#" + key + "Search").addEventListener("input", function () { q = this.value.trim().toLowerCase(); render(); });
    chips.innerHTML = ['<button class="chip" type="button" data-cat="" aria-pressed="true">All</button>']
      .concat((data.categories || []).map(function (c) { return '<button class="chip" type="button" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + "</button>"; })).join("");
    function render() {
      var items = (data.items || []).filter(function (i) {
        if (active && i.category !== active) return false;
        return !q || (i.title + " " + i.category + " " + (i.desc || "")).toLowerCase().indexOf(q) !== -1;
      });
      count.textContent = items.length + (items.length === 1 ? " resource" : " resources");
      list.innerHTML = items.length ? items.map(function (r) {
        return '<article class="resource"><div class="meta"><span class="type">' + esc(r.category) + "</span>" + sampleBadge(r) + "</div><h3>" + esc(r.title) +
          "</h3><p>" + esc(r.desc) + "</p>" + openButton(r.link) + "</article>";
      }).join("") : '<p class="empty">Nothing matches yet. Try another word or category.</p>';
    }
    chips.addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      active = b.getAttribute("data-cat");
      $$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
      render();
    });
    resets[key] = function () {
      active = ""; q = ""; $("#" + key + "Search").value = "";
      $$(".chip", chips).forEach(function (c) { c.setAttribute("aria-pressed", String(!c.getAttribute("data-cat"))); });
      render();
    };
    render();
  }
  libraryPage("applicants");
  /* Oral exam lessons: the guides for candidates, shown above the folders */
  (function () {
    var items = ((window.DRIVES || {}).applicants || {}).items || [];
    var cards = (S.oralGuides || []).map(function (g) {
      var n = items.filter(function (x) { return x[0] === g.id; })[0];
      return n ? fileCard(n, g.title, esc(g.note)) : "";
    }).join("");
    if (cards) { $("#oralGuidesList").innerHTML = '<ul class="fcards">' + cards + "</ul>"; $("#oralGuides").hidden = false; }
  })();
  libraryPage("crmef");
  libraryPage("communication");
  libraryPage("improvement");
  /* PPT Realm (high school): shown once the PPT Realm Drive snapshot exists */
  (function () {
    var snap = (window.DRIVES || {}).ppt;
    if (!snap || !snap.items || snap.items.length < 2) return;
    $("#pptReady").hidden = false; $("#pptSoonHigh").hidden = true;
    var c = 0; snap.items.forEach(function (n, i) { if (i && n[3] !== "d") c++; });
    var el = $('.realm-count[data-count="ppt"]'); if (el) el.textContent = c.toLocaleString("en") + " files (high school)";
    sectionLibrary("ppt", snap.items);
  })();

  var v = S.video || {};
  $("#videoTitle").textContent = v.title || "Lesson simulation";
  $("#videoNote").textContent = v.note || "";
  $("#videoTips").innerHTML = (v.tips || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  if (isSet(v.voiceNotes)) { $("#voiceNotesLink").href = v.voiceNotes; }
  else { $("#voiceNotesLink").removeAttribute("href"); $("#voiceNotesLink").setAttribute("aria-disabled", "true"); $("#voiceNotesLink").textContent = "Oral test voice notes (coming soon)"; }
  if (isSet(v.youtubeId)) { $("#videoLink").href = "https://youtu.be/" + v.youtubeId; $("#videoLink").hidden = false; }
  if (isSet(v.youtubeId)) {
    $("#videoFrame").innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + esc(v.youtubeId) +
      '?rel=0" title="' + esc(v.title) + '" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  } else {
    $("#videoFrame").innerHTML = '<div class="video-placeholder"><div><span class="play" aria-hidden="true"></span>' +
      "<p>The video appears here once its YouTube ID is added.</p></div></div>";
  }

  /* The Forum page (approved posts and the upload form) lives in share.js */

  /* ---------- Forms (sent by FormSubmit to the email in content.js) ---------- */
  var FORMS = isSet(S.formsEmail) ? "https://formsubmit.co/" + String(S.formsEmail).trim() : "";
  function notConnected(msgEl) {
    msgEl.className = "form-msg note";
    msgEl.textContent = "This form is not connected yet, so nothing was sent. It goes live once the email is added in content.js.";
  }
  function busy(form, on) { $("button[type=submit]", form).disabled = on; }
  /* Contact: a small JSON request, with a real answer from the server */
  $("#contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this, msg = $("#contactMsg");
    msg.className = "form-msg";
    if (!form.checkValidity()) { msg.textContent = "Please add your email and a message."; form.reportValidity(); return; }
    if (!FORMS) { notConnected(msg); return; }
    var d = { _template: "table", _captcha: "false" };
    new FormData(form).forEach(function (v, k) { d[k] = v; });
    if (d._honey) { msg.className = "form-msg ok"; msg.textContent = "Message sent. Thank you."; return; }
    delete d._honey;
    d._subject = "Teacher's Compass: message from " + (d.name ? d.name + " (" + d.role + ")" : "a " + String(d.role).toLowerCase());
    d._replyto = d.email;
    busy(form, true); msg.textContent = "Sending...";
    /* The mail service can take a while to answer. After a moment the visitor sees "sent"
       and the request finishes in the background; a real failure still replaces the message. */
    var done = false, sent = function () {
      if (done) return; done = true;
      msg.className = "form-msg ok"; msg.textContent = "Message sent. Thank you."; form.reset(); busy(form, false);
    };
    var early = setTimeout(sent, 2500);
    fetch(FORMS.replace("formsubmit.co/", "formsubmit.co/ajax/"), {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d)
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (String(r.success) !== "true") throw new Error(r.message || "");
        clearTimeout(early); sent();
      })
      .catch(function () {
        clearTimeout(early); done = true; busy(form, false);
        msg.className = "form-msg"; msg.textContent = "It could not be sent. Check your connection and try again, or use WhatsApp or email on the right.";
      });
  });

  /* ---------- Search everything: one box for every library on the site (opens with the Search button or "/").
     It understands a teacher's words: "passive 2 bac worksheet" = the topic "passive", the level 2nd Bac, the kind Worksheet.
     Level, skill and kind can be typed or picked; a typed one lights its chip. ---------- */
  var gLibs = [
    { name: "High School", page: "teachers", snap: window.DRIVE },
    { name: "Middle School", page: "teachers", snap: (window.DRIVES || {}).middle, lv: "ms" },
    { name: "Recruitment exam", page: "applicants", snap: (window.DRIVES || {}).applicants, lv: "tt" },
    { name: "CRMEF training", page: "crmef", snap: (window.DRIVES || {}).crmef, lv: "tt" },
    { name: "General English", page: "communication", snap: (window.DRIVES || {}).communication, lv: "ge" },
    { name: "Your own English", page: "improvement", snap: (window.DRIVES || {}).improvement, lv: "ge" },
    { name: "One-hour PowerPoints", page: "teachers", snap: (window.DRIVES || {}).ppt }
  ].filter(function (l) { return l.snap && l.snap.items && l.snap.items.length > 1; });
  /* the three rows of chips; `q` = what a teacher may type for it, `hide` = the chip only shows when it is in use */
  var G_LV = [
    { id: "cc", label: "Common Core", q: /\b(?:common core|tronc commun|tc)\b/ },
    { id: "b1", label: "1st Bac", q: /\b(?:(?:1|1st|first)(?: year)? bac(?:calaureate)?|bac 1|1bac)\b/ },
    { id: "b2", label: "2nd Bac", q: /\b(?:(?:2|2nd|second)(?: year)? bac(?:calaureate)?|bac 2|2bac)\b/ },
    { id: "ms", label: "Middle school", q: /\b(?:middle school|college|[789]th grade)\b/ },
    { id: "tt", label: "Future teachers", q: /\b(?:crmef|trainees?)\b/ },
    { id: "ge", label: "General English", q: /\bgeneral english\b/ }
  ];
  var G_SK = [
    { id: "gr", label: "Grammar", q: /\bgrammar\b/, is: /grammar|new language/ },
    { id: "vo", label: "Vocabulary", q: /\bvocab(?:ulary)?\b/, is: /vocab/ },
    { id: "re", label: "Reading", q: /\breading\b/, is: /\bread(?:ing|ers?)?\b/ },
    { id: "li", label: "Listening", q: /\blistening\b/, is: /listening/ },
    { id: "sp", label: "Speaking", q: /\b(?:speaking|functions?|communication)\b/, is: /speaking|conversation|dialogue|\bfunctions?\b/ },
    { id: "wr", label: "Writing", q: /\bwriting\b/, is: /writing/ }
  ];
  var G_KD = [
    { id: "planning", label: "Annual planning", q: /\b(?:annual plan(?:ning)?s?|plannings?|progressions?)\b/, has: ["Annual planning"], hide: 1 },
    { id: "plan", label: "Lesson plan", q: /\b(?:lesson plans?|plans?)\b/, has: ["Lesson plan", "Master lesson plan"] },
    { id: "ws", label: "Worksheet", q: /\b(?:work ?sheets?|handouts?)\b/, has: ["Worksheet", "Master worksheet", "Remedial worksheet"] },
    { id: "ppt", label: "Slides", q: /\b(?:power ?points?|ppts?|slides|decks?)\b/, ext: /^(pptx?|gslides)$/ },
    { id: "warm", label: "Warm-up", q: /\b(?:warm ?ups?|warmers?)\b/, has: ["Warm-up"] },
    { id: "exit", label: "Exit ticket", q: /\bexit ?tickets?\b/, has: ["Exit ticket"] },
    { id: "key", label: "Answer key", q: /\b(?:answer keys?|keys?|corrections?)\b/, has: ["Answer key"] },
    { id: "test", label: "Test or quiz", q: /\b(quiz|test)(?:zes|s)?\b/, has: ["Test & quiz"] },
    { id: "audio", label: "Audio", q: /\b(?:audios?|mp3|tracks?)\b/, has: ["Audio"] },
    { id: "video", label: "Video", q: /\bvideos?\b/, has: ["Video"] },
    { id: "book", label: "Textbook", q: /\btext ?books?\b/, has: ["Textbook"], hide: 1 },
    { id: "cards", label: "Flashcards", q: /\bflash ?cards?\b/, has: ["Flashcards"], hide: 1 },
    { id: "game", label: "Review game", q: /\bgames?\b/, has: ["Review game"], hide: 1 }
  ];
  /* the same topic under the names teachers and textbooks use for it */
  var G_SYN = [
    ["past simple", "simple past"], ["present simple", "simple present"], ["present continuous", "present progressive"],
    ["past continuous", "past progressive"], ["reported speech", "indirect speech", "reporting"], ["conditionals", "conditional", "if clauses", "if clause"],
    ["wishes", "wish", "regrets", "regret"], ["modal verbs", "modals", "modal"], ["linking words", "linkers", "connectors", "connectives"],
    ["relative clauses", "relative clause", "relative pronouns"], ["comparatives", "comparative", "comparison", "comparing"], ["superlatives", "superlative"],
    ["passive voice", "passive"], ["phrasal verbs", "phrasal verb"], ["prefixes", "suffixes", "affixes"], ["adverbs of frequency", "frequency adverbs"],
    ["quantifiers", "much many", "some any", "countable"], ["gerunds", "gerund"], ["infinitives", "infinitive"], ["apologies", "apologising", "apologizing", "apology"],
    ["complaints", "complaining", "complaint"], ["advice", "advising"], ["opinions", "opinion"], ["requests", "request"], ["emails", "email", "e mail"],
    ["cv", "resume", "curriculum vitae"], ["future", "going to"], ["cause and effect", "cause effect"], ["concession", "contrast"], ["purpose", "in order to"]
  ];
  var G_GO = [
    { q: /\b(?:plannings?|annual plan\w*|progressions?)\b/, html: '<a class="g-go" href="#home" data-planning-list="1"><b>Annual plannings</b><span>eight designs for every textbook, PDF and PowerPoint</span></a>' },
    { q: /\bportfolios?\b/, html: '<a class="g-go" href="portfolio/index.html"><b>Portfolio maker</b><span>fill in your details, download your portfolio</span></a>' },
    { q: /\b(?:national|bac|baccalaureate) exams?\b|\bexam papers?\b|\bnational\b/, html: '<a class="g-go" href="exam/index.html"><b>2nd Bac national exam</b><span>past papers and answer keys</span></a>' }
  ];
  G_GO.push({ q: /\bmy week\b|\bthis week\b/, html: '<a class="g-go" href="#home" data-my-week="1"><b>My week</b><span>where each of your classes is this week in the annual planning</span></a>' });
  var G_STOP = /^(?:a|an|and|the|of|for|in|on|to|with|about|my|me|i|need|want|find)$/;
  var gIndex = null, gPg = 1, gPgKey = "";
  var gMan = { lv: null, sk: null, kd: null }, gSeen = { lv: "", sk: "", kd: "" };   /* a chip picked by hand wins over the typed word, until the typed word changes */
  function gNorm(t) {
    return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[_\-–—;:,.()&]+/g, " ")
      .replace(/\b(unit|lesson|u|l)\s*0*(\d+)/g, "$1 $2").replace(/\s+/g, " ").trim();
  }
  function gRe(s) { return new RegExp("\\b" + s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b"); }
  function gBuild() {
    gIndex = []; var lessons = {};
    gLibs.forEach(function (l) {
      var it = l.snap.items, names = it.map(function (n, i) { return i && n[3] === "d" ? n[1].replace(/^\d+\s*[-.]\s*/, "") : n[1]; });
      it.forEach(function (n, i) {
        if (!i || n[3] === "d" || n[2] === -1) return;
        if (window.TC_PLANNINGS && /^annual planning\b/i.test(n[1])) return;      /* replaced by the eight new designs: the shortcut line leads there */
        var p = [], j = n[2];
        while (j > 0) { p.unshift(names[j]); j = it[j][2]; }
        var path = p.join(" / "), hay = gNorm(path + " / " + n[1]), top = gNorm(p[0] || "");
        var lv = l.lv ? [l.lv] : /^common core/.test(top) ? ["cc"] : /^1 ?bac/.test(top) ? ["b1"] : /^2 ?bac/.test(top) ? ["b2"] :
          [["cc", /common core/], ["b1", /\b1 ?bac|\b1st bac/], ["b2", /\b2 ?bac|\b2nd bac/]].filter(function (x) { return x[1].test(hay); }).map(function (x) { return x[0]; });
        var book = l.lv === "ms" ? (/spotlight/i.test(p[0] || "") ? p[0] : "") : (!l.lv && lv.length === 1 && p[1] && !/^extras$/i.test(p[1]) && /^(common|1 ?bac|2 ?bac)/.test(top) ? p[1] : "");
        var r = { lib: l.name, n: n, p: p, path: path, hay: hay, nm: gNorm(n[1]), kinds: kindsOf(path, n[1], n[3]), lv: lv, book: book, thay: "", topic: "",
          sk: G_SK.filter(function (s) { return s.is.test(hay); }).map(function (s) { return s.id; }) };
        /* which lesson it belongs to, so a warm-up or an audio track named only "U4 L6" is found by its lesson's topic too */
        var um = hay.match(/\b(?:unit|u) (\d+)\b/), lm = hay.match(/\b(?:lesson|l) (\d+)\b/);
        if (book && um && lm) {
          r.key = l.name + "|" + book + "|" + um[1] + "|" + lm[1];
          var src = p.concat([n[1]]).filter(function (s) { return /^Lesson 0*\d+ - /i.test(s); })[0];
          if (src && p.some(function (s) { return /^Unit \d/i.test(s); }) && !lessons[r.key])
            lessons[r.key] = { t: src.replace(/^Lesson 0*\d+ - /i, "").replace(/ - (Worksheet|Lesson Plan|Answer Key|Key|PPT)\b.*$/i, ""), sk: r.sk };
        }
        var lf = p.filter(function (x) { return /^Lesson 0*\d+ - /i.test(x); })[0];
        if (/^u \d+ l \d+/.test(r.nm) && lf) r.nm += " " + gNorm(lf);   /* "U10 L07 - Worksheet": its folder carries the lesson's name */
        gIndex.push(r);
      });
    });
    gIndex.forEach(function (r) {
      var L = r.key && lessons[r.key]; if (!L) return;
      var t = gNorm(L.t);
      if (r.hay.indexOf(t) === -1) { r.topic = L.t; r.thay = t; }
      if (!r.sk.length) r.sk = L.sk;
    });
  }
  /* read the words: book short names, level, kind, skill, topics with several names; the rest are plain words */
  function gParse(raw) {
    var q = " " + gNorm(raw) + " ", o = { lv: "", sk: "", kd: [], terms: [], go: [], rest: "" };
    G_GO.forEach(function (g) { if (g.q.test(q)) o.go.push(g.html); });
    q = q.replace(/\b(ticket|gateway)(?: to english)? ([12])\b/g, function (m, a, b) { o.terms.push({ alts: [a + " to english " + b] }); return " "; });
    q = q.replace(/\binsights?(?: into english)?\b/g, function () { o.terms.push({ alts: ["insight into english"] }); return " "; });
    G_LV.forEach(function (g) { if (!o.lv && g.q.test(q)) { o.lv = g.id; q = q.replace(g.q, " "); } });
    G_KD.forEach(function (g) {
      var m = q.match(g.q); if (!m) return;
      var num = q.slice(m.index + m[0].length).match(/^ (\d+)\b/);               /* "quiz 2", "test 1": the number belongs to the word */
      if (num && m[1]) { o.terms.push({ re: new RegExp("\\b" + m[1] + "(?:zes|s)? 0*" + num[1] + "\\b") }); q = q.slice(0, m.index) + " " + q.slice(m.index + m[0].length + num[0].length); }
      else q = q.replace(g.q, " ");
      o.kd.push(g.id);
    });
    G_SK.forEach(function (g) { if (!o.sk && g.q.test(q)) { o.sk = g.id; q = q.replace(g.q, " "); } });
    G_SYN.forEach(function (set) {
      var re = new RegExp("\\b(?:" + set.join("|") + ")\\b");
      if (re.test(q)) { o.terms.push({ alts: set }); q = q.replace(re, " "); }
    });
    var words = q.split(/\s+/).filter(Boolean), prev = null;
    words.forEach(function (w) {
      if (/^\d+$/.test(w)) {
        if (prev && prev.word) { prev.re = gRe(prev.word + " " + w); prev.alts = null; prev.word = ""; } else o.terms.push({ re: gRe(w) });
        prev = null; return;
      }
      if (G_STOP.test(w)) { prev = null; return; }
      var alts = [w]; if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) alts.push(w.replace(/(?:es|s)$/, ""), w.slice(0, -1));
      prev = { alts: alts, word: w }; o.terms.push(prev);
    });
    o.rest = words.filter(function (w) { return !G_STOP.test(w); }).join(" ");
    return o;
  }
  function gHas(r, t) {
    if (t.re && t.re.test(r.hay)) return true;
    if (t.re && !t.alts) return false;
    return t.alts.some(function (a) { return r.hay.indexOf(a) !== -1 || (r.thay && r.thay.indexOf(a) !== -1); });
  }
  /* how many other words the file's name carries besides the topic: "The Passive Voice" 0, "Modals - Present, Past and Passive" 3 */
  var G_PLAIN = /^(?:lesson|unit|u|l|\d+|the|a|an|and|of|in|to|worksheet|plan|key|answer|warm|up|warmup|exit|ticket|ppt|audio|grammar|vocabulary|reading|writing|listening|speaking|functions?|review|voice|tense|type)$/;
  function gExtra(r, terms) {
    var nm = " " + r.nm + " ";
    terms.forEach(function (t) {
      if (t.re) nm = nm.replace(t.re, " ");
      (t.alts || []).slice().sort(function (a, b) { return b.length - a.length; }).some(function (a) { var i = nm.indexOf(a); if (i === -1) return false; nm = nm.slice(0, i) + " " + nm.slice(i + a.length); return true; });
    });
    return nm.split(/\s+/).filter(function (w) { return w && !G_PLAIN.test(w); }).length;
  }
  function gKindOk(r, id) {
    var g = G_KD.filter(function (x) { return x.id === id; })[0]; if (!g) return true;
    return g.ext ? g.ext.test(r.n[3]) : g.has.some(function (k) { return r.kinds.indexOf(k) !== -1; });
  }
  function gChips(box, label, all, list, on, key) {
    box.innerHTML = '<span class="filter-label">' + label + '</span><button type="button" class="chip" data-g="' + key + '" data-v="" aria-pressed="' + (!on.length) + '">' + all + "</button>" +
      list.filter(function (g) { return !g.hide || on.indexOf(g.id) !== -1; }).map(function (g) {
        return '<button type="button" class="chip" data-g="' + key + '" data-v="' + g.id + '" aria-pressed="' + (on.indexOf(g.id) !== -1) + '">' + esc(g.label) + "</button>";
      }).join("");
    var c = $('.chip[aria-pressed="true"]:not([data-v=""])', box);      /* on phones the row scrolls sideways: bring the lit chip into view */
    if (c && (c.offsetLeft + c.offsetWidth > box.scrollLeft + box.clientWidth || c.offsetLeft < box.scrollLeft)) box.scrollLeft = c.offsetLeft - 70;
    if (!c) box.scrollLeft = 0;
  }
  function gNote(r) {
    var lvName = r.lv.length === 1 && r.lib !== "Recruitment exam" && r.lib !== "CRMEF training" && r.lib !== "General English" && r.lib !== "Your own English"
      ? G_LV.filter(function (g) { return g.id === r.lv[0]; })[0].label : r.lib;
    var rest = r.p.slice(/^(common core|1 ?bac|2 ?bac)/i.test(r.p[0] || "") ? 1 : 0);
    return '<span class="lib-tag">' + esc(lvName) + "</span> " + esc(rest.join(" · ")) + (r.topic ? ' · <span class="g-topic">' + esc(r.topic) + "</span>" : "");
  }
  function gRender() {
    var raw = $("#gSearch").value, o = gParse(raw), box = $("#gResults");
    ["lv", "sk"].forEach(function (k) { if (o[k] !== gSeen[k]) { gSeen[k] = o[k]; gMan[k] = null; } });
    if (o.kd.join() !== gSeen.kd) { gSeen.kd = o.kd.join(); gMan.kd = null; }
    var lv = gMan.lv !== null ? gMan.lv : o.lv, sk = gMan.sk !== null ? gMan.sk : o.sk, kd = gMan.kd !== null ? (gMan.kd ? [gMan.kd] : []) : o.kd;
    gChips($("#gScopes"), "Level", "All levels", G_LV, lv ? [lv] : [], "lv");
    gChips($("#gSkills"), "Skill", "All skills", G_SK, sk ? [sk] : [], "sk");
    gChips($("#gTypes"), "Kind", "All kinds", G_KD, kd, "kd");
    var go = o.go.length ? '<div class="g-gos">' + o.go.join("") + "</div>" : "";
    if (!o.terms.length && !lv && !sk && !kd.length) {
      box.innerHTML = go + '<p class="muted search-hint">Type what you teach next, the way you would say it. The level, the skill and the kind of file can be typed or picked above.</p>' +
        '<p class="g-tries"><span>Try</span>' + ["passive 2 bac worksheet", "conditional type 3", "unit 3 exit ticket", "spotlight 2 audio", "past simple common core"].map(function (t) {
          return '<button type="button" class="g-try" data-try="' + t + '">' + t + "</button>"; }).join("") + "</p>";
      return;
    }
    var byWords = gIndex.filter(function (r) { return o.terms.every(function (t) { return gHas(r, t); }); });
    var hits = byWords.filter(function (r) {
      return (!lv || r.lv.indexOf(lv) !== -1) && (!sk || r.sk.indexOf(sk) !== -1) && kd.every(function (k) { return gKindOk(r, k); });
    });
    var picked = [lv && G_LV, sk && G_SK].map(function (L, i) { return L ? L.filter(function (g) { return g.id === (i ? sk : lv); })[0].label : ""; })
      .concat(kd.map(function (k) { return G_KD.filter(function (g) { return g.id === k; })[0].label; })).filter(Boolean);
    var seen = {};
    hits = hits.filter(function (r) { var k = r.nm + "|" + r.n[4] + "|" + r.n[3] + "|" + r.book; if (seen[k]) return false; seen[k] = 1; return true; });
    var loose = false;
    if (!hits.length && o.terms.length && picked.length && byWords.length && !o.go.length) { hits = byWords; loose = true; }   /* nothing with the filters: show what the words alone find, and say so */
    /* Best first: the words together as a phrase, words found in the file name; whole-unit compilations and matches through the lesson's topic come after */
    var score = function (r) {
      return (o.rest && r.hay.indexOf(o.rest) !== -1 ? 100 : 0) + (o.rest && r.nm.indexOf(o.rest) !== -1 ? 20 : 0) +
        o.terms.filter(function (t) { return (t.alts || []).some(function (a) { return r.nm.indexOf(a) !== -1; }) || (t.re && t.re.test(r.nm)); }).length * 4 -
        (/compilation/.test(r.hay) ? 5 : 0) - (r.topic ? 2 : 0) + (o.terms.length ? 6 - Math.min(6, gExtra(r, o.terms)) : 0);
    };
    hits.forEach(function (r) { r.s = score(r); });
    hits.sort(function (a, b) { return b.s - a.s; });
    var gKey = gNorm(raw) + "|" + lv + "|" + sk + "|" + kd.join();
    if (gKey !== gPgKey) { gPgKey = gKey; gPg = 1; }
    gPg = clampPage(gPg, hits.length, 20);
    var shown = pageSlice(hits, gPg, 20), books = {};
    hits.forEach(function (r) { if (r.book) books[r.book] = 1; });
    var nb = Object.keys(books).length;
    var count = hits.length + (hits.length === 1 ? " file" : " files") + (nb > 1 ? " in " + nb + " textbooks" : "") + (hits.length > 20 ? ", best matches first" : "");
    box.innerHTML = go + (shown.length
      ? (loose ? '<p class="g-loose">Nothing is filed under <b>' + esc(picked.join(" · ")) + "</b> for these words. Here is what the words alone find.</p>" : "") +
        '<p class="muted search-count">' + count + "</p>" + fileList(shown.map(function (r) { return { n: r.n, note: gNote(r) }; })) + pager(hits.length, gPg, 20)
      : o.go.length ? "" : '<p class="empty">Nothing matches yet. Try fewer or different words' + (picked.length ? ', or <button type="button" class="g-clear" data-clear="1">search without ' + esc(picked.join(" · ")) + "</button>" : "") + ".</p>");
  }
  var gLast = null;
  $("#gResults").addEventListener("click", function (e) {
    var t = e.target.closest("[data-try]"), c = e.target.closest("[data-clear]"), pb = e.target.closest("[data-pg]");
    if (t) { $("#gSearch").value = t.getAttribute("data-try"); gRender(); return; }
    if (c) { gMan = { lv: "", sk: "", kd: "" }; gRender(); return; }
    if (e.target.closest(".g-go")) { gClose(); return; }
    if (!pb) return;
    gPg = +pb.getAttribute("data-pg"); gRender(); $("#gResults").scrollTop = 0; $(".search-box").scrollTop = 0;
  });
  function gOpen() {
    if (!gIndex) gBuild();
    gLast = document.activeElement;
    $("#searchDialog").hidden = false; document.body.classList.add("no-scroll");
    $("#gSearch").focus(); $("#gSearch").select(); gRender();
  }
  function gClose() {
    $("#searchDialog").hidden = true; document.body.classList.remove("no-scroll");
    if (gLast && gLast.focus) gLast.focus();
  }
  $(".search-filters").addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return;
    var k = b.getAttribute("data-g"), v = b.getAttribute("data-v"), row = b.parentNode, left = row.scrollLeft;
    gMan[k] = b.getAttribute("aria-pressed") === "true" ? "" : v;      /* a second tap on a lit chip switches it off */
    gRender(); row.scrollLeft = left;
    if (window.matchMedia("(hover: hover)").matches) $("#gSearch").focus();   /* on phones the keyboard would cover the results */
  });
  $("#searchBtn").addEventListener("click", gOpen);
  $$("[data-open-search]").forEach(function (b) { b.addEventListener("click", gOpen); });
  $("#searchClose").addEventListener("click", gClose);
  $("#gSearch").addEventListener("input", gRender);
  $("#searchDialog").addEventListener("click", function (e) { if (e.target === this) gClose(); });
  document.addEventListener("keydown", function (e) {
    var typing = /^(input|textarea|select)$/i.test((e.target.tagName || "")) || e.target.isContentEditable;
    if (e.key === "Escape" && !$("#searchDialog").hidden) { gClose(); return; }
    if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) { e.preventDefault(); gOpen(); }
  });

  /* ---------- How-To: an "On this page" list of the guides ---------- */
  var toc = $("#howtoToc");
  if (toc) {
    toc.innerHTML = "<h2>On this page</h2><ol>" + $$("#howtoToc ~ .howto-grid .guide").map(function (g) {
      return '<li><button type="button" data-guide="' + esc(g.id) + '">' + esc($("h2", g).textContent) + "</button></li>";
    }).join("") + "</ol>";
    toc.addEventListener("click", function (e) {
      var b = e.target.closest("[data-guide]"); if (!b) return;
      var g = document.getElementById(b.getAttribute("data-guide"));
      g.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      g.classList.remove("flash"); void g.offsetWidth; g.classList.add("flash");
    });
  }

  /* ---------- Contact links ---------- */
  var C = S.contact || {};
  function socialLink(el, textEl, ok, href, label) {
    if (ok) { el.href = href; textEl.textContent = label; }
    else {
      el.removeAttribute("href"); el.setAttribute("aria-disabled", "true");
      textEl.textContent = "Link coming soon";
    }
  }
  socialLink($("#waLink"), $("#waText"), isSet(C.whatsapp), "https://wa.me/" + String(C.whatsapp).replace(/\D/g, ""), "+" + String(C.whatsapp).replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4"));
  if ($("#footIg")) {
    if (isSet(C.instagram)) $("#footIg").href = "https://www.instagram.com/" + String(C.instagram).replace(/^@/, ""); else $("#footIg").remove();
    if (isSet(C.whatsapp)) $("#footWa").href = "https://wa.me/" + String(C.whatsapp).replace(/\D/g, ""); else $("#footWa").remove();
  }
  socialLink($("#igLink"), $("#igText"), isSet(C.instagram), "https://www.instagram.com/" + String(C.instagram).replace(/^@/, ""), "@" + String(C.instagram).replace(/^@/, ""));

  var email = (S.contact || {}).email;
  $("#contactEmail").textContent = isSet(email) ? email : "Email address coming soon";
  $("#copyEmail").hidden = !isSet(email);
  $("#copyEmail").addEventListener("click", function () {
    var btn = this;
    var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(email).then(done, function () { selectText($("#contactEmail")); });
    else selectText($("#contactEmail"));
  });
  function selectText(el) { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }

  /* ---------- Comments (HTML Comment Box: anyone can post, the owner deletes from the page) ---------- */
  var CM = S.comments || {};
  $$("[data-comments]").forEach(function (block) {
    block.innerHTML = "<h2>Comments</h2>" + (isSet(CM.hcbMod) ? '<p class="muted">Anyone can comment. No account needed.</p>' :
      '<p class="form-msg note">Comments open soon.</p>');
  });
  /* Hidden moderation page (#comments): one tab per page that has comments */
  var cmPages = $$("[data-comments]").map(function (b) { return b.getAttribute("data-comments"); }).filter(function (k) { return k !== "comments"; });
  var cmKey = cmPages[0];
  var cmTabs = $("#cmTabs");
  if (cmTabs) {
    cmTabs.innerHTML = cmPages.map(function (k) {
      return '<button type="button" class="chip" data-cm="' + k + '" aria-pressed="' + (k === cmKey) + '">' + esc(pageNames[k] || k) + "</button>";
    }).join("");
    cmTabs.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cm]"); if (!b) return;
      cmKey = b.getAttribute("data-cm");
      $$("[data-cm]", cmTabs).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      loadComments("comments");
    });
  }
  function loadComments(pageId) {
    if (!isSet(CM.hcbMod)) return;
    var block = $('[data-comments="' + pageId + '"]'); if (!block) return;
    var key = pageId === "comments" ? cmKey : pageId;
    var old = $("#HCB_comment_box"); if (old) old.remove();
    var oldS = $("#hcbLoader"); if (oldS) oldS.remove();
    var box = document.createElement("div");
    box.id = "HCB_comment_box"; box.textContent = "Loading comments…";
    block.appendChild(box);
    /* One fixed address per page, so the live site and the preview share the same comments */
    var page = (CM.pageBase || "https://teacherscompass.netlify.app/") + "#" + key;
    window.hcb_user = window.hcb_user || {};
    window.hcb_user.PAGE = page;
    var s = document.createElement("script");
    s.id = "hcbLoader"; s.type = "text/javascript";
    s.src = "https://www.htmlcommentbox.com/jread?page=" + encodeURIComponent(page).replace("+", "%2B") +
      "&mod=" + CM.hcbMod + "&opts=" + (CM.hcbOpts || "16798") + "&num=10&ts=" + (CM.hcbTs || Date.now());
    document.head.appendChild(s);
  }

  /* ---------- File viewer ---------- */
  var viewer = $("#viewer");
  /* Inside a preview frame Google's viewer can't load, so View simply opens the file in a new tab there */
  var inPageViewer = (function () { try { return window.top === window.self; } catch (e) { return false; } })();
  function openViewer(id, ext, name) {
    $("#viewerTitle").textContent = name || "File";
    $("#viewerFrame").src = viewUrl(id, ext, "preview");
    $("#viewerTab").href = viewUrl(id, ext, "view");
    var pdf = WORD_EXT.test(ext) ? pdfUrl(id) : "";
    $("#viewerDl").href = fileUrl(id, ext); $("#viewerDl").textContent = pdf ? "Word" : "Download";
    $("#viewerPdf").hidden = !pdf; if (pdf) { $("#viewerPdf").href = pdf; $("#viewerPdf").setAttribute("download", pdfName(name)); }
    viewer.hidden = false; document.body.classList.add("no-scroll");
    $("#viewerClose").focus();
  }
  function closeViewer() {
    if (viewer.hidden) return;
    viewer.hidden = true; $("#viewerFrame").src = "about:blank";
    if (!$("#searchDialog") || $("#searchDialog").hidden) document.body.classList.remove("no-scroll");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-view]");
    if (!b) return;
    if (AUDIO_EXT.test(b.getAttribute("data-ext"))) { e.preventDefault(); openPlayer(b.getAttribute("data-view"), b.getAttribute("data-ext"), b.getAttribute("data-name")); return; }
    if (inPageViewer) { e.preventDefault(); openViewer(b.getAttribute("data-view"), b.getAttribute("data-ext"), b.getAttribute("data-name")); }
  });
  $("#viewerClose").addEventListener("click", closeViewer);

  /* ---------- Audio player: docked at the bottom, keeps playing while people browse ---------- */
  var bar = $("#playerBar"), au = $("#playerAudio");
  function openPlayer(id, ext, name) {
    $("#playerTitle").textContent = name || "Audio";
    $("#playerMsg").hidden = true;
    $("#playerTab").href = viewUrl(id, ext, "view");
    $("#playerDl").href = fileUrl(id, ext);
    au.src = fileUrl(id, ext);
    au.playbackRate = Number($("#playerSpeed").value) || 1;
    bar.hidden = false; document.body.classList.add("has-player");
    var p = au.play(); if (p && p.catch) p.catch(function () {});
  }
  au.addEventListener("error", function () { if (!bar.hidden && au.getAttribute("src")) $("#playerMsg").hidden = false; });
  au.addEventListener("loadedmetadata", function () { au.playbackRate = Number($("#playerSpeed").value) || 1; });
  $("#playerSpeed").addEventListener("change", function () { au.playbackRate = Number(this.value) || 1; });
  $("#playerClose").addEventListener("click", function () { au.pause(); au.removeAttribute("src"); au.load(); bar.hidden = true; document.body.classList.remove("has-player"); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) closeViewer(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !viewer.hidden) { e.stopImmediatePropagation(); closeViewer(); } }, true);

  /* ---------- A small toolkit for the alternative layouts (menus, catalogue, column browser) ---------- */
  function goTo(page, fn) {
    if (current === page) { if (fn) fn(); return; }
    pendingAfter = fn ? { page: page, fn: fn } : null;
    location.hash = "#" + page;
  }
  function scrollToEl(sel) { setTimeout(function () { var el = $(sel); if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 260); }
  window.TC = {
    pager: pager, pageSlice: pageSlice, clampPage: clampPage, esc: esc, kindsOf: kindsOf, KINDS: KINDS, fileUrl: fileUrl, viewUrl: viewUrl, fileActions: fileActions, viewBtn: viewBtn,
    extLabel: extLabel, fmtKB: fmtKB, books: S.books || [], stages: stages, goTo: goTo, setCrumbs: setCrumbs,
    openBook: function (stageName, book) { goTo("teachers", function () { setStage(stageName); setBook(book); scrollToEl("#bookPanel"); }); },
    openLibFolder: function (stageName, i) { goTo("teachers", function () { setStage(stageName); libOpen(i, true); scrollToEl(".filters"); }); },
    openStage: function (stageName) { goTo("teachers", function () { setStage(stageName); }); },
    openType: function (t) { goTo("teachers", function () { setType(t); scrollToEl(".filters"); }); },
    openFolder: function (key, i) { goTo(key, function () { if (sectionOpeners[key]) sectionOpeners[key](i); scrollToEl("#" + key + "Chips"); }); },
    openSearch: function (q) { gOpen(); if (q) { $("#gSearch").value = q; gRender(); } }
  };

  show();
})();
