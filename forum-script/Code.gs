/**
 * Teacher's Compass: teacher uploads.
 *
 * Receives what teachers send from the website and stores it PRIVATELY in the owner's Drive:
 *   Teacher uploads (private) / TC-0001 - Title / the files
 *   Teacher uploads (private) / Teacher uploads - tracker   (a Google Sheet, one row per submission)
 *
 * It never shares a file, never publishes anything and never writes to a contributor.
 * With the "drive.file" permission it can only touch files it created itself,
 * so the rest of the Drive stays out of its reach.
 *
 * Setup, once: run setup(), allow access, then Deploy > New deployment > Web app
 * (Execute as: Me. Who has access: Anyone). The address goes into content.js, forumScript.
 */
var FOLDER = "Teacher uploads (private)";
var TRACKER = "Teacher uploads - tracker";
var MAX_FILES = 5;
var MAX_TOTAL = 20 * 1024 * 1024;      // bytes in one submission
var DAY_POSTS = 25;                    // submissions accepted in one day
var DAY_BYTES = 200 * 1024 * 1024;     // bytes accepted in one day
var COLUMNS = ["Reference", "Received", "Title", "Section", "Level", "Kind", "Files", "Drive link", "Note", "Show as",
  "Wants an answer", "Folder", "File fingerprints", "Status", "Claude's recommendation", "Your decision", "Decided on", "Answer sent", "Published at"];
var TYPES = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", mp3: "audio/mpeg", m4a: "audio/mp4"
};

/* Run once from the editor: asks for access, creates the private folder and the tracker,
   and sends you one test email. Running it again is harmless. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty("folder")) {
    props.setProperty("folder", Drive.Files.create({ name: FOLDER, mimeType: "application/vnd.google-apps.folder" }).id);
  }
  if (!props.getProperty("tracker")) {
    var id = Drive.Files.create({ name: TRACKER, mimeType: "application/vnd.google-apps.spreadsheet", parents: [props.getProperty("folder")] }).id;
    var first = Sheets.Spreadsheets.get(id).sheets[0].properties.sheetId;
    Sheets.Spreadsheets.batchUpdate({ requests: [
      { updateSheetProperties: { properties: { sheetId: first, title: "Submissions", gridProperties: { frozenRowCount: 1 } }, fields: "title,gridProperties.frozenRowCount" } },
      { addSheet: { properties: { title: "Emails" } } }
    ] }, id);
    append(id, "Submissions", COLUMNS);
    append(id, "Emails", ["Reference", "Email (delete the row once the answer is sent)"]);
    props.setProperty("tracker", id);
  }
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "Teacher uploads is set up",
    "This is how you will hear about new files. Your private folder: https://drive.google.com/drive/folders/" + props.getProperty("folder"));
  console.log("READY. Your private folder: https://drive.google.com/drive/folders/" + props.getProperty("folder"));
}

/* What you see when you open the web address yourself */
function doGet() {
  var ready = PropertiesService.getScriptProperties().getProperty("tracker");
  return ContentService.createTextOutput(ready ? "Teacher uploads is ready." : "Not ready yet: run setup first.");
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var post = readPost(data);            // throws a plain message when something is wrong
    var cache = CacheService.getScriptCache();
    var before = post.id && cache.get("id-" + post.id);
    if (before) return json({ ok: true, ref: before });   // the same post sent twice
    var ref = reserve(post.bytes);
    store(ref, post);
    if (post.id) cache.put("id-" + post.id, ref, 21600);
    return json({ ok: true, ref: ref });
  } catch (err) {
    if (err && err.visitor) return json({ ok: false, error: err.visitor });
    console.error(err);
    return json({ ok: false, error: "" });
  }
}

function refuse(message) { var e = new Error(message); e.visitor = message; return e; }
function text(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max); }

/* ---------- Check what arrived. The browser's own checks are never trusted. ---------- */
function readPost(data) {
  var f = (data && data.fields) || {};
  if (f._honey) throw refuse("It could not be sent.");
  var p = {
    id: /^[a-z0-9-]{10,60}$/i.test(data.id || "") ? data.id : "",
    title: text(f.title, 120), section: text(f.section, 60), level: text(f.level, 40),
    kind: text(f.type === "Other" && f.typeOther ? f.typeOther : f.type, 60),
    link: text(f.link, 300), note: text(f.note, 1000), from: text(f.from, 60), email: text(f.email, 120), files: [], bytes: 0
  };
  if (!p.title) throw refuse("Please add a title.");
  if (!(f.own === "yes" && f.students === "yes" && f.books === "yes")) throw refuse("Please tick the three confirmations.");
  if (p.email && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(p.email)) throw refuse("Please check your email address.");
  if (p.link && !/^https:\/\/(drive|docs)\.google\.com\/[^\s"'<>]+$/.test(p.link)) throw refuse("The link must be a Google Drive link.");
  var files = Array.isArray(data.files) ? data.files : [];
  if (!files.length && !p.link) throw refuse("Please add a file or a Google Drive link.");
  if (files.length > MAX_FILES) throw refuse("Please send " + MAX_FILES + " files at most.");
  var expected = files.reduce(function (s, x) { return s + String((x && x.data) || "").length * 0.75; }, 0);
  if (expected > MAX_TOTAL + 100) throw refuse("The files are over 20 MB in total.");
  files.forEach(function (x) {
    var name = text(x && x.name, 120).replace(/[\\\/:*?"<>|]/g, "-");
    var ext = (name.match(/\.([a-z0-9]+)$/i) || ["", ""])[1].toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(TYPES, ext)) throw refuse("This kind of file is not accepted: " + name);
    var bytes = Utilities.base64Decode(String(x.data || ""));
    if (!looksLike(ext, bytes)) throw refuse("This file is damaged or is not what its name says: " + name);
    p.bytes += bytes.length;
    p.files.push({ name: name, type: TYPES[ext], bytes: bytes });
  });
  return p;
}

/* The first bytes of a file say what it really is */
function looksLike(ext, b) {
  function at(i) { return b[i] & 255; }
  function word(i, s) { for (var k = 0; k < s.length; k++) if (at(i + k) !== s.charCodeAt(k)) return false; return true; }
  if (b.length < 12) return false;
  if (ext === "pdf") return word(0, "%PDF");
  if (ext === "docx" || ext === "pptx" || ext === "xlsx") return word(0, "PK\u0003\u0004");
  if (ext === "png") return at(0) === 0x89 && word(1, "PNG");
  if (ext === "jpg" || ext === "jpeg") return at(0) === 0xff && at(1) === 0xd8;
  if (ext === "mp3") return word(0, "ID3") || (at(0) === 0xff && (at(1) & 0xe0) === 0xe0);
  if (ext === "m4a") return word(4, "ftyp");
  return false;
}

/* ---------- One reference per submission, and a ceiling per day so nobody can fill the Drive ---------- */
function reserve(bytes) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw refuse("Many teachers are sending files right now. Please try again in a minute.");
  try {
    var props = PropertiesService.getScriptProperties();
    var day = Utilities.formatDate(new Date(), "Africa/Casablanca", "yyyy-MM-dd");
    var use = JSON.parse(props.getProperty("day") || "{}");
    if (use.day !== day) use = { day: day, posts: 0, bytes: 0 };
    if (use.posts >= DAY_POSTS || use.bytes + bytes > DAY_BYTES) throw refuse("The box is full for today. Please send it again tomorrow.");
    use.posts++; use.bytes += bytes;
    var n = Number(props.getProperty("last") || 0) + 1;
    props.setProperties({ day: JSON.stringify(use), last: String(n) });
    return "TC-" + ("000" + n).slice(-Math.max(4, String(n).length));
  } finally { lock.releaseLock(); }
}

/* ---------- Save, privately ---------- */
function store(ref, p) {
  var box = places();
  var folder = Drive.Files.create({ name: ref + " - " + p.title.replace(/[\\\/:*?"<>|]/g, "-").slice(0, 80),
    mimeType: "application/vnd.google-apps.folder", parents: [box.folder] });
  try {
    var prints = p.files.map(function (x) {
      Drive.Files.create({ name: x.name, parents: [folder.id] }, Utilities.newBlob(x.bytes, x.type, x.name));
      return x.name + " " + sha256(x.bytes);
    });
    var now = Utilities.formatDate(new Date(), "Africa/Casablanca", "yyyy-MM-dd HH:mm");
    var url = "https://drive.google.com/drive/folders/" + folder.id;
    // RAW: whatever a visitor typed stays text and can never run as a formula
    append(box.tracker, "Submissions", [ref, now, p.title, p.section, p.level, p.kind,
      p.files.map(function (x) { return x.name; }).join("\n"), p.link, p.note, p.from || "Anonymous",
      p.email ? "Yes" : "No", url, prints.join("\n"), "Received", "", "", "", "", ""]);
    if (p.email) append(box.tracker, "Emails", [ref, p.email]);
  } catch (err) {
    try { Drive.Files.update({ trashed: true }, folder.id); } catch (e2) {}
    throw err;
  }
  // The submission is safe by now: a failed notice must not look like a failed upload
  try {
    MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: "Teacher upload " + ref + ": " + p.title,
      body: "A teacher sent something for review.\n\n" + ref + "\n" + p.title + "\n" + [p.section, p.level, p.kind].join(" / ") +
        "\nFiles: " + p.files.length + (p.link ? " and a Drive link" : "") + "\n\n" + url +
        "\n\nNothing is published. Please do not open the files before the safety check is done." });
  } catch (err2) { console.error(err2); }
}

function sha256(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(function (b) { return ("0" + (b & 255).toString(16)).slice(-2); }).join("");
}

function append(id, tab, row) {
  Sheets.Spreadsheets.Values.append({ values: [row] }, id, tab + "!A1", { valueInputOption: "RAW", insertDataOption: "INSERT_ROWS" });
}

function places() {
  var props = PropertiesService.getScriptProperties();
  var folder = props.getProperty("folder"), tracker = props.getProperty("tracker");
  if (!folder || !tracker) throw new Error("Run setup() first.");
  return { folder: folder, tracker: tracker };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
