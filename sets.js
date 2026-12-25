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
    ".sets{margin:38px auto 12px;position:relative}" +
    ".sets .eb{font-size:11px;font-weight:800;letter-spacing:.3em;text-transform:uppercase;color:var(--brass,#c9a25f);margin:0 0 6px}" +
    ".sets h2{font-family:var(--display,Georgia,serif);font-size:clamp(30px,8vw,44px);line-height:1.05;margin:0 0 6px}.sets h2 em{font-style:italic;color:var(--brass,#c9a25f)}" +
    ".sets .sub{margin:0 0 18px;opacity:.78;font-size:14px;max-width:46ch}" +
    ".sets-row{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 2px 18px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.sets-row::-webkit-scrollbar{display:none}" +
    ".sset{flex:0 0 min(318px,86vw);width:min(318px,86vw);min-width:0;box-sizing:border-box;scroll-snap-align:start;position:relative;border-radius:8px;padding:18px 16px;background:#eadfc8 radial-gradient(rgba(0,0,0,.05) 1px,transparent 1px) 0 0/6px 6px;color:#1b1610;box-shadow:0 14px 30px rgba(0,0,0,.35)}" +
    ".sset .top{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:15px;color:#7a5c22;margin-bottom:2px}" +
    ".sset h3{margin:0 0 14px;font-family:var(--display,Georgia,serif);font-size:27px;line-height:1.05;color:#1b1610}" +
    ".sset .ph{position:relative;height:268px;margin-bottom:6px}" +
    ".sset .pol{position:absolute;background:#fff;padding:7px 7px 30px;box-shadow:0 10px 22px rgba(0,0,0,.32);box-sizing:border-box}.sset .pol img{display:block;width:100%;aspect-ratio:3/4;height:auto;object-fit:cover;max-width:none;background:#ddd}" +
    ".sset .pol span{position:absolute;left:0;right:0;bottom:7px;text-align:center;font-family:Georgia,serif;font-style:italic;font-size:12px;color:#444;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px}" +
    ".sset .pol:before{content:'';position:absolute;left:50%;top:-8px;width:58px;height:18px;margin-left:-29px;background:rgba(214,170,90,.72);transform:rotate(-3deg);z-index:2}" +
    ".sset .tag{position:absolute;right:-6px;top:-8px;z-index:5;width:100px;background:#111;color:#f3ece1;border-radius:8px;padding:22px 8px 10px;text-align:center;transform:rotate(7deg);box-shadow:0 8px 18px rgba(0,0,0,.4)}" +
    ".sset .tag:before{content:'';position:absolute;left:50%;top:7px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#eadfc8}" +
    ".sset .tag b{display:block;font-size:9px;letter-spacing:.2em;color:#c9a25f}.sset .tag i{font-style:normal;font-family:Georgia,serif;font-size:27px;font-weight:700}.sset .tag s{display:block;font-size:12px;opacity:.55}" +
    ".sset .sv{margin:8px 0 10px;font-family:Georgia,serif;font-style:italic;font-size:15px;color:#7a5c22}" +
    ".sset .it{display:flex;align-items:center;gap:8px;font-size:13px;margin:6px 0}.sset .it span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".sset select{font:inherit;font-size:13px;font-weight:700;padding:6px 12px;border-radius:999px;border:1.5px solid #1b1610;background:transparent;color:#1b1610}" +
    ".sset button{width:100%;min-height:50px;margin-top:12px;border:0;border-radius:4px;background:#111;color:#f3ece1;font:inherit;font-size:14px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;transition:transform .15s}.sset button:active{transform:scale(.97)}";
  document.head.appendChild(css);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function short(n) { n = String(n).split(/\s[|(–—]\s?|\s\(|\s[|]/)[0].replace(/^\d+\.\s*/, "").trim(); return n.length > 34 ? n.slice(0, 32).replace(/\s+\S*$/, "") + "…" : n; }
  function build() {
    var shop = document.getElementById("shop"); if (!shop) return;
    var sets = S.sets.filter(valid); if (!sets.length) return;
    S.sets = sets;
    var sec = document.createElement("section"); sec.className = "wrap sets"; sec.id = "sets"; sec.setAttribute("aria-label", "Complete the look");
    var html = '<p class="eb">Styled sets</p><h2>Complete <em>the look</em></h2><p class="sub">Buy the full set and save ' + inr(S.off) + '. Pick your sizes and add everything in one tap.</p><div class="sets-row">';
    sets.forEach(function (s, n) {
      var ps = s.items.map(function (id) { return products.find(function (x) { return x.id === id; }); });
      var cap = String(s.title).split(/\s\+\s/), k = ps.length, w = k > 2 ? 44 : 56;
      html += '<article class="sset" data-set="' + esc(s.id) + '"><div class="top">' + esc(s.who || "") + " \u00B7 Look " + (n < 9 ? "0" : "") + (n + 1) + '</div><h3>' + esc(s.title) + '</h3><div class="ph"><div class="tag" data-pr></div>' +
        ps.map(function (p, i) {
          var left = k > 1 ? i * (100 - w) / (k - 1) : 0, top = i % 2 ? 30 : 4, rot = i % 2 ? 4 : -5;
          return '<div class="pol" style="width:' + w + '%;left:' + left + "%;top:" + top + "px;transform:rotate(" + rot + 'deg);z-index:' + (i + 1) + '"><img src="' + esc((p.images && p.images[0]) || p.img || "") + '" alt="' + esc(short(p.name)) + '" loading="lazy">' + (cap.length === k ? "<span>the " + esc(cap[i].toLowerCase()) + "</span>" : "") + "</div>";
        }).join("") + '</div><div class="sv">wear them together, save ' + inr(S.off) + "</div>" +
        ps.map(function (p) { return '<div class="it"><span>' + esc(short(p.name)) + "</span><select data-p=\"" + esc(p.id) + '" aria-label="Size for ' + esc(short(p.name)) + '">' + (p.sizes || []).map(function (z) { return "<option>" + esc(z) + "</option>"; }).join("") + "</select></div>"; }).join("") +
        '<button type="button" data-add>\uD83D\uDECD\uFE0F Add full set to bag</button></article>';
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
    a.querySelector("[data-pr]").innerHTML = "<b>SET PRICE</b><i>" + inr(tot - S.off) + "</i><s>" + inr(tot) + "</s>";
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
