(function(){try{var d=document.documentElement,m=localStorage.getItem("him-mode"),l=new URLSearchParams(location.search).get("lang")||localStorage.getItem("him-lang"),s=Number(localStorage.getItem("site-size")||0);if(m)d.dataset.mode=m;if(l==="hi")d.dataset.lang="hi";if(s)d.style.fontSize=[87.5,100,112.5,125][s+1]+"%";if(localStorage.getItem("site-hc")==="1")d.classList.add("hc")}catch(e){}})();
(() => {
// on GitHub Pages the site lives under a folder (/uuhf-bharsar/): links kept in the inline data get that folder from this script's own address
const BASE = ((document.currentScript && new URL(document.currentScript.src).pathname) || "/site/himalaya.js").replace(/\/site\/himalaya\.js.*$/, "");
const L = (u) => (typeof u === "string" && u.startsWith("/") && !(BASE && u.startsWith(BASE + "/")) ? BASE + u : u);
const d = document, root = d.documentElement, $ = (s, e = d) => e.querySelector(s), $$ = (s, e = d) => [...e.querySelectorAll(s)];
const store = (k, v) => { try { v === undefined ? 0 : v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
const isDark = () => root.dataset.mode ? root.dataset.mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
function tools() {
  const size = () => Number(store("site-size") || 0);
  const apply = () => { root.style.fontSize = [87.5, 100, 112.5, 125][size() + 1] + "%"; const hc = store("site-hc") === "1"; root.classList.toggle("hc", hc);
    $$("[data-contrast]").forEach((b) => b.setAttribute("aria-pressed", String(hc)));
    $$("[data-mode-t]").forEach((b) => { b.setAttribute("aria-pressed", String(isDark())); b.querySelector("span").textContent = isDark() ? "Light" : "Dark"; });
    $$("[data-lang-t]").forEach((b) => { const hi = root.dataset.lang === "hi"; b.textContent = hi ? "English" : "हिन्दी"; b.lang = hi ? "en" : "hi"; }); root.lang = root.dataset.lang === "hi" ? "hi" : "en"; };
  d.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.size !== undefined) { const n = Number(b.dataset.size); store("site-size", String(n === 0 ? 0 : Math.max(-1, Math.min(2, size() + n)))); apply(); }
    if (b.hasAttribute("data-contrast")) { store("site-hc", store("site-hc") === "1" ? "0" : "1"); apply(); }
    if (b.hasAttribute("data-mode-t")) { const m = isDark() ? "light" : "dark"; root.dataset.mode = m; store("him-mode", m); apply(); }
    if (b.hasAttribute("data-lang-t")) { const hi = root.dataset.lang !== "hi"; if (hi) root.dataset.lang = "hi"; else delete root.dataset.lang; store("him-lang", hi ? "hi" : "en"); apply(); }
  });
  apply();
  // one menu panel open at a time; Escape closes it
  $$("nav.top details").forEach((x) => x.addEventListener("toggle", () => { if (x.open) $$("nav.top details").forEach((y) => y !== x && (y.open = false)); }));
  d.addEventListener("keydown", (e) => { if (e.key === "Escape") { $$("nav.top details[open]").forEach((x) => { x.open = false; x.querySelector("summary").focus(); }); $(".lb")?.remove(); } });
  d.addEventListener("click", (e) => { if (!e.target.closest("nav.top details")) $$("nav.top details[open]").forEach((x) => (x.open = false)); });
}
// tabs: [data-tabs] holds buttons with aria-controls
function tabs() {
  $$("[data-tabs]").forEach((t) => { const bs = $$("button[role=tab]", t);
    const pick = (b) => bs.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; const p = d.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; });
    bs.forEach((b, i) => { b.addEventListener("click", () => pick(b)); b.addEventListener("keydown", (e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { const n = bs[(i + k + bs.length) % bs.length]; n.focus(); pick(n); } }); });
    pick(bs.find((b) => location.hash && b.getAttribute("aria-controls") === location.hash.slice(1)) || bs[0]); });
}
// filters: a form[data-filter="#list"] filters the list's [data-f] items by selects (name = data key) and a text box (name=q, matched against data-q)
function filters() {
  $$("form[data-filter]").forEach((f) => {
    const list = $(f.dataset.filter), items = $$("[data-f]", list), out = $("output", f), empty = $(".empty", list.parentElement);
    const params = new URLSearchParams(location.search);
    $$("select,input", f).forEach((x) => { if (params.get(x.name)) x.value = params.get(x.name); });
    const run = () => { const vals = $$("select", f).map((s) => [s.name, s.value]).filter(([, v]) => v), q = ($("input[name=q]", f)?.value || "").trim().toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
      items.forEach((it) => { const ok = vals.every(([k, v]) => (" " + (it.dataset[k] || "") + " ").includes(" " + v + " ") || (it.dataset[k] || "").split("|").includes(v)) && q.every((w) => (it.dataset.q || it.textContent).toLowerCase().includes(w)); it.hidden = !ok; if (ok) n++; });
      $$("[data-group]", list).forEach((g) => (g.hidden = !$$("[data-f]", g).some((x) => !x.hidden)));
      if (out) out.textContent = n + " shown"; if (empty) empty.hidden = n > 0; };
    f.addEventListener("input", run); f.addEventListener("submit", (e) => e.preventDefault()); run();
  });
}
// "Did you know" strip
function facts() { const s = $(".dyk"); if (!s) return; const li = $$("li", s); if (li.length < 2) return; s.classList.add("js"); let i = 0; const show = (k) => { i = (k + li.length) % li.length; li.forEach((x, j) => x.classList.toggle("on", j === i)); };
  show(0); s.querySelector("[data-prev]")?.addEventListener("click", () => show(i - 1)); s.querySelector("[data-next]")?.addEventListener("click", () => show(i + 1));
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { let t = setInterval(() => show(i + 1), 7000); s.addEventListener("mouseenter", () => clearInterval(t)); s.addEventListener("focusin", () => clearInterval(t)); } }
// the map: legend filters, list buttons and marker focus show a place's card
function map() { const svg = $("svg.uk"); if (!svg) return; const card = $("#placecard"), data = JSON.parse($("#places-data")?.textContent || "[]");
  const show = (id) => { const p = data.find((x) => String(x.id) === String(id)); if (!p || !card) return; $$(".mk", svg).forEach((m) => m.classList.toggle("on", m.dataset.id === String(id)));
    card.innerHTML = (p.photo ? '<img class="cover" src="' + L(p.photo) + '" alt="">' : "") + '<p class="kind">' + p.kind + "</p><h3>" + p.name + "</h3>" + (p.name_hi ? '<p lang="hi" class="muted">' + p.name_hi + "</p>" : "") + "<p>" + p.about + "</p><p class=small>" + [p.district && "District " + p.district, p.altitude && "Altitude " + p.altitude, p.established && "Since " + p.established].filter(Boolean).join(" · ") + '</p><a class="btn small" href="' + L(p.href) + '">Open the page</a>'; };
  $$(".mk", svg).forEach((m) => { m.addEventListener("mouseenter", () => show(m.dataset.id)); m.addEventListener("focus", () => show(m.dataset.id)); });
  $$("[data-place]").forEach((b) => b.addEventListener("click", () => { show(b.dataset.place); $('.mk[data-id="' + b.dataset.place + '"]', svg)?.focus(); }));
  $$("input[data-kind]").forEach((c) => c.addEventListener("change", () => { $$(".mk", svg).forEach((m) => { if (m.dataset.kind === c.dataset.kind) m.hidden = !c.checked; }); $$("[data-place]").forEach((b) => { if (b.dataset.kind === c.dataset.kind) b.parentElement.hidden = !c.checked; }); }));
  if (data[0]) show(data[0].id); }
// the events calendar: a month grid with previous and next
function calendar() { const box = $("#cal"); if (!box) return; const ev = JSON.parse($("#cal-data").textContent); let at = new Date(); at.setDate(1);
  const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], iso = (x) => x.toISOString().slice(0, 10), today = iso(new Date());
  const draw = () => { const y = at.getFullYear(), m = at.getMonth(), first = new Date(y, m, 1), start = new Date(y, m, 1 - ((first.getDay() + 6) % 7)); $("#cal-title").textContent = M[m] + " " + y; let h = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => '<div class="dn">' + x + "</div>").join("");
    for (let i = 0; i < 42; i++) { const x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())).toISOString().slice(0, 10);
      const es = ev.filter((e) => e.from <= k && (e.to || e.from) >= k); h += '<div class="' + (x.getMonth() !== m ? "out " : "") + (k === today ? "today" : "") + '"><b>' + x.getDate() + "</b>" + es.slice(0, 3).map((e) => '<span class="' + e.kind + '" title="' + e.title.replace(/"/g, "&quot;") + '">' + e.title + "</span>").join("") + (es.length > 3 ? "<span>+" + (es.length - 3) + " more</span>" : "") + "</div>"; }
    box.innerHTML = h; };
  $("#cal-prev").addEventListener("click", () => { at.setMonth(at.getMonth() - 1); draw(); }); $("#cal-next").addEventListener("click", () => { at.setMonth(at.getMonth() + 1); draw(); }); $("#cal-today").addEventListener("click", () => { at = new Date(); at.setDate(1); draw(); }); draw(); }
// programme finder: "what have you passed?" marks the programmes open to you
function finder() { const f = $("#elig"); if (!f) return; const run = () => { const v = f.elements.passed.value; $$("[data-entry]").forEach((p) => { const ok = !v || p.dataset.entry.split("|").includes(v); p.classList.toggle("dim", !ok); const t = $(".ok", p); if (t) t.hidden = !v || !ok; }); const n = $$("[data-entry]").filter((p) => !p.classList.contains("dim") && !p.hidden).length; $("#elig-out").textContent = v ? n + " programme" + (n === 1 ? "" : "s") + " open to you" : ""; };
  f.addEventListener("change", run); run(); }
// site search, on the page's own index
function search() { const box = $("#find"); if (!box) return; $("form", box)?.addEventListener("submit", (e) => e.preventDefault()); const idx = JSON.parse($("#find-data").textContent), inp = $("#find-q"), out = $("#find-out");
  const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const run = () => { const q = norm(inp.value.trim()); history.replaceState(null, "", q ? "?q=" + encodeURIComponent(inp.value.trim()) : location.pathname); if (q.length < 2) { out.innerHTML = '<p class="muted">Type at least two letters. Try “apple”, “KVK”, “M.Sc.”, “tender” or a teacher’s name.</p>'; return; }
    const ws = q.split(/\s+/), hits = [];
    for (const r of idx) { const t = norm(r.t), x = norm(r.x || ""); if (!ws.every((w) => t.includes(w) || x.includes(w))) continue; let s = ws.reduce((a, w) => a + (t.startsWith(w) ? 6 : t.includes(" " + w) ? 4 : t.includes(w) ? 3 : 1), 0); hits.push([s, r]); }
    hits.sort((a, b) => b[0] - a[0]); const groups = {}; hits.slice(0, 200).forEach(([, r]) => (groups[r.k] = groups[r.k] || []).push(r));
    out.innerHTML = '<p class="muted">' + hits.length + " result" + (hits.length === 1 ? "" : "s") + "</p>" + (Object.keys(groups).map((k) => "<h2>" + k + " <small class=muted>(" + groups[k].length + ")</small></h2><ul class=nlist>" + groups[k].slice(0, 30).map((r) => '<li><div><a href="' + L(r.u) + '">' + r.t + "</a>" + (r.x ? "<small>" + r.x.slice(0, 180) + "</small>" : "") + "</div></li>").join("") + "</ul>").join("") || '<div class="empty">Nothing found. Check the spelling, or try a shorter word.</div>'); };
  inp.value = new URLSearchParams(location.search).get("q") || ""; inp.addEventListener("input", run); run(); }
// photo viewer for galleries
function lightbox() { d.addEventListener("click", (e) => { const im = e.target.closest(".photos img"); if (!im) return; const b = d.createElement("div"); b.className = "lb"; b.setAttribute("role", "dialog"); b.setAttribute("aria-modal", "true");
  b.innerHTML = '<button type="button" aria-label="Close">×</button><figure><img src="' + im.src + '" alt="' + (im.alt || "") + '"><p>' + (im.closest("figure")?.querySelector("figcaption")?.textContent || im.alt || "") + "</p></figure>"; d.body.append(b); b.querySelector("button").focus(); b.addEventListener("click", (x) => { if (x.target === b || x.target.closest("button")) b.remove(); }); }); }
// the home page's "latest" tabs, and "new" tags worked out on the visitor's own date
function fresh() { const now = Date.now(); $$("[data-day]").forEach((x) => { const t = Date.parse(x.dataset.day); if (t && now - t < 15 * 864e5 && now - t > -864e5) x.insertAdjacentHTML("beforeend", '<span class="new">NEW</span>'); }); }
const go = () => { tools(); tabs(); filters(); facts(); map(); calendar(); finder(); search(); lightbox(); fresh(); };
d.readyState === "loading" ? d.addEventListener("DOMContentLoaded", go) : go();
})();