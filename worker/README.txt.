// Rudra Fashion payment server (Cloudflare Worker). Needs: KV binding "RF", variable ADMIN_PASSWORD.
const SITE = "https://roydax-collection.github.io/";
const ORIGIN = "https://roydax-collection.github.io";
// TEMPORARY: old + new site both allowed while the site moves to the new link. Remove the old ones after the move.
const SITES = [SITE];
const ORIGINS = [ORIGIN];
const siteGet = async (path, opts) => { for (const base of SITES) { try { const r = await fetch(base + path, opts); if (r.ok) return r; } catch (e) {} } return new Response("", { status: 404 }); };
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hmac(secret, text) {
const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
return hex(await crypto.subtle.sign("HMAC", k, enc.encode(text)));
}
function same(a, b) {
a = String(a || ""); b = String(b || "");
let d = a.length ^ b.length;
for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
return d === 0;
}
const cors = { "access-control-allow-origin": ORIGIN, "access-control-allow-headers": "content-type,x-admin-password", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-max-age": "600", "vary": "origin", "x-content-type-options": "nosniff", "cache-control": "no-store" };
const out = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "content-type": "application/json" } });
const getCfg = async env => (await env.RF.get("cfg", "json")) || {};
const getOrder = (env, id) => env.RF.get("o:" + id, "json");
const ipOf = req => req.headers.get("cf-connecting-ip") || "x";
const auth = cfg => "Basic " + btoa(cfg.keyId + ":" + cfg.keySecret);
const DAY = 86400, UNPAID_TTL = 7 * DAY;

// Orders are stored twice: o:<id> (lookup) and i:<reverse-time>:<id> (newest-first list).
// Unpaid orders expire after 7 days so junk orders can never pile up; paid ones are kept.
async function putOrder(env, o) {
const opt = o.status === "created" ? { expirationTtl: UNPAID_TTL } : undefined;
if (!o.ix) o.ix = "i:" + String(9999999999999 - Date.parse(o.createdAt)).padStart(13, "0") + ":" + o.id;
await env.RF.put("o:" + o.id, JSON.stringify(o), opt);
await env.RF.put(o.ix, "1", opt); 
if (o.ref) await env.RF.put("x:" + o.ref.toUpperCase(), o.id, opt);
}
// Telegram order alert. Needs secret TG_TOKEN. Chat id is found automatically after you press Start on the bot, then remembered in KV.
async function tgChat(env) {
  let id = await env.RF.get("tg:chat");
    if (id) return { id };
      const r = await fetch("https://api.telegram.org/bot" + String(env.TG_TOKEN).trim() + "/getUpdates", { signal: AbortSignal.timeout(4000) });
        const j = await r.json().catch(() => ({}));
          if (!j.ok) return { err: "Telegram: " + (j.description || "token galat hai") };
            const u = (j.result || []).find(x => x.message && x.message.chat && x.message.chat.type === "private");
              if (!u) return { err: "Bot ko koi message nahi mila. Telegram me bot kholo, Start dabao aur hi likho, phir dobara try karo." };
                id = String(u.message.chat.id);
                  await env.RF.put("tg:chat", id);
                    return { id };
                    }
                    async function tgSend(env, text) {
                      if (!env.TG_TOKEN) return { ok: false, why: "TG_TOKEN secret nahi mila." };
                        const c = await tgChat(env);
                          if (!c.id) return { ok: false, why: c.err };
                            const r = await fetch("https://api.telegram.org/bot" + String(env.TG_TOKEN).trim() + "/sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c.id, text: text.slice(0, 3800) }), signal: AbortSignal.timeout(4000) });
                              const j = await r.json().catch(() => ({}));
                                return { ok: r.ok, why: r.ok ? "" : "Telegram: " + (j.description || "message nahi gaya") };
                                }
                                async function tgNotify(env, o) {
                                  if (!env.TG_TOKEN) return;
                                    const rs = n => "\u20b9" + Math.round(Number(n) || 0);
                                      const c = o.cust || {};
                                        const items = (o.lines || []).map(l => "- " + l.name + (l.size ? " (" + l.size + ")" : "") + " x" + (l.qty || 1) + "  " + rs((l.price || 0) * (l.qty || 1))).join("\n");
                                          const pay = o.type === "cod" ? "COD. Advance mila " + rs((o.amount || 0) / 100) + ", baaki " + rs(o.due) + " delivery par lena hai." : "Online paid " + rs((o.amount || 0) / 100) + ".";
                                            const t = "NAYA ORDER " + (o.express ? "(Roydax Express) " : "") + "- " + (o.ref || o.id) + "\n\n" + (c.name || "") + "\nPhone: " + (c.phone || "") + "\n\n" + items + "\n" + (o.coupon ? "Coupon " + o.coupon + " (-" + rs(o.discount) + ")\n" : "") + "\n" + pay + "\n\nPata: " + (c.addr || "");
                                              await tgSend(env, t);
                                              }

                                              async function markPaid(env, o, paymentId) {
                                              if (o.status === "created" || o.status === "cancelled") {
                                              if (o.status === "cancelled") o.wasCancelled = true;
o.status = "paid"; o.paymentId = paymentId; o.paidAt = new Date().toISOString(); await useCoupon(env, o); await putOrder(env, o);  try { await tgNotify(env, o); } catch (e) {}
}
return o;
}

// Asks Razorpay itself whether this payment really is captured, for the right order and amount.
async function paidOk(cfg, o, pid) {
const H = { authorization: auth(cfg), "content-type": "application/json" };
const r = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(pid), { headers: H });
let p = await r.json().catch(() => ({}));
if (!r.ok || p.order_id !== o.id || p.amount !== o.amount) return false;
if (p.status === "authorized") {
const c = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(pid) + "/capture", { method: "POST", headers: H, body: JSON.stringify({ amount: o.amount, currency: "INR" }) });
p = await c.json().catch(() => ({}));
}
return p.status === "captured";
}

// Per-IP counter in KV. Returns true when the limit is already used up.
async function limited(env, key, max, sec, add = true) {
const k = "r:" + key, n = Number(await env.RF.get(k)) || 0;
if (n >= max) return true;
if (add) await env.RF.put(k, String(n + 1), { expirationTtl: Math.max(60, sec) });
return false;
}

async function readJson(req, max) {
if (!(req.headers.get("content-type") || "").includes("application/json")) return null;
const t = await req.text();
if (t.length > max) return null;
try { const j = JSON.parse(t); return j && typeof j === "object" ? j : null; } catch (e) { return null; }
}

// ===== Coupon codes. Stored in KV as cp:<CODE>. Made by the owner in Rudra Admin. One use per phone number; counted when the order is paid. =====
const normCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
const getCoupon = (env, code) => env.RF.get("cp:" + code, "json");
const todayIST = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const rs = n => "\u20b9" + Math.round(n);
// Returns { off, code } or { err }. gross = item total before the coupon. scope = "web" or "express".
async function checkCoupon(env, rawCode, gross, phone, scope) {
  const code = normCode(rawCode);
    if (!code) return { err: "Please enter a coupon code." };
      const cp = await getCoupon(env, code);
        if (!cp || cp.active === false) return { err: "This coupon code is not valid." };
          if (cp.for && cp.for !== "both" && cp.for !== scope) return { err: "This coupon is not valid here." };
            if (cp.expires && cp.expires < todayIST()) return { err: "This coupon has expired." };
              if (cp.maxUses > 0 && (cp.used || 0) >= cp.maxUses) return { err: "This coupon is no longer available." };
                if (cp.min > 0 && gross < cp.min) return { err: "This coupon needs an order of at least " + rs(cp.min) + "." };
                  if (/^[6-9]\d{9}$/.test(String(phone || "")) && await env.RF.get("cu:" + code + ":" + phone)) return { err: "You have already used this coupon." };
                    let off = cp.type === "percent" ? Math.floor(gross * cp.value / 100) : Math.round(cp.value);
                      if (cp.type === "percent" && cp.maxOff > 0) off = Math.min(off, cp.maxOff);
                        off = Math.min(off, gross - 1);
                          if (!(off >= 1)) return { err: "This coupon does not apply to this order." };
                            return { off, code };
                            }
                            async function useCoupon(env, o) {
                              if (!o.coupon || o.couponCounted) return;
                                o.couponCounted = true;
                                  const cp = await getCoupon(env, o.coupon);
                                    if (cp) { cp.used = (cp.used || 0) + 1; await env.RF.put("cp:" + cp.code, JSON.stringify(cp)); }
                                      if (o.cust && o.cust.phone) await env.RF.put("cu:" + o.coupon + ":" + o.cust.phone, "1");
                                      }
                                      // Public: customer taps Apply. Prices the bag on the server, so the discount cannot be faked.
                                      async function couponCheck(env, b, ip) {
                                        if (await limited(env, "cc:" + ip, 40, 3600)) return out({ error: "Too many attempts. Please try again in a little while." }, 429);
                                          const express = b.shop === "express", items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
                                            if (!items.length) return out({ error: "Your bag is empty." }, 400);
                                              const r = await siteGet(express ? "express/catalog.json" : "products.json", { cf: { cacheTtl: 30 } });
                                                if (!r.ok) return out({ error: "Could not check the coupon. Please try again." }, 502);
                                                  const j = await r.json().catch(() => ({})), list = express ? (Array.isArray(j.products) ? j.products : []) : (j.products || []);
                                                    let gross = 0;
                                                      for (const it of items) {
                                                          const p = list.find(x => x.id === it.id), qty = Math.floor(Number(it.qty));
                                                              if (!p || !(qty >= 1 && qty <= 20)) return out({ error: "A product in your bag is no longer available." }, 400);
                                                                  const up = !express && Number(p.sizePrice && p.sizePrice[it.size]) > 0 ? Math.round(Number(p.sizePrice[it.size])) : Math.round(Number(p.price));
                                                                      gross += up * qty;
                                                                        }
                                                                          const c = await checkCoupon(env, b.code, gross, b.phone, express ? "express" : "web");
                                                                            if (c.err) return out({ error: c.err }, 400);
                                                                              return out({ ok: true, code: c.code, off: c.off });
                                                                              }

                                                                              async function createOrder(env, body, ip) {
                                                                             async function setDiscount(env, items, list) { try { const r = await siteGet("sets.json", { cf: { cacheTtl: 30 } }); if (!r.ok) return 0; const d = await r.json(), off = Math.round(Number(d.off)); if (!(off > 0 && off <= 500)) return 0; const c = {}; for (const it of items) c[it.id] = (c[it.id] || 0) + Math.floor(Number(it.qty)); const ok = id => list.some(p => p.id === id && !p.soldOut); let t = 0; for (const s of d.sets || []) { if (!Array.isArray(s.items) || s.items.length < 2 || !s.items.every(ok)) continue; const n = Math.min(...s.items.map(id => c[id] || 0)); if (n > 0) { t += off * n; s.items.forEach(id => { c[id] -= n; }); } } return t; } catch (e) { return 0; } }
                                                                              if (await limited(env, "o:" + ip, 10, 3600)) return out({ error: "Bahut zyada koshish ho gayi. Thodi der baad try karo." }, 429);
                                                                              const cfg = await getCfg(env);
                                                                              if (!cfg.keyId || !cfg.keySecret) return out({ error: "Payment abhi set nahi hai." }, 503);
                                                                              const c = body.cust || {};
                                                                              const name = String(c.name || "").trim(), phone = String(c.phone || ""), addr = String(c.addr || "").trim();
                                                                              if (name.length < 2 || name.length > 80 || !/^[6-9]\d{9}$/.test(phone) || addr.length < 10 || addr.length > 300) return out({ error: "Name, phone ya address sahi nahi hai." }, 400);
                                                                              const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
                                                                              if (!items.length) return out({ error: "Bag khali hai." }, 400);
                                                                              const r = await siteGet("products.json", { cf: { cacheTtl: 30 } });
                                                                              if (!r.ok) return out({ error: "Store ka data nahi mila." }, 502);
                                                                              const list = (await r.json()).products || [];
                                                                              let subtotal = 0; const lines = [];
                                                                              for (const it of items) {
                                                                              const p = list.find(x => x.id === it.id), qty = Math.floor(Number(it.qty));
                                                                              if (!p || p.soldOut || !(qty >= 1 && qty <= 20) || !(p.sizes || []).includes(it.size)) return out({ error: "Ek kapda ab available nahi hai. Bag dobara dekho." }, 400);
                                                                              const up = Number(p.sizePrice && p.sizePrice[it.size]) > 0 ? Math.round(Number(p.sizePrice[it.size])) : Number(p.price);
                                                                              subtotal += up * qty;
                                                                              lines.push({ name: p.name, size: it.size, qty, price: up });
                                                                              }
                                                                              if (!(subtotal > 0)) return out({ error: "Amount sahi nahi hai." }, 400);
                                                                              const gross = subtotal; let off = 0, couponCode = "";
                                                                              if (body.coupon) { const cc = await checkCoupon(env, body.coupon, gross, phone, "web"); if (cc.err) return out({ error: cc.err }, 400); off = cc.off; couponCode = cc.code; subtotal = gross - off; }
                                                                              const so = await setDiscount(env, items, list); if (so > 0) subtotal = Math.max(1, subtotal - so);
                                                                              const cod = body.mode === "cod"; let adv = 0, due = 0;
                                                                              const sr = await siteGet("settings.json", { cf: { cacheTtl: 5 } });
                                                                              const s = sr.ok ? await sr.json().catch(() => ({})) : {};
                                                                              const free = Number(s.freeAbove) >= 0 ? Number(s.freeAbove) : 699;
                                                                              const fee = gross < free ? Math.max(0, Math.round(Number(s.codFee) || 0)) : 0;
                                                                              if (cod) {
                                                                              adv = Math.round(Number(s.codAdvance));
                                                                              if (!(adv >= 1 && adv <= 5000)) return out({ error: "COD advance abhi set nahi hai." }, 400);
                                                                              due = subtotal + fee;
                                                                              }
                                                                              const pay = (cod ? adv : subtotal + fee) * 100;
                                                                              const ref = String(body.ref || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
                                                                              const rz = await fetch("https://api.razorpay.com/v1/orders", {
                                                                              method: "POST",
                                                                              headers: { "content-type": "application/json", authorization: "Basic " + btoa(cfg.keyId + ":" + cfg.keySecret) },
                                                                              body: JSON.stringify({ amount: pay, currency: "INR", receipt: ref || undefined, notes: { ref, name, phone, type: cod ? "cod" : "online", coupon: couponCode } })
                                                                              });
                                                                              const j = await rz.json().catch(() => ({}));
                                                                              if (!rz.ok || !j.id) return out({ error: "Razorpay ne order nahi banaya. Keys check karo." }, 502);
                                                                              await putOrder(env, { id: j.id, ref, type: cod ? "cod" : "online", advance: adv, due, delivery: fee, setOff: so ,lines, subtotal, gross, coupon: couponCode, discount: off, amount: pay, cust: { name, phone, addr }, status: "created", createdAt: new Date().toISOString() });
                                                                              return out({ key: cfg.keyId, orderId: j.id, amount: pay, discount: off });
                                                                              }

                                                                              async function verify(env, b) {
                                                                              const cfg = await getCfg(env), o = a
