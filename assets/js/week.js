/* My week (styles: assets/css/designs/29-week.css; dates and units: week-data.js, from the annual plannings).
   The teacher ticks their textbooks once; the window then shows where each class is this week in the annual planning,
   with a way straight into that unit. Kept on this device only (localStorage tc-week); nothing is sent anywhere.
   Opens from "Teacher tools" in the menu and from any [data-my-week] element. It adds no block to any page. */
(function () {
  "use strict";
  var TC = window.TC, W = window.TC_WEEKS;
  if (!TC || !W) return;
  var $ = function (s, r) { return (r || document).querySelector(s); }, esc = TC.esc;
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAY = 864e5, mondays = W.weeks.map(function (d) { var p = d.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); });
  function load() { try { var v = JSON.parse(localStorage.getItem("tc-week")) || {}; return { books: v.books || [], back: v.back || {} }; } catch (e) { return { books: [], back: {} }; } }
  function save(v) { try { localStorage.setItem("tc-week", JSON.stringify(v)); } catch (e) {} }
  var LEVEL = { "Common Core": "Common Core", "1BAC": "1st Bac", "2BAC": "2nd Bac", "1AC": "Middle school, 1st year", "2AC": "Middle school, 2nd year", "3AC": "Middle school, 3rd year" };
  var books = (TC.books || []).filter(function (b) { return W.books[b.name]; });
  function book(name) { return books.filter(function (b) { return b.name === name; })[0]; }

  /* the teaching week for a day: its number (1 to 33), and the break if that day falls in one */
  function weekOf(t) {
    var n = 0; mondays.forEach(function (m, i) { if (t >= m) n = i + 1; });
    if (!n) return { n: 1, before: true };
    if (t >= mondays[n - 1] + 7 * DAY) return n === mondays.length ? { n: n, after: true } : { n: n + 1, rest: W.breaks[n] || ["No classes", ""] };
    return { n: n };
  }
  function span(n) {
    var a = new Date(mondays[n - 1]), b = new Date(mondays[n - 1] + 5 * DAY);
    return a.getDate() + (a.getMonth() === b.getMonth() ? "" : " " + MON[a.getMonth()]) + " to " + b.getDate() + " " + MON[b.getMonth()];
  }
  function block(name, n) { return (W.books[name] || []).filter(function (b) { return n >= b.w[0] && n <= b.w[1]; }).pop(); }

  function merge(rows) { var out = [], at = {}; rows.forEach(function (r) { if (r[0] && at[r[0]]) at[r[0]][1] += "; " + r[1]; else { var c = [r[0], r[1]]; if (r[0]) at[r[0]] = c; out.push(c); } }); return out; }
  var dlg, shown = 0, picking = false;
  function close() { if (!dlg) return; var d = dlg; dlg = null; d.classList.add("pl-out"); setTimeout(function () { d.remove(); }, 150); document.documentElement.classList.remove("pl-lock"); }

  function pickHtml(v) {
    var groups = {}; books.forEach(function (b) { var g = b.stage === "Middle School" ? "Middle school" : LEVEL[b.level] || b.level; (groups[g] = groups[g] || []).push(b); });
    return '<p class="pl-kicker">Kept on this device</p><h2>My week</h2><p class="wk-lead">Which textbooks do you teach this year? Tick them once. The site then shows where each class is this week in the annual planning.</p>' +
      Object.keys(groups).map(function (g) {
        return '<div class="wk-group"><span>' + esc(g) + "</span>" + groups[g].map(function (b) {
          return '<button type="button" class="chip wk-book" data-b="' + esc(b.name) + '" aria-pressed="' + (v.books.indexOf(b.name) !== -1) + '">' + esc(b.name) + "</button>"; }).join("") + "</div>";
      }).join("") + '<p class="wk-acts"><button type="button" class="wk-main" data-done="1"' + (v.books.length ? "" : " disabled") + ">Show my week</button></p>";
  }
  function rowHtml(name, n, v) {
    var b = book(name), back = Math.min(v.back[name] || 0, n - 1), bl = block(name, n - back), lvl = LEVEL[b.level] || b.level;
    var head = '<div class="wk-row" style="--bk:' + esc(b.color || "#7A1E2B") + '"><div class="wk-class"><b>' + esc(name) + "</b><span>" + esc(lvl) + "</span></div><div class=\"wk-now\">";
    if (!bl) return head + "<p>No planning for this week.</p></div></div>";
    var wk = n - back, of = bl.w[1] - bl.w[0] + 1, pos = wk - bl.w[0] + 1;
    var title = bl.k === "unit" ? "Unit " + bl.n + " · " + bl.t : bl.t;
    var last = wk === bl.w[1] && bl.test;
    return head + "<h3>" + esc(title) + "</h3><p class=\"wk-pos\">" + (of > 1 ? "Week " + pos + " of " + of + " in this " + (bl.k === "unit" ? "unit" : "part") : "One week") +
      (last ? ' · <b class="wk-test">' + esc(bl.test) + " this week</b>" : bl.test && bl.k === "unit" ? " · " + esc(bl.test) + " at the end" : "") + "</p>" +
      (bl.rows.length ? "<details><summary>What the planning covers here</summary><dl>" + merge(bl.rows).map(function (r) { return "<div><dt>" + esc(r[0] || "Also") + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></details>" : "") +
      '<p class="wk-back">' + (back ? "Moved " + back + (back === 1 ? " week" : " weeks") + ' back · <button type="button" data-back="0" data-b="' + esc(name) + '">back to the planning</button> · ' : "Behind schedule? ") +
      (n - back > 1 && back < 6 ? '<button type="button" data-back="' + (back + 1) + '" data-b="' + esc(name) + '">' + (back ? "one more week back" : "Move this class one week back") + "</button>" : "") + "</p></div>" +
      '<div class="wk-go"><button type="button" class="wk-open" data-open="' + esc(name) + '" data-unit="' + (bl.k === "unit" ? bl.n : "") + '">' + (bl.k === "unit" ? "Open the unit" : "Open the textbook") + "</button></div></div>";
  }
  function weekHtml(v) {
    var now = weekOf(Date.now()), n = Math.min(Math.max(1, now.n + shown), mondays.length), here = n === now.n;
    var note = here && now.rest ? "<b>" + esc(now.rest[0]) + (now.rest[1] ? ", " + esc(now.rest[1]) : "") + ".</b> Classes start again with the week below."
      : here && now.before ? "The school year starts with the week below." : here && now.after ? "The school year is over. This was its last week." : "";
    return '<p class="pl-kicker">' + (here && !now.rest && !now.before && !now.after ? "This week" : shown < 0 ? "Earlier" : here ? "Coming up" : "Later") + '<span class="wk-yr"> · annual planning ' + esc(W.year) + "</span>" + "</p>" +
      "<h2>My week · " + esc(span(n)) + '</h2><p class="wk-lead">Week ' + n + " of " + mondays.length + " in the annual planning." + (note ? " " + note : "") + "</p>" +
      '<div class="wk-rows">' + v.books.map(function (name) { return book(name) ? rowHtml(name, n, v) : ""; }).join("") + "</div>" +
      '<p class="wk-acts"><button type="button" data-step="-1"' + (n === 1 ? " disabled" : "") + ">‹ Week before</button>" + (shown ? '<button type="button" data-step="0">This week</button>' : "") +
      '<button type="button" data-step="1"' + (n === mondays.length ? " disabled" : "") + ">Week after ›</button>" +
      '<button type="button" data-print="1">Print</button><button type="button" class="wk-link" data-change="1">Change my textbooks</button></p>' +
      '<p class="pl-help">The weeks follow the site\'s <a href="#home" data-planning-list="1">annual plannings</a>. Your textbooks are remembered in this browser only.</p>';
  }
  function draw() {
    var v = load(); if (!v.books.length) picking = true;
    $(".wk-body", dlg).innerHTML = picking ? pickHtml(v) : weekHtml(v);
  }
  function open() {
    if (dlg) return;
    shown = 0; picking = false;
    dlg = document.createElement("div"); dlg.className = "pl-dlg wk-dlg"; dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true"); dlg.setAttribute("aria-label", "My week");
    dlg.innerHTML = '<div class="pl-box wk-box"><button type="button" class="pl-x" aria-label="Close">×</button><div class="wk-body"></div></div>';
    document.body.appendChild(dlg); document.documentElement.classList.add("pl-lock"); draw();
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest(".pl-x")) return close();
      var t = e.target.closest("button, a"); if (!t) return;
      var v = load(), b = t.getAttribute("data-b");
      if (t.classList.contains("wk-book")) { var i = v.books.indexOf(b); if (i === -1) v.books.push(b); else v.books.splice(i, 1); v.books = books.map(function (x) { return x.name; }).filter(function (x) { return v.books.indexOf(x) !== -1; }); save(v); return draw(); }
      if (t.hasAttribute("data-done")) { picking = false; return draw(); }
      if (t.hasAttribute("data-change")) { picking = true; return draw(); }
      if (t.hasAttribute("data-step")) { var s = +t.getAttribute("data-step"); shown = s ? shown + s : 0; return draw(); }
      if (t.hasAttribute("data-back")) { v.back[b] = +t.getAttribute("data-back"); if (!v.back[b]) delete v.back[b]; save(v); return draw(); }
      if (t.hasAttribute("data-print")) { document.documentElement.classList.add("wk-print"); window.print(); return; }
      if (t.hasAttribute("data-planning-list")) return close();
      if (t.hasAttribute("data-open")) {
        var bk = book(t.getAttribute("data-open")), u = t.getAttribute("data-unit"); close();
        if (window.TC_goUnit) window.TC_goUnit(bk.stage, bk.name, u || null); else TC.openBook(bk.stage, bk.name);
      }
    });
    $(".pl-x", dlg).focus();
  }
  window.addEventListener("afterprint", function () { document.documentElement.classList.remove("wk-print"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dlg) close(); });
  window.addEventListener("hashchange", close);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-my-week]"); if (!a) return;
    e.preventDefault();
    var nav = $("#nav"), mb = $("#menuBtn"); if (nav) nav.classList.remove("open"); if (mb) mb.setAttribute("aria-expanded", "false");
    open();
  });
  window.TC_openWeek = open;
})();
