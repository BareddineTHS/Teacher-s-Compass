/* Teacher's Compass, "Direct" structure (preview): one click from the home page to a textbook's units.
   Uses the site's own hooks (window.TC); moves a few blocks, renames nothing. Remove with 21-direct.css to undo. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var put = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  document.documentElement.classList.add("dx");

  function ready() { if (!window.TC) return; finder(); teachers(); arrows(); }
  /* the donation button waits for a little scrolling, so it never sits on the first screen's controls */
  window.addEventListener("scroll", function () { document.documentElement.classList.toggle("dx-scrolled", window.scrollY > 240); }, { passive: true });

  function go(stage, book, unit) {
    window.TC.openBook(stage, book);
    var tries = 0, t = setInterval(function () {
      var box = $("#bookUnits"), cur = $('#teacherShelf .book[aria-pressed="true"]');
      if (++tries > 40) clearInterval(t);
      if (!box || box.hidden || !cur || cur.getAttribute("data-book") !== book || $('[data-page="teachers"]').hidden) return;
      clearInterval(t);
      var d = unit === "" ? $(".dx-quiz", box) : unit && $$(".unit", box).filter(function (x) { return $(".unit-no", x).textContent.replace(/\D/g, "") === String(unit); })[0];
      if (d) d.open = true;
      toUnits(d);
    }, 120);
  }

  window.TC_goUnit = go;

  function toUnits(d) {
    var hop = function () { var el = d || $("#bookUnits"); if (!el || el.hidden) return; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (($(".site-header") || {}).offsetHeight || 56) - 70, behavior: "auto" }); };
    setTimeout(hop, 450); setTimeout(hop, 1100);
  }

  /* ---------- Home: school, then textbook; one click opens its units ---------- */
  function finder() {
    var page = $('[data-page="home"]'), banner = page && $(".banner", page); if (!banner || $(".dx-find")) return;
    var books = window.TC.books, stages = books.map(function (b) { return b.stage; }).filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    var stage = get("tc-stage"); if (stages.indexOf(stage) < 0) stage = stages[0];
    var box = document.createElement("div"); box.className = "dx-find";
    box.innerHTML = '<div class="wrap"><div class="dx-card"><div class="dx-find-head"><h2><small>Start here</small>Open your textbook</h2><div class="dx-school" role="group" aria-label="School"></div></div>' +
      '<div class="dx-last" hidden></div><div class="dx-books" role="group" aria-label="Textbooks"></div>' +
      '<p class="dx-more">Each textbook opens on its units: lesson plans, worksheets, PPTs and audio, lesson by lesson. Looking for one file? <a href="#" data-dx-search>Search everything</a>.</p></div></div>';
    banner.parentNode.insertBefore(box, banner.nextSibling);
    var sw = $(".dx-school", box), list = $(".dx-books", box), last = $(".dx-last", box);
    sw.innerHTML = stages.map(function (s) { return '<button type="button" data-s="' + window.TC.esc(s) + '">' + window.TC.esc(s) + "</button>"; }).join("");
    list.innerHTML = $("#homeShelf").innerHTML;
    function draw() {
      $$("button", sw).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-s") === stage)); });
      $$(".book", list).forEach(function (b) { var bk = books.filter(function (x) { return x.name === b.getAttribute("data-book"); })[0]; b.hidden = !!(bk && bk.stage && bk.stage !== stage); });
      var L = get("tc-last");
      last.hidden = !L;
      if (L) { last.innerHTML = "<span>Last time: <b></b></span><button type=\"button\">Continue</button>"; $("b", last).textContent = L.book + ", " + (L.unit ? "Unit " + L.unit + (L.title ? " (" + L.title + ")" : "") : L.title); }
    }
    sw.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; stage = b.getAttribute("data-s"); put("tc-stage", stage); draw(); });
    list.addEventListener("click", function (e) { var b = e.target.closest(".book"); if (!b) return; var bk = books.filter(function (x) { return x.name === b.getAttribute("data-book"); })[0]; go(bk.stage || stage, bk.name); });
    last.addEventListener("click", function (e) { var L = get("tc-last"); if (e.target.closest("button") && L) go(L.stage, L.book, L.unit); });
    box.addEventListener("click", function (e) { if (e.target.closest("[data-dx-search]")) { e.preventDefault(); window.TC.openSearch(); } });
    window.addEventListener("hashchange", draw);
    var rec = $("#homeRecent");
    if (rec) {
      var sec = rec.closest(".section"), hd = $(".section-head", sec); sec.classList.add("dx-keep");
      /* short names in the rows: the heading already says "Annual plannings" */
      var tidy = function () {
        $$(".fcard", rec).forEach(function (c) {
          var b = $(".lib-name b", c), m = $(".lib-name .muted", c); if (!b || c.getAttribute("data-dx")) return; c.setAttribute("data-dx", "1");
          b.textContent = b.textContent.replace(/^Annual Planning\s*-\s*/i, "").replace(/\s*-\s*\d{4}\s*-\s*\d{4}\s*$/, "");
          if (m) m.textContent = m.textContent.split("/")[0].trim();
        });
      };
      tidy(); new MutationObserver(tidy).observe(rec, { childList: true, subtree: true });
      var all = hd && $(".link-arrow", hd);
      if (all) { all.textContent = "All annual plannings"; all.classList.add("dx-all"); rec.after(all); }
      if (hd && !$(".dx-head-note", hd)) { var nt = document.createElement("p"); nt.className = "dx-head-note"; nt.textContent = "One planning for each textbook, ready to print. Look at it here or download it."; hd.appendChild(nt); }
    }
    draw();
  }

  /* ---------- Teachers: fold away search/browse and the Drive links; remember the last unit ---------- */
  function teachers() {
    var panel = $("#realmTextbook"), title = $("#browseTitle"); if (!panel || !title || $(".dx-browse")) return;
    var det = document.createElement("details"); det.className = "dx-browse";
    det.innerHTML = "<summary>Search or browse every file <span>by name, level, type or folder</span></summary><div></div>";
    panel.insertBefore(det, title);
    var inner = det.lastChild, n = title;
    while (n && n !== null) { var next = n.nextElementSibling; if (n === det) { n = next; continue; } inner.appendChild(n); if (n.id === "materialList") break; n = next; }
    /* open it when the visitor asks for a folder or a type of file */
    $('[data-page="teachers"]').addEventListener("click", function (e) { if (e.target.closest("[data-open], .quick-folders button, .quick-folders a") && !e.target.closest(".dx-browse")) det.open = true; }, true);
    ["openLibFolder", "openType"].forEach(function (k) { var f = window.TC[k]; if (f) window.TC[k] = function () { det.open = true; return f.apply(this, arguments); }; });
    $("#teacherShelf").addEventListener("click", function (e) { if (e.target.closest(".book")) toUnits(); });
    var head = $(".head-teachers .wrap"), cta = head && $(".cta-row", head), note = head && $(".drive-note", head);
    if (cta) { var dr = document.createElement("div"); dr.className = "dx-drive"; dr.innerHTML = "<span>Prefer Google Drive? The same files are there:</span>"; dr.appendChild(cta); if (note) dr.appendChild(note); panel.appendChild(dr); }
    /* say which book the units belong to, and add the place for its tests and quizzes */
    var units = $("#bookUnits");
    function dress() {
      var h = $("h2.section-title", units), b = $('#teacherShelf .book[aria-pressed="true"]'), name = b && b.getAttribute("data-book");
      if (!h || !name || h.getAttribute("data-dx") === name) return;
      h.setAttribute("data-dx", name);
      var no = $(".step-no", h); h.textContent = " " + name + ": choose a unit"; if (no) h.insertBefore(no, h.firstChild);
      quizzes(name, $(".unit-list", units));
    }
    new MutationObserver(dress).observe(units, { childList: true }); dress();
    $("#bookUnits").addEventListener("toggle", function (e) {
      var d = e.target; if (!d.classList || !d.classList.contains("unit") || !d.open) return;
      var b = $('#teacherShelf .book[aria-pressed="true"]'), st = $('#stageSwitch [aria-selected="true"]');
      if (b) put("tc-last", { stage: st ? st.getAttribute("data-stage") : "", book: b.getAttribute("data-book"), unit: $(".unit-no", d).textContent.replace(/\D/g, ""), title: $(".unit-title", d).textContent });
    }, true);
  }

  /* ---------- Home: arrows for the row of plannings on a computer ---------- */
  function arrows() {
    var rec = $("#homeRecent"); if (!rec) return;
    var nav = document.createElement("div"); nav.className = "dx-arrows";
    nav.innerHTML = '<button type="button" data-d="-1" aria-label="Earlier">\u2190</button><button type="button" data-d="1" aria-label="More">\u2192</button>';
    var head = rec.closest(".section").querySelector(".section-head") || rec; head.appendChild(nav);
    nav.addEventListener("click", function (e) { var b = e.target.closest("button"), row = $(".fcards", rec); if (b && row) row.scrollBy({ left: +b.getAttribute("data-d") * row.clientWidth * 0.8, behavior: "smooth" }); });
  }

  /* ---------- Tests and quizzes: the same one-line chooser (mix, level, version) ----------
     window.TC_QUIZ_SETS = [{ book, note, mixes[], levels[], versions[], quizzes[{ title, covers }] }]. Example data only for now. */
  function quizzes(book, list) {
    var set = (window.TC_QUIZ_SETS || []).filter(function (q) { return q.book === book; })[0]; if (!set || !list || $(".dx-quiz", list)) return;
    var esc = window.TC.esc, saved = get("tc-quiz-pick") || {}, open = false;
    var pick = { mix: saved.mix || set.mixes[0].k, lv: saved.lv || "2", ver: saved.ver || set.versions[0] };
    function mixOf(k) { return set.mixes.filter(function (m) { return m.k === k; })[0] || set.mixes[0]; }
    var d = document.createElement("details"); d.className = "unit dx-quiz";
    d.innerHTML = '<summary><span class="unit-no">Tests</span><span class="unit-title">Quizzes</span><span class="muted unit-count">' + set.quizzes.length + ' quizzes, each in ' + (set.mixes.length) + ' kinds</span></summary><div class="unit-body rf-unit"></div>';
    list.appendChild(d);
    var body = d.lastChild;
    function dl(id) { return "https://drive.usercontent.google.com/download?id=" + id + "&export=download&confirm=t"; }
    function seg(g, arr, cur) { return '<div class="rf-seg">' + arr.map(function (x) { var k = x.k || x, l = x.label || x; return '<button type="button" data-g="' + g + '" data-k="' + esc(k) + '" aria-pressed="' + (k === cur) + '">' + esc(l) + (x.time ? "<small>" + esc(x.time) + "</small>" : "") + "</button>"; }).join("") + "</div>"; }
    function tile(kind, sub, f, title) {
      if (!f) return "";
      var v = ' href="https://drive.google.com/file/d/' + f.pdf + '/view" target="_blank" rel="noopener" data-view="' + f.pdf + '" data-ext="pdf" data-name="' + esc(title) + '" data-title="' + esc(title) + '" data-ppt="' + dl(f.pptx) + '"';
      return '<div class="rf-doc"><a class="dx-paper"' + v + ' tabindex="-1" aria-hidden="true"><i></i><i></i><i></i><i></i><img src="https://lh3.googleusercontent.com/d/' + f.pdf + '=w400-rw" alt="" loading="lazy"></a><p>' + esc(kind) + "<span>" + esc(sub) + '</span></p><div class="rf-btns"><a' + v + ">View</a>" +
        '<a href="' + dl(f.pdf) + '" download>PDF</a><a href="' + dl(f.pptx) + '" download>PowerPoint</a></div></div>';
    }
    function draw() {
      var m = mixOf(pick.mix), lv = m.one || pick.lv, lvName = (set.levels.filter(function (l) { return l.k === lv; })[0] || {}).label || lv;
      body.innerHTML = '<div class="rf-pick' + (open ? " open" : "") + '"><button type="button" class="rf-sum" data-fold><span>' + esc(m.label) + " \u00b7 Level " + esc(lvName) + " \u00b7 Version " + esc(pick.ver) + "</span><b>" + (open ? "Done" : "Change") + "</b></button>" +
        "<fieldset><legend><i>1</i>Kind of quiz</legend>" + seg("mix", set.mixes, pick.mix) + "</fieldset><fieldset" + (m.one ? ' class="rf-off"' : "") + "><legend><i>2</i>Level</legend>" + seg("lv", set.levels, lv) + "</fieldset><fieldset><legend><i>3</i>Version</legend>" + seg("ver", set.versions, pick.ver) + "</fieldset>" +
        '<p class="rf-hint">' + esc(set.note) + '</p></div><div class="rf-lessons">' + set.quizzes.map(function (q) {
          var t = "Outlook " + q.title + " \u00b7 " + m.label, x = q.extra || {};
          return '<article class="rf-lesson dx-q3"><header><small>' + esc(q.covers) + "</small><h4>" + esc(q.title) + '</h4><span class="rf-code">' + esc(m.time || "") + '</span></header><div class="rf-pair">' +
            tile("Quiz paper", m.label + " \u00b7 Level " + lvName + " \u00b7 Version " + pick.ver, q.files[m.k + "-" + lv + "-" + pick.ver], t + " \u00b7 Level " + lv + " \u00b7 Version " + pick.ver) +
            tile("Answer key", "For version " + pick.ver, q.keys[m.k + "-" + pick.ver], t + " \u00b7 Answer key, version " + pick.ver) +
            tile("Remedial work", "After the quiz, for every version", x.remedial, "Outlook " + q.title + " \u00b7 Remedial work") + "</div>" +
            '<p class="dx-q-more">For the teacher: ' + [["Guide: choose your quiz", x.guide], ["Remedial work answer key", x.remedialKey]].filter(function (y) { return y[1]; }).map(function (y) {
              return '<a href="https://drive.google.com/file/d/' + y[1].pdf + '/view" target="_blank" rel="noopener" data-view="' + y[1].pdf + '" data-ext="pdf" data-name="' + esc("Outlook " + q.title + " \u00b7 " + y[0]) + '" data-ppt="' + dl(y[1].pptx) + '">' + esc(y[0]) + "</a>";
            }).join(" \u00b7 ") + "</p></article>";
        }).join("") + "</div>";
      [].forEach.call(body.querySelectorAll(".dx-paper img"), function (i) { i.addEventListener("error", function () { i.remove(); }); });
    }
    body.addEventListener("click", function (e) {
      var g = e.target.closest("[data-g]");
      if (e.target.closest("[data-fold]")) { open = !open; draw(); }
      else if (g) { if (g.closest(".rf-off")) return; pick[g.getAttribute("data-g")] = g.getAttribute("data-k"); put("tc-quiz-pick", pick); draw(); }
    });
    draw();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
