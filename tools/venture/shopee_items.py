# Shopee Indonesia products from brand stores verified by Muse (Christa) under Standar Mall Ori (live check 6 Dec 2026,
# stores_2026-12-06_2012.csv, 153 verified). Product list: affiliate_links_2026-12-05.csv + products_full_2026-12-05_0402.csv.
# Links: Shopee Affiliate custom links (s.shopee.co.id), made by Claude in the Affiliate dashboard on 9 Dec 2026.
# Photos: the product's main image on Shopee's CDN, as the Affiliate programme's product display uses.
# Data: tools/venture/data/shopee_2026-12-09.json. Usage: python3 shopee_items.py site/venture-catalog.json
import json, re, sys, os, collections

HERE = os.path.dirname(os.path.abspath(__file__))
KEYS = ["power bank", "charger", "cable", "hub", "adapter", "earbuds", "tws", "headphone", "headset", "speaker", "soundbar",
        "mouse", "keyboard", "ssd", "flash", "memory card", "microsd", "hdd", "hard disk", "router", "wifi", "mesh", "camera",
        "cctv", "webcam", "microphone", "mic", "light", "lamp", "ring light", "tripod", "gimbal", "monitor", "laptop",
        "notebook", "printer", "ink", "tablet", "phone", "smartphone", "smartwatch", "watch", "bag", "backpack", "suitcase",
        "luggage", "drill", "screwdriver", "multimeter", "tester", "plier", "wrench", "tool", "fan", "air conditioner", "tv",
        "pen", "pencil", "marker", "calculator", "stapler", "ram", "projector", "scale", "level", "laser", "pump", "kettle", "iron"]


CD = "Computers & devices"; G = "Gadgets"; HA = "Home & appliances"; EL = "Electrical & electronics"
CC = "Content & creators"; SP = "Smartphones & tablets"; CS = "Construction & site"; ED = "Education tools"
RULES = [  # (words, category, sub, sketch); first match wins, whole words only
    (("laptop backpack", "laptop bag"), "Travel & study abroad", "Luggage & travel", "backpack"),
    (("recording mixer", "audio interface", "livetrak"), CC, "Microphones", "mic"),
    (("gimbal", "stabilizer", "osmo mobile"), CC, "Gimbals & stabilizers", "gimbal"),
    (("staple gun", "tacker"), CS, "Hand tools", "toolset"),
    (("presentation remote", "presenter"), ED, "Study desk", "sticky"),
    (("earbuds", "earphone", "tws", "headset", "headphone", "earbud"), G, "Audio", "earbuds"),
    (("flash light", "camera flash", "ring light", "led light", "video light", "softbox"), CC, "Lighting", "ringlight"),
    (("cctv", "ip camera", "security camera", "wi-fi camera", "smart camera"), G, "Smart home", "camera"),
    (("purifier", "humidifier"), HA, "Kitchen & home", "outlet"),
    (("smartphone", "5g", "snapdragon", "dimensity", "helio", "redmi", "poco", "spark", "camon", "pova"), SP, "Smartphones", "phone"),
    (("air conditioner", " ac ", "pk ", "air cooler"), HA, "Air conditioning", "outlet"),
    (("refrigerator", "fridge", "kulkas", "freezer", "showcase"), HA, "Fridges & washers", "outlet"),
    (("washing machine", "washer", "front load", "twin tub", "mesin cuci", "dryer"), HA, "Fridges & washers", "outlet"),
    (("vacuum", "deebot", "robot vac", "mop"), HA, "Cleaning", "outlet"),
    (("rice cooker", "hood", "stove", "kompor", "blender", "mixer", "kettle", "air fryer", "oven", "microwave", "dispenser", "juicer", "toaster", "iron", "setrika"), HA, "Kitchen & home", "outlet"),
    ((" tv", "smart tv", "television", "qled tv", "android tv", "google tv"), HA, "TVs", "monitor"),
    (("fan", "kipas"), HA, "Kitchen & home", "outlet"),
    (("monitor",), CD, "Displays", "monitor"),
    (("mouse",), CD, "Mice", "mouse"),
    (("keyboard",), CD, "Keyboards", "keyboard"),
    (("motherboard", "psu", "power supply", "liquid cooler", "cpu cooler", "pc case", "graphics card", "rtx", "radeon"), CD, "PC parts", "components"),
    (("ddr4", "ddr5", "sodimm", "ram "), CD, "PC parts", "components"),
    (("ssd", "nvme", "m.2"), CD, "Storage", "ssd"),
    (("microsd", "sd card", "flash drive", "flashdisk", "usb drive", "memory card"), CD, "Storage", "usb"),
    (("hdd", "hard drive", "hard disk"), CD, "Storage", "hdd"),
    (("router", "wifi", "mesh", "access point", "range extender", "switch"), CD, "Networking", "router"),
    (("printer", "ink tank", "toner"), CD, "Printers & scanners", "printer"),
    (("projector",), CD, "Displays", "monitor"),
    (("laptop", "notebook pc", "vivobook", "ideapad", "thinkpad", "chromebook", "aspire"), CD, "Laptops", "laptop"),
    (("cctv", "ip camera", "security camera", "tapo c"), G, "Smart home", "camera"),
    (("smart bulb", "bohlam", "smart plug", "smart home"), G, "Smart home", "outlet"),
    (("tablet", "pad ", " tab ", "ipad"), SP, "Tablets & e-readers", "tablet"),
    (("smartphone", "5g", "snapdragon", "dimensity", "helio"), SP, "Smartphones", "phone"),
    (("smartwatch", "smart watch", "watch", "band"), G, "Wearables", "watch"),
    (("earbuds", "earphone", "tws", "headset", "headphone", "earbud"), G, "Audio", "earbuds"),
    (("speaker", "soundbar"), G, "Audio", "speaker"),
    (("power bank", "powerbank"), G, "Power & charging", "powerbank"),
    (("charger", "adaptor", "adapter", "gan"), G, "Power & charging", "charger"),
    (("cable", "kabel"), G, "Power & charging", "cable"),
    (("hub", "dock"), CD, "Desk setup", "dock"),
    (("microphone", "mic "), CC, "Microphones", "mic"),
    (("ring light", "led light", "video light", "softbox"), CC, "Lighting", "ringlight"),
    (("tripod", "monopod"), CC, "Camera support", "tripod"),
    (("gimbal", "stabilizer"), CC, "Gimbals & stabilizers", "gimbal"),
    (("action camera", "camera", "webcam"), CC, "Cameras", "camera"),
    (("drill", "bor"), CS, "Power tools", "drill"),
    (("grinder", "gerinda", "saw", "gergaji", "impact", "rotary hammer", "blower", "heat gun"), CS, "Power tools", "grinder"),
    (("multimeter", "tester", "clamp meter"), EL, "Meters & testers", "multimeter"),
    (("laser", "meteran", "measuring", "level"), CS, "Measuring & layout", "laserlevel"),
    (("tool set", "toolkit", "tool kit", "kunci", "obeng", "screwdriver", "wrench", "plier", "tang", "hammer", "palu"), CS, "Hand tools", "toolset"),
    (("pen", "pencil", "pensil", "marker", "highlighter", "eraser", "penghapus", "crayon", "spidol"), ED, "Drawing & drafting", "pen"),
    (("calculator", "kalkulator"), ED, "Calculators", "calculator"),
    (("stapler", "binder", "file ", "folder", "lakban", "tape", "glue", "lem", "scissors", "gunting"), ED, "Study desk", "sticky"),
    (("backpack", "ransel", "tas", "bag", "crossbody", "sling"), "Travel & study abroad", "Luggage & travel", "backpack"),
    (("luggage", "suitcase", "koper", "trolley"), "Travel & study abroad", "Luggage & travel", "suitcase"),
    (("shoes", "sepatu", "sneaker", "running"), "Travel & study abroad", "Dorm & daily life", "backpack"),
    (("serum", "toner", "moisturizer", "sunscreen", "cleanser", "skincare", "lipstick", "cushion", "mascara"), "Travel & study abroad", "Dorm & daily life", "bottle"),
]


def ruled(title):
    t = " " + title.lower() + " "
    for words, cat, sub, sk in RULES:
        if any(re.search(r"(?<![a-z0-9])" + re.escape(w.strip()) + r"(?![a-z0-9])", t) for w in words): return cat, sub, sk
    return None


def guess(cat_items, title, category):
    t = title.lower()
    for k in KEYS:
        if re.search(r"\b" + re.escape(k) + r"\b", t):
            hits = [i for i in cat_items if re.search(r"\b" + re.escape(k) + r"\b", i["name"].lower())]
            same = [i for i in hits if i.get("category") == category] or hits
            if same:
                sub = collections.Counter(i.get("sub") for i in same if i.get("sub")).most_common(1)
                sk = collections.Counter(i.get("sketch") for i in same if i.get("sketch")).most_common(1)
                return (sub[0][0] if sub else None), (sk[0][0] if sk else None)
    pool = [i for i in cat_items if i.get("category") == category]
    sub = collections.Counter(i.get("sub") for i in pool if i.get("sub")).most_common(1)
    sk = collections.Counter(i.get("sketch") for i in pool if i.get("sketch")).most_common(1)
    return (sub[0][0] if sub else None), (sk[0][0] if sk else "box")


def items(existing):
    rows = json.load(open(os.path.join(HERE, "data", "shopee_2026-12-09.json")))
    out = []
    for n, r in enumerate(rows, 1):
        if not r.get("link"): continue
        rr = ruled(r["name"]) or ruled(r["title"])
        if rr: cat, sub, sk = rr
        else:
            cat = r.get("category") or "Gadgets"
            sub, sk = guess(existing, r["title"] + " " + r["name"], cat)
        name = r["name"].strip()
        if not name.lower().startswith(r["brand"].lower()): name = r["brand"] + " " + name
        if len(name) > 58: name = name[:58].rsplit(" ", 1)[0]
        it = {"id": f"vc-sp-{n:03d}", "category": cat, "sub": sub or "More", "name": name, "link": r["link"],
              "sketch": sk or "box", "source": "shopee", "platform": "shopee", "brand": r["brand"], "store": r["store"],
              "verified": True, "region": "ID",
              "tagline": "Sold by the " + r["store"] + " on Shopee Indonesia.", "pop": int(r.get("orders") or 0)}
        if r.get("img"): it["photo"] = {"url": r["img"], "source": "shopee"}
        out.append(it)
    return out


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    keep = [i for i in d["items"] if not i["id"].startswith("vc-sp-")]
    new = items(keep)
    d["items"] = keep + new
    sys.path.insert(0, HERE); import rank_catalog, type_photos; type_photos.apply(d); rank_catalog.apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(new))
