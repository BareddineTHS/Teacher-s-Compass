/* Teacher's Compass: the site's menu on the pages that live in their own folders (exam, portfolio maker, record book maker).
   <script src="../assets/js/sitebar.js" data-mode="full" data-here="exam" defer></script>   the whole site header, above the page
   <script src="../assets/js/sitebar.js" data-mode="button" data-here="portfolio" defer></script>   one "Menu" button in the page's own bar
   The list below is the spare copy; the real menu is read from index.html, so a new line there appears here by itself. */
(function () {
  "use strict";
  var me = document.currentScript, mode = (me && me.getAttribute("data-mode")) || "button", here = (me && me.getAttribute("data-here")) || "";
  var ROOT = "../", HOME = ROOT + "index.html";
  var LOGO = "<!-- Compass rose: red north point, green star at the centre --><circle cx=\"32\" cy=\"32\" r=\"30\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><circle cx=\"32\" cy=\"32\" r=\"24.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1\" opacity=\".45\"/><polygon points=\"45.44,18.56 36.0,32.0 45.44,45.44 32.0,36.0 18.56,45.44 28.0,32.0 18.56,18.56 32.0,28.0\" fill=\"#E2B04A\"/><polygon points=\"32.0,5.0 28.46,28.46 32,32\" fill=\"#C1272D\"/><polygon points=\"32.0,5.0 35.54,28.46 32,32\" fill=\"#8E1B20\"/><polygon points=\"59.0,32.0 35.54,28.46 32,32\" fill=\"currentColor\"/><polygon points=\"59.0,32.0 35.54,35.54 32,32\" fill=\"currentColor\" opacity=\".55\"/><polygon points=\"32.0,59.0 35.54,35.54 32,32\" fill=\"currentColor\"/><polygon points=\"32.0,59.0 28.46,35.54 32,32\" fill=\"currentColor\" opacity=\".55\"/><polygon points=\"5.0,32.0 28.46,35.54 32,32\" fill=\"currentColor\"/><polygon points=\"5.0,32.0 28.46,28.46 32,32\" fill=\"currentColor\" opacity=\".55\"/><circle cx=\"32\" cy=\"32\" r=\"5.2\" fill=\"#F4F7F6\"/><polygon points=\"32.0,28.0 32.94,30.71 35.8,30.76 33.52,32.49 34.35,35.24 32.0,33.6 29.65,35.24 30.48,32.49 28.2,30.76 31.06,30.71\" fill=\"#0A7A45\"/>";
  var MENU = [
    { t: "Lessons", h: "#teachers" },
    { t: "Bac exam", h: "exam/index.html", k: "exam" },
    { t: "Teacher tools", list: [{ t: "My week", h: "?open=week" }, { t: "Annual plannings", h: "?open=plannings" }, { t: "Portfolio maker", h: "portfolio/index.html", k: "portfolio" }, { t: "Record book", h: "record-book/index.html", k: "recordbook" }, { t: "Leave and absence", h: "#leave" }] },
    { t: "Become a teacher", list: [{ t: "Recruitment exam", h: "#applicants" }, { t: "CRMEF training year", h: "#crmef" }] },
    { t: "More", list: [{ t: "Speaking and general English", h: "#communication" }, { t: "Improve your own English", h: "#improvement" }, { t: "Share your material", h: "#forum" }, { t: "How to use the site", h: "#howto" }, { t: "Contact", h: "#contact" }] }
  ];
  function url(h) { return h.charAt(0) === "#" ? HOME + h : h.charAt(0) === "?" ? HOME + h : ROOT + h; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function link(x) { var a = el("a", "", x.t); a.href = url(x.h); if (x.k && x.k === here) a.setAttribute("aria-current", "page"); return a; }

  /* the menu as index.html has it today */
  function fromPage(html) {
    var doc = new DOMParser().parseFromString(html, "text/html"), nav = doc.getElementById("nav"); if (!nav) return null;
    var one = function (a) {
      var h = a.getAttribute("href") || "", x = { t: a.textContent.trim(), k: a.getAttribute("data-tool") || "" };
      x.h = a.hasAttribute("data-my-week") ? "?open=week" : a.hasAttribute("data-planning-list") ? "?open=plannings" : h;
      return x;
    };
    var out = [];
    [].forEach.call(nav.children, function (c) {
      if (c.tagName === "A") out.push(one(c));
      else if (c.classList.contains("tl-more")) { var b = c.querySelector(".tl-more-btn"), l = [].map.call(c.querySelectorAll(".tl-more-list a"), one); if (b && l.length) out.push({ t: b.textContent.trim(), list: l }); }
    });
    return out.length > 2 ? out : null;
  }

  var nav = el("nav", "tcb-nav"); nav.setAttribute("aria-label", "Teacher's Compass");
  function draw(menu) {
    nav.textContent = "";
    var home = link({ t: "Home", h: "#home" }); home.classList.add("tcb-home"); nav.appendChild(home);
    menu.forEach(function (x) {
      if (!x.list) { nav.appendChild(link(x)); return; }
      var g = el("div", "tcb-group"), b = el("button", "tcb-group-btn", x.t), l = el("div", "tcb-list");
      b.type = "button"; b.setAttribute("aria-expanded", "false");
      x.list.forEach(function (y) { l.appendChild(link(y)); });
      if (l.querySelector("[aria-current]")) g.classList.add("tcb-has");
      g.appendChild(b); g.appendChild(l); nav.appendChild(g);
    });
    var s = link({ t: "Search", h: "?open=search" }); s.classList.add("tcb-search"); nav.appendChild(s);
  }
  draw(MENU);
  try { fetch(HOME).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) { var m = t && fromPage(t); if (m) draw(m); }).catch(function () {}); } catch (e) {}

  var btn = el("button", "tcb-btn"); btn.type = "button"; btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg><span>Menu</span>';
  btn.setAttribute("aria-label", "Menu of Teacher's Compass");
  function open(on) { nav.classList.toggle("open", on); btn.setAttribute("aria-expanded", String(on)); if (!on) [].forEach.call(nav.querySelectorAll(".tcb-group.open"), function (g) { g.classList.remove("open"); }); }
  btn.addEventListener("click", function (e) { e.stopPropagation(); open(!nav.classList.contains("open")); });
  nav.addEventListener("click", function (e) {
    var b = e.target.closest(".tcb-group-btn"); if (!b) return;
    var g = b.parentNode, was = g.classList.contains("open");
    [].forEach.call(nav.querySelectorAll(".tcb-group.open"), function (x) { x.classList.remove("open"); x.firstChild.setAttribute("aria-expanded", "false"); });
    g.classList.toggle("open", !was); b.setAttribute("aria-expanded", String(!was));
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".tcb-nav, .tcb-btn")) open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });

  function place() {
    var css = el("link"); css.rel = "stylesheet"; css.href = ROOT + "assets/css/sitebar.css"; document.head.appendChild(css);
    var old = document.querySelector("header.bar");
    if (mode === "full") {
      var hd = el("header", "tcb tcb-full"), row = el("div", "tcb-row"), brand = el("a", "tcb-brand");
      brand.href = HOME; brand.setAttribute("aria-label", "Teacher's Compass home");
      brand.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">' + LOGO + '</svg><span>Teacher\'s <b>Compass</b></span>';
      row.appendChild(brand); row.appendChild(btn); row.appendChild(nav); hd.appendChild(row);
      document.body.insertBefore(hd, old || document.body.firstChild);
      if (old) old.classList.add("tcb-sub");
      document.documentElement.classList.add("tcb-on-full");
    } else if (old) {
      var brandOld = old.querySelector(".brand"), wrap = el("div", "tcb tcb-mini");
      wrap.appendChild(btn); wrap.appendChild(nav);
      if (brandOld) brandOld.after(wrap); else old.insertBefore(wrap, old.firstChild);
      document.documentElement.classList.add("tcb-on-mini");
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place); else place();
})();
