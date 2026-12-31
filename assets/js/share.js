/* Forum page: the approved posts, and the form teachers use to send a resource.
   The form talks to a Google script (SITE.forumScript) that saves everything in a private folder.
   It says "it has arrived" only when that script has answered with a reference number. */
(function () {
  "use strict";
  var S = window.SITE || {}, form = document.getElementById("forumForm");
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var MAX_FILES = 5, MAX_BYTES = 20 * 1024 * 1024;
  var OK_TYPES = /\.(pdf|docx|pptx|xlsx|jpe?g|png|mp3|m4a)$/i;
  var picked = [], sending = false, postId = "";

  /* ---------- Approved posts ---------- */
  var posts = S.forumPosts || [];
  $("sharePosts").hidden = !posts.length;
  $("forumList").innerHTML = posts.map(function (p) {
    return '<article class="post"><div class="meta"><span class="type">' + esc(p.type) + "</span><span>" + esc(p.level) + "</span></div>" +
      "<h3>" + esc(p.title) + '</h3><div class="meta"><span>' + esc(p.from || "Anonymous") + "</span><span>" + esc(p.date) + "</span></div>" +
      '<div class="post-files">' + (p.files || []).map(function (f) {
        var id = (String(f.link).match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/) || [])[1];
        return id ? '<a class="btn-small btn-download" download rel="noopener" href="https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t">' + esc(f.label || "Download") + "</a>" : "";
      }).join("") + "</div></article>";
  }).join("");

  /* ---------- Choices ---------- */
  var options = function (list) { return list.map(function (x) { return "<option>" + esc(x) + "</option>"; }).join(""); };
  var sections = [["Lessons", S.types], ["Recruitment exam", (S.applicants || {}).categories], ["CRMEF training year", (S.crmef || {}).categories],
    ["Speaking and general English", (S.communication || {}).categories], ["Improve your own English", (S.improvement || {}).categories]];
  var choose = '<option value="">Choose</option>';
  $("ffLevel").innerHTML = choose + options((S.levels || []).concat("Any level"));
  $("ffSection").innerHTML = options(sections.map(function (s) { return s[0]; }));
  function kinds() {
    var s = sections.filter(function (x) { return x[0] === $("ffSection").value; })[0];
    $("ffType").innerHTML = choose + options((s[1] || []).concat("Other"));
    other();
  }
  function other() { $("ffOtherWrap").hidden = $("ffType").value !== "Other"; }
  $("ffSection").addEventListener("change", kinds);
  $("ffType").addEventListener("change", other);
  kinds();

  /* ---------- Files ---------- */
  function size(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function total() { return picked.reduce(function (s, f) { return s + f.size; }, 0); }
  function draw() {
    $("fileList").innerHTML = picked.map(function (f, i) {
      return '<li><span class="file-name">' + esc(f.name) + '</span><span class="muted">' + size(f.size) +
        '</span><button type="button" class="file-remove" data-i="' + i + '" aria-label="Remove ' + esc(f.name) + '">&times;</button></li>';
    }).join("");
  }
  function tooMuch() {
    return picked.length > MAX_FILES ? "Please keep " + MAX_FILES + " files at most." :
      total() > MAX_BYTES ? "The files are over 20 MB in total. Remove one, or paste a Google Drive link instead." : "";
  }
  function add(list) {
    var refused = [];
    Array.prototype.forEach.call(list, function (f) {
      if (!OK_TYPES.test(f.name)) { refused.push(f.name); return; }
      if (!picked.some(function (p) { return p.name === f.name && p.size === f.size; })) picked.push(f);
    });
    draw(); changed();
    $("fileMsg").textContent = refused.length ? refused.join(", ") + ": this kind of file is not accepted. " +
      (refused.some(function (n) { return /\.(doc|ppt|xls)$/i.test(n); }) ? "Open it, choose Save as, and pick the newer format (.docx, .pptx, .xlsx) or PDF." : "Please send a PDF, Word, PowerPoint, Excel, picture or audio file.") : tooMuch();
  }
  var dz = $("dropzone");
  ["dragenter", "dragover", "dragleave", "drop"].forEach(function (ev) {
    dz.addEventListener(ev, function (e) {
      e.preventDefault(); if (sending) return;
      dz.classList.toggle("is-over", ev === "dragenter" || ev === "dragover");
      if (ev === "drop" && e.dataTransfer) add(e.dataTransfer.files);
    });
  });
  $("ffFiles").addEventListener("change", function () { add(this.files); this.value = ""; });
  $("fileList").addEventListener("click", function (e) {
    var b = e.target.closest(".file-remove"); if (!b || sending) return;
    picked.splice(+b.getAttribute("data-i"), 1); draw(); changed(); $("fileMsg").textContent = tooMuch(); $("ffFiles").focus();
  });

  /* ---------- Send ---------- */
  function say(text, note) { var m = $("forumMsg"); m.className = "form-msg" + (note ? " note" : ""); m.textContent = text; }
  /* A retry of the same post keeps its id, so it is not saved twice. Any change makes it a new post. */
  function changed() { postId = ""; }
  form.addEventListener("input", function (e) {
    changed(); e.target.removeAttribute("aria-invalid");
    var t = e.target.closest(".tick"); if (t) t.classList.remove("missing");
  });
  function wrong(el, text) { say(text); el.setAttribute("aria-invalid", "true"); el.focus(); return false; }
  function valid() {
    var link = $("ffLink").value.trim(), problem = tooMuch();
    if (problem) { say(problem); return false; }
    if (!picked.length && !link) { say("Please add a file or a Google Drive link."); $("ffFiles").focus(); return false; }
    if (link && !/^https:\/\/(drive|docs)\.google\.com\/\S+$/.test(link)) return wrong($("ffLink"), "Please paste a Google Drive link that starts with https://drive.google.com or https://docs.google.com.");
    if (!$("ffTitle").value.trim()) return wrong($("ffTitle"), "Please add a title.");
    if (!$("ffLevel").value) return wrong($("ffLevel"), "Please choose a level.");
    if (!$("ffType").value) return wrong($("ffType"), "Please choose the kind of material.");
    if ($("ffEmail").value.trim() && !$("ffEmail").checkValidity()) return wrong($("ffEmail"), "Please check your email address, or leave it empty.");
    var open = Array.prototype.filter.call(form.querySelectorAll(".tick input"), function (c) { c.closest(".tick").classList.toggle("missing", !c.checked); return !c.checked; });
    if (open.length) { say("Please tick the three confirmations."); open[0].focus(); return false; }
    return true;
  }
  function read(f) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onload = function () { ok({ name: f.name, data: String(r.result).split(",")[1] || "" }); };
      r.onerror = function () { fail({ visitor: "This file could not be read: " + f.name + ". Please add it again." }); };
      r.readAsDataURL(f);
    });
  }
  function busy(on) { sending = on; form.classList.toggle("is-sending", on); form.setAttribute("aria-busy", on); form.querySelector("[type=submit]").disabled = on; }
  function post(fields, files) {
    if (window.TC_SHARE_PREVIEW) return window.TC_SHARE_PREVIEW(fields, files);
    /* text/plain keeps this a simple request, which is the only kind a Google script answers */
    return fetch(S.forumScript, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ id: postId, fields: fields, files: files }) })
      .then(function (r) { return r.json(); });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending || !valid()) return;
    if (!S.forumScript && !window.TC_SHARE_PREVIEW) { say("Sharing opens soon, so nothing was sent. Until then, you can reach me on the Contact page.", true); return; }
    if (!postId) postId = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12) + "x";
    var fields = {};
    new FormData(form).forEach(function (v, k) { if (typeof v === "string" && v.trim()) fields[k] = v.trim(); });
    busy(true); say(total() > 3e6 ? "Sending. This can take a few minutes on a slow connection, please keep this page open." : "Sending...");
    Promise.all(picked.map(read)).then(function (files) { return post(fields, files); }).then(function (r) {
      if (!r || !r.ok || !r.ref) throw { visitor: r && r.error };
      busy(false); say("");
      $("shareRef").textContent = r.ref;
      $("shareNext").textContent = fields.email ? "I will write to you once I have looked at it." : "You left no email, so I can't write to you. If it is approved, it will appear on this page.";
      form.hidden = true; $("shareDone").hidden = false;
      $("shareDone").focus({ preventScroll: true }); $("shareTitle").scrollIntoView({ block: "start" });
      form.reset(); picked = []; draw(); kinds(); changed();
    }).catch(function (err) {
      busy(false);
      say((err && err.visitor) || "It was not sent. Check your connection and press Send again. Your answers are still here.");
    });
  });
  $("shareAgain").addEventListener("click", function () { $("shareDone").hidden = true; form.hidden = false; $("ffFiles").focus(); });
})();
