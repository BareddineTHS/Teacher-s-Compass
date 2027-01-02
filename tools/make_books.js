/* Builds assets/js/materials/<book>.js for the books whose files are the older Drive library
   (one Word plan and one Word worksheet per lesson, warm-up and exit ticket PowerPoints by title).
   Same format as outlook.js, which the materials thread builds. Run: node tools/make_books.js */
const fs = require("fs"), vm = require("vm"), path = require("path");
const R = path.join(__dirname, "..", "assets", "js") + "/";
const w = {}; w.window = w; vm.createContext(w);
["content.js", "drive-data.js", "middle-data.js", "ppt-data.js"].forEach(f => vm.runInContext(fs.readFileSync(R + f, "utf8"), w));
const SKILLS = /^(grammar|functions?|reading|vocabulary|writing|listening|speaking|pronunciation|communication|culture slot|culture|project|my project|review|learner training|study skills|language|fun|song|self[- ]assessment)\b/i;
/* "Grammar - Have Got" has a skill; "Reading and Writing - Bill Gates" has two; "Review of Units 1 and 2" has none */
const ONE = "(?:grammar|functions?|reading|vocabulary|writing|listening|speaking|pronunciation|communication|culture slot|culture|project|my project|review|learner training|study skills|make connections)";
const SKILL_HEAD = new RegExp("^(" + ONE + "(?:\\s*(?:&|and)\\s*" + ONE + ")*)\\s+-\\s+", "i");
const skillOf = s => { const m = SKILL_HEAD.exec(s); return m ? [m[0], m[1]] : null; };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const norm = s => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const unitNo = s => { const m = /\bunit\s*0*(\d+)/i.exec(s) || /^U0*(\d+)[-\s]/.exec(s); return m ? +m[1] : -1; };
const report = [];
function build(book) {
  const D = book.stage === "Middle School" ? Object.values(w.DRIVES || {}).find(d => d.items.some(r => r[0] === book.folder.split("/").pop())) : w.DRIVE;
  if (!D) return null;
  const items = D.items, kids = {}; items.forEach((r, i) => (kids[r[2]] = kids[r[2]] || []).push(i));
  const root = items.findIndex(r => r[0] === book.folder.split("/").pop()); if (root < 0) return null;
  const isDir = i => items[i][3] === "d";
  const under = (i, trail) => (kids[i] || []).flatMap(k => isDir(k) ? under(k, (trail || []).concat(items[k][1])) : [{ i: k, trail: trail || [] }]);
  const M = { units: {}, lessons: [], files: [] };
  const byUnit = {};   /* unit -> [{n, key, title}] */
  const strip = s => s.replace(/^\s*\d+\s*[-.]\s*/, "").trim();
  (kids[root] || []).filter(i => isDir(i) && unitNo(items[i][1]) >= 0).sort((a, b) => unitNo(items[a][1]) - unitNo(items[b][1])).forEach(u => {
    const no = unitNo(items[u][1]); M.units[no] = items[u][1].replace(/^(?:\d+\s*[-.]\s*)?unit\s*\d+\s*[-.:]?\s*/i, "").trim() || "Unit " + no;
    const all = under(u), L = byUnit[no] = [];
    /* Books filed as "Lesson 03 - Functions - Advice / U01 L03 - ..." : the lesson number is in every name */
    const lno = x => { const m = /\bL\s*0*(\d+)\b/.exec(items[x.i][1]) || /\blesson\s*0*(\d+)\b/i.exec(x.trail.join(" ")); return m ? +m[1] : 0; };
    if (all.filter(x => /^docx?$/.test(items[x.i][3])).every(x => lno(x) > 0) && all.some(x => lno(x) > 0)) {
      const seen = {};
      all.forEach(x => {
        const r = items[x.i], n = lno(x), nm = r[1];
        const f = /^docx?$/.test(r[3]) ? { docx: r[0] } : /^pptx?$/.test(r[3]) ? { ppt: r[0] } : r[3] === "mp3" ? { mp3: r[0] } : r[3] === "pdf" ? { pdf: r[0] } : null; if (!f) return;
        if (!n) { M.files.push(Object.assign({ u: no, n: 0, kind: f.mp3 ? "audio" : "deck", label: strip(nm).replace(new RegExp("^" + book.name + "\\s*-\\s*(unit\\s*\\d+\\s*-\\s*)?", "i"), "") }, f)); return; }
        if (!seen[n]) {
          const folder = x.trail.find(t => /^lesson\s*0*\d+/i.test(t)) || "", rest = folder.replace(/^lesson\s*0*\d+\s*[-.:]?\s*/i, ""), m = skillOf(rest);
          seen[n] = 1; L.push({ n, key: norm(rest), raw: rest, section: "" });
          M.lessons.push({ u: no, n, title: (m ? rest.slice(m[0].length).replace(/^\s*[-:]\s*/, "") : rest) || "Lesson " + n, topic: "", skill: m ? m[1][0].toUpperCase() + m[1].slice(1) : "" });
        }
        const both = /warm/i.test(nm) && /exit/i.test(nm);
        const kind = f.mp3 ? "audio" : /lesson plan/i.test(nm) ? "plan" : /worksheet/i.test(nm) ? "worksheet" : /answer|key/i.test(nm) ? "key" : /warm/i.test(nm) ? "warmup" : /exit/i.test(nm) ? "exit" : f.ppt ? "deck" : "worksheet";
        const o = Object.assign({ u: no, n, kind }, f);
        if (f.mp3) { o.label = nm.replace(/^(U\d+[-\s]*L\d+|lesson\s*\d+)[-\s]*/i, "").replace(/-/g, " ").trim() || "Track"; o.kb = r[4]; }
        else if (both) o.label = "With the exit ticket";
        else if (kind === "warmup") { const g = nm.replace(/^.*warm-?\s*up\s*[-:]?\s*/i, "").trim(); if (g) o.label = g; }
        M.files.push(o);
      });
      M.lessons.sort((p, q) => p.u - q.u || p.n - q.n);
      return;
    }
    const docs = all.filter(x => /^docx?$/.test(items[x.i][3]));
    const plans = docs.filter(x => !/ - worksheet$/i.test(items[x.i][1]));
    plans.forEach(x => {
      const raw = items[x.i][1], name = strip(raw).replace(/^lesson\s*\d+\s*[-.:]\s*/i, ""), m = skillOf(name);
      let skill = m ? m[1].replace(/^my project$/i, "Project") : "", title = m ? name.slice(m[0].length).replace(/^\s*[-:]\s*/, "") || name : name;
      /* the folder can be the skill ("Reading") or the part of the unit ("1 - Meeting People") */
      let parts = x.trail.filter(t => !/^audio$/i.test(t)).map(strip);
      if (!skill) { const sk = parts.find(t => SKILLS.test(t) && t.length < 24); if (sk) { skill = sk; parts = parts.filter(t => t !== sk); } }
      const section = parts.join(" · ");
      const n = L.length + 1;
      L.push({ n, key: norm(title), raw, section: x.trail.join("/") });
      M.lessons.push({ u: no, n, title, topic: norm(section) === norm(title) || norm(section) === norm(skill) ? "" : section, skill: skill ? skill[0].toUpperCase() + skill.slice(1) : "" });
      M.files.push({ u: no, n, kind: "plan", docx: items[x.i][0], kb: items[x.i][4] });
      const ws = docs.find(y => items[y.i][1] === raw + " - Worksheet" && y.trail.join("/") === x.trail.join("/"));
      if (ws) { M.files.push({ u: no, n, kind: "worksheet", docx: items[ws.i][0], kb: items[ws.i][4] }); ws.used = 1; }
    });
    docs.filter(x => / - worksheet$/i.test(items[x.i][1]) && !x.used).forEach(x => M.files.push({ u: no, n: 0, kind: "worksheet", label: strip(items[x.i][1]).replace(/ - worksheet$/i, ""), docx: items[x.i][0] }));
    all.filter(x => items[x.i][3] === "mp3").forEach(x => M.files.push({ u: no, n: 0, kind: "audio", label: items[x.i][1].replace(/^unit\s*\d+\s*-\s*/i, ""), mp3: items[x.i][0] }));
    all.filter(x => /^pptx?$/.test(items[x.i][3])).forEach(x => M.files.push({ u: no, n: 0, kind: "deck", label: strip(items[x.i][1]), ppt: items[x.i][0] }));
    all.filter(x => items[x.i][3] === "pdf").forEach(x => M.files.push({ u: no, n: 0, kind: "worksheet", label: strip(items[x.i][1]), pdf: items[x.i][0] }));
  });
  /* book-wide folders: warm-ups, exit tickets, audio, filed by unit in the name or the folder */
  let wu = 0, wuHit = 0;
  (kids[root] || []).filter(i => isDir(i) && unitNo(items[i][1]) < 0 && !/textbook|assessment|quiz|test/i.test(items[i][1])).forEach(d => {
    const dn = items[d][1], kind = /warm/i.test(dn) ? "warmup" : /exit/i.test(dn) ? "exit" : /audio/i.test(dn) ? "audio" : "";
    if (!kind) return;
    under(d).forEach(x => {
      const r = items[x.i]; let no = unitNo(r[1]); if (no < 0) no = unitNo(x.trail.join(" ")); if (no < 0 || !M.units[no]) return;
      if (kind === "audio") {
        if (r[3] !== "mp3") return;
        const lm = /^U\d+[-\s]*L0*(\d+)\b/i.exec(r[1]) || /^lesson\s*0*(\d+)\b/i.exec(r[1]), ln = lm && (byUnit[no] || []).some(l => l.n === +lm[1]) ? +lm[1] : 0;
        M.files.push({ u: no, n: ln, kind, kb: r[4], label: ln ? r[1].replace(/^(U\d+[-\s]*L\d+|lesson\s*\d+)[-\s]*/i, "").replace(/-/g, " ").trim() || "Track" : r[1].replace(/^unit\s*\d+\s*-\s*/i, ""), mp3: r[0] }); return;
      }
      if (!/^pptx?$/.test(r[3])) return;
      const t = r[1].replace(/^unit\s*[\d.]+\s*-\s*/i, "").replace(/_warmup$/i, "").replace(/\s*-\s*exit ticket$/i, "").trim(), k = norm(t);
      const L = byUnit[no] || []; wu++;
      const hit = L.find(l => l.key === k) || L.find(l => k.endsWith(" " + l.key) || l.key.endsWith(" " + k)) || L.find(l => norm(strip(l.raw)).endsWith(k));
      if (hit) { wuHit++; M.files.push({ u: no, n: hit.n, kind, ppt: r[0] }); }
      else M.files.push({ u: no, n: 0, kind, label: t, ppt: r[0] });
    });
  });
  /* One-hour PowerPoints whose file name differs from the lesson's name, matched by hand (2 Jan 2027) from what
     each one teaches: unit -> start of the deck's name -> lesson number(s). A deck for two lessons lists both. */
  const BY_HAND = {
    "Insight into English": {
      1: { "Reading - Getting to Know": [1], "Reading - Many Stereotypes": [2], "Functions - Asking for, Giving": [3], "Vocabulary - Values": [4], "Writing - A Persuasive": [5], "Culture - Proverbs": [6], "Make Connections - Material": [7], "Grammar - Past Perfect": [8], "Vocabulary - Phrasal Verbs": [9] },
      2: { "Reading - They Are Not Only": [1], "Functions - Expressing Wishes": [2], "Grammar - Conditional Type Three": [3], "Learner Training - Using Dictionaries": [5], "Writing - An Advertisement": [6], "Make Connections - What Is Philosophy": [7], "Grammar - Future Perfect": [8], "Review - Review and Evaluation": [10] } },
    "Ticket to English 2": {
      1: { "Vocabulary - Qualities of Youth": [1], "Reading - Young and Gifted": [2], "Listening & Speaking - Agreeing": [3], "Writing - Describing a Gifted": [5] },
      2: { "Study Skills & Culture - Studying Vocabulary": [6] } },
    "Gateway to English 1": {
      1: { "Writing - Punctuation": [5], "Culture & Learner Training - World Heritage": [6], "Project Work - A Heritage": [7] },
      2: { "Culture & Learner Training - Education in England": [6] } },
    "Al Massar": {
      1: { "Welcome to New Language - Dialogue One": [3], "Welcome to New Language - Dialogue Two": [4], "Function in English and Other Cultures": [10] },
      2: { "Welcome to New Language - Dialogue One": [3], "Welcome to New Language - Dialogue Two": [4], "Reading and Writing - The King of Microsoft": [9] } },
    "Visa to the World": {
      1: { "Listening - Welcome to London": [6], "Listening - Maria's Aunt Amal": [12], "Listening - Guess Who": [18] },
      2: { "Listening - Silvio": [6], "Listening - Sonia": [12], "Listening - Mary's Friday": [19], "Review - Units 1 and 2": [22] } }
  };
  /* the one-hour PowerPoints ("PPT Realm" Drive, Units 1-2 so far): each goes into its lesson's box */
  let pp = 0, ppHit = 0;
  const P = (w.DRIVES || {}).ppt;
  if (P) {
    const pit = P.items, pk = {}; pit.forEach((r, i) => (pk[r[2]] = pk[r[2]] || []).push(i));
    const short = book.name.replace(/ to English/, "");
    const bf = pit.findIndex(r => r[3] === "d" && (r[1] === book.name || r[1] === short));
    const walk = (i, no) => (pk[i] || []).forEach(k => {
      const r = pit[k];
      if (r[3] === "d") return walk(k, unitNo(r[1]) >= 0 ? unitNo(r[1]) : no);
      if (!/^pptx?$/.test(r[3]) || no < 0 || !M.units[no]) return;
      pp++;
      const name = r[1].replace(/^lesson\s*\d+\s*[-.:]\s*/i, ""), m = skillOf(name), t = m ? name.slice(m[0].length) : name, k2 = norm(t);
      const L = byUnit[no] || [];
      const hit = L.find(l => l.key === k2) || L.find(l => k2.length > 8 && (l.key.includes(k2) || k2.includes(l.key)) && l.key.length > 8);
      if (hit && !M.files.some(f => f.u === no && f.n === hit.n && f.kind === "deck")) { ppHit++; M.files.push({ u: no, n: hit.n, kind: "deck", ppt: r[0] }); }
      else {
        const hand = ((BY_HAND[book.name] || {})[no] || {}), key = Object.keys(hand).find(k => name.toLowerCase().startsWith(k.toLowerCase()));
        const to = key ? hand[key].filter(n => L.some(l => l.n === n) && !M.files.some(f => f.u === no && f.n === n && f.kind === "deck")) : [];
        if (to.length) { ppHit++; to.forEach(n => M.files.push({ u: no, n, kind: "deck", ppt: r[0] })); }
        else M.files.push({ u: no, n: 0, kind: "deck", label: name, ppt: r[0] });
      }
    });
    if (bf >= 0) walk(bf, -1);
    if (pp) report.push("  " + book.name + ": one-hour PowerPoints in a lesson box " + ppHit + " of " + pp);
  }
  /* the same track filed twice (in the unit and in the book's audio folder) is listed once */
  const seenA = {}; let sameName = 0;
  M.files = M.files.filter(f => {
    if (f.kind !== "audio") return true;
    const k = f.u + "|" + f.n + "|" + norm(f.label || ""), was = seenA[k];
    if (was && (!was.kb || !f.kb || Math.abs(was.kb - f.kb) <= Math.max(2, was.kb * 0.01))) return false;   /* same name, same size: the same recording */
    if (was) sameName++;
    seenA[k] = f; return true;
  });
  if (sameName) report.push("  " + book.name + ": " + sameName + " tracks share a name but differ in size, both kept");
  /* a lesson's tracks get a clear name: "Track 2: part A, exercise 1b, Cyndy Hicham" */
  const nice = t => {
    t = t.replace(/\(\d+\)$/, "").replace(/\s+/g, " ").trim();
    if (/^0\s*unit/i.test(t)) return "Unit opening";
    const cap = w => w.split(" ").length <= 3 ? w.replace(/\b[a-z]/g, c => c.toUpperCase()) : w[0].toUpperCase() + w.slice(1);
    if (/^test$/i.test(t)) return "Unit test"; if (/^task$/i.test(t)) return "Unit task";
    const m = /^([A-G])\s*(?:Ex\.?\s*)?(\d+\s*[a-d]?)?\b\s*(.*)$/.exec(t);
    if (!m || (!m[2] && !m[3] && t.length > 1)) return cap(t);
    const rest = (m[3] || "").replace(/^ex\.?\s*(\d+)/i, "exercise $1").trim();
    return ["part " + m[1], m[2] ? "exercise " + m[2].replace(/\s+/g, "") : "", rest ? cap(rest) : ""].filter(Boolean).join(", ");
  };
  const perLesson = {};
  M.files.filter(f => f.kind === "audio" && f.n).forEach(f => (perLesson[f.u + "|" + f.n] = perLesson[f.u + "|" + f.n] || []).push(f));
  Object.values(perLesson).forEach(list => { list.sort((x, y) => norm(x.label).localeCompare(norm(y.label), "en", { numeric: true })); list.forEach((f, i) => { f.label = "Track " + (i + 1) + ": " + nice(f.label); f.order = i; }); });
  M.files.forEach(f => { delete f.kb; });
  /* titles that are questions get their question mark back (file names cannot hold one) */
  const AUX = "(?:do|does|did|is|are|was|were|can|could|will|would|have|has|should)";
  const isQuestion = t => !/[?.!;:,]|\s-\s|\b(and|vs)\b/i.test(t) && t.split(/\s+/).length >= 3 && (
    new RegExp("^" + AUX + "\\s+(?:you|we|they|i|he|she|it|there|this|that|girls|boys|people)\\b", "i").test(t) ||
    new RegExp("^(?:where|what|who|how|when|why|which)(?:'s|\\s+" + AUX + ")\\b", "i").test(t) ||
    new RegExp("^(?:what|which|whose|how)\\s+(?!you|i|we|they|he|she)\\w+\\s+" + AUX + "\\b", "i").test(t));
  M.lessons.forEach(l => { if (isQuestion(l.title)) l.title += "?"; });

  /* plain names: no "U1 - " in front, and the unit's opening track called what it is */
  M.files.forEach(f => { if (!f.label) return; f.label = f.label.replace(/^U\d+\s*-\s*/i, "").replace(/^U\d+[-\s]*L0[-\s]*\d*$/i, "Unit opening").replace(/^0[-\s]*Unit \d+.*$/i, "Unit opening"); });
  report.push(book.name + ": units " + Object.keys(M.units).length + ", lessons " + M.lessons.length + ", files " + M.files.length + ", warm-ups and exit tickets matched " + wuHit + " of " + wu + ", left unit-wide " + M.files.filter(f => f.n === 0).length);
  return M;
}
const made = [];
w.SITE.books.forEach(b => {
  if (b.name === "Outlook") return;
  const M = build(b); if (!M || !M.lessons.length) { report.push(b.name + ": nothing built"); return; }
  fs.writeFileSync(R + "materials/" + slug(b.name) + ".js", "/* " + b.name + ": lessons and files from the Drive library. Built by tools/make_books.js, do not edit by hand. */\nwindow.TC_MATERIALS=window.TC_MATERIALS||{};window.TC_MATERIALS[" + JSON.stringify(b.name) + "]=" + JSON.stringify(M) + ";\n");
  made.push(b.name);
});
console.log(report.join("\n")); console.log("made", JSON.stringify(made));
