/* Annual plannings: one row per textbook on the home page, one tile in each book panel,
   and a picker with the eight designs (thumbnail, View, PDF, PowerPoint).
   Data: window.TC_PLANNINGS (assets/js/plannings-data.js). Without it nothing changes. */
(function () {
  "use strict";
  var P = window.TC_PLANNINGS, TC = window.TC;
  if (!P || !TC || !document.documentElement.classList.contains("dx")) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = TC.esc;
  var books = (TC.books || []).filter(function (b) { return P[b.name]; });
  function pic(b, n) { return "assets/plannings/" + P[b].slug + "-" + n + ".jpg"; }
  function dl(id) { return "https://drive.usercontent.google.com/download?id=" + id + "&export=download&confirm=t"; }
  function view(id) { return "https://drive.google.com/file/d/" + id + "/view"; }

  function help() {
    var c = (window.SITE && window.SITE.contact) || {}, L = [];
    if (c.whatsapp) L.push('<a href="https://wa.me/' + String(c.whatsapp).replace(/\D/g, "") + '" target="_blank" rel="noopener">WhatsApp</a>');
    if (c.instagram) L.push('<a href="https://www.instagram.com/' + esc(c.instagram) + '" target="_blank" rel="noopener">Instagram</a>');
    return L.length ? '<p class="pl-help">No PowerPoint on your computer? Contact me directly and I will help you: ' + L.join(" or ") + ".</p>" : "";
  }
  /* ---------- the picker ---------- */
  var dlg, lastFocus;
  function close() { if (!dlg) return; var d = dlg; dlg = null; d.classList.add("pl-out"); setTimeout(function () { d.remove(); }, 150); document.documentElement.classList.remove("pl-lock"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function open(name) {
    var set = P[name]; if (!set) return;
    close(); lastFocus = document.activeElement;
    var bk = books.filter(function (b) { return b.name === name; })[0] || {};
    dlg = document.createElement("div"); dlg.className = "pl-dlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "Annual planning, " + name);
    dlg.innerHTML = '<div class="pl-box"><button type="button" class="pl-x" aria-label="Close">×</button>' +
      '<p class="pl-kicker">Annual planning 2026–27' + (bk.level ? " · " + esc(bk.level) : "") + "</p><h2>" + esc(name) + "</h2>" +
      '<p class="pl-note">Eight designs with the same content. Pick the one you like. The PowerPoint file is the one you can edit.</p>' +
      '<div class="pl-grid">' + set.designs.map(function (d) {
        var nm = d.file;
        return '<div class="pl-card' + (d.p ? " pl-port" : "") + '">' +
          '<a class="pl-pic" href="' + view(d.pdf) + '" target="_blank" rel="noopener" data-view="' + d.pdf + '" data-ext="pdf" data-name="' + esc(nm) + '" data-ppt="' + dl(d.pptx) + '" data-title="' + esc(name + " · " + d.name) + '" tabindex="-1" aria-hidden="true"><img src="' + pic(name, d.n) + '" alt="" loading="lazy"></a>' +
          "<b>" + esc(d.name) + "</b>" +
          '<div class="pl-acts"><a href="' + view(d.pdf) + '" target="_blank" rel="noopener" data-view="' + d.pdf + '" data-ext="pdf" data-name="' + esc(nm) + '" data-ppt="' + dl(d.pptx) + '" data-title="' + esc(name + " · " + d.name) + '" aria-label="View the ' + esc(d.name) + ' design">View</a>' +
          '<a href="' + dl(d.pdf) + '" download aria-label="Download the ' + esc(d.name) + ' design as PDF">PDF</a>' +
          '<a href="' + dl(d.pptx) + '" download aria-label="Download the ' + esc(d.name) + ' design as PowerPoint">PowerPoint</a></div></div>';
      }).join("") + "</div>" + help() + "</div>";
    document.body.appendChild(dlg); document.documentElement.classList.add("pl-lock");
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest(".pl-x")) close(); });
    $(".pl-x", dlg).focus();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dlg && !$(".viewer:not([hidden])")) close(); });
  window.addEventListener("hashchange", close);
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-planning]"); if (b) { e.preventDefault(); open(b.getAttribute("data-planning")); } });

  /* ---------- home: one row per textbook ---------- */
  function home() {
    var rec = $("#homeRecent"); if (!rec || !books.length) return;
    var sec = rec.closest(".section"), note = sec && $(".dx-head-note", sec), all = sec && $(".dx-all", sec);
    rec.classList.add("pl-home");
    rec.innerHTML = '<div class="pl-rows">' + books.map(function (b) {
      return '<button type="button" class="pl-row" data-planning="' + esc(b.name) + '"><img src="' + pic(b.name, 1) + '" alt="" loading="lazy">' +
        "<span><b>" + esc(b.name) + '</b><i>' + esc(b.level || b.stage || "") + '</i></span><em>8 designs</em></button>';
    }).join("") + "</div>";
    if (note) note.textContent = "One planning for each textbook, in eight designs. PDF to print, PowerPoint to edit.";
    if (all) all.remove();
    var more = document.createElement("button"); more.type = "button"; more.className = "pl-more"; more.textContent = "Show all " + books.length + " textbooks";
    more.addEventListener("click", function () { rec.classList.add("pl-all"); more.remove(); });
    rec.after(more);
  }

  /* ---------- book panel: the planning tile opens the picker ---------- */
  function tile() {
    var panel = $("#bookPanel"); if (!panel) return;
    var fix = function () {
      var h = $(".book-panel-head h2", panel), name = h && h.textContent.trim(); if (!name || !P[name]) return;
      [].forEach.call(panel.querySelectorAll(".version"), function (v) {
        var b = $("b", v); if (!b || !/^annual planning/i.test(b.textContent) || v.getAttribute("data-planning")) return;
        var n = document.createElement("button"); n.type = "button"; n.className = "version pl-tile"; n.setAttribute("data-planning", name);
        n.innerHTML = '<span class="pl-tile-pic"><img src="' + pic(name, 1) + '" alt="" loading="lazy"></span><b>Annual planning</b><span class="muted">8 designs · PDF and PowerPoint</span>';
        v.replaceWith(n);
      });
    };
    fix(); new MutationObserver(fix).observe(panel, { childList: true, subtree: true });
  }

  function start() { home(); tile(); }
  if (document.readyState === "complete") setTimeout(start, 0); else window.addEventListener("load", function () { setTimeout(start, 0); });
  window.TC_openPlanning = open;
})();
