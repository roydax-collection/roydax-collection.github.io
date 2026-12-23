// Admin: Combo sets manager. Adds "Combo sets" under Settings. Loaded last on admin.html.
(function () {
  const R = window.RF; if (!R) return;
  const { S, $, esc, gh, getFile, putFile, toB64, fromB64 } = R;
  const host = $("#cfg"); if (!host) return;
  host.insertAdjacentHTML("afterend", `<details class="cfg" id="cmb"><summary>Combo sets</summary>
<p class="hint">2 ya 3 products chuno, set ban jayega. Customer ko site par "Complete the look" me dikhega aur set discount milega.</p>
<div class="field"><label for="cmbOff">Set discount (₹ per set)</label><input id="cmbOff" type="number" inputmode="numeric" min="1" max="500" value="50"></div>
<div id="cmbList" class="hint">Loading…</div>
<div class="field" style="margin-top:14px"><label>Naya set</label>
<select id="cmbWho"><option>Men</option><option>Women</option></select></div>
<div class="field"><select id="cmbP1"></select></div>
<div class="field"><select id="cmbP2"></select></div>
<div class="field"><select id="cmbP3"></select><small>Teesra product zaroori nahi</small></div>
<div class="field"><label for="cmbTitle">Set ka naam</label><input id="cmbTitle" type="text" maxlength="40" placeholder="Hoodie + Track pants"></div>
<button class="btn btn-primary block" id="cmbAdd" type="button">Set save karo</button>
<button class="btn block" id="cmbSaveOff" type="button" style="margin-top:8px">Sirf discount save karo</button>
</details>`);
  let data = { off: 50, sets: [] }, sha = null, titleTouched = false;
  const nm = id => { const p = S.products.find(x => x.id === id); return p ? p.name : id + " (nahi mila)"; };
  const short = n => String(n).replace(/ROYDAX\.?\s*C[a-z]*ollection/i, "").replace(/^[\s\-–|/]+/, "").split(/[|\/,-]/)[0].trim().split(/\s+/).slice(0, 3).join(" ");
  async function load() {
    try {
      const f = await getFile("sets.json"); sha = f ? f.sha : null;
      data = f ? JSON.parse(fromB64(f.content)) : { off: 50, sets: [] };
      if (!Array.isArray(data.sets)) data.sets = [];
    } catch (e) { $("#cmbList").textContent = "Load nahi hua: " + e.message; return; }
    $("#cmbOff").value = data.off || 50; draw();
  }
  function fillSel(who) {
    const opts = '<option value="">— product chuno —</option>' + S.products.filter(p => !p.category || p.category === who).map(p => `<option value="${esc(p.id)}">${esc(short(p.name) || p.name)} · ₹${p.price}</option>`).join("");
    ["#cmbP1", "#cmbP2", "#cmbP3"].forEach(s => { $(s).innerHTML = opts; });
  }
  function draw() {
    $("#cmbList").innerHTML = data.sets.length ? data.sets.map(s => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(s.who)} · ${esc(s.title)}</b><br><small>${s.items.map(i => esc(short(nm(i)))).join(" + ")}</small> <button type="button" class="btn" data-del="${esc(s.id)}" style="float:right;padding:4px 10px">Delete</button></div>`).join("") : "Abhi koi set nahi.";
  }
  async function save(msg) {
    for (let a = 0; a < 2; a++) {
      try {
        const body = JSON.stringify(data, null, 2) + "\n";
        const r = await putFile("sets.json", toB64(body), msg, sha); sha = r.content.sha; return true;
      } catch (e) {
        if (a === 0 && (e.status === 409 || e.status === 422)) { const f = await getFile("sets.json"); sha = f ? f.sha : null; continue; }
        alert("Save nahi hua: " + e.message); return false;
      }
    }
  }
  const sel = () => ["#cmbP1", "#cmbP2", "#cmbP3"].map(s => $(s).value).filter(Boolean);
  function autoTitle() { if (titleTouched) return; $("#cmbTitle").value = sel().map(i => short(nm(i))).join(" + "); }
  $("#cmbWho").addEventListener("change", e => { fillSel(e.target.value); autoTitle(); });
  ["#cmbP1", "#cmbP2", "#cmbP3"].forEach(s => $(s).addEventListener("change", autoTitle));
  $("#cmbTitle").addEventListener("input", () => { titleTouched = true; });
  $("#cmbAdd").addEventListener("click", async () => {
    if (!S.token) return alert("Pehle GitHub token Settings me daalo.");
    const items = sel();
    if (items.length < 2) return alert("Kam se kam 2 products chuno.");
    if (new Set(items).size !== items.length) return alert("Same product do baar nahi.");
    const who = $("#cmbWho").value, title = $("#cmbTitle").value.trim() || items.map(i => short(nm(i))).join(" + ");
    const id = "s" + Date.now().toString(36);
    data.sets.push({ id, who, title, items });
    if (await save("Add combo set")) { toast("Set save ho gaya"); draw(); titleTouched = false; $("#cmbTitle").value = ""; fillSel(who); } else data.sets.pop();
  });
  $("#cmbList").addEventListener("click", async e => {
    const id = e.target.dataset && e.target.dataset.del; if (!id) return;
    if (e.target.dataset.arm !== "1") { e.target.dataset.arm = "1"; e.target.textContent = "Pakka?"; return; }
    const old = data.sets; data.sets = old.filter(s => s.id !== id);
    if (await save("Remove combo set")) { toast("Set hat gaya"); draw(); } else data.sets = old;
  });
  $("#cmbSaveOff").addEventListener("click", async () => {
    const v = Math.round(Number($("#cmbOff").value)); if (!(v >= 1 && v <= 500)) return alert("1 se 500 ke beech daalo.");
    const o = data.off; data.off = v; if (await save("Combo discount")) toast("Discount save ho gaya"); else data.off = o;
  });
  function toast(m) { const t = $("#toast"); if (!t) return; t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 3000); }
  host.parentElement.addEventListener("toggle", () => {}, true);
  $("#cmb").addEventListener("toggle", e => { if (e.target.open && S.token) { fillSel($("#cmbWho").value); load(); } });
})();
