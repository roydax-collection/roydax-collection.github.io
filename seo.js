/* Roydax Collection: SEO data for Google (business + products). Safe: only adds hidden JSON-LD. */
(function () {
  var BASE = "https://roydax-collection.github.io/";
  function put(id, obj) {
    try {
      var old = document.getElementById(id);
      if (old) old.remove();
      var s = document.createElement("script");
      s.type = "application/ld+json"; s.id = id;
      s.textContent = JSON.stringify(obj).replace(/</g, "\\u003c");
      document.head.appendChild(s);
    } catch (e) {}
  }
  put("ld-biz", {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    "name": "Roydax Collection",
    "url": BASE,
    "image": BASE + "og2.jpg",
      "description": "Men and women clothing at honest prices. Free delivery above Rs 699, cash on delivery, easy damage claims.",
    "telephone": "+919251073424",
    "priceRange": "₹₹",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Phagi",
      "streetAddress": "Sirsya Road",
      "addressRegion": "Rajasthan",
      "postalCode": "303005",
      "addressCountry": "IN"
    },
    "areaServed": "IN",
    "sameAs": ["https://www.instagram.com/roydax.collection.in/"]
  });
  function abs(u) { return /^https?:/.test(u) ? u : BASE + String(u).replace(/^\//, ""); }
  function build() {
    var list = (typeof products !== "undefined" && products) || [];
    if (!list.length) return false;
    var items = [];
    list.slice(0, 40).forEach(function (p, i) {
      var price = Number(p.price) || 0;
      if (p.sizePrice) {
        var v = Object.keys(p.sizePrice).map(function (k) { return Number(p.sizePrice[k]); }).filter(function (n) { return n > 0; });
        if (v.length) price = Math.min.apply(null, v.concat([price || 1e9]));
      }
      if (!(price > 0)) return;
      var im = (p.images && p.images.length ? p.images : (p.img ? [p.img] : [])).slice(0, 4).map(abs);
      items.push({
        "@type": "ListItem", "position": i + 1,
        "item": {
          "@type": "Product",
          "name": String(p.name || "").slice(0, 150),
          "image": im,
          "description": String(p.desc || p.name || "").slice(0, 300),
          "category": p.category === "Women" ? "Women's Clothing" : "Men's Clothing",
          "brand": { "@type": "Brand", "name": "Roydax Collection" },
          "offers": {
            "@type": "Offer", "url": BASE, "priceCurrency": "INR", "price": String(price),
            "availability": p.soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
            "itemCondition": "https://schema.org/NewCondition",
            "shippingDetails": { "@type": "OfferShippingDetails", "shippingDestination": { "@type": "DefinedRegion", "addressCountry": "IN" } }
          }
        }
      });
    });
    if (!items.length) return false;
    put("ld-products", { "@context": "https://schema.org", "@type": "ItemList", "itemListElement": items });
    return true;
  }
  var n = 0, t = setInterval(function () { if (build() || ++n > 40) clearInterval(t); }, 500);
})();
