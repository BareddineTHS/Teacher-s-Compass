/* Record book maker · the tool around the pages: the form, the preview, saving on the device, the download. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function h(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ------------------------------------------------------------ saving on this device */
  var DB = (function () {
    var mem = {}, dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        try {
          var r = indexedDB.open('tc-recordbook', 1);
          r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
          r.onsuccess = function () { res(r.result); };
          r.onerror = r.onblocked = function () { res(null); };
        } catch (e) { res(null); }
      });
      return dbp;
    }
    function tx(mode, fn) {
      return open().then(function (db) {
        if (!db) { var o = fn(null); return o && o.result; }
        return new Promise(function (res, rej) {
          var t = db.transaction('kv', mode), out = fn(t.objectStore('kv'));
          t.oncomplete = function () { res(out && out.result); };
          t.onerror = t.onabort = function () { rej(t.error || new Error('save')); };
        });
      });
    }
    return {
      get: function (k) { return tx('readonly', function (s) { return s ? s.get(k) : { result: mem[k] }; }); },
      set: function (k, v) { return tx('readwrite', function (s) { if (s) s.put(v, k); else mem[k] = v; }); },
      clear: function () { return tx('readwrite', function (s) { if (s) s.clear(); else mem = {}; }); }
    };
  })();

  function defaults() {
    return {
      v: 1, savedAt: 0, started: false, theme: 'atlas', year: '2026/2027', logo: 'fr', photo: '', pics: { cover: '', part: '', coverAt: 't', partAt: 't' }, slots: 'b', duplex: false, size: 'a4', quote: '', rulesText: '',
      t: { title: '', name: '', subject: 'English', level: 'hs', school: '', dir: '', acad: '', city: '', ppr: '', recruit: '', grade: '', phone: '', email: '' },
      classes: [], tt: {}, nextId: 1,
      p: { quote: true, info: true, calendar: true, holidays: true, timetable: true, plan: true, rules: true, meetings: true, visits: true, lists: true, attendance: true, grades: true, tests: 3, testPlan: true, reports: 4, daily: 180, layout: 'b4', visas: true, planSets: 1, pageNums: false, reflect: true, notes: 4, dividers: true, back: true, attSheets: 1, blankClasses: 4 }
    };
  }
  var LAYOUTS = ['b2', 'b3', 'b4', 't5', 't7'], MAXDAILY = 450, WEEKS = 34;
  /* keep only what the maker knows, with the right kind of value; nothing is shortened */
  function tidy(raw) {
    var d = defaults(), k;
    if (!raw || typeof raw !== 'object') return d;
    ['theme', 'year', 'logo', 'slots', 'size', 'quote', 'rulesText'].forEach(function (k) { if (typeof raw[k] === 'string') d[k] = raw[k]; });
    if (typeof raw.photo === 'string' && /^data:image\/jpeg;base64,/.test(raw.photo)) d.photo = raw.photo;
    if (raw.pics && typeof raw.pics === 'object') ['cover', 'part'].forEach(function (w) {
      if (typeof raw.pics[w] === 'string' && /^data:image\/jpeg;base64,/.test(raw.pics[w])) d.pics[w] = raw.pics[w];
      if (/^[tmb]$/.test(raw.pics[w + 'At'])) d.pics[w + 'At'] = raw.pics[w + 'At'];
    });
    d.started = !!raw.started; d.duplex = !!raw.duplex;
    if (raw.t && typeof raw.t === 'object') for (k in d.t) if (typeof raw.t[k] === 'string') d.t[k] = raw.t[k];
    if (raw.p && typeof raw.p === 'object') for (k in d.p) if (typeof raw.p[k] === typeof d.p[k] && (typeof d.p[k] !== 'number' || isFinite(raw.p[k]))) d.p[k] = raw.p[k];
    if (raw.p && typeof raw.p === 'object' && typeof raw.p.layout !== 'string' && raw.p.perPage) {     // work saved before the layouts were one list
      d.p.layout = raw.p.dailyStyle === 'register' ? (raw.p.perPage > 2 ? 't7' : 't5') : 'b' + raw.p.perPage;
      if (typeof raw.p.daily !== 'number') d.p.daily = 60;
    }
    if (LAYOUTS.indexOf(d.p.layout) < 0) d.p.layout = 'b4';
    d.p.daily = Math.max(0, Math.min(MAXDAILY, Math.round(d.p.daily)));
    d.savedAt = +raw.savedAt || 0;
    if (Array.isArray(raw.classes)) raw.classes.forEach(function (c) {
      if (!c || typeof c !== 'object') return;
      d.classes.push({ id: typeof c.id === 'string' ? c.id : 'c' + (d.nextId++), name: String(c.name || ''), level: String(c.level || ''), book: String(c.book || ''), students: String(c.students || '') });
    });
    d.nextId = Math.max(d.nextId, (parseInt(raw.nextId, 10) || 1), d.classes.length + 1);
    if (raw.tt && typeof raw.tt === 'object') for (k in raw.tt) if (/^[0-5]-[0-7]$/.test(k) && typeof raw.tt[k] === 'string') d.tt[k] = raw.tt[k];
    if (!RB.themes.some(function (t) { return t.key === d.theme; })) d.theme = 'atlas';
    return d;
  }

  var S = defaults(), built = null, saveT = null, renderT = null, lastSave = Promise.resolve();
  var chan = window.BroadcastChannel ? new BroadcastChannel('tc-recordbook') : null;

  function saveNow() {
    clearTimeout(saveT); saveT = null;
    S.savedAt = Date.now();
    var copy = JSON.parse(JSON.stringify(S));
    lastSave = DB.set('state', copy).then(function () {
      $('saved').className = ''; $('saved').textContent = '✓ Saved on this device';
      if (chan) chan.postMessage('saved');
    }, function () {
      $('saved').className = 'bad'; $('saved').textContent = 'Not saved: this device refused. Use “Save my work to a file”.';
    });
    quickCopy();
    return lastSave;
  }
  function quickCopy() {
    try { var lite = JSON.parse(JSON.stringify(S)); lite.photo = ''; lite.pics.cover = lite.pics.part = ''; localStorage.setItem('tc-recordbook-lite', JSON.stringify(lite)); } catch (e) { /* private mode, or full */ }
  }
  function changed(structure) {
    S.savedAt = Date.now(); quickCopy();
    clearTimeout(saveT); saveT = setTimeout(saveNow, 700);
    clearTimeout(renderT); renderT = setTimeout(renderPreview, 220);
    if (structure) renderPanel();
    else sums();
    if (guide) guide.soon();
  }
  window.addEventListener('pagehide', function () { if (saveT) saveNow(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && saveT) saveNow(); });
  if (chan) chan.onmessage = function () {
    if (!document.hidden) return;                      // the tab in use keeps its own work
    DB.get('state').then(function (st) { if (st) { S = tidy(st); afterLoad(); } });
  };

  /* what the pages are drawn from: the state, with timetable cells turned into class names and rules into a list */
  function view() {
    var names = {}, tt = {}, k;
    S.classes.forEach(function (c) { names[c.id] = c.name || 'Class'; });
    for (k in S.tt) if (names[S.tt[k]]) tt[k] = names[S.tt[k]];
    var v = Object.assign({}, S, { tt: tt });
    v.rules = S.rulesText.split(/\r?\n/).map(function (r) { return r.trim(); }).filter(Boolean);
    return v;
  }
  function theme() { return RB.theme(S.theme); }

  /* photographs of the designs: a light copy for the screen, the sharp one only when the PDF is made */
  var photoState = {};
  function ensurePhotos(key, which, full) {
    var T = RB.theme(key), jobs = [];
    if (!T.photos) return Promise.resolve(false);
    which.forEach(function (w) {
      var k = 'ph-' + T.key + '-' + w, want = full ? 2 : 1;
      if ((photoState[k] || 0) >= want) return;
      jobs.push(RBE.addImage(k, T.photos[w] + (full ? '.jpg' : '.s.jpg')).then(function () { photoState[k] = Math.max(photoState[k] || 0, want); }));
    });
    return Promise.all(jobs).then(function () { return jobs.length > 0; });
  }

  /* ------------------------------------------------------------ gallery */
  function coverSvg(key, withLogo) {
    var v = view(); v.theme = key; if (!withLogo) v.logo = 'none';
    var X = RB.context(v), g = new RBE.G(); X.T.cover(g, X);
    return RBE.svg(g);
  }
  function showGallery() {
    $('gallery').hidden = false; $('editor').hidden = true; $('tabs').hidden = true; $('tools').hidden = true; closeMenus();
    $('resume').hidden = !S.started;
    if (guide) guide.update();
    $('cards').innerHTML = RB.themes.map(function (t, i) {
      return '<article class="card" style="animation-delay:' + (i * 50) + 'ms"><button type="button" class="cov" data-pick="' + t.key + '" aria-label="Use the ' + t.name + ' design">' + coverSvg(t.key, true) + '</button>' +
        '<span class="tag">' + (t.photo ? 'With photographs' : t.bw ? 'Black and white, picture optional' : 'Picture optional') + '</span><h2>' + t.name + '</h2><p>' + h(t.blurb) + '</p>' +
        '<button type="button" class="btn line" data-pick="' + t.key + '">' + (S.started && S.theme === t.key ? 'Continue with this design' : 'Use this design') + '</button></article>';
    }).join('');
    window.scrollTo(0, 0);
  }
  function showEditor() {
    $('gallery').hidden = true; $('editor').hidden = false; $('tabs').hidden = false; $('tools').hidden = false;
    renderPanel(); renderPreview(); window.scrollTo(0, 0);
    if (guide) guide.update();
    ensurePhotos(S.theme, ['part'], false).then(function (got) { if (got) renderPreview(); }, function () {});
  }

  /* ------------------------------------------------------------ the form */
  var openSteps = { you: true };
  var AFTER = { design: ['you', 'you and your school'], you: ['classes', 'my classes'], classes: ['tt', 'timetable'], tt: ['pages', 'pages'], pages: ['get', 'download'] };
  function field(label, key, o) {
    o = o || {};
    var v = key.split('.').reduce(function (a, k) { return a[k]; }, S);
    if (o.options) return '<label class="f"><span>' + label + '</span><select data-k="' + key + '">' + o.options.map(function (op) { return '<option value="' + h(op[0]) + '"' + (op[0] === v ? ' selected' : '') + '>' + h(op[1]) + '</option>'; }).join('') + '</select></label>';
    if (o.area) return '<label class="f"><span>' + label + '</span><textarea data-k="' + key + '" placeholder="' + h(o.ph || '') + '" rows="' + (o.rows || 5) + '" dir="auto">' + h(v) + '</textarea></label>';
    return '<label class="f"><span>' + label + '</span><input type="' + (o.type || 'text') + '" data-k="' + key + '" value="' + h(v) + '" placeholder="' + h(o.ph || '') + '" autocomplete="' + (o.ac || 'off') + '" dir="auto"' + (o.list ? ' list="' + o.list + '"' : '') + '></label>';
  }
  function tick(label, key, small) {
    var v = key.split('.').reduce(function (a, k) { return a[k]; }, S);
    return '<label class="opt"><input type="checkbox" data-k="' + key + '"' + (v ? ' checked' : '') + '><span>' + label + (small ? '<small>' + small + '</small>' : '') + '</span></label>';
  }
  function stepper(label, key, min, max, inc, small) {
    var v = key.split('.').reduce(function (a, k) { return a[k]; }, S);
    return '<div class="num-row"><span>' + label + (small ? '<small data-small="' + key + '">' + small + '</small>' : '') + '</span><span class="stepper"><button type="button" data-step="' + key + '" data-d="' + (-inc) + '" data-min="' + min + '" data-max="' + max + '" aria-label="Fewer">−</button><output data-out="' + key + '">' + v + '</output><button type="button" data-step="' + key + '" data-d="' + inc + '" data-min="' + min + '" data-max="' + max + '" aria-label="More">+</button></span></div>';
  }
  function step(id, n, title, body) {
    return '<details class="step" data-step-id="' + id + '"' + (openSteps[id] ? ' open' : '') + '><summary><span class="num" data-num="' + id + '"></span>' + title + '<span class="sum" data-sum="' + id + '"></span></summary><div class="body">' + body + (AFTER[id] ? '<button type="button" class="btn gold step-next" data-act="open-' + AFTER[id][0] + '">Next: ' + AFTER[id][1] + ' ›</button>' : '') + '</div></details>';
  }
  function classCard(c, i) {
    return '<div class="cls" data-cls="' + c.id + '"><div class="cls-head"><b>Class ' + (i + 1) + '</b><button type="button" class="link" data-del="' + c.id + '">Remove</button></div>' +
      '<div class="row2">' + field('Name of the class', 'classes.' + i + '.name', { ph: 'TC-1, 1BAC-2, 3APIC-4 …' }) + field('Level and stream', 'classes.' + i + '.level', { ph: 'Common Core, Sciences' }) + '</div>' +
      field('Textbook', 'classes.' + i + '.book', { ph: 'Choose or type', list: 'books' }) +
      field('Students <span data-count="' + c.id + '"></span>', 'classes.' + i + '.students', { area: true, rows: 6, ph: 'One student per line.\nYou can paste the whole list from Excel or from Massar.' }) +
      '<p class="hint tight">Row numbers, Massar codes, dates and the heading line are left out by themselves.</p>' +
      '<div class="clean" data-clean="' + c.id + '" hidden><b>The names as they will be printed</b><ol></ol></div></div>';
  }
  function ttGrid() {
    if (!S.classes.length) return '<p class="hint">Add your classes first, under “My classes and students”. Then tap the hours here to place each class. Or leave the timetable empty and fill it in by hand after printing.</p>';
    var slots = RB.SLOTS[S.slots] || RB.SLOTS.b, names = {}, o = '<table class="grid-tt"><tr><th></th>' + RB.DAYS.map(function (d) { return '<th>' + d.slice(0, 3) + '</th>'; }).join('') + '</tr>';
    S.classes.forEach(function (c) { names[c.id] = c.name || 'Class'; });
    for (var s = 0; s < 8; s++) {
      if (s === 4) o += '<tr class="gap"><td colspan="7"></td></tr>';
      o += '<tr><th>' + h((slots[s] || (s < 4 ? 'Morning ' + (s + 1) : 'Afternoon ' + (s - 3))).replace(' – ', '–')) + '</th>';
      for (var d = 0; d < 6; d++) { var id = S.tt[d + '-' + s], nm = names[id]; o += '<td><button type="button" data-tt="' + d + '-' + s + '"' + (nm ? ' class="set"' : '') + ' aria-label="' + RB.DAYS[d] + ' hour ' + (s + 1) + '">' + h(nm || '') + '</button></td>'; }
      o += '</tr>';
    }
    return o + '</table><p class="hint">Tap an hour to place a class. Tap again for the next class, and once more to empty it.</p>';
  }
  var BOOKS = ['Outlook', 'Visa to the World', 'Gateway to English 1', 'Ticket to English 1', 'Insight into English 1', 'Gateway to English 2', 'Ticket to English 2', 'Insight into English 2', 'Al Massar', 'Focus', 'Spotlight on English 1', 'Spotlight on English 2', 'Spotlight on English 3'];
  function renderPanel() {
    var p = $('panel'), scroll = p.scrollTop;
    Array.prototype.forEach.call(p.querySelectorAll('details.step'), function (d) { openSteps[d.dataset.stepId] = d.open; });
    var years = [['2026/2027', '2026 / 2027'], ['2027/2028', '2027 / 2028'], ['2025/2026', '2025 / 2026']];
    var html = '<datalist id="books">' + BOOKS.map(function (b) { return '<option value="' + b + '">'; }).join('') + '</datalist>';
    html += step('design', 1, 'Design', '<div class="minis">' + RB.themes.map(function (t) { return '<button type="button" class="mini' + (t.key === S.theme ? ' on' : '') + '" data-theme="' + t.key + '">' + coverSvg(t.key, false) + '<span>' + t.name + '</span></button>'; }).join('') + '</div><p class="hint" id="themeBlurb"></p><div id="pics">' + picRows() + '</div>');
    html += step('you', 2, 'You and your school',
      '<p class="hint">Everything here is optional. What you leave empty becomes a line to fill in by hand.</p>' +
      '<div class="row3">' + field('Title', 't.title', { options: [['', 'None'], ['Mr', 'Mr'], ['Ms', 'Ms'], ['Mrs', 'Mrs']] }) + field('Full name', 't.name', { ac: 'name' }) + '</div>' +
      '<div class="row2">' + field('Subject', 't.subject') + field('Cycle', 't.level', { options: [['hs', 'High school'], ['ms', 'Middle school'], ['', 'Do not show']] }) + '</div>' +
      field('School', 't.school', { ph: 'Ibn Khaldoun High School' }) +
      field('Provincial directorate', 't.dir', { ph: 'Provincial Directorate of …' }) +
      field('Regional academy', 't.acad', { ph: 'Regional Academy of …' }) +
      '<div class="row2 logo">' + field('School year', 'year', { options: years }) + field('Ministry logo', 'logo', { options: [['fr', 'Arabic and French'], ['am', 'Arabic and Amazigh'], ['none', 'No logo']] }) + '</div>' +
      '<p class="grp">For the information card</p>' +
      '<div class="row2">' + field('Town or commune', 't.city') + field('Professional number (PPR)', 't.ppr') + '</div>' +
      '<div class="row2">' + field('Date of recruitment', 't.recruit') + field('Grade and step', 't.grade') + '</div>' +
      '<div class="row2">' + field('Phone', 't.phone', { type: 'tel', ac: 'tel' }) + field('Email', 't.email', { type: 'email', ac: 'email' }) + '</div>' +
      '<div class="photo-row"><div class="pic" id="pic"' + (S.photo ? ' style="background-image:url(' + S.photo + ')"' : '') + '></div><div><button type="button" class="btn line" data-act="photo">' + (S.photo ? 'Change my photo' : 'Add my photo') + '</button> ' + (S.photo ? '<button type="button" class="link" data-act="photo-del">Remove</button>' : '') + '<p class="hint">Optional. Only on the information card.</p></div></div>');
    html += step('classes', 3, 'My classes and students',
      '<p class="hint">Each class gets its own list, attendance register and marks sheets, with the names already printed. With no classes, you get empty sheets to fill in by hand.</p>' +
      S.classes.map(classCard).join('') +
      '<p style="margin:12px 0 0"><button type="button" class="btn line" data-act="add-class">+ Add a class</button></p>' +
      (S.classes.length ? '' : stepper('Empty sets of class pages', 'p.blankClasses', 1, 12, 1, 'One set for each class you teach')) +
      '<p class="privacy small"><span aria-hidden="true">🔒</span> Student names are kept only on this device. They are never sent anywhere.</p>');
    html += step('tt', 4, 'Timetable', field('Hours', 'slots', { options: [['b', '8:30 to 12:30 and 2:30 to 6:30'], ['a', '8:00 to 12:00 and 2:00 to 6:00'], ['c', 'Leave the hours empty']] }) + '<div id="ttBox">' + ttGrid() + '</div>');
    html += step('pages', 5, 'Pages in my record book',
      '<p class="grp">Daily lesson record</p>' +
      field('Lessons on each page', 'p.layout', { options: layoutOptions() }) +
      stepper('Pages', 'p.daily', 0, MAXDAILY, 10, ' ') +
      '<div class="suggest" id="dailyTip"></div>' +
      tick('Boxes for the inspector\'s remarks, the headmaster\'s remarks and my own notes', 'p.visas') +
      '<p class="grp">The teacher</p>' +
      tick('Information card', 'p.info') + tick('School calendar', 'p.calendar') + tick('Holidays', 'p.holidays') + tick('Timetable and classes', 'p.timetable') + tick('Yearly plan, two semesters for each level', 'p.plan', 'The levels come from your classes in step 3.') + (S.classes.some(function (c) { return (c.level || c.book || '').trim(); }) ? '' : stepper('Levels I teach', 'p.planSets', 1, 6, 1, 'One yearly plan for each')) + tick('Classroom rules', 'p.rules') + tick('Meetings and leave', 'p.meetings') + tick('Inspector\'s visits and headmaster\'s remarks', 'p.visits') +
      '<p class="grp">My classes</p>' +
      tick('Class lists', 'p.lists') + tick('Attendance registers', 'p.attendance') + stepper('Attendance sheets', 'p.attSheets', 1, 4, 1, 'For each class, each semester. One sheet holds 30 lessons.') + tick('Marks sheets', 'p.grades') + stepper('Tests each semester', 'p.tests', 2, 4, 1, '') +
      '<p class="grp">Assessment</p>' +
      tick('Tests plan', 'p.testPlan') + stepper('Test report pages', 'p.reports', 0, 30, 1, 'Results and remedial work, one for each test and class') +
      '<p class="grp">Extras</p>' +
      tick('Opening page with a quotation', 'p.quote') + tick('A title page before each part', 'p.dividers') + tick('My goals and semester reviews', 'p.reflect') + stepper('Notes pages', 'p.notes', 0, 40, 2, '') + tick('Back cover', 'p.back') + tick('Page numbers', 'p.pageNums', 'Small, at the foot of the page. They appear in the PDF.') +
      '<p class="grp">My own words</p>' +
      field('Quotation on the opening page', 'quote', { area: true, rows: 3, ph: RB.DEFAULT_QUOTE }) +
      field('Classroom rules, one per line', 'rulesText', { area: true, rows: 6, ph: RB.DEFAULT_RULES.join('\n') }) +
      '<p class="hint">Leave these empty to keep the ones shown on the pages. Arabic works too.</p>');
    html += step('get', 6, 'Download',
      '<p class="hint" id="getSum"></p><p style="margin:12px 0 0"><button type="button" class="btn gold big wide" data-act="pdf">Download my record book</button></p>' +
      '<p class="hint">You choose A4 or A3 next. The PDF is made on your device: it is small, and sharp at any size.</p>' +
      '<p class="grp">Keep or move my work</p><p class="hint">Your work is saved on this device by itself. To carry on from another phone or computer, save it to a file and open that file there.</p>' +
      '<div class="keep"><button type="button" class="btn line" data-act="backup">Save my work to a file</button><button type="button" class="btn line" data-act="restore">Continue from a saved file</button><button type="button" class="link danger" data-act="reset">Start again from empty</button></div>');
    p.innerHTML = html;
    p.scrollTop = scroll;
    sums();
  }
  /* pictures in the designs without photographs: none unless the teacher adds one, two at most */
  var PICS = [['cover', 'On the cover'], ['part', 'On the first title page']];
  function picRows() {
    if (theme().photo) return '<p class="hint">This design already has its own photographs.</p>';
    return '<p class="grp">Pictures, only if you want them</p>' + PICS.map(function (q) {
      var w = q[0], src = S.pics[w];
      return '<div class="photo-row"><div class="pic"' + (src ? ' style="background-image:url(' + src + ')"' : '') + '></div><div><b>' + q[1] + '</b><br><button type="button" class="btn line" data-act="pic-' + w + '">' + (src ? 'Change' : '+ Add a picture') + '</button> ' +
        (src ? '<button type="button" class="link" data-act="picdel-' + w + '">Remove</button>' + field('If it is cut, keep', 'pics.' + w + 'At', { options: [['t', 'the top'], ['m', 'the middle'], ['b', 'the bottom']] }) : '') + '</div></div>';
    }).join('') + '<p class="hint">You, your school or your classroom. The page makes room for it. Without a picture, the design stays as it is.</p>';
  }
  /* the sharp copy goes in the PDF, a light one on the screen */
  function loadPic(w) {
    return RBE.addImage('pic-' + w, S.pics[w]).then(function (im) {
      return new Promise(function (res) {
        var el = new Image();
        el.onload = function () { var k = Math.min(1, 800 / Math.max(im.w, im.h)), cv = document.createElement('canvas'); cv.width = Math.round(im.w * k); cv.height = Math.round(im.h * k); cv.getContext('2d').drawImage(el, 0, 0, cv.width, cv.height); im.url = cv.toDataURL('image/jpeg', 0.85); res(); };
        el.onerror = res; el.src = im.url;
      });
    });
  }
  /* hours taught each week: from the timetable when it is filled, else the usual full timetable of the cycle */
  function hoursWeek() {
    var n = Object.keys(view().tt).length;
    return n ? { h: n, mine: true } : { h: S.t.level === 'ms' ? 24 : 21, mine: false };
  }
  function layoutOptions() {
    var h = hoursWeek().h * WEEKS;
    return [['b2', '2 lessons, most room'], ['b3', '3 lessons'], ['b4', '4 lessons, compact'], ['t5', '5 lessons, one table'], ['t7', '7 lessons, one table']].map(function (o) {
      return [o[0], o[1] + ' · ' + Math.ceil(h / +o[0][1]) + ' pages a year'];
    });
  }
  function totalStudents() { return S.classes.reduce(function (n, c) { return n + RB.students(c).length; }, 0); }
  function sums() {
    function set(id, t) { var e = document.querySelector('[data-sum="' + id + '"]'); if (e) e.textContent = t; }
    set('design', theme().name);
    var D = done();
    Array.prototype.forEach.call(document.querySelectorAll('[data-num]'), function (e) { var k = e.dataset.num, ok = k === 'design' || (k === 'classes' ? D.classes && D.lists : D[k]); e.className = 'num ' + (ok ? 'done' : 'open'); e.textContent = ok ? '✓' : k === 'get' ? '↓' : ''; });
    set('you', [S.t.title, S.t.name].filter(Boolean).join(' '));
    var ns = totalStudents();
    set('classes', S.classes.length ? S.classes.length + (S.classes.length === 1 ? ' class' : ' classes') + (ns ? ', ' + ns + ' students' : '') : 'None yet');
    set('tt', Object.keys(view().tt).length ? Object.keys(view().tt).length + ' hours' : '');
    var b = $('themeBlurb'); if (b) b.textContent = theme().blurb;
    S.classes.forEach(function (c) { var e = document.querySelector('[data-count="' + c.id + '"]'), n = RB.students(c).length; if (e) e.textContent = n ? '· ' + n : '';
      var box = document.querySelector('[data-clean="' + c.id + '"]');
      if (box) { var ol = box.lastChild; box.hidden = !n; ol.textContent = ''; RB.students(c).forEach(function (nm) { var li = document.createElement('li'), sp = document.createElement('bdi'); sp.textContent = nm; li.appendChild(sp); ol.appendChild(li); }); }
    });
    var sm = document.querySelector('[data-small="p.daily"]'), hw = hoursWeek(), les = RB.lessons(S.p), per = RB.perPage(S.p);
    if (sm) sm.textContent = S.p.daily ? 'Room for ' + les + ' lessons: about ' + Math.max(1, Math.round(les / hw.h)) + ' weeks at ' + hw.h + ' hours a week' + (hw.mine ? '' : ' (a full timetable)') : 'No daily pages';
    var tip = $('dailyTip');
    if (tip) {
      var need = Math.min(MAXDAILY, Math.ceil(hw.h * WEEKS / per)), light = Math.ceil(hw.h * WEEKS / 5);
      var t = (hw.mine ? 'Your timetable has ' + hw.h + ' hours a week. ' : 'A full timetable is about ' + hw.h + ' hours a week. ') + 'A school year of about ' + WEEKS + ' teaching weeks is ' + (hw.h * WEEKS) + ' lessons: <b>' + need + ' pages</b> with this layout.';
      if (S.p.daily !== need) t += ' <button type="button" class="link" data-fit="' + need + '">Use ' + need + ' pages</button>';
      if (per < 5) t += '<br>To print less: “5 lessons, one table” needs ' + light + ' pages for the same year.';
      tip.innerHTML = t;
    }
    Array.prototype.forEach.call(document.querySelectorAll('select[data-k="p.layout"] option'), function (o, i) { o.textContent = layoutOptions()[i][1]; });
  }

  function setKey(key, val) {
    var parts = key.split('.'), o = S;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    var last = parts[parts.length - 1];
    if (typeof o[last] === 'number') val = parseInt(val, 10);
    o[last] = val;
  }
  $('panel').addEventListener('input', function (e) {
    var k = e.target.dataset.k; if (!k) return;
    var lessonsBefore = k === 'p.layout' ? RB.lessons(S.p) : 0;
    setKey(k, e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    if (k === 'p.layout') {                               // the same number of lessons, on more or fewer pages
      S.p.daily = Math.min(MAXDAILY, Math.ceil(lessonsBefore / RB.perPage(S.p)));
      var out = document.querySelector('[data-out="p.daily"]'); if (out) out.textContent = S.p.daily;
    }
    S.started = true;
    if (/^classes\.\d+\.name$/.test(k)) { var box = $('ttBox'); if (box) box.innerHTML = ttGrid(); }
    if (k === 'slots') $('ttBox').innerHTML = ttGrid();
    if (k === 'year' || k === 'logo' || k.indexOf('t.') === 0 || k.indexOf('pics.') === 0) refreshMinis();
    changed(false);
  });
  var miniT = null;
  function refreshMinis() {
    clearTimeout(miniT);
    miniT = setTimeout(function () { Array.prototype.forEach.call(document.querySelectorAll('.mini'), function (m) { m.firstChild.outerHTML = coverSvg(m.dataset.theme, false); }); }, 500);
  }
  $('panel').addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    e.stopPropagation();
    if (t.dataset.act !== 'pdf') closeMenus();
    if (t.dataset.theme) { pickTheme(t.dataset.theme, false); return; }
    if (t.dataset.fit) { S.p.daily = +t.dataset.fit; document.querySelector('[data-out="p.daily"]').textContent = S.p.daily; S.started = true; changed(false); return; }
    if (t.dataset.step) {
      var k = t.dataset.step, cur = k.split('.').reduce(function (a, q) { return a[q]; }, S), d = +t.dataset.d, v = Math.max(+t.dataset.min, Math.min(+t.dataset.max, cur + d));
      setKey(k, v); document.querySelector('[data-out="' + k + '"]').textContent = v; S.started = true; changed(false); return;
    }
    if (t.dataset.tt) {
      var ids = S.classes.map(function (c) { return c.id; }), i = ids.indexOf(S.tt[t.dataset.tt]), nx = ids[i + 1];
      if (nx) S.tt[t.dataset.tt] = nx; else delete S.tt[t.dataset.tt];
      var c = S.classes[i + 1]; t.textContent = c ? (c.name || 'Class') : ''; t.className = c ? 'set' : '';
      S.started = true; changed(false); return;
    }
    if (t.dataset.del) {
      var idx = S.classes.findIndex(function (c) { return c.id === t.dataset.del; }), gone = S.classes.splice(idx, 1)[0], ttOld = Object.assign({}, S.tt);
      for (var q in S.tt) if (S.tt[q] === gone.id) delete S.tt[q];
      changed(true);
      toast('Class removed.', 'Undo', function () { S.classes.splice(idx, 0, gone); S.tt = ttOld; changed(true); });
      return;
    }
    act(t.dataset.act);
  });
  var JUMP = { design: /^Cover/, you: /^Cover/, classes: /^(Class list|Attendance|Marks)/, tt: /^Timetable/, pages: /^Daily lesson/ };
  $('panel').addEventListener('toggle', function (e) {
    var id = e.target.dataset && e.target.dataset.stepId; if (!id) return;
    openSteps[id] = e.target.open;
    if (!e.target.open || !JUMP[id] || !built || innerWidth <= 860 || !userToggled) return;
    for (var i = 0; i < built.sheets.length; i++) if (JUMP[id].test(built.sheets[i].label)) {
      var el = $('sheets').children[i]; if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (innerWidth >= 1200 ? 134 : 76), behavior: 'smooth' });
      break;
    }
  }, true);
  var userToggled = false;
  $('panel').addEventListener('pointerdown', function (e) { if (e.target.closest('summary')) { userToggled = true; setTimeout(function () { userToggled = false; }, 600); } });

  function pickTheme(key, fromGallery) {
    var T = RB.theme(key);
    S.theme = T.key; S.started = true;
    if (fromGallery) showEditor();
    else {
      Array.prototype.forEach.call(document.querySelectorAll('.mini'), function (m) { m.classList.toggle('on', m.dataset.theme === key); });
      if ($('pics')) $('pics').innerHTML = picRows();
      ensurePhotos(key, ['part'], false).then(function (got) { if (got) renderPreview(); }, function () {});
    }
    changed(false);
  }

  /* ------------------------------------------------------------ the pages on screen */
  var io = null;
  /* nothing is cut in silence: what does not fit is named on the page and again before the download */
  function cutNote(cuts) {
    var t = '';
    if (cuts && cuts.length) t = 'Too long to print in full: ' + cuts.slice(0, 3).map(function (c) { return '“' + (c.length > 60 ? c.slice(0, 57) + '…' : c) + '”'; }).join(', ') + (cuts.length > 3 ? ' and ' + (cuts.length - 3) + ' more' : '') + '. Shorten ' + (cuts.length > 1 ? 'them' : 'it') + ' before you download.';
    ['cutTop', 'cutPdf'].forEach(function (id) { var e = $(id); if (e) { e.hidden = !t; e.textContent = t; } });
  }
  function renderPreview() {
    if ($('editor').hidden) return;
    built = RB.build(view());
    var box = $('sheets'), n = built.pages.length;
    $('pvTotal').textContent = 'Your record book: ' + n + ' pages';
    var cnt = $('pdfCount'); if (cnt) cnt.textContent = '· ' + n + ' pages';
    cutNote(built.cuts);
    var gs = $('getSum'); if (gs) gs.textContent = 'Your record book has ' + n + ' pages in the ' + theme().name + ' design.';
    if (io) io.disconnect();
    io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var el = en.target, s = built.sheets[+el.dataset.i]; if (!s) return;
        if (en.isIntersecting) { if (el._page !== s.page) { el.querySelector('.pg').innerHTML = RBE.svg(s.page); el._page = s.page; } }
        else if (el._page && Math.abs(en.boundingClientRect.top) > 6000) { el.querySelector('.pg').innerHTML = ''; el._page = null; }
      });
    }, { rootMargin: '900px 0px' });
    while (box.children.length > built.sheets.length) box.removeChild(box.lastChild);
    built.sheets.forEach(function (s, i) {
      var el = box.children[i];
      if (!el) { el = document.createElement('figure'); el.innerHTML = '<figcaption><b></b><span class="n"></span></figcaption><div class="pg"></div>'; box.appendChild(el); }
      el.dataset.i = i; el.className = 'sheet' + (s.n > 1 ? ' stack' : '');
      el.firstChild.firstChild.textContent = s.label;
      var badge = el.firstChild.lastChild; badge.textContent = s.n + ' pages'; badge.hidden = s.n < 2;
      if (el._page) { var r = el.getBoundingClientRect(); if (r.bottom > -900 && r.top < innerHeight + 900) { el.querySelector('.pg').innerHTML = RBE.svg(s.page); el._page = s.page; } else { el.querySelector('.pg').innerHTML = ''; el._page = null; } }
      io.observe(el);
    });
  }

  /* hand a file to the visitor: the browser's own download, or the host's save box when the page is shown inside Claude */
  var hostSave = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { hostSave = d; }, function () {});
  function saveFile(name, blob) {
    name = name.replace(/[\\/:*?"<>|]/g, ' ');
    if (hostSave) return hostSave.save({ filename: name, data: blob });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return Promise.resolve();
  }

  /* ------------------------------------------------------------ download */
  var busy = false;
  function download() {
    if (busy) return; busy = true;
    var btn = document.querySelector('[data-act="pdf-go"]'), old = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Making your PDF …';
    var b, a3 = S.size === 'a3', name;
    setTimeout(function () {
      ensurePhotos(S.theme, ['cover', 'part'], true).then(function () {      // the sharp photographs, fetched once
        b = RB.build(view());
        name = 'Record Book ' + b.X.year.replace(/\s*\/\s*/, '-') + (b.X.name ? ' - ' + b.X.name : '') + (a3 ? ' (A3)' : '') + '.pdf';
        return RBE.pdf(b.pages, { scale: a3 ? Math.SQRT2 : 1, title: name.replace(/\.pdf$/, '') });
      }).then(function (blob) {
        window.RB_LAST_PDF = blob;
        return saveFile(name, blob).then(function () { return blob; });
      }).then(function (blob) {
        $('pdfNote').textContent = 'Done: ' + b.pages.length + ' pages, ' + (blob.size / 1048576 < 0.1 ? Math.round(blob.size / 1024) + ' KB' : (blob.size / 1048576).toFixed(1) + ' MB') + '. Look in your downloads.';
        toast('Your record book is in your downloads.'); guide.got();
      }).catch(function (e) {
        $('pdfNote').textContent = e && e.code ? (e.code === 'declined' ? 'Not saved: you closed the save box.' : 'The file could not be saved from this view. Open the page in your browser and try again.') : 'The PDF could not be made on this device. Try another browser, such as Chrome.';
        console.error(e);
      }).then(function () { busy = false; btn.disabled = false; btn.innerHTML = old; });
    }, 30);
  }

  /* ------------------------------------------------------------ menus, dialogs */
  function closeMenus() { $('menu').hidden = true; $('pdfMenu').hidden = true; }
  var toastT = null;
  function toast(msg, actLabel, fn) {
    var t = $('toast'); clearTimeout(toastT);
    t.innerHTML = '<span>' + h(msg) + '</span>' + (actLabel ? '<button type="button">' + h(actLabel) + '</button>' : '');
    t.hidden = false;
    if (actLabel) t.querySelector('button').onclick = function () { t.hidden = true; fn(); };
    toastT = setTimeout(function () { t.hidden = true; }, actLabel ? 9000 : 3500);
  }
  function ask(title, text, yes, fn, danger) {
    $('modalBox').innerHTML = '<h2>' + h(title) + '</h2><p class="muted">' + h(text) + '</p><div class="acts"><button type="button" class="btn line" data-m="no">Cancel</button><button type="button" class="btn gold" data-m="yes">' + h(yes) + '</button></div>';
    $('modal').hidden = false;
    $('modalBox').querySelector('[data-m=no]').onclick = function () { $('modal').hidden = true; };
    $('modalBox').querySelector('[data-m=yes]').onclick = function () { $('modal').hidden = true; fn(); };
    $('modalBox').querySelector('[data-m=no]').focus();
  }
  function act(a) {
    if (!a) return;
    if (a === 'designs') { if (saveT) saveNow(); showGallery(); }
    else if (a === 'more') { var m = $('menu'), was = m.hidden; closeMenus(); m.hidden = !was; }
    else if (a === 'pdf') {
      var pm = $('pdfMenu'), w = pm.hidden; closeMenus(); pm.hidden = !w;
      $('duplex').checked = S.duplex; $('pdfNote').textContent = 'The file is made on your device and saved in your downloads.';
      Array.prototype.forEach.call(pm.querySelectorAll('[data-size]'), function (b) { b.classList.toggle('on', b.dataset.size === S.size); });
      var bb = RB.build(view()); cutNote(bb.cuts); $('pdfCount').textContent = '· ' + bb.pages.length + ' pages';
    }
    else if (/^open-/.test(a)) openStep(a.slice(5), true);
    else if (a === 'pdf-go') download();
    else if (a === 'add-class') { S.classes.push({ id: 'c' + (S.nextId++), name: '', level: '', book: '', students: '' }); S.started = true; openSteps.classes = true; changed(true); var last = document.querySelector('.cls:last-of-type input'); if (last) last.focus(); }
    else if (a === 'photo') { picFor = ''; $('filePhoto').click(); }
    else if (/^pic-/.test(a)) { picFor = a.slice(4); $('filePhoto').click(); }
    else if (/^picdel-/.test(a)) { var w = a.slice(7), was2 = S.pics[w]; S.pics[w] = ''; changed(true); toast('Picture removed.', 'Undo', function () { S.pics[w] = was2; changed(true); }); }
    else if (a === 'photo-del') { var old = S.photo; S.photo = ''; delete RBE.images.photo; changed(true); toast('Photo removed.', 'Undo', function () { S.photo = old; RBE.addImage('photo', old).then(function () { changed(true); }); }); }
    else if (a === 'backup') {
      closeMenus();
      var blob = new Blob([JSON.stringify({ app: 'tc-recordbook', v: 1, saved: new Date().toISOString(), state: S })], { type: 'application/json' });
      saveFile('My record book (saved work).json', blob).then(function () { toast('Saved to a file in your downloads. Keep it: it holds your students\' names.'); }, function () { toast('The file was not saved.'); });
    }
    else if (a === 'restore') { closeMenus(); $('fileBackup').click(); }
    else if (a === 'reset') {
      closeMenus();
      ask('Start again from empty?', 'This removes everything you typed here, your classes and your student lists, from this device. It cannot be undone.', 'Remove everything', function () {
        clearTimeout(saveT); saveT = null; S = defaults(); delete RBE.images.photo; guide.reset();
        try { localStorage.removeItem('tc-recordbook-lite'); } catch (e) { /* */ }
        DB.clear().then(function () { if (chan) chan.postMessage('saved'); showGallery(); });
      });
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-pick],[data-size],[data-tab]');
    if (!t) { if (!e.target.closest('.menu')) closeMenus(); return; }
    if (t.closest('#panel')) return;                    // the panel has its own handler
    if (t.dataset.pick) pickTheme(t.dataset.pick, true);
    else if (t.dataset.size) { S.size = t.dataset.size; Array.prototype.forEach.call(t.parentNode.children, function (b) { b.classList.toggle('on', b === t); }); changed(false); }
    else if (t.dataset.tab) { $('editor').dataset.tab = t.dataset.tab; Array.prototype.forEach.call($('tabs').querySelectorAll('[data-tab]'), function (b) { b.classList.toggle('on', b === t); }); window.scrollTo(0, 0); if (t.dataset.tab === 'preview') renderPreview(); }
    else act(t.dataset.act);
  });
  $('resume').addEventListener('click', showEditor);
  $('duplex').addEventListener('change', function () { S.duplex = this.checked; changed(false); $('pdfCount').textContent = '· ' + RB.build(view()).pages.length + ' pages'; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); $('modal').hidden = true; } });

  /* a file that was only partly copied opens as an empty or half grey picture: is its end missing? */
  function cutOff(file) {
    if (!file.arrayBuffer) return Promise.resolve(false);
    return file.arrayBuffer().then(function (b) {
      var u = new Uint8Array(b), i = 2, n = u.length;
      if (u[0] === 0xFF && u[1] === 0xD8) {
        while (i < n - 4 && u[i] === 0xFF && u[i + 1] !== 0xDA) i += u[i + 1] === 0xFF ? 1 : 2 + (u[i + 2] << 8 | u[i + 3]);
        for (; i < n - 1; i++) if (u[i] === 0xFF && u[i + 1] === 0xD9) return false;
        return true;
      }
      if (u[0] === 0x89 && u[1] === 0x50) {
        for (i = n - 8; i > 0 && i > n - 4096; i--) if (u[i] === 73 && u[i + 1] === 69 && u[i + 2] === 78 && u[i + 3] === 68) return false;
        return true;
      }
      return false;
    }).catch(function () { return false; });
  }
  function halfEmpty(im) {             // the last lines of the picture are one flat colour
    try {
      var c = document.createElement('canvas'), g; c.width = 40; c.height = 40; g = c.getContext('2d'); g.drawImage(im, 0, 0, 40, 40);
      var d = g.getImageData(0, 36, 40, 4).data;
      for (var i = 4; i < d.length; i++) if (Math.abs(d[i] - d[i % 4]) > 2) return false;
      return true;
    } catch (e) { return false; }
  }
  var picFor = '';                         // which picture the file box was opened for: '' = the photo on the information card
  $('filePhoto').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      cutOff(f).then(function (cut) {
      if (cut && halfEmpty(im)) { URL.revokeObjectURL(url); toast('This photo was not copied completely: part of it is missing. Copy or download it again, then add it.'); return; }
      if (Math.min(im.naturalWidth / (picFor ? 3.3 : 1.5), im.naturalHeight / (picFor ? 3.3 : 1.95)) < 100) toast('This photo is small (' + im.naturalWidth + ' × ' + im.naturalHeight + ' pixels), so it will look blurred on paper. Use the original photo if you have it.', 'OK', function () {});
      var to = picFor, k = Math.min(1, (to ? 2000 : 1000) / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      if (to) { S.pics[to] = cv.toDataURL('image/jpeg', 0.9); S.started = true; loadPic(to).then(function () { changed(true); }); return; }
      S.photo = cv.toDataURL('image/jpeg', 0.88); S.started = true;
      RBE.addImage('photo', S.photo).then(function () { changed(true); });
      });
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast('This picture could not be opened. Try a JPG or PNG photo.'); };
    im.src = url;
  });
  $('fileBackup').addEventListener('change', function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    f.text().then(function (txt) {
      var d; try { d = JSON.parse(txt); } catch (e) { d = null; }
      if (!d || d.app !== 'tc-recordbook' || !d.state) { toast('This is not a file saved from the record book maker.'); return; }
      var go = function () { S = tidy(d.state); S.started = true; afterLoad().then(function () { saveNow(); showEditor(); toast('Your saved work is back.'); }); };
      if (S.started) ask('Replace what is on this device?', 'The record book in the file will take the place of the one you have here now.', 'Replace', go); else go();
    });
  });

  /* ------------------------------------------------------------ the path and the "what is left" list (../assets/maker/guide.js)
     What is done is read from the record book itself, never stored. */
  function done() {
    var cl = S.classes, v = view();
    return {
      you: !!(S.t.name.trim() && S.t.school.trim()),
      classes: cl.length > 0 && cl.every(function (c) { return String(c.name || '').trim(); }),
      lists: cl.length > 0 && cl.every(function (c) { return RB.students(c).length > 0; }),
      tt: Object.keys(v.tt).length > 0
    };
  }
  function showTab(name) {
    $('editor').dataset.tab = name;
    Array.prototype.forEach.call($('tabs').querySelectorAll('[data-tab]'), function (b) { b.classList.toggle('on', b.dataset.tab === name); });
  }
  function openStep(id, alone, find) {
    if ($('editor').hidden) showEditor();
    showTab('panel');
    var d = document.querySelector('[data-step-id="' + id + '"]'); if (!d) return;
    if (alone) Array.prototype.forEach.call(document.querySelectorAll('details.step'), function (x) { if (x !== d) x.open = false; });
    d.open = true;
    requestAnimationFrame(function () {
      var p = $('panel');
      if (innerWidth > 860) p.scrollTop += d.getBoundingClientRect().top - p.getBoundingClientRect().top - 6;
      else window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 64);
      var f = find && find(d); if (f) f.focus();
      var s = built && built.sheets.findIndex(function (q) { return JUMP[id] && JUMP[id].test(q.label); });
      if (innerWidth > 860 && s >= 0 && $('sheets').children[s]) $('sheets').children[s].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
  function firstEmpty(sel) { return function (d) { return Array.prototype.filter.call(d.querySelectorAll(sel), function (x) { return !x.value.trim(); })[0]; }; }
  function goClasses() { if (S.classes.length) openStep('classes', true, firstEmpty('.cls input')); else { openStep('classes', true); act('add-class'); } }
  var guide = window.MakerGuide({
    key: 'rb', nextBtn: $('tabNext'),
    ready: function () { return !$('editor').hidden; },
    steps: [{ label: 'Design', go: showGallery }, { label: 'You and your school', go: function () { openStep('you', true); } }, { label: 'Classes and timetable', go: function () { openStep(done().classes && done().lists ? 'tt' : 'classes', true); } }, { label: 'Download', go: function () { if ($('pdfMenu').hidden) act('pdf'); } }],
    tasks: function () {
      var d = done();
      return [
        { id: 'design', step: 1, label: 'Choose a design', next: 'Designs', done: true, go: showGallery },
        { id: 'you', step: 2, label: 'Add your name and school', next: 'My name', done: d.you, go: function () { openStep('you', true, firstEmpty('[data-k="t.name"], [data-k="t.school"]')); } },
        { id: 'classes', step: 3, label: 'Add your classes', next: S.classes.length ? 'My classes' : 'Add a class', done: d.classes, go: goClasses },
        { id: 'lists', step: 3, label: 'Paste your student lists', next: 'My students', done: d.lists, go: function () { if (S.classes.length) openStep('classes', true, firstEmpty('.cls textarea')); else goClasses(); } },
        { id: 'tt', step: 3, label: 'Set your timetable', next: 'My timetable', done: d.tt, go: function () { openStep('tt', true); } }
      ];
    }
  });

  /* ------------------------------------------------------------ start */
  function afterLoad() {
    delete RBE.images.photo;
    return Promise.all([S.photo ? RBE.addImage('photo', S.photo).catch(function () { S.photo = ''; }) : 0].concat(['cover', 'part'].map(function (w) { return S.pics[w] ? loadPic(w).catch(function () { S.pics[w] = ''; }) : 0; }))).then(function () {
      if (!$('editor').hidden) { renderPanel(); renderPreview(); if (guide) guide.update(); }
    });
  }
  $('editor').dataset.tab = 'panel';
  var allFonts = ['naskh4', 'naskh7'];
  RB.themes.forEach(function (t) { t.fonts.forEach(function (f) { if (allFonts.indexOf(f) < 0) allFonts.push(f); }); });
  Promise.all([
    RBE.loadFonts(allFonts),
    RBE.addImage('logo-fr', 'img/ministry-fr.jpg'), RBE.addImage('logo-am', 'img/ministry-am.jpg'),
    DB.get('state').catch(function () { return null; }),
    Promise.all(RB.themes.map(function (t) { return ensurePhotos(t.key, ['cover'], false).catch(function () {}); }))
  ]).then(function (r) {
    var st = r[3], lite = null;
    try { lite = JSON.parse(localStorage.getItem('tc-recordbook-lite')); } catch (e) { lite = null; }
    /* the quick copy is written at once, the database a moment later: after a fast reload the quick copy can be the newer one */
    if (lite && (!st || (+lite.savedAt || 0) > (+st.savedAt || 0))) { if (st && st.photo) lite.photo = st.photo; if (st && st.pics) { lite.pics = lite.pics || {}; lite.pics.cover = st.pics.cover; lite.pics.part = st.pics.part; } st = lite; saveT = setTimeout(saveNow, 50); }
    if (st) S = tidy(st);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    return afterLoad();
  }).then(function () {
    if (S.started) showEditor(); else showGallery();
    window.RB_READY = true;
  }).catch(function (e) {
    console.error(e);
    $('gallery').hidden = false;
    $('cards').innerHTML = '<p class="muted">The maker could not load on this browser. Please try again, or use a recent version of Chrome, Safari, Edge or Firefox.</p>';
  });
  window.RB_APP = { state: function () { return S; }, save: saveNow };
})();
