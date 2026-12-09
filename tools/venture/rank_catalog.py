# Shelf order for brialendowment.org/venture (4 Dec 2026).
# The page sorts by "rank" (high first), in every category view too. This script sets that rank for every item
# from a few signals, so the best looking and best paying products sit on top:
#   1. photo: real product photo from the store (AliExpress item photo, later Amazon PA-API) > open licence photo
#      or illustration > sketch plate only
#   2. brand: big, well known brand > verified official store brand > no brand
#   3. commission: estimated affiliate rate by store and category (Amazon US Associates table, AliExpress Portals)
#   4. popularity: orders (AliExpress) or reviews (Amazon), log scale
#   5. link: direct product page > search page
# Editor's picks (once rank 80 and above, now the flag "pick") keep the gold star and get a small bonus, but they no
# longer outrank products with a real store photo. Our own BE books are placed above everything by the page.
# Usage: python3 rank_catalog.py site/venture-catalog.json   (the two generators also call apply() when they write)
import json, math, re, sys

BIG = {b.lower() for b in """Apple Samsung Sony Bose JBL Logitech Logitech-G Microsoft Dell HP Lenovo ASUS Acer MSI LG Canon
GoPro DJI Insta360 Garmin Anker Soundcore Kindle Casio Texas-Instruments Fluke Klein-Tools DEWALT Bosch Makita Milwaukee
Stanley Mitutoyo Shure Rode Sennheiser Audio-Technica Corsair Razer SteelSeries HyperX Kingston Crucial SanDisk WD Seagate
Samsonite Osprey Moleskine Pilot Staedtler Faber-Castell Sharpie Post-it TP-Link Netgear Belkin Epson Brother Knipex Wera
Leatherman Marshall Jabra Philips UGREEN Baseus Edifier Xiaomi OnePlus ZHIYUN Keychron Elgato BenQ ViewSonic Arduino
Raspberry-Pi Black+Decker Dremel JanSport Herschel Pentel Zebra-Pen uni-ball Prismacolor Ticonderoga iQOO vivo OPPO realme
Motorola Hisense Netac Tapo ASRock Gree Krisbow Deli Polytron Sharp Panasonic Advan Infinix Tecno TCL""".split()}
BIG = {b.replace("-", " ") for b in BIG}

# Estimated commission in percent. Amazon US: Computers 2.5, tools and home improvement 3, books 4.5, all other 4.
AMAZON_RATE = {"Computers & devices": 2.5, "Construction & site": 3.0, "Electrical & electronics": 3.0,
               "Engineering lab": 3.0, "Books": 4.5}
ALIEXPRESS_RATE = 3.0   # Portals shows 3.0% on most brand store items; raise per item when a better rate is known


def store_of(it):
    l = it.get("link", "")
    if it.get("source") == "aliexpress" or "aliexpress" in l: return "aliexpress"
    if it.get("source") == "shopee" or "shopee." in l: return "shopee"
    if it.get("source") == "tokopedia" or "tokopedia." in l or "tiktok.com" in l: return "tokopedia"
    if it.get("source") == "ebay" or "ebay." in l: return "ebay"
    if "amazon." in l: return "amazon"
    return "other"


VERIFIED_PREFIX = ("vc-ao-", "vc-ab-", "vc-am-", "vc-sp-", "vc-tt-")   # official brand stores checked under Standar Mall Ori


def quality(it):
    # 2: complete listing with a clear photo of the product itself, a brand and a direct product link
    # 1: has a photo (category illustration counts) and a product link; 0: the rest
    ph = it.get("photo") or {}
    clear = bool(ph) and not ph.get("type")
    direct = any(x in it.get("link", "") for x in ("/dp/", "s.click", "/item/", "s.shopee", "/product/", "/itm/"))
    if clear and (it.get("brand") or it.get("store")) and direct: return 2
    if ph and direct: return 1
    return 0


def score(it):
    st = store_of(it)
    ph = it.get("photo") or {}
    if ph.get("source") in ("aliexpress", "amazon", "shopee", "tokopedia", "ebay"): s = 34          # real store photo through the API
    elif ph: s = 16                                                   # open licence photo or illustration
    else: s = 0                                                       # sketch plate
    b = (it.get("brand") or "").lower()
    if b in BIG: s += 14
    elif b: s += 8
    elif it.get("store"): s += 6
    rate = it.get("rate")
    if rate is None: rate = ALIEXPRESS_RATE if st == "aliexpress" else 4.0 if st == "shopee" else AMAZON_RATE.get(it.get("category"), 4.0)
    s += min(10, round(rate * 2))
    pop = it.get("pop")
    if pop is None: pop = max(0, (it.get("rank") or 0) - 20) * 800      # older lists only kept a rank
    s += min(15, round(math.log10(pop + 1) * 3)) if pop else 0
    if it.get("pick"): s += 6
    link = it.get("link", "")
    s += 4 if any(x in link for x in ("/dp/", "s.click", "/item/", "s.shopee", "/product/", "/itm/")) else 0
    return max(1, min(79, s))


def apply(cat):
    items = cat["items"] if isinstance(cat, dict) else cat
    for it in items:
        if isinstance(it.get("rank"), (int, float)) and it["rank"] >= 80 and not it.get("pop"): it["pick"] = True
        it["rank"] = score(it)
        it["platform"] = store_of(it)
        it["q"] = quality(it)
        if it["id"].startswith(VERIFIED_PREFIX): it["verified"] = True
    # Same rank: mix brands so one store does not fill a whole screen (round robin, best sellers first).
    from collections import defaultdict, OrderedDict
    bands = defaultdict(list)
    for it in items: bands[it["rank"]].append(it)
    out = []
    for r in sorted(bands, reverse=True):
        groups = OrderedDict()
        for it in sorted(bands[r], key=lambda x: -(x.get("pop") or 0)):
            groups.setdefault((x := it.get("brand") or it.get("store") or it["id"][:5]), []).append(it)
        lists = list(groups.values())
        while lists:
            out += [l.pop(0) for l in lists]
            lists = [l for l in lists if l]
    items[:] = out
    return cat


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    import collections
    print(len(d["items"]), sorted(collections.Counter(i["rank"] // 10 * 10 for i in d["items"]).items()))
