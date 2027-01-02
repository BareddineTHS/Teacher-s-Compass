/* English and Arabic facing each other (styles: assets/css/designs/32-two-languages.css). Used by Schools by region and Leave and absence.
   Computer: English on the left, Arabic on the right, line by line. Phone: the two stand one under the other in the same box.
   The visitor can also keep one language only; the choice is remembered. */
(function () {
  "use strict";
  var KEY = "tc-two-langs", calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, lang = "both";
  try { lang = /^(both|en|ar)$/.test(localStorage.getItem(KEY)) ? localStorage.getItem(KEY) : "both"; } catch (e) {}
  var P = {
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.500v5l3.200 2", pulse: "M3 12h4l2.500-6 4.500 12 2.500-6H21", shield: "M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6zM12 8.500v6M9 11.500h6",
    bag: "M4 8h16v11H4zM9 8V5h6v3M4 13h16", heart: "M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.300a4.300 4.300 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20z", drop: "M12 3.500s6 6.500 6 10.700a6 6 0 0 1-12 0C6 10 12 3.500 12 3.500z",
    man: "M12 4a3.600 3.600 0 1 0 0 7.200A3.600 3.600 0 0 0 12 4M5 20c.5-4 3.300-6 7-6s6.500 2 7 6", home: "M4 11l8-7 8 7M6 9.500V20h12V9.500M12 17s-3-1.800-3-4a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 2.200-3 4-3 4z",
    sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700", day: "M4 6h16v14H4zM4 10.500h16M8.500 3.500V7M15.500 3.500V7M12 13v4M10 15h4",
    cube: "M5 7.500L12 4l7 3.500v9L12 20l-7-3.500zM5 7.500l7 3.500 7-3.500M12 11v9M5 11l7 3.500 7-3.500", coin: "M12 4c4.400 0 8 1.600 8 3.500S16.400 11 12 11 4 9.400 4 7.500 7.600 4 12 4M4 7.500v9C4 18.400 7.600 20 12 20s8-1.600 8-3.500v-9M4 12c0 1.900 3.600 3.500 8 3.500s8-1.600 8-3.500",
    pin: "M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21zM12 7.700a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600", fb: "M14 21v-8h2.700l.5-3.200H14V8c0-1 .4-1.700 1.800-1.700h1.500V3.500c-.6-.1-1.400-.2-2.200-.2-2.300 0-3.900 1.400-3.900 4v2.500H8.500V13h2.700v8",
    abc: "M5 19V6.500L12 4l7 2.500V19M5 19h14M9 19v-5h6v5M9 9.500h.01M15 9.500h.01", book: "M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13", cap: "M12 5L2.500 9.500 12 14l9.500-4.500zM6.500 11.500V16c1.500 1.500 3.500 2 5.500 2s4-.5 5.500-2v-4.500M21.500 9.500V15"
  };
  function icon(n) { return '<svg class="bi-i" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[n] + '"/></svg>'; }
  /* one line in both languages, face to face */
  function pair(en, ar, cls, tag) { tag = tag || "div"; return "<" + tag + ' class="bi-pair ' + (cls || "") + '"><span class="bi-en">' + en + '</span><span class="bi-ar ar" lang="ar" dir="rtl">' + ar + "</span></" + tag + ">"; }
  function head(en, ar) { return '<h2 class="bi-h"><span class="bi-en">' + en + '</span><i aria-hidden="true"></i><span class="bi-ar ar" lang="ar" dir="rtl">' + ar + "</span></h2>"; }
  var OPT = [["en", "English", 'lang="en"'], ["both", '<span>English</span><u></u><span class="ar" lang="ar">العربية</span>', 'aria-label="English and Arabic together"'], ["ar", '<span class="ar">العربية</span>', 'lang="ar"']];
  function bar() { return '<div class="bi-bar" role="group" aria-label="Language of this page"><span class="bi-thumb" aria-hidden="true"></span>' + OPT.map(function (o) { return '<button type="button" data-bi="' + o[0] + '" ' + o[2] + ">" + o[1] + "</button>"; }).join("") + "</div>"; }
  function paint() {
    [].forEach.call(document.querySelectorAll(".bi"), function (x) { x.setAttribute("data-l", lang); });
    [].forEach.call(document.querySelectorAll(".bi-bar"), function (b) { b.setAttribute("data-at", lang); [].forEach.call(b.querySelectorAll("button"), function (k) { k.setAttribute("aria-pressed", k.getAttribute("data-bi") === lang); }); });
  }
  document.addEventListener("click", function (e) {
    var k = e.target.closest && e.target.closest("[data-bi]"); if (!k) return;
    lang = k.getAttribute("data-bi"); try { localStorage.setItem(KEY, lang); } catch (x) {}
    paint();
    if (!calm) [].forEach.call(document.querySelectorAll(".bi .bi-en, .bi .bi-ar"), function (s) {
      var r = s.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight || !s.animate) return;
      s.animate([{ opacity: 0, transform: "translateX(" + (s.classList.contains("bi-ar") ? 14 : -14) + "px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.7,.2,1)" });
    });
  });
  /* boxes rise softly the first time they come into view */
  var io = !calm && "IntersectionObserver" in window && new IntersectionObserver(function (es) {
    var n = 0; es.forEach(function (x) { if (!x.isIntersecting) return; var t = x.target; io.unobserve(t); t.style.transitionDelay = Math.min(n++, 7) * 55 + "ms"; t.classList.add("bi-in"); setTimeout(function () { t.classList.remove("bi-wait", "bi-in"); t.style.transitionDelay = ""; }, 1100); });
  }, { rootMargin: "0px 0px -5% 0px" });
  function rise(box, sel) { if (io) [].forEach.call(box.querySelectorAll(sel), function (x) { x.classList.add("bi-wait"); io.observe(x); }); }
  window.TC_BI = { icon: icon, pair: pair, head: head, bar: bar, paint: paint, rise: rise, calm: calm };
  paint();
})();
