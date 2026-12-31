/* Teacher's Compass, "Direct" structure (preview): one click from the home page to a textbook's units.
   Uses the site's own hooks (window.TC); moves a few blocks, renames nothing. Remove with 21-direct.css to undo. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  var put = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  document.documentElement.classList.add("dx");

  function ready() { if (!window.TC) return; finder(); teachers(); }

  function go(stage, book, unit) {
    window.TC.openBook(stage, book);
    var tries = 0, t = setInterval(function () {
      var box = $("#bookUnits"), cur = $('#teacherShelf .book[aria-pressed="true"]');
      if (++tries > 40) clearInterval(t);
      if (!box || box.hidden || !cur || cur.getAttribute("data-book") !== book || $('[data-page="teachers"]').hidden) return;
      clearInterval(t);
      var d = unit && $$(".unit", box).filter(function (x) { return $(".unit-no", x).textContent.replace(/\D/g, "") === String(unit); })[0];
      if (d) d.open = true;
      toUnits(d);
    }, 120);
  }

  function toUnits(d) {
    var hop = function () { var el = d || $("#bookUnits"); if (!el || el.hidden) return; window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130, behavior: "auto" }); };
    setTimeout(hop, 450); setTimeout(hop, 1100);
  }

  /* ---------- Home: school, then textbook; one click opens its units ---------- */
  function finder() {
    var page = $('[data-page="home"]'), banner = page && $(".banner", page); if (!banner || $(".dx-find")) return;
    var books = window.TC.books, stages = books.map(function (b) { return b.stage; }).filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    var stage = get("tc-stage"); if (stages.indexOf(stage) < 0) stage = stages[0];
    var box = document.createElement("div"); box.className = "dx-find";
    box.innerHTML = '<div class="wrap"><div class="dx-find-head"><h2><small>Start here</small>Open your textbook</h2><div class="dx-school" role="group" aria-label="School"></div></div>' +
      '<div class="dx-last" hidden></div><div class="dx-books" role="group" aria-label="Textbooks"></div>' +
      '<p class="dx-more">Each textbook opens on its units: lesson plans, worksheets, PPTs and audio, lesson by lesson. Looking for one file? <a href="#" data-dx-search>Search everything</a>.</p></div>';
    banner.parentNode.insertBefore(box, banner.nextSibling);
    var sw = $(".dx-school", box), list = $(".dx-books", box), last = $(".dx-last", box);
    sw.innerHTML = stages.map(function (s) { return '<button type="button" data-s="' + window.TC.esc(s) + '">' + window.TC.esc(s) + "</button>"; }).join("");
    list.innerHTML = $("#homeShelf").innerHTML;
    function draw() {
      $$("button", sw).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-s") === stage)); });
      $$(".book", list).forEach(function (b) { var bk = books.filter(function (x) { return x.name === b.getAttribute("data-book"); })[0]; b.hidden = !!(bk && bk.stage && bk.stage !== stage); });
      var L = get("tc-last");
      last.hidden = !L;
      if (L) { last.innerHTML = "<span>Last time: <b></b></span><button type=\"button\">Continue</button>"; $("b", last).textContent = L.book + ", Unit " + L.unit + (L.title ? " (" + L.title + ")" : ""); }
    }
    sw.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; stage = b.getAttribute("data-s"); put("tc-stage", stage); draw(); });
    list.addEventListener("click", function (e) { var b = e.target.closest(".book"); if (!b) return; var bk = books.filter(function (x) { return x.name === b.getAttribute("data-book"); })[0]; go(bk.stage || stage, bk.name); });
    last.addEventListener("click", function (e) { var L = get("tc-last"); if (e.target.closest("button") && L) go(L.stage, L.book, L.unit); });
    box.addEventListener("click", function (e) { if (e.target.closest("[data-dx-search]")) { e.preventDefault(); window.TC.openSearch(); } });
    window.addEventListener("hashchange", draw);
    var rec = $("#homeRecent"); if (rec) rec.closest(".section").classList.add("dx-keep");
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
    $("#bookUnits").addEventListener("toggle", function (e) {
      var d = e.target; if (!d.classList || !d.classList.contains("unit") || !d.open) return;
      var b = $('#teacherShelf .book[aria-pressed="true"]'), st = $('#stageSwitch [aria-selected="true"]');
      if (b) put("tc-last", { stage: st ? st.getAttribute("data-stage") : "", book: b.getAttribute("data-book"), unit: $(".unit-no", d).textContent.replace(/\D/g, ""), title: $(".unit-title", d).textContent });
    }, true);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
