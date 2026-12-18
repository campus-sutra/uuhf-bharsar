(function () {
"use strict";
var d = document, root = d.documentElement;
var link = d.querySelector('link[rel="assistant-index"]');
if (!link || d.getElementById("cca-panel")) return;
var BASE = new URL(link.href, location.href).pathname.replace(/\/site\/assistant-index\.js.*$/, "");
var L = function (u) { return typeof u === "string" && u.charAt(0) === "/" && !(BASE && u.indexOf(BASE + "/") === 0) ? BASE + u : u; };
var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };
var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var lang = ss.get("cca-lang") || (root.dataset.lang === "hi" ? "hi" : "en");
var T = {
  en: { open: "Ask", title: "Campus help assistant", sub: "Answers only from this website", hi: "हिन्दी", clear: "Clear chat", close: "Close", ph: "Type your question…", send: "Send", mic: "Speak your question", listen: "Listening…",
    note: "Answers come only from this website. Nothing is tracked; your chat stays in this browser tab until you clear it or close the tab.", note2: " Questions it cannot answer are counted, without your name, so the office can add answers.",
    hello: "Namaste! I answer from this website: admissions, programmes, fees, hostels, teachers, farmers' help, notices and contacts. Choose a topic or type a question.",
    loading: "Loading…", none: "I could not find that on this website, so I won't guess.", tryo: "You can ask the office directly:", ask: "Ask the office", read: "Read aloud", src: "Source", more: "More",
    refd: "Your reference", mailnote: "Your e-mail app opens with the question filled in; nothing is sent until you press Send there.", back: "Back to topics" },
  hi: { open: "सहायता", title: "कैंपस सहायता", sub: "केवल इस वेबसाइट की जानकारी से उत्तर", hi: "English", clear: "बातचीत मिटाएँ", close: "बंद करें", ph: "अपना प्रश्न लिखें…", send: "भेजें", mic: "बोलकर पूछें", listen: "सुन रहा है…",
    note: "उत्तर केवल इसी वेबसाइट से आते हैं। कोई ट्रैकिंग नहीं; बातचीत इसी ब्राउज़र टैब में रहती है, जब तक आप उसे मिटा न दें या टैब बंद न करें।", note2: " जिन प्रश्नों का उत्तर नहीं मिलता, वे बिना आपके नाम के गिने जाते हैं ताकि कार्यालय उत्तर जोड़ सके।",
    hello: "नमस्ते! मैं इस वेबसाइट की जानकारी से उत्तर देता हूँ: प्रवेश, पाठ्यक्रम, शुल्क, छात्रावास, शिक्षक, किसान सहायता, सूचनाएँ और संपर्क। विषय चुनें या प्रश्न लिखें।",
    loading: "लोड हो रहा है…", none: "यह जानकारी इस वेबसाइट पर नहीं मिली, इसलिए मैं अनुमान नहीं लगाऊँगा।", tryo: "आप सीधे कार्यालय से पूछ सकते हैं:", ask: "कार्यालय से पूछें", read: "सुनें", src: "स्रोत", more: "और",
    refd: "आपका संदर्भ", mailnote: "आपका ई-मेल ऐप प्रश्न के साथ खुलेगा; वहाँ भेजें दबाने पर ही संदेश जाएगा।", back: "विषयों पर लौटें" } };
var t = function (k) { return (T[lang] || T.en)[k] || T.en[k]; };
var tr = function (en, hi) { return lang === "hi" && hi ? hi : en; };
var I = null, ENG = null, mode = null, lastIntent = "general";
var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>';

/* ---------- the panel ---------- */
var btn = d.createElement("button");
btn.type = "button"; btn.className = "cca-launch"; btn.setAttribute("aria-haspopup", "dialog"); btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "cca-panel");
var panel = d.createElement("section");
panel.id = "cca-panel"; panel.className = "cca"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "cca-title");
var SR = window.SpeechRecognition || window.webkitSpeechRecognition, canSpeak = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
function frame() {
  btn.innerHTML = ICON + "<span>" + esc(t("open")) + "</span>"; btn.setAttribute("aria-label", t("title"));
  panel.innerHTML = '<div class="cca-h"><div class="sp"><h2 id="cca-title">' + esc(t("title")) + "</h2><p>" + esc(t("sub")) + '</p></div><button type="button" data-a="lang" lang="' + (lang === "hi" ? "en" : "hi") + '">' + esc(t("hi")) + '</button><button type="button" data-a="clear">' + esc(t("clear")) + '</button><button type="button" data-a="close" aria-label="' + esc(t("close")) + '">✕</button></div>' +
    '<div class="cca-log" role="log" aria-live="polite" aria-relevant="additions" tabindex="0"></div><div class="cca-chips" role="group" aria-label="Topics"></div>' +
    '<form class="cca-f"><label class="sr" for="cca-q" style="position:absolute;left:-9999px">' + esc(t("ph")) + '</label><input id="cca-q" name="q" autocomplete="off" maxlength="200" placeholder="' + esc(t("ph")) + '">' +
    (SR ? '<button type="button" class="mic" aria-pressed="false" aria-label="' + esc(t("mic")) + '" title="' + esc(t("mic")) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg></button>' : "") + '<button type="submit">' + esc(t("send")) + '</button></form><p class="cca-note">' + esc(t("note") + (I && I.post ? t("note2") : "")) + "</p>";
}
frame();
d.body.appendChild(btn); d.body.appendChild(panel);
var $ = function (s) { return panel.querySelector(s); };
var started = false;
function open() { panel.hidden = false; btn.setAttribute("aria-expanded", "true"); if (!started) { started = true; restore(); } $("#cca-q").focus(); load(function () {}); }
function close() { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.focus(); if (canSpeak) speechSynthesis.cancel(); }
btn.addEventListener("click", open);
panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
panel.addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  var a = b.getAttribute("data-a");
  if (a === "close") close();
  else if (a === "clear") { ss.set("cca-log", null); try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf("cca-miss-") === 0) ss.set(k, null); }); } catch (e) {} $(".cca-log").innerHTML = ""; mode = null; greet(); }
  else if (a === "lang") { lang = lang === "hi" ? "en" : "hi"; ss.set("cca-lang", lang); var log = $(".cca-log").innerHTML; frame(); wire(); $(".cca-log").innerHTML = log; chips(TOP()); $("#cca-q").focus(); }
  else if (a === "read") speak(b.closest(".cca-m"));
  else if (a === "ask") askOffice(b.getAttribute("data-q"), b.getAttribute("data-o"));
  else if (b.hasAttribute("data-chip")) chip(b.getAttribute("data-chip"), b.textContent);
});
function wire() {
  $(".cca-f").addEventListener("submit", function (e) { e.preventDefault(); var q = $("#cca-q").value.trim(); if (!q) return; $("#cca-q").value = ""; ask(q); });
  var m = $(".mic"); if (m && SR) m.addEventListener("click", function () { listen(m); });
}
wire();

/* ---------- the conversation ---------- */
function add(role, html, keep) {
  var div = d.createElement("div"); div.className = "cca-m " + role; div.innerHTML = html;
  if (role === "b" && canSpeak && !/data-a="read"/.test(html)) { var acts = div.querySelector(".acts"); if (!acts) { acts = d.createElement("div"); acts.className = "acts"; div.appendChild(acts); } acts.insertAdjacentHTML("beforeend", '<button type="button" data-a="read">🔊 ' + esc(t("read")) + "</button>"); }
  $(".cca-log").appendChild(div); div.scrollIntoView({ block: "nearest" }); $(".cca-log").scrollTop = $(".cca-log").scrollHeight;
  if (keep !== false) { var all = JSON.parse(ss.get("cca-log") || "[]"); all.push([role, div.innerHTML]); ss.set("cca-log", JSON.stringify(all.slice(-40))); }
  return div;
}
function restore() { var all = JSON.parse(ss.get("cca-log") || "[]"); if (!all.length) return greet(); all.forEach(function (m) { add(m[0], m[1], false); }); chips(TOP()); }
function greet() { add("b", "<p>" + esc(t("hello")) + "</p>"); chips(TOP()); }
var waiting = null;
function load(done) {
  if (window.CC_ASSIST) { if (!ENG) ENG = engine(window.CC_ASSIST); I = window.CC_ASSIST; return done(); }
  if (waiting) return waiting.push(done);
  waiting = [done];
  var w = add("b", "<p>" + esc(t("loading")) + "</p>", false);
  var s = d.createElement("script"); s.src = link.href; s.async = true;
  s.onload = function () { w.remove(); I = window.CC_ASSIST; ENG = engine(I); var q = waiting; waiting = null; if (I.post) $(".cca-note").textContent = t("note") + t("note2"); q.forEach(function (f) { f(); }); };
  s.onerror = function () { w.innerHTML = "<p>" + esc(t("none")) + "</p>"; };
  d.head.appendChild(s);
}

/* ---------- the engine: normalising, synonyms, BM25, spelling ---------- */
var STOP = {};
("a an the is are am was were be to of in on at for from by with and or not no do does did can could will would should i me my we our you your it its this that these those what which who whom whose how when where why " +
 "campus parisar परिसर please tell know want need about give show find get there here any some all much many more most also just only than then so if is there have has " +
 "kya hai hain ka ki ke ko me mein mai se par aur ya bhi kaise kab kahan kaun kitna kitni kitne batao bataiye bataye chahiye chahie mujhe muje hum ham apna apni koi kuch sabse yeh ye woh wo liye lie hota hoti hote " +
 "का की के को में से पर और या भी है हैं था थी थे क्या कैसे कब कहाँ कहां कौन कितना कितनी कितने बताइए बताओ बताएं चाहिए मुझे हम अपना अपनी कोई कुछ यह ये वह वो लिए होता होती होते एक").split(" ").forEach(function (w) { STOP[w] = 1; });
function N(s) {
  s = String(s || "").toLowerCase(); if (s.normalize) s = s.normalize("NFKC");
  s = s.replace(/\bb\s?\.?\s?sc\b/g, "bsc").replace(/\bm\s?\.?\s?sc\b/g, "msc").replace(/\bph\s?\.?\s?d\b/g, "phd").replace(/\bb\s?\.?\s?tech\b/g, "btech").replace(/\bm\s?\.?\s?tech\b/g, "mtech")
    .replace(/\bk\.?\s?v\.?\s?k\b/g, "kvk").replace(/\br\.?\s?t\.?\s?i\b/g, "rti").replace(/\bv\.\s?c\.?/g, "vc").replace(/(\d)(st|nd|rd|th)\b/g, "$1");
  return s.replace(/[^a-z0-9ऀ-ॿ\s]+/g, " ").replace(/\s+/g, " ").trim();
}
function stem(w) {
  if (!/^[a-z]+$/.test(w) || w.length <= 3) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + "y";
  if (/(ss|us|is|ous)$/.test(w)) return w;
  if (/(sh|ch|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}
function engine(ix) {
  var syn = {}, phrases = [];
  (ix.syn || []).forEach(function (g) { var c = stem(N(g[0]).split(" ")[0]); g.forEach(function (a) { var n = N(a); if (!n) return; if (n.indexOf(" ") > 0) phrases.push([n, c]); else syn[stem(n)] = c; }); });
  phrases.sort(function (a, b) { return b[0].length - a[0].length; });
  function toks(s) {
    var n = " " + N(s) + " ";
    phrases.forEach(function (p) { if (n.indexOf(" " + p[0] + " ") >= 0) n = n.split(" " + p[0] + " ").join(" " + p[1] + " "); });
    return n.trim().split(" ").filter(function (w) { return w && !STOP[w]; }).map(function (w) { var s1 = stem(w); return syn[s1] || syn[w] || s1; });
  }
  var df = {}, docs = ix.docs.map(function (doc, i) {
    var tt = toks(doc.t + " " + (doc.h || "") + " " + (doc.w || "")), xt = toks((doc.x || "") + " " + (doc.f || []).map(function (f) { return f[1]; }).join(" "));
    var tf = {}; tt.forEach(function (w) { tf[w] = (tf[w] || 0) + 3; }); xt.forEach(function (w) { tf[w] = (tf[w] || 0) + 1; });
    Object.keys(tf).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    return { i: i, d: doc, tf: tf, len: tt.length * 3 + xt.length, tt: tt };
  });
  var avg = docs.reduce(function (a, x) { return a + x.len; }, 0) / Math.max(1, docs.length), Nd = docs.length, vocab = Object.keys(df);
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p = [], q, i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { q = [i]; var best = i; for (j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (q[j] < best) best = q[j]; } if (best > max) return max + 1; p = q; }
    return p[b.length];
  }
  function fix(w) {
    if (df[w] || w.length < 4 || /^\d+$/.test(w)) return w;
    var max = w.length >= 7 ? 2 : 1, best = null, bd = max + 1, bf = 0;
    for (var k = 0; k < vocab.length; k++) { var v = vocab[k]; if (v.charAt(0) !== w.charAt(0) && max < 2) continue; var dd = lev(w, v, max); if (dd < bd || (dd === bd && df[v] > bf)) { best = v; bd = dd; bf = df[v]; } }
    return best && bd <= max ? best : w;
  }
  function query(s) { return toks(s).map(fix); }
  var KB = { faq: 1.6, place: 1.4, page: 1.15, programme: 1.1, dept: 0.8, holiday: 0.8 };
  function idf(w) { var n = df[w] || 0.01; return Math.log(1 + (Nd - n + 0.5) / (n + 0.5)); }
  function search(q, kinds, limit) {
    var out = [], mass = q.reduce(function (a, w) { return a + idf(w); }, 0) || 1;
    docs.forEach(function (x) {
      if (kinds && kinds.indexOf(x.d.k) < 0) return;
      var s = 0, got = 0; q.forEach(function (w) { var f = x.tf[w]; if (!f) return; var i = idf(w); got += i; s += i * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * x.len / avg)); });
      if (s > 0) { s *= KB[x.d.k] || 1; var hit = q.filter(function (w) { return x.tf[w]; }).length, cov = got / mass; s *= 0.4 + 0.6 * cov; out.push({ s: s, d: x.d, hit: hit, cov: cov }); }
    });
    out.sort(function (a, b) { return b.s - a.s; });
    return out.slice(0, limit || 6);
  }
  return { toks: toks, query: query, search: search };
}

/* ---------- answering ---------- */
var today = (function () { var n = new Date(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); })();
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MON_HI = ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुला", "अग", "सित", "अक्टू", "नव", "दिस"];
function dt(s) { if (!s) return ""; var p = String(s).split("-"); return Number(p[2]) + " " + (lang === "hi" ? MON_HI : MON)[Number(p[1]) - 1] + " " + p[0]; }
function rs(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
function isNew(s) { if (!s) return false; var ms = new Date(today) - new Date(s); return ms >= 0 && ms <= 15 * 864e5; }
function a(u, label) { return '<a href="' + esc(L(u)) + '"' + (/^https?:/.test(u) ? ' rel="noopener" target="_blank"' : "") + ">" + esc(label) + "</a>"; }
function srcs(list) { var seen = {}, out = []; list.forEach(function (x) { if (!x || !x[0] || seen[x[0]]) return; seen[x[0]] = 1; out.push(a(x[0], x[1])); }); return out.length ? '<p class="src">' + esc(t("src")) + ": " + out.slice(0, 4).join(" ") + "</p>" : ""; }
function facts(f) { return f && f.length ? "<dl>" + f.map(function (x) { return "<dt>" + esc(x[0]) + "</dt><dd>" + x[1] + "</dd>"; }).join("") + "</dl>" : ""; }
function items(list) { return list.length ? "<ul>" + list.join("") + "</ul>" : ""; }
function askBtn(q, office) { return '<div class="acts"><button type="button" data-a="ask" data-q="' + esc(q) + '" data-o="' + esc(office || "") + '">✉ ' + esc(t("ask")) + "</button></div>"; }
function has(Q) { for (var i = 1; i < arguments.length; i++) if (Q.indexOf(arguments[i]) >= 0) return true; return false; }
function byKind(k) { return I.docs.filter(function (x) { return x.k === k; }); }
function office(kind) { return (I.offices || []).filter(function (o) { return o.k === kind; }); }
function gen() { return office("General office")[0] || {}; }
function contactLine(o) { return [o.who ? esc(o.who) : "", o.p ? "☎ " + esc(o.p) : "", o.e ? '✉ <a href="mailto:' + esc(o.e) + '">' + esc(o.e) + "</a>" : ""].filter(Boolean).join(" · "); }
var DIST = { tehri: "Tehri", pauri: "Pauri", rudraprayag: "Rudraprayag", dehradun: "Dehradun", chamoli: "Chamoli", uttarkashi: "Uttarkashi", haridwar: "Haridwar", almora: "Almora", nainital: "Nainital", bageshwar: "Bageshwar", pithoragarh: "Pithoragarh", champawat: "Champawat", udham: "Udham Singh Nagar" };
var SUBJ = { forestry: 1, horticulture: 1, agriculture: 1, food: 1, environment: 1, environmental: 1 };

function progMatch(Q) {
  var lv = has(Q, "phd") ? "PhD" : has(Q, "msc", "mtech") ? "PG" : has(Q, "bsc", "btech") ? "UG" : "";
  var best = null, bs = 0;
  (I.programmes || []).forEach(function (p) {
    var pt = ENG.toks(p.n + " " + p.c), s = 0;
    Q.forEach(function (w) { if (pt.indexOf(w) < 0) return; if (w === "btech" || w === "mtech") s += 3; else if (!/^(bsc|msc|phd|programme|hon)$/.test(w)) s += SUBJ[w] ? 3 : 1; });
    if (lv && p.l === lv) s += 2; else if (lv) s -= 3;
    if (s > bs) { bs = s; best = p; }
  });
  return bs >= 3 ? best : null;
}
function passedOf(Q, raw) {
  var r = " " + N(raw) + " ";
  if (/ (10|x|matric|high school|हाईस्कूल|दसवीं) /.test(r)) return "10";
  if (/ (12|xii|intermediate|inter|इंटर|बारहवीं) /.test(r)) return "12s";
  if (has(Q, "msc")) return "msc";
  if (has(Q, "bsc") && has(Q, "agriculture", "forestry", "horticulture")) return "bag";
  if (has(Q, "bsc")) return "bsc";
  return "";
}

function answer(raw, force) {
  var Q = ENG.query(raw), r = " " + N(raw) + " ", hits;
  var intent = force || (
    has(Q, "ragging") ? "ragging" :
    has(Q, "rti") ? "rti" :
    /^ ?(hi|hello|hey|namaste|namaskar|नमस्ते|नमस्कार|pranam|good morning|good evening) ?$/.test(r) ? "hello" :
    has(Q, "kvk") || (has(Q, "farmer") && !has(Q, "fee")) || has(Q, "advisory") || (has(Q, "crop") && !has(Q, "programme")) ? "farm" :
    has(Q, "hostel") ? "hostel" :
    has(Q, "scholarship") ? "scholarship" :
    has(Q, "fee") ? "fee" :
    has(Q, "eligibility") || /(can i|am i|kya main|क्या मैं)/.test(r) || (passedOf(Q, raw) && has(Q, "admission", "programme")) ? "elig" :
    has(Q, "phd") && has(Q, "admission", "date", "exam") ? "phd" :
    has(Q, "admission") ? "admission" :
    has(Q, "exam", "result") ? "exam" :
    has(Q, "tender") ? "tender" :
    has(Q, "job") ? "job" :
    has(Q, "notice") ? "notice" :
    has(Q, "event") ? "event" :
    has(Q, "library") ? "library" :
    has(Q, "dean", "registrar", "vicechancellor") ? "who" :
    has(Q, "teacher") || mode === "faculty" ? "faculty" :
    has(Q, "contact") ? "contact" :
    has(Q, "programme", "seat", "bsc", "msc", "phd", "btech") ? "programme" :
    has(Q, "map") ? "map" : "search");
  mode = null; lastIntent = intent;
  var H = HANDLERS[intent] || HANDLERS.search;
  return H(Q, raw, r);
}
function notFound(raw, officeKind) {
  var o = officeKind ? (office(officeKind)[0] || gen()) : gen();
  miss(raw);
  return "<p>" + esc(t("none")) + "</p><p>" + esc(t("tryo")) + "</p>" + facts([[o.n || "Office", contactLine(o) || "—"]]) + askBtn(raw, officeKind || "General office");
}
function best(raw, Q, kinds, min) { var h = ENG.search(Q, kinds, 6); return h.filter(function (x) { return x.s >= (min || 2.5) && x.cov >= 0.6; }); }
/* the rows of a table that match the question, else the first few */
function rowsFor(doc, Q, n) {
  var f = doc.f || []; if (!f.length) return [];
  var m = f.filter(function (r) { var tk = ENG.toks(r[0]); return Q.some(function (w) { return tk.indexOf(w) >= 0; }); });
  return (m.length ? m : f).slice(0, n || 5).map(function (r) { return [r[0], esc(r[1])]; });
}
function snippet(doc) { var x = lang === "hi" && doc.h ? doc.h : doc.x || ""; return x.length > 260 ? x.slice(0, 257).replace(/\s+\S*$/, "") + "…" : x; }

var HANDLERS = {
  hello: function () { return "<p>" + esc(t("hello")) + "</p>"; },
  ragging: function (Q, raw) {
    var help = (I.help && I.help.ragging) || [], page = I.docs.filter(function (x) { return /ragging/i.test(x.t); });
    return '<div class="warn"><p><b>' + esc(tr("If you are being ragged or feel unsafe, call now:", "यदि आपके साथ रैगिंग हो रही है या आप असुरक्षित महसूस करते हैं, तुरंत कॉल करें:")) + "</b></p>" + facts(help.map(function (h) { return [h[0], '<a href="tel:' + h[1].replace(/[^0-9+]/g, "") + '">' + esc(h[1]) + "</a>"]; })) + "</div>" +
      "<p>" + esc(tr("Ragging is a crime. You can also tell a teacher or warden, or write to helpline@antiragging.in. The institution's anti-ragging committee and squad are listed on the website.", "रैगिंग अपराध है। आप किसी शिक्षक या वार्डन को बता सकते हैं, या helpline@antiragging.in पर लिख सकते हैं। संस्थान की एंटी-रैगिंग समिति वेबसाइट पर दी गई है।")) + "</p>" +
      facts([[gen().n || "Office", contactLine(gen())]]) + srcs(page.map(function (x) { return [x.u, x.t]; }).concat([["/site/disclosure", tr("Disclosure, RTI and anti-ragging", "प्रकटीकरण, आरटीआई और एंटी-रैगिंग")]]));
  },
  rti: function (Q, raw) {
    var o = office("Right to information");
    if (!o.length) return notFound(raw, "Right to information");
    return "<p>" + esc(tr("Requests under the RTI Act, 2005 go to the Public Information Officer; appeals go to the First Appellate Authority.", "सूचना का अधिकार अधिनियम, 2005 के अंतर्गत आवेदन लोक सूचना अधिकारी को, और अपील प्रथम अपीलीय अधिकारी को दी जाती है।")) + "</p>" +
      facts(o.map(function (x) { return [x.n, esc(x.who || "")]; })) + srcs([["/site/rti", tr("Right to information", "सूचना का अधिकार")]]);
  },
  farm: function (Q, raw) {
    var dist = Object.keys(DIST).filter(function (k) { return Q.indexOf(k) >= 0 || new RegExp(" " + k).test(" " + N(raw)); })[0];
    var kvks = office("Extension and KVK"), out = "", hi = function (h, e) { return (h ? '<p class="hi" lang="hi">' + esc(h) + "</p>" : "") + (e ? "<p>" + esc(e) + "</p>" : ""); };
    var kcc = ((I.help && I.help.farmers) || [])[0];
    if (has(Q, "kvk", "district") || dist || (!has(Q, "crop", "advisory"))) {
      var near = dist ? kvks.filter(function (k) { return new RegExp(DIST[dist], "i").test(k.district || "") || new RegExp(DIST[dist], "i").test(k.n); }) : kvks;
      out += dist && !near.length ? hi("इस संस्थान का " + DIST[dist] + " ज़िले में कोई कृषि विज्ञान केंद्र नहीं है। हमारे केंद्र:", "This institution has no KVK in " + DIST[dist] + " district. Its KVKs are:") : hi("कृषि विज्ञान केंद्र (KVK) — खेती की सलाह, प्रशिक्षण, बीज और पौध:", "Krishi Vigyan Kendras (KVKs) give farm advice, training, seed and planting material:");
      out += facts((near.length ? near : kvks).map(function (k) { return [k.n, (k.district ? esc(k.district) + " · " : "") + (contactLine(k) || "") + " " + a(k.u, tr("Page", "पेज"))]; }));
    }
    if (has(Q, "crop") || (!has(Q, "kvk") && !dist)) {
      var cr = ENG.search(Q.filter(function (w) { return w !== "crop" && w !== "farmer" && w !== "date"; }), ["crop"], 3).filter(function (x) { return x.s > 1; });
      if (cr.length) out += hi("फसल कैलेंडर (सामान्य मार्गदर्शन):", "Crop calendar (general guidance):") + facts(cr.map(function (x) { return [(x.d.h ? x.d.h + " / " : "") + x.d.t, (x.d.f || []).map(function (f) { return esc(f[0] + ": " + f[1]); }).join("<br>")]; }));
    }
    if (has(Q, "advisory") || (!dist && !has(Q, "kvk", "crop"))) {
      var adv = byKind("advisory").filter(function (x) { return (!x.d || x.d <= today) && (!x.e || x.e >= today); });
      if (adv.length) out += hi("अभी की कृषि सलाह:", "Current farm advisories:") + items(adv.slice(0, 4).map(function (x) { return "<li>" + (x.h ? '<span lang="hi">' + esc(x.h.split(" — ")[0]) + "</span><br>" : "") + "<small>" + esc(x.t) + "</small></li>"; }));
    }
    if (kcc) out += facts([[kcc[0], '<a href="tel:' + kcc[1].replace(/[^0-9]/g, "") + '">' + esc(kcc[1]) + "</a>"]]);
    return (out || notFound(raw, "Extension and KVK")) + srcs([["/site/farmers", tr("Farmers' corner", "किसान कॉर्नर")], ["/site/map", tr("Map", "मानचित्र")]]);
  },
  fee: function (Q, raw) {
    var p = progMatch(Q), list = (I.programmes || []).filter(function (x) { return x.fee1; }), pros = I.docs.filter(function (x) { return /^Prospectus/.test(x.t); })[0];
    var lv = has(Q, "phd") ? "PhD" : has(Q, "msc", "mtech") ? "PG" : has(Q, "bsc", "btech") ? "UG" : "", ord = { UG: 1, PG: 2, PhD: 3 };
    list = list.filter(function (x) { return !lv || x.l === lv; }).sort(function (x, y) { return (ord[x.l] || 9) - (ord[y.l] || 9); });
    var line = function (x) { return [x.n + (x.c ? " — " + x.c : ""), esc(tr("1st semester: ", "पहला सेमेस्टर: ")) + rs(x.fee1) + (x.fee ? "<br>" + esc(tr("later semesters: ", "आगे के सेमेस्टर: ")) + rs(x.fee) : "")]; };
    var out;
    if (p && p.fee1) out = "<p>" + esc(tr("Fees for " + p.n + ", as published (per semester; the first semester includes one-time charges and refundable deposits):", p.n + " का प्रकाशित शुल्क (प्रति सेमेस्टर; पहले सेमेस्टर में एक-बार के शुल्क और वापसी योग्य जमा शामिल):")) + "</p>" + facts([line(p)]);
    else if (p) out = "<p>" + esc(tr("The fees for " + p.n + " are not listed on this website. The prospectus gives the fee structure.", p.n + " का शुल्क इस वेबसाइट पर नहीं दिया गया है। शुल्क संरचना विवरणिका में है।")) + "</p>";
    else if (list.length) out = "<p>" + esc(tr("Published fees per semester (the first semester includes one-time charges):", "प्रकाशित शुल्क प्रति सेमेस्टर (पहले सेमेस्टर में एक-बार के शुल्क शामिल):")) + "</p>" + facts(list.filter(function (x, i, arr) { return arr.findIndex(function (y) { return y.l === x.l && y.fee1 === x.fee1; }) === i; }).slice(0, 4).map(line));
    else return notFound(raw, "Accounts and fees");
    return out + srcs([[pros ? pros.u : "", tr("Prospectus (PDF)", "विवरणिका (PDF)")], ["/site/admissions", tr("Admissions", "प्रवेश")], ["/site/scholarships", tr("Scholarships", "छात्रवृत्ति")]]);
  },
  scholarship: function (Q, raw) {
    var s = byKind("scholarship"), page = I.docs.filter(function (x) { return x.k === "page" && /scholar/i.test(x.t + x.x); });
    if (!s.length && !page.length) return notFound(raw, "Scholarships");
    return "<p>" + esc(tr("Scholarships listed on this website:", "इस वेबसाइट पर दी गई छात्रवृत्तियाँ:")) + "</p>" + items(s.map(function (x) { return "<li><b>" + esc(x.t) + "</b> " + esc(x.x || "") + (x.e ? " <small>" + esc(tr("Last date ", "अंतिम तिथि ")) + dt(x.e) + "</small>" : "") + "</li>"; })) +
      "<p><small>" + esc(tr("Government scholarships are applied for on the National Scholarship Portal (scholarships.gov.in).", "सरकारी छात्रवृत्तियों के लिए राष्ट्रीय छात्रवृत्ति पोर्टल (scholarships.gov.in) पर आवेदन करें।")) + "</small></p>" + srcs([["/site/scholarships", tr("Scholarships", "छात्रवृत्ति")]].concat(page.map(function (x) { return [x.u, x.t]; })));
  },
  hostel: function (Q, raw) {
    var qq = Q.indexOf("hostel") < 0 ? Q.concat(["hostel"]) : Q, h = ENG.search(qq, ["page", "faq"], 6).filter(function (x) { return x.hit >= 1 && /hostel|छात्रावास/i.test(x.d.t + " " + x.d.x + " " + (x.d.f || []).join(" ")); });
    var charge = function (r) { return /hostel|mess|room/i.test(r[0]) && /\d/.test(r[1]) && /fee|charge|mainten|mess|rent|deposit|advance/i.test(r[0]); };
    if (has(Q, "fee")) {
      var fr = []; I.docs.forEach(function (d) { (d.f || []).forEach(function (r) { if (charge(r)) fr.push([d, r]); }); });
      var pros = I.docs.filter(function (x) { return /^Prospectus/.test(x.t); })[0], ho = office("Hostels")[0] || gen();
      if (!fr.length) return "<p>" + esc(tr("Hostel charges are not listed on this website, so I won't guess. The prospectus gives all fees.", "छात्रावास शुल्क इस वेबसाइट पर नहीं दिया गया है, इसलिए मैं अनुमान नहीं लगाऊँगा। सभी शुल्क विवरणिका में दिए हैं।")) + "</p>" + facts([[ho.n || "Office", contactLine(ho) || "—"]]) + srcs([[pros ? pros.u : "", tr("Prospectus (PDF)", "विवरणिका (PDF)")]].concat(h.slice(0, 1).map(function (x) { return [x.d.u, x.d.t]; })));
      return "<p>" + esc(tr("Hostel charges, as published:", "छात्रावास शुल्क, जैसा प्रकाशित है:")) + "</p>" + facts(fr.slice(0, 4).map(function (p) { return [p[1][0], esc(p[1][1])]; })) + srcs(fr.slice(0, 2).map(function (p) { return [p[0].u, p[0].t]; }));
    }
    h = h.slice(0, 2);
    if (!h.length) h = ENG.search(qq, ["committee"], 1);
    if (!h.length) return notFound(raw, "Hostels");
    return h.map(function (x) { var rws = has(Q, "fee") ? rowsFor(x.d, ["hostel", "fee"], 3) : []; return "<p><b>" + esc(x.d.t) + ".</b> " + (rws.length ? "" : esc(snippet(x.d))) + "</p>" + facts(rws); }).join("") + srcs(h.map(function (x) { return [x.d.u, x.d.t]; }));
  },
  elig: function (Q, raw, r) {
    r = r || " " + N(raw) + " ";
    var p = progMatch(Q), got = passedOf(Q, raw), progs = I.programmes || [];
    var after = / (after|passed|pass|completed|done|having|baad|kiya|के बाद|किया|बाद) /.test(r);
    if (p && (!got || !after)) return "<p><b>" + esc(p.n) + "</b> — " + esc(p.rule) + "</p>" + facts([[tr("Seats a year", "प्रति वर्ष सीटें"), String(p.s || "—")], [tr("Duration", "अवधि"), p.y + tr(" years", " वर्ष")]]) + srcs([[p.u, tr("Programme finder", "पाठ्यक्रम खोजें")]]);
    if (!got) { chips(I.entry.map(function (e) { return ["elig:" + e[0], e[1]]; }).concat([["top", t("back")]])); return "<p>" + esc(tr("What have you passed? Choose one:", "आपने कौन-सी परीक्षा पास की है? एक चुनें:")) + "</p>"; }
    var ok = progs.filter(function (x) { return (x.keys || "").split("|").indexOf(got) >= 0; });
    var label = (I.entry.filter(function (e) { return e[0] === got; })[0] || ["", got])[1];
    if (!ok.length) return "<p>" + esc(tr("With " + label + ", none of the listed programmes is open yet.", label + " के साथ अभी कोई सूचीबद्ध पाठ्यक्रम उपलब्ध नहीं है।")) + "</p>" + srcs([["/site/programmes", tr("Programme finder", "पाठ्यक्रम खोजें")]]);
    return "<p>" + esc(tr("With " + label + (ok.length === 1 ? ", this programme is open to you" : ", these " + ok.length + " programmes are open to you") + " (subject to the prospectus):", label + " के साथ " + (ok.length === 1 ? "यह पाठ्यक्रम" : "ये " + ok.length + " पाठ्यक्रम") + " आपके लिए खुले हैं (विवरणिका की शर्तों के अधीन):")) + "</p>" +
      items(ok.slice(0, 8).map(function (x) { return "<li>" + esc(x.n) + (x.s ? " — " + x.s + tr(" seats", " सीटें") : "") + (x.c ? "<br><small>" + esc(x.c) + "</small>" : "") + "</li>"; })) + (ok.length > 8 ? "<p><small>+" + (ok.length - 8) + " " + esc(t("more")) + "</small></p>" : "") +
      srcs([["/site/programmes", tr("Programme finder", "पाठ्यक्रम खोजें")]]);
  },
  phd: function (Q, raw) {
    var ph = (I.programmes || []).filter(function (x) { return x.l === "PhD"; }), ds = byKind("date").filter(function (x) { return /ph\.?d/i.test(x.t); });
    if (!ph.length && !ds.length) return notFound(raw, "Admissions");
    return "<p>" + esc(tr("Ph.D. admission is through the university's Ph.D. entrance test and interview.", "पीएच.डी. प्रवेश विश्वविद्यालय की पीएच.डी. प्रवेश परीक्षा और साक्षात्कार से होता है।")) + "</p>" +
      facts(ds.map(function (x) { return [lang === "hi" && x.h ? x.h : x.t, dt(x.d) + (x.e ? " – " + dt(x.e) : "")]; })) + (ph.length ? "<p>" + esc(tr(ph.length + " Ph.D. programmes, e.g. ", ph.length + " पीएच.डी. पाठ्यक्रम, जैसे ")) + esc(ph.slice(0, 3).map(function (x) { return x.n; }).join("; ")) + ". " + esc(ph[0].rule) + "</p>" : "") +
      srcs([["/site/admissions", tr("Admission timeline", "प्रवेश समय-सारणी")], ["/site/programmes", tr("Programme finder", "पाठ्यक्रम खोजें")]]);
  },
  admission: function (Q, raw) {
    var ds = byKind("date"), next = ds.filter(function (x) { return (x.e || x.d) >= today; }), page = I.docs.filter(function (x) { return x.k === "page" && /^Admissions?$/i.test(x.t); })[0], pros = I.docs.filter(function (x) { return /^Prospectus/.test(x.t); })[0];
    if (!ds.length && !page) return notFound(raw, "Admissions");
    return (page ? "<p>" + esc(snippet(page)) + "</p>" : "") + (next.length ? "<p><b>" + esc(tr("Coming dates", "आगामी तिथियाँ")) + "</b></p>" + facts(next.slice(0, 6).map(function (x) { return [lang === "hi" && x.h ? x.h : x.t, dt(x.d) + (x.e ? " – " + dt(x.e) : "")]; })) : "") +
      (ds.some(function (x) { return /sample/i.test(x.x || ""); }) ? "" : "") + srcs([["/site/admissions", tr("Admission timeline", "प्रवेश समय-सारणी")], [pros ? pros.u : "", tr("Prospectus (PDF)", "विवरणिका (PDF)")], ["/site/programmes", tr("Programme finder", "पाठ्यक्रम खोजें")]]);
  },
  exam: function (Q, raw) {
    var n = I.docs.filter(function (x) { return (x.k === "notice" && /exam|result|test|registration/i.test(x.t + " " + (x.e || ""))) || (x.k === "date" && /test|result|merit/i.test(x.t)); }).sort(function (x, y) { return String(y.d).localeCompare(String(x.d)); });
    if (!n.length) return notFound(raw, "Examinations");
    return "<p>" + esc(tr("Examination and result notices on this website:", "इस वेबसाइट पर परीक्षा और परिणाम की सूचनाएँ:")) + "</p>" + items(n.slice(0, 5).map(function (x) { return "<li>" + a(x.u, x.t) + " <small>" + dt(x.d) + "</small>" + (isNew(x.d) ? '<span class="tag">NEW</span>' : "") + "</li>"; })) +
      "<p><small>" + esc(tr("Mark sheets and grade cards are in the student login of the ERP.", "अंक-पत्र और ग्रेड कार्ड ईआरपी के छात्र लॉगिन में मिलते हैं।")) + "</small></p>" + srcs([["/site/notices", tr("Notices", "सूचनाएँ")]]);
  },
  notice: function () { return list(["notice", "tender", "job"], tr("Latest notices:", "नवीनतम सूचनाएँ:"), "/site/notices", tr("All notices", "सभी सूचनाएँ"), false); },
  tender: function () { return list(["tender"], tr("Tenders and quotations:", "निविदाएँ और कोटेशन:"), "/site/notices", tr("Notices and tenders", "सूचनाएँ और निविदाएँ"), true); },
  job: function () { return list(["job"], tr("Vacancies and recruitment notices:", "रिक्तियाँ और भर्ती सूचनाएँ:"), "/site/notices", tr("Notices", "सूचनाएँ"), true); },
  event: function () {
    var ev = I.docs.filter(function (x) { return (x.k === "event" || x.k === "holiday" || x.k === "date") && x.d >= today; }).sort(function (x, y) { return x.d.localeCompare(y.d); });
    if (!ev.length) return notFound("events", "General office");
    return "<p>" + esc(tr("Coming up:", "आगामी:")) + "</p>" + facts(ev.slice(0, 7).map(function (x) { return [dt(x.d), esc(lang === "hi" && x.h ? x.h : x.t) + (x.k === "holiday" ? " <small>(" + esc(tr("holiday", "अवकाश")) + ")</small>" : "")]; })) + srcs([["/site/events", tr("Events calendar", "कार्यक्रम कैलेंडर")]]);
  },
  library: function (Q, raw) {
    var h = best(raw, Q.concat(["library"]), null, 1).filter(function (x) { return /librar|पुस्तकालय/i.test(x.d.t + " " + x.d.x); }).slice(0, 2);
    if (!h.length) return notFound(raw, "Library");
    return h.map(function (x) { return "<p><b>" + esc(x.d.t) + ".</b> " + esc(snippet(x.d)) + "</p>"; }).join("") + srcs(h.map(function (x) { return [x.d.u, x.d.t]; }).concat([["/site/library", tr("Library", "पुस्तकालय")]]));
  },
  who: function (Q, raw) {
    var out = [], role = has(Q, "dean") ? "Dean" : has(Q, "registrar") ? "Registrar" : "Vice-Chancellor";
    var col = (I.offices || []).filter(function (o) { return o.k === "College" && o.who && o.who.indexOf(role) === 0; });
    if (role === "Dean" && col.length) {
      var pick = col.filter(function (o) { return ENG.toks(o.n).some(function (w) { return Q.indexOf(w) >= 0 && SUBJ[w]; }); });
      (pick.length ? pick : col).forEach(function (o) { out.push([o.n, contactLine(o) + " " + a(o.u, tr("Page", "पेज"))]); });
    }
    var inst = I.inst || {};
    if (!out.length && inst.head_title && new RegExp(role, "i").test(inst.head_title)) out.push([inst.head_title, esc(inst.head_name) + "<br>" + contactLine(gen())]);
    if (!out.length) I.docs.filter(function (x) { return x.k === "committee"; }).sort(function (x, y) { return (/officer/i.test(y.t) ? 1 : 0) - (/officer/i.test(x.t) ? 1 : 0); }).some(function (x) {
      var m = (x.x || "").replace(/^.*?Members: /, "").split("; ").map(function (p) { return p.match(/^(.+?) \((.+)\)$/); }).filter(function (p) { return p && new RegExp("^" + role, "i").test(p[2]); })[0];
      if (m) out.push([m[2], esc(m[1]) + "<br>" + contactLine(gen())]); return !!m; });
    if (!out.length) return notFound(raw, "General office");
    return "<p>" + esc(tr("Contact:", "संपर्क:")) + "</p>" + facts(out) + srcs([["/site/leadership", tr("Leadership", "नेतृत्व")], ["/site/contact", tr("Contact", "संपर्क")]]);
  },
  faculty: function (Q, raw) {
    var fq = Q.filter(function (w) { return w !== "teacher" && w !== "contact" && w !== "who"; });
    if (!fq.length) { mode = "faculty"; return "<p>" + esc(tr("Type a subject or a name, e.g. soil science, plant pathology or Riyal.", "कोई विषय या नाम लिखें, जैसे मृदा विज्ञान, plant pathology या Riyal।")) + "</p>"; }
    var h = ENG.search(fq, ["faculty"], 6).filter(function (x) { return x.s > 1.2; });
    if (!h.length) return notFound(raw, "General office");
    var top = h[0].s;
    h = h.filter(function (x) { return x.s >= top * 0.45; }).slice(0, 5);
    return "<p>" + esc(tr(h.length === 1 ? "Found:" : "Teachers who match:", h.length === 1 ? "मिला:" : "मेल खाते शिक्षक:")) + "</p>" + items(h.map(function (x) { return "<li>" + a(x.d.u, x.d.t) + "<br><small>" + esc((x.d.f || []).map(function (f) { return f[1]; }).join(" · ").slice(0, 220)) + "</small></li>"; })) + srcs([["/site/faculty", tr("Faculty directory", "संकाय निर्देशिका")]]);
  },
  contact: function (Q, raw) {
    var g = gen(), more = (I.offices || []).filter(function (o) { return o.k === "College" || o.k === "Extension and KVK"; });
    var named = more.filter(function (o) { return ENG.toks(o.n).some(function (w) { return Q.indexOf(w) >= 0 && w !== "contact"; }); });
    return "<p>" + esc(tr("Contacts:", "संपर्क:")) + "</p>" + facts([[g.n || "Office", contactLine(g) || "—"]].concat((named.length ? named : more).slice(0, 6).map(function (o) { return [o.n, contactLine(o) || a(o.u, tr("Page", "पेज"))]; }))) + srcs([["/site/contact", tr("Contact", "संपर्क")]]);
  },
  programme: function (Q, raw) {
    var p = progMatch(Q), progs = I.programmes || [];
    if (p) return "<p><b>" + esc(p.n) + "</b>" + (p.c ? " — " + esc(p.c) : "") + "</p>" + facts([[tr("Level", "स्तर"), esc(p.l)], [tr("Duration", "अवधि"), p.y + tr(" years", " वर्ष")], [tr("Seats a year", "प्रति वर्ष सीटें"), String(p.s || "—")], [tr("Eligibility", "योग्यता"), esc(p.rule)]].concat(p.fee1 ? [[tr("Fee, 1st semester", "शुल्क, पहला सेमेस्टर"), rs(p.fee1)]] : [])) + srcs([[p.u, tr("Programme finder", "पाठ्यक्रम खोजें")]]);
    var lv = has(Q, "phd") ? "PhD" : has(Q, "msc") ? "PG" : has(Q, "bsc", "btech") ? "UG" : "";
    var ls = progs.filter(function (x) { return !lv || x.l === lv; });
    if (!ls.length) return notFound(raw, "Admissions");
    return "<p>" + esc(tr(ls.length + " programmes" + (lv ? " (" + lv + ")" : "") + ":", ls.length + " पाठ्यक्रम" + (lv ? " (" + lv + ")" : "") + ":")) + "</p>" + items(ls.slice(0, 10).map(function (x) { return "<li>" + esc(x.n) + (x.s ? " — " + x.s + tr(" seats", " सीटें") : "") + "</li>"; })) + (ls.length > 10 ? "<p><small>+" + (ls.length - 10) + " " + esc(t("more")) + "</small></p>" : "") + srcs([["/site/programmes", tr("Programme finder", "पाठ्यक्रम खोजें")]]);
  },
  map: function (Q) { var ps = ENG.search(Q.filter(function (w) { return w !== "map"; }), ["place"], 4), one = ps.filter(function (x) { return x.s >= ps[0].s * 0.8 && /^(College|Institute)/.test(((x.d.f || [])[0] || [])[1] || ""); })[0] || ps[0];
    if (one && one.s > 2) { var p = one.d; return "<p><b>" + esc(lang === "hi" && p.h ? p.h : p.t) + "</b> — " + esc(snippet(p)) + "</p>" + facts((p.f || []).map(function (f) { return [f[0], esc(f[1])]; })) + srcs([[p.u, p.t], ["/site/map", tr("Map", "मानचित्र")]]); }
    var pl = byKind("place"); return "<p>" + esc(tr("Campuses and centres:", "परिसर और केंद्र:")) + "</p>" + items(pl.slice(0, 13).map(function (x) { return "<li>" + a(x.u, lang === "hi" && x.h ? x.h : x.t) + "</li>"; })) + srcs([["/site/map", tr("Map", "मानचित्र")], ["/site/contact", tr("Contact", "संपर्क")]]); },
  search: function (Q, raw) {
    var h = best(raw, Q, null, 2.2);
    if (!h.length) return notFound(raw, "General office");
    var top = h[0], d1 = top.d;
    var rws = rowsFor(d1, Q, 5);
    return "<p><b>" + esc(d1.t) + ".</b> " + (rws.length && d1.k === "page" ? "" : esc(snippet(d1))) + "</p>" + facts(rws) +
      (h.length > 1 ? "<p><small>" + esc(tr("Also:", "यह भी:")) + "</small></p>" + items(h.slice(1, 4).map(function (x) { return "<li>" + a(x.d.u, x.d.t) + "</li>"; })) : "") + srcs([[d1.u, d1.t]]);
  },
};
function list(kinds, head, url, label, openOnly) {
  var n = I.docs.filter(function (x) { return kinds.indexOf(x.k) >= 0; });
  var open = openOnly ? n.filter(function (x) { return x.e && x.e >= today; }) : [];
  var show = (open.length ? open : n).slice().sort(function (x, y) { return String(y.d || y.e).localeCompare(String(x.d || x.e)); }).slice(0, 6);
  if (!show.length) return notFound(kinds[0], "General office");
  return "<p>" + esc(head) + "</p>" + (openOnly && !open.length ? "<p><small>" + esc(tr("None is open now; the latest are:", "अभी कोई खुली नहीं है; नवीनतम:")) + "</small></p>" : "") +
    items(show.map(function (x) { return "<li>" + a(x.u, x.t) + " <small>" + (x.d ? dt(x.d) : "") + (x.e && /^\d{4}-/.test(x.e) ? " · " + esc(tr("closes ", "अंतिम ")) + dt(x.e) : "") + "</small>" + (isNew(x.d) ? '<span class="tag">NEW</span>' : "") + "</li>"; })) + srcs([[url, label]]);
}

/* ---------- topics ---------- */
function TOP() { return [["admission", tr("Admissions", "प्रवेश")], ["programme", tr("Programmes", "पाठ्यक्रम")], ["fee", tr("Fees and scholarships", "शुल्क व छात्रवृत्ति")], ["hostel", tr("Hostel", "छात्रावास")],
  ["faculty", tr("Find a teacher by subject", "विषय से शिक्षक खोजें")], ["farm", "किसान सहायता · Farmers"], ["exam", tr("Exams and results", "परीक्षा व परिणाम")], ["library", tr("Library", "पुस्तकालय")],
  ["notice", tr("Latest notices", "नवीनतम सूचनाएँ")], ["rti", tr("RTI", "सूचना का अधिकार")], ["ragging", tr("Anti-ragging help", "एंटी-रैगिंग सहायता")], ["contact", tr("Contact an office", "कार्यालय से संपर्क")]]; }
function chips(list) { var c = $(".cca-chips"); if (c) c.innerHTML = list.map(function (x) { return '<button type="button" data-chip="' + esc(x[0]) + '">' + esc(x[1]) + "</button>"; }).join(""); }
function chip(k, label) {
  if (k === "top") return chips(TOP());
  if (!ENG) return load(function () { chip(k, label); });
  add("u", esc(label));
  if (k.indexOf("elig:") === 0) { var passed = k.slice(5), code = { "10": "10", "12s": "class 12", bag: "bsc agriculture", bsc: "bsc", msc: "msc" }[passed]; return reply(HANDLERS.elig(ENG.query("eligibility after " + code), "after " + code)); }
  if (k.indexOf("dist:") === 0) return reply(HANDLERS.farm(ENG.query("kvk " + k.slice(5)), "kvk " + k.slice(5)));
  if (k === "admission") { chips([["elig", tr("Am I eligible?", "क्या मैं पात्र हूँ?")], ["dates", tr("Important dates", "महत्वपूर्ण तिथियाँ")], ["fee", tr("Fees", "शुल्क")], ["how", tr("How to apply", "आवेदन कैसे करें")], ["phd", "Ph.D."], ["top", t("back")]]); return reply(HANDLERS.admission([], "admission")); }
  if (k === "elig") return reply(HANDLERS.elig([], ""));
  if (k === "dates" || k === "how") return reply(HANDLERS.admission([], "admission"));
  if (k === "phd") return reply(HANDLERS.phd([], "phd"));
  if (k === "fee") { chips([["scholarship", tr("Scholarships", "छात्रवृत्ति")], ["hostel", tr("Hostel", "छात्रावास")], ["top", t("back")]]); return reply(HANDLERS.fee([], "fee")); }
  if (k === "farm") { var ds = (I.offices || []).filter(function (o) { return o.k === "Extension and KVK" && o.district; }).map(function (o) { return o.district; }).filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    chips(ds.map(function (x) { return ["dist:" + x.split(" ")[0].toLowerCase(), "KVK · " + x]; }).concat([["crop", "फसल कैलेंडर · Crop calendar"], ["advisory", "कृषि सलाह · Advisories"], ["top", t("back")]])); return reply(HANDLERS.farm(["kvk"], "kvk")); }
  if (k === "crop") { mode = null; $("#cca-q").placeholder = tr("Name a crop, e.g. apple, wheat, ginger", "फसल का नाम लिखें, जैसे सेब, गेहूँ, अदरक"); $("#cca-q").focus(); return reply("<p>" + esc(tr("Which crop? e.g. apple, wheat, mandua, ginger.", "कौन-सी फसल? जैसे सेब, गेहूँ, मंडुआ, अदरक।")) + "</p>"); }
  if (k === "advisory") return reply(HANDLERS.farm(["advisory"], "advisory"));
  if (k === "faculty") { mode = "faculty"; $("#cca-q").focus(); return reply(HANDLERS.faculty([], "")); }
  var H = HANDLERS[k]; if (H) reply(H([], k));
}
function reply(html) { add("b", html); }
function ask(q) {
  add("u", esc(q));
  if (!ENG) return load(function () { reply(answer(q)); });
  if (mode === "faculty") return reply(answer(q, "faculty"));
  reply(answer(q));
}

/* ---------- ask the office; questions without answers ---------- */
function miss(q) {
  if (!I || !I.post) return;
  var key = "cca-miss-" + N(q); if (ss.get(key)) return; ss.set(key, "1");
  try { fetch(BASE + "/site/assistant/miss", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: String(q).slice(0, 200), lang: lang }), keepalive: true }).catch(function () {}); } catch (e) {}
}
function askOffice(q, kind) {
  var o = (kind && office(kind).filter(function (x) { return x.e; })[0]) || gen(), now = new Date();
  var ref = "Q-" + String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  var subject = "[" + ref + "] " + tr("Question from the website", "वेबसाइट से प्रश्न");
  var body = tr("Question: ", "प्रश्न: ") + q + "\n\n" + tr("Page: ", "पेज: ") + location.href + "\n" + tr("Reference: ", "संदर्भ: ") + ref + "\n";
  var html = "<p>" + esc(t("refd")) + ": <b>" + esc(ref) + "</b></p>";
  if (o.e) { html += '<p><a href="mailto:' + esc(o.e) + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body) + '">✉ ' + esc(o.e) + "</a></p><p><small>" + esc(t("mailnote")) + "</small></p>"; }
  html += o.p ? "<p>☎ " + esc(o.p) + "</p>" : "";
  reply(html);
  if (o.e) location.href = "mailto:" + o.e + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

/* ---------- voice, where the browser has it ---------- */
var rec = null;
function listen(m) {
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = lang === "hi" ? "hi-IN" : "en-IN"; rec.interimResults = false; rec.maxAlternatives = 1;
  m.setAttribute("aria-pressed", "true"); $("#cca-q").placeholder = t("listen");
  rec.onresult = function (e) { var s = e.results[0][0].transcript; if (s) ask(s); };
  rec.onend = rec.onerror = function () { m.setAttribute("aria-pressed", "false"); $("#cca-q").placeholder = t("ph"); rec = null; };
  rec.start();
}
function speak(m) {
  if (!canSpeak || !m) return; speechSynthesis.cancel();
  var text = Array.prototype.map.call(m.querySelectorAll("p,li,dt,dd"), function (x) { return x.textContent; }).join(". ").replace(/[✉☎🔊]/g, "");
  var u = new SpeechSynthesisUtterance(text.slice(0, 1200)); var hi = /[ऀ-ॿ]/.test(text) && lang === "hi";
  u.lang = hi ? "hi-IN" : "en-IN"; var v = speechSynthesis.getVoices().filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(hi ? "hi" : "en-in") === 0; })[0]; if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* testing hook: answers without the panel (used by the build's checks) */
window.CC_ASSIST_ASK = function (q, l) { lang = l || "en"; if (!ENG) { I = window.CC_ASSIST; ENG = engine(I); } mode = null; var h = answer(q); return { intent: lastIntent, html: h }; };
})();