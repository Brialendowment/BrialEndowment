# eBay (US) products from brand stores verified by Muse (Christa) under Standar Mall Ori v3, eBay adaptation
# (stores_2026-12-06_1348.csv, 22 verified stores, 187 products). Links: eBay Partner Network tracking links,
# campaign "BE Venture" (campid 5339278165), made by Claude on 10 Dec 2026. Photos: the listing's main image on
# eBay's image CDN (og:image of the listing page), read 10 Dec 2026; ended listings are dropped.
# Data: tools/venture/data/ebay_2026-12-06.json. Usage: python3 ebay_items.py site/venture-catalog.json
import json, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shopee_items import ruled, guess
CAMPID = "5339278165"
EB = [  # eBay-specific rules, checked before the shared Shopee rules
    (("power station", "solar generator", "solar panel", "extra battery", "generator", "river 3", "delta"), "Gadgets", "Power & charging", "powerbank"),
    (("headphones", "earbuds"), "Gadgets", "Audio", "earbuds"),
    (("vacuum", "v15", "v8", "v10", "v12", "digital slim"), "Home & appliances", "Cleaning", "outlet"),
    (("airwrap", "styler", "hair dryer", "supersonic", "chopper", "pasta", "stand mixer", "food processor", "blender"), "Home & appliances", "Kitchen & home", "outlet"),
    (("ink cartridge", "toner"), "Computers & devices", "Printers & scanners", "printer"),
    (("gaming laptop", "laptop", "helios", "triton", "nitro slim"), "Computers & devices", "Laptops", "laptop"),
    (("gaming desktop", "legion t7", "nitro 60"), "Computers & devices", "PC parts", "components"),
    (("shoes", "sneaker"), "Travel & study abroad", "Dorm & daily life", "backpack"),
]


def eb_rule(t):
    import re
    t = " " + t.lower() + " "
    for words, cat, sub, sk in EB:
        if any(re.search(r"(?<![a-z0-9])" + re.escape(w) + r"(?![a-z0-9])", t) for w in words): return cat, sub, sk
    return None


def link(pid):
    return (f"https://www.ebay.com/itm/{pid}?mkcid=1&mkrid=711-53200-19255-0&siteid=0&campid={CAMPID}"
            "&customid=venture&toolid=10001&mkevt=1")


def items(existing):
    rows = json.load(open(os.path.join(HERE, "data", "ebay_2026-12-06.json")))
    out = []
    for n, r in enumerate(rows, 1):
        if r.get("ended") or not r.get("img"): continue
        title = r["title"]; nm = (r.get("short_name") or title).strip()
        rr = eb_rule(nm) or eb_rule(title) or ruled(nm) or ruled(title)
        if rr: cat, sub, sk = rr
        else:
            cat = r.get("category") or "Gadgets"
            sub, sk = guess(existing, title + " " + nm, cat)
        if not nm.lower().startswith(r["brand"].lower()): nm = r["brand"] + " " + nm
        if len(nm) > 58: nm = nm[:58].rsplit(" ", 1)[0]
        low = (title + " " + nm + " " + r["store_name"]).lower()
        cert = "certified refurb" in low or "cert refurb" in low or "recertified" in low
        refurb = "refurb" in low
        it = {"id": f"vc-eb-{n:03d}", "category": cat, "sub": sub or "More", "name": nm, "link": link(r["product_id"]),
              "sketch": sk or "box", "source": "ebay", "platform": "ebay", "brand": r["brand"], "store": r["store_name"],
              "verified": True, "region": "US",
              "tagline": "Sold by " + r["store_name"] + " on eBay" + (", certified refurbished." if cert else ", refurbished." if refurb else "."),
              "pop": int((r.get("orders_sold") or "0").replace(",", "") or 0),
              "photo": {"url": r["img"], "source": "ebay"}}
        out.append(it)
    return out


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    keep = [i for i in d["items"] if not i["id"].startswith("vc-eb-")]
    new = items(keep)
    d["items"] = keep + new
    import rank_catalog, type_photos; type_photos.apply(d); rank_catalog.apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(new))
