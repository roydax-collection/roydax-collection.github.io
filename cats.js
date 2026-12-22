/* ROYDAX - photo tiles for clothing types (Hoodie, Sweatshirt, Track pants...). Uses your own product photos. Needs shop.js loaded before it. */
(function () {
  "use strict";
  var bar = document.getElementById("subs");
  if (!bar || typeof renderProducts !== "function" || typeof products === "undefined") return;
  function subOf(p) {
    if (p.sub) return p.sub;
    var n = String(p.name || "").toLowerCase();
    if (/hood/.test(n)) return "Hoodie";
    if (/sweatshirt|sweater|pullover/.test(n)) return "Sweatshirt";
    if (/jacket|bomber|puffer/.test(n)) return "Jacket";
    if (/co-?ord|combo|\bset\b/.test(n)) return "Co-ord set";
    if (/crop/.test(n)) return "Crop top";
    if (/tank/.test(n)) return "Tank top";
    if (/jeans|denim/.test(n)) return "Jeans";
    if (/kurti|kurta/.test(n)) return "Kurti";
    if (/\bt[- ]?shirt\b|\btee\b/.test(n)) return "T-shirt";
    if (/shirt/.test(n)) return "Shirt";
    if (/lower|track|jogger|pant|palazzo/.test(n)) return "Track pants";
    return "Other";
  }
  var css = document.createElement("style");
  css.textContent = ".subs{display:none!important}" +
    ".tiles{display:flex;gap:10px;overflow-x:auto;padding:2px 0 8px;margin:0 0 14px;scrollbar-width:none}.tiles[hidden]{display:none}.tiles::-webkit-scrollbar{display:none}" +
    ".tile{position:relative;flex:0 0 112px;height:148px;border:2px solid transparent;border-radius:14px;overflow:hidden;padding:0;cursor:pointer;background:#e9e4da;font:inherit}" +
    ".tile img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".tile span{position:absolute;left:0;right:0;bottom:0;padding:22px 8px 8px;color:#fff;font-size:13px;font-weight:700;text-align:left;line-height:1.2;background:linear-gradient(to top,rgba(0,0,0,.78),rgba(0,0,0,0))}" +
    ".tile small{display:block;font-weight:500;opacity:.85;font-size:11px;margin-top:2px}" +
    ".tile[aria-pressed=true]{border-color:#a07a2b;box-shadow:0 0 0 2px rgba(160,122,43,.35)}" +
    ".tile.all{background:#a07a2b;display:flex;align-items:center;justify-content:center}.tile.all span{position:static;background:none;padding:0;text-align:center;font-size:15px}";
  document.head.appendChild(css);
  var box = document.createElement("div");
  box.className = "tiles"; box.id = "tiles"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Clothing type");
  bar.insertAdjacentElement("afterend", box);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function photoFor(sub) {
    var best = null;
    for (var i = 0; i < products.length; i++) {
      var p = products[i], im = (p.images && p.images[0]) || p.img;
      if (!im || p.soldOut) continue;
      if (state.cat !== "All" && p.category !== state.cat) continue;
      if (subOf(p) === sub) { best = im; break; }
    }
    return best;
  }
  function draw() {
    var btns = bar.querySelectorAll("[data-sub]");
    box.hidden = bar.hidden || btns.length < 2;
    var html = "";
    Array.prototype.forEach.call(btns, function (b) {
      var s = b.dataset.sub, n = (b.querySelector("small") || {}).textContent || "", on = b.getAttribute("aria-pressed") === "true";
      if (s === "All") { html += '<button class="tile all" type="button" data-t="All" aria-pressed="' + on + '"><span>All<small>' + esc(n) + " items</small></span></button>"; return; }
      var im = photoFor(s);
      html += '<button class="tile" type="button" data-t="' + esc(s) + '" aria-pressed="' + on + '">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy">' : "") + "<span>" + esc(s) + "<small>" + esc(n) + " items</small></span></button>";
    });
    box.innerHTML = html;
  }
  var prev = renderProducts;
  renderProducts = function () { prev(); draw(); };
  box.addEventListener("click", function (e) {
    var t = e.target.closest("[data-t]"); if (!t) return;
    var b = bar.querySelector('[data-sub="' + t.dataset.t + '"]'); if (b) b.click();
  });
  draw();
})();
