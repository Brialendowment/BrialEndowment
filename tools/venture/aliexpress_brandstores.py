# Originals from AliExpress brand stores verified under Standar Mall Ori v2 (4 Dec 2026).
# Store discovery and product lists: Muse (Christa), Drive folder Venture/AliExpress Official (Muse).
# Store figures (name, positive feedback, followers, opening date) re-read live by Claude in the logged in
# browser, see claude_cek_2026-12-04_1300.csv. Photos: og:image of each item page. Links: Portals, trackId be_site.
# Data: tools/venture/data/brandstores_*.json. Usage: python3 aliexpress_brandstores.py site/venture-catalog.json
import json, re, sys, glob, os

HERE = os.path.dirname(os.path.abspath(__file__))
CD = "Computers & devices"; G = "Gadgets"; CC = "Content & creators"; TS = "Travel & study abroad"
EL = "Electrical & electronics"; CS = "Construction & site"; EN = "Engineering lab"
SP = "Smartphones & tablets"


def classify(b, t):
    t = t.lower()
    has = lambda *w: any(x in t for x in w)
    if b in ("ZHIYUN", "FeiyuTech"):
        if has("light", "softbox", "snoot", "diffus", "dome"): return CC, "Lighting", "lightbar"
        if has("case", "bag"): return CC, "Camera support", "bag"
        if has("cable", "follow focus", "holder", "adapter", "pole"): return CC, "Gimbals & stabilizers", "tripod"
        return CC, "Gimbals & stabilizers", "gimbal"
    if b == "COMICA":
        if has("walkie"): return G, "Gadgets", "phone"
        if has("cable"): return CC, "Microphones", "cable"
        return CC, "Microphones", "mic"
    if b == "tigernu":
        if has("tote", "handbag", "briefcase", "messenger", "crossbody", "chest bag", "sling"): return TS, "Luggage & travel", "bag"
        return TS, "Luggage & travel", "backpack"
    if b == "K&F CONCEPT":
        if has("filter", "lens cap", "lenses cap", "lens hood"): return CC, "Camera accessories", "camera"
        if has("bag", "backpack", "case"): return CC, "Camera support", "bag"
        if has("cleaning", "wipe", "brush"): return CC, "Camera accessories", "camera"
        if has("light"): return CC, "Lighting", "lightbar"
        return CC, "Camera support", "tripod"
    if b == "PULUZ":
        if has("light box", "ring light", "light"): return CC, "Lighting", "ringlight"
        if has("housing", "lens guard", "lens mod", "wide angle lens", "filter"): return CC, "Camera accessories", "actioncam"
        if has("battery", "charger", "charging"): return CC, "Camera accessories", "charger"
        return CC, "Camera support", "tripod"
    if b in ("Edifier", "QCY", "Haylou"):
        if has("watch"): return G, "Wearables", "watch"
        if has("earbud", "earphone") and not has("over-ear"): return G, "Audio", "earbuds"
        if has("headphone", "over-ear", "headset"): return G, "Audio", "headphones"
        return G, "Audio", "earbuds"
    if b == "Baseus":
        if has("hub"): return CD, "Monitors & accessories", "dock"
        if has("travel adapter"): return TS, "Luggage & travel", "adapter"
        if has("power bank", "powerbank"): return G, "Power & charging", "powerbank"
        if has("cable") and not has("charger"): return G, "Power & charging", "cable"
        return G, "Power & charging", "charger"
    if b == "Keychron":
        if has("mouse", "mice"): return CD, "Monitors & accessories", "mouse"
        return CD, "Monitors & accessories", "keyboard"
    if b in ("BOYA", "FIFINE"):
        if has("headset"): return G, "Audio", "headphones"
        if has("sound box", "speaker"): return G, "Audio", "speaker"
        if has("capture card"): return CC, "Camera & video", "camera"
        if has("controller"): return CD, "Monitors & accessories", "keyboard"
        return CC, "Camera & video", "mic"
    if b == "Netac":
        if has("microsd", "tf card", "usb"): return CD, "Storage & printing", "usb"
        return CD, "Storage & printing", "ssd"
    if b == "Tenda":
        if has("camera"): return G, "Smart home", "camera"
        return CD, "Monitors & accessories", "router"
    if b == "Huepar":
        if has("moisture"): return CS, "Inspection & testing", "moisture"
        if has("stud"): return CS, "Inspection & testing", "detector"
        if has("inclinometer", "angle"): return CS, "Measuring & layout", "angle"
        if has("screwdriver"): return CS, "Power tools", "drill"
        if has("tripod"): return CS, "Measuring & layout", "tripod"
        return CS, "Measuring & layout", "laserlevel"
    if b == "TOPDON":
        return CS, "Inspection & testing", "thermal"
    if b == "Wanptek":
        return EL, "Workbench", "psu"
    if b in ("KAIWEETS", "FNIRSI", "SEQURE", "UNI-T"):
        if has("solder", "iron", "hot air", "tweezer", "rework", "preheat"): return EL, "Workbench", "soldering"
        if has("esc", "motor", "flight controller", "gps module", "module", "receiver", "fpv"): return EL, "Microcontrollers & kits", "components"
        if has("oscilloscope", "scope"): return EL, "Meters & testers", "scope"
        if has("clamp"): return EL, "Meters & testers", "clamp"
        if has("power supply"): return EL, "Workbench", "psu"
        if has("thermal", "infrared camera"): return CS, "Inspection & testing", "thermal"
        if has("thermometer"): return CS, "Inspection & testing", "irgun"
        if has("multimeter", "meter"): return EL, "Meters & testers", "multimeter"
        if has("screwdriver", "driver"): return EL, "Workbench", "toolset"
        return EL, "Meters & testers", "tester"
    if b == "Mileseey":
        if has("level"): return CS, "Measuring & layout", "laserlevel"
        if has("wheel"): return CS, "Measuring & layout", "wheel"
        return CS, "Measuring & layout", "lasermeasure"
    if b in ("Teclast", "Alldocube", "OnePlus"):
        if has("watch"): return G, "Wearables", "watch"
        if has("portable monitor"): return CD, "Monitors & accessories", "portablemonitor"
        if has("adapter", "charger", "plug"): return G, "Power & charging", "charger"
        if has("earbud", "buds", "earphone"): return G, "Audio", "earbuds"
        if has("headphone"): return G, "Audio", "headphones"
        if has("laptop", "notebook", "mini pc"): return CD, "Laptops", "laptop"
        if has("ssd"): return CD, "Storage & printing", "ssd"
        if has("phone") and not has("tablet", "pad"): return SP, "Smartphones", "phone"
        if has("keyboard"): return SP, "Accessories", "keyboardcase"
        if has("stylus", "pen"): return SP, "Accessories", "stylus"
        if has("charger", "power"): return G, "Power & charging", "charger"
        return SP, "Tablets & e-readers", "tablet"
    if b in ("AJAZZ", "Ajazz"):
        if has("mouse"): return CD, "Monitors & accessories", "mouse"
        if has("headset", "headphone"): return G, "Audio", "headphones"
        return CD, "Monitors & accessories", "keyboard"
    if b in ("Maono",):
        if has("headphone", "headset"): return G, "Audio", "headphones"
        if has("interface", "mixer", "audio card"): return CC, "Camera & video", "mic"
        return CC, "Camera & video", "mic"
    if b in ("UGREEN", "Essager", "Vention", "Joyroom", "ORICO"):
        if has("earbud", "earphone", "buds"): return G, "Audio", "earbuds"
        if has("headphone", "headset"): return G, "Audio", "headphones"
        if has("speaker"): return G, "Audio", "speaker"
        if has("watch"): return G, "Wearables", "watch"
        if has("mouse"): return CD, "Monitors & accessories", "mouse"
        if has("keyboard"): return CD, "Monitors & accessories", "keyboard"
        if has("hub", "dock", "docking"): return CD, "Monitors & accessories", "dock"
        if has("enclosure", "ssd", "nvme", "m.2"): return CD, "Storage & printing", "ssd"
        if has("hard drive", "hdd"): return CD, "Storage & printing", "hdd"
        if has("card reader", "flash drive", "usb drive", "otg"): return CD, "Storage & printing", "usb"
        if has("wireless charg"): return G, "Power & charging", "charger"
        if has("stand", "holder", "riser"): return CD, "Monitors & accessories", "stand"
        if has("power bank", "powerbank"): return G, "Power & charging", "powerbank"
        if has("travel adapter", "universal adapter"): return TS, "Luggage & travel", "adapter"
        if has("charger", "gan", "power strip", "socket", "extension"): return G, "Power & charging", "charger"
        if has("hdmi", "displayport", "vga", "ethernet", "network", "kvm", "switcher", "splitter", "capture"): return CD, "Monitors & accessories", "adapter"
        if has("cable", "cord", "wire"): return G, "Power & charging", "cable"
        if has("adapter", "converter"): return CD, "Monitors & accessories", "adapter"
        if has("tracker", "finder", "tag"): return TS, "Luggage & travel", "tag"
        if has("webcam", "camera"): return CD, "Monitors & accessories", "webcam"
        return CD, "Monitors & accessories", "adapter"
    # Ulanzi, SmallRig and other creator gear
    if has("tripod", "selfie", "phone stand"): return CC, "Camera & video", "tripod"
    if has("microphone", " mic"): return CC, "Camera & video", "mic"
    if re.search(r"\b(light|flash)\b", t) and not has("light shield"): return CC, "Camera & video", "ringlight"
    if has("console", "controller"): return CD, "Monitors & accessories", "keyboard"
    if has("cable"): return CC, "Camera & video", "cable"
    return CC, "Camera & video", "camera"


def sold(s):
    s = re.sub(r"[^0-9]", "", s or "")
    return int(s) if s else 0


def img(f):
    ext = f.rsplit(".", 1)[1]
    return f"https://ae-pic-a1.aliexpress-media.com/kf/{f}_480x480.{'jpg' if ext in ('jpg', 'jpeg') else ext}"


def load():
    rows, seen = [], set()
    for p in sorted(glob.glob(os.path.join(HERE, "data", "brandstores_*.json"))):
        for r in json.load(open(p)):
            if r["pid"] in seen: continue
            seen.add(r["pid"]); rows.append(r)
    return rows


def items():
    out = []
    for n, r in enumerate(load(), 1):
        cat, sub, sk = classify(r["brand"], r["name"])
        name = r["name"].replace(" - ", ", ").replace("—", ", ")
        if not name.lower().startswith(r["brand"].lower()): name = r["brand"] + " " + name
        name = name.replace("Shadow Ill", "Shadow III")
        if len(name) > 58: name = name[:58].rsplit(" ", 1)[0]
        store = re.sub(r"(?i)^(\w+)", lambda m: r["brand"] if m.group(1).lower() == r["brand"].lower() else m.group(1), r["store"])
        it = {"id": f"vc-ab-{n:03d}", "category": cat, "sub": sub, "name": name,
                    "link": "https://s.click.aliexpress.com/e/" + r["code"], "sketch": sk,
                    "source": "aliexpress", "brand": r["brand"], "store": store,
                    "tagline": "Sold by the " + store + " on AliExpress.",
                    "rank": 30 + min(8, sold(r["orders"]) // 1000), "pop": sold(r["orders"])}
        if r.get("img"): it["photo"] = {"url": img(r["img"]), "source": "aliexpress"}
        else: it["rank"] -= 5
        out.append(it)
    return out


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    new = items()
    d["items"] = [i for i in d["items"] if not i["id"].startswith("vc-ab-")] + new
    sys.path.insert(0, HERE); import rank_catalog, type_photos; type_photos.apply(d); rank_catalog.apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(new))
