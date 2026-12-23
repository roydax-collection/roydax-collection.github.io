/* Roydax Collection: "Get new-drop alerts" link in the footer (browser push notifications). */
(function () {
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
      if (perm !== "granted") return say("Alerts allow nahi hue.");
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
      const nav = document.querySelector('footer nav[aria-label="Policies"]'); if (!nav) return;
      const a = document.createElement("a"); a.href = "#"; a.textContent = "Get new-drop alerts";
      a.addEventListener("click", e => { e.preventDefault(); subscribe(a); }); nav.appendChild(a);
    } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
