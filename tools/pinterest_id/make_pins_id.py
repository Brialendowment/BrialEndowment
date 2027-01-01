# Pin Pinterest Indonesia (akun brialbisnis, The Brial Endowment Indonesia) dari produk Shopee di rak Venture.
import json, csv, sys, datetime, re
cat = json.load(open('site/venture-catalog.json'))['items']
raw = {r['link']: r for r in json.load(open('tools/venture/data/shopee_2026-12-09.json'))}
BOARD = {
 'Smartphones': 'Ponsel Original', 'Tablets & e-readers': 'Ponsel Original',
 'Audio': 'Audio dan Earbuds Original', 'Power & charging': 'Charger dan Power Bank Original',
 'Wearables': 'Jam Pintar dan Gadget', 'Smart home': 'Jam Pintar dan Gadget',
 'Fridges & washers': 'Elektronik Rumah Tangga', 'Kitchen & home': 'Elektronik Rumah Tangga', 'TVs': 'Elektronik Rumah Tangga', 'Air conditioning': 'Elektronik Rumah Tangga', 'Cleaning': 'Elektronik Rumah Tangga',
 'Cameras': 'Kamera dan Kreator Konten', 'Camera & video': 'Kamera dan Kreator Konten', 'Microphones': 'Kamera dan Kreator Konten', 'Lighting': 'Kamera dan Kreator Konten', 'Camera support': 'Kamera dan Kreator Konten', 'Gimbals & stabilizers': 'Kamera dan Kreator Konten',
 'Power tools': 'Perkakas dan Alat Kerja', 'Hand tools': 'Perkakas dan Alat Kerja', 'Meters & testers': 'Perkakas dan Alat Kerja',
 'Drawing & drafting': 'Alat Tulis, Belajar dan Travel', 'Study desk': 'Alat Tulis, Belajar dan Travel', 'Notebooks & paper': 'Alat Tulis, Belajar dan Travel', 'Luggage & travel': 'Alat Tulis, Belajar dan Travel',
}
SUBID = {'Smartphones':'smartphone','Tablets & e-readers':'tablet','Audio':'audio','Power & charging':'charger','Wearables':'jam tangan','Smart home':'rumah pintar','Fridges & washers':'kulkas dan mesin cuci','Kitchen & home':'peralatan rumah','TVs':'TV','Air conditioning':'AC','Cleaning':'alat kebersihan','Cameras':'kamera','Camera & video':'kamera','Microphones':'mikrofon','Lighting':'lampu konten','Camera support':'tripod','Gimbals & stabilizers':'gimbal','Power tools':'perkakas listrik','Hand tools':'perkakas','Meters & testers':'alat ukur','Drawing & drafting':'alat tulis','Study desk':'meja belajar','Notebooks & paper':'buku tulis','Luggage & travel':'tas dan koper','Storage':'SSD','Displays':'monitor','PC parts':'komponen PC','Mice':'mouse','Printers & scanners':'printer','Laptops':'laptop'}
LIFE = {'Smartphones':6,'Audio':5,'Wearables':5,'Cameras':5,'Laptops':5,'Tablets & e-readers':5,'Luggage & travel':4,'TVs':4,'Displays':3,'Smart home':3,'Fridges & washers':3,'Air conditioning':3,'Kitchen & home':3,'Power & charging':2,'Microphones':2,'Camera & video':3}
items = [x for x in cat if x.get('platform') == 'shopee' and x.get('photo')]
# lewati produk yang sudah pernah dipin (tautan atau judul sama), supaya tidak ada pin ganda
import glob, os
_used = set(l.strip() for l in open('tools/pinterest_id/used_links.txt') if l.strip())
_titles = set()
for _f in glob.glob('tools/pinterest_id/pins_id_*.csv'):
    for _r in csv.DictReader(open(_f)):
        _used.add(_r['Link']); _titles.add(_r['Title'].strip().lower())
items = [x for x in items if x['link'] not in _used and re.sub(r'\s+', ' ', x['name'])[:95].strip().lower() not in _titles]
def score(x):
    return LIFE.get(x['sub'], 0) * 10 + min(9, (x.get('pop') or 0) // 2000) + (x.get('rank') or 0) / 100
items.sort(key=score, reverse=True)
# round robin by board so the feed is varied
lanes = {}
for x in items: lanes.setdefault(BOARD.get(x['sub'], 'Laptop, Monitor dan Komputer'), []).append(x)
order = []
while any(lanes.values()):
    for b in list(lanes):
        if lanes[b]: order.append(lanes[b].pop(0))
start, n, per_day = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
skip = int(sys.argv[4]) if len(sys.argv) > 4 else 0
HOURS = [1, 3, 5, 7, 9, 11, 12, 13, 14, 15, 2, 4, 6, 8, 10]
d0 = datetime.date.fromisoformat(start)
w = csv.writer(open(sys.argv[5] if len(sys.argv) > 5 else '/dev/stdout', 'w', newline=''))
w.writerow(['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords'])
for k, x in enumerate(order[skip:skip + n]):
    r = raw.get(x['link'], {})
    brand, store, sub = x.get('brand') or '', x.get('store') or 'toko resmi', x['sub']
    title = re.sub(r'\s+', ' ', x['name'])[:95]
    jenis = SUBID.get(sub, 'produk')
    desc = (f"{title}, {jenis} original dari {store} di Shopee Indonesia. "
            f"Barang asli dari toko resmi brand, dikirim dan bergaransi sesuai ketentuan toko. Cek harga, varian dan promo terbaru di Shopee. "
            f"Tautan afiliasi Shopee: The Brial Endowment mendapat komisi dari pembelian yang memenuhi syarat, tanpa biaya tambahan untuk Anda.")
    when = datetime.datetime.combine(d0 + datetime.timedelta(days=k // per_day), datetime.time(HOURS[k % per_day]))
    kw = ', '.join(dict.fromkeys(filter(None, [brand.lower(), jenis, f'{jenis} original', f'{brand} original'.strip().lower(), 'shopee indonesia', 'toko resmi'])))
    w.writerow([title, x['photo']['url'], BOARD.get(sub, 'Laptop, Monitor dan Komputer'), '', desc, x['link'], when.strftime('%Y-%m-%dT%H:%M:%S'), kw])
