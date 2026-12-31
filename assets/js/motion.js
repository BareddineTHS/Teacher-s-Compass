/* Movement for the whole site, in one place (styles: assets/css/designs/23-motion.css).
   1. Arrows in the file viewer: move to the previous or next file of the same group
      (the eight designs of a planning, the files of a lesson box, a row of cards) without closing it.
   2. Small helpers for the animations: sections appear as they scroll into view, dialogs fade out when closed.
   Everything here is switched off for visitors who ask their device for less motion. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var root = document.documentElement;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("mv");

  /* ---------- 1. viewer arrows ---------- */
  var viewer = $("#viewer"), frame = $("#viewerFrame"), bar = viewer && $(".viewer-actions", viewer);
  var AUDIO = /^(mp3|m4a|wav|ogg|aac)$/, GROUPS = ".pl-grid, .rf-lesson, .lesson-box, .fcards, .unit-body, .lib-list, .book-versions, .results";
  var group = [], at = -1, navEl, countEl, pptEl;
  function collect(el) {
    var box = el.closest(GROUPS); if (!box) return [el];
    var seen = {}, out = [];
    [].forEach.call(box.querySelectorAll("[data-view]"), function (a) {
      var id = a.getAttribute("data-view"); if (seen[id] || AUDIO.test(a.getAttribute("data-ext") || "")) return;
      seen[id] = 1; out.push(a);
    });
    return out;
  }
  function build() {
    if (navEl || !viewer) return;
    navEl = document.createElement("div"); navEl.className = "vn";
    navEl.innerHTML = '<button type="button" class="vn-b vn-prev" aria-label="Previous"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<span class="vn-count" aria-live="polite"></span>' +
      '<button type="button" class="vn-b vn-next" aria-label="Next"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
    viewer.appendChild(navEl);
    countEl = $(".vn-count", navEl);
    $(".vn-prev", navEl).addEventListener("click", function () { step(-1); });
    $(".vn-next", navEl).addEventListener("click", function () { step(1); });
    pptEl = document.createElement("a"); pptEl.className = "btn-small btn-download"; pptEl.id = "viewerPpt"; pptEl.textContent = "PowerPoint"; pptEl.setAttribute("download", ""); pptEl.rel = "noopener"; pptEl.hidden = true;
    var dl = $("#viewerDl"); if (dl && bar) bar.insertBefore(pptEl, dl.nextSibling);
  }
  function paint(dir) {
    build(); if (!navEl) return;
    var many = group.length > 1 && at >= 0;
    navEl.hidden = !many;
    if (many) countEl.textContent = (at + 1) + " of " + group.length;
    var el = group[at], ppt = el && el.getAttribute("data-ppt"), dl = $("#viewerDl");
    pptEl.hidden = !ppt; if (ppt) { pptEl.href = ppt; if (dl) dl.textContent = "PDF"; }
    var short = el && el.getAttribute("data-title"); if (short) $("#viewerTitle").textContent = short;
    if (dir && !calm && frame) { frame.classList.remove("vn-in-next", "vn-in-prev"); void frame.offsetWidth; frame.classList.add(dir > 0 ? "vn-in-next" : "vn-in-prev"); }
  }
  var stepping = 0;
  function step(d) {
    if (group.length < 2) return;
    at = (at + d + group.length) % group.length; stepping = d;
    group[at].click();
  }
  /* runs before the site's own click handler, which opens the viewer */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-view]"); if (!a || !viewer) return;
    if (AUDIO.test(a.getAttribute("data-ext") || "")) return;
    if (stepping) { var d = stepping; stepping = 0; setTimeout(function () { paint(d); }, 0); return; }
    group = collect(a); var id = a.getAttribute("data-view"); at = -1;
    group.forEach(function (g, i) { if (g.getAttribute("data-view") === id) at = i; });
    setTimeout(function () { paint(0); }, 0);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!viewer || viewer.hidden || group.length < 2) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  /* swipe on the bar under the page (the page itself belongs to the viewer) */
  var sx = null;
  document.addEventListener("touchstart", function (e) { sx = e.target.closest && e.target.closest(".vn, .viewer-bar") ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); }, { passive: true });

  /* ---------- 2. sections appear as they come into view ---------- */
  if (!calm && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("mv-in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    var watch = function () {
      [].forEach.call(document.querySelectorAll(".page:not([hidden]) .section:not(.mv-w), .site-footer:not(.mv-w)"), function (s) {
        s.classList.add("mv-w");
        if (s.getBoundingClientRect().top < window.innerHeight) s.classList.add("mv-in"); else io.observe(s);
      });
    };
    window.addEventListener("load", function () { setTimeout(watch, 60); }); window.addEventListener("hashchange", function () { setTimeout(watch, 60); });
  }
})();
