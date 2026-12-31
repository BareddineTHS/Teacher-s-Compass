/* Voyage layer: day and night mode, switched by tapping a compass (home banner or footer).
   The choice is remembered on this device. Loaded in <head> so the page opens in the saved mode. */
(function () {
  var root = document.documentElement, KEY = "tc-theme";
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(mode) { root.setAttribute("data-theme", mode === "dark" ? "dark" : "light"); }
  apply(saved());

  var toastTimer;
  function toast(text) {
    var t = document.getElementById("vyToast");
    if (!t) { t = document.createElement("div"); t.id = "vyToast"; t.className = "vy-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("on"); }, 1900);
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-vy-theme]");
    if (!b) return;
    var dark = root.getAttribute("data-theme") !== "dark";
    b.classList.remove("vy-spin"); void b.offsetWidth; b.classList.add("vy-spin");
    var mode = dark ? "dark" : "light";
    var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !calm) {
      /* The new mode spreads out from the compass in a growing circle. */
      root.style.setProperty("--vy-x", x + "px"); root.style.setProperty("--vy-y", y + "px");
      root.style.setProperty("--vy-r", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px");
      root.classList.add("vy-reveal");
      var t = document.startViewTransition(function () { apply(mode); });
      t.finished.then(function () { root.classList.remove("vy-reveal"); }, function () { root.classList.remove("vy-reveal"); });
    } else {
      /* Older browsers: every colour glides to its new value. */
      root.classList.add("vy-fade"); apply(mode);
      setTimeout(function () { root.classList.remove("vy-fade"); }, 900);
    }
    try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch (err) {}
    toast(dark ? "Night mode. Tap the compass again for day." : "Day mode. Tap the compass again for night.");
  });

  /* Footer: show the Instagram name and the phone number on the buttons. */
  document.addEventListener("DOMContentLoaded", function () {
    var c = (window.SITE && window.SITE.contact) || {};
    var ig = document.querySelector("[data-vy-ig]"), wa = document.querySelector("[data-vy-wa]");
    if (ig && c.instagram) ig.textContent = "@" + String(c.instagram).replace(/^@/, "");
    if (wa && c.whatsapp) wa.textContent = "+" + String(c.whatsapp).replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");
  });
})();
