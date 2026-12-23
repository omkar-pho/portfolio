// The portfolio page: routing between the room, the case studies, About and the panels; the laptop view and its
// scroll effects; the password step, the My Work drawer, the screen viewer, the Playground and the contact form.
// The words and pictures come from src/content (via #site-data and the <template>s Astro builds); the 3D room is
// in lobby.js and the pixel art in pixels.js.
import { paintFace, paintAvatar, paintIcon, iconCanvases, ICONS } from "./pixels.js";
import { startLobby } from "./lobby.js";
import { cvDates } from "../lib/resume";

var SITE = JSON.parse(document.getElementById("site-data").textContent);
function tpl(name) { return document.getElementById("tpl-" + name).innerHTML; }

var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- data ---------------- */
var logoFace = document.getElementById("logoFace"); if (logoFace) paintAvatar(logoFace.getContext("2d"));
// He looks toward the pointer while it is within 24 px of the avatar, and back at the visitor once it leaves.
// Mouse and pen only: a finger has no hover.
if (logoFace) (function () {
  var NEAR = 24, at = null, raf = 0, shown = "0,0";
  function look() {
    raf = 0;
    var r = logoFace.getBoundingClientRect(), lx = 0, ly = 0;
    if (at && r.width) {
      var half = r.width / 2, vx = at.x - (r.left + half), vy = at.y - (r.top + half);
      var ox = Math.max(0, Math.abs(vx) - half), oy = Math.max(0, Math.abs(vy) - half);
      if (ox * ox + oy * oy <= NEAR * NEAR) {
        var R = half + NEAR;
        lx = Math.round(Math.max(-1, Math.min(1, vx / R)) * 2);
        ly = Math.round(Math.max(-1, Math.min(1, vy / R)));
      }
    }
    var key = lx + "," + ly;
    if (key !== shown) { shown = key; paintAvatar(logoFace.getContext("2d"), lx, ly); }
  }
  function ask() { if (!raf) raf = requestAnimationFrame(look); }
  document.addEventListener("pointermove", function (e) { if (e.pointerType === "touch") return; at = { x: e.clientX, y: e.clientY }; ask(); }, { passive: true });
  document.documentElement.addEventListener("mouseleave", function () { at = null; ask(); });
  window.addEventListener("blur", function () { at = null; ask(); });
})();
var fallbackFace = document.getElementById("fallbackFace"); if (fallbackFace) paintFace(fallbackFace.getContext("2d"), false);

iconCanvases();
// the stats tick up once, in steps, like a score counter, shortly after the lobby opens
if (!reduce) Array.prototype.forEach.call(document.querySelectorAll(".stat-n[data-to]"), function (el) {
  var to = +el.getAttribute("data-to"), steps = Math.min(to, 10), i = 0;
  el.textContent = "0";
  setTimeout(function tick() { i++; el.textContent = String(Math.round(to * i / steps)); if (i < steps) setTimeout(tick, 70); }, 700);
});

var PROJECTS = SITE.projects; // id -> colour, icon, text colour, peek picture (src/content/projects.json)
var CASES = SITE.cases; // id -> name, hero, chips and every picture, for the 3D laptop and the lock (src/content/cases.json)

/* ---------------- copy email ---------------- */
var EMAIL = SITE.email;
function copyEmail(btn, done, idle) {
  function fallback() { if (btn.hasAttribute("data-tip")) btn.setAttribute("data-tip", EMAIL); else btn.textContent = EMAIL; btn.classList.add("said"); setTimeout(function () { btn.classList.remove("said"); }, 4000); }
  try {
    navigator.clipboard.writeText(EMAIL).then(function () {
      if (btn.hasAttribute("data-tip")) btn.setAttribute("data-tip", "Copied " + EMAIL); else btn.textContent = done;
      btn.classList.add("said");
      setTimeout(function () { btn.classList.remove("said"); if (btn.hasAttribute("data-tip")) btn.setAttribute("data-tip", idle); else btn.textContent = idle; }, 2200);
    }, fallback);
  } catch (e) { fallback(); }
}
document.getElementById("railEmail").addEventListener("click", function () { copyEmail(this, "Copied", "Copy email"); });

/* ---------------- 3D lobby ---------------- */
var lobby = null;
lobby = startLobby({ projects: PROJECTS, cases: CASES, reduce: reduce, onSky: function (f) { paintSky = f; } });
if (!lobby) { document.getElementById("no3d").classList.add("on"); }

// Each project's pixel icon plays a little loop while its card is hovered: the gold bars stack and shine,
// the Gantt bars fill in one after another, the ID card's details fill in, the sprout grows.
var INK = "#1C1A17", CREAM = "#F2EDE3", SHINE = "#FFF6D6";
function px(g, x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
function rowsAt(g, rows, dy, skip) {
  for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) {
    var ch = rows[j].charAt(i); if (ch === "." || (skip && skip(i, j))) continue;
    if (j + dy >= 0 && j + dy < 11) px(g, i, j + dy, ch === "a" ? INK : CREAM);
  }
}
var ICON_ANIM = {
  gold: { frames: 13, draw: function (g, f) {
    var R = ICONS.gold, drop = f < 3 ? f - 3 : 0;
    rowsAt(g, R.slice(0, 5), drop); rowsAt(g, R.slice(5), 0); // shift the top bar, keep the two below
    if (f >= 3) { var x = f - 3; [3, 7].forEach(function (y) { [x, x + 1].forEach(function (sx) { if (sx < 11 && ICONS.gold[y].charAt(sx) === "b") px(g, sx, y, SHINE); }); }); }
  } },
  gantt: { frames: 16, draw: function (g, f) {
    var R = ICONS.gantt;
    rowsAt(g, R, 0, function (i, j) { return R[j].charAt(i) === "b"; });              // the axes
    [[1, 2, 4], [4, 4, 5], [7, 7, 4]].forEach(function (b, k) {                       // [row, first column, length]
      var n = Math.max(0, Math.min(b[2], f - k * 3));
      for (var x = 0; x < n; x++) { px(g, b[1] + x, b[0], CREAM); px(g, b[1] + x, b[0] + 1, CREAM); }
    });
  } },
  idcard: { frames: 16, draw: function (g, f) {
    var R = ICONS.idcard;
    rowsAt(g, R, 0, function (i, j) { return R[j].charAt(i) === "a"; });                // the blank card
    if (f >= 2) for (var y = 4; y < 7; y++) for (var x = 1; x < 4; x++) px(g, x, y, INK);  // the photo
    for (var a = 0; a < Math.min(5, f - 3); a++) px(g, 5 + a, 4, INK);                  // the name
    for (var b = 0; b < Math.min(3, f - 8); b++) px(g, 5 + b, 6, INK);                  // the number
  } },
  sprout: { frames: 11, draw: function (g, f) {
    var R = ICONS.sprout, show = [8, 7, 6, 4, 2, 0][Math.min(f, 5)]; // rows from this one down are drawn: pot, stem, leaves
    rowsAt(g, R, 0, function (i, j) { return j < show; });
  } }
};
function paintIconStatic(c) { var g = c.getContext("2d"); g.clearRect(0, 0, 11, 11); paintIcon(g, c.getAttribute("data-icon"), 0, 0, 1, INK, CREAM); }
function animateIcon(card) {
  var c = card.querySelector(".card-art canvas"), A = ICON_ANIM[c && c.getAttribute("data-icon")];
  if (!A || reduce || card._anim) return;
  var g = c.getContext("2d"), f = 0;
  card._anim = setInterval(function () { g.clearRect(0, 0, 11, 11); A.draw(g, f); f = (f + 1) % A.frames; }, 110);
}
function stopIcon(card) { if (!card._anim) return; clearInterval(card._anim); card._anim = 0; paintIconStatic(card.querySelector(".card-art canvas")); }

// Hovering a project card shows it on the laptop screen and plays its icon.
Array.prototype.forEach.call(document.querySelectorAll(".card[data-project]"), function (card) {
  var id = card.getAttribute("data-project");
  card.addEventListener("mouseenter", function () { if (lobby) lobby.screen(id); animateIcon(card); });
  card.addEventListener("focus", function () { if (lobby) lobby.screen(id); animateIcon(card); });
  card.addEventListener("mouseleave", function () { if (lobby) lobby.screen(null); stopIcon(card); });
  card.addEventListener("blur", function () { if (lobby) lobby.screen(null); stopIcon(card); });
});

/* ---------------- case studies ----------------
   Each case is data; the layout follows from it. */
// Each case study is built by Astro (src/components/case) into a <template id="tpl-case-ID">;
// fillLaptop() copies it onto the laptop screen.
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
var caseView = "deep"; // a case study opens on the deep dive; once someone picks Highlights, the next one opens there too
// the template has the deep dive showing; if the visitor last picked Highlights, open on that
function presetView() {
  if (caseView !== "quick") return;
  var sw = lapScreen.querySelector(".dbf-mode"); if (!sw) return;
  sw.setAttribute("data-on", "quick");
  [].forEach.call(sw.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-mode") === "quick" ? "true" : "false"); });
  [].forEach.call(lapScreen.querySelectorAll(".dbf-view"), function (v) { v.hidden = v.getAttribute("data-view") !== "quick"; });
}

/* ---------------- dossier panels ---------------- */
// the résumé is built by Astro (src/components/resume) for the day the site was built. When it opens, the parts
// that depend on today's date (years in UX, the career bar, how long at each company) are worked out again.
var CV_PDF = SITE.resume.pdf, CV_FILE = SITE.resume.file;
function cvHtml() { return tpl("resume"); }
function cvRefresh() {
  var d = cvDates(SITE.resume), bar = sheetBody.querySelector(".cv-bar"), ticks = sheetBody.querySelector(".cv-ticks"), yrs = sheetBody.querySelector(".cv-facts b");
  if (bar) bar.innerHTML = d.bar;
  if (ticks) ticks.innerHTML = d.ticks;
  if (yrs) yrs.textContent = d.years + "+";
  [].forEach.call(sheetBody.querySelectorAll(".cv-co-h p b"), function (b, i) { if (d.cos[i]) b.textContent = d.cos[i]; });
}
// Inside Claude's artifact viewer a plain download link does nothing, so there the PDF goes through the viewer's
// downloads capability (it asks the visitor to confirm). Anywhere else, such as GitHub Pages, window.claude is
// absent and the links work as they are.
var cvSaver = null, cvBlob = null;
if (window.claude && typeof window.claude.use === "function") {
  window.claude.use("downloads").then(function (d) {
    cvSaver = d;
    if (d) fetch(CV_PDF).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) { cvBlob = b; }, function () {});
  }, function () {});
}
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[download]");
  if (!a || !cvSaver || !cvBlob) return;
  e.preventDefault();
  cvSaver.save({ filename: CV_FILE, data: cvBlob }).catch(function () {});
});

/* ---------------- Get in Touch: name, email (so Omkar can reply) and the requirement.
   FORM_KEY is the Web3Forms access key for EMAIL (free plan). Send delivers the note straight to that inbox
   from the page; only if that fails does it offer the visitor's own email app instead.
   The key is meant to be public: it can only send to this inbox, not read anything.
   Empty it and Send opens the visitor's email app with the note written out and addressed to EMAIL. ---------------- */
var FORM_KEY = SITE.formKey;
var ctDraft = { name: "", email: "", message: "" };
function contactHtml() { return tpl("contact"); } // built by Astro: src/components/Contact.astro
function fillContact() {
  document.getElementById("ctName").value = ctDraft.name;
  document.getElementById("ctEmail").value = ctDraft.email;
  document.getElementById("ctNeed").value = ctDraft.message;
}
function ctData() {
  return { name: document.getElementById("ctName").value.trim(), email: document.getElementById("ctEmail").value.trim(), message: document.getElementById("ctNeed").value.trim() };
}
function ctCheck() {
  var first = null;
  [["ctName", function (v) { return v ? "" : "Add your name."; }],
   ["ctEmail", function (v) { return !v ? "Add your email, so I can reply." : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? "" : "That email doesn't look right."; }],
   ["ctNeed", function (v) { return v ? "" : "Tell me a little about what you need."; }]].forEach(function (r) {
    var el = document.getElementById(r[0]), msg = r[1](el.value.trim());
    if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    document.getElementById(r[0] + "Err").textContent = msg;
    if (msg && !first) first = el;
  });
  if (first) first.focus();
  return !first;
}
function ctSubject(d) { return "Portfolio enquiry from " + d.name; }
function ctBody(d) { return d.message + "\n\n" + d.name + "\n" + d.email; }
function ctMailto(d) { return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(ctSubject(d)) + "&body=" + encodeURIComponent(ctBody(d)); }
function ctShow(kind, d) {
  var form = document.getElementById("ctForm"), done = document.getElementById("ctDone");
  if (kind === "mail") {
    done.innerHTML = '<p class="ct-done-h">Your email app should be open now.</p>' +
      "<p>Your note is written out there, addressed to <b>" + esc(EMAIL) + "</b>. Press send in that app and it reaches me.</p>" +
      "<p>Nothing opened? Copy the note and email it to me from wherever you like.</p>" +
      '<div class="ct-acts"><button class="game-go" type="button" data-ct-copy>Copy the note</button><a class="copy" href="' + esc(ctMailto(d)) + '">Open email app again</a><button class="copy" type="button" data-ct-edit>Edit the note</button></div>';
  } else {
    done.innerHTML = '<p class="ct-done-h">Sent. Thank you, ' + esc(d.name) + ".</p><p>I'll reply to <b>" + esc(d.email) + "</b>.</p>" +
      '<div class="ct-acts"><button class="copy" type="button" data-ct-edit>Write another</button></div>';
  }
  form.hidden = true; done.hidden = false; done.focus({ preventScroll: false });
}
function ctSubmit(e) {
  if (e.target.id !== "ctForm") return;
  e.preventDefault();
  if (!ctCheck()) return;
  var d = ctData(), form = e.target;
  if (form.querySelector(".ct-trap").checked) { ctShow("sent", d); return; } // a bot ticked the hidden box: say it went, send nothing
  if (!FORM_KEY) { location.href = ctMailto(d); ctShow("mail", d); return; }
  var btn = form.querySelector(".ct-send"), note = document.getElementById("ctNote");
  var ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
  btn.disabled = true; btn.textContent = "Sending…"; note.textContent = "";
  fetch("https://api.web3forms.com/submit", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, signal: ctl ? ctl.signal : undefined,
    body: JSON.stringify({ access_key: FORM_KEY, subject: ctSubject(d), from_name: "Omkar Phopale's portfolio", name: d.name, email: d.email, message: d.message })
  }).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.success) throw new Error("not sent"); }).then(function () {
    clearTimeout(timer); btn.disabled = false; btn.textContent = "Send";
    ctDraft = { name: "", email: "", message: "" }; ctShow("sent", d);
  }, function () {
    clearTimeout(timer); btn.disabled = false; btn.textContent = "Send";
    note.innerHTML = 'It didn\'t go through from here. <a href="' + esc(ctMailto(d)) + '">Send it from your email app</a> instead.';
  });
}
function ctInput(e) {
  var el = e.target;
  if (!el.closest || !el.closest("#ctForm") || !(el.name in ctDraft)) return;
  ctDraft[el.name] = el.value;
  if (el.hasAttribute("aria-invalid")) { el.removeAttribute("aria-invalid"); document.getElementById(el.id + "Err").textContent = ""; }
}
function ctClicks(e) {
  var cp = e.target.closest("[data-ct-copy]");
  if (cp) {
    var d = ctData(), text = "To: " + EMAIL + "\nSubject: " + ctSubject(d) + "\n\n" + ctBody(d);
    var said = function (t) { cp.textContent = t; setTimeout(function () { cp.textContent = "Copy the note"; }, 2600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { said("Copied"); }, function () { said("Couldn't copy here"); });
    else said("Couldn't copy here");
    return;
  }
  if (e.target.closest("[data-ct-edit]")) {
    var form = document.getElementById("ctForm");
    document.getElementById("ctDone").hidden = true; form.hidden = false; fillContact();
    document.getElementById(ctDraft.name ? "ctNeed" : "ctName").focus();
  }
}

var PANELS = {
  resume: { kicker: SITE.panels.resume, html: cvHtml, after: cvRefresh },
  about: { kicker: SITE.panels.about }, // opens as its own page after the camera reaches his face; see openAbout
  contact: { kicker: SITE.panels.contact, html: contactHtml, after: fillContact }
  // My Work has no panel: the four project cards on the home screen are the work, so it lights them up (see spotWork)
};

var wrap = document.getElementById("sheetWrap"), sheet = document.getElementById("sheet"), sheetBody = document.getElementById("sheetBody"), kicker = document.getElementById("sheetKicker");
var navLinks = Array.prototype.slice.call(document.querySelectorAll(".mainnav a")), returnFocus = null;
function setCurrent(name) { navLinks.forEach(function (a) { if (a.getAttribute("href") === "#" + name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }
var openPanel = null;
function openSheet(name) {
  if (!PANELS[name]) return closeSheet();
  openPanel = name;
  if (wrap.hidden) returnFocus = document.activeElement;
  kicker.textContent = PANELS[name].kicker;
  document.getElementById("sheetDl").hidden = name !== "resume";
  sheetBody.innerHTML = PANELS[name].html();
  if (PANELS[name].after) PANELS[name].after();
  iconCanvases(sheetBody);
  wrap.hidden = false; sheet.scrollTop = 0;
  setCurrent(name);
  if (lobby) lobby.pause();
  var t = document.getElementById("sheetTitle"); if (t) t.focus({ preventScroll: true });
  document.title = PANELS[name].kicker + ", Omkar Phopale";
}
function closeSheet() {
  if (wrap.hidden) return;
  wrap.hidden = true; sheetBody.innerHTML = ""; openPanel = null; setCurrent(""); document.title = "Omkar Phopale";
  if (lobby) lobby.play();
  if (returnFocus && returnFocus.focus) returnFocus.focus();
}

/* ---------------- the laptop view: the camera dives into Omkar's screen, then the project opens ---------------- */
var lap = document.getElementById("lapview"), lapScreen = document.getElementById("lapScreen");
var current = null, busy = false;
/* ---------------- About me: six short chapters, in Omkar's own words: who he is, the journey, how he works,
   what he values, what he does off the clock, and what's next. The strategic detail (roles, dates, skills) is in
   the résumé, so none of that is repeated here. His name is in the top bar only, so the page doesn't say it again. */
var AB_CH = SITE.about.chapters, AB_VALUES = SITE.about.values; // src/content/about.json
var AB_SCATTER = [[4, 6, -9], [60, 0, 7], [30, 30, -4], [66, 34, 12], [0, 52, 6], [38, 60, -11], [68, 70, 5], [12, 82, -6], [44, 10, 10]];
var paintSky; // set by the 3D room (it draws the window's sky over Mumbai); left unset if the room can't run
var abEl = null, abI = -1, abPhone = false, abRaf = 0, abVT = 0, abCT = 0, abTouch = null, abSwiped = false;
function two(n) { return (n < 10 ? "0" : "") + n; }
function aboutHtml() { return tpl("about"); } // built by Astro: src/components/about/About.astro
function abSetup() {
  abEl = lapScreen.querySelector(".ab"); abI = -1; abEl._vh = 0; abEl._ph = null; abEl._moved = false;
  var ln = abEl.querySelector(".ab-path-ln");
  if (ln && ln.getTotalLength) {
    var len = ln.getTotalLength(); ln.style.strokeDasharray = len; ln.style.strokeDashoffset = len; abEl._len = len;
    [].forEach.call(abEl.querySelectorAll(".ab-dot"), function (d, j) { var pt = ln.getPointAtLength(len * [0.2, 0.5, 0.79][j]); d.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")"); });
  }
  abClock(); clearInterval(abCT); abCT = setInterval(abClock, 20000);
  requestAnimationFrame(function () { abMove(); });
}
function abClock() {
  if (!abEl || !abEl.isConnected) { clearInterval(abCT); return; }
  var d = new Date(), m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 330) % 1440, h = Math.floor(m / 60), mm = m % 60, hr = h + mm / 60;
  var t = abEl.querySelector(".ab-time"); if (t) t.textContent = ((h % 12) || 12) + ":" + two(mm) + (h < 12 ? " am" : " pm");
  var w = abEl.querySelector(".ab-win"); if (!w) return;
  w.setAttribute("data-phase", hr < 5 || hr >= 20 ? "night" : hr < 7 ? "dawn" : hr < 16 ? "day" : hr < 18.5 ? "evening" : "dusk");
  var cv = w.querySelector("canvas"); if (paintSky) paintSky(cv.getContext("2d")); else cv.hidden = true;
}
// how far a chapter's own little animation has got, 0 to 1: on a computer it follows the scroll, on a phone it plays on arrival
function abPaint(i, k) {
  var ch = abEl.querySelectorAll(".ab-ch")[i], x = AB_CH[i].x, e;
  if (x === "path" && abEl._len) {
    e = Math.min(1, k / 0.7);
    ch.querySelector(".ab-path-ln").style.strokeDashoffset = (abEl._len * (1 - e)).toFixed(1);
    [].forEach.call(ch.querySelectorAll(".ab-dot"), function (d, j) { d.classList.toggle("on", e >= [0.2, 0.5, 0.79][j]); });
  } else if (x === "notes") {
    var box = ch.querySelector(".ab-notes"), W = box.clientWidth, H = box.clientHeight;
    e = Math.max(0, Math.min(1, (k - 0.08) / 0.6)); e = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
    [].forEach.call(box.children, function (n, j) {
      var a = AB_SCATTER[j], gx = (j % 3) * 34.5, gy = 22 + Math.floor(j / 3) * 19;
      var px = (a[0] + (gx - a[0]) * e) * W / 100, py = (a[1] + (gy - a[1]) * e) * H / 100, r = a[2] * (1 - e);
      n.style.transform = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px) rotate(" + r.toFixed(2) + "deg)";
    });
    box.classList.toggle("done", e > 0.97);
  } else if (x === "next") {
    e = Math.min(1, k / 0.75);
    [].forEach.call(ch.querySelectorAll(".ab-steps i"), function (b, j) { if (j < 4) b.style.setProperty("--s", Math.max(0, Math.min(1, e * 4 - j)).toFixed(3)); });
  }
}
function abPlay(i) {
  cancelAnimationFrame(abRaf);
  if (reduce) { abPaint(i, 1); return; }
  var t0 = 0;
  (function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1500); if (!abEl || !abEl.isConnected || abI !== i) return; abPaint(i, k); if (k < 1) abRaf = requestAnimationFrame(step); })(performance.now());
}
function abVal(v) {
  abEl._v = v;
  [].forEach.call(abEl.querySelectorAll(".ab-slot > span"), function (s, j) { s.classList.toggle("on", j === v); });
  [].forEach.call(abEl.querySelectorAll(".ab-vlist button"), function (b, j) { b.classList.toggle("on", j === v); b.setAttribute("aria-pressed", j === v); });
}
function abValRun(on) {
  clearInterval(abVT); if (!on) return;
  abVal(abEl._v || 0); if (reduce) return;
  abVT = setInterval(function () { if (!abEl || !abEl.isConnected || AB_CH[abI].x !== "values") { clearInterval(abVT); return; } abVal(((abEl._v || 0) + 1) % AB_VALUES.length); }, 1800);
}
function abShow(i, k) {
  var n = AB_CH.length, chs = abEl.querySelectorAll(".ab-ch"), st = abEl.querySelector(".ab-stage");
  if (i !== abI) {
    if (abI >= 0) abEl._moved = true;
    abI = i;
    [].forEach.call(chs, function (c, j) { c.classList.toggle("on", j === i); c.classList.toggle("past", j < i); c.inert = j !== i; c.setAttribute("aria-hidden", j === i ? "false" : "true"); });
    st.classList.toggle("dark", !!AB_CH[i].dark);
    st.style.setProperty("--c", AB_CH[i].c);
    var cn = abEl.querySelector(".ab-count"); cn.firstChild.textContent = two(i + 1); cn.lastChild.textContent = AB_CH[i].k;
    abEl.querySelector('[data-ab="-1"]').disabled = i === 0; abEl.querySelector('[data-ab="1"]').disabled = i === n - 1;
    abEl.querySelector(".ab-hint").textContent = abEl._moved ? "" : abPhone ? "Tap to continue" : "Scroll to continue";
    abValRun(AB_CH[i].x === "values");
    if (abPhone || reduce) abPlay(i);
  }
  if (!abPhone && !reduce) abPaint(i, k);
  [].forEach.call(abEl.querySelectorAll(".ab-seg i"), function (b, j) { b.style.setProperty("--f", j < i ? 1 : j > i ? 0 : abPhone || reduce ? 1 : Math.max(0.06, k).toFixed(3)); });
}
// the page is one screen tall per chapter on a computer, so scrolling moves through them; on a phone it is one screen in all
function abLayout() {
  if (!abEl || !abEl.isConnected) { abEl = null; return false; }
  var vh = lapScreen.clientHeight, ph = window.matchMedia("(max-width: 760px)").matches;
  if (!vh) return false;
  if (abEl._vh !== vh || abEl._ph !== ph) {
    var was = abEl._ph; abEl._vh = vh; abEl._ph = ph; abPhone = ph;
    abEl.style.setProperty("--vh", vh + "px");
    abEl.querySelector(".ab-track").style.height = ph ? vh + "px" : Math.round(vh + AB_CH.length * vh * 0.8) + "px";
    if (was !== null && was !== ph && abI >= 0) { var at = abI; abI = -1; if (ph) { lapScreen.scrollTop = 0; abShow(at, 1); } else { lapScreen.scrollTop = Math.round(at * vh * 0.8 + vh * 0.5); } }
  }
  return true;
}
function abMove() {
  if (!abLayout()) return;
  if (abPhone) { if (abI < 0) abShow(0, 1); return; }
  var L = abEl._vh * 0.8, sc = lapScreen.scrollTop, i = Math.max(0, Math.min(AB_CH.length - 1, Math.floor(sc / L)));
  abShow(i, Math.max(0, Math.min(1, (sc - i * L) / L)));
}
function abGo(j) {
  if (!abEl) return;
  j = Math.max(0, Math.min(AB_CH.length - 1, j));
  if (abPhone) { abShow(j, 1); return; }
  var L = abEl._vh * 0.8;
  lapScreen.scrollTo({ top: Math.round(j * L + L * 0.6), behavior: reduce ? "auto" : "smooth" });
}
lapScreen.addEventListener("click", function (e) {
  if (!abEl) return;
  var b = e.target.closest("[data-ab],.ab-seg,.ab-vlist button,.ab-7");
  if (b) {
    if (b.hasAttribute("data-ab")) abGo(abI + +b.getAttribute("data-ab"));
    else if (b.classList.contains("ab-seg")) abGo(+b.getAttribute("data-i"));
    else if (b.classList.contains("ab-7")) { var sv = b.parentNode; b.classList.remove("go"); sv.classList.remove("siu"); void b.offsetWidth; b.classList.add("go"); sv.classList.add("siu", "tapped"); }
    else { clearInterval(abVT); abVal(+b.getAttribute("data-v")); }
    return;
  }
  // on a phone, a tap on the chapter moves on: the left third goes back, the rest goes forward
  if (!abPhone || abSwiped || e.target.closest("a,button")) { abSwiped = false; return; }
  var area = e.target.closest(".ab-chs"); if (!area) return;
  var r = area.getBoundingClientRect(); abGo(abI + (e.clientX - r.left < r.width * 0.3 ? -1 : 1));
});
lapScreen.addEventListener("touchstart", function (e) { if (abEl && abPhone && e.touches.length === 1) abTouch = [e.touches[0].clientX, e.touches[0].clientY]; else abTouch = null; }, { passive: true });
lapScreen.addEventListener("touchend", function (e) {
  if (!abTouch || !abEl || !abPhone) return;
  var t = e.changedTouches[0], dx = t.clientX - abTouch[0], dy = t.clientY - abTouch[1]; abTouch = null;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) { abSwiped = true; abGo(abI + (dx < 0 ? 1 : -1)); }
}, { passive: true });
lapScreen.addEventListener("keydown", function (e) {
  if (!abEl || e.altKey || e.ctrlKey || e.metaKey) return;
  var onCtl = e.target.closest && e.target.closest("a,button,input,textarea");
  var d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (e.key === " " && !onCtl) d = e.shiftKey ? -1 : 1;
  if (e.key === "Home") { e.preventDefault(); abGo(0); return; }
  if (e.key === "End") { e.preventDefault(); abGo(AB_CH.length - 1); return; }
  if (!d) return;
  e.preventDefault(); abGo(abI + d);
});
/* ---------------- the mock-ups are fetched ahead of the reader. Native lazy loading inside the page's own scroll box
   only starts a picture once it scrolls into view, so it popped in late. Now every picture of an open case starts
   loading at once (the first few first), the first few of each case are fetched while the visitor is in the room,
   and the rest of a case as soon as they point at (or tap) its card. ---------------- */
var warmed = {};
function caseImgs(id) { return CASES[id] ? CASES[id].images : []; } // every picture of the case, in order
function warmCase(id, n) {
  if (!CASES[id]) return;
  caseImgs(id).slice(0, n || 99).forEach(function (src) {
    if (warmed[src]) return;
    warmed[src] = new Image(); warmed[src].decoding = "async"; warmed[src].src = src;
  });
}
function eagerImgs(root) {
  var all = Array.prototype.slice.call(root.querySelectorAll('img[loading="lazy"]'));
  all.slice(0, 6).forEach(function (im) { im.loading = "eager"; });
  setTimeout(function () { all.slice(6).forEach(function (im) { if (im.isConnected) im.loading = "eager"; }); }, 300);
}
function warmFrom(e) {
  var a = e.target && e.target.closest && e.target.closest('a[href^="#"]');
  if (a) warmCase(decodeURIComponent(a.getAttribute("href").slice(1)));
}
["pointerover", "focusin", "touchstart"].forEach(function (t) { document.addEventListener(t, warmFrom, { passive: true }); });
(function () {
  var save = navigator.connection && navigator.connection.saveData;
  if (!save) setTimeout(function () { Object.keys(CASES).forEach(function (id) { warmCase(id, 3); }); }, 2500);
})();
// A case with a summary (src/components/case/CaseSummary.astro) opens on it while the case studies are locked; its
// detailed study asks for the password. Cases without one ask for the password before they open at all.
function hasSummary(id) { return !!document.getElementById("tpl-case-sum-" + id); }
function fillLaptop(id) {
  if (typeof lbClose === "function") lbClose();
  var sum = !lockOpen() && hasSummary(id);
  lapScreen.innerHTML = tpl((sum ? "case-sum-" : "case-") + id); presetView();
  lap.classList.toggle("is-summary", sum);
  eagerImgs(lapScreen);
  lap.classList.remove("is-about"); abEl = null;
  lap.style.setProperty("--pc", PROJECTS[id].color);
  iconCanvases(lapScreen);
  lapScreen.scrollTop = 0;
  document.title = CASES[id].name + ", Omkar Phopale";
  var fig = lapScreen.querySelector(".case-fig");
  if (fig) requestAnimationFrame(function () { requestAnimationFrame(function () { fig.classList.add("on"); }); });
  lapEffects();
  countChips();
}
function fillAbout() {
  if (typeof lbClose === "function") lbClose();
  lapPar = []; lapPlates = []; lapWins = []; lapReels = []; lapTours = []; lapWipes = [];
  lapScreen.innerHTML = aboutHtml();
  lap.style.setProperty("--pc", "#4B2A86");
  lap.classList.add("is-about");
  lapScreen.scrollTop = 0;
  document.title = "About me, Omkar Phopale";
  abSetup();
}
// the debrief page's progress bar fills in steps as you read, like an XP bar
function lapProgress() {
  var bar = lapScreen.querySelector(".dbf-progress i"); if (!bar) return;
  var max = lapScreen.scrollHeight - lapScreen.clientHeight, k = max > 0 ? lapScreen.scrollTop / max : 0;
  bar.style.transform = "scaleX(" + (Math.round(k * 24) / 24) + ")";
}
// Scroll effects on the debrief page: things rise in as they come into view, the screens drift at slightly
// different speeds, and the long home screen scrolls inside its frame as you read past it.
var lapIO = null, lapPar = [], lapPlates = [], lapWins = [], lapReels = [], lapTours = [], lapWipes = [], lapTick = false;
// Depth, in both views. Screens drift at their own speed: CSS turns --p (where a thing sits in the view, from -1 at
// the top to 1 at the bottom) into a shift of --sp pixels, so a positive --sp runs ahead of the page and a negative
// one lags. Further back, each section's big number and the dotted plate under each group of screens lag more (--q).
// Still on phones and with reduced motion.
var PAR = ".dbf-screen,.dbf-hcard,.dbf-hwin,.dbf-ba,.dbf-pair-item,.dbf-pip-wf,.dbf-pip-now,.dbf-data-col,.dbf-tldr .dbf-card,.dbf-kpi b,.hl-fan .hl-item",
    PLATES = ".dbf-sec,.hl-sec,.dbf-stage,.dbf-scroller,.dbf-ba-wrap,.dbf-pair-row,.dbf-pip,.hl-fan,.hl-sys .hl-item",
    lapDirty = false, lapDeep = true;
function lapEffects() {
  if (lapIO) { lapIO.disconnect(); lapIO = null; }
  lapPar = [].slice.call(lapScreen.querySelectorAll(PAR));
  lapPlates = [].slice.call(lapScreen.querySelectorAll(PLATES));
  lapDeep = true; lapMeasure();
  lapWins = [].slice.call(lapScreen.querySelectorAll(".dbf-scroller-win"));
  // Highlights: the reel of key screens, the guided look at one screen, and the wireframes that wipe into the final
  lapReels = [].slice.call(lapScreen.querySelectorAll(".hl-reel"));
  lapTours = [].slice.call(lapScreen.querySelectorAll(".hl-tour"));
  lapWipes = [].slice.call(lapScreen.querySelectorAll(".hl-wipe"));
  lapReels.forEach(function (rl) { rl.classList.toggle("go", !reduce); rl._vh = 0; rl._i = -1; rl._n = +rl.getAttribute("data-n") || 1; rl.style.height = ""; });
  lapTours.forEach(function (t) { t._i = -1; t._fw = 0; });
  var rv = lapScreen.querySelectorAll(".rv");
  if (reduce || !("IntersectionObserver" in window)) [].forEach.call(rv, function (e) { e.classList.add("in"); });
  else {
    lapIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in"); lapIO.unobserve(e.target);
        var ba = e.target.querySelector && e.target.querySelector(".dbf-ba"); if (ba) hintCompare(ba);
        var cn = e.target.querySelector && e.target.querySelector(".hl-count"); if (cn) countUp(cn, 250);
      });
    }, { root: lapScreen, rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    [].forEach.call(rv, function (e) { lapIO.observe(e); });
  }
  lapMove();
}
// each layer's speed, and whether it sits in a row that scrolls sideways: those stay put, since a shift inside the
// row would make it scroll up and down too. Again after a resize, as the rows change with the width.
function lapMeasure() {
  lapDirty = false;
  lapPar.forEach(function (el) {
    el._sp = parseFloat(getComputedStyle(el).getPropertyValue("--sp")) || 0; el._row = inRow(el);
    if (el._row && el._p) { el._p = 0; el.style.removeProperty("--p"); }
  });
  lapPlates.forEach(function (el) { el._row = inRow(el); el._sec = el.matches(".dbf-sec,.hl-sec"); });
}
function inRow(el) {
  for (var p = el.parentElement; p && p !== lapScreen; p = p.parentElement) { var o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll") return true; }
  return false;
}
function lapMove() {
  lapTick = false; lapProgress();
  if (abEl) abMove();
  if (!lapPar.length && !lapPlates.length && !lapWins.length && !lapReels.length && !lapTours.length && !lapWipes.length) return;
  var vh = lapScreen.clientHeight, top = lapScreen.getBoundingClientRect().top, still = reduce || innerWidth <= 640;
  if (lapDirty) lapMeasure();
  // where each layer sits, measured without the shift it already has (so the drift doesn't feed on itself); a
  // section's number sits at its top, so a section is placed by its first few hundred pixels, not its middle
  var ps = [], qs = [];
  if (!still) {
    lapPar.forEach(function (el) {
      if (el._row || !el._sp) return; var r = el.getBoundingClientRect(); if (!r.height) return;
      ps.push(el, (r.top + r.height / 2 - (el._p || 0) * el._sp - top - vh / 2) / vh);
    });
    lapPlates.forEach(function (el) {
      if (el._row) return; var r = el.getBoundingClientRect(); if (!r.height) return;
      qs.push(el, (r.top + (el._sec ? Math.min(200, r.height / 2) : r.height / 2) - top - vh / 2) / vh);
    });
  }
  lapReels.forEach(function (rl) { reelMove(rl, vh, top); });
  lapTours.forEach(function (t) { tourMove(t, vh, top); });
  lapWipes.forEach(function (w) {
    if (!w.offsetParent) return;
    // the final sweeps in while the frame's middle rises from low in the view to a little above the middle
    var r = w.getBoundingClientRect(), k = (vh * 0.85 - (r.top + r.height / 2 - top)) / (vh * 0.45);
    w.style.setProperty("--k", Math.max(0, Math.min(1, k)).toFixed(3));
  });
  lapWins.forEach(function (w) {
    var im = w.querySelector("img"), r = w.getBoundingClientRect(), span = im.offsetHeight - w.clientHeight;
    if (reduce || span <= 0) { im.style.transform = ""; return; }
    // starts when the frame's top is low in the view, ends when its bottom is near the top
    var k = (top + vh * 0.8 - r.top) / (vh * 0.6 + r.height);
    k = Math.max(0, Math.min(1, (k - 0.08) / 0.84));
    im.style.transform = "translateY(" + (-k * span).toFixed(1) + "px)";
    w.style.setProperty("--k", k.toFixed(3));
  });
  if (still) {
    if (lapDeep) { lapDeep = false; lapPar.forEach(function (el) { el._p = 0; el.style.removeProperty("--p"); }); lapPlates.forEach(function (el) { el._q = undefined; el.style.removeProperty("--q"); }); }
    return;
  }
  lapDeep = true;
  for (var i = 0; i < ps.length; i += 2) { var v = Math.round(Math.max(-1, Math.min(1, ps[i + 1])) * 400) / 400; if (v !== ps[i]._p) { ps[i]._p = v; ps[i].style.setProperty("--p", v); } }
  for (i = 0; i < qs.length; i += 2) { v = Math.round(Math.max(-1, Math.min(1, qs[i + 1])) * 400) / 400; if (v !== qs[i]._q) { qs[i]._q = v; qs[i].style.setProperty("--q", v); } }
}
function lapNudge() { if (!lapTick) { lapTick = true; requestAnimationFrame(lapMove); } }
// The reel: its height is one screen plus some scroll for each picture; while it's pinned, scrolling down pans the
// row sideways, and the picture nearest the middle is the one the counter names.
function reelMove(rl, vh, top) {
  if (!rl.offsetParent || !rl.classList.contains("go")) return;
  var pin = rl.firstElementChild, tr = pin.firstElementChild, n = rl._n;
  if (rl._vh !== vh) { rl._vh = vh; rl.style.setProperty("--vh", vh + "px"); rl.style.height = Math.round(vh + (n - 1) * vh * 0.42) + "px"; }
  var r = rl.getBoundingClientRect(), span = rl.offsetHeight - vh, k = span > 0 ? Math.max(0, Math.min(1, (top - r.top) / span)) : 0;
  tr.style.transform = "translate3d(" + (-k * Math.max(0, tr.offsetWidth - pin.clientWidth)).toFixed(1) + "px,0,0)";
  pin.style.setProperty("--k", k.toFixed(3));
  rl.classList.toggle("moved", k > 0.02);
  var i = Math.round(k * (n - 1));
  if (i === rl._i) return;
  rl._i = i;
  [].forEach.call(tr.children, function (f, j) { f.classList.toggle("on", j === i); });
  pin.querySelector(".hl-reel-count b").textContent = (i < 9 ? "0" : "") + (i + 1);
}
// The guided look: the note nearest the middle of the view (on phones, the middle of the space under the pinned
// screen) is the one shown; the screen zooms and scrolls so that part sits in the frame, ringed, the rest dimmed.
function tourMove(t, vh, top) {
  if (!t.offsetParent) return;
  t.style.setProperty("--vh", vh + "px");
  var steps = t.querySelectorAll(".hl-tour-step"), stage = t.firstElementChild, frame = t.querySelector(".hl-tour-view");
  var sr = stage.getBoundingClientRect(), stacked = innerWidth <= 760, line = stacked ? (sr.bottom + top + vh) / 2 : top + vh / 2;
  var best = 0, bd = 1e9;
  [].forEach.call(steps, function (st, i) { var r = st.getBoundingClientRect(), dd = Math.abs(r.top + r.height / 2 - line); if (dd < bd) { bd = dd; best = i; } });
  if (best === t._i && frame.clientWidth === t._fw && frame.clientHeight === t._fh) return;
  t._i = best; t._fw = frame.clientWidth; t._fh = frame.clientHeight;
  [].forEach.call(steps, function (st, i) { st.classList.toggle("on", i === best); });
  var im = frame.querySelector("img"), box = frame.querySelector(".hl-tour-box"), q = steps[best].getAttribute("data-r").split(",").map(Number);
  var Fw = t._fw, Fh = t._fh, Hd = Fw * (+im.getAttribute("height")) / (+im.getAttribute("width")), rw = q[2] - q[0], rh = q[3] - q[1];
  var z = Math.max(1, Math.min(t.classList.contains("wide") ? 2.4 : 1.3, 0.86 / rw, 0.86 * Fh / (rh * Hd)));
  var W = Fw * z, H = Hd * z, tx = Fw / 2 - (q[0] + q[2]) / 2 * W, ty = Fh / 2 - (q[1] + q[3]) / 2 * H;
  tx = Math.max(Fw - W, Math.min(0, tx)); ty = Math.max(Math.min(0, Fh - H), Math.min(0, ty));
  im.style.transform = "translate(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px) scale(" + z.toFixed(3) + ")";
  box.style.left = (q[0] * W + tx - 6).toFixed(1) + "px"; box.style.top = (q[1] * H + ty - 6).toFixed(1) + "px";
  box.style.width = (rw * W + 12).toFixed(1) + "px"; box.style.height = (rh * H + 12).toFixed(1) + "px";
}
// back to top, for a case study page and for a panel like the résumé: it shows after about a screen and a half
function backToTop(scroller, btn) {
  var on = false;
  function check() {
    var want = scroller.scrollTop > scroller.clientHeight * 1.5;
    if (want !== on) { on = want; btn.classList.toggle("on", on); }
  }
  scroller.addEventListener("scroll", check, { passive: true });
  btn.addEventListener("click", function () {
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    // the button hides as the page rises, so keyboard focus goes to the page title rather than being lost
    var t = scroller.querySelector("#sheetTitle"); if (t) t.focus({ preventScroll: true });
  });
}
backToTop(lapScreen, document.getElementById("lapTop"));
backToTop(sheet, document.getElementById("sheetTop"));
lapScreen.addEventListener("scroll", lapNudge, { passive: true });
// tabbing along the reel scrolls the page to that screen, so the row pans to it rather than jumping inside its frame
lapScreen.addEventListener("focusin", function (e) {
  var f = e.target.closest && e.target.closest(".hl-reel.go .hl-item"); if (!f) return;
  var rl = f.closest(".hl-reel"), i = [].indexOf.call(f.parentNode.children, f), n = rl._n || 1;
  var at = rl.getBoundingClientRect().top - lapScreen.getBoundingClientRect().top + lapScreen.scrollTop;
  var to = at + (n > 1 ? i / (n - 1) : 0) * (rl.offsetHeight - lapScreen.clientHeight);
  // after the browser's own scroll to the focused element, which would otherwise win
  requestAnimationFrame(function () { lapScreen.scrollTop = to; });
});
window.addEventListener("resize", function () { lapDirty = true; lapNudge(); });
// the dots under a row of move cards follow the card in view (scroll events don't bubble, so listen while capturing)
lapScreen.addEventListener("scroll", function (e) {
  var row = e.target; if (!row.classList || !row.classList.contains("dbf-moves")) return;
  var dots = row.nextElementSibling, first = row.firstElementChild; if (!dots || !first || !dots.classList.contains("dbf-dots")) return;
  var n = dots.children.length, step = first.offsetWidth + (parseFloat(getComputedStyle(row).columnGap) || 0);
  var k = row.scrollLeft >= row.scrollWidth - row.clientWidth - 2 ? n - 1 : Math.round(row.scrollLeft / step);
  [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === k); });
}, { capture: true, passive: true });
// the views tabs: click a tab, or move along them with the arrow keys, Home and End
function pickView(tab) {
  var list = tab.parentNode, tabs = [].slice.call(list.children);
  tabs.forEach(function (t) { var on = t === tab; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; document.getElementById(t.getAttribute("aria-controls")).classList.toggle("on", on); });
}
lapScreen.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest(".dbf-views-tabs [role=tab]"); if (t) pickView(t); });
// Deep dive or Highlights
lapScreen.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-mode]"); if (!b) return;
  var mode = b.getAttribute("data-mode"), sw = lapScreen.querySelector(".dbf-mode"); if (!sw) return;
  var was = sw.getAttribute("data-on");
  caseView = mode;
  sw.setAttribute("data-on", mode);
  [].forEach.call(sw.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-mode") === mode ? "true" : "false"); });
  [].forEach.call(lapScreen.querySelectorAll(".dbf-view"), function (v) { v.hidden = v.getAttribute("data-view") !== mode; });
  if (was === mode && !b.closest(".hl")) return;
  // start the chosen view from its top: the switch stays in view, just under the top bar
  var top = sw.parentNode.getBoundingClientRect().top - lapScreen.getBoundingClientRect().top + lapScreen.scrollTop - 12;
  if (lapScreen.scrollTop > top) lapScreen.scrollTo({ top: top, behavior: "auto" });
  if (b.closest(".hl")) sw.querySelector('[data-mode="deep"]').focus({ preventScroll: true });
  lapEffects();
});
// the screen viewer: a screen from Highlights, as large as it fits; long screens scroll, the arrows step through the rest
var lb = document.getElementById("lb"), lbImg = document.getElementById("lbImg"), lbCap = document.getElementById("lbCap"), lbCount = document.getElementById("lbCount"),
    lbList = [], lbAt = 0, lbBack = null;
function lbShow(i) {
  lbAt = (i + lbList.length) % lbList.length;
  var f = lbList[lbAt], im = f.querySelector("img"), cap = f.querySelector("figcaption");
  lbImg.src = im.getAttribute("src"); lbImg.alt = im.alt; lbImg.width = im.width; lbImg.height = im.height;
  lb.classList.toggle("wide", im.naturalWidth ? im.naturalWidth > im.naturalHeight : +im.getAttribute("width") > +im.getAttribute("height"));
  lbCap.innerHTML = cap ? cap.innerHTML : "";
  lbCount.textContent = (lbAt + 1) + " / " + lbList.length;
  document.getElementById("lbStage").scrollTop = 0;
}
function lbOpen(fig) {
  var view = fig.closest(".hl"); lbList = [].slice.call(view.querySelectorAll(".hl-item"));
  lbBack = document.activeElement; lb.hidden = false; lbShow(lbList.indexOf(fig));
  requestAnimationFrame(function () { lb.classList.add("on"); });
  lb.querySelector(".lb-x").focus({ preventScroll: true });
}
function lbClose() {
  if (lb.hidden) return;
  lb.classList.remove("on"); lb.hidden = true; lbImg.removeAttribute("src");
  if (lbBack && lbBack.focus) lbBack.focus({ preventScroll: true });
}
lapScreen.addEventListener("click", function (e) { var s = e.target.closest && e.target.closest(".hl-shot"); if (s) lbOpen(s.closest(".hl-item")); });
lb.addEventListener("click", function (e) {
  var a = e.target.closest("[data-lb]"); if (a) { var w = a.getAttribute("data-lb"); if (w === "close") lbClose(); else lbShow(lbAt + (w === "next" ? 1 : -1)); return; }
  if (e.target === lb || e.target.id === "lbStage") lbClose();
});
lb.addEventListener("keydown", function (e) {
  if (e.key === "ArrowRight") { e.preventDefault(); lbShow(lbAt + 1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); lbShow(lbAt - 1); }
  else if (e.key === "Tab") { // keep focus on the viewer's three buttons
    var f = [].slice.call(lb.querySelectorAll("button")), i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }
});
lapScreen.addEventListener("keydown", function (e) {
  var t = e.target; if (!t.matches || !t.matches(".dbf-views-tabs [role=tab]")) return;
  var tabs = [].slice.call(t.parentNode.children), i = tabs.indexOf(t), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (j === undefined) return;
  e.preventDefault(); j = (j + tabs.length) % tabs.length; tabs[j].focus(); pickView(tabs[j]);
});
// the before and after slider: drag (or use the arrow keys) to move the line; it sweeps once on its own when first seen
lapScreen.addEventListener("input", function (e) {
  var t = e.target; if (!t.matches || !t.matches(".dbf-ba input")) return;
  t.parentNode.dataset.touched = "1"; t.parentNode.style.setProperty("--x", t.value + "%");
});
function hintCompare(ba) {
  if (reduce) return;
  var t0 = 0, input = ba.querySelector("input");
  function f(now) {
    if (ba.dataset.touched || !ba.isConnected) return;
    if (!t0) t0 = now;
    var t = (now - t0) / 1600; if (t >= 1) { ba.style.setProperty("--x", "50%"); input.value = 50; return; }
    var x = 50 + Math.sin(t * Math.PI * 2) * 22 * (1 - t * 0.35);
    ba.style.setProperty("--x", x.toFixed(1) + "%"); input.value = Math.round(x);
    requestAnimationFrame(f);
  }
  setTimeout(function () { requestAnimationFrame(f); }, 350);
}
// the hero numbers count up once the page has faded in
function countChips() {
  [].forEach.call(lapScreen.querySelectorAll(".dbf-chips b[data-n]"), function (b) { countUp(b, 450); });
}
function countUp(b, wait) {
  if (reduce) return;
  var m = /^(\d+)(.*)$/.exec(b.dataset.n); if (!m) return;
  var to = +m[1], rest = m[2], t0 = 0;
  // hold the final number's width while it counts, so the words beside it don't hop to the next line and back
  b.style.minWidth = b.getBoundingClientRect().width + "px";
  b.textContent = "0" + rest;
  function f(now) {
    if (!b.isConnected) return;
    if (!t0) t0 = now;
    var t = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - t, 3);
    b.textContent = Math.round(to * e) + rest;
    if (t < 1) requestAnimationFrame(f); else b.style.minWidth = "";
  }
  setTimeout(function () { requestAnimationFrame(f); }, wait);
}
// A pixel-exact copy of the laptop screen, laid over the 3D screen, so the page can dissolve out of it.
function openProject(id) {
  // from a panel (the résumé, Get in Touch) the project opens straight away; the camera flight is only for the room
  var direct = !wrap.hidden;
  if (direct) { wrap.hidden = true; sheetBody.innerHTML = ""; openPanel = null; }
  setCurrent("work");
  if (current && !lap.hidden) { // page to page (About included): a straight swap, landing on the new page's title
    var fromFace = current === "about";
    current = id; fillLaptop(id); if (lobby) { if (fromFace) lobby.snap(id); else lobby.swap(id); }
    var t = document.getElementById("sheetTitle"); if (t) t.focus({ preventScroll: true });
    return;
  }
  if (busy) return;
  zoomIn(id, function () { fillLaptop(id); }, function (arrive) { if (direct) { lobby.snap(id); arrive(); } else lobby.focus(id, arrive); });
}
// About me: from the room, the camera flies to his face and the page opens from there. From a project or a panel
// (the résumé, Get in Touch) it opens straight away with no flight: the flight to his face is for the room only.
function openAbout() {
  var direct = !wrap.hidden;
  if (direct) { wrap.hidden = true; sheetBody.innerHTML = ""; openPanel = null; }
  setCurrent("about");
  if (current === "about") return;
  if (current && !lap.hidden) { // from a project: a straight swap, like project to project
    current = "about"; fillAbout(); if (lobby) lobby.snap("about");
    return;
  }
  if (busy) return;
  zoomIn("about", fillAbout, function (arrive) { if (direct) { lobby.snap("about"); arrive(); } else lobby.face(arrive); });
}
function zoomIn(name, fill, fly) {
  current = name; busy = true;
  document.body.classList.add("zoomed");
  function arrive() {
    fill();
    lap.hidden = false;
    lapScreen.classList.remove("in");
    void lapScreen.offsetWidth;
    requestAnimationFrame(function () { lapScreen.classList.add("in"); });
    setTimeout(function () { busy = false; if (lobby && current === name) lobby.pause(); caughtUp(); }, reduce ? 0 : 700);
    var t = document.getElementById("sheetTitle"); if (t) t.focus({ preventScroll: true });
  }
  if (!lobby) { arrive(); return; }
  lobby.play();
  fly(arrive);
}
// A project picked while the camera was still moving is not dropped: once it settles, open what the address now asks for.
function caughtUp() {
  var name = decodeURIComponent(location.hash.slice(1));
  if (!busy && (CASES[name] || name === "about") && name !== current) route();
}
function closeProject(after, instant) {
  if (!current) { if (after) after(); return; }
  if (instant) { // no fade and no flight back: the room snaps home behind whatever opens next
    lap.hidden = true; lapScreen.innerHTML = ""; current = null; busy = false;
    document.body.classList.remove("zoomed"); setCurrent(""); document.title = "Omkar Phopale";
    if (lobby) lobby.home();
    if (after) after();
    return;
  }
  busy = true;
  function back() {
    lap.hidden = true; lapScreen.innerHTML = ""; current = null;
    document.body.classList.remove("zoomed"); setCurrent(""); document.title = "Omkar Phopale";
    if (!lobby) { busy = false; if (after) after(); caughtUp(); return; }
    lobby.play();
    lobby.unfocus(function () { busy = false; if (after) after(); caughtUp(); });
  }
  if (!lobby || reduce) { back(); return; }
  lobby.play();
  lapScreen.classList.remove("in");
  setTimeout(back, 460);
}

/* ---------------- My Work: the four project cards on the home screen are the work. The room dims, the cards light up
   one after another, and each one takes a turn on his laptop (or phone) screen, as if hovered. ---------------- */
var spotCards = Array.prototype.slice.call(document.querySelectorAll(".cards a.card")), spotSay = document.getElementById("spotSay");
var spotTimers = [], byKeys = false;
document.addEventListener("keydown", function () { byKeys = true; }, true);
document.addEventListener("pointerdown", function () { byKeys = false; }, true);
function spotRest() { // the screen and icons go back to whatever the visitor is actually pointing at
  var held = spotCards.filter(function (c) { return c === document.activeElement || c.matches(":hover"); })[0];
  spotCards.forEach(function (c) { if (c !== held) stopIcon(c); });
  if (lobby && !current) lobby.screen(held ? held.getAttribute("data-project") : null);
}
function endSpot() {
  var b = document.body;
  if (!b.classList.contains("spot")) return;
  spotTimers.forEach(clearTimeout); spotTimers = [];
  b.classList.remove("spot"); b.classList.add("spot-end");
  spotRest();
  if (!current && wrap.hidden) setCurrent("");
  spotTimers.push(setTimeout(function () { b.classList.remove("spot-end"); }, 450));
}
/* ---------------- My Work drawer ---------------- */
var drawerWrap = document.getElementById("drawerWrap"), drawerEl = document.getElementById("drawer"), drawerList = document.getElementById("drawerList"),
    drawerOn = false, drawerBack = null, drawerTimer = 0, drawerPhone = matchMedia("(orientation: portrait) and (max-width: 820px)");
function drawerCards() {
  var open = lockOpen();
  drawerList.innerHTML = spotCards.map(function (c, i) {
    var id = c.getAttribute("data-project"), P = PROJECTS[id], here = id === current,
        txt = function (sel) { var n = c.querySelector(sel); return n ? n.textContent : ""; };
    return '<a class="dcard' + (here ? " here" : "") + (open && P.peek ? "" : " nopeek") + '" href="#' + id + '" data-project="' + id + '" style="' + c.getAttribute("style") + ";--i:" + i + '"' + (here ? ' aria-current="page"' : "") + ">" +
      '<span class="card-art"><canvas class="pix" data-icon="' + P.icon + '" aria-hidden="true"></canvas></span>' +
      '<span class="dcard-text"><span class="dcard-tag">' + txt(".card-tag") + '</span><span class="dcard-title">' + txt(".card-title") + "</span>" +
      '<span class="dcard-line">' + txt(".card-line") + "</span></span>" +
      (open && P.peek ? '<span class="dcard-peek' + (P.wide ? " wide" : "") + '"><img src="' + P.peek + '" alt="" loading="lazy" decoding="async"></span>' : "") +
      (here ? '<span class="dcard-state">You\u2019re here</span>' : !open ? '<span class="dcard-state">' + (hasSummary(id) ? "Summary" : "Locked") + "</span>" : "") + "</a>";
  }).join("");
  iconCanvases(drawerList);
}
function openDrawer() {
  if (drawerOn) return;
  drawerOn = true; clearTimeout(drawerTimer);
  drawerBack = document.activeElement;
  drawerCards();
  drawerWrap.hidden = false; void drawerWrap.offsetWidth; drawerWrap.classList.add("on");
  setCurrent("work");
  document.getElementById("drawerTitle").focus({ preventScroll: true });
}
function closeDrawer(keepFocus) {
  if (!drawerOn) return;
  drawerOn = false;
  drawerWrap.classList.remove("on");
  drawerEl.style.transform = "";
  setCurrent(openPanel || (current ? "work" : ""));
  clearTimeout(drawerTimer);
  drawerTimer = setTimeout(function () { drawerWrap.hidden = true; drawerList.innerHTML = ""; }, reduce ? 0 : 500);
  if (!keepFocus && drawerBack && drawerBack.focus) drawerBack.focus({ preventScroll: true });
}
drawerWrap.addEventListener("click", function (e) {
  if (e.target.closest("[data-drawer-close]")) { closeDrawer(); return; }
  var card = e.target.closest(".dcard");
  if (card && card.classList.contains("here")) { e.preventDefault(); closeDrawer(); } // already on it: just close
});
// the icon plays while a card is pointed at, as it does in the room
drawerList.addEventListener("pointerover", function (e) { var c = e.target.closest(".dcard"); if (c) animateIcon(c); });
drawerList.addEventListener("pointerout", function (e) { var c = e.target.closest(".dcard"); if (c && !c.contains(e.relatedTarget)) stopIcon(c); });
drawerWrap.addEventListener("keydown", function (e) {
  var cards = [].slice.call(drawerList.querySelectorAll(".dcard")), i = cards.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    var j = i < 0 ? (e.key === "ArrowDown" ? 0 : cards.length - 1) : (i + (e.key === "ArrowDown" ? 1 : -1) + cards.length) % cards.length;
    cards[j].focus();
    return;
  }
  if (e.key !== "Tab") return; // keep Tab inside the drawer while it's open
  var f = [].slice.call(drawerEl.querySelectorAll("a[href], button, [tabindex='-1']#drawerTitle")).filter(function (n) { return n.offsetParent !== null; });
  var first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === document.getElementById("drawerTitle"))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
// on a phone, drag the sheet down by its handle (or its header) to put it away
var dragY = null, dragDy = 0;
drawerEl.addEventListener("pointerdown", function (e) {
  if (!drawerPhone.matches || e.target.closest("a, button") || !e.target.closest(".drawer-grip, .drawer-head")) return;
  dragY = e.clientY; dragDy = 0; drawerEl.classList.add("drag");
  try { drawerEl.setPointerCapture(e.pointerId); } catch (err) {}
});
drawerEl.addEventListener("pointermove", function (e) {
  if (dragY === null) return;
  dragDy = Math.max(0, e.clientY - dragY); drawerEl.style.transform = "translateY(" + dragDy + "px)";
});
function endDrag() {
  if (dragY === null) return;
  dragY = null; drawerEl.classList.remove("drag");
  if (dragDy > 80) closeDrawer(); else drawerEl.style.transform = "";
}
drawerEl.addEventListener("pointerup", endDrag);
drawerEl.addEventListener("pointercancel", endDrag);

function spotWork() {
  var b = document.body;
  spotTimers.forEach(clearTimeout); spotTimers = [];
  b.classList.remove("spot", "spot-end"); void b.offsetWidth; b.classList.add("spot");
  setCurrent("work");
  spotSay.textContent = "";
  spotTimers.push(setTimeout(function () {
    spotSay.textContent = "My work: " + spotCards.map(function (c) { return c.querySelector(".card-title").textContent; }).join(", ") + ". Pick one to open its case study.";
  }, 80));
  if (byKeys && spotCards[0]) spotCards[0].focus();
  spotCards.forEach(function (c, i) {
    spotTimers.push(setTimeout(function () {
      if (i) stopIcon(spotCards[i - 1]);
      animateIcon(c); if (lobby) lobby.screen(c.getAttribute("data-project"));
    }, 200 + i * 650));
  });
  spotTimers.push(setTimeout(spotRest, 200 + spotCards.length * 650));
  spotTimers.push(setTimeout(endSpot, 200 + spotCards.length * 650 + 500));
}
// any tap, scroll or key ends it early (a tap on a card still opens that card)
["pointerdown", "wheel", "keydown"].forEach(function (t) { document.addEventListener(t, endSpot, { capture: true, passive: true }); });

// The shared version: projects open as usual (the camera dives into his screen). A section not listed in READY
// gets a "Coming soon" and a salute instead. Set COMING_SOON to false to open every panel.
var COMING_SOON = true, READY = { resume: true, about: true, contact: true }, bubbleTimer = 0;
function comingSoon(name) {
  document.getElementById("bubbleSub").textContent = PANELS[name] ? PANELS[name].kicker : "";
  if (lobby) { lobby.salute(); return; }
  var b = document.getElementById("bubble"); b.classList.add("on"); clearTimeout(bubbleTimer); bubbleTimer = setTimeout(function () { b.classList.remove("on"); }, 2600);
}
// On a page (a case study or a panel) the visitor stays put: a small "Coming soon" note pops up at the bottom instead
function soonToast(name) {
  var b = document.getElementById("bubble");
  document.getElementById("bubbleSub").textContent = PANELS[name] ? PANELS[name].kicker : "";
  b.classList.remove("on"); b.classList.add("toast"); void b.offsetWidth; b.classList.add("on");
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(function () { b.classList.remove("on"); bubbleTimer = setTimeout(function () { b.classList.remove("toast"); }, 320); }, 2400);
}
/* ---------------- the password step ----------------
   Case studies open only after the visitor enters the password Omkar shares with them. This is a light gate for a
   static page: only a SHA-256 fingerprint of the password is stored here, but it keeps casual visitors out, not a
   determined one. Once entered, it is remembered for the rest of the visit.
   LOCK_STRICT is the switch: true = only the password whose SHA-256 is LOCK_HASH opens it; false = anything typed
   opens it. To change the password, put the new password's SHA-256 (lowercase) in LOCK_HASH. */
var LOCK_STRICT = true;
var LOCK_HASH = "ad05dcca5181e72fc21306e39ba8bfa0aa33d3fd5b3448f0d4369996a4d4288a";
var lockWrap = document.getElementById("lockWrap"), lockForm = document.getElementById("lockForm"), lockInput = document.getElementById("lockInput"),
    lockErr = document.getElementById("lockErr"), lockTarget = null, lockBack = null, passedLock = false;
function lockOpen() {
  if (passedLock) return true;
  try { var got = sessionStorage.getItem("op-pass"); return LOCK_STRICT ? got === LOCK_HASH : !!got; } catch (e) { return false; }
}
function askPassword(id) {
  lockTarget = id; lockBack = document.activeElement;
  document.getElementById("lockSub").textContent = hasSummary(id)
    ? "The detailed " + CASES[id].name + " study is password protected. Enter the password I shared with you to read it."
    : "The " + CASES[id].name + " case study is locked. Enter the password I shared with you to open it.";
  document.getElementById("lockArt").style.setProperty("--lc", PROJECTS[id] ? PROJECTS[id].color : "#4B2A86");
  lockInput.value = ""; lockErr.textContent = "";
  lockWrap.hidden = false; if (lobby) lobby.pause();
  setTimeout(function () { lockInput.focus(); }, 30);
}
function closeLock() {
  if (lockWrap.hidden) return;
  lockWrap.hidden = true; if (lobby && lap.hidden) lobby.play();
  if (lockBack && lockBack.focus) lockBack.focus();
}
function fingerprint(text) {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  });
}
lockForm.addEventListener("submit", function (e) {
  e.preventDefault();
  var v = lockInput.value.trim().toLowerCase();
  if (!v) { lockErr.textContent = "Type the password first."; return; }
  if (!LOCK_STRICT) { // open for now: whatever was typed lets them in
    passedLock = true; try { sessionStorage.setItem("op-pass", "open"); } catch (err) {}
    var go = lockTarget; lockWrap.hidden = true; if (lobby && lap.hidden) lobby.play();
    unlocked(go); return;
  }
  var check; try { check = fingerprint(v); } catch (err) { lockErr.textContent = "This browser can't check the password here."; return; }
  check.then(function (h) {
    if (h === LOCK_HASH) {
      passedLock = true; try { sessionStorage.setItem("op-pass", LOCK_HASH); } catch (err) {}
      var id = lockTarget; lockWrap.hidden = true; if (lobby && lap.hidden) lobby.play();
      unlocked(id);
    } else {
      lockErr.textContent = "That's not it. Try again.";
      lockForm.classList.remove("shake"); void lockForm.offsetWidth; lockForm.classList.add("shake");
      lockInput.select();
    }
  }, function () { lockErr.textContent = "This browser can't check the password here."; });
});
lockWrap.addEventListener("click", function (e) { if (e.target.closest("[data-lock-close]")) closeLock(); });
function unlocked(id) {
  if (current === id && !lap.hidden) { showDetail(id); return; } // its summary is open: swap in the detailed study
  location.hash = id;
}
function showDetail(id) {
  fillLaptop(id);
  var t = document.getElementById("sheetTitle"); if (t) t.focus({ preventScroll: true });
}
// "Read the detailed study", on a case's summary
lapScreen.addEventListener("click", function (e) {
  if (!e.target.closest("[data-detail]") || !CASES[current]) return;
  if (lockOpen()) showDetail(current); else askPassword(current);
});

function route() {
  var name = decodeURIComponent(location.hash.slice(1));
  if (drawerOn && name !== "work") closeDrawer(true);
  if (CASES[name] && !lockOpen() && !hasSummary(name)) {
    try { history.replaceState(null, "", "#" + (current || openPanel || "lobby")); } catch (e) {}
    askPassword(name);
    return;
  }
  if (CASES[name]) { openProject(name); return; }
  if (name === "about" && READY.about) { openAbout(); return; }
  if (name === "work") {
    // on a page: the drawer opens (or closes) over it and the address stays the page's
    if (current || openPanel) {
      try { history.replaceState(null, "", "#" + (current || openPanel)); } catch (e) {}
      if (drawerOn) closeDrawer(); else openDrawer();
      return;
    }
    // in the room: light up the cards
    try { history.replaceState(null, "", "#lobby"); } catch (e) {}
    spotWork();
    return;
  }
  if (COMING_SOON && name && name !== "lobby" && !READY[name]) {
    if (current || openPanel) { // on a page: stay there, keep its address, and say it's coming
      try { history.replaceState(null, "", "#" + (current || openPanel)); } catch (e) {}
      soonToast(name);
      return;
    }
    try { history.replaceState(null, "", "#lobby"); } catch (e) {}
    closeSheet(); // the résumé may be open; the salute happens in the lobby
    // from inside a project (say "All work"), fly back out to the lobby first, then salute
    if (current) closeProject(function () { comingSoon(name); }); else comingSoon(name);
    return;
  }
  // from inside a project (or About), the résumé and Get in Touch open straight away, without flying back out first
  if (current) { closeProject(function () { if (PANELS[name]) openSheet(name); }, !!PANELS[name]); return; }
  if (!name || name === "lobby") closeSheet(); else openSheet(name);
}
window.addEventListener("hashchange", route);
function closeClicks(e) {
  if (e.target.closest("[data-close]")) { location.hash = "lobby"; return; }
  var cp = e.target.closest("[data-copy]"); if (cp) copyEmail(cp, "Copied", "Copy email");
  var mo = e.target.closest("[data-more]");
  if (mo) {
    var open = mo.getAttribute("aria-expanded") !== "true";
    [].forEach.call(mo.parentNode.querySelectorAll(".cv-pts li"), function (li, i) { if (i >= 4) li.hidden = !open; });
    mo.setAttribute("aria-expanded", open ? "true" : "false");
    mo.textContent = open ? "Show less" : "Show " + mo.getAttribute("data-more") + " more";
  }
}
wrap.addEventListener("click", closeClicks);
wrap.addEventListener("click", ctClicks);
wrap.addEventListener("submit", ctSubmit);
wrap.addEventListener("input", ctInput);
lap.addEventListener("click", closeClicks);
/* ---------------- the Playground (opened from the arcade machine) ---------------- */
var GAMES = SITE.games; // id -> name and address (src/content/games.json)
var playWrap = document.getElementById("playWrap"), playList = document.getElementById("playList"), leave = document.getElementById("leave"), playBack = null;
function showGames() { leave.hidden = true; playList.hidden = false; }
function openPlayground() {
  if (current || !wrap.hidden) return;
  playBack = document.activeElement; showGames(); playWrap.hidden = false;
  if (lobby) lobby.pause();
  document.getElementById("playTitle").focus({ preventScroll: true });
}
function closePlayground() {
  if (playWrap.hidden) return;
  playWrap.hidden = true; if (lobby) lobby.play();
  if (playBack && playBack.focus) playBack.focus();
}
// Before any game opens, say plainly that it leaves the portfolio and where it goes.
function askLeave(id) {
  var gm = GAMES[id], go = document.getElementById("leaveGo");
  document.getElementById("leaveName").textContent = gm.name;
  document.getElementById("leaveHost").textContent = gm.url.replace(/^https?:\/\//, "");
  go.href = gm.url; go.textContent = "Open " + gm.name + " in a new tab";
  playList.hidden = true; leave.hidden = false; go.focus();
}
playWrap.addEventListener("click", function (e) {
  if (e.target.closest("[data-play-close]")) { closePlayground(); return; }
  var b = e.target.closest("[data-game]"); if (b) { askLeave(b.getAttribute("data-game")); return; }
  if (e.target.closest("#leaveStay")) { showGames(); playList.querySelector(".game-go").focus(); return; }
  if (e.target.closest("#leaveGo")) setTimeout(function () { showGames(); closePlayground(); }, 300);
});
if (lobby) lobby.onArcade(openPlayground);
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (!lockWrap.hidden) { closeLock(); return; }
  if (!playWrap.hidden) { if (!leave.hidden) showGames(); else closePlayground(); return; }
  if (!lb.hidden) { lbClose(); return; }
  if (drawerOn) { closeDrawer(); return; }
  if (!wrap.hidden || current) location.hash = "lobby";
});
route();
