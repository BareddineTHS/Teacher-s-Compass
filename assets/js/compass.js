/* The living compass. Loaded after voyage.js.
   What it does, all on the home compass (and a lighter version on the footer compass):
   - tap, Enter or Space: day and night, as before (same saved choice, key tc-theme)
   - drag or flick the needle: it turns with the finger and swings back to north
   - with a mouse, the needle follows the pointer
   - eight hidden surprises: a full turn, pointing south, holding for the colours, the North Star at night,
     a hard flick (lucky number), a turn backwards (a five-minute classroom idea), east and west (travel),
     seven turns at night (the Plough)
   - on Android phones the needle sways when the phone is tilted
   No library, no canvas, no timers running while nothing moves. Everything honours "reduce motion". */
(function () {
  "use strict";
  var root = document.documentElement, KEY = "tc-theme", AKEY = "tc-accent", EKEY = "tc-eggs";
  var calmMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function calm() { return calmMq.matches; }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var ACCENTS = [["gold", "Gold", "#D4AF5A"], ["saffron", "Saffron", "#F0A04B"], ["blue", "Chefchaouen blue", "#8FC0F0"], ["green", "Atlas green", "#8FD19E"], ["rose", "Kelaa rose", "#F2A7BD"]];
  function applyAccent(name) {
    var ok = ACCENTS.some(function (a) { return a[0] === name; });
    if (ok && name !== "gold") root.setAttribute("data-accent", name); else root.removeAttribute("data-accent");
  }
  applyAccent(get(AKEY));

  /* iPhone keeps the icon it sees at the moment the site is added to the Home Screen and never changes it.
     So a phone that is in dark mode at that moment is offered the night icon. Every other case keeps the day icon. */
  try {
    var ti = document.getElementById("tcTouchIcon");
    if (ti && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ti.href = ti.href.replace("apple-touch-icon.png", "apple-touch-icon-night.png");
  } catch (e) {}

  /* ---------- small helpers: toast, sparkles, secrets ---------- */
  var toastTimer;
  function toast(text, small, ms) {
    var t = document.getElementById("vyToast");
    if (!t) { t = document.createElement("div"); t.id = "vyToast"; t.className = "vy-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text;
    if (small) { var s = document.createElement("small"); s.className = "tc-toast-small"; s.textContent = small; t.appendChild(s); }
    t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("on"); }, ms || (small ? 3600 : 2200));
  }
  function sparkle(el, n) {
    if (calm() || !el) return;
    var r = el.getBoundingClientRect(), box = document.createElement("div");
    box.className = "tc-burst"; box.style.left = (r.left + r.width / 2) + "px"; box.style.top = (r.top + r.height / 2) + "px";
    for (var i = 0; i < n; i++) {
      var s = document.createElement("i"), a = (360 / n) * i + (i % 2 ? 14 : -8);
      s.style.setProperty("--a", a + "deg"); s.style.setProperty("--d", (r.width * (0.5 + (i % 3) * 0.14)) + "px"); s.style.animationDelay = (i % 4) * 35 + "ms";
      box.appendChild(s);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 1300);
  }
  var SECRETS = ["turn", "south", "colour", "star", "lucky", "rewind", "travel", "plough"];
  function haveSecrets() { return (get(EKEY) || "").split(",").filter(function (x) { return SECRETS.indexOf(x) > -1; }); }
  function medal() { root.classList.toggle("tc-navigator", haveSecrets().length === SECRETS.length); }
  medal();
  function found(name, line, el, ms) {
    var have = haveSecrets();
    var isNew = have.indexOf(name) < 0;
    if (isNew) { have.push(name); set(EKEY, have.join(",")); }
    var all = have.length === SECRETS.length;
    toast(line, isNew ? (all ? "All eight secrets found. The star at the centre is gold now: you are a navigator." : "Secret " + have.length + " of " + SECRETS.length + " found") : "", ms);
    if (isNew) medal();
    sparkle(el, isNew && all ? 18 : 10);
  }
  var NOTES = ["North found. Fair winds for your next lesson.", "Every good lesson starts with a direction.", "A full turn, and still pointing the right way.", "Lost in a unit? Start from the objective."];
  var noteAt = 0;
  /* short activities that need no preparation, shown when the needle is turned backwards */
  var IDEAS = ["Two truths and a lie: three sentences about yourself, the class finds the lie.",
    "Word chain: say a word, the next student starts with its last letter.",
    "Hot seat: one student faces the class, the others explain the word on the board.",
    "Odd one out: four words on the board, pairs say which one does not belong and why.",
    "Board race: two teams, one topic, one minute to write as many words as they can.",
    "Running dictation: a sentence on the wall, one student reads it, the partner writes it.",
    "Word tennis: two students, one topic, a word each in turn. No repeats, no pauses.",
    "Exit question: nobody leaves before answering one question about today's lesson.",
    "Three things: name three things you find in a kitchen. Ten seconds. Change the place.",
    "Mime it: one student acts a verb from the lesson, the class makes the sentence."];
  var ideaAt = Math.floor(Math.random() * IDEAS.length);

  /* travel: a small link that appears when the needle is left on east or west */
  var goTimer;
  function travel(label, href, click) {
    var g = document.getElementById("tcGo");
    if (!g) { g = document.createElement("a"); g.id = "tcGo"; g.className = "tc-go"; document.body.appendChild(g); g.addEventListener("click", function (e) { if (g._click) { var t = document.querySelector(g._click); if (t) { e.preventDefault(); t.click(); } } g.classList.remove("on"); g.hidden = true; }); }
    g.textContent = label; g.href = href; g._click = click || ""; g.hidden = false; void g.offsetWidth; g.classList.add("on");
    clearTimeout(goTimer); goTimer = setTimeout(function () { g.classList.remove("on"); g.hidden = true; }, 7000);
  }

  /* ---------- day and night (same behaviour and same saved key as voyage.js) ---------- */
  function isDark() { return root.getAttribute("data-theme") === "dark"; }
  function syncPressed() { [].forEach.call(document.querySelectorAll("[data-tc-toggle], .tc-btn"), function (b) { b.setAttribute("aria-pressed", isDark() ? "true" : "false"); }); }
  function toggleTheme(from) {
    var mode = isDark() ? "light" : "dark";
    function apply() { root.setAttribute("data-theme", mode); syncPressed(); }
    var r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (document.startViewTransition && !calm()) {
      root.style.setProperty("--vy-x", x + "px"); root.style.setProperty("--vy-y", y + "px");
      root.style.setProperty("--vy-r", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px");
      root.classList.add("vy-reveal");
      var done = function () { root.classList.remove("vy-reveal"); };
      try { document.startViewTransition(apply).finished.then(done, done); } catch (e) { apply(); done(); }
    } else if (!calm()) {
      root.classList.add("vy-fade"); apply(); setTimeout(function () { root.classList.remove("vy-fade"); }, 900);
    } else apply();
    set(KEY, mode);
    toast(mode === "dark" ? "Night mode. Tap the compass again for day." : "Day mode. Tap the compass again for night.");
  }

  /* footer compass and any other small switch */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-tc-toggle]");
    if (!b) return;
    b.classList.remove("vy-spin"); void b.offsetWidth; b.classList.add("vy-spin");
    toggleTheme(b);
  });

  /* ---------- colours: a small bar of five accents ---------- */
  var bar;
  function openColours(opener) {
    if (!bar) {
      bar = document.createElement("div"); bar.className = "tc-colours"; bar.setAttribute("role", "radiogroup"); bar.setAttribute("aria-label", "Accent colour of the site");
      var lab = document.createElement("b"); lab.textContent = "Your colour"; lab.setAttribute("aria-live", "polite"); bar.appendChild(lab);
      ACCENTS.forEach(function (a) {
        var o = document.createElement("button"); o.type = "button"; o.setAttribute("role", "radio"); o.setAttribute("data-accent-pick", a[0]);
        o.setAttribute("aria-label", a[1]); o.title = a[1]; o.style.setProperty("--c", a[2]);
        o.addEventListener("click", function () { applyAccent(a[0]); set(AKEY, a[0]); mark(); lab.textContent = a[1]; });
        bar.appendChild(o);
      });
      var cnt = document.createElement("small"); cnt.className = "tc-colours-n"; bar.appendChild(cnt);
      var x = document.createElement("button"); x.type = "button"; x.className = "tc-colours-x"; x.setAttribute("aria-label", "Close the colours"); x.textContent = "\u00d7";
      x.addEventListener("click", function () { closeColours(true); }); bar.appendChild(x);
      bar.addEventListener("keydown", function (e) {
        if (e.key === "Escape") { closeColours(true); return; }
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var all = [].slice.call(bar.querySelectorAll("[role=radio]")), i = all.indexOf(document.activeElement);
        if (i < 0) return; e.preventDefault(); all[(i + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length].focus();
      });
      document.body.appendChild(bar);
    }
    bar._opener = opener; mark(); bar.querySelector(".tc-colours-n").textContent = haveSecrets().length + " of " + SECRETS.length + " secrets"; bar.hidden = false; void bar.offsetWidth; bar.classList.add("on");
  }
  function mark() { var cur = root.getAttribute("data-accent") || "gold"; [].forEach.call(bar.querySelectorAll("[role=radio]"), function (o) { var on = o.getAttribute("data-accent-pick") === cur; o.setAttribute("aria-checked", on ? "true" : "false"); o.tabIndex = on ? 0 : -1; }); }
  function closeColours(back) { if (!bar || bar.hidden) return; bar.classList.remove("on"); bar.hidden = true; if (back && bar._opener) bar._opener.focus(); }
  document.addEventListener("pointerdown", function (e) { if (bar && !bar.hidden && !bar.contains(e.target) && !(e.target.closest && e.target.closest(".tc-compass"))) closeColours(false); });

  /* ---------- the home compass ---------- */
  var NS = "http://www.w3.org/2000/svg", C = 120;
  function P(a, r) { return (C + r * Math.sin(a * Math.PI / 180)).toFixed(1) + "," + (C - r * Math.cos(a * Math.PI / 180)).toFixed(1); }
  function point(a, R, w, light, dark) {
    return '<polygon points="' + P(a, R) + " " + P(a - 45, w) + " " + C + "," + C + '" fill="url(#' + light + ')"/><polygon points="' + P(a, R) + " " + P(a + 45, w) + " " + C + "," + C + '" fill="url(#' + dark + ')"/>';
  }
  function lin(id, a, b) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="' + a + '"/><stop offset="1" class="' + b + '"/></linearGradient>'; }
  function star5(r) { var p = []; for (var i = 0; i < 10; i++) p.push(P(i * 36, i % 2 ? r * 0.42 : r)); return p.join(" "); }
  var VB = ' viewBox="-18 -18 276 276" aria-hidden="true" focusable="false"';

  function build(el) {
    var stars = [[86, 70, 1.6], [150, 58, 1.2], [168, 96, 1.8], [70, 150, 1.3], [160, 168, 1.5], [104, 182, 1.1], [58, 104, 1], [186, 132, 1], [132, 44, 1]].map(function (s) { return '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '"/>'; }).join("");
    el.innerHTML =
      '<svg class="tc-layer tc-face"' + VB + '><defs><radialGradient id="tcNight" cx="40%" cy="32%" r="80%"><stop offset="0" stop-color="#27356A"/><stop offset="1" stop-color="#0B1026"/></radialGradient></defs>' +
        '<circle cx="120" cy="120" r="97" fill="url(#tcNight)"/><g fill="#FFF4D2">' + stars + '</g></svg>' +
      '<svg class="tc-layer vy-ring tc-ring"' + VB + '>' +
        '<circle cx="120" cy="120" r="112" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>' +
        '<circle cx="120" cy="120" r="104" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="1.2 9.691" opacity=".8"/>' +
        '<circle cx="120" cy="120" r="102" fill="none" stroke="currentColor" stroke-width="12" stroke-dasharray="2 51.407" stroke-dashoffset="1"/>' +
        '<circle cx="120" cy="120" r="94" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7"/>' +
        '<g fill="currentColor" font-size="13" font-weight="700" text-anchor="middle"><text x="120" y="2">N</text><text x="244" y="125">E</text><text x="120" y="249">S</text><text x="-4" y="125">W</text></g></svg>' +
      '<svg class="tc-layer tc-sheen"' + VB + '><defs><linearGradient id="tcSh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="M48 34 A112 112 0 0 1 192 34" fill="none" stroke="url(#tcSh)" stroke-width="5" stroke-linecap="round"/></svg>' +
      '<svg class="tc-layer tc-rose"' + VB + '><defs>' + lin("tcCl", "tc-c1", "tc-c2") + lin("tcCd", "tc-c3", "tc-c4") + lin("tcGl", "tc-g1", "tc-g2") + lin("tcGd", "tc-g3", "tc-g4") +
        '<linearGradient id="tcNl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6A63"/><stop offset="1" stop-color="#D32A30"/></linearGradient><linearGradient id="tcNd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B01E25"/><stop offset="1" stop-color="#6B0E14"/></linearGradient>' +
        '<radialGradient id="tcNg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FF8A7E" stop-opacity=".55"/><stop offset="1" stop-color="#FF8A7E" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="tcHub" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E4D6B4"/></radialGradient><radialGradient id="tcGr" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#2FBF78"/><stop offset="1" stop-color="#065F38"/></radialGradient></defs>' +
        '<circle class="tc-nglow" cx="120" cy="64" r="27" fill="url(#tcNg)"/>' +
        point(45, 55, 12.5, "tcGl", "tcGd") + point(135, 55, 12.5, "tcGl", "tcGd") + point(225, 55, 12.5, "tcGl", "tcGd") + point(315, 55, 12.5, "tcGl", "tcGd") +
        point(90, 84, 16, "tcCl", "tcCd") + point(180, 84, 16, "tcCd", "tcCl") + point(270, 84, 16, "tcCl", "tcCd") + point(0, 84, 16, "tcNl", "tcNd") +
        '<circle cx="120" cy="120" r="19" fill="url(#tcGl)"/><circle cx="120" cy="120" r="16" fill="url(#tcHub)"/><polygon class="tc-hubstar" points="' + star5(12.5) + '" fill="url(#tcGr)"/>' +
        '<ellipse cx="115" cy="113" rx="7" ry="3.4" fill="#fff" opacity=".55" transform="rotate(-25 115 113)"/></svg>' +
      '<button type="button" class="tc-btn" aria-label="Compass. Switch between day mode and night mode" aria-pressed="false"></button>' +
      '<span class="tc-mode" aria-hidden="true"><svg class="tc-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.4" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M5.4 18.6l1.8-1.8M16.8 7.2l1.8-1.8"/></g></svg><svg class="tc-moon" viewBox="0 0 24 24"><path fill="currentColor" d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"/></svg></span>' +
      '<svg class="tc-plough" viewBox="-4 -4 40 92" aria-hidden="true" focusable="false"><path d="M18 82 L6 62 L9 49 L14 32 L30 28 L32 2 L10 0 L14 32"/>' + [[18, 82], [6, 62], [9, 49], [14, 32], [30, 28], [32, 2], [10, 0]].map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.4"/>'; }).join("") + '</svg>' +
      '<button type="button" class="tc-polaris" aria-label="The North Star"><svg viewBox="-12 -12 24 24" aria-hidden="true"><path fill="currentColor" d="M0-11 C.8-3 3-.8 11 0 C3 .8 .8 3 0 11 C-.8 3 -3 .8 -11 0 C-3-.8 -.8-3 0-11Z"/></svg></button>';
    el.classList.add("tc-ready");
    return { rose: el.querySelector(".tc-rose"), btn: el.querySelector(".tc-btn"), polaris: el.querySelector(".tc-polaris"), sheen: el.querySelector(".tc-sheen") };
  }

  function live(el) {
    var p = build(el), rose = p.rose, btn = p.btn;
    var lucky = 0, holdAt = 0, tilt = 0, hovering = false, th = 0, om = 0, target = 0, raf = 0, last = 0, drag = null, turned = 0, eggDone = false, freeSpin = false, skipClick = false, holdTimer = 0, kbdTimer = 0, visible = true;
    function draw() { rose.style.transform = "rotate(" + th.toFixed(2) + "deg)"; }
    function norm() { var k = Math.round(th / 360) * 360; th -= k; }
    function step(now) {
      var dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      if (freeSpin) { om -= om * 1.5 * dt; th += om * dt; count(om * dt); if (Math.abs(om) < 420) { freeSpin = false; norm(); if (lucky === -1) pick(); } }
      else { var a = -62 * shortest(th - target) - 6.5 * om; om += a * dt; th += om * dt; }
      draw();
      if (!freeSpin && Math.abs(shortest(th - target)) < 0.08 && Math.abs(om) < 0.8) { th = target; draw(); raf = 0; rose.style.willChange = ""; if (lucky > 0) said(); return; }
      raf = requestAnimationFrame(step);
    }
    function shortest(d) { if (!hovering) return d; return ((d + 180) % 360 + 360) % 360 - 180; }
    function run() { if (calm()) { th = target; om = 0; freeSpin = false; draw(); return; } if (!raf) { last = performance.now(); rose.style.willChange = "transform"; raf = requestAnimationFrame(step); } }
    function count(d) {
      var before = Math.floor(Math.abs(turned) / 360); turned += d;
      if (Math.floor(Math.abs(turned) / 360) > before) plough();
      if (eggDone || freeSpin || lucky || Math.abs(turned) < 360) return;
      eggDone = true;
      if (turned > 0) found("turn", NOTES[noteAt++ % NOTES.length], el);
      else found("rewind", "Five-minute idea. " + IDEAS[ideaAt++ % IDEAS.length], el, 9000);
    }
    /* at night every full turn lights one star of the Plough; seven make the whole figure */
    var ploughEl = el.querySelector(".tc-plough");
    function showPlough() { var n = Math.min(7, +get("tc-plough") || 0); [].forEach.call(ploughEl.querySelectorAll("circle"), function (c, i) { c.classList.toggle("lit", i < n); }); ploughEl.classList.toggle("whole", n >= 7); }
    function plough() {
      if (!isDark()) return; var n = +get("tc-plough") || 0; if (n >= 7) return;
      set("tc-plough", String(++n)); showPlough();
      if (n === 7) setTimeout(function () { found("plough", "Seven stars: the Plough. In the real sky, its last two stars point to the North Star.", el, 6000); }, 900);
    }
    showPlough();
    /* a hard flick: the needle stops on a number from 1 to 40, for choosing a student */
    function pick() { lucky = 1 + Math.floor(Math.random() * 40); target = lucky * 9; if (target > 180) target -= 360; }
    function said() {
      var n = lucky; lucky = 0; holdAt = performance.now() + 2600;
      found("lucky", "The needle picked number " + n + ". Their turn to answer.", el, 5000);
      setTimeout(function () { if (!drag && !hovering) { target = 0; run(); } }, 2600);
    }
    function spinLucky() { if (calm()) { lucky = 1 + Math.floor(Math.random() * 40); said(); return; } lucky = -1; eggDone = true; freeSpin = true; om = 1500 + Math.random() * 900; run(); }
    function angleAt(e) { var r = el.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; }
    function sheen() { if (calm()) return; p.sheen.classList.remove("go"); void p.sheen.getBoundingClientRect(); p.sheen.classList.add("go"); }

    /* needle settles when the page opens */
    if (!calm()) { th = -38; draw(); run(); setTimeout(sheen, 500); }

    btn.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      hovering = false; lucky = 0; norm(); drag = { a: angleAt(e), x: e.clientX, y: e.clientY, moved: false, t: performance.now(), va: 0 };
      turned = 0; eggDone = false; freeSpin = false; skipClick = false;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () { if (drag && !drag.moved) { skipClick = true; drag = null; found("colour", "Hidden colours. Pick the one you like.", el); openColours(btn); } }, 650);
    });
    btn.addEventListener("pointermove", function (e) {
      if (!drag) { if (hoverFine && !calm() && e.pointerType === "mouse") { hovering = true; target = angleAt(e); run(); } return; }
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
      if (!drag.moved) { drag.moved = true; drag.a = angleAt(e); clearTimeout(holdTimer); if (raf) { cancelAnimationFrame(raf); raf = 0; } el.classList.add("tc-grab"); }
      var a2 = angleAt(e), d = a2 - drag.a; if (d > 180) d -= 360; if (d < -180) d += 360;
      var now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.va = drag.va * 0.6 + (d / dt * 1000) * 0.4; drag.t = now; drag.a = a2;
      th += d; count(d); draw();
    });
    function release(e) {
      clearTimeout(holdTimer); el.classList.remove("tc-grab");
      if (!drag) return; var d = drag; drag = null;
      if (!d.moved) return;
      skipClick = true; target = 0;
      if (performance.now() - d.t > 120) d.va = 0;
      var rest = ((th % 360) + 360) % 360;
      if (Math.abs(d.va) < 300 && Math.abs(rest - 180) < 25) {
        found("south", "A compass that points south? Only on exam day.", el);
        om = (rest < 180 ? 1 : -1) * 240; norm(); setTimeout(run, calm() ? 0 : 700); return;
      }
      var side = Math.abs(rest - 90) < 22 ? "e" : Math.abs(rest - 270) < 22 ? "w" : "";
      if (Math.abs(d.va) < 300 && side) { east(side); om = 0; norm(); setTimeout(run, calm() ? 0 : 900); return; }
      om = Math.max(-2600, Math.min(2600, d.va));
      if (Math.abs(om) > 900 && !calm()) { freeSpin = true; lucky = -1; } else if (Math.abs(om) > 520 && !calm()) freeSpin = true; else norm();
      run();
    }
    function east(side) {
      if (side === "e") { found("travel", "East, where the day begins: the lessons.", el); travel("Go to the lessons \u2192", "#teachers"); }
      else { found("travel", "West, where the day ends: plan your week.", el); travel("Open My week \u2192", "#home", "[data-my-week]"); }
    }
    btn.addEventListener("pointerup", release); btn.addEventListener("pointercancel", release);
    var hoverFine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    btn.addEventListener("pointerleave", function () { if (!drag && hovering) { hovering = false; norm(); target = 0; run(); } });

    btn.addEventListener("click", function () {
      if (skipClick) { skipClick = false; return; }
      toggleTheme(el);
      if (!calm()) { hovering = false; target = 0; norm(); th -= 360; om = 0; run(); sheen(); }
    });

    /* keyboard: arrows turn the needle, C opens the colours */
    var kbd = 0;
    btn.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "c" || k === "C") { e.preventDefault(); found("colour", "Hidden colours. Pick the one you like.", el); openColours(btn); setTimeout(function () { var f = bar.querySelector('[aria-checked="true"]'); if (f) f.focus(); }, 30); return; }
      if (k === "r" || k === "R") { e.preventDefault(); turned = 0; spinLucky(); return; }
      var d = (k === "ArrowRight" || k === "ArrowDown") ? 30 : (k === "ArrowLeft" || k === "ArrowUp") ? -30 : 0;
      if (!d) return; e.preventDefault();
      if (!kbd) { turned = 0; eggDone = false; }
      kbd += d; target = kbd; count(d); run();
      clearTimeout(kbdTimer);
      kbdTimer = setTimeout(function () {
        var rest = ((kbd % 360) + 360) % 360; kbd = 0;
        if (rest === 180) found("south", "A compass that points south? Only on exam day.", el);
        if (rest === 90) east("e"); if (rest === 270) east("w");
        setTimeout(function () { th = ((th % 360) + 540) % 360 - 180; target = 0; run(); }, rest % 90 === 0 && rest && !calm() ? 800 : 0);
      }, 1300);
    });

    /* the North Star: only there at night */
    p.polaris.addEventListener("click", function () {
      found("star", "You found the North Star. Sailors would be proud.", p.polaris);
      var host = el.closest(".banner") || el;
      if (calm()) return;
      var s = document.createElement("i"); s.className = "tc-shoot"; host.appendChild(s); setTimeout(function () { s.remove(); }, 1500);
    });

    /* now and then the needle trembles, like a real one. Only while it is on screen. */
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(el);
    /* Android phones: the needle leans a little when the phone is tilted. An iPhone sends nothing until a page asks for permission; we never ask, so there the needle simply stays still. */
    if (window.DeviceOrientationEvent && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) {
      window.addEventListener("deviceorientation", function (e) {
        if (e.gamma == null || calm() || !visible || drag || kbd || lucky || freeSpin || performance.now() < holdAt) return;
        var t = Math.max(-24, Math.min(24, e.gamma * 0.55));
        if (Math.abs(t - tilt) < 1.5) return;
        tilt = t; target = t; run();
      });
    }
    setInterval(function () { if (visible && !document.hidden && !drag && !raf && !calm() && !kbd && !lucky && Math.abs(target - tilt) < 0.01) { om = 46; run(); } }, 11000);
  }

  function start() {
    [].forEach.call(document.querySelectorAll("[data-tc-compass]"), function (el) { if (!el.classList.contains("tc-ready")) live(el); });
    syncPressed();
    /* one gentle hint, once, for someone working late in day mode */
    var h = new Date().getHours();
    if ((h >= 21 || h < 5) && !get(KEY) && !get("tc-late") && document.querySelector("[data-tc-compass]")) {
      setTimeout(function () { if (!isDark() && /^(#home)?$/.test(location.hash)) { toast("Working late? Tap the compass for night mode."); set("tc-late", "1"); } }, 4000);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
