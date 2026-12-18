// Starts the in-browser ERP (service worker + database), then loads the web app, and adds the demo panel.
(() => {
  const C = window.CC_DEMO, BASE = C.base, HOME = C.home || BASE + "app/";
  const map = (u) => {
    if (typeof u !== "string" || !u.startsWith("/") || u.startsWith("//") || u.startsWith(BASE)) return u;
    if (u === "/" || u.startsWith("/#")) return HOME + u.slice(1);
    const [p, rest = ""] = u.split(/(?=[?#])/);
    if (/^\/(site|learn|forms\/blank)(\/|$)/.test(p) && !/\.[a-z0-9]{1,5}$/i.test(p) && !p.endsWith("/")) return BASE + p.slice(1) + "/" + rest;
    return BASE + u.slice(1);
  };
  /* links, new windows and frames written for a server at "/" */
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented) return;
    const h = a.getAttribute("href");
    if (!h || !h.startsWith("/") || h.startsWith("//") || h.startsWith(BASE)) return;
    e.preventDefault();
    const to = map(h);
    if (a.target === "_blank" || e.ctrlKey || e.metaKey) window.open(to, "_blank", "noopener"); else location.href = to;
  }, true);
  const open = window.open.bind(window);
  window.open = (u, ...r) => open(map(u), ...r);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) for (const f of [n, ...n.querySelectorAll("iframe")]) if (f.tagName === "IFRAME") fix(f); }).observe(document.documentElement, { childList: true, subtree: true });
  const fix = (f) => { const s = f.getAttribute("src"); if (s && map(s) !== s) f.setAttribute("src", map(s)); new MutationObserver(() => { const t = f.getAttribute("src"); if (t && map(t) !== t) f.setAttribute("src", map(t)); }).observe(f, { attributes: true, attributeFilter: ["src"] }); };

  /* the start-up screen */
  const cover = document.createElement("div");
  cover.className = "ccd-cover";
  cover.innerHTML = `<div class="ccd-card">${C.logo ? `<img src="${C.logo}" alt="">` : ""}<h1></h1><p class="ccd-stage">Starting…</p><div class="ccd-bar"><i></i></div><p class="ccd-small">This demo runs the whole ERP inside your browser, with invented sample data. Nothing you do here leaves this computer.</p></div>`;
  cover.querySelector("h1").textContent = C.title || "Campus Connect demo";
  const logo = document.querySelector("link[rel=icon]");
  document.body.appendChild(cover);
  const say = (t) => { cover.querySelector(".ccd-stage").textContent = t; };
  const fail = (t) => { say(t); cover.classList.add("ccd-failed"); };
  if (!("serviceWorker" in navigator)) return fail("This browser cannot run the demo. Please use a recent Edge, Chrome, Firefox or Safari, not a private window.");

  let started = false;
  const start = () => {
    if (started) return; started = true;
    const s = document.createElement("script"); s.type = "module"; s.crossOrigin = ""; s.src = C.app; document.head.appendChild(s);
    cover.classList.add("ccd-done"); setTimeout(() => cover.remove(), 600);
    panel();
    setInterval(() => navigator.serviceWorker.controller?.postMessage({ type: "cc-ping" }), 20000);
  };
  navigator.serviceWorker.addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.type !== "cc-demo") return;
    if (d.stage === "ready") start();
    else if (d.stage === "reset") location.reload();
    else if (String(d.stage).startsWith("failed")) fail("The demo could not start: " + d.stage.slice(8) + ". Try reloading the page.");
    else if (!started && d.stage && d.stage !== "idle") say(d.stage + "…");
  });
  const kick = () => navigator.serviceWorker.controller.postMessage({ type: "cc-boot" });
  navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE, type: "module" }).then(() => {
    if (navigator.serviceWorker.controller) return kick();
    say("Installing the demo…");
    navigator.serviceWorker.addEventListener("controllerchange", kick, { once: true });
  }, (e) => fail("The demo could not install: " + e.message));

  /* the demo panel: sign in as any role, reset, open the website */
  function panel() {
    const box = document.createElement("div");
    box.className = "ccd-panel";
    box.innerHTML = `<button class="ccd-tab" aria-expanded="false">Demo · Sign in as…</button><div class="ccd-body" hidden><p class="ccd-head"><b>Sample logins</b><span>Password for all: <code></code></span></p><ul></ul><p class="ccd-links"><a href="${C.site}" target="_blank" rel="noopener">Open the website</a><button class="ccd-reset">Reset demo data</button></p><p class="ccd-small">Sample data only. Names of students and staff accounts are invented.</p></div>`;
    box.querySelector("code").textContent = C.password;
    const ul = box.querySelector("ul");
    for (const l of C.logins) {
      const li = document.createElement("li");
      li.innerHTML = `<button><b></b><small></small></button>`;
      li.querySelector("b").textContent = l.label; li.querySelector("small").textContent = l.login + (l.note ? " · " + l.note : "");
      li.querySelector("button").onclick = () => signIn(l.login);
      ul.appendChild(li);
    }
    const tab = box.querySelector(".ccd-tab"), body = box.querySelector(".ccd-body");
    const toggle = (on) => { body.hidden = !on; tab.setAttribute("aria-expanded", String(on)); };
    tab.onclick = () => toggle(body.hidden);
    box.querySelector(".ccd-reset").onclick = () => { if (confirm("Put back the original sample data? Everything you changed in this browser is lost.")) { say("Resetting…"); document.body.appendChild(cover); cover.classList.remove("ccd-done"); navigator.serviceWorker.controller.postMessage({ type: "cc-reset" }); } };
    document.body.appendChild(box);
    fetch("/api/signed-in").then((r) => r.json()).then((s) => { if (!s.yes) toggle(true); }).catch(() => {});
  }
  async function signIn(login) {
    await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ login, password: C.password }) });
    location.hash = "#/"; location.reload();
  }
})();
