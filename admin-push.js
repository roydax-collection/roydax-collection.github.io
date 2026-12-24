// Admin: send a push alert to everyone who allowed alerts. Adds "Alerts bhejo" under Settings. Loaded last on admin.html.
(function () {
  const R = window.RF; if (!R) return;
  const { S, $, esc, store } = R;
  const host = $("#cfg"); if (!host) return;
  host.insertAdjacentHTML("afterend", `<details class="cfg" id="pshd"><summary>Alerts bhejo (notification)</summary>
<p class="hint">Jin customers ne alerts allow kiye hain, unke phone par notification jayegi. Hafte me 1-2 hi bhejo.</p>
<div id="pshCnt" class="hint"></div>
<div class="field"><label for="pshT">Title</label><input id="pshT" type="text" maxlength="60" placeholder="New drop is live"></div>
<div class="field"><label for="pshB">Message</label><input id="pshB" type="text" maxlength="140" placeholder="Fresh hoodies from Rs 499. Tap to see."></div>
<div class="field"><label for="pshP">Kaunsa product khule?</label><select id="pshP"><option value="">Home page</option></select></div>
<div class="field"><label for="pshPw">Admin password</label><input id="pshPw" type="password" autocomplete="off"></div>
<button class="btn btn-primary block" id="pshGo" type="button">Sabko bhejo</button>
<div id="pshMsg" class="hint" style="margin-top:8px"></div>
</details>`);
  let api = "";
  const getApi = async () => { if (api) return api; const j = await (await fetch("settings.json?t=" + Date.now())).json().catch(() => ({})); api = String(j.api || "").replace(/\/+$/, ""); return api; };
  const msg = t => { $("#pshMsg").textContent = t; };
  async function srv(body) {
    const a = await getApi(); if (!a) throw new Error("Pehle Settings me payment server save karo.");
    const pw = $("#pshPw").value; if (!pw) throw new Error("Admin password likho.");
    const r = await fetch(a + "/admin/push", { method: "POST", headers: { "content-type": "application/json", "x-admin-password": pw }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Server se jawab nahi aaya."); return j;
  }
  const pw0 = store && store.get && store.get("rudra-admin-pw"); if (pw0) $("#pshPw").value = pw0;
  $("#pshd").addEventListener("toggle", async e => {
    if (!e.target.open) return;
    $("#pshP").innerHTML = '<option value="">Home page</option>' + S.products.filter(p => !p.soldOut).map(p => `<option value="${esc(p.id)}">${esc(String(p.name).slice(0, 40))}</option>`).join("");
    if ($("#pshPw").value) { try { const c = await srv({ mode: "count" }); $("#pshCnt").textContent = "Alerts allow: " + c.count + (c.more ? "+" : "") + " phone."; const a = await getApi(), r = await fetch(a + "/admin/devices", { method: "POST", headers: { "content-type": "application/json", "x-admin-password": $("#pshPw").value }, body: "{}" }), d = await r.json(); if (r.ok) $("#pshCnt").textContent += " App wale phone: " + d.total + (d.more ? "+" : "") + " (7 din me khule: " + d.week + ", 30 din me: " + d.month + ")."; } catch (x) {} }
  });
  $("#pshGo").addEventListener("click", async () => {
    const btn = $("#pshGo"); btn.disabled = true;
    try {
      const p = $("#pshP").value, body = { title: $("#pshT").value, body: $("#pshB").value, url: p ? "./?p=" + encodeURIComponent(p) : "./" };
      let sent = 0, removed = 0, cursor = "", fail = ""; msg("Bhej raha hoon…");
      do { const j = await srv(Object.assign({ cursor }, body)); sent += j.sent; removed += j.removed; if (j.fails && j.fails.length) fail = j.fails[0]; cursor = j.cursor || ""; msg("Bhej diya: " + sent); } while (cursor);
      msg("Ho gaya. " + sent + " phone par bheja gaya." + (fail ? " Error: " + fail : "") + (removed ? " (" + removed + " purane hata diye)" : ""));
      if (store && store.set) store.set("rudra-admin-pw", $("#pshPw").value);
    } catch (e) { msg(e.message); }
    btn.disabled = false;
  });
})()
