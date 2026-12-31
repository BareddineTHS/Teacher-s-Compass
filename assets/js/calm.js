/* Teacher's Compass, "Calm" round: grouped menu, quieter pages (styles: assets/css/designs/27-calm.css).
   Names and links live in index.html; this file only opens the menus, folds the comments and gathers the help notes. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- menu groups: a small drop-down on computers, plain headings on phones ---------- */
  function menu() {
    var boxes = $$("#nav .tl-more");
    var set = function (on) { boxes.forEach(function (b) { var o = b === on; b.classList.toggle("open", o); $(".tl-more-btn", b).setAttribute("aria-expanded", String(o)); }); };
    boxes.forEach(function (b) {
      $(".tl-more-btn", b).addEventListener("click", function (e) { e.stopPropagation(); set(b.classList.contains("open") ? null : b); });
      b.addEventListener("focusout", function (e) { if (b.classList.contains("open") && e.relatedTarget && !b.contains(e.relatedTarget)) set(null); });
    });
    document.addEventListener("click", function () { set(null); });
    document.addEventListener("keydown", function (e) {
      var on = $("#nav .tl-more.open"); if (e.key !== "Escape" || !on) return;
      set(null); $(".tl-more-btn", on).focus();
    });
    /* the plannings open as a window over the page, so the phone menu has to close by itself */
    $$("#nav [data-planning-list]").forEach(function (a) { a.addEventListener("click", function () { $("#nav").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false"); }); });
  }

  /* ---------- comments: one line until somebody wants them ---------- */
  function comments() {
    $$(".comments-block").forEach(function (c) {
      if (c.getAttribute("data-comments") === "comments") return;
      var d = document.createElement("details"); d.className = "cl-comments";
      var s = document.createElement("summary"); s.textContent = "Comments"; d.appendChild(s);
      c.parentNode.insertBefore(d, c); d.appendChild(c);
    });
  }

  /* ---------- Lessons page: the three notes about files become one quiet block at the end ---------- */
  function help() {
    var panel = $("#realmTextbook"); if (!panel) return;
    var box = document.createElement("section"); box.className = "cl-help";
    var h = document.createElement("h2"); h.textContent = "Help with the files"; box.appendChild(h);
    [":scope > .vy-office", ":scope > #warmupPictures", ":scope > .dx-drive"].forEach(function (q) { var n = $(q, panel); if (n) box.appendChild(n); });
    panel.appendChild(box);
  }

  /* ---------- Sharing: say that it opens soon before the form, not after it is filled in ---------- */
  function sharing() {
    var form = $("#forumForm"); if (!form || (window.SITE && window.SITE.forumScript) || window.TC_SHARE_PREVIEW) return;
    var p = document.createElement("p"); p.className = "cl-soon";
    p.innerHTML = '<b>Sharing opens soon.</b> This form does not send anything yet. Until then, <a href="#contact">write to me</a>.';
    form.parentNode.insertBefore(p, form);
  }

  /* ---------- the support button: a cup instead of a heart (a heart means "save"). voyage.js makes the button on DOMContentLoaded, so this waits for it ---------- */
  function cup() {
    var btn = $("#vyDonate .vy-donate-btn"), t = btn && $("span", btn), words = t ? t.textContent : "";
    if (t && !$("i", t)) {
      $("svg", btn).outerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 11h1.5a2.3 2.3 0 0 1 0 4.6H16M8.5 3.5v3M12.5 3.5v3"/></svg>';
      btn.setAttribute("aria-label", words);
      t.innerHTML = ""; t.appendChild(document.createTextNode(words.split(" ")[0]));
      var rest = document.createElement("i"); rest.textContent = " " + words.split(" ").slice(1).join(" "); t.appendChild(rest);   /* phones show the first word */
    }
  }

  /* ---------- the support button steps aside while you read down, and comes back on the way up ---------- */
  function support() {
    var last = window.scrollY, root = document.documentElement;
    window.addEventListener("scroll", function () {
      var y = window.scrollY, end = y + window.innerHeight > root.scrollHeight - 500;
      if (Math.abs(y - last) < 8 && !end) return;
      root.classList.toggle("cl-down", y > last && !end); last = y;
    }, { passive: true });
  }

  function start() { document.documentElement.classList.add("cl"); menu(); comments(); help(); sharing(); support(); cup(); document.addEventListener("DOMContentLoaded", cup); window.addEventListener("load", cup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
