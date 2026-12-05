"""Per-product Muse photo (site/venture/photos/am/<ASIN>.jpg) first, else the
category photo for its sketch key. Give every shelf item that has no photo the Muse category photo for its sketch key.
Photos: site/venture/photos/type-<key>.jpg (generic, unbranded, labelled Illustration).
Usage: python3 tools/venture/type_photos.py site/venture-catalog.json"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PHOTOS = os.path.join(HERE, "..", "..", "site", "venture", "photos")
sys.path.insert(0, HERE)
import rank_catalog

def apply(d):
    have = {f[5:-4] for f in os.listdir(PHOTOS) if f.startswith("type-") and f.endswith(".jpg")}
    am = os.path.join(PHOTOS, "am")
    own = {f[:-4] for f in os.listdir(am) if f.endswith(".jpg")} if os.path.isdir(am) else set()
    n = 0
    for it in d["items"]:
        ph = it.get("photo")
        m = re.search(r"/dp/(\w+)", it.get("link", ""))
        if (not ph or ph.get("type") or ph.get("own")) and m and m.group(1) in own:
            it["photo"] = {"url": f"/venture/photos/am/{m.group(1)}.jpg", "illustration": True, "own": True}
            n += 1
        elif (not ph or ph.get("type") or ph.get("own")) and it.get("sketch") in have:
            it["photo"] = {"url": f"/venture/photos/type-{it['sketch']}.jpg", "illustration": True, "type": True}
            n += 1
    return n

if __name__ == "__main__":
    p = sys.argv[1]; d = json.load(open(p)); n = apply(d); rank_catalog.apply(d)
    json.dump(d, open(p, "w"), ensure_ascii=False, separators=(",", ":")); print("type photos", n)
