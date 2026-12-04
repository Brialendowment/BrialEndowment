# Real product photos under open licences (Wikimedia Commons) for branded Venture items.
import json,hashlib,urllib.parse,sys
S=[("Casio fx-115ES PLUS","Casio-fx115ES-5564-plainbg.jpg","CC BY-SA 3.0","David R. Tribble (Loadmaster)"),
("Casio fx-991EX ClassWiz","Casio fx-991EX Scientific Calculator.jpg","CC0","David Wheatley"),
("Casio fx-991CW ClassWiz","Casio fx-991CW.jpg","CC BY-SA 4.0","AST14"),
("TI-36X Pro","TI-36X Pro.png","CC BY-SA 4.0","KAP03"),
("TI-84 Plus CE graphing calculator","TI 84 Plus CE Python.jpg","CC BY-SA 4.0","OmegaAOL"),
("HP 35s scientific calculator","HP 35S.JPG","CC BY-SA 3.0","Syum90"),
("Casio fx-CG50 graphing calculator","Casio fx-CG50 Front.jpg","CC BY 4.0","Quinticdot"),
("Fluke digital multimeter","Fluke 70 series II multimeter (in box).jpg","CC BY-SA 4.0","OliCol11"),
("Arduino Uno starter kit","Arduino Uno 006.jpg","CC BY-SA 2.0","oomlout"),
("Sensor kit for Arduino","PIR motion sensor for Arduino oblique view.jpg","CC BY-SA 4.0","Sjilla"),
("Apple AirPods Pro","AirPods Pro (2nd generation).jpg","CC BY-SA 4.0","Hajoon0102"),
("Samsung Galaxy Buds","Samsung Galaxy Buds FE and Samsung Galaxy Buds2 Pro.jpg","CC BY-SA 4.0","Gannu03"),
("Apple Watch","Apple Watch Series 7; January 2022 (01).jpg","CC BY 2.0","MIKI Yoshihito"),
("Samsung Galaxy Watch","SAMSUNG Galaxy Watch (5).jpg","CC BY-SA 4.0","Dinkun Chen"),
("Garmin smartwatch","Forerunner 265.jpg","CC0","3r1ccc"),
("Echo Dot","Echo Dot (3rd Gen) 01.jpg","CC0","Samuel Wiki"),
("Echo Show","Amazon Echo Show in white.jpg","CC BY 4.0","Daylen"),
("Apple iPhone","IPhone 16 packaging (2025-12-01).jpg","CC0","Olgierd Rudak"),
("Samsung Galaxy S series","Samsung Galaxy S24 (webtekno) 008.png","CC BY 3.0","webtekno"),
("Samsung Galaxy A series","Samsung Galaxy A55 5G 2024.jpg","CC BY-SA 4.0","Captainmorlypogi1959"),
("Google Pixel","Pixel 9 & Pixel 9 Pro Hands-On Impressions (ShoAndTech) (2160p 24fps VP9 LQ-160kbit Opus)-00.02.08.000.png","CC BY 3.0","ShoAndTech"),
("OnePlus smartphone","OnePlus 6 Front1.jpg","CC BY 4.0","Pahkiqaz"),
("Xiaomi Redmi Note","Redmi Note 11 front.jpg","CC BY-SA 4.0","Maksdroider"),
("Apple iPad","IPad 10th Generation 2024.jpg","CC BY-SA 4.0","Captainmorlypogi1959"),
("Apple iPad Air","M2 iPad Air 13inti.jpg","CC BY-SA 4.0","Kyu3a"),
("Samsung Galaxy Tab S","20230729 삼성 갤럭시 탭 S9.jpg","CC BY-SA 3.0","Striker9498"),
("Kindle Paperwhite","2023 Amazon Kindle Paperwhite (2).jpg","CC BY-SA 4.0","Jacek Halicki"),
("Apple Pencil","Apple Pencil - iPad Pro (40144499833).jpg","CC BY-SA 2.0","Tony Webster"),
("Apple MacBook Air","M2 Macbook Air Starlight model.jpg","CC BY-SA 4.0","KKPCW (Kyu3)"),
("Apple MacBook Pro","Apple MacBook Pro (M3).jpg","CC0","Xkalponik"),
("Lenovo ThinkPad","Lenovo ThinkPad X1 Carbon Ultrabook.jpg","CC BY-SA 4.0","Elroygoh"),
("Dell XPS laptop","DELL XPS 13 and 15 (37080596413).jpg","CC0","Tinh tế Photo"),
("ASUS Zenbook","Asus Zenbook UX32V-8995.jpg","CC BY-SA 4.0","Raimond Spekking"),
("Chromebook","Chromebook laptop for Wikimedians 2.jpg","CC BY-SA 4.0","Rajeshodayanchal"),
("Logitech MX Master mouse","2017 Mysz komputerowa Logitech MX Master.jpg","CC BY-SA 4.0","Jacek Halicki")]
LIC={"CC0":"https://creativecommons.org/publicdomain/zero/1.0/"}
def licurl(l):
    if l in LIC: return LIC[l]
    k,v=l.split()[1],l.split()[2]; return f"https://creativecommons.org/licenses/{k.lower()}/{v}/"
def thumb(fn,w=500):
    f=fn.replace(" ","_"); h=hashlib.md5(f.encode()).hexdigest(); q=urllib.parse.quote(f)
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{w}px-{q}"
if __name__=="__main__":
    wide=set(json.loads(sys.argv[2])) if len(sys.argv)>2 else set()
    p=sys.argv[1]; d=json.load(open(p)); by={i["name"]:i for i in d["items"]}
    for name,fn,lic,art in S:
        it=by[name]; f=fn.replace(" ","_")
        it["photo"]={"url":thumb(fn),"credit":{"author":art,"license":lic,"licenseUrl":licurl(lic),"source":"https://commons.wikimedia.org/wiki/File:"+urllib.parse.quote(f)}}
        if name in wide: it["photo"]["fit"]="contain"
    json.dump(d,open(p,"w"),ensure_ascii=False,indent=1); print("updated",len(S))
