/* Roydax Collection help chat: instant answers from store policies, hands off to the owner on WhatsApp. No server, no AI service. */
(function () {
  if (window.__rfc) return; window.__rfc = 1;
  const WA = "919251073424", HOURS = "Monday to Saturday, 10 AM to 6 PM";
  let S = { codFee: 15, freeAbove: 699, codAdvance: 20 };
  const inr = n => "₹" + Number(n).toLocaleString("en-IN");
  const css = document.createElement("style");
  css.textContent = `
.rfc-b{position:fixed;right:max(14px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:90;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border:0;border-radius:999px;background:var(--brass);color:var(--brass-ink,#111);font:800 14px var(--body,system-ui,sans-serif);box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer}
.rfc-b svg{width:20px;height:20px}
.rfc-up .rfc-b{bottom:var(--rfc-lift,86px);width:46px;min-height:46px;padding:0;gap:0;justify-content:center;font-size:0}
.rfc-p{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:90;width:min(370px,calc(100vw - 24px));height:min(540px,72vh);display:flex;flex-direction:column;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.45);overflow:hidden;font:14px/1.5 var(--body,system-ui,sans-serif)}
.rfc-up .rfc-p{bottom:calc(146px + env(safe-area-inset-bottom,0px));height:min(480px,62vh)}
.rfc-p[hidden]{display:none}
.rfc-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-bottom:1px solid var(--line);background:var(--surface)}
.rfc-h b{font-size:15px}.rfc-h small{display:block;color:var(--muted);font-size:11.5px}
.rfc-h button{min-width:36px;min-height:36px;border:1px solid var(--line);border-radius:50%;background:transparent;color:var(--fg);font-size:18px;line-height:1}
.rfc-m{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}
.rfc-r{max-width:88%;padding:9px 12px;border-radius:14px;white-space:pre-line;overflow-wrap:anywhere}
.rfc-r.bot{align-self:flex-start;background:var(--surface);border:1px solid var(--line)}
.rfc-r.me{align-self:flex-end;background:var(--brass);color:var(--brass-ink,#111);font-weight:600}
.rfc-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.rfc-a a,.rfc-q button{min-height:36px;display:inline-flex;align-items:center;padding:0 13px;border:1px solid var(--brass);border-radius:999px;background:transparent;color:var(--brass);font:700 12.5px var(--body,system-ui,sans-serif);text-decoration:none;cursor:pointer}
.rfc-a a.wa{background:var(--brass);color:var(--brass-ink,#111)}
.rfc-q{display:flex;gap:6px;overflow-x:auto;padding:0 12px 8px;scrollbar-width:none}
.rfc-q::-webkit-scrollbar{display:none}.rfc-q button{flex:0 0 auto}
.rfc-f{display:flex;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}
.rfc-f input{flex:1;min-width:0;min-height:42px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--fg);font-size:16px}
.rfc-f button{min-height:42px;padding:0 16px;border:0;border-radius:10px;background:var(--brass);color:var(--brass-ink,#111);font-weight:800}`;
  document.head.appendChild(css);

  const root = document.createElement("div");
  root.innerHTML = `<button class="rfc-b" type="button" aria-expanded="false" aria-controls="rfcP"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>Help</button>
<section class="rfc-p" id="rfcP" role="dialog" aria-label="Roydax Collection help" hidden>
<div class="rfc-h"><div><b>Roydax Collection Help</b><small>Instant answers · Owner on WhatsApp</small></div><button type="button" aria-label="Close help">×</button></div>
<div class="rfc-m" aria-live="polite"></div>
<div class="rfc-q"></div>
<form class="rfc-f"><input type="text" maxlength="200" placeholder="Type your question..." aria-label="Your question" autocomplete="off"><button type="submit">Send</button></form></section>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s), box = $(".rfc-m"), panel = $("#rfcP"), btn = $(".rfc-b"), inp = $(".rfc-f input");

  const waLink = t => "https://wa.me/" + WA + "?text=" + encodeURIComponent("Hi Roydax Collection, " + (t || "I need help.") + " (" + location.href.split("#")[0] + ")");
  const OWNER = t => ({ label: "Chat with owner on WhatsApp", href: waLink(t), wa: 1 });
  const TRACK = { label: "Track order", href: "track.html" };
  const fee = () => "A " + inr(S.codFee) + " delivery charge applies below " + inr(S.freeAbove) + " on every order (online payment or Cash on delivery), and delivery is free above that.";

  const R = [
    [/damag|defect|wrong (size|product|item|colo)|galat|kharab|broken|torn|fata|not received|nahi (mila|aaya)|fraud|cheat|scam|complain|missing/, q => ({
          t: "Sorry about that! Please send your Order ID with photos and an unboxing video to the owner on WhatsApp. Report damaged, defective or wrong products within 48 hours of delivery, and an unboxing video is compulsory.", a: [OWNER(q)] })],
    [/cancel|change (my )?(address|number|size)|address change|bulk|wholesale/, q => ({ t: "The owner handles this one personally. Please message on WhatsApp with your Order ID.", a: [OWNER(q)] })],
    [/track|order status|my order|mera order|kahan|kaha |where is/, () => ({ t: "To track your order, enter your Order ID and the last 4 digits of your phone number on the Track order page.", a: [TRACK] })],
    [/\bcod\b|cash on|advance|pay on delivery|delivery (par|pe) pay/, () => ({ t: "Cash on delivery is available. Pay a " + inr(S.codAdvance) + " advance online to confirm your order. It is deducted from your total, so you pay the rest on delivery.\n" + fee() })],
    [/(delivery|shipping|courier) (charge|fee|cost|free)|free delivery|charges?\b/, () => ({ t: fee() })],
      [/deliver|ship|dispatch|days|kitne din|kab|how long|when|time/, () => ({ t: "Orders are dispatched in 1 to 2 business days and delivered in 4 to 7 business days across India. Tracking details are shared by SMS, WhatsApp or email once your order ships.", a: [TRACK] })],
    [/return|exchange|refund|wapas|replace/, () => ({ t: "Report a damaged, defective or wrong product within 48 hours of delivery with your Order ID and an unboxing video (compulsory). Without the video we cannot accept a return. Items must be unused with tags. Refunds take about 7 to 10 days after we receive and inspect the return.", a: [{ label: "Read full policy", href: "policies.html#returns" }] })],
    [/pay|upi|card|gpay|phonepe|paytm|online|paisa|paise/, () => ({ t: "You can pay online with UPI and trusted payment apps at checkout, or choose Cash on delivery with a " + inr(S.codAdvance) + " advance." })],
    [/size|chest|waist|fit|length|chart|oversize|\bxl\b|xxl/, () => ({ t: "Every product page has a Size guide under Choose size. Oversized and relaxed styles fit looser. Between two sizes? Pick the larger one." })],
    [/price|cost|rate|discount|offer|kitne ka|kimat|mrp|coupon/, () => ({ t: "The price and available sizes are shown on every product page." })],
    [/owner|human|person|call|phone|number|whatsapp|talk|baat|contact|support|help me|agent/, () => ({ t: "You can reach the owner on WhatsApp +91 92510 73424, " + HOURS + ".", a: [OWNER()] })],
    [/thank|shukriya|dhanyawad/, () => ({ t: "You're welcome! Happy shopping at Roydax Collection." })],
    [/^(hi+|hello|hey|hlo|namaste|hii+)\b/, () => ({ t: "Hi! Ask me about delivery, Cash on delivery, returns, sizes or order tracking." })]
  ];
  let miss = 0;
  function answer(q) {
    const s = q.toLowerCase();
    for (const [re, f] of R) if (re.test(s)) { miss = 0; return f(q); }
    if (++miss < 2) return { t: "Sorry, I did not get that. Try asking about delivery, Cash on delivery, returns, sizes, payment or order tracking, or use the buttons below." };
    return { t: "I could not find an answer to that. The owner can help you personally on WhatsApp, " + HOURS + ".", a: [OWNER(q)] };
  }
  function say(who, t, a) {
    const d = document.createElement("div"); d.className = "rfc-r " + who; d.textContent = t;
    if (a && a.length) {
      const w = document.createElement("div"); w.className = "rfc-a";
      a.forEach(x => { const l = document.createElement("a"); l.href = x.href; l.textContent = x.label; if (x.wa) l.className = "wa"; if (/^https?:/.test(x.href)) { l.target = "_blank"; l.rel = "noopener"; } w.appendChild(l); });
      d.appendChild(w);
    }
    box.appendChild(d); box.scrollTop = box.scrollHeight;
  }
  function ask(q) {
    q = String(q || "").trim(); if (!q) return;
    say("me", q); const r = answer(q);
    setTimeout(() => say("bot", r.t, r.a), 300);
  }
  const QUICK = ["Delivery time", "Cash on delivery", "Return and exchange", "Size help", "Track order", "Talk to owner"];
  $(".rfc-q").innerHTML = QUICK.map(x => `<button type="button">${x}</button>`).join("");
  $(".rfc-q").addEventListener("click", e => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
  $(".rfc-f").addEventListener("submit", e => { e.preventDefault(); ask(inp.value); inp.value = ""; });
  function toggle(on) {
    panel.hidden = !on; btn.setAttribute("aria-expanded", on);
    if (on && !box.children.length) say("bot", "Hi! I'm the Roydax Collection helper. Ask me about delivery, Cash on delivery, returns, sizes or order tracking.");
  }
  btn.addEventListener("click", () => toggle(panel.hidden));
  $(".rfc-h button").addEventListener("click", () => { toggle(false); btn.focus(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) toggle(false); });

  // Lift the button above the product page's Add to bag bar.
  const lift = () => { const bar = document.querySelector(".pp:not([hidden]) .pp-bar"); root.style.setProperty("--rfc-lift", bar ? (bar.offsetHeight + 12) + "px" : "86px"); root.classList.toggle("rfc-up", !!bar); };
  new MutationObserver(lift).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("resize", lift); lift();

  fetch("settings.json", { cache: "no-store" }).then(r => r.json()).then(j => {
    if (+j.codFee >= 0) S.codFee = +j.codFee; if (+j.freeAbove > 0) S.freeAbove = +j.freeAbove; if (+j.codAdvance >= 0) S.codAdvance = +j.codAdvance;
  }).catch(() => {});
})();
