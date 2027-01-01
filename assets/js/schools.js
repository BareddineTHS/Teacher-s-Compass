/* Schools by region, لائحة المؤسسات حسب الجهات (styles: assets/css/designs/30-schools.css).
   One data file per region in assets/js/schools/, loaded only when the region is opened. To add a region: build its file
   (site_data.py) and give it a "file" below. */
(function () {
  "use strict";
  var TC = window.TC, root = document.getElementById("schoolsBox");
  if (!TC || !root) return;
  var esc = TC.esc, PER = 30;
  var REGIONS = [
    ["Casablanca-Settat", "الدار البيضاء - سطات", 16, 1944], ["Fès-Meknès", "فاس - مكناس", 9, 1549, "fes-meknes"], ["Marrakech-Safi", "مراكش - آسفي", 8, 1654],
    ["Tanger-Tétouan-Al Hoceima", "طنجة - تطوان - الحسيمة", 8, 1324], ["Rabat-Salé-Kénitra", "الرباط - سلا - القنيطرة", 7, 1343], ["Souss-Massa", "سوس - ماسة", 6, 1040],
    ["Oriental", "الشرق", 8, 950], ["Béni Mellal-Khénifra", "بني ملال - خنيفرة", 5, 871], ["Drâa-Tafilalet", "درعة - تافيلالت", 5, 861],
    ["Guelmim-Oued Noun", "كلميم - واد نون", 4, 277], ["Laâyoune-Sakia El Hamra", "العيون - الساقية الحمراء", 4, 157], ["Dakhla-Oued Ed-Dahab", "الداخلة - وادي الذهب", 2, 47]];
  var LEVELS = [["Primary", "ابتدائي"], ["Middle", "إعدادي"], ["High", "تأهيلي"]];
  var st = null;
  var num = function (n) { return n.toLocaleString("en"); };
  /* typed letters match whatever the spelling: أ إ آ = ا, ة = ه, ى = ي, accents and "-" ignored */
  function plain(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[-_.،,()\/]/g, " ").replace(/\s+/g, " ").trim();
  }
  function crumbs() { if (TC.setCrumbs) TC.setCrumbs("schools", st ? [st.r[0]] : []); }

  function regions() {
    st = null; crumbs();
    root.innerHTML = '<div class="sr-regions">' + REGIONS.map(function (r, i) {
      var t = "<b>" + esc(r[0]) + '</b><span class="ar" lang="ar">' + esc(r[1]) + "</span><small>" + r[2] + " directorates · " + num(r[3]) + " schools" + (r[4] ? "" : " · soon") + "</small>";
      return r[4] ? '<button type="button" class="sr-region" data-region="' + i + '">' + t + "</button>" : '<div class="sr-region sr-wait">' + t + "</div>";
    }).join("") + "</div>" + foot();
  }
  function foot() { return '<p class="sr-note">Public schools only. Something wrong or missing? <a href="#contact">Tell me</a> and I will correct it.</p>'; }

  function open(i) {
    var r = REGIONS[i], go = function () {
      var d = window.TC_SCHOOLS[r[4]];
      st = { r: r, d: d, level: 2, dir: d.dirs.map(function (x) { return x[1]; }).indexOf("Taounate"), com: "", q: "", page: 1 };
      crumbs(); frame(); list();
    };
    if (window.TC_SCHOOLS && window.TC_SCHOOLS[r[4]]) return go();
    root.innerHTML = '<p class="sr-note">Opening the list…</p>';
    var s = document.createElement("script"); s.src = "assets/js/schools/" + r[4] + ".js";
    s.onload = go; s.onerror = function () { root.innerHTML = '<p class="sr-note">The list did not load. Check your connection, then <button type="button" class="sr-link" data-back="1">try again</button>.</p>'; };
    document.head.appendChild(s);
  }
  function pool(skipLevel) {
    var words = plain(st.q).split(" ").filter(Boolean), D = st.d;
    return D.rows.filter(function (x) {
      if (!skipLevel && x[0] !== st.level) return false;
      if (words.length) { var t = plain(x[3] + " " + D.com[x[2]] + " " + x[4] + " " + D.dirs[x[1]].join(" ")); return words.every(function (w) { return t.indexOf(w) !== -1; }); }
      return x[1] === st.dir && (st.com === "" || x[2] === +st.com);
    });
  }
  function frame() {
    var D = st.d;
    root.innerHTML = '<p class="sr-top"><button type="button" class="sr-link" data-back="1">← All regions</button></p>' +
      '<h2 class="sr-h">' + esc(st.r[0]) + ' <span class="ar" lang="ar">' + esc(st.r[1]) + "</span></h2>" +
      '<div class="sr-tools"><label class="field field-search"><span>Search the whole region</span><input type="search" id="srQ" dir="auto" autocomplete="off" placeholder="School or commune, e.g. بوعروس"></label>' +
      '<label class="field"><span>Directorate</span><select id="srDir">' + D.dirs.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return a[0][1] < b[0][1] ? -1 : 1; }).map(function (p) { return '<option value="' + p[1] + '"' + (p[1] === st.dir ? " selected" : "") + ">" + esc(p[0][1] + " · " + p[0][0]) + "</option>"; }).join("") + "</select></label>" +
      '<label class="field"><span>Commune</span><select id="srCom"></select></label></div>' +
      '<div class="sr-levels" role="group" aria-label="Level"></div><p class="result-count" id="srCount" aria-live="polite"></p><div class="sr-list"></div><div class="sr-pager"></div><p class="sr-note sr-unmapped" hidden>No map button here yet: a link is added only once the place on Google Maps has been checked.</p>' + foot();
    communes();
  }
  function communes() {
    var seen = {}, D = st.d;
    D.rows.forEach(function (x) { if (x[1] === st.dir) seen[x[2]] = (seen[x[2]] || 0) + 1; });
    document.getElementById("srCom").innerHTML = '<option value="">All communes</option>' + Object.keys(seen).sort(function (a, b) { return D.com[a].localeCompare(D.com[b], "ar"); }).map(function (k) { return '<option value="' + k + '">' + esc(D.com[k]) + "</option>"; }).join("");
  }
  function card(x) {
    var D = st.d, e = x[5] || {}, com = D.com[x[2]], dir = D.dirs[x[1]], L = LEVELS[x[0]];
    var go = e.m ? "https://www.google.com/maps?cid=" + e.m : e.k ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("جماعة " + e.k + " إقليم " + dir[0]) : "";
    return '<li class="sr-card lv' + x[0] + '"><div class="sr-pic">' + (e.p ? '<img src="' + esc(e.p) + '" alt="" loading="lazy">' : '<span class="ar" lang="ar">' + esc(com) + "</span>") + '<i class="ar" lang="ar">' + L[1] + "</i></div>" +
      '<div class="sr-txt" lang="ar" dir="rtl"><h3 class="ar">' + esc(x[3]) + '</h3><p class="ar">جماعة ' + esc(com) + "، " + esc(dir[0]) + "</p>" +
      (plain(x[4]) !== plain(com) && plain(x[4]) !== plain("جماعة " + com) ? '<p class="ar sr-ad"><span>العنوان:</span> ' + esc(x[4]) + (e.q ? ' <em>(غير مكتمل في اللائحة)</em>' : "") + "</p>" : "") + "</div>" +
      (go || e.f ? '<div class="sr-go">' + (go ? '<a class="sr-map' + (e.m ? "" : " sr-soft") + '" href="' + go + '" target="_blank" rel="noopener">' + (e.m ? "Google Maps" : "Commune on Maps") + "</a>" : "") + (e.f ? '<a class="sr-fb" href="' + esc(e.f) + '" target="_blank" rel="noopener">Facebook page</a>' : "") + "</div>" : "") +
      (e.k ? '<p class="sr-why">I could not find this school itself on Google Maps, so the link opens its commune.</p>' : "") + "</li>";
  }
  function list(keep) {
    var all = pool(true), n = [0, 0, 0]; all.forEach(function (x) { n[x[0]]++; });
    if (st.q && !n[st.level]) { var k = n.indexOf(Math.max.apply(null, n)); if (n[k]) st.level = k; }
    root.querySelector(".sr-levels").innerHTML = LEVELS.map(function (l, i) { return '<button type="button" data-level="' + i + '" aria-pressed="' + (i === st.level) + '"><b>' + l[0] + '</b><span class="ar" lang="ar">' + l[1] + "</span><small>" + num(n[i]) + "</small></button>"; }).join("");
    var rows = all.filter(function (x) { return x[0] === st.level; }), pages = Math.max(1, Math.ceil(rows.length / PER));
    st.page = Math.min(st.page, pages);
    rows = rows.slice().sort(function (a, b) { return (b[5] && b[5].p ? 1 : 0) - (a[5] && a[5].p ? 1 : 0); });
    var where = st.q ? 'for "' + esc(st.q) + '" in ' + esc(st.r[0]) : "in " + (st.com === "" ? esc(st.d.dirs[st.dir][1]) : '<span class="ar">' + esc(st.d.com[st.com]) + "</span>");
    document.getElementById("srCount").innerHTML = rows.length ? "<b>" + num(rows.length) + "</b> " + LEVELS[st.level][0].toLowerCase() + (rows.length === 1 ? " school " : " schools ") + where + (pages > 1 ? " · page " + st.page + " of " + pages : "") : "No school found " + where + ". Try another spelling or a shorter word.";
    root.querySelector(".sr-list").innerHTML = '<ul class="sr-cards">' + rows.slice((st.page - 1) * PER, st.page * PER).map(card).join("") + "</ul>";
    root.querySelector(".sr-pager").innerHTML = pages > 1 ? '<button type="button" data-p="' + (st.page - 1) + '"' + (st.page === 1 ? " disabled" : "") + ">Previous</button><span>" + st.page + " / " + pages + '</span><button type="button" data-p="' + (st.page + 1) + '"' + (st.page === pages ? " disabled" : "") + ">Next</button>" : "";
    root.querySelector(".sr-unmapped").hidden = !rows.length || rows.some(function (x) { return x[5] && (x[5].m || x[5].k); });
    if (keep) root.querySelector(".sr-levels").scrollIntoView({ block: "start" });
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.region) { open(+b.dataset.region); window.scrollTo(0, 0); }
    else if (b.dataset.back) regions();
    else if (b.dataset.level) { st.level = +b.dataset.level; st.page = 1; list(); }
    else if (b.dataset.p) { st.page = +b.dataset.p; list(true); }
  });
  root.addEventListener("input", function (e) { if (e.target.id === "srQ") { st.q = e.target.value.trim(); st.page = 1; list(); } });
  root.addEventListener("change", function (e) {
    if (e.target.id === "srDir") { st.dir = +e.target.value; st.com = ""; communes(); } else if (e.target.id === "srCom") st.com = e.target.value; else return;
    st.q = ""; document.getElementById("srQ").value = ""; st.page = 1; list();
  });
  regions();
})();
