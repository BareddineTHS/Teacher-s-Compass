/* Schools by region, لائحة المؤسسات حسب الجهات in English and Arabic face to face (styles: assets/css/designs/30-schools.css,
   shared parts: two-languages.js).
   One data file per region in assets/js/schools/, loaded only when the region is opened. To add a region: build its file
   (site_data.py) and give it a "file" below. */
(function () {
  "use strict";
  var TC = window.TC, BI = window.TC_BI, root = document.getElementById("schoolsBox");
  if (!TC || !BI || !root) return;
  var esc = TC.esc, PER = 30;
  var REGIONS = [
    ["Casablanca-Settat", "الدار البيضاء - سطات", 16, 1944, "casablanca-settat"], ["Fès-Meknès", "فاس - مكناس", 9, 1549, "fes-meknes"], ["Marrakech-Safi", "مراكش - آسفي", 8, 1654, "marrakech-safi"],
    ["Tanger-Tétouan-Al Hoceima", "طنجة - تطوان - الحسيمة", 8, 1324, "tanger-tetouan-al-hoceima"], ["Rabat-Salé-Kénitra", "الرباط - سلا - القنيطرة", 7, 1343, "rabat-sale-kenitra"], ["Souss-Massa", "سوس - ماسة", 6, 1040, "souss-massa"],
    ["Oriental", "الشرق", 8, 950, "oriental"], ["Béni Mellal-Khénifra", "بني ملال - خنيفرة", 5, 871, "beni-mellal-khenifra"], ["Drâa-Tafilalet", "درعة - تافيلالت", 5, 861, "draa-tafilalet"],
    ["Guelmim-Oued Noun", "كلميم - واد نون", 4, 277, "guelmim-oued-noun"], ["Laâyoune-Sakia El Hamra", "العيون - الساقية الحمراء", 4, 157, "laayoune-sakia-el-hamra"], ["Dakhla-Oued Ed-Dahab", "الداخلة - وادي الذهب", 2, 47, "dakhla-oued-ed-dahab"]];
  var LEVELS = [["Primary", "ابتدائي", "book", "Primary School", "المؤسسات الابتدائية"], ["Middle", "إعدادي", "abc", "Middle School", "الثانويات الإعدادية"], ["High", "تأهيلي", "cap", "High School", "الثانويات التأهيلية"]];
  var st = null;
  var num = function (n) { return n.toLocaleString("en"); };
  /* typed letters match whatever the spelling: أ إ آ = ا, ة = ه, ى = ي, accents and "-" ignored */
  function plain(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[-_.،,()\/]/g, " ").replace(/\s+/g, " ").trim();
  }
  function crumbs() { if (TC.setCrumbs) TC.setCrumbs("schools", st ? [st.r[0]] : []); }

  function regions() {
    st = null; crumbs();
    root.innerHTML = BI.bar() + BI.head("Choose your region", "اختر جهتك") + '<div class="sr-regions">' + REGIONS.map(function (r, i) { return [r, i]; }).sort(function (a, b) { return (b[0][4] ? 1 : 0) - (a[0][4] ? 1 : 0); }).map(function (x) {
      var r = x[0], i = x[1], t = BI.icon("pin") + BI.pair("<b>" + esc(r[0]) + "</b><small>" + r[2] + " directorates<br>" + num(r[3]) + " schools" + (r[4] ? "" : " · soon") + "</small>", '<b class="ar">' + esc(r[1]) + "</b><small>" + (r[2] === 2 ? "مديريتان" : r[2] + (r[2] < 11 ? " مديريات" : " مديرية")) + "<br>" + num(r[3]) + " مؤسسة" + (r[4] ? "" : " · قريبا") + "</small>", "", "span");
      return r[4] ? '<button type="button" class="sr-region sr-on" data-region="' + i + '">' + t + "</button>" : '<div class="sr-region sr-wait">' + t + "</div>";
    }).join("") + "</div>" + foot();
    BI.paint(); BI.rise(root, ".sr-region");
  }
  function foot() { return BI.pair('Public schools only. Something wrong or missing? <a href="#contact">Tell me</a> and I will correct it. Schools open in Google Maps; some places and the commune areas: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, Overture Maps.', 'المؤسسات العمومية فقط. لاحظت خطأ أو نقصا؟ <a href="#contact">أخبرني</a> لأصححه. تفتح المؤسسات في Google Maps، وبعض المواقع وحدود الجماعات: مساهمو OpenStreetMap.', "sr-note"); }

  /* a region opens on its directorate with the most schools (Fès-Meknès: Taounate, the one with photos) */
  function biggest(d) {
    var n = {}, best = 0, t = d.dirs.map(function (x) { return x[1]; }).indexOf("Taounate");
    if (t >= 0) return t;
    d.rows.forEach(function (x) { n[x[1]] = (n[x[1]] || 0) + 1; if (n[x[1]] > (n[best] || 0)) best = x[1]; });
    return best;
  }
  function open(i) {
    var r = REGIONS[i], go = function () {
      var d = window.TC_SCHOOLS[r[4]];
      st = { r: r, d: d, level: 2, dir: biggest(d), com: "", q: "", page: 1 };
      crumbs(); frame(); list(false, true);
    };
    if (window.TC_SCHOOLS && window.TC_SCHOOLS[r[4]]) return go();
    root.innerHTML = '<p class="sr-note">Opening the list… <span class="ar">جار فتح اللائحة</span></p>';
    var s = document.createElement("script"); s.src = "assets/js/schools/" + r[4] + ".js";
    s.onload = go; s.onerror = function () { root.innerHTML = '<p class="sr-note">The list did not load. Check your connection, then <button type="button" class="sr-link" data-back="1">try again</button>.</p>'; };
    document.head.appendChild(s);
  }
  function pool(skipLevel) {
    var words = plain(st.q).split(" ").filter(Boolean), D = st.d;
    return D.rows.filter(function (x) {
      if (!skipLevel && x[0] !== st.level) return false;
      if (words.length) { var t = plain(x[3] + " " + D.com[x[2]][0] + " " + D.com[x[2]][1] + " " + ((x[5] && (x[5].e || "") + " " + (x[5].a || "")) || "") + " " + x[4] + " " + D.dirs[x[1]].join(" ")); return words.every(function (w) { return t.indexOf(w) !== -1; }); }
      return x[1] === st.dir && (st.com === "" || x[2] === +st.com);
    });
  }
  function frame() {
    var D = st.d;
    var lab = function (en, ar) { return '<span class="sr-lab"><span class="bi-en">' + en + '</span><span class="bi-ar ar" lang="ar">' + ar + "</span></span>"; };
    root.innerHTML = BI.bar() + '<div class="sr-top"><button type="button" class="sr-link" data-back="1"><span class="bi-en">← All regions</span><span class="bi-ar ar" lang="ar">كل الجهات</span></button></div>' +
      BI.head(esc(st.r[0]), esc(st.r[1])) +
      '<div class="sr-levels" role="group" aria-label="Level"></div>' +
      '<div class="sr-tools"><label class="field field-search">' + lab("Search the whole region", "ابحث في الجهة كلها") + '<input type="search" id="srQ" dir="auto" autocomplete="off" placeholder="Ibn Sina, بوعروس…"></label>' +
      '<label class="field">' + lab("Directorate", "المديرية الإقليمية") + '<select id="srDir">' + D.dirs.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return a[0][1] < b[0][1] ? -1 : 1; }).map(function (p) { return '<option value="' + p[1] + '"' + (p[1] === st.dir ? " selected" : "") + ">" + esc(p[0][1] + " · " + p[0][0]) + "</option>"; }).join("") + "</select></label>" +
      '<label class="field">' + lab("Commune", "الجماعة") + '<select id="srCom"></select></label></div>' +
      '<div class="sr-count" id="srCount" aria-live="polite"></div><div class="sr-list"></div><div class="sr-pager"></div>' + foot();
    communes();
  }
  function communes() {
    var seen = {}, D = st.d;
    D.rows.forEach(function (x) { if (x[1] === st.dir) seen[x[2]] = (seen[x[2]] || 0) + 1; });
    document.getElementById("srCom").innerHTML = '<option value="">All communes · كل الجماعات</option>' + Object.keys(seen).sort(function (a, b) { return D.com[a][0].localeCompare(D.com[b][0], "ar"); }).map(function (k) { return '<option value="' + k + '">' + esc((D.com[k][1] ? D.com[k][1] + " · " : "") + D.com[k][0]) + "</option>"; }).join("");
  }
  function card(x) {
    var D = st.d, e = x[5] || {}, C = D.com[x[2]], com = C[0], comL = C[1], dir = D.dirs[x[1]], L = LEVELS[x[0]];
    /* a confirmed place opens the school itself, anything else opens the map on its commune */
    var sure = e.m || e.i || e.g, go = e.m ? "https://www.google.com/maps?cid=" + e.m : e.i ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x[3] + " " + com) + "&query_place_id=" + e.i : e.g ? "https://www.google.com/maps/search/?api=1&query=" + e.g.join("%2C") : C[2] ? "https://www.google.com/maps/@?api=1&map_action=map&center=" + C[2] + "%2C" + C[3] + "&zoom=" + (C[4] ? 14 : 13) : "";
    var show = !e.h && plain(x[4]) !== plain(com) && plain(x[4]) !== plain("جماعة " + com);
    var two = function (en, ar) { return '<span class="bi-en">' + en + '</span><span class="bi-ar ar" lang="ar">' + ar + "</span>"; };
    return '<li class="sr-card bi-frame lv' + x[0] + '"><div class="sr-pic">' + (e.p ? '<img src="' + esc(e.p) + '" alt="" loading="lazy">' : '<span class="sr-name"><b class="ar" lang="ar">' + esc(com) + "</b>" + (comL ? "<small>" + esc(comL) + "</small>" : "") + "</span>") + '<i class="bi-en">' + L[0] + '</i><i class="bi-ar ar" lang="ar">' + L[1] + "</i></div>" +
      BI.pair('<b class="bi-t">' + esc(e.e ? e.e + " " + L[3] : L[3]) + "</b><span>" + (comL ? esc(comL) + (C[4] ? " district, " : " commune, ") : "") + esc(dir[1]) + "</span>" + (show && e.a ? "<span><em>Address:</em> " + esc(e.a) + "</span>" : ""),
        '<b class="bi-t">' + esc(x[3]) + "</b><span>" + (C[4] ? "مقاطعة " : "جماعة ") + esc(com) + "، " + esc(dir[0]) + "</span>" + (show ? "<span><em>العنوان:</em> " + esc(x[4]) + (e.q ? " (غير مكتمل في اللائحة)" : "") + "</span>" : ""), "sr-txt") +
      (go || e.f ? '<div class="sr-go">' + (go ? '<a class="sr-map' + (sure ? "" : " sr-soft") + '" href="' + go + '" target="_blank" rel="noopener">' + BI.icon("pin") + (sure ? two("Google Maps", "الخريطة") : C[4] ? two("District on Maps", "خريطة المقاطعة") : two("Commune on Maps", "خريطة الجماعة")) + "</a>" : "") + (e.f ? '<a class="sr-fb" href="' + esc(e.f) + '" target="_blank" rel="noopener">' + BI.icon("fb") + two("Facebook", "فيسبوك") + "</a>" : "") + "</div>" : "") +
      (go && !sure ? BI.pair("Exact place not confirmed yet.", "الموقع الدقيق غير مؤكد بعد.", "sr-why") : "") + "</li>";
  }
  /* pictures first, then the schools whose place is confirmed */
  function first(e) { return e ? (e.p ? 2 : 0) + (e.m || e.i || e.g ? 1 : 0) : 0; }
  function list(keep, move) {
    var all = pool(true), n = [0, 0, 0]; all.forEach(function (x) { n[x[0]]++; });
    if (st.q && !n[st.level]) { var k = n.indexOf(Math.max.apply(null, n)); if (n[k]) st.level = k; }
    var lv = root.querySelector(".sr-levels");
    if (!lv.firstChild) lv.innerHTML = LEVELS.map(function (l, i) { return '<button type="button" class="lv' + i + '" data-level="' + i + '"><span class="sr-ic">' + BI.icon(l[2]) + '</span><span class="sr-lv"><b class="bi-en">' + l[0] + '</b><b class="bi-ar ar" lang="ar">' + l[1] + "</b></span><small></small></button>"; }).join("");
    [].forEach.call(lv.children, function (b, i) { b.setAttribute("aria-pressed", i === st.level); b.lastChild.textContent = num(n[i]); });
    var rows = all.filter(function (x) { return x[0] === st.level; }), pages = Math.max(1, Math.ceil(rows.length / PER)), L = LEVELS[st.level], D = st.d;
    st.page = Math.min(st.page, pages);
    rows = rows.slice().sort(function (a, b) { return first(b[5]) - first(a[5]); });
    var q = '"' + esc(st.q) + '"', c = st.com !== "";
    var where = st.q ? "for " + q + " in " + esc(st.r[0]) : "in " + (c ? esc(D.com[st.com][1] || D.dirs[st.dir][1]) : esc(D.dirs[st.dir][1]));
    var wAr = st.q ? "نتائج البحث عن " + q + " في جهة " + esc(st.r[1]) : (c ? (D.com[st.com][4] ? "مقاطعة " : "جماعة ") + esc(D.com[st.com][0]) : "مديرية " + esc(D.dirs[st.dir][0]));
    document.getElementById("srCount").innerHTML = rows.length ? BI.pair("<b>" + num(rows.length) + "</b> " + L[3].toLowerCase() + (rows.length === 1 ? " " : "s ") + where + (pages > 1 ? " · page " + st.page + " of " + pages : ""), L[4] + "، " + wAr + ": <b>" + num(rows.length) + "</b>" + (pages > 1 ? " · الصفحة " + st.page + " من " + pages : "")) : BI.pair("No school found " + where + ". Try another spelling or a shorter word.", "لا توجد أي مؤسسة. جرب كتابة أخرى أو كلمة أقصر.");
    var box = root.querySelector(".sr-list");
    var put = function () {
      box.innerHTML = '<ul class="sr-cards' + (move ? " sr-come" : "") + '">' + rows.slice((st.page - 1) * PER, st.page * PER).map(card).join("") + "</ul>";
      if (!move) return; [].forEach.call(box.querySelectorAll(".sr-card"), function (x, i) { if (i < 8) x.style.animationDelay = i * 45 + "ms"; else x.style.animation = "none"; });
      BI.rise(box, ".sr-card:nth-child(n+9)");
    };
    /* the old cards leave, the new ones come in; typing in the search box changes the list at once */
    if (st.wait) clearTimeout(st.wait);
    if (move && !BI.calm && box.firstChild) { box.classList.add("sr-leave"); st.wait = setTimeout(function () { box.classList.remove("sr-leave"); put(); }, 150); } else { box.classList.remove("sr-leave"); put(); }
    root.querySelector(".sr-pager").innerHTML = pages > 1 ? '<button type="button" data-p="' + (st.page - 1) + '"' + (st.page === 1 ? " disabled" : "") + ' aria-label="Previous page"><span class="bi-en">← Previous</span><span class="bi-ar ar" lang="ar">السابق</span></button><span>' + st.page + " / " + pages + '</span><button type="button" data-p="' + (st.page + 1) + '"' + (st.page === pages ? " disabled" : "") + ' aria-label="Next page"><span class="bi-ar ar" lang="ar">التالي</span><span class="bi-en">Next →</span></button>' : "";
    BI.paint();
    if (keep) root.querySelector(".sr-count").scrollIntoView({ block: "start", behavior: BI.calm ? "auto" : "smooth" });
  }
  root.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.region) { open(+b.dataset.region); window.scrollTo(0, 0); }
    else if (b.dataset.back) regions();
    else if (b.dataset.level) { st.level = +b.dataset.level; st.page = 1; list(false, true); }
    else if (b.dataset.p) { st.page = +b.dataset.p; list(true, true); }
  });
  root.addEventListener("input", function (e) { if (e.target.id === "srQ") { st.q = e.target.value.trim(); st.page = 1; list(); } });
  root.addEventListener("change", function (e) {
    if (e.target.id === "srDir") { st.dir = +e.target.value; st.com = ""; communes(); } else if (e.target.id === "srCom") st.com = e.target.value; else return;
    st.q = ""; document.getElementById("srQ").value = ""; st.page = 1; list(false, true);
  });
  root.className += " bi";
  regions();
})();
