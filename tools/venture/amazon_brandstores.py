# Genuine brand products on Amazon.com, listed from official Brand Stores or sold by Amazon.com / the brand (4 Dec 2026).
# Product lists: Muse (Christa), Drive folder Venture/AliExpress Official (Muse), files amazon_products_*.csv.
# Rules kept: Associates tag brialendowmen-20 on every link, no Amazon images or prices (sketch plates only).
# Data: tools/venture/data/amazon_*.json. Usage: python3 amazon_brandstores.py site/venture-catalog.json

import json, os, re, sys, glob

HERE = os.path.dirname(os.path.abspath(__file__))
TAG = "brialendowmen-20"
CD = "Computers & devices"; G = "Gadgets"; CC = "Content & creators"; TS = "Travel & study abroad"
EL = "Electrical & electronics"; ED = "Education tools"; SP = "Smartphones & tablets"; EN = "Engineering lab"
CS = "Construction & site"


SKIP = re.compile(r"controller|playstation|xbox|apple tv|siri remote|polishing cloth|portal remote|quencher|iceflow|tumbler|leaf blower|chainsaw|jobsite blower|racing wheel|vacuum|trimmer|edger|pet nail|primary composition|rv surge|cordless blower|stapler|parts organizer|polymer clay|body scale|body fat|kitchen scale|resin|\bpla\b", re.I)


def classify(name, title, cat):
    r = rules(name.lower()) or rules(title.lower())
    if r: return r
    return default(cat)


def rules(t):
    has = lambda *w: any(x in t for x in w)
    if has("airtag"): return TS, "Luggage & travel", "tag"
    if has("laser distance", "disto"): return CS, "Measuring & layout", "lasermeasure"
    if has("laser mouse"): return CS, "Measuring & layout", "laserlevel"
    if has("square", "deck mate", "spacing tool"): return CS, "Measuring & layout", "ruler"
    if has(" level", "level set", "levels") and not has("laser"): return CS, "Measuring & layout", "level"
    if has("eraser"): return ED, "Drawing & drafting", "pen"
    if has("micro sd", "microsd", "sdxc", "sd card"): return CD, "Storage", "usb"
    if has("wire stripper", "stripper and cutter"): return EL, "Workbench", "stripper"
    if has("headphones", "headset") and not has("monitor light"): return G, "Audio", "headphones"
    if has("motherboard", "graphics card"): return CD, "PC parts", "components"
    if has("power supply"): return CD, "PC parts", "psu"
    if has("light bar", "screenbar"): return CD, "Desk setup", "lamp"
    if has("portable monitor"): return CD, "Displays", "portablemonitor"
    if has("panacast"): return CD, "Webcams", "webcam"
    if has("micron", "fineliner", "ballpoint", "artist pens", "gel pens"): return ED, "Drawing & drafting", "pen"
    if has("watercolor") and has("kit", "sketch"): return ED, "Drawing & drafting", "pen"
    if has("stamp marker"): return ED, "Drawing & drafting", "highlighter"
    if has("twister"): return EL, "Wiring & connectors", "components"
    if has("fish tape"): return EL, "Wiring & connectors", "tape"
    if has("kreg") and has("jig", "clamp", "carrier"): return CS, "Hand tools", "clamp"
    if has("sharpie"): return ED, "Drawing & drafting", "pen"
    if has("handheld gaming"): return CD, "Laptops", "laptop"
    if has("wire connector"): return EL, "Wiring & connectors", "components"
    if has("device box", "electrical box", "multi mount"): return EL, "Wiring & connectors", "outlet"
    if has("rotary laser", "laser level"): return CS, "Measuring & layout", "laserlevel"
    if has("torpedo", "true blue"): return CS, "Measuring & layout", "level"
    if has("pocket-hole", "face clamp", "hardware jig"): return CS, "Hand tools", "clamp"
    if has("rotary tool", "oscillating tool", "accessory kit"): return CS, "Power tools", "multitool"
    if has("post-it", "sticky notes", "flags"): return ED, "Notebooks & paper", "sticky"
    if has("mesh wifi", "wifi router", "wifi 6 router", "wifi 7 router", "wifi 6e router", "mesh system", "mesh extender", "gaming router", "dual-band wifi router", "nighthawk", "orbi", "archer a"): return CD, "Networking", "router"
    if has("ethernet switch", "gigabit switch", "multi-gigabit switch", "poe switch", "smart switch", "managed switch"): return CD, "Networking", "router"
    if has("pc case", "atx case", "mid-tower"): return CD, "PC parts", "components"
    if has("atx psu", "modular atx"): return CD, "PC parts", "psu"
    if has("liquid cooler"): return CD, "PC parts", "components"
    if has("turntable"): return G, "Audio", "audio"
    if has("projector"): return CD, "Displays", "monitor"
    if has("document scanner", "photo scanner"): return CD, "Printers & scanners", "scanner"
    if has("label maker"): return CD, "Printers & scanners", "printer"
    if has("drone", "fly more", "avata"): return CC, "Cameras", "drone"
    if has("goggles 3"): return CC, "Cameras", "drone"
    if has("osmo mobile", "camera stabilizer", "rs 3", "rs 4", "flow 2"): return CC, "Gimbals & stabilizers", "gimbal"
    if has("hero1", "hero9", "hero8", "hero7", "action camera", "osmo action", "osmo pocket", "360 camera", "ace pro", "go ultra", "8k 360"): return CC, "Cameras", "actioncam"
    if has("enduro", "dual charger"): return CC, "Cameras", "charger"
    if has("grip", "tripod", "floaty", "chesty", "head strap", "chest mount", "media mod", "extension pole", "shorty", "handler"): return CC, "Camera support", "tripod"
    if has("surge protector"): return EL, "Power & outlets", "outlet"
    if has("impact wrench"): return CS, "Power tools", "impact"
    if has("compact router", "finish nailer", "inflator"): return CS, "Power tools", "drill"
    if has("8k camera", "5.7k camera"): return CC, "Cameras", "actioncam"
    if has("rescue shears"): return CS, "Hand tools", "pliers"
    if has("bike computer"): return G, "Wearables", "watch"
    if has("inreach", "satellite communicator"): return SP, "Phones", "phone"
    if has("trackball"): return CD, "Mice", "mouse"
    if has("wrist rest"): return CD, "Desk setup", "stand"
    if has("bolt cutter"): return CS, "Hand tools", "pliers"
    if has("bar clamp"): return CS, "Hand tools", "clamp"
    if has("tool set", "tool kit", "wrench set", "bit set", "driver set", "driver blade", "tool-check", "zyklop", "joker"): return CS, "Hand tools", "toolset"
    if has("triple beam balance"): return EN, "Measurement", "balance"
    if has("combo kit") and not has("ryobi p1819"): return CS, "Power tools", "drill"
    if has("clamp meter"): return EL, "Meters & testers", "clamp"
    if has("multimeter"): return EL, "Meters & testers", "multimeter"
    if has("voltage tester", "receptacle tester", "breaker finder", "electrical tester", "voltalert", "continuity"): return EL, "Meters & testers", "tester"
    if has("wire stripper", "crimp"): return EL, "Workbench", "stripper"
    if has("soldering"): return EL, "Workbench", "soldering"
    if has("starter kit", "arduino", "raspberry pi", "sensor modules", "neopixel", "single board", "plug and make", "nano every"): return EL, "Microcontrollers & kits", "board"
    if has("caliper", "micrometer"): return EN, "Measurement", "caliper"
    if has("laser measure"): return CS, "Measuring & layout", "lasermeasure"
    if has("laser level"): return CS, "Measuring & layout", "laserlevel"
    if has("tape measure"): return CS, "Measuring & layout", "tape"
    if has("wall scanner", "stud finder"): return CS, "Inspection & testing", "detector"
    if has("lasergrip", "infrared thermometer"): return CS, "Inspection & testing", "irgun"
    if has("rotary hammer"): return CS, "Power tools", "hammerdrill"
    if has("grinder"): return CS, "Power tools", "grinder"
    if has("saw", "planer"): return CS, "Power tools", "saw"
    if has("multi-tool", "sander"): return CS, "Power tools", "multitool"
    if has("drill", "impact driver", "screwgun", "dewalt 20v max", "battery 2-pack", "5ah battery", "drywall"): return CS, "Power tools", "drill"
    if has("pliers", "cutting", "wire cutter", "flush cutter"): return CS, "Hand tools", "pliers"
    if has("luggage scale"): return TS, "Luggage & travel", "luggagescale"
    if has("bottle"): return TS, "Dorm & daily life", "bottle"
    if has("screwdriver", "nut driver", "socket set", "ratchet", "center punch"): return CS, "Hand tools", "toolset"
    if has("pencil"): return ED, "Drawing & drafting", "pencil"
    if has("eraser", "fineliner", "pigment liner", "gel pen", "markers", "colorsticks"): return ED, "Drawing & drafting", "pen"
    if has("highlighter"): return ED, "Notebooks & paper", "highlighter"
    if has("notebook", "planner", "journal"): return ED, "Notebooks & paper", "notebook"
    if has("travel pack", "duffel", "carry-on", "spinner", "suitcase", "luggage"): return TS, "Luggage & travel", "suitcase"
    if has("backpack", "daypack", "sling"): return TS, "Luggage & travel", "backpack"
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


EXCLUDE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "exclude_amazon.json")))
PHOTOS = json.load(open(os.path.join(HERE, "data", "photos_amazon_commons.json")))   # open licence photos (Wikimedia Commons)
COLORS = re.compile(r"\b(black|white|navy|silver|red|teal|pink|purple|green|blue|grey|gray|charcoal|cordovan|olive|emerald|army|caribbean|radiant|true|snow|blossom|lemon|scarlet|sapphire|lilac|lunar|winter|infinity|reef|kinetic|oatmeal|graphite|rose|gold|orange|yellow|beige|mint|vanilla|ash|pastel|dark|light)\b", re.I)


def items():
    out = []
    n = 0
    seen_base = set()
    for r in load():
        if SKIP.search(r["short_name"] + " " + r["title"]): continue
        if r["asin"] in EXCLUDE: continue
        base = r["brand"].lower() + "|" + re.sub(r"\s+", " ", COLORS.sub("", r["short_name"].lower())).strip()
        low = r["short_name"].lower()
        if "backpack" in low and r["brand"] in ("JanSport", "Herschel"):
            base = r["brand"].lower() + "|" + re.sub(r"\s+\d+l\b", "", low[:low.index("backpack") + 8])
        if base in seen_base: continue
        seen_base.add(base)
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
                    "rank": 40 + min(6, reviews // 5000), "pop": reviews})
        if r["asin"] in PHOTOS: out[-1]["photo"] = PHOTOS[r["asin"]]
    return out


if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p))
    new = items()
    d["items"] = [i for i in d["items"] if not i["id"].startswith("vc-am-")] + new
    sys.path.insert(0, HERE); import rank_catalog, type_photos; type_photos.apply(d); rank_catalog.apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(new))
