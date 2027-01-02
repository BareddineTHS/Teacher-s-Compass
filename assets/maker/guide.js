/* Shared by the portfolio maker and the record book maker: day and night, the desk behind the pages,
   the four-step path and the "what is left" list. It knows nothing about either maker: each one calls
   window.MakerGuide({...}) with its own steps and tasks. Nothing here touches the pages that are printed.
   Every task is a suggestion: it can be skipped, and the download is always open. */
(function () {
  'use strict';
  var root = document.documentElement, KEY = 'tc-theme';       // the same key as the rest of the website
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- day and night */
  var mode = document.getElementById('mode');
  function paint() {
    var dark = root.getAttribute('data-theme') === 'dark';
    mode.setAttribute('aria-checked', String(dark));
    mode.title = dark ? 'Night mode is on. Your pages print the same.' : 'Turn night mode on';
  }
  mode.addEventListener('click', function () {
    var dark = root.getAttribute('data-theme') !== 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light'); put(KEY, dark ? 'dark' : 'light'); paint();
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { root.setAttribute('data-theme', e.newValue === 'dark' ? 'dark' : 'light'); paint(); } });
  paint();

  /* ---------- the desk: a faint compass whose needle turns as the work advances */
  var desk = document.createElement('div');
  desk.className = 'desk'; desk.setAttribute('aria-hidden', 'true');
  desk.innerHTML = '<svg viewBox="0 0 200 200" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="96" stroke-width="1.2"/><circle cx="100" cy="100" r="84" stroke-width=".6"/><circle cx="100" cy="100" r="46" stroke-width=".6"/>' +
    '<g class="needle"><path d="M100 6l9 85 85 9-85 9-9 85-9-85-85-9 85-9z" fill="currentColor" fill-opacity=".55" stroke="none"/><path d="M100 100l38-38-14 52zM100 100l-38 38 14-52zM100 100l38 38-52-14zM100 100l-38-38 52 14z" fill="currentColor" fill-opacity=".3" stroke="none"/></g></svg>';
  document.body.insertBefore(desk, document.body.firstChild);

  /* while the keyboard is open on a phone, the bar at the bottom steps aside */
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function typing(e) { return touch && e && e.matches && e.matches('textarea, [contenteditable=true], input:not([type=checkbox]):not([type=file]):not([type=range])'); }
  document.addEventListener('focusin', function (e) { document.body.classList.toggle('typing', !!typing(e.target)); });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!typing(document.activeElement)) document.body.classList.remove('typing'); }, 120); });

  window.MakerGuide = function (o) {
    /* o.key     short name for what is remembered on this device
       o.steps   [{ label, go }]  the four steps; the last one is the download
       o.tasks   function -> [{ id, step (1..3), label, next, done, go }]
       o.ready   function -> false while no work is open
       o.nextBtn an extra button that always carries the next thing to do (optional) */
    var SK = 'tc-' + o.key + '-skip', GOT = 'tc-' + o.key + '-got';
    var trail = document.getElementById('trail'), left = document.getElementById('left'), bar = document.getElementById('nextbar');
    var was = null, html = {}, now = [], nextGo = null;
    function skipped() { return (get(SK) || '').split(',').filter(Boolean); }
    function later(fn) { sheet(false); setTimeout(fn, 0); }              // after this click is over, so that it does not close what opens
    function sheet(open) { left.classList.toggle('open', open); document.body.classList.toggle('left-open', open); }
    function set(el, h) { if (el && html[el.id] !== h) { var f = el.contains(document.activeElement) && document.activeElement.getAttribute('data-gk'); el.innerHTML = h; html[el.id] = h; if (f) { var b = el.querySelector('[data-gk="' + f + '"]'); if (b) b.focus(); } } }
    function update() {
      var on = o.ready();
      trail.hidden = left.hidden = bar.hidden = !on;
      document.body.classList.toggle('making', on);
      if (!on) { sheet(false); was = null; return; }
      var sk = skipped(); now = o.tasks();
      var todo = now.filter(function (t) { return sk.indexOf(t.id) < 0 || t.done; });
      var done = todo.filter(function (t) { return t.done; }).length, all = todo.length;
      var next = todo.filter(function (t) { return !t.done; })[0], pct = all ? Math.round(done / all * 100) : 100;
      var fresh = {}; if (was) now.forEach(function (t) { if (t.done && was[t.id] === false) fresh[t.id] = 1; });
      was = {}; now.forEach(function (t) { was[t.id] = !!t.done; });
      desk.style.setProperty('--turn', Math.round(pct * 3.6) + 'deg');

      var st = o.steps.map(function (s, i) {
        if (i === o.steps.length - 1) return !next && !!get(GOT);
        return !todo.some(function (t) { return t.step === i + 1 && !t.done; });
      });
      var cur = next ? next.step - 1 : o.steps.length - 1;
      set(trail, '<ol>' + o.steps.map(function (s, i) {
        var c = (i === cur ? 'now' : '') + (st[i] ? ' done' : '');
        return '<li class="' + c + '"><button type="button" data-gk="s' + i + '" data-gs="' + i + '"' + (i === cur ? ' aria-current="step"' : '') + ' aria-label="Step ' + (i + 1) + ', ' + esc(s.label) + (st[i] ? ', done' : '') + '"><i>' + (st[i] ? '✓' : i + 1) + '</i><span>' + esc(s.label) + '</span></button></li>';
      }).join('') + '</ol><button type="button" class="count" data-gk="c" data-gl aria-label="' + done + ' of ' + all + ' done. See what is left"><span class="ring" style="--p:' + pct + '"><b>' + pct + '%</b></span><span class="of">' + done + ' of ' + all + ' done</span></button>');

      set(left, '<div class="left-h"><span class="hd">What is left</span><button type="button" class="x" data-gx aria-label="Close">×</button></div>' +
        '<h2>' + (next ? 'Next: ' + esc(next.label.charAt(0).toLowerCase() + next.label.slice(1)) : 'Everything is ready') + '</h2>' +
        '<p class="why">' + (next ? 'Only suggestions. Skip what you don’t need, and download whenever you like.' : 'Look through your pages once more, then download your PDF.') + '</p><ul>' +
        now.map(function (t) {
          var sx = !t.done && sk.indexOf(t.id) >= 0;
          return '<li class="' + (t.done ? 'done' : sx ? 'skip' : t === next ? 'next' : '') + (fresh[t.id] ? ' fresh' : '') + '"><button type="button" class="it" data-gk="t' + t.id + '" data-gt="' + t.id + '"><i>' + (t.done ? '✓' : sx ? '–' : '') + '</i><span>' + esc(t.label) + '</span></button>' +
            (t.done ? '' : '<button type="button" class="sk" data-gk="k' + t.id + '" data-gsk="' + t.id + '" aria-label="' + (sx ? 'Bring back: ' : 'Skip: ') + esc(t.label) + '">' + (sx ? 'Undo' : 'Skip') + '</button>') + '</li>';
        }).join('') + '</ul><button type="button" class="btn gold wide" data-gk="n" data-gn>' + esc(next ? next.next : 'Download my PDF') + ' ›</button>' + (o.note && o.note() ? '<p class="key">' + o.note() + '</p>' : ''));

      set(bar, '<button type="button" class="see" data-gk="c2" data-gl><small>' + done + ' of ' + all + ' done ▴</small><b>' + esc(next ? next.label : 'Everything is ready') + '</b></button><button type="button" class="btn gold" data-gk="n2" data-gn>' + esc(next ? next.next : 'Download') + ' ›</button>');
      nextGo = next ? next.go : o.steps[o.steps.length - 1].go;
      if (o.nextBtn) { o.nextBtn.textContent = (next ? next.next : 'Download') + ' ›'; }
      if (o.after) o.after(now);
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gs],[data-gt],[data-gn],[data-gl],[data-gx],[data-gsk]');
      if (!b) { if (!e.target.closest('#left')) sheet(false); return; }
      if (b.hasAttribute('data-gs')) later(o.steps[+b.getAttribute('data-gs')].go);
      else if (b.hasAttribute('data-gt')) { var t = now.filter(function (q) { return q.id === b.getAttribute('data-gt'); })[0]; if (t) later(t.go); }
      else if (b.hasAttribute('data-gn')) later(nextGo);
      else if (b.hasAttribute('data-gl')) sheet(!left.classList.contains('open'));
      else if (b.hasAttribute('data-gx')) sheet(false);
      else { var id = b.getAttribute('data-gsk'), s = skipped(), i = s.indexOf(id); if (i < 0) s.push(id); else s.splice(i, 1); put(SK, s.join(',')); update(); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') sheet(false); });
    var timer = 0;
    return {
      update: update,
      soon: function () { clearTimeout(timer); timer = setTimeout(update, 350); },
      got: function () { put(GOT, '1'); update(); },
      reset: function () { put(SK, null); put(GOT, null); }
    };
  };
})();
