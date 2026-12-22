/* ROYDAX - one light home banner (single photo, no slider). Photo file: hero-main.jpg. If anything fails, the normal hero stays. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var css = document.createElement("style");
  css.textContent =
    "main{overflow-x:clip}" +
    ".hs{position:relative;background:#f0eee8;display:flex;justify-content:center}" +
    ".hs-wrap{position:relative;width:100%;max-width:640px}" +
    ".hs-wrap img{display:block;width:100%;height:auto}" +
    ".hs-row{display:flex;justify-content:center;padding:6px 20px 26px}" +
    ".hs-btn{min-height:48px;padding:0 24px;border-radius:999px;border:1px solid #0a0a0a;background:#0a0a0a;color:#fff;font:700 15px var(--body,sans-serif);display:inline-flex;align-items:center;text-decoration:none}" +
    ".hs-btn.g{background:rgba(240,238,232,.85);color:#0a0a0a}";
  document.head.appendChild(css);
  var box = document.createElement("section");
  box.className = "hs"; box.setAttribute("aria-label", "Winter collection");
  var w = document.createElement("div"); w.className = "hs-wrap";
  var im = new Image(); im.src = "hero-main.jpg?v=2"; im.width = 1080; im.height = 1350;
  im.alt = "ROYDAX winter collection: hoodies, sweatshirts and jackets"; im.decoding = "async"; im.setAttribute("fetchpriority", "high");
  var row = document.createElement("div"); row.className = "hs-row";
  var a = document.createElement("a"); a.className = "hs-btn"; a.href = "#shop"; a.textContent = "Shop the collection";
  row.appendChild(a); w.appendChild(im); w.appendChild(row); box.appendChild(w);
  im.onerror = function () { box.remove(); hero.style.display = ""; };
  hero.parentNode.insertBefore(box, hero);
  hero.style.display = "none";
  var arches = document.getElementById("arches");
  if (arches) { var aw = document.createElement("div"); aw.className = "wrap"; aw.style.paddingTop = "28px"; aw.appendChild(arches); box.parentNode.insertBefore(aw, hero); }
})();
