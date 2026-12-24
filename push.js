/* Roydax Collection: "Get new-drop alerts" link in the footer (browser push notifications). */
(function () {
   try { if ((window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone) { let d = localStorage.getItem("rf_dev"); if (!d) { d = (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 22); localStorage.setItem("rf_dev", d); } fetch("settings.json?t=" + Date.now()).then(r => r.json()).then(j => fetch(String(j.api).replace(/\/+$/, "") + "/push/ping", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: d }) })).catch(() => {}); } } catch (e) {}
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (ios && !standalone) return;
  if (Notification.permission === "denied") return;
  const say = m => { try { if (typeof toast === "function") return toast(m); } catch (e) {} alert(m); };
  let api = "";
  const getApi = async () => { if (api) return api; const j = await (await fetch("settings.json?t=" + Date.now())).json(); api = String(j.api || "").replace(/\/+$/, ""); return api; };
  const u8 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function send(sub) { await fetch((await getApi()) + "/push/sub", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) }); }
  async function subscribe(link) {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { link.remove(); return say("Alerts allow nahi hue."); }
      const reg = await navigator.serviceWorker.ready;
      const k = (await (await fetch((await getApi()) + "/push/key")).json()).key;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k) });
      await send(sub); link.remove(); say("Done! You will get alerts for new drops.");
    } catch (e) { say("Alerts start nahi hue. Dobara try karo."); }
  }
  async function init() {
    try {
      if (!(await getApi())) return;
      const reg = await navigator.serviceWorker.ready;
      const have = await reg.pushManager.getSubscription();
      if (have && Notification.permission === "granted") return send(have);
      const nav = document.querySelector('footer nav[aria-label="Policies"]');
      let a = null, bar = null;
      const kill = () => { if (a) { a.remove(); a = null; } if (bar) { bar.remove(); bar = null; } };
      if (nav) { a = document.createElement("a"); a.href = "#"; a.textContent = "Get new-drop alerts"; a.addEventListener("click", e => { e.preventDefault(); subscribe({ remove: kill }); }); nav.appendChild(a); }
      const K = "rf_pb", seen = () => { try { return Date.now() - (+localStorage.getItem(K) || 0) < 432e6; } catch (e) { return false; } };
      if (seen()) return;
      const css = document.createElement("style");
      css.textContent = ".pb{position:fixed;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top,0px));z-index:95;display:flex;align-items:center;gap:10px;max-width:460px;margin:0 auto;padding:10px 12px;border-radius:14px;background:#1a1308;color:#f3e9d2;border:1px solid #c9a25f;box-shadow:0 8px 24px rgba(0,0,0,.45);font:600 13px/1.3 system-ui,sans-serif}.pb span{flex:1;min-width:0}.pb button{border:0;border-radius:999px;padding:8px 14px;font:700 13px system-ui,sans-serif;cursor:pointer}.pb .go{background:#c9a25f;color:#1a1308}.pb .x{background:none;color:#f3e9d2;font-size:18px;padding:4px 8px}";
      document.head.appendChild(css);
      setTimeout(() => {
        if (document.querySelector(".pb") || Notification.permission !== "default") return;
        bar = document.createElement("div"); bar.className = "pb"; bar.setAttribute("role", "region");
        bar.innerHTML = '<span>Get an alert when new styles drop</span><button type="button" class="go">Allow</button><button type="button" class="x" aria-label="Close">\u00d7</button>';
        bar.querySelector(".go").addEventListener("click", () => subscribe({ remove: kill }));
        bar.querySelector(".x").addEventListener("click", () => { try { localStorage.setItem(K, String(Date.now())); } catch (e) {} kill(); });
        document.body.appendChild(bar);
      }, standalone ? 4000 : 20000);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
