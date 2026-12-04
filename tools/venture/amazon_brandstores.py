# Genuine brand products on Amazon.com, listed from official Brand Stores or sold by Amazon.com / the brand (4 Dec 2026).
# Product lists: Muse (Christa), Drive folder Venture/AliExpress Official (Muse), files amazon_products_*.csv.
# Rules kept: Associates tag brialendowmen-20 on every link, no Amazon images or prices (sketch plates only).
# Data: tools/venture/data/amazon_*.json. Usage: python3 amazon_brandstores.py site/venture-catalog.json
import json, re, sys, glob, os

HERE = os.path.dirname(os.path.abspath(__file__))
TAG = "brialendowmen-20"
CD = "Computers & devices"; G = "Gadgets"; CC = "Content & creators"; TS = "Travel & study abroad"
EL = "Electrical & electronics"; ED = "Education tools"; SP = "Smartphones & tablets"; EN = "Engineering lab"


SKIP = re.compile(r"controller|playstation|xbox|apple tv|siri remote|polishing cloth|portal remote", re.I)


def classify(name, title, cat):
    r = rules(name.lower()) or rules(title.lower())
    if r: return r
    return default(cat)


def rules(t):
    has = lambda *w: any(x in t for x in w)
    if has("airtag"): return TS, "Luggage & travel", "tag"
    if has("keyboard") and has("ipad", "surface pro", "tab "): return SP, "Accessories", "keyboardcase"
    if has("surface pro", "surface go"): return SP, "Tablets & e-readers", "tablet"
    if has("slim pen", "stylus", "apple pencil"): return SP, "Accessories", "stylus"
    if re.search(r"\d+w .*adapter", t): return G, "Power & charging", "charger"
    if has("ink cartridge", "toner"): return CD, "Storage & printing", "printer"
    if has("batteries"): return G, "Power & charging", "charger"
    if has("power bank", "powerbank", "powercore", "magnetic battery"): return G, "Power & charging", "powerbank"
    if has("calculator"): return ED, "Calculators", "graphing" if has("graphing", "cx ii", "ti-84", "ti-nspire") else "calculator"
    if has("kindle", "e-reader", "scribe"): return SP, "Tablets & e-readers", "kindle"
    if has("watch") and not has("watch band"): return G, "Wearables", "watch"
    if has("ipad", "tablet", "fire hd", "fire max"): return SP, "Tablets & e-readers", "tablet"
    if has("iphone", "galaxy s", "galaxy a", "smartphone", "pixel"): return SP, "Smartphones", "phone"
    if has("monitor") and not has("monitor light", "monitor arm"): return CD, "Monitors & accessories", "monitor"
    if has("laptop", "macbook", "inspiron", "chromebook", "notebook pc", "thinkpad", "ideapad", "surface laptop", "pavilion"): return CD, "Laptops", "laptop"
    if has("mouse pad", "mousepad", "desk mat"): return CD, "Monitors & accessories", "mouse"
    if has("keyboard", "keypad"): return CD, "Monitors & accessories", "keyboard"
    if has("mouse", "trackpad"): return CD, "Monitors & accessories", "mouse"
    if has("webcam"): return CD, "Monitors & accessories", "webcam"
    if has("hub", "dock"): return CD, "Monitors & accessories", "dock"
    if has("printer"): return CD, "Storage & printing", "printer"
    if has("flash drive", "usb drive", "microsd", "sd card", "memory card", "thumb drive", "dual drive"): return CD, "Storage & printing", "usb"
    if has("hard drive", "hdd", "expansion desktop", "elements desktop", "my book", "my passport", "barracuda", "ironwolf"): return CD, "Storage & printing", "hdd"
    if has("ssd", "nvme", "ddr4", "ddr5", "memory kit") or re.search(r"\bram\b", t): return CD, "Storage & printing", "ssd"
    if has("earbud", "airpods", "in-ear", "earphone"): return G, "Audio", "earbuds"
    if has("headphone", "headset", "over-ear"): return G, "Audio", "headphones"
    if has("speaker", "soundbar", "soundlink"): return G, "Audio", "speaker"
    if has("microphone", "yeti", " mic"): return CC, "Camera & video", "mic"
    if has("ring light", "key light", "light panel"): return CC, "Camera & video", "ringlight"
    if has("camera", "capture", "stream deck", "teleprompter", "green screen", "facecam"): return CC, "Camera & video", "camera"
    if has("power bank", "powerbank", "portable charger"): return G, "Power & charging", "powerbank"
    if has("cable", "cord"): return G, "Power & charging", "cable"
    if has("charger", "power adapter", "charging station", "power strip", "surge"): return G, "Power & charging", "charger"
    if has("backpack", "bag", "sleeve", "luggage"): return TS, "Luggage & travel", "backpack"
    if has("adapter", "converter"): return CD, "Monitors & accessories", "adapter"
    if has("smart plug", "echo", "alexa"): return G, "Smart home", "smartspeaker"
    return None


def default(cat):
    if cat == "Office & study": return ED, "Study desk", "stand"
    if cat == EN: return EN, "Measurement", "caliper"
    if cat == EL: return EL, "Workbench", "board"
    if cat == SP: return SP, "Accessories", "phone"
    if cat == TS: return TS, "Luggage & travel", "suitcase"
    if cat == CC: return CC, "Camera & video", "camera"
    if cat == G: return G, "Smart home", "plug"
    return CD, "Monitors & accessories", "adapter"


def load():
    rows, seen = [], set()
    for p in sorted(glob.glob(os.path.join(HERE, "data", "amazon_*.json"))):
        for r in json.load(open(p)):
            if r["asin"] in seen: continue
            seen.add(r["asin"]); rows.append(r)
    return rows


def items():
    out = []
    n = 0
    for r in load():
        if SKIP.search(r["short_name"] + " " + r["title"]): continue
        n += 1
        cat, sub, sk = classify(r["short_name"], r["title"], r["category"])
        name = r["short_name"].replace(" - ", ", ").replace("—", ", ").strip()
        b = r["brand"]
        if not name.lower().startswith(b.lower()) and b not in ("Amazon Basics",): name = b + " " + name
        if b == "Amazon Basics" and not name.lower().startswith("amazon"): name = "Amazon Basics " + name
        if len(name) > 58: name = name[:58].rsplit(" ", 1)[0]
        reviews = int(re.sub(r"[^0-9]", "", r.get("review_count") or "0") or 0)
        out.append({"id": f"vc-am-{n:03d}", "category": cat, "sub": sub, "name": name,
                    "link": f"https://www.amazon.com/dp/{r['asin']}?tag={TAG}", "sketch": sk,
                    "brand": b, "tagline": f"Genuine {b} product, listed on Amazon.com.",
                    "rank": 40 + min(6, reviews // 5000)})
    return out


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    new = items()
    d["items"] = [i for i in d["items"] if not i["id"].startswith("vc-am-")] + new
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(new))
