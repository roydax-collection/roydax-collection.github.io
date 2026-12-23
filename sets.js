/* ROYDAX - "Complete the look" sets. Sets come from sets.json (items = product ids, off = rupees off per set). Needs app.js. */
(function () {
  "use strict";
  var S = null;
  function valid(s) {
    return Array.isArray(s.items) && s.items.length > 1 && s.items.every(function (id) { var p = products.find(function (x) { return x.id === id; }); return p && !p.soldOut; });
  }
  // Discount for the bag: each complete set in the bag gets "off" rupees off. The server uses the same rule.
  window.setOff = function () {
    if (!S) return 0;
    var c = {}, t = 0;
    state.cart.forEach(function (i) { c[i.id] = (c[i.id] || 0) + i.qty; });
    S.sets.forEach(function (s) {
      var n = Math.min.apply(null, s.items.map(function (id) { return c[id] || 0; }));
      if (n > 0) { t += S.off * n; s.items.forEach(function (id) { c[id] -= n; }); }
    });
    return t;
  };
  var css = document.createElement("style");
  css.textContent =
    ".sets{margin:26px 0 8px}.sets h2{font-size:clamp(22px,5vw,30px);margin:0 0 4px}.sets .sub{margin:0 0 14px;opacity:.75;font-size:14px}" +
    ".sets-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 10px;scrollbar-width:none}.sets-row::-webkit-scrollbar{display:none}" +
    ".sset{flex:0 0 min(300px,82vw);width:min(300px,82vw);min-width:0;overflow:hidden;box-sizing:border-box;scroll-snap-align:start;border:1px solid rgba(127,127,127,.35);border-radius:16px;padding:12px;background:rgba(127,127,127,.07)}" +
    ".sset .who{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:var(--brass,#a07a2b);color:var(--brass-ink,#111)}" +
    ".sset h3{margin:8px 0 10px;font-size:16px}" +
    ".sset .ph{display:flex;gap:6px;margin-bottom:10px}.sset .ph{min-width:0}.sset .ph img{flex:1 1 0;width:0;min-width:0;max-width:none;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:10px;background:#ddd}" +
    ".sset .it{display:flex;align-items:center;gap:8px;font-size:13px;margin:6px 0}.sset .it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".sset select{font:inherit;font-size:13px;padding:4px 6px;border-radius:8px;border:1px solid rgba(127,127,127,.5);background:transparent;color:inherit}" +
    ".sset .pr{margin:10px 0 8px;font-size:20px;font-weight:800}.sset .pr s{font-size:14px;font-weight:500;opacity:.6;margin-left:6px}.sset .pr em{display:block;font-style:normal;font-size:12px;font-weight:600;color:var(--brass,#a07a2b)}" +
    ".sset button{width:100%;min-height:46px;border:0;border-radius:999px;background:var(--brass,#a07a2b);color:var(--brass-ink,#111);font:inherit;font-weight:800;cursor:pointer}";
  document.head.appendChild(css);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function short(n) { n = String(n).split(/\s[|(–—]\s?|\s\(|\s[|]/)[0].replace(/^\d+\.\s*/, "").trim(); return n.length > 34 ? n.slice(0, 32).replace(/\s+\S*$/, "") + "…" : n; }
  function build() {
    var shop = document.getElementById("shop"); if (!shop) return;
    var sets = S.sets.filter(valid); if (!sets.length) return;
    S.sets = sets;
    var sec = document.createElement("section"); sec.className = "wrap sets"; sec.id = "sets"; sec.setAttribute("aria-label", "Complete the look");
    var html = '<h2>Complete the look</h2><p class="sub">Poora set lo, ' + inr(S.off) + ' kam. Pick sizes and add the whole set in one tap.</p><div class="sets-row">';
    sets.forEach(function (s) {
      var ps = s.items.map(function (id) { return products.find(function (x) { return x.id === id; }); });
      html += '<article class="sset" data-set="' + esc(s.id) + '"><span class="who">' + esc(s.who || "") + "</span><h3>" + esc(s.title) + "</h3><div class=\"ph\">" +
        ps.map(function (p) { return '<img src="' + esc((p.images && p.images[0]) || p.img || "") + '" alt="' + esc(short(p.name)) + '" loading="lazy">'; }).join("") + "</div>" +
        ps.map(function (p) { return '<div class="it"><span>' + esc(short(p.name)) + "</span><select data-p=\"" + esc(p.id) + '" aria-label="Size for ' + esc(short(p.name)) + '">' + (p.sizes || []).map(function (z) { return "<option>" + esc(z) + "</option>"; }).join("") + "</select></div>"; }).join("") +
        '<div class="pr" data-pr></div><button type="button" data-add>Poora set bag mein daalo</button></article>';
    });
    sec.innerHTML = html + "</div>";
    shop.parentNode.insertBefore(sec, shop);
    sec.querySelectorAll(".sset").forEach(price);
    sec.addEventListener("change", function (e) { var a = e.target.closest(".sset"); if (a) price(a); });
    sec.addEventListener("click", function (e) { var b = e.target.closest("[data-add]"); if (b) add(b.closest(".sset")); });
  }
  function picks(a) {
    return Array.prototype.map.call(a.querySelectorAll("select"), function (sel) { return { id: sel.dataset.p, size: sel.value }; });
  }
  function price(a) {
    var tot = 0; picks(a).forEach(function (k) { tot += pz(products.find(function (x) { return x.id === k.id; }), k.size); });
    a.querySelector("[data-pr]").innerHTML = inr(tot - S.off) + "<s>" + inr(tot) + "</s><em>You save " + inr(S.off) + "</em>";
  }
  function add(a) {
    picks(a).forEach(function (k) {
      var hit = state.cart.find(function (i) { return i.id === k.id && i.size === k.size; });
      hit ? hit.qty++ : state.cart.push({ id: k.id, size: k.size, qty: 1 });
    });
    if (typeof saveCart === "function") saveCart();
    renderCart(); toast("Set added to your bag");
    var b = document.getElementById("bagBtn"); if (b) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
  }
  // show the set discount in the bag
  function sync() {
    var f = document.querySelector(".d-foot"), tot = f && f.querySelector(".sum.total"); if (!tot) return;
    var row = document.getElementById("setRow");
    if (!row) { row = document.createElement("div"); row.className = "sum"; row.id = "setRow"; row.innerHTML = "<span>Set discount</span><span></span>"; tot.parentNode.insertBefore(row, tot); }
    var off = setOff(); row.hidden = !off; row.lastChild.textContent = "−" + inr(off);
  }
  var orig = window.renderCart;
  window.renderCart = function () { orig.apply(this, arguments); sync(); };
  fetch("sets.json?v=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
    var off = Math.round(Number(d.off));
    if (!(off > 0 && off <= 500) || !Array.isArray(d.sets)) return;
    S = { off: off, sets: d.sets }; S.sets = S.sets.filter(valid);
    build(); renderCart();
  }).catch(function () {});
})();
