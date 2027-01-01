/* Offline use (worker: sw.js at the site's root; styles at the end of 29-week.css).
   Starts the worker, and when there is no connection says so in one small line and explains why a Drive file will not open. */
(function () {
  "use strict";
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1"))
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  var bar, timer;
  function say(text, stay) {
    if (!bar) { bar = document.createElement("div"); bar.className = "of-bar"; bar.setAttribute("role", "status"); document.body.appendChild(bar); }
    bar.textContent = text; bar.hidden = false; clearTimeout(timer);
    if (!stay) timer = setTimeout(function () { if (navigator.onLine) bar.hidden = true; else say("No connection. The pages still open; files need the internet.", true); }, 4000);
  }
  function state() {
    if (!navigator.onLine) say("No connection. The pages still open; files need the internet.", true);
    else if (bar && !bar.hidden) say("Back online.");
  }
  window.addEventListener("offline", state); window.addEventListener("online", state);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", state); else state();
  /* a Drive file cannot open without a connection: say it instead of showing an empty window */
  document.addEventListener("click", function (e) {
    if (navigator.onLine) return;
    var a = e.target.closest && e.target.closest("a[href], [data-view]"); if (!a) return;
    var href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-view") || /^https?:\/\//.test(href) && href.indexOf(location.origin) !== 0) {
      if (/^assets\/pdf\//.test(href)) return;      /* the site's own PDF copy may already be kept */
      e.preventDefault(); e.stopPropagation(); say("This file is on Google Drive. It opens as soon as you are back online.");
    }
  }, true);
})();
