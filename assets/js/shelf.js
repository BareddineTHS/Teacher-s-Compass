/* My shelf and What's new (styles: assets/css/designs/24-shelf.css).
   My shelf: a heart on every file card. Saved files and the files opened lately are kept on this device
   only (localStorage tc-shelf, tc-recent); nothing is sent anywhere. The heart in the header opens the list.
   What's new: SITE.whatsNew in content.js, newest first; one line on the home page, the rest in a small list. */
(function () {
  "use strict";
  var TC = window.TC, S = window.SITE || {};
  if (!TC) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, esc = TC.esc;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var AUDIO = /^(mp3|m4a|wav|ogg|aac)$/;
  var HEART = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

  /* ---------- hearts on cards ---------- */
  function info(card) {
    var a = card.querySelector("[data-view]"); if (!a) return null;
    var ext = a.getAttribute("data-ext") || ""; if (AUDIO.test(ext)) return null;
    var t = a.getAttribute("data-title") || a.getAttribute("data-name") || "File";
    var w = card.closest(".unit"), where = "";
    if (w) { var h = $("#bookPanel .book-panel-head h2"), n = $(".unit-no", w); where = (h ? h.textContent.trim() + " · " : "") + (n ? n.textContent.trim() : ""); }
    return { id: a.getAttribute("data-view"), ext: ext, name: t, where: where, ppt: a.getAttribute("data-ppt") || "" };
  }
  function has(id) { return get("tc-shelf").some(function (x) { return x.id === id; }); }
  function mark() {
    [].forEach.call(document.querySelectorAll(".fcard, .pl-card"), function (c) {
      var b = c.querySelector(":scope > .sh-heart");
      if (!b) {
        var i = info(c); if (!i) return;
        b = document.createElement("button"); b.type = "button"; b.className = "sh-heart"; b.innerHTML = HEART; b.setAttribute("data-id", i.id);
        c.classList.add("sh-host"); c.appendChild(b);
      }
      var on = has(b.getAttribute("data-id"));
      b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "Remove from my shelf" : "Save to my shelf"); b.title = on ? "Saved on my shelf" : "Save to my shelf";
    });
    var n = get("tc-shelf").length; [].forEach.call(document.querySelectorAll(".sh-btn i, .sh-nav i"), function (c) { c.textContent = n || ""; c.hidden = !n; });
  }
  var pend; function later() { clearTimeout(pend); pend = setTimeout(mark, 120); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".sh-heart"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var L = get("tc-shelf"), id = b.getAttribute("data-id");
    if (has(id)) L = L.filter(function (x) { return x.id !== id; });
    else { var i = info(b.parentNode); if (i) { L.unshift(i); b.classList.add("sh-pop"); setTimeout(function () { b.classList.remove("sh-pop"); }, 400); } }
    put("tc-shelf", L.slice(0, 200)); mark();
  }, true);
  /* remember what was opened */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-view]"); if (!a || a.closest(".sh-dlg")) return;
    var c = a.closest(".fcard, .pl-card, .version"), i = c && info(c); if (!i) return;
    var R = get("tc-recent").filter(function (x) { return x.id !== i.id; }); R.unshift(i); put("tc-recent", R.slice(0, 12));
  }, true);

  /* ---------- the shelf itself ---------- */
  var dlg, tab = "tc-shelf";
  function close() { if (!dlg) return; var d = dlg; dlg = null; d.classList.add("pl-out"); setTimeout(function () { d.remove(); }, 150); document.documentElement.classList.remove("pl-lock"); mark(); }
  function rows() {
    var L = get(tab);
    if (!L.length) return '<p class="sh-empty">' + (tab === "tc-shelf" ? "Nothing saved yet. Tap the heart on any file and it will wait for you here." : "Files you open will be listed here.") + "</p>";
    return '<ul class="sh-list">' + L.map(function (x) {
      return '<li class="fcard-like"><span class="sh-name"><b>' + esc(x.name) + "</b>" + (x.where ? "<i>" + esc(x.where) + "</i>" : "") + "</span>" +
        '<span class="sh-acts"><a href="' + esc(TC.viewUrl(x.id, x.ext, "view")) + '" target="_blank" rel="noopener" data-view="' + esc(x.id) + '" data-ext="' + esc(x.ext) + '" data-name="' + esc(x.name) + '"' + (x.ppt ? ' data-ppt="' + esc(x.ppt) + '"' : "") + ">View</a>" +
        '<a href="' + esc(TC.fileUrl(x.id, x.ext)) + '" download>Download</a>' +
        (tab === "tc-shelf" ? '<button type="button" data-rm="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">×</button>' : "") + "</span></li>";
    }).join("") + "</ul>";
  }
  function draw() {
    $(".sh-body", dlg).innerHTML = rows();
    [].forEach.call(dlg.querySelectorAll(".sh-tabs button"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-t") === tab ? "true" : "false"); });
    $('[data-t="tc-shelf"] span', dlg).textContent = get("tc-shelf").length; $('[data-t="tc-recent"] span', dlg).textContent = get("tc-recent").length;
  }
  function open() {
    if (dlg) return;
    dlg = document.createElement("div"); dlg.className = "pl-dlg sh-dlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "My shelf");
    dlg.innerHTML = '<div class="pl-box sh-box"><button type="button" class="pl-x" aria-label="Close">×</button><p class="pl-kicker">Kept on this device</p><h2>My shelf</h2>' +
      '<div class="sh-tabs" role="tablist"><button type="button" role="tab" data-t="tc-shelf">Saved <span></span></button><button type="button" role="tab" data-t="tc-recent">Opened lately <span></span></button></div><div class="sh-body"></div>' +
      '<p class="pl-help">Your shelf lives in this browser only. It is not sent anywhere, and another phone or computer has its own.</p></div>';
    document.body.appendChild(dlg); document.documentElement.classList.add("pl-lock"); draw();
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest(".pl-x")) return close();
      var t = e.target.closest(".sh-tabs button"); if (t) { tab = t.getAttribute("data-t"); return draw(); }
      var r = e.target.closest("[data-rm]"); if (r) { put("tc-shelf", get("tc-shelf").filter(function (x) { return x.id !== r.getAttribute("data-rm"); })); draw(); }
    });
    $(".pl-x", dlg).focus();
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dlg && $("#viewer").hidden) close(); });
  window.addEventListener("hashchange", close);

  /* ---------- What's new ---------- */
  function fmt(d) { var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || ""); return m ? +m[3] + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+m[2] - 1] : ""; }
  function fresh(d) { var t = Date.parse(d); return t && Date.now() - t < 14 * 864e5; }
  function news() {
    var N = S.whatsNew || [], host = $(".dx-find") || $('[data-page="home"] .section'); if (!N.length || !host || $(".wn")) return;
    var n = N[0], el = document.createElement("div"); el.className = "wn wrap";
    el.innerHTML = '<span class="wn-tag">' + (fresh(n.date) ? "New" : "Latest") + '</span><span class="wn-text"><b>' + esc(fmt(n.date)) + "</b> " + esc(n.text) + "</span>" +
      (N.length > 1 ? '<button type="button" class="wn-all">All updates</button>' : "");
    host.after(el);
    var all = $(".wn-all", el); if (all) all.addEventListener("click", function () {
      var d = document.createElement("div"); d.className = "pl-dlg wn-dlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "What's new");
      d.innerHTML = '<div class="pl-box sh-box"><button type="button" class="pl-x" aria-label="Close">×</button><p class="pl-kicker">Teacher\'s Compass</p><h2>What\'s new</h2><ul class="wn-list">' +
        N.map(function (x) { return "<li><i>" + esc(fmt(x.date)) + "</i><span>" + (fresh(x.date) ? '<em class="wn-tag">New</em> ' : "") + esc(x.text) + (x.link ? ' <a href="' + esc(x.link) + '">Open</a>' : "") + "</span></li>"; }).join("") + "</ul></div>";
      document.body.appendChild(d);
      var shut = function () { d.remove(); document.removeEventListener("keydown", key); }, key = function (e) { if (e.key === "Escape") shut(); };
      d.addEventListener("click", function (e) { if (e.target === d || e.target.closest(".pl-x") || e.target.closest("a")) shut(); }); document.addEventListener("keydown", key);
      $(".pl-x", d).focus();
    });
  }

  function start() {
    var sb = $("#searchBtn");
    if (sb && !$(".sh-btn")) {
      var b = document.createElement("button"); b.type = "button"; b.className = "sh-btn"; b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-label", "My shelf: saved files");
      b.innerHTML = HEART + "<i hidden></i>"; sb.after(b); b.addEventListener("click", open);
      var nav = $("#nav"); if (nav) { var a = document.createElement("a"); a.href = "#"; a.className = "sh-nav"; a.innerHTML = "My shelf <i hidden></i>"; nav.insertBefore(a, nav.firstChild); a.addEventListener("click", function (e) { e.preventDefault(); open(); }); }
      document.documentElement.classList.add("sh-on");
    }
    news(); mark();
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "complete") setTimeout(start, 0); else window.addEventListener("load", function () { setTimeout(start, 0); });
})();
