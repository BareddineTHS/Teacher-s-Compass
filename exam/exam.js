/* National exam corner: lists, filters. Data in data.js */
(function () {
  'use strict';
  var D = window.TC_EXAM, $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var FIRST = 5; // years shown before "Show older papers"
  var st = { s: 'All', n: 'All', y: 'All', all: false };
  try { var q = new URLSearchParams(location.search); ['s', 'n', 'y'].forEach(function (k) { if (q.get(k)) st[k] = q.get(k); }); } catch (e) {}

  var years = D.papers.map(function (p) { return p.y; }).filter(function (y, i, a) { return a.indexOf(y) === i; });
  if (st.y !== 'All' && years.indexOf(+st.y) < 0) st.y = 'All';
  if (['All', 'Sciences', 'Arts', 'Humanities'].indexOf(st.s) < 0) st.s = 'All';
  if (['All', 'Normal', 'Catch-up'].indexOf(st.n) < 0) st.n = 'All';

  function seg(id, key, vals) {
    var el = $(id);
    el.innerHTML = vals.map(function (v) { return '<button type="button" data-v="' + v + '">' + v + '</button>'; }).join('');
    el.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st[key] = b.dataset.v; draw(); } });
  }
  seg('#fs', 's', ['All', 'Sciences', 'Arts', 'Humanities']);
  seg('#fn', 'n', ['All', 'Normal', 'Catch-up']);
  $('#fy').innerHTML = '<option value="All">All years</option>' + years.map(function (y) { return '<option>' + y + '</option>'; }).join('');
  $('#fy').addEventListener('change', function () { st.y = this.value; draw(); });
  $('#filters').addEventListener('submit', function (e) { e.preventDefault(); });
  $('#more').addEventListener('click', function () { st.all = true; draw(); });

  function btn(href, text, label, cls, dl) {
    return '<a class="btn' + (cls ? ' ' + cls : '') + '" href="' + esc(href) + '" aria-label="' + esc(label) + '"' + (dl ? ' download' + (dl === true ? '' : '="' + esc(dl) + '"') : ' target="_blank" rel="noopener"') + '>' + text + '</a>';
  }
  function row(p) {
    var name = p.y + ' ' + p.s + ' ' + p.n, a = '', src;
    if (p.p) {
      a += btn(p.p, 'View', 'View the paper ' + name, 'main') + btn(p.p, 'Download', 'Download the paper ' + name, '', 'English national exam ' + name + '.pdf');
      src = p.srcp ? 'Copy from <a href="' + esc(p.srcp) + '" target="_blank" rel="noopener">' + esc(p.src) + '</a>' : 'Copy from a teachers’ collection';
    } else {
      a += btn(p.link, 'Open at the source ↗', 'Open the paper ' + name + ' on another site', 'main');
      src = 'On another site: ileng.online';
    }
    if (p.k) a += btn(p.k, p.kl, p.kl + ', PDF, ' + name);
    if (p.kx) a += btn(p.kx, 'Key PowerPoint', 'Our key, PowerPoint, ' + name, '', 'English national exam ' + name + ' - Our key.pptx');
    var pic = p.th ? '<a class="pic" href="' + esc(p.p) + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="' + p.th + '" alt="" loading="lazy" width="58" height="74"></a>' : '<span class="pic none" aria-hidden="true">' + p.y + '</span>';
    return '<article class="row">' + pic + '<div><h4>' + esc(p.t) + '</h4><p><span class="tag">' + p.s + ' · ' + p.n + '</span> · ' + p.c + '</p><p>' + src + (p.k ? '' : ' · No key yet') + (p.note ? '<br>' + esc(p.note) : '') + '</p></div><div class="acts">' + a + '</div></article>';
  }
  function draw() {
    ['s', 'n'].forEach(function (k) { document.querySelectorAll(k === 's' ? '#fs button' : '#fn button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === st[k]); }); });
    $('#fy').value = st.y;
    var L = D.papers.filter(function (p) { return (st.s === 'All' || p.s === st.s) && (st.n === 'All' || p.n === st.n) && (st.y === 'All' || p.y === +st.y); });
    var ys = L.map(function (p) { return p.y; }).filter(function (y, i, a) { return a.indexOf(y) === i; });
    var cut = !st.all && st.y === 'All' && ys.length > FIRST, show = cut ? ys.slice(0, FIRST) : ys;
    $('#plist').innerHTML = show.map(function (y) { return '<section class="year"><h3>' + y + '</h3>' + L.filter(function (p) { return p.y === y; }).map(row).join('') + '</section>'; }).join('');
    $('#count').textContent = L.length ? L.length + (L.length === 1 ? ' paper' : ' papers') : 'No paper for this choice. Try another year or session.';
    $('#more').hidden = !cut;
    try { var u = ['s', 'n', 'y'].filter(function (k) { return st[k] !== 'All'; }).map(function (k) { return k + '=' + st[k]; }).join('&'); history.replaceState(null, '', location.pathname + (u ? '?' + u : '') + location.hash); } catch (e) {}
  }
  draw();

  function card(q) {
    return '<article class="card"><a class="pic" href="' + q.p + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><img src="' + q.th + '" alt="" loading="lazy" width="300" height="170"></a><div class="in"><h5>' + esc(q.t) + '</h5><p>' + esc(q.q) + '</p><div class="files' + (q.x ? '' : ' two') + '">' + (q.x ?
      '<span>Sheet</span>' + btn(q.p, 'PDF', q.t + ', sheet, PDF', 'main') + btn(q.x, 'PowerPoint', q.t + ', sheet, PowerPoint', '', true) +
      '<span>Key</span>' + btn(q.kp, 'PDF', q.t + ', answer key, PDF') + btn(q.kx, 'PowerPoint', q.t + ', answer key, PowerPoint', '', true) :
      btn(q.p, 'Sheet', q.t + ', sheet, PDF', 'main') + btn(q.kp, 'Answer key', q.t + ', answer key, PDF')) + '</div></div></article>';
  }
  $('#qlist').innerHTML = [['Comprehension', '15 points'], ['Language', '15 points'], ['Writing', '10 points']].map(function (s) {
    var L = D.practice.filter(function (q) { return q.sec === s[0]; }), kinds = L.map(function (q) { return q.k; }).filter(function (k, i, a) { return a.indexOf(k) === i; });
    return '<section class="part" id="p-' + s[0] + '"><h3>' + s[0] + ' · ' + s[1] + '</h3>' + '<div class="kinds">' + kinds.map(function (k) {
      var C = L.filter(function (q) { return q.k === k; });
      return '<div class="kind' + (C.length > 2 || kinds.length === 1 ? ' full' : '') + '">' + (kinds.length > 1 ? '<h4>' + k + '</h4>' : '') + '<div class="cards' + (C.length > 2 ? ' wide' : kinds.length === 1 ? ' pair' : '') + '">' + C.map(card).join('') + '</div></div>';
    }).join('') + '</div></section>';
  }).join('');
  // the header shows which list you are in
  var links = [].slice.call(document.querySelectorAll('.jump a')), secs = links.map(function (a) { return $(a.getAttribute('href')); }), wait = 0;
  function where() {
    wait = 0; var on = -1; secs.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * .4) on = i; });
    links.forEach(function (a, i) { if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (!wait) wait = requestAnimationFrame(where); }, { passive: true }); where();
  if (/^#p-/.test(location.hash)) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
})();
