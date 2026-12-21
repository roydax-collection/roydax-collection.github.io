/* Rudra Fashion - home slider hero. Uses your own products (photo, title, text). If anything fails, the normal hero stays. */
(function () {
  "use strict";
  var hero = document.querySelector(".hero");
  if (!hero || typeof products === "undefined") return;
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clean(s) {
    return String(s || "").replace(/[←-⯿\u{1F000}-\u{1FFFF}️‍]/gu, " ").replace(/\s+/g, " ").trim();
  }
  function bigTitle(n) {
    n = n.toLowerCase();
    if (/co-?ord|combo|\bset\b/.test(n)) return "CO-ORD SET";
    if (/tank|crop/.test(n)) return "TANK TOP";
    if (/track|lower|pant|jogger/.test(n)) return "TRACK PANTS";
    if (/\bt[- ]?shirt\b|\btee\b/.test(n)) return "T-SHIRT";
    if (/shirt/.test(n)) return "SHIRT";
    if (/kurti|kurta/.test(n)) return "KURTI";
    return clean(n).split(" ").slice(0, 2).join(" ").toUpperCase();
  }
  function subTitle(n) {
    n = clean(n).replace(/\s*[—–-]\s*rudra fashion.*$/i, "").replace(/^(perfect combo|trending now|chic monochrome combo)\s*:\s*/i, "");
    return n.length > 62 ? n.slice(0, 60).replace(/\s+\S*$/, "") + "…" : n;
  }
  function blurb(d) {
    var lines = String(d || "").split(/\n+/).map(clean).filter(function (x) { return x.length > 25; });
    var t = lines[0] || "";
    return t.length > 130 ? t.slice(0, 128).replace(/\s+\S*$/, "") + "…" : t;
  }
  var tries = 0, iv = setInterval(function () {
    tries++;
    if (typeof products !== "undefined" && products.length) { clearInterval(iv); build(); }
    else if (tries > 40) clearInterval(iv);
  }, 300);

  function build() {
    var list = products.filter(function (p) { return !p.soldOut && imgs(p).length; }).slice(0, 8);
    if (list.length < 2) return;
    var S = list.map(function (p) {
      var im = imgs(p);
      return { id: p.id, img: im[1] || im[0], cat: p.category, price: p.price, big: bigTitle(p.name), sub: subTitle(p.name), txt: blurb(p.desc) };
    });

    var css = document.createElement("style");
    css.textContent =
      "main{overflow-x:clip}" +
      ".hs{position:relative;min-height:600px;height:calc(100svh - 120px);max-height:820px;background:#0f0d0b;color:#f3ece1;overflow:hidden;isolation:isolate}" +
      ".hs-ph{position:absolute;top:0;bottom:0;right:0;width:68%;overflow:hidden;z-index:0}" +
      ".hs-ph:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0f0d0b 0,rgba(15,13,11,0) 30%,rgba(15,13,11,0) 70%,rgba(15,13,11,.4) 100%),linear-gradient(0deg,rgba(15,13,11,.85) 0,rgba(15,13,11,0) 40%)}" +
      ".hs-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 15%;opacity:0;transform:translateX(75%);transition:transform .85s cubic-bezier(.2,.75,.2,1),opacity .6s ease}" +
      ".hs-ph img.on{opacity:1;transform:none}" +
      ".hs-ph img.out{opacity:0;transform:translateY(105%);transition:transform .7s cubic-bezier(.6,0,.8,.4),opacity .7s ease}" +
      ".hs-in{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:0 20px 26px;max-width:1180px;margin:0 auto;pointer-events:none}" +
      ".hs-in>*{pointer-events:auto}.hs-c{animation:hsIn .8s cubic-bezier(.2,.75,.2,1) both}.hs-c.gone{position:absolute;left:20px;right:20px;bottom:26px;animation:hsOut .7s cubic-bezier(.6,0,.8,.4) forwards;pointer-events:none}" +
      "@keyframes hsIn{from{opacity:0;transform:translateX(-70px)}to{opacity:1;transform:none}}" +
      "@keyframes hsOut{to{opacity:0;transform:translateY(120px)}}" +
      ".hs-k{font-size:12px;font-weight:800;letter-spacing:.22em;color:#e6c488;text-transform:uppercase}" +
      ".hs-big{font-family:var(--display,'Cormorant Garamond',serif);font-weight:700;text-transform:uppercase;line-height:.88;letter-spacing:-.01em;font-size:clamp(52px,17vw,140px);margin:6px 0 0;text-shadow:0 2px 24px rgba(0,0,0,.55)}" +
      ".hs-big span{display:block}" +
      ".hs-sub{margin:12px 0 0;font-size:15px;font-weight:700;max-width:30ch}" +
      ".hs-tx{margin:8px 0 0;font-size:13.5px;line-height:1.55;color:#d9d0c1;max-width:34ch}" +
      ".hs-row{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:18px}" +
      ".hs-btn{min-height:46px;padding:0 22px;border-radius:999px;border:1px solid #c9a25f;background:#c9a25f;color:#1a1308;font:700 14px var(--body,sans-serif);cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}" +
      ".hs-btn.g{background:rgba(15,13,11,.5);color:#f3ece1;border-color:rgba(243,236,225,.5)}" +
     ".hs-pr{order:-1;width:100%;font-weight:800;font-size:20px;margin:0 0 2px}" +
      ".hs-th{position:absolute;left:20px;top:56px;z-index:3;width:100px;height:220px}" +
      ".hs-th button{position:absolute;width:64px;height:80px;padding:0;border:0;border-radius:4px;overflow:hidden;background:#222;cursor:pointer}" +
      ".hs-th .p1{left:0;top:0}.hs-th .p2{left:34px;top:92px}" +
      ".hs-th img{width:100%;height:100%;object-fit:cover;filter:grayscale(1);display:block}" +
      ".hs-th .gone{animation:hsOut .6s ease-in forwards;pointer-events:none}.hs-th .new{animation:hsDrop .8s cubic-bezier(.2,.75,.2,1) both}" +
      "@keyframes hsDrop{from{opacity:0;transform:translateY(-60px)}to{opacity:1;transform:none}}" +
      ".hs-no{position:absolute;left:20px;top:20px;z-index:3;font-size:12px;letter-spacing:.2em;font-weight:700}" +
      ".hs-dots{position:absolute;right:12px;top:50%;z-index:3;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px}" +
      ".hs-dots button{width:24px;height:24px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}" +
      ".hs-dots button:before{content:'';width:7px;height:7px;border-radius:50%;background:#f3ece1;opacity:.45}" +
      ".hs-dots button.on:before{opacity:1;background:#e6c488;transform:scale(1.35)}" +
      "@media(prefers-reduced-motion:reduce){.hs-c,.hs-th .new{animation:none}.hs-ph img{transition:none}}" +
      "@media(min-width:820px){.hs-ph{width:50%}.hs-in{padding:0 40px 52px}.hs-c.gone{left:40px}.hs-th{left:40px;top:90px}.hs-th button{width:96px;height:120px}.hs-th .p2{left:52px;top:140px}.hs-no{left:40px;top:40px}.hs-dots{right:28px}.hs-big{font-size:clamp(90px,11vw,170px)}}";
    document.head.appendChild(css);

    var box = document.createElement("section");
    box.className = "hs"; box.setAttribute("aria-roledescription", "carousel"); box.setAttribute("aria-label", "Featured outfits");
    var ph = document.createElement("div"); ph.className = "hs-ph"; ph.setAttribute("aria-hidden", "true");
    var th = document.createElement("div"); th.className = "hs-th";
    var no = document.createElement("div"); no.className = "hs-no";
    var dots = document.createElement("div"); dots.className = "hs-dots";
    var inn = document.createElement("div"); inn.className = "hs-in"; inn.setAttribute("aria-live", "polite");
    var later = [];
    S.forEach(function (s, i) {
      var im = new Image(); im.alt = ""; im.decoding = "async"; if (i === 0) { im.setAttribute("fetchpriority", "high"); im.src = s.img; } else if (i === 1) { im.src = s.img; } else { later.push([im, s.img]); } ph.appendChild(im); s.el = im;
      var d = document.createElement("button"); d.type = "button"; d.setAttribute("aria-label", "Show outfit " + (i + 1)); d.onclick = function () { go(i, true); }; dots.appendChild(d); s.dot = d;
    });
    function loadRest() { setTimeout(function () { later.forEach(function (x) { x[0].src = x[1]; }); later = []; }, 800); }
    if (document.readyState === "complete") loadRest(); else window.addEventListener("load", loadRest);
    box.appendChild(ph); box.appendChild(no); box.appendChild(th); box.appendChild(dots); box.appendChild(inn);
    hero.parentNode.insertBefore(box, hero);
    hero.style.display = "none";
    var archesWrap = document.createElement("div"); archesWrap.className = "wrap"; archesWrap.style.paddingTop = "28px";
    var arches = document.getElementById("arches");
    if (arches) { archesWrap.appendChild(arches); box.parentNode.insertBefore(archesWrap, hero); }

    var cur = -1, timer = null, wa = document.getElementById("heroWa");
    function inr2(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
    function go(i, user) {
      i = (i + S.length) % S.length; if (i === cur) return;
      var prev = cur; cur = i;
      S.forEach(function (s, k) {
        if (k === prev) { s.el.classList.remove("on"); s.el.classList.add("out"); (function (e) { setTimeout(function () { e.classList.remove("out"); }, 750); })(s.el); }
        else if (k !== i) s.el.classList.remove("on");
        s.dot.classList.toggle("on", k === i);
      });
      S[i].el.classList.remove("out"); void S[i].el.offsetWidth; S[i].el.classList.add("on");
      var s = S[i];
      no.textContent = String(i + 1).padStart(2, "0") + " / " + String(S.length).padStart(2, "0");
      var old = inn.querySelector(".hs-c:not(.gone)");
      if (old) { old.classList.add("gone"); setTimeout(function () { old.remove(); }, 750); }
      var c = document.createElement("div"); c.className = "hs-c"; inn.appendChild(c);
      function el(tag, cls, text) { var e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; c.appendChild(e); return e; }
      el("div", "hs-k", (s.cat === "Women" ? "Women" : "Men") + " · New season");
      var bg = el("div", "hs-big"); var sp = document.createElement("span"); sp.textContent = s.big; bg.appendChild(sp);
      el("p", "hs-sub", s.sub);
      if (s.txt) el("p", "hs-tx", s.txt);
      var row = el("div", "hs-row");
      var shop = document.createElement("button"); shop.type = "button"; shop.className = "hs-btn"; shop.textContent = "Shop this";
      shop.onclick = function () { openP(s.id); }; row.appendChild(shop);
      var all = document.createElement("a"); all.className = "hs-btn g"; all.href = "#shop"; all.textContent = "See all";
      all.onclick = function (e) { e.preventDefault(); var t = document.getElementById("shop"); if (t) t.scrollIntoView({ behavior: calm ? "auto" : "smooth" }); }; row.appendChild(all);
      var pr = document.createElement("span"); pr.className = "hs-pr"; pr.textContent = inr2(s.price); row.appendChild(pr);
      /* two small black-white photos on the left = the next outfits */
      Array.prototype.slice.call(th.children).forEach(function (b) { b.classList.add("gone"); setTimeout(function () { b.remove(); }, 650); });
      [1, 2].forEach(function (n) {
        var t = S[(i + n) % S.length], b = document.createElement("button"); b.type = "button"; b.className = "new p" + n;
        b.setAttribute("aria-label", "Next outfit"); var im = new Image(); im.src = t.img; im.alt = ""; b.appendChild(im);
        b.onclick = function () { go((i + n) % S.length, true); }; th.insertBefore(b, null);
      });
      if (user) restart();
    }
    function openP(id) {
      var a = document.querySelector('[data-add="' + id + '"]'), c = a && a.closest(".card"), n = c && c.querySelector(".name");
      if (n) n.click(); else { var t = document.getElementById("shop"); if (t) t.scrollIntoView(); }
    }
            function restart() { clearInterval(timer); if (!calm) timer = setInterval(function () { go(cur + 1); }, 2500); }
    go(0); restart();
    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; clearInterval(timer); }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 != null) { var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) go(cur + (dx < 0 ? 1 : -1)); x0 = null; }
      restart();
    }, { passive: true });
    box.addEventListener("mouseenter", function () { clearInterval(timer); });
    box.addEventListener("mouseleave", restart);
    document.addEventListener("visibilitychange", function () { if (document.hidden) clearInterval(timer); else restart(); });
  }
})();
        
