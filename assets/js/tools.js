/* Teacher tools: links to the tools that live in their own folders (styles: assets/css/designs/26-tools.css).
   SITE-independent list below; add a tool here and it appears in the home row, the menu and the pointers. */
(function () {
  "use strict";
  var TOOLS = [
    { key: "exam", menu: "Exams", href: "exam/index.html", title: "2nd Bac national exam",
      text: "98 past papers with their answer keys, and practice for every part of the exam.", button: "Open the exam page",
      pics: ["exam/thumbs/practice-passive-voice.webp", "exam/thumbs/2023-sciences-normal.webp", "exam/thumbs/practice-writing-article.webp"],
      books: { level: "2BAC", badge: "Exam", text: "National exam: past papers, keys and practice" } },
    { key: "portfolio", menu: "Portfolio", href: "portfolio/index.html", title: "Make your teaching portfolio",
      text: "Pick one of ten designs, fill it in, download the PDF or the PowerPoint.", button: "Open the portfolio maker",
      pics: ["portfolio/designs/riad-hs/thumb.jpg", "portfolio/designs/journey-hs/thumb.jpg", "portfolio/designs/edition-hs/thumb.jpg"],
      pointers: { applicants: "Preparing your file? Make your teaching portfolio here.", crmef: "Your training portfolio: pick a design, fill it in, download it." } },
    { key: "recordbook", menu: "Record book", href: "record-book/index.html", title: "Make your record book",
      text: "Pick one of ten designs, add your classes and timetable, download the PDF in A4 or A3.", button: "Open the record book maker",
      pics: ["record-book/thumbs/zellige.jpg", "record-book/thumbs/bluecity.jpg", "record-book/thumbs/atlas.jpg"] }
  ];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function start() {
    var nav = $("#nav"), home = $("#homeRecent"), sec = home && home.closest(".section");
    TOOLS.forEach(function (t) {
      if (nav && !$('[data-tool="' + t.key + '"]', nav)) {
        var a = document.createElement("a"); a.href = t.href; a.textContent = t.menu; a.setAttribute("data-tool", t.key);
        var before = $('[data-nav="forum"]', nav) || $(".nav-contact", nav); nav.insertBefore(a, before);
      }
      if (sec && !$('.tl-band[data-tool="' + t.key + '"]')) {
        var b = document.createElement("a"); b.className = "pl-band tl-band"; b.href = t.href; b.setAttribute("data-tool", t.key);
        var fan = document.createElement("span"); fan.className = "pl-fan tl-fan";
        t.pics.forEach(function (p) { var i = document.createElement("img"); i.src = p; i.alt = ""; i.loading = "lazy"; fan.appendChild(i); });
        var tx = document.createElement("span"); tx.className = "pl-band-t"; var h = document.createElement("b"); h.textContent = t.title; var s = document.createElement("i"); s.textContent = t.text; tx.appendChild(h); tx.appendChild(s);
        var em = document.createElement("em"); em.textContent = t.button;
        b.appendChild(fan); b.appendChild(tx); b.appendChild(em); home.after(b);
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
    /* computers: the less used pages fold under "More", so the menu stays on one line; phones list everything */
    if (nav && !$(".tl-more", nav)) {
      var box = document.createElement("div"); box.className = "tl-more";
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "tl-more-btn"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-haspopup", "true"); btn.textContent = "More";
      var list = document.createElement("div"); list.className = "tl-more-list";
      ["communication", "improvement", "howto"].forEach(function (k) { var l = $('[data-nav="' + k + '"]', nav); if (l) list.appendChild(l); });
      if (list.children.length) {
        box.appendChild(btn); box.appendChild(list); nav.insertBefore(box, $(".nav-contact", nav));
        var set = function (on) { box.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false"); };
        btn.addEventListener("click", function (e) { e.stopPropagation(); set(!box.classList.contains("open")); });
        document.addEventListener("click", function () { set(false); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
        var mark = function () { btn.classList.toggle("has-current", !!list.querySelector('[aria-current="page"], .active, .is-active')); };
        window.addEventListener("hashchange", function () { setTimeout(mark, 50); }); mark();
      }
    }
    if (sec) { var k = $(".rf-kicker", sec); if (k) k.textContent = "Teacher tools"; }
    document.documentElement.classList.add("tl-on");
  }
  if (document.readyState === "complete") setTimeout(start, 30); else window.addEventListener("load", function () { setTimeout(start, 30); });
})();
