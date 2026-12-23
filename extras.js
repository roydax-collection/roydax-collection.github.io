/* Roydax Collection extras: wishlist, recently viewed, WhatsApp share, size helper, pincode delivery estimate. Works with app.js and product.js. */
(function () {
  if (window.__rfx) return; window.__rfx = 1;
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const say = m => { try { toast(m); } catch (e) {} };
  const byId = id => (typeof products !== "undefined" ? products : []).find(p => p.id === id);
  const byName = n => (typeof products !== "undefined" ? products : []).find(p => p.name === n);
  let S = { codAdvance: 20 };
  let wish = store.get("rf-wish", []), recent = store.get("rf-recent", []);
  if (!Array.isArray(wish)) wish = []; if (!Array.isArray(recent)) recent = [];

  const css = document.createElement("style");
  css.textContent = `
.rf-heart{position:absolute;right:12px;bottom:12px;z-index:3;width:40px;height:40px;display:grid;place-items:center;border:1px solid var(--line);border-radius:50%;background:var(--bg);color:var(--fg);font-size:20px;line-height:1;cursor:pointer}
.rf-heart[aria-pressed="true"]{color:#e0245e;border-color:#e0245e}
.rf-act,.rf-box,.rf-sh{min-width:0;max-width:100%}
.rf-act{display:flex;flex-wrap:wrap;gap:8px}
.rf-act button{min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--fg);font:700 13px var(--body,system-ui,sans-serif);cursor:pointer}
.rf-act button[aria-pressed="true"]{border-color:#e0245e;color:#e0245e}
.rf-box{border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;gap:10px;background:var(--surface)}
.rf-box b{font-size:13px}
.rf-sh{border:1px solid var(--line);border-radius:12px;padding:0 12px}
.rf-sh summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--brass);padding:11px 0;list-style:none}
.rf-sh summary::-webkit-details-marker{display:none}
.rf-sh summary::after{content:"+";float:right}.rf-sh[open] summary::after{content:"–"}
.rf-sh>div{display:grid;gap:10px;padding-bottom:12px}
.rf-line{display:flex;gap:8px}
.rf-line input{flex:1;width:0;min-width:0;min-height:42px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--fg);font-size:16px}
.rf-line button,.rf-pick{min-height:42px;padding:0 16px;border:0;border-radius:10px;background:var(--brass);color:var(--brass-ink,#111);font-weight:800;cursor:pointer}
.rf-out{font-size:13.5px;line-height:1.55;color:var(--muted);overflow-wrap:anywhere}
.rf-out b{color:var(--fg)}
.rf-rows{display:grid;gap:26px;padding-top:6px;padding-bottom:10px}
.rf-rows h2{font:600 26px/1.2 var(--display,Georgia,serif);margin:0 0 12px}
.rf-sc{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}
.rf-sc::-webkit-scrollbar{display:none}
.rf-mini{flex:0 0 132px;text-align:left;padding:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface);color:var(--fg);cursor:pointer;font:inherit}
.rf-mini img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover}
.rf-mini span{display:block;padding:7px 9px 0;font-size:12px;line-height:1.35;height:2.9em;overflow:hidden}
.rf-mini b{display:block;padding:4px 9px 9px;font-size:13px}`;
  document.head.appendChild(css);

  /* ---------- wishlist ---------- */
  const has = id => wish.indexOf(id) > -1;
  function paintHearts() {
    document.querySelectorAll("[data-wish]").forEach(b => b.setAttribute("aria-pressed", has(b.dataset.wish)));
    document.querySelectorAll(".rf-save").forEach(b => { b.textContent = has(b.dataset.wish) ? "♥ Saved" : "♡ Save"; });
  }
  function toggleWish(id) {
    const on = !has(id);
    wish = on ? [id].concat(wish).slice(0, 30) : wish.filter(x => x !== id);
    store.set("rf-wish", wish); paintHearts(); drawRows(); document.dispatchEvent(new Event("rf-wish")); say(on ? "Saved to your wishlist" : "Removed from wishlist");
  }
  window.rfWish = {
    get: () => wish.slice(),
    remove: id => { wish = wish.filter(x => x !== id); store.set("rf-wish", wish); paintHearts(); drawRows(); document.dispatchEvent(new Event("rf-wish")); }
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-wish]"); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); toggleWish(b.dataset.wish);
  }, true);

  const grid = document.getElementById("productGrid");
  function decorateCards() {
    if (!grid) return;
    grid.querySelectorAll(".card").forEach(c => {
      if (c.querySelector(".rf-heart")) return;
      const a = c.querySelector("[data-add]"), art = c.querySelector(".art"); if (!a || !art) return;
      const id = a.dataset.add, h = document.createElement("button");
      h.type = "button"; h.className = "rf-heart"; h.dataset.wish = id; h.setAttribute("aria-label", "Save to wishlist"); h.textContent = "♥";
      h.setAttribute("aria-pressed", has(id)); art.appendChild(h);
    });
    grid.querySelectorAll('[aria-label="Pichli photo"]').forEach(x => x.setAttribute("aria-label", "Previous photo"));
    grid.querySelectorAll('[aria-label="Agli photo"]').forEach(x => x.setAttribute("aria-label", "Next photo"));
  }
  if (grid) { new MutationObserver(decorateCards).observe(grid, { childList: true }); decorateCards(); }

  /* ---------- rows: saved + recently viewed ---------- */
  const shop = document.getElementById("shop"), rows = document.createElement("section");
  rows.className = "wrap rf-rows"; rows.hidden = true;
  if (shop && shop.parentNode) shop.parentNode.insertBefore(rows, shop.nextSibling);
  const rowHtml = (title, ids) => {
    const ps = ids.map(byId).filter(Boolean).slice(0, 10); if (!ps.length) return "";
    return `<div><h2>${title}</h2><div class="rf-sc">${ps.map(p => { const u = (typeof imgs === "function" ? imgs(p)[0] : "") || ""; return `<button class="rf-mini" type="button" data-zoom="${esc(p.id)}" data-i="0">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ""}<span>${esc(p.name)}</span><b>${pcard(p)}</b></button>`; }).join("")}</div></div>`;
  };
  function drawRows() {
    if (typeof products === "undefined" || !products.length) return;
    const h = rowHtml("Saved for later", wish) + rowHtml("Recently viewed", recent.filter(x => !has(x)));
    rows.innerHTML = h; rows.hidden = !h;
  }

  /* ---------- product page add-ons ---------- */
  const pp = document.querySelector(".pp");
  const addDays = n => { const d = new Date(); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) k++; } return d; };
  const fmt = d => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const LET = ["S", "M", "L", "XL", "XXL"];

  function sizeBox(p) {
    const letters = (p.sizes || []).some(s => LET.indexOf(s) > -1), men = p.category === "Men";
    const loose = /oversiz|baggy|relaxed|wide-leg|drop-shoulder/i.test(p.name + " " + (p.desc || ""));
    const d = document.createElement("details"); d.className = "rf-sh";
    d.innerHTML = letters
      ? `<summary>Find my size</summary><div><div class="rf-line"><input data-r="h" inputmode="numeric" maxlength="3" placeholder="Height (cm)" aria-label="Height in cm"><input data-r="w" inputmode="numeric" maxlength="3" placeholder="Weight (kg)" aria-label="Weight in kg"></div><button class="rf-pick" type="button" data-r="go">Suggest my size</button><p class="rf-out" aria-live="polite"></p></div>`
      : `<summary>Find my size</summary><div><div class="rf-line"><input data-r="c" inputmode="numeric" maxlength="2" placeholder="Your waist (inches)" aria-label="Waist in inches"><button type="button" data-r="go">Check</button></div><p class="rf-out" aria-live="polite"></p></div>`;
    const out = d.querySelector(".rf-out");
    const pickBtn = s => {
      const b = pp.querySelector('[data-pp="size"][data-s="' + s + '"]'); if (!b) return "";
      return ` <button class="rf-pick" type="button" data-r="pick" data-s="${esc(s)}">Select size ${esc(s)}</button>`;
    };
    d.addEventListener("click", e => {
      const b = e.target.closest("[data-r]"); if (!b) return;
      if (b.dataset.r === "pick") { const t = pp.querySelector('[data-pp="size"][data-s="' + b.dataset.s + '"]'); if (t) t.click(); return; }
      if (b.dataset.r !== "go") return;
      let s = "", note = "";
      if (letters) {
        const h = +d.querySelector('[data-r="h"]').value, w = +d.querySelector('[data-r="w"]').value;
        if (h < 120 || h > 220 || w < 30 || w > 150) { out.textContent = "Please enter your height (120 to 220 cm) and weight (30 to 150 kg)."; return; }
        const cut = men ? [57, 67, 77, 87] : [50, 58, 66, 75]; let i = cut.findIndex(x => w <= x); if (i < 0) i = 4;
        if (men && h >= 180) i = Math.min(4, i + 1);
        const avail = p.sizes.filter(x => LET.indexOf(x) > -1).map(x => LET.indexOf(x));
        let best = avail[0]; avail.forEach(a => { if (Math.abs(a - i) < Math.abs(best - i)) best = a; });
        s = LET[best]; note = best !== i ? " (closest available to " + LET[i] + ")" : "";
        out.innerHTML = "We suggest <b>" + esc(s) + "</b>" + esc(note) + ". This is an estimate from height and weight." + (loose ? " This style is made to fit loose. Go one size down for a closer fit." : "") + pickBtn(s);
      } else {
        const c = +d.querySelector('[data-r="c"]').value;
        if (c < 24 || c > 50) { out.textContent = "Please enter your waist in inches (24 to 50)."; return; }
        const nums = p.sizes.map(Number).filter(Boolean).sort((a, b) => a - b), fit = nums.find(n => n >= c);
        if (!fit) { out.textContent = "Your waist is larger than our biggest size. Message us on WhatsApp and we will help."; return; }
        s = String(fit); out.innerHTML = "Choose waist size <b>" + esc(s) + "</b>. Measure around your waist where you wear the pants." + pickBtn(s);
      }
    });
    return d;
  }
  function pinBox() {
    const d = document.createElement("div"); d.className = "rf-box";
    d.innerHTML = `<b>Check delivery date</b><div class="rf-line"><input inputmode="numeric" maxlength="6" placeholder="Enter 6-digit pincode" aria-label="Pincode"><button type="button">Check</button></div><p class="rf-out" aria-live="polite"></p>`;
    const inp = d.querySelector("input"), out = d.querySelector(".rf-out");
    const run = () => {
      const v = inp.value.trim();
      if (!/^[1-9][0-9]{5}$/.test(v)) { out.textContent = "Please enter a valid 6-digit pincode."; return; }
      store.set("rf-pin", v);
      out.innerHTML = "Delivery to <b>" + esc(v) + "</b>: estimated <b>" + fmt(addDays(4)) + " to " + fmt(addDays(7)) + "</b>. A small delivery charge applies below the free-delivery limit. Cash on delivery needs a " + inr(S.codAdvance) + " advance.";
    };
    d.querySelector("button").addEventListener("click", run);
    inp.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
    const saved = store.get("rf-pin", ""); if (/^[1-9][0-9]{5}$/.test(saved)) { inp.value = saved; run(); }
    return d;
  }
  function enhance() {
    if (!pp || pp.hidden) return;
    const info = pp.querySelector(".pp-info"), nm = pp.querySelector(".pp-name");
    if (!info || !nm || info.querySelector(".rf-act")) return;
    const p = byName(nm.textContent); if (!p) return;
    const act = document.createElement("div"); act.className = "rf-act";
    act.innerHTML = `<button type="button" class="rf-save" data-wish="${esc(p.id)}"></button><button type="button" class="rf-share">Share on WhatsApp</button>`;
    act.querySelector(".rf-share").addEventListener("click", () => {
      const t = p.name + " at Roydax Collection, from " + inr(pmin(p)) + ": " + location.origin + location.pathname + "?p=" + encodeURIComponent(p.id);
      window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
    });
    const price = info.querySelector(".pp-price"); info.insertBefore(act, price ? price.nextSibling : info.children[3]);
    const guide = info.querySelector(".pp-guide");
    if (guide) { info.insertBefore(sizeBox(p), guide); guide.parentNode.insertBefore(pinBox(), guide.nextSibling); }
    paintHearts();
    recent = [p.id].concat(recent.filter(x => x !== p.id)).slice(0, 10); store.set("rf-recent", recent);
  }
  if (pp) new MutationObserver(() => { enhance(); if (pp.hidden) drawRows(); }).observe(pp, { childList: true, attributes: true, attributeFilter: ["hidden"] });

  fetch("settings.json", { cache: "no-store" }).then(r => r.json()).then(j => { if (+j.codAdvance >= 0) S.codAdvance = +j.codAdvance; }).catch(() => {});
  let n = 0; const t = setInterval(() => { if (typeof products !== "undefined" && products.length) { clearInterval(t); drawRows(); decorateCards(); } else if (++n > 80) clearInterval(t); }, 250);
})();
