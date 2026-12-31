/* Teacher's Compass, "Refine" round: small helpers for separation and reading, and the lesson chooser.
   Display only: nothing here renames or moves a file. Remove this script and 20-refine.css to undo. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var smooth = function () { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; };

  function ready() {
    var hd = $(".site-header"), setTop = function () { if (hd) document.documentElement.style.setProperty("--rf-top", hd.offsetHeight + "px"); };
    setTop(); window.addEventListener("resize", setTop);
    home(); steps(); toTop();
    var units = $("#bookUnits");
    if (units) units.addEventListener("toggle", function (e) { var d = e.target; if (d.classList && d.classList.contains("unit") && d.open) setTimeout(function () { chooser(d); }, 0); }, true);
  }

  /* ---------- Home: three steps under the banner, a short label over each section, swipe hints on phones ---------- */
  function home() {
    var page = $('[data-page="home"]'), banner = page && $(".banner", page); if (!banner || $(".rf-how", page)) return;
    var how = document.createElement("div"); how.className = "rf-how";
    how.innerHTML = '<ol><li><i>1</i><b>Choose your school</b><span>Middle school or high school.</span></li>' +
      '<li><i>2</i><b>Pick your textbook</b><span>Every book has its own shelf.</span></li>' +
      '<li><i>3</i><b>Open a unit</b><span>Each lesson with its plan and worksheet, one click to download.</span></li></ol>';
    banner.parentNode.insertBefore(how, banner.nextSibling);
    var labels = ["Start here", "Ready to print", "On the shelves"];
    $$(":scope > .wrap.section", page).forEach(function (s, i) {
      var t = $(".section-title", s); if (!t || !labels[i]) return;
      var k = document.createElement("p"); k.className = "rf-kicker"; k.textContent = labels[i];
      (t.parentNode.classList.contains("section-head") ? t.parentNode : t).before(k);
    });
    ["#homeRecent", "#homeShelf"].forEach(function (id) { var el = $(id); if (!el) return; var p = document.createElement("p"); p.className = "rf-swipe"; p.textContent = "Swipe sideways to see more"; el.after(p); });
  }

  /* ---------- Teachers: progress rail that follows the page ---------- */
  function steps() {
    var panel = $("#realmTextbook"), shelf = $("#teacherShelf"); if (!panel || !shelf || $(".rf-steps", panel)) return;
    var rail = document.createElement("nav"); rail.className = "rf-steps"; rail.setAttribute("aria-label", "Steps");
    rail.innerHTML = '<button type="button" data-go="#stageSwitch"><i>1</i>School <em></em></button><span class="rf-sep"></span>' +
      '<button type="button" data-go=".shelf-row"><i>2</i>Textbook <em></em></button><span class="rf-sep"></span>' +
      '<button type="button" data-go="#bookUnits"><i>3</i>Unit <em></em></button>';
    panel.insertBefore(rail, panel.firstChild);
    var note = $("#warmupPictures"), browse = $("#browseTitle");   /* the note about pictures matters after a unit, not before step 2 */
    if (note && browse) browse.before(note);
    var b = $$("button", rail);
    function draw() {
      var stage = $('#stageSwitch [aria-selected="true"], #stageSwitch [aria-pressed="true"]'), book = $('#teacherShelf .book[aria-pressed="true"]'), unit = $("#bookUnits .unit[open] .unit-no");
      var hasUnits = !$("#bookUnits").hidden, vals = [stage ? stage.textContent.trim() : "", book ? book.getAttribute("data-book") : "", unit ? unit.textContent.trim() : ""];
      var now = !book ? 1 : 2;
      b.forEach(function (x, i) {
        x.classList.toggle("done", i < now); x.classList.toggle("now", i === now); $("em", x).textContent = vals[i] ? "· " + vals[i] : "";
        $("i", x).textContent = i < now ? "\u2713" : String(i + 1);
        x.disabled = i === 2 && !hasUnits;
      });
    }
    rail.addEventListener("click", function (e) { var x = e.target.closest("button"), t = x && $(x.getAttribute("data-go")); if (t) t.scrollIntoView({ behavior: smooth(), block: "center" }); });
    new MutationObserver(draw).observe($('[data-page="teachers"]'), { subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-selected", "open", "hidden"] });
    draw();
  }

  /* ---------- Back to top ---------- */
  function toTop() {
    var t = document.createElement("button"); t.type = "button"; t.className = "rf-top"; t.setAttribute("aria-label", "Back to the top");
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    t.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: smooth() }); });
    document.body.appendChild(t);
    var tick; window.addEventListener("scroll", function () { if (tick) return; tick = setTimeout(function () { tick = 0; t.classList.toggle("on", window.scrollY > 900); }, 120); }, { passive: true });
  }

  /* ---------- Lesson chooser ----------
     window.TC_LESSON_SETS lists the units that have the new lesson sets: for each lesson, one plan per framework and one
     worksheet per framework and level (later also per style). The teacher chooses once for the unit; every lesson then shows
     only the plan and the worksheet for that choice. Units that are not listed keep the normal view. */
  var pick = { fw: "", lv: "", st: "" };
  try { pick = JSON.parse(localStorage.getItem("tc-lesson-pick")) || pick; } catch (e) {}
  function chooser(d) {
    var sets = window.TC_LESSON_SETS || [], book = $('#teacherShelf .book[aria-pressed="true"]'), no = $(".unit-no", d);
    var name = book && book.getAttribute("data-book"), n = no && +no.textContent.replace(/\D/g, "");
    var set = sets.filter(function (s) { return s.book === name && s.unit === n; })[0], body = $(".unit-body", d);
    if (!set || !body || d.getAttribute("data-rf")) return;
    d.setAttribute("data-rf", "1");
    var old = document.createElement("details"); old.className = "rf-old";
    old.innerHTML = "<summary>Warm-ups, exit tickets, audio and the earlier files of this unit</summary>";
    var box = document.createElement("div"); box.className = "unit-body rf-unit";
    body.parentNode.insertBefore(box, body); old.appendChild(body); 
    var has = function (list, k) { return list.some(function (x) { return x.key === k; }); };
    if (!has(set.frameworks, pick.fw)) pick.fw = set.frameworks[0].key;
    if (!has(set.levels, pick.lv)) pick.lv = (set.levels[1] || set.levels[0]).key;
    if (!has(set.styles, pick.st)) pick.st = set.styles[0].key;
    var unfolded = false;   /* on phones the three choices fold into one line until "Change" is tapped */
    function seg(group, list, cur, small) {
      return '<div class="rf-seg">' + list.map(function (x) {
        return '<button type="button" data-g="' + group + '" data-k="' + esc(x.key) + '" aria-pressed="' + (x.key === cur) + '"' + (list.length === 1 ? " disabled" : "") + ">" +
          (small ? esc(x.key) + " <small>" + esc(x.label) + "</small>" : esc(x.label) + (x.alt ? " <small>/ " + esc(x.alt) + "</small>" : "")) + "</button>";
      }).join("") + "</div>";
    }
    var src = function (img) { var m = window.TC_DEMO_IMG; return m && m[img] ? m[img] : set.base + img + ".jpg"; };
    function doc(kind, sub, img) {
      return '<div class="rf-doc"><button type="button" class="rf-thumb" data-zoom="' + esc(src(img)) + '" aria-label="Look at the ' + esc(kind) + '"><img loading="lazy" alt="" src="' + esc(src(img)) + '"></button>' +
        "<p>" + esc(kind) + "<span>" + esc(sub) + "</span></p>" +
        '<div class="rf-btns"><a role="button" tabindex="0" data-zoom="' + esc(src(img)) + '">View</a><a role="button" tabindex="0" data-soon>PDF</a><a role="button" tabindex="0" data-soon>PowerPoint</a></div></div>';
    }
    function draw() {
      var fw = set.frameworks.filter(function (x) { return x.key === pick.fw; })[0], lv = set.levels.filter(function (x) { return x.key === pick.lv; })[0], st = set.styles.filter(function (x) { return x.key === pick.st; })[0];
      var oneLevel = pick.st !== set.styles[0].key;
      var lab = set.labels || ["Teaching framework", "Worksheet level", "Style"];   /* quizzes can name the three choices differently, e.g. mix, level, version */
      box.innerHTML = '<div class="rf-pick' + (unfolded ? " open" : "") + '">' +
        '<button type="button" class="rf-sum" data-fold><span>' + esc(fw.label) + " \u00b7 Level " + esc(lv.key) + " \u00b7 " + esc(st.label) + '</span><b>' + (unfolded ? "Done" : "Change") + "</b></button>" +
        '<fieldset><legend><i>1</i>' + esc(lab[0]) + '</legend>' + seg("fw", set.frameworks, pick.fw) + "</fieldset>" +
        '<fieldset' + (oneLevel ? ' class="rf-off"' : "") + '><legend><i>2</i>' + esc(lab[1]) + '</legend>' + seg("lv", set.levels, pick.lv, true) + "</fieldset>" +
        '<fieldset><legend><i>3</i>' + esc(lab[2]) + '</legend>' + seg("st", set.styles, pick.st) + (set.styles.length === 1 ? '<span class="rf-soon">more styles soon</span>' : "") + "</fieldset>" +
        '<p class="rf-hint"><b>' + esc(fw.label) + ":</b> " + esc(fw.hint) + (oneLevel ? " <b>" + esc(st.label) + ":</b> this style comes in one level, so the level choice applies to Classic only." : " <b>Level " + esc(lv.key) + ":</b> " + esc(lv.hint) + ".") + "</p></div>" +
        '<div class="rf-all"><b>The whole unit in ' + esc(fw.label) + ':</b><a role="button" tabindex="0" data-soon>All ' + set.lessons.length + ' lesson plans</a><a role="button" tabindex="0" data-soon>All worksheets with answer keys</a></div>' +
        '<div class="rf-lessons">' + set.lessons.map(function (L) {
          var s = L.sets[pick.fw]; if (!s) return "";
          var alt = pick.st !== set.styles[0].key && L.styleWs && L.styleWs[pick.st];
          return '<article class="rf-lesson"><header><small>Lesson ' + (L.no < 10 ? "0" : "") + L.no + "</small><h4>" + esc(L.title) + '</h4><span class="rf-code">' + esc(s.code) + "</span></header>" +
            '<div class="rf-pair">' + doc("Lesson plan", s.code + " framework", s.plan) + (alt ? doc("Worksheet", st.label + " style", alt) : doc("Worksheet", "Level " + lv.key + " · " + lv.label, s.ws[pick.lv])) + "</div>" +
            (pick.st !== set.styles[0].key && !alt ? '<p class="rf-note">' + esc(st.label) + " style is coming for this lesson. Showing " + esc(set.styles[0].label) + ".</p>" : "") +
            '<a class="rf-key" role="button" tabindex="0" data-soon>Answer key and teacher notes</a></article>';
        }).join("") + "</div>";
      box.appendChild(old);
    }
    box.addEventListener("click", function (e) {
      var g = e.target.closest("[data-g]"), z = e.target.closest("[data-zoom]"), s = e.target.closest("[data-soon]");
      if (e.target.closest("[data-fold]")) { unfolded = !unfolded; draw(); return; }
      if (g) { pick[g.getAttribute("data-g")] = g.getAttribute("data-k"); try { localStorage.setItem("tc-lesson-pick", JSON.stringify(pick)); } catch (err) {} var y = box.getBoundingClientRect().top; draw(); window.scrollBy(0, box.getBoundingClientRect().top - y); return; }
      if (z) { zoom(z.getAttribute("data-zoom")); return; }
      if (s) zoom("", "This is a preview: the files download here once the new lessons are on the site.");
    });
    draw();
  }
  function zoom(src, text) {
    var z = document.createElement("div"); z.className = "rf-zoom"; z.setAttribute("role", "dialog");
    z.innerHTML = (src ? '<img alt="First page" src="' + esc(src) + '">' : "") + "<p>" + esc(text || "First page. Click anywhere to close.") + "</p>";
    function close() { z.remove(); document.removeEventListener("keydown", key); }
    function key(e) { if (e.key === "Escape") close(); }
    z.addEventListener("click", close); document.addEventListener("keydown", key); document.body.appendChild(z);
    if (!src) setTimeout(close, 2600);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
