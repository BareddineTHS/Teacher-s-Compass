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
    root.classList.add("vy-fade");
    setTimeout(function () { apply(dark ? "dark" : "light"); }, 260);
    setTimeout(function () { root.classList.remove("vy-fade"); }, 1100);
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
