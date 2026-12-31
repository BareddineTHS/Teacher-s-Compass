/* Teacher tools: links to the tools that live in their own folders (styles: assets/css/designs/26-tools.css).
   SITE-independent list below; add a tool here and it appears in the home row, the menu and the pointers. */
(function () {
  "use strict";
  var TOOLS = [
    { key: "portfolio", menu: "Portfolio", href: "portfolio/index.html", title: "Make your teaching portfolio",
      text: "Pick one of ten designs, fill it in, download the PDF or the PowerPoint.", button: "Open the portfolio maker",
      pics: ["portfolio/designs/riad-hs/thumb.jpg", "portfolio/designs/journey-hs/thumb.jpg", "portfolio/designs/edition-hs/thumb.jpg"],
      pointers: { applicants: "Preparing your file? Make your teaching portfolio here.", crmef: "Your training portfolio: pick a design, fill it in, download it." } }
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
