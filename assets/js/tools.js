/* Teacher tools: links to the tools that live in their own folders (styles: assets/css/designs/26-tools.css).
   SITE-independent list below; add a tool here and it appears on the home page, in the "Teacher tools" menu and in the pointers. */
(function () {
  "use strict";
  var TOOLS = [
    { key: "exam", menu: "Exams", href: "exam/index.html", title: "2nd Bac national exam",
      text: "98 past papers with their answer keys, and practice for every part of the exam.", button: "Open the exam page",
      pics: ["exam/thumbs/practice-passive-voice.webp", "exam/thumbs/2023-sciences-normal.webp", "exam/thumbs/practice-writing-article.webp"],
      books: { level: "2BAC", badge: "Exam", text: "National exam: past papers, keys and practice" } },
    { key: "portfolio", menu: "Portfolio", href: "portfolio/index.html", title: "Make your teaching portfolio",
      text: "Pick one of eleven designs, fill it in, download the PDF or the PowerPoint.", button: "Open the portfolio maker",
      pics: ["portfolio/designs/riad-hs/thumb.jpg", "portfolio/designs/journey-hs/thumb.jpg", "portfolio/designs/edition-hs/thumb.jpg"],
      pointers: { applicants: "Preparing your file? Make your teaching portfolio here.", crmef: "Your training portfolio: pick a design, fill it in, download it." } },
    { key: "recordbook", menu: "Record book", href: "record-book/index.html", title: "Make your record book",
      text: "Pick one of ten designs, add your classes and timetable, download the PDF in A4 or A3.", button: "Open the record book maker",
      pics: ["record-book/thumbs/zellige.jpg", "record-book/thumbs/bluecity.jpg", "record-book/thumbs/atlas.jpg"] }
  ];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function start() {
    var nav = $("#nav");
    TOOLS.forEach(function (t) {
      /* a tool that is not in index.html yet joins the "Teacher tools" menu and the row on the home page */
      var group = nav && $('[data-group="tools"] .tl-more-list', nav), row = $("#homeTools");
      if (group && !$('[data-tool="' + t.key + '"]', nav)) {
        var a = document.createElement("a"); a.href = t.href; a.textContent = t.menu; a.setAttribute("data-tool", t.key); group.appendChild(a);
      }
      if (row && !$('[data-tool="' + t.key + '"]', row)) {
        var c = document.createElement("a"); c.className = "hm-tile"; c.href = t.href; c.setAttribute("data-tool", t.key);
        var pics = document.createElement("span"); pics.className = "hm-pics";
        t.pics.forEach(function (p) { var i = document.createElement("img"); i.src = p; i.alt = ""; i.loading = "lazy"; pics.appendChild(i); });
        var h = document.createElement("b"); h.textContent = t.title; var x = document.createElement("span"); x.textContent = t.text;
        c.appendChild(pics); c.appendChild(h); c.appendChild(x); row.appendChild(c);
      }
      Object.keys(t.pointers || {}).forEach(function (pg) {
        var head = $('[data-page="' + pg + '"] .page-head .wrap'); if (!head || $(".tl-point", head)) return;
        var p = document.createElement("a"); p.className = "tl-point"; p.href = t.href; p.textContent = t.pointers[pg] + " \u2192"; head.appendChild(p);
      });
    });
    /* textbooks of one level: a line above the units that opens the tool */
    var units = $("#bookUnits");
    var line = function () {
      var cur = $('#teacherShelf .book[aria-pressed="true"]'), nm = cur && cur.getAttribute("data-book"), h = $("h2", units);
      var bk = ((window.TC && window.TC.books) || []).filter(function (x) { return x.name === nm; })[0];
      TOOLS.forEach(function (t) {
        var old = $('.tl-book[data-tool="' + t.key + '"]', units), want = !!(t.books && bk && h && bk.level === t.books.level);
        if (old && !want) old.remove();
        if (old || !want) return;
        var a = document.createElement("a"); a.className = "tl-book"; a.href = t.href; a.setAttribute("data-tool", t.key);
        var g = document.createElement("span"); g.textContent = t.books.badge; var x = document.createElement("b"); x.textContent = t.books.text; var o = document.createElement("i"); o.textContent = "\u2192"; o.setAttribute("aria-hidden", "true");
        a.appendChild(g); a.appendChild(x); a.appendChild(o); h.after(a);
      });
    };
    if (units) { new MutationObserver(line).observe(units, { childList: true }); line(); }
    document.documentElement.classList.add("tl-on");
  }
  if (document.readyState === "complete") setTimeout(start, 30); else window.addEventListener("load", function () { setTimeout(start, 30); });
})();
