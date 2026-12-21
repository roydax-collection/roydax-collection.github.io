// Admin: coupon codes manager. Adds a "Coupon codes" section under Settings. Loaded last on admin.html.
(function () {
  const R = window.RF || {}, st = R.store || { get: k => { try { return localStorage.getItem(k); } catch (e) { return ""; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const host = $("#cfg"); if (!host) return;
  if (!document.getElementById("cpmCss")) {
    const css = document.createElement("style"); css.id = "cpmCss";
    css.textContent = "#cpm .cp-sec{margin:14px 0 0;padding:14px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}#cpm .cp-t{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--brass,#c8a25a)}#cpm .cp-t i{font-style:normal;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--brass,#c8a25a);color:#14120e;font-size:12px;letter-spacing:0}#cpm .field{margin-bottom:12px}#cpm .field:last-child{margin-bottom:0}#cpm .field small{display:block;margin-top:5px;font-size:11.5px;color:var(--muted);line-height:1.35;text-transform:none;letter-spacing:0;font-weight:400}#cpm .two{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}#cpm .two .field{min-width:0}#cpm .seg{display:grid;grid-template-columns:1fr 1fr;gap:8px}#cpm .seg.three{grid-template-columns:1fr}#cpm .seg button{min-height:46px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--fg);font:inherit;font-size:14px;font-weight:600;cursor:pointer}#cpm .seg button.on{background:var(--brass,#c8a25a);border-color:var(--brass,#c8a25a);color:#14120e}#cpm #cpCodeIn{font-size:18px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}#cpm .cp-prev{margin-top:14px;padding:14px;border-radius:12px;border:1px dashed var(--brass,#c8a25a);text-align:center}#cpm .cp-prev b{display:block;font-size:20px;letter-spacing:.12em;color:var(--brass,#c8a25a)}#cpm .cp-prev span{display:block;margin-top:4px;font-size:13px;color:var(--muted);line-height:1.4}#cpm .cp-card{margin-top:10px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)}#cpm .cp-card.off{opacity:.6}#cpm .cp-top{display:flex;align-items:center;justify-content:space-between;gap:10px}#cpm .cp-top b{font-size:16px;letter-spacing:.1em}#cpm .pill{font-size:11px;font-weight:800;letter-spacing:.08em;padding:4px 10px;border-radius:999px;background:rgba(80,200,120,.16);color:#6fd69a}#cpm .cp-card.off .pill{background:rgba(255,255,255,.08);color:var(--muted)}#cpm .cp-off{margin-top:6px;font-size:15px;font-weight:700}#cpm .cp-meta{margin-top:4px;font-size:12px;color:var(--muted);line-height:1.5}#cpm .cp-act{display:flex;gap:8px;margin-top:10px}#cpm .cp-act .mini{flex:1;min-height:40px;border-radius:10px}@media(max-width:340px){#cpm .two{grid-template-columns:1fr}}";
    document.head.appendChild(css);
  }
  host.insertAdjacentHTML("afterend", `<details class="cfg" id="cpm"><summary>Coupon codes</summary>
<p class="hint">Customer cart me code dalta hai to discount milta hai. Sirf Online payment ya COD advance par. Ek mobile number se ek baar. Free delivery ka hisab coupon se pehle ke total par hota hai.</p>
<div class="cp-sec"><div class="cp-t"><i>1</i>Code aur discount</div>
<div class="field"><label for="cpCodeIn">Coupon code</label><input id="cpCodeIn" type="text" autocapitalize="characters" autocomplete="off" maxlength="20" placeholder="WELCOME50"><small>Sirf A-Z aur 0-9. Chhota aur yaad rehne wala rakho.</small></div>
<div class="field"><label>Discount ka type</label><div class="seg" id="cpTypeSeg"><button type="button" data-v="flat">Flat ₹ off</button><button type="button" data-v="percent">Percent % off</button></div>
<select id="cpType" hidden><option value="flat">Flat</option><option value="percent">Percent</option></select></div>
<div class="field"><label for="cpVal" id="cpValL">Kitna ₹</label><input id="cpVal" type="number" inputmode="numeric" min="1" placeholder="50"></div></div>
<div class="cp-sec"><div class="cp-t"><i>2</i>Shartein (zaroori nahi)</div>
<div class="two"><div class="field"><label for="cpMin">Minimum order ₹</label><input id="cpMin" type="number" inputmode="numeric" min="0" value="0"><small>0 = koi minimum nahi</small></div>
<div class="field" id="cpMaxF"><label for="cpMax">Max discount ₹</label><input id="cpMax" type="number" inputmode="numeric" min="0" value="0"><small>Sirf % ke liye. 0 = koi limit nahi</small></div></div>
<div class="two"><div class="field"><label for="cpUses">Kul kitni baar</label><input id="cpUses" type="number" inputmode="numeric" min="0" value="0"><small>0 = unlimited</small></div>
<div class="field"><label for="cpExp">Aakhri tareekh</label><input id="cpExp" type="date"><small>Khali = hamesha chale</small></div></div></div>
<div class="cp-sec"><div class="cp-t"><i>3</i>Kahan chalega</div>
<div class="seg three" id="cpForSeg"><button type="button" data-v="both">Website aur Roydax Express dono</button><button type="button" data-v="web">Sirf website</button><button type="button" data-v="express">Sirf Roydax Express</button></div>
<select id="cpFor" hidden><option value="both">both</option><option value="web">web</option><option value="express">express</option></select></div>
<div class="cp-prev" id="cpPrev"><b>—</b><span>Upar bharoge to yahan dikhega customer ko kya milega.</span></div>
<div class="field" style="margin-top:14px"><label for="cpPass">Admin password</label><input id="cpPass" type="password" autocomplete="off"></div>
<button class="btn btn-primary block" id="cpSave" type="button" style="margin-top:12px">Coupon save karo</button>
<p class="status" id="cpMsg2" hidden></p>
<h3>Bane hue coupons</h3><div id="cpList"><p class="hint">Neeche list aayegi.</p></div>
<h3>Telegram order alert</h3><p class="hint">Naye order par Telegram me message aata hai. Yahan se test message bhej kar check karo.</p><button class="btn btn-ghost block" id="tgTest" type="button">Telegram test message bhejo</button></details>`);
  const rup = n => "₹" + Number(n || 0);
  const forTxt = f => f === "web" ? "Sirf website" : f === "express" ? "Sirf Express" : "Website + Express";
  function sync() {
    const t = $("#cpType").value, f = $("#cpFor").value;
    document.querySelectorAll("#cpTypeSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === t));
    document.querySelectorAll("#cpForSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === f));
    $("#cpValL").textContent = t === "percent" ? "Kitna %" : "Kitna ₹";
    $("#cpMaxF").style.opacity = t === "percent" ? "1" : ".45";
    const code = ($("#cpCodeIn").value || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), v = +$("#cpVal").value || 0, mn = +$("#cpMin").value || 0, mx = +$("#cpMax").value || 0, us = +$("#cpUses").value || 0, ex = $("#cpExp").value;
    const p = $("#cpPrev");
    if (!code || !v) { p.innerHTML = "<b>—</b><span>Code aur discount bharoge to yahan dikhega customer ko kya milega.</span>"; return; }
    const parts = [(t === "percent" ? v + "% off" : rup(v) + " off") + (t === "percent" && mx ? " (max " + rup(mx) + ")" : "")];
    if (mn) parts.push("order " + rup(mn) + " ya zyada par");
    if (us) parts.push("sirf " + us + " baar");
    parts.push(ex ? ex + " tak" : "hamesha");
    parts.push(forTxt(f));
    p.innerHTML = "<b>" + esc(code) + "</b><span>" + esc(parts.join(" · ")) + "</span>";
  }
  document.querySelectorAll("#cpTypeSeg button").forEach(b => b.addEventListener("click", () => { $("#cpType").value = b.dataset.v; sync(); }));
  document.querySelectorAll("#cpForSeg button").forEach(b => b.addEventListener("click", () => { $("#cpFor").value = b.dataset.v; sync(); }));
  ["cpCodeIn", "cpVal", "cpMin", "cpMax", "cpUses", "cpExp"].forEach(i => { $("#" + i).addEventListener("input", sync); $("#" + i).addEventListener("change", sync); });
  $("#cpType").value = "percent"; $("#cpFor").value = "web"; sync();
  const msg = (t, bad) => { const m = $("#cpMsg2"); m.textContent = t || ""; m.hidden = !t; m.className = bad ? "err" : "status"; };
  let api = "";
  async function getApi() {
    if (api) return api;
    const r = await fetch("settings.json?t=" + Date.now()); const j = await r.json().catch(() => ({}));
    api = (j.api || "").replace(/\/+$/, ""); return api;
  }
  async function srv(path, method, body) {
    const a = await getApi(); if (!a) throw new Error("Pehle Settings me Razorpay / payment server save karo.");
    const pw = $("#cpPass").value; if (!pw) throw new Error("Admin password likho.");
    const r = await fetch(a + path, { method: method || "GET", headers: { "content-type": "application/json", "x-admin-password": pw }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Server se jawab nahi aaya.");
    st.set("rudra-admin-pw", pw); return j;
  }
  const line = c => `<div class="cp-card${c.active === false ? " off" : ""}"><div class="cp-top"><b>${esc(c.code)}</b><span class="pill">${c.active === false ? "BAND" : "CHALU"}</span></div><div class="cp-off">${c.type === "percent" ? esc(c.value) + "% off" : "₹" + esc(c.value) + " off"}${c.type === "percent" && c.maxOff ? " (max ₹" + esc(c.maxOff) + ")" : ""}${c.min ? " · min ₹" + esc(c.min) : ""}</div><div class="cp-meta">${forTxt(c.for)} · use ${esc(c.used || 0)}${c.maxUses ? "/" + esc(c.maxUses) : ""} · ${c.expires ? esc(c.expires) + " tak" : "hamesha"}</div><div class="cp-act"><button class="mini" data-e="${esc(c.code)}" type="button">Badlo</button><button class="mini" data-t="${esc(c.code)}" type="button">${c.active === false ? "Chalu karo" : "Band karo"}</button><button class="mini" data-d="${esc(c.code)}" type="button">Hatao</button></div></div>`;
  let cache = [];
  async function list() {
    try { const j = await srv("/admin/coupons"); cache = (j.coupons || []).sort((a, b) => a.code < b.code ? -1 : 1); $("#cpList").innerHTML = cache.length ? cache.map(line).join("") : '<p class="hint">Abhi koi coupon nahi hai.</p>'; }
    catch (e) { $("#cpList").innerHTML = '<p class="hint">' + esc(e.message) + "</p>"; }
  }
  const body = (c, over) => ({ ...c, ...over });
  $("#cpm").addEventListener("toggle", () => { if ($("#cpm").open) { $("#cpPass").value = $("#cpPass").value || st.get("rudra-admin-pw") || ""; if ($("#cpPass").value) list(); } });
  $("#cpPass").addEventListener("change", list);
  $("#cpSave").addEventListener("click", async () => {
    msg("Save ho raha hai...");
    try {
      const j = await srv("/admin/coupon", "POST", { code: $("#cpCodeIn").value, type: $("#cpType").value, value: $("#cpVal").value, min: $("#cpMin").value, maxOff: $("#cpMax").value, maxUses: $("#cpUses").value, expires: $("#cpExp").value, for: $("#cpFor").value });
      msg("Coupon " + j.coupon.code + " save ho gaya."); $("#cpCodeIn").value = ""; $("#cpVal").value = ""; sync(); list();
    } catch (e) { msg(e.message, true); }
  });
  $("#tgTest").addEventListener("click", async () => { msg("Test bhej raha hoon..."); try { await srv("/admin/tg-test", "POST", {}); msg("Test message bhej diya. Telegram me dekho."); } catch (e) { msg(e.message, true); } });
  $("#cpList").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const code = b.dataset.e || b.dataset.t || b.dataset.d, c = cache.find(x => x.code === code); if (!c) return;
    try {
      if (b.dataset.e) { $("#cpCodeIn").value = c.code; $("#cpType").value = c.type; $("#cpVal").value = c.value; $("#cpMin").value = c.min; $("#cpMax").value = c.maxOff; $("#cpUses").value = c.maxUses; $("#cpExp").value = c.expires || ""; $("#cpFor").value = c.for; sync(); msg("Upar badlao aur 'Coupon save karo' dabao."); $("#cpCodeIn").scrollIntoView({ block: "center" }); }
      else if (b.dataset.t) { await srv("/admin/coupon", "POST", body(c, { active: c.active === false })); list(); }
      else if (b.dataset.d) { if (b.textContent !== "Pakka hatao?") { b.textContent = "Pakka hatao?"; return; } await srv("/admin/coupon-delete", "POST", { code }); list(); }
    } catch (er) { msg(er.message, true); }
  });
})();

