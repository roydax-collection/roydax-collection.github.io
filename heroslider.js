/* ROYDAX - home banner slider (2 photos). Files: 1000085553.webp, hero-main.jpg. If anything fails, the normal hero stays. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var css = document.createElement("style");
  css.textContent =
    "main{overflow-x:clip}" +
    ".hs{position:relative;background:#f0eee8;display:flex;justify-content:center}" +
    ".hs-wrap{position:relative;width:100%;max-width:640px}" +
    ".hs-sl{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#e9e5db}" +
    ".hs-sl img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .7s}" +
    ".hs-sl img.on{opacity:1}" +
    ".hs-dots{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;gap:6px}" +
    ".hs-dots i{width:7px;height:7px;border-radius:50%;background:rgba(10,10,10,.35);cursor:pointer}" +
    ".hs-dots i.on{background:#0a0a0a}" +
    ".hs-row{display:flex;justify-content:center;padding:10px 16px 22px}" +
    ".hs-ban{display:block;position:relative;width:100%;aspect-ratio:814/174;overflow:hidden;border-radius:4px}" +
    ".hs-ban img{position:absolute;width:132.68%;left:-16.34%;top:-105.75%;max-width:none;height:auto}" +
    ".hs-btn{min-height:48px;padding:0 24px;border-radius:999px;border:1px solid #0a0a0a;background:#0a0a0a;color:#fff;font:700 15px var(--body,sans-serif);display:inline-flex;align-items:center;text-decoration:none}";
  document.head.appendChild(css);
  var box = document.createElement("section");
  box.className = "hs"; box.setAttribute("aria-label", "Featured collection");
  var w = document.createElement("div"); w.className = "hs-wrap";
  var sl = document.createElement("div"); sl.className = "hs-sl";
  var dots = document.createElement("div"); dots.className = "hs-dots";
  var big = "1000085553.webp";
  var list = [
    { src: "https://wsrv.nl/?url=roydax-collection.github.io/" + big + "&w=1200&q=80&output=jpg", back: big, alt: "ROYDAX: build a world people remember" },
    { src: "hero-main.jpg?v=2", alt: "ROYDAX winter collection: hoodies, sweatshirts and jackets" }
  ];
  var slides = [], cur = 0, timer;
  function show(n) {
    if (!slides.length) return;
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.im.className = i === cur ? "on" : ""; s.dot.className = i === cur ? "on" : ""; });
  }
  function auto() { clearInterval(timer); if (slides.length > 1) timer = setInterval(function () { show(cur + 1); }, 4500); }
  list.forEach(function (it) {
    var im = new Image(); im.alt = it.alt; im.decoding = "async";
    var tries = 0;
    var dot = document.createElement("i");
    var s = { im: im, dot: dot };
    im.onerror = function () {
      tries++;
      if (tries === 1 && it.back) { im.src = it.back; return; }
      var k = slides.indexOf(s); if (k < 0) return;
      slides.splice(k, 1); im.remove(); dot.remove();
      if (!slides.length) { box.remove(); hero.style.display = ""; return; }
      show(0); auto();
    };
    dot.onclick = function () { show(slides.indexOf(s)); auto(); };
    im.src = it.src;
    slides.push(s); sl.appendChild(im); dots.appendChild(dot);
  });
  var x0 = null;
  sl.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  sl.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var d = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(d) > 40) { show(cur + (d < 0 ? 1 : -1)); auto(); }
  }, { passive: true });
  sl.appendChild(dots);
  var row = document.createElement("div"); row.className = "hs-row";
  var a = document.createElement("a"); a.className = "hs-btn"; a.href = "#shop"; a.textContent = "Shop the collection";
  var bn = new Image(); bn.alt = "Think like a lawyer, execute like a mafia, fight like a warrior, rule like a gangster."; bn.decoding = "async";
  bn.onload = function () { a.className = "hs-ban"; a.setAttribute("aria-label", "Shop the collection"); a.textContent = ""; a.appendChild(bn); };
  bn.src = "1000085572.jpg";
  row.appendChild(a); w.appendChild(sl); w.appendChild(row); box.appendChild(w);
  hero.parentNode.insertBefore(box, hero);
  hero.style.display = "none";
  show(0); auto();
  var arches = document.getElementById("arches");
  if (arches) { var aw = document.createElement("div"); aw.className = "wrap"; aw.style.paddingTop = "28px"; aw.appendChild(arches); box.parentNode.insertBefore(aw, hero); }
})();
