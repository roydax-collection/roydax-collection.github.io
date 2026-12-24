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
                                                                               const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
                                                                                async function vapidKeys(env) { let v = await env.RF.get("vapid", "json"); if (v) return v; const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]); v = { pub: b64u(await crypto.subtle.exportKey("raw", Reflect.get(kp, "publicKey"))), jwk: await crypto.subtle.exportKey("jwk", Reflect.get(kp, "privateKey")) }; await env.RF.put("vapid", JSON.stringify(v)); return v; }
                                                                                 async function pushOne(v, endpoint) { const h = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))); const c = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE }))); const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]); const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(h + "." + c)); return fetch(endpoint, { method: "POST", headers: { Authorization: "vapid t=" + h + "." + c + "." + b64u(sig) + ", k=" + v.pub, TTL: "86400", Urgency: "high" } }); }
                                                                                 async function pushPing(env, req) { const b = await req.json().catch(() => null), id = String(b && b.id || ""); if (!/^[a-z0-9]{10,32}$/.test(id)) return out({ error: "bad" }, 400); if (await limited(env, "pg:" + ipOf(req), 60, 3600)) return out({ ok: true }); const k = "dv:" + id, now = Date.now(), old = (await env.RF.getWithMetadata(k)).metadata; if (old && now - old.l < 432e5) return out({ ok: true }); await env.RF.put(k, "1", { metadata: { f: old ? old.f : now, l: now } }); return out({ ok: true }); }
                                                                                 async function devStats(env) { const l = await env.RF.list({ prefix: "dv:", limit: 1000 }), now = Date.now(); let week = 0, month = 0; for (const k of l.keys) { const m = k.metadata || {}; if (now - m.l < 6048e5) week++; if (now - m.l < 2592e6) month++; } return out({ total: l.keys.length, more: !l.list_complete, week, month }); }
                                                                                 async function pushPublic(env, req, path) { if (path === "/push/key") return out({ key: (await vapidKeys(env)).pub }); if (path === "/push/latest") return out((await env.RF.get("push:latest", "json")) || { title: "ROYDAX COLLECTION", body: "See what is new.", url: "./" }); if (path === "/push/sub" && req.method === "POST") { if (await limited(env, "ps:" + ipOf(req), 20, 3600)) return out({ error: "Slow down" }, 429); const s = await req.json().catch(() => null); let host = ""; try { host = new URL(s.endpoint).hostname; } catch (e) {} if (!/(^|\.)(googleapis\.com|mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(host) || s.endpoint.length > 700) return out({ error: "bad" }, 400); await env.RF.put("ps:" + hex(await crypto.subtle.digest("SHA-256", enc.encode(s.endpoint))).slice(0, 32), s.endpoint); return out({ ok: true }); } return out({ error: "Not found" }, 404); }
                                                                                 async function pushAdmin(env, req) { const b = await req.json().catch(() => ({})); if (b.mode === "count") { const l = await env.RF.list({ prefix: "ps:", limit: 1000 }); return out({ count: l.keys.length, more: !l.list_complete }); } const title = String(b.title || "").trim().slice(0, 60), body = String(b.body || "").trim().slice(0, 140), url = String(b.url || "./").slice(0, 200); if (!title || !body) return out({ error: "Title aur message dono likho." }, 400); if (!b.cursor) await env.RF.put("push:latest", JSON.stringify({ title, body, url, t: Date.now() })); const v = await vapidKeys(env), l = await env.RF.list({ prefix: "ps:", limit: 30, cursor: b.cursor || undefined }); let sent = 0, removed = 0; const fails = []; await Promise.all(l.keys.map(async k => { try { const ep = await env.RF.get(k.name); const r = await pushOne(v, ep); if (r.status === 404 || r.status === 410) { await env.RF.delete(k.name); removed++; } else if (r.ok) sent++; else fails.push(r.status + " " + (await r.text().catch(() => "")).slice(0, 90)); } catch (e) { fails.push("E " + String(e && e.message || e).slice(0, 90)); } })); return out({ sent, removed, fails: fails.slice(0, 2), cursor: l.list_complete ? "" : l.cursor }); }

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
                                                                                                                                                            const cfg = await getCfg(env), o = await getOrder(env, String(b.razorpay_order_id || ""));
                                                                              if (!cfg.keySecret || !o) return out({ ok: false }, 400);
                                                                              const sig = await hmac(cfg.keySecret, o.id + "|" + b.razorpay_payment_id);
                                                                              if (!same(sig, b.razorpay_signature)) return out({ ok: false }, 400);
                                                                              if (o.status === "created" || o.status === "cancelled") {
                                                                              if (!(await paidOk(cfg, o, String(b.razorpay_payment_id)).catch(() => false))) return out({ ok: false }, 400);
                                                                              await markPaid(env, o, b.razorpay_payment_id);
                                                                              }
                                                                              return out({ ok: true, ref: o.ref });
                                                                              }

                                                                              async function webhook(env, req) {
                                                                              const cfg = await getCfg(env), raw = await req.text();
                                                                              if (!cfg.webhookSecret || !same(await hmac(cfg.webhookSecret, raw), req.headers.get("x-razorpay-signature"))) return out({ ok: false }, 400);
                                                                              let ev; try { ev = JSON.parse(raw); } catch (e) { return out({ ok: false }, 400); }
                                                                              const pay = ev.payload && ev.payload.payment && ev.payload.payment.entity;
                                                                              if (pay && (ev.event === "payment.captured" || ev.event === "order.paid")) {
                                                                              const o = await getOrder(env, pay.order_id);
                                                                              if (o && pay.amount === o.amount) await markPaid(env, o, pay.id);
                                                                              }
                                                                              return out({ ok: true });
                                                                              }

                                                                              // Customer tracking: needs the order number (RFxxxxx) AND the last 4 digits of the phone. Shows no address or full phone.
                                                                              async function track(env, b, ip) {
                                                                              if (await limited(env, "t:" + ip, 30, 3600)) return out({ error: "Bahut zyada koshish. Thodi der baad dekho." }, 429);
                                                                              const ref = String(b.id || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12), l4 = String(b.last4 || "").replace(/\D/g, "");
                                                                              const bad = out({ error: "Order nahi mila. Order ID aur phone ke aakhri 4 digit check karo." }, 404);
                                                                              if (ref.length < 4 || l4.length !== 4) return bad;
                                                                              let o = null, oid = await env.RF.get("x:" + ref);
                                                                              if (oid) o = await getOrder(env, oid);
                                                                              if (!o) {
                                                                              const l = await env.RF.list({ prefix: "i:", limit: 60 });
                                                                              for (const k of l.keys) { const c = await getOrder(env, k.name.split(":")[2]); if (c && String(c.ref || "").toUpperCase() === ref) { o = c; if (c.status !== "created") await env.RF.put("x:" + ref, c.id); break; } }
                                                                              }
                                                                              if (!o || !same(String(o.cust.phone).slice(-4), l4)) return bad;
                                                                              return out({ ok: true, name: String(o.cust.name).split(" ")[0], status: o.status, cod: o.type === "cod", due: o.due || 0, createdAt: o.createdAt, times: o.times || {}, paidAt: o.paidAt || "", track: o.track || null, lines: (o.lines || []).map(x => ({ name: x.name, size: x.size, qty: x.qty })) });
                                                                              }

                                                                              async function admin(env, req, path) {
                                                                              const ip = ipOf(req);
                                                                              if (await limited(env, "f:" + ip, 5, 900, false)) return out({ error: "Bahut galat koshish. 15 minute baad dobara try karo." }, 429);
                                                                              if (!env.ADMIN_PASSWORD || !same(req.headers.get("x-admin-password"), env.ADMIN_PASSWORD)) {
                                                                              await limited(env, "f:" + ip, 5, 900);
                                                                              return out({ error: "Password galat hai." }, 401);
                                                                              }
                                                                              const cfg = await getCfg(env);
                                                                              if (path === "/admin/devices") return await devStats(env);
                                                                              if (path === "/admin/push" && req.method === "POST") return await pushAdmin(env, req);
                                                                              if (path === "/admin/state") return out({ keyId: cfg.keyId || "", hasSecret: !!cfg.keySecret, hasWebhook: !!cfg.webhookSecret });
                                                                              if (path === "/admin/tg-test" && req.method === "POST") { try { const r = await tgSend(env, "Test: Roydax order alert chalu hai."); return r.ok ? out({ ok: true }) : out({ error: r.why }, 400); } catch (e) { return out({ error: "Telegram error: " + String((e && e.message) || e).slice(0, 120) }, 400); } }
                                                                              if (path === "/admin/keys" && req.method === "POST") {
                                                                              const b = await readJson(req, 2000);
                                                                              if (!b) return out({ error: "Data sahi nahi hai." }, 400);
                                                                              if (b.keyId && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(b.keyId)) return out({ error: "Key ID rzp_test_ ya rzp_live_ se shuru honi chahiye." }, 400);
                                                                              const fine = v => v == null || v === "" || (typeof v === "string" && v.length <= 200);
                                                                              if (!fine(b.keySecret) || !fine(b.webhookSecret)) return out({ error: "Key sahi nahi hai." }, 400);
                                                                              const next = { keyId: b.keyId || cfg.keyId, keySecret: b.keySecret || cfg.keySecret, webhookSecret: b.webhookSecret || cfg.webhookSecret };
                                                                              await env.RF.put("cfg", JSON.stringify(next));
                                                                              return out({ ok: true, keyId: next.keyId || "" });
                                                                              }
                                                                              if (path === "/admin/orders") {
                                                                              const cursor = new URL(req.url).searchParams.get("cursor") || undefined;
                                                                              if (!cursor && !(await env.RF.get("m1"))) {            // one-time: give older orders a list entry
                                                                              const old = (await env.RF.list({ prefix: "o:", limit: 40 })).keys;
                                                                              for (const k of old) { const o = await env.RF.get(k.name, "json"); if (o && !o.ix) await putOrder(env, o); }
                                                                              await env.RF.put("m1", "1");
                                                                              }
                                                                              const l = await env.RF.list({ prefix: "i:", limit: 30, cursor });
                                                                              const all = (await Promise.all(l.keys.map(k => getOrder(env, k.name.split(":")[2])))).filter(Boolean);
                                                                             if (!cursor) { const have = new Set(all.map(x => x.id)); const ks = (await env.RF.list({ prefix: "o:", limit: 100 })).keys; for (const k of ks) { if (have.has(k.name.slice(2))) continue; const x = await env.RF.get(k.name, "json"); if (x) all.push(x); } all.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))); }
                                                                              return out({ orders: all, cursor: l.list_complete ? "" : l.cursor });
                                                                              }
                                                                              if (path === "/admin/sync" && req.method === "POST") {   // asks Razorpay about unpaid orders and fixes missed ones
                                                                              if (!cfg.keyId || !cfg.keySecret) return out({ error: "Pehle Razorpay keys save karo." }, 400);
                                                                              const l = await env.RF.list({ prefix: "i:", limit: 40 });
                                                                              const all = (await Promise.all(l.keys.map(k => getOrder(env, k.name.split(":")[2])))).filter(o => o && (o.status === "created" || o.status === "cancelled")).slice(0, 15);
                                                                              let fixed = 0;
                                                                              for (const o of all) {
                                                                              const r = await fetch("https://api.razorpay.com/v1/orders/" + encodeURIComponent(o.id) + "/payments", { headers: { authorization: auth(cfg) } });
                                                                              const j = await r.json().catch(() => ({}));
                                                                              const p = (j.items || []).find(x => x.status === "captured" && x.amount === o.amount);
                                                                              if (p) { await markPaid(env, o, p.id); fixed++; }
                                                                              }
                                                                              return out({ ok: true, checked: all.length, fixed });
                                                                              }
                                                                              if (path === "/admin/status" && req.method === "POST") {
                                                                              const b = await readJson(req, 2000), o = b && await getOrder(env, String(b.id || ""));
                                                                              const RANK = { paid: 1, packed: 2, dispatched: 3, delivered: 4 };
                                                                              if (!o || !["packed", "dispatched", "delivered", "cancelled"].includes(b.status)) return out({ error: "Nahi mila." }, 404);
                                                                              if (b.status !== "cancelled" && (!RANK[o.status] || RANK[b.status] < RANK[o.status])) return out({ error: "Ye order abhi is status par nahi ja sakta." }, 400);
                                                                              if (b.track && typeof b.track === "object") {
                                                                              const t = s => String(s || "").trim().slice(0, 60), url = String(b.track.url || "").trim();
                                                                              if (url && (!/^https:\/\/[^\s<>"']{4,280}$/.test(url))) return out({ error: "Tracking link https:// se shuru hona chahiye." }, 400);
                                                                              o.track = { courier: t(b.track.courier), no: t(b.track.no), url };
                                                                              }
                                                                              const now = new Date().toISOString(); o.times = o.times || {};
                                                                              if (b.status !== "cancelled" && !o.times[b.status]) o.times[b.status] = now;
                                                                              o.status = b.status; await putOrder(env, o); return out({ ok: true });
                                                                              }
                                                                              if (path === "/admin/delete" && req.method === "POST") {   // remove an order from the list (only finished or unpaid ones)
                                                                              const b = await readJson(req, 1000), o = b && await getOrder(env, String(b.id || ""));
                                                                              if (!o) return out({ error: "Nahi mila." }, 404);
                                                                              
                                                                              if (!["created", "cancelled", "delivered"].includes(o.status)) return out({ error: "Pehle Delivered mark karo, tab hatao." }, 400);
                                                                              if (o.status !== "delivered" && cfg.keyId && cfg.keySecret) {   // never delete an order that was actually paid
                                                                              const r = await fetch("https://api.razorpay.com/v1/orders/" + encodeURIComponent(o.id) + "/payments", { headers: { authorization: auth(cfg) } }).catch(() => null);
                                                                              const j = r && r.ok ? await r.json().catch(() => null) : null;
                                                                              if (!j) return out({ error: "Razorpay se check nahi ho paya. Thodi der baad try karo." }, 502);
                                                                              const p = (j.items || []).find(x => x.status === "captured" && x.amount === o.amount);
                                                                              if (p) { await markPaid(env, o, p.id); return out({ error: "Is order ka payment mil chuka hai, isliye Paid kar diya. Hatao nahi." }, 409); }
                                                                              }
                                                                              await env.RF.delete("o:" + o.id); if (o.ix) await env.RF.delete(o.ix); if (o.ref) await env.RF.delete("x:" + o.ref.toUpperCase());
                                                                              return out({ ok: true });
                                                                              }
                                                                              if (path === "/admin/coupons") {
                                                                              const l = await env.RF.list({ prefix: "cp:", limit: 100 });
                                                                              const all = (await Promise.all(l.keys.map(k => env.RF.get(k.name, "json")))).filter(Boolean);
                                                                              return out({ coupons: all });
                                                                              }
                                                                              if (path === "/admin/coupon" && req.method === "POST") {
                                                                              const b = await readJson(req, 1500);
                                                                              if (!b) return out({ error: "Data sahi nahi hai." }, 400);
                                                                              const code = normCode(b.code), num = (v, lo, hi) => { const n = Math.round(Number(v) || 0); return n >= lo && n <= hi ? n : null; };
                                                                              if (code.length < 3) return out({ error: "Code kam se kam 3 akshar/ank ka rakho (sirf A-Z aur 0-9)." }, 400);
                                                                              const type = b.type === "percent" ? "percent" : "flat";
                                                                              const value = num(b.value, 1, type === "percent" ? 90 : 5000), min = num(b.min, 0, 100000), maxOff = num(b.maxOff, 0, 100000), maxUses = num(b.maxUses, 0, 1000000);
                                                                              if (value == null) return out({ error: type === "percent" ? "Percent 1 se 90 ke beech rakho." : "Flat rupaye 1 se 5000 ke beech rakho." }, 400);
                                                                              if (min == null || maxOff == null || maxUses == null) return out({ error: "Min order, max off ya uses ka number sahi nahi hai." }, 400);
                                                                              const expires = String(b.expires || "").trim();
                                                                              if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return out({ error: "Date YYYY-MM-DD jaisi rakho." }, 400);
                                                                              const old = await getCoupon(env, code);
                                                                              const cp = { code, type, value, min, maxOff, expires, maxUses, for: ["web", "express"].includes(b.for) ? b.for : "both", active: b.active !== false, used: old ? old.used || 0 : 0 };
                                                                              await env.RF.put("cp:" + code, JSON.stringify(cp));
                                                                              return out({ ok: true, coupon: cp });
                                                                              }
                                                                              if (path === "/admin/coupon-delete" && req.method === "POST") {
                                                                              const b = await readJson(req, 500), code = b && normCode(b.code);
                                                                              if (!code || !(await getCoupon(env, code))) return out({ error: "Nahi mila." }, 404);
                                                                              await env.RF.delete("cp:" + code);
                                                                              return out({ ok: true });
                                                                              }
                                                                              return out({ error: "Nahi mila." }, 404);
                                                                              }

                                                                              // ===== Roydax Express: orders for the Express shop (own catalog: express/catalog.json) =====
                                                                              // mode "online" = customer pays now. mode "qr" = customer pays by UPI when the rider arrives, using the pay link. Both are paid through Razorpay.
                                                                              async function createXOrder(env, body, ip) {
                                                                              if (await limited(env, "xo:" + ip, 12, 3600)) return out({ error: "Bahut zyada koshish ho gayi. Thodi der baad try karo." }, 429);
                                                                              const cfg = await getCfg(env);
                                                                              if (!cfg.keyId || !cfg.keySecret) return out({ error: "Payment abhi set nahi hai." }, 503);
                                                                              const c = body.cust || {};
                                                                              const name = String(c.name || "").trim(), phone = String(c.phone || ""), addr = String(c.addr || "").trim(), pin = String(c.pin || "").replace(/\D/g, "");
                                                                              if (name.length < 2 || name.length > 80 || !/^[6-9]\d{9}$/.test(phone) || addr.length < 10 || addr.length > 300 || pin.length !== 6) return out({ error: "Name, phone ya address sahi nahi hai." }, 400);
                                                                              const items = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
                                                                              if (!items.length) return out({ error: "Bag khali hai." }, 400);
                                                                              const r = await siteGet("express/catalog.json", { cf: { cacheTtl: 5 } });
                                                                              if (!r.ok) return out({ error: "Shop ka data nahi mila." }, 502);
                                                                              const cat = await r.json().catch(() => ({}));
                                                                              if (cat.closed === true) return out({ error: "Shop abhi band hai." }, 400);
                                                                              const list = Array.isArray(cat.products) ? cat.products : [];
                                                                              let subtotal = 0, delivery = 0; const lines = [], want = {};
                                                                              for (const it of items) {
                                                                              const p = list.find(x => x.id === it.id), qty = Math.floor(Number(it.qty));
                                                                              if (!p || p.active === false || p.soldOut === true || !(qty >= 1 && qty <= 20) || !(p.sizes || []).includes(it.size)) return out({ error: "Ek kapda ab available nahi hai. Bag dobara dekho." }, 400);
                                                                              want[p.id] = (want[p.id] || 0) + qty;
                                                                              if (p.qty != null && want[p.id] > Number(p.qty)) return out({ error: "Ek kapde ka stock kam hai. Bag dobara dekho." }, 400);
                                                                              const up = Math.round(Number(p.price));
                                                                              if (!(up > 0)) return out({ error: "Amount sahi nahi hai." }, 400);
                                                                              subtotal += up * qty; delivery = Math.max(delivery, Math.max(0, Math.round(Number(p.del) || 0)));
                                                                              lines.push({ name: p.name, size: it.size, qty, price: up });
                                                                              }
                                                                              const gross = subtotal; let off = 0, couponCode = "";
                                                                              if (body.coupon) { const cc = await checkCoupon(env, body.coupon, gross, phone, "express"); if (cc.err) return out({ error: cc.err }, 400); off = cc.off; couponCode = cc.code; subtotal = gross - off; }
                                                                              const total = subtotal + delivery, mode = body.mode === "qr" ? "qr" : "online";
                                                                              const ref = String(body.ref || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
                                                                              const rz = await fetch("https://api.razorpay.com/v1/orders", {
                                                                              method: "POST",
                                                                              headers: { "content-type": "application/json", authorization: auth(cfg) },
                                                                              body: JSON.stringify({ amount: total * 100, currency: "INR", receipt: ref || undefined, notes: { ref, name, phone, type: "express-" + mode, coupon: couponCode } })
                                                                              });
                                                                              const j = await rz.json().catch(() => ({}));
                                                                              if (!rz.ok || !j.id) return out({ error: "Razorpay ne order nahi banaya. Keys check karo." }, 502);
                                                                              await putOrder(env, { id: j.id, ref, type: "online", express: true, payLater: mode === "qr", advance: 0, due: 0, lines, subtotal, gross, coupon: couponCode, discount: off, delivery, amount: total * 100, cust: { name, phone, addr: "[EXPRESS " + pin + "] " + addr }, status: "created", createdAt: new Date().toISOString() });
                                                                              return out({ key: cfg.keyId, orderId: j.id, amount: total * 100, ref, subtotal, delivery, discount: off });
                                                                              }

                                                                              // Pay page: needs order number AND last 4 digits of the phone. Gives what is needed to open Razorpay, or says it is already paid.
                                                                              async function xpay(env, b, ip) {
                                                                              if (await limited(env, "xp:" + ip, 60, 3600)) return out({ error: "Bahut zyada koshish. Thodi der baad dekho." }, 429);
                                                                              const ref = String(b.id || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12), l4 = String(b.last4 || "").replace(/\D/g, "");
                                                                              const bad = out({ error: "Order nahi mila." }, 404);
                                                                              if (ref.length < 4 || l4.length !== 4) return bad;
                                                                              const oid = await env.RF.get("x:" + ref), o = oid && await getOrder(env, oid);
                                                                              if (!o || !o.express || !same(String(o.cust.phone).slice(-4), l4)) return bad;
                                                                              const base = { ok: true, status: o.status, amount: o.amount, delivery: o.delivery || 0, subtotal: o.subtotal || 0, name: String(o.cust.name).split(" ")[0], lines: (o.lines || []).map(x => ({ name: x.name, size: x.size, qty: x.qty, price: x.price })) };
                                                                              if (o.status === "created") { const cfg = await getCfg(env); return out({ ...base, key: cfg.keyId, orderId: o.id }); }
                                                                              return out(base);
                                                                              }

                                                                              const core = {
                                                                              async fetch(req, env) {
                                                                                                                                                            const path = new URL(req.url).pathname;
                                                                              if (req.method === "OPTIONS") return req.headers.get("origin") === ORIGIN ? new Response(null, { status: 204, headers: cors }) : new Response(null, { status: 403 });
                                                                              try {
                                                                              if (path === "/order" && req.method === "POST") {
                                                                              const b = await readJson(req, 8000);
                                                                              return b ? await createOrder(env, b, ipOf(req)) : out({ error: "Request sahi nahi hai." }, 400);
                                                                              }
                                                                              if (path === "/verify" && req.method === "POST") {
                                                                              const b = await readJson(req, 2000);
                                                                              return b ? await verify(env, b) : out({ ok: false }, 400);
                                                                              }
                                                                              if (path === "/track" && req.method === "POST") {
                                                                              const b = await readJson(req, 1000);
                                                                              return b ? await track(env, b, ipOf(req)) : out({ error: "Request sahi nahi hai." }, 400);
                                                                              }
                                                                              if (path === "/coupon" && req.method === "POST") {
                                                                              const b = await readJson(req, 4000);
                                                                              return b ? await couponCheck(env, b, ipOf(req)) : out({ error: "Request sahi nahi hai." }, 400);
                                                                              }
                                                                              if (path === "/xorder" && req.method === "POST") {
                                                                              const b = await readJson(req, 8000);
                                                                              return b ? await createXOrder(env, b, ipOf(req)) : out({ error: "Request sahi nahi hai." }, 400);
                                                                              }
                                                                              if (path === "/xpay" && req.method === "POST") {
                                                                              const b = await readJson(req, 1000);
                                                                              return b ? await xpay(env, b, ipOf(req)) : out({ error: "Request sahi nahi hai." }, 400);
                                                                              }
                                                                              if (path === "/webhook" && req.method === "POST") return await webhook(env, req);
                                                                              if (path === "/push/ping" && req.method === "POST") return await pushPing(env, req);
                                                                              if (path.startsWith("/push/")) return await pushPublic(env, req, path);
                                                                              if (path.startsWith("/admin/")) return await admin(env, req, path);
                                                                              return out({ ok: true, name: "rudra-fashion-pay" });
                                                                              } catch (e) { return out({ error: "Server error" }, 500); }
                                                                              }
                                                                              };

                                                                              // Wrapper: answer CORS for whichever allowed site is calling (old or new link).
                                                                              export default {
                                                                                async fetch(req, env) {
                                                                                    const o = req.headers.get("origin");
                                                                                        const ok = ORIGINS.includes(o);
                                                                                            if (req.method === "OPTIONS") return ok ? new Response(null, { status: 204, headers: { ...cors, "access-control-allow-origin": o } }) : new Response(null, { status: 403 });
                                                                                                const res = await core.fetch(req, env);
                                                                                                    if (!ok) return res;
                                                                                                        const h = new Headers(res.headers);
                                                                                                            h.set("access-control-allow-origin", o);
                                                                                                                return new Response(res.body, { status: res.status, headers: h });
                                                                                                                  }
                                                                                                                  };
