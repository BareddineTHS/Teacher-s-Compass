/* Teacher's Compass, tidy-up (2 Jan 2027): the Support button lives in the header, where it follows the scroll
   without ever lying on a file; standalone pages (exam, makers) can open My week, the plannings and the search by address.
   Styles: assets/css/designs/31-tidy.css. Remove both lines from index.html to undo. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function support() {
    var box = $("#vyDonate"), btn = box && $(".vy-donate-btn", box), row = $(".site-header .header-row"), menu = $("#menuBtn");
    if (!btn || !row || !menu) return;
    row.insertBefore(btn, menu); btn.classList.add("td-support");
    document.documentElement.classList.add("td-sup");
    var card = $(".vy-donate-card", box), x = $(".vy-donate-x", box), later = $(".vy-donate-later", box);
    /* "Not now" only closes the card: the button is no longer in anybody's way */
    if (later && x) later.addEventListener("click", function (e) { e.stopImmediatePropagation(); x.click(); }, true);
    document.addEventListener("click", function (e) { if (card && !card.hidden && !e.target.closest("#vyDonate, .td-support")) x.click(); });
    btn.addEventListener("click", function () { var nav = $("#nav"); if (nav && nav.classList.contains("open")) menu.click(); });
  }

  /* index.html?open=week | plannings | search : used by the menu of the exam page and the makers */
  function openByAddress() {
    var m = /[?&]open=(week|plannings|search)\b/.exec(location.search); if (!m) return;
    setTimeout(function () {
      var el = m[1] === "search" ? $("#searchBtn") : $(m[1] === "week" ? "#nav [data-my-week]" : "#nav [data-planning-list]");
      if (el) el.click();
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
    }, 500);
  }

  /* "Help with the files": the Office note sits inside the block, before the Drive links */
  function help() {
    var box = $(".cl-help"), note = $("#realmTextbook .vy-office"), drive = box && $(".dx-drive", box);
    if (box && note && note.parentNode !== box) box.insertBefore(note, drive || null);
  }

  /* The round "back to the top" button never sits on a form's button or field: it steps aside while one is under it */
  function clearOfForms() {
    var busy = false;
    function check() {
      busy = false;
      var t = $(".rf-top"); if (!t) return;
      var r = t.getBoundingClientRect(), hit = false;
      if (r.width) {
        var els = document.querySelectorAll("form button, form input, form select, form textarea, form label, form [type=submit]");
        for (var i = 0; i < els.length && !hit; i++) {
          var e = els[i].getBoundingClientRect();
          if (e.width && e.bottom > r.top - 6 && e.top < r.bottom + 6 && e.right > r.left - 6 && e.left < r.right + 6) hit = true;
        }
      }
      t.classList.toggle("td-aside", hit);
    }
    function soon() { if (!busy) { busy = true; requestAnimationFrame(check); } }
    window.addEventListener("scroll", soon, { passive: true }); window.addEventListener("resize", soon); window.addEventListener("hashchange", function () { setTimeout(check, 400); });
    document.addEventListener("focusin", soon); setTimeout(check, 800);
  }

  function start() { support(); help(); openByAddress(); clearOfForms(); }
  if (document.readyState === "complete") setTimeout(start, 0); else window.addEventListener("load", function () { setTimeout(start, 0); });
})();
