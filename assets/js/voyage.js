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

  /* Inside an opened unit: tidy what each lesson box shows. Display only, no file is renamed.
     - a lesson's plan and worksheet share one title: show it once, and label the cards
     - warm-up and exit ticket cards drop the repeated ending of their file name
     - all audio goes into one box; long rows of cards are balanced */
  function tidyUnit(body) {
    if (body.getAttribute("data-vy-tidy")) return;
    var lines = [].slice.call(body.querySelectorAll(".unit-line"));
    if (!lines.length) return;
    body.setAttribute("data-vy-tidy", "1");
    var audioBox = null;
    lines.forEach(function (line) {
      var h = line.querySelector("h4"), list = line.querySelector(".fcards");
      if (!h || !list) return;
      if (/audio/i.test(h.textContent)) {
        if (!audioBox) { audioBox = line; h.textContent = "Audio"; }
        else {
          [].slice.call(list.children).forEach(function (li) {
            var b = li.querySelector(".lib-name b"); if (b) b.textContent = "Whole unit";
            audioBox.querySelector(".fcards").appendChild(li);
          });
          line.remove(); return;
        }
      }
      var names = [].slice.call(list.querySelectorAll(".fcard .lib-name b"));
      var ending = /warm/i.test(h.textContent) ? /[\s_-]*warm[\s_-]*ups?$/i : /exit/i.test(h.textContent) ? /\s*[-_]\s*exit[\s_-]*tickets?$/i : null;
      if (ending) names.forEach(function (b) { var t = b.textContent.replace(ending, "").trim(); if (t) { b.title = b.textContent; b.textContent = t; } });
      else if (names.length > 1) {
        var sheet = /\s*-\s*worksheet(\s*\(.*\))?$/i, base = names.map(function (b) { return b.textContent.replace(sheet, "").trim(); });
        var same = base.every(function (t) { return t === base[0]; }), some = names.some(function (b) { return sheet.test(b.textContent); });
        if (same && some) {
          var p = document.createElement("p"); p.className = "vy-lesson"; p.textContent = base[0]; h.after(p);
          names.forEach(function (b) { b.title = b.textContent; b.textContent = sheet.test(b.textContent) ? "Worksheet" : "Lesson plan"; });
        }
      }
    });
    [].slice.call(body.querySelectorAll(".unit-line .fcards")).forEach(function (list) {
      var n = list.children.length;
      if (n === 7) list.style.setProperty("--vy-cols", 7);
      else if (n > 7 && n <= 12) list.style.setProperty("--vy-cols", Math.ceil(n / 2));
    });
  }
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (!d.classList || !d.classList.contains("unit") || !d.open) return;
    var body = d.querySelector(".unit-body"); if (!body) return;
    tidyUnit(body); setTimeout(function () { tidyUnit(body); }, 0);
  }, true);

  /* Donate: a small button that follows the page and opens a short invitation with the RIB (and a Copy button)
     and, if one is set, a link to an online payment page. Everything comes from SITE.donate in content.js;
     with no RIB and no link there is no button. */
  function donate() {
    var d = (window.SITE && window.SITE.donate) || {}, rib = String(d.rib || "").replace(/\D/g, ""), link = /^https:\/\//.test(d.link || "") ? d.link : "";
    if ((!rib && !link) || document.getElementById("vyDonate")) return;
    var gone; try { gone = sessionStorage.getItem("tc-donate-hide"); } catch (e) {}
    if (gone) return;
    var heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z"/></svg>';
    var box = document.createElement("div"); box.id = "vyDonate"; box.className = "vy-donate";
    box.innerHTML = '<div class="vy-donate-card" id="vyDonateCard" role="dialog" aria-labelledby="vyDonateTitle" hidden>' +
      '<button type="button" class="vy-donate-x" aria-label="Close">&times;</button>' +
      '<p class="vy-donate-title" id="vyDonateTitle"></p><p class="vy-donate-text"></p>' +
      '<div class="vy-rib" hidden><p class="vy-rib-bank"></p><p class="vy-rib-no" translate="no"></p><p class="vy-rib-holder" hidden></p>' +
      '<button type="button" class="vy-donate-go vy-rib-copy">Copy the RIB</button>' +
      '<p class="vy-rib-how">Paste it in your bank app as a new beneficiary, then send any amount.</p></div>' +
      '<a class="vy-donate-go vy-donate-link" target="_blank" rel="noopener" hidden>' + heart + '<span></span></a>' +
      '<button type="button" class="vy-donate-later">Not now</button></div>' +
      '<button type="button" class="vy-donate-btn" aria-expanded="false" aria-controls="vyDonateCard">' + heart + '<span></span></button>';
    var card = box.firstChild, btn = box.lastChild, go = card.querySelector(".vy-donate-link");
    card.querySelector(".vy-donate-title").textContent = d.title || "Support the site";
    card.querySelector(".vy-donate-text").textContent = d.text || "";
    btn.querySelector("span").textContent = d.button || "Support the site";
    if (link) { go.href = link; go.hidden = false; go.querySelector("span").textContent = d.action || "Give online"; }
    if (rib) {
      var r = card.querySelector(".vy-rib"), copy = r.querySelector(".vy-rib-copy"); r.hidden = false;
      r.querySelector(".vy-rib-bank").textContent = "RIB" + (d.bank ? " \u00b7 " + d.bank : "");
      /* 24 digits shown as bank (3) city (3) account (16) key (2) so they are easy to check */
      r.querySelector(".vy-rib-no").textContent = rib.length === 24 ? [rib.slice(0, 3), rib.slice(3, 6), rib.slice(6, 22), rib.slice(22)].join(" ") : rib;
      if (d.holder) { var h = r.querySelector(".vy-rib-holder"); h.hidden = false; h.textContent = "Account holder: " + d.holder; }
      if (d.iban) { var ab = document.createElement("p"); ab.className = "vy-rib-how vy-rib-abroad"; ab.setAttribute("translate", "no"); ab.textContent = "From abroad: IBAN " + d.iban + (d.swift ? " \u00b7 SWIFT " + d.swift : ""); r.appendChild(ab); }
      copy.addEventListener("click", function () {
        function done(ok) { copy.textContent = ok ? "Copied. Thank you!" : "Select the number and copy it"; copy.classList.toggle("ok", ok); setTimeout(function () { copy.textContent = "Copy the RIB"; copy.classList.remove("ok"); }, 2600); }
        function old() { try { var t = document.createElement("textarea"); t.value = rib; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); var ok = document.execCommand("copy"); t.remove(); done(ok); } catch (e) { done(false); } }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(rib).then(function () { done(true); }, old); else old();
      });
    }
    function open(on) { card.hidden = !on; btn.setAttribute("aria-expanded", on ? "true" : "false"); box.classList.toggle("open", on); }
    btn.addEventListener("click", function () { open(card.hidden); });
    card.querySelector(".vy-donate-x").addEventListener("click", function () { open(false); });
    card.querySelector(".vy-donate-later").addEventListener("click", function () { box.remove(); try { sessionStorage.setItem("tc-donate-hide", "1"); } catch (e) {} });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") open(false); });
    document.body.appendChild(box);
  }
  /* Help with Microsoft Office: a short note with the two contact buttons (text in SITE.officeHelp). */
  function officeHelp() {
    var S = window.SITE || {}, o = S.officeHelp || {}, c = S.contact || {};
    if (!o.title || (!c.whatsapp && !c.instagram) || document.querySelector(".vy-office")) return;
    function note() {
      var n = document.createElement("aside"); n.className = "vy-office";
      var b = document.createElement("b"); b.textContent = o.title;
      var p = document.createElement("p"); p.textContent = o.text || "";
      var row = document.createElement("div"); row.className = "vy-office-row";
      [[c.whatsapp && "https://wa.me/" + String(c.whatsapp).replace(/\D/g, ""), "WhatsApp"], [c.instagram && "https://www.instagram.com/" + c.instagram, "Instagram"]].forEach(function (x) {
        if (!x[0]) return; var a = document.createElement("a"); a.href = x[0]; a.target = "_blank"; a.rel = "noopener"; a.textContent = x[1]; row.appendChild(a);
      });
      n.appendChild(b); n.appendChild(p); n.appendChild(row); return n;
    }
    var pics = document.getElementById("warmupPictures"), own = document.getElementById("make-it-your-own");
    var shelf = document.querySelector("#realmTextbook > .shelf-row");
    if (pics) pics.after(note()); else if (shelf) shelf.before(note());
    if (own) own.appendChild(note());
    var ct = document.querySelector('[data-page="contact"] .contact-layout'); if (ct) { var n3 = note(); n3.classList.add("vy-office-contact"); ct.after(n3); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", officeHelp); else officeHelp();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", donate); else donate();

  /* Footer: show the Instagram name and the phone number on the buttons. */
  document.addEventListener("DOMContentLoaded", function () {
    var c = (window.SITE && window.SITE.contact) || {};
    var ig = document.querySelector("[data-vy-ig]"), wa = document.querySelector("[data-vy-wa]");
    if (ig && c.instagram) ig.textContent = "@" + String(c.instagram).replace(/^@/, "");
    if (wa && c.whatsapp) wa.textContent = "+" + String(c.whatsapp).replace(/\D/g, "").replace(/^(\d{3})(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3 $4");
  });
})();
