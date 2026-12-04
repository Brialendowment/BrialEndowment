import json,re,math,csv,textwrap,datetime
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R="/home/claude/brialendowment/site/"
it=json.load(open(R+"venture-catalog.json"))["items"]
B=r'\b(Apple|iPhone|iPad|MacBook|AirPods|Samsung|Galaxy|Sony|Kindle|Echo|Fire TV|Garmin|Casio|TI-|HP|Dell|Lenovo|ASUS|Logitech|Fluke|Arduino|Raspberry|Google|Pixel|Motorola|OnePlus|Xiaomi|Amazon|Thermos)\b'
ph=[i for i in it if i.get("photo")]
gen=[i for i in ph if not re.search(B,i["name"]) and "rank" not in i]
NAVY=(10,22,40); GOLD=(201,169,97); CREAM=(244,240,232)
F="/usr/share/fonts/truetype/google-fonts/ofl/"
def dm(sz,w):
    f=ImageFont.truetype(F+"dmsans/DMSans[opsz,wght].ttf",sz)
    try: f.set_variation_by_axes([14,w])
    except Exception: pass
    return f
fh=ImageFont.truetype(F+"crimsontext/CrimsonText-SemiBold.ttf",74)
fe=dm(23,700); fb=dm(22,700); ft=dm(30,400); fbad=dm(19,700); fu=dm(24,500)
def star(d,cx,cy,R,w):
    pts=[]
    for k in range(16):
        r=R if k%2==0 else R*0.42; a=-math.pi/2+k*math.pi/8
        pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    d.line(pts+[pts[0]],fill=GOLD,width=w,joint="curve"); d.ellipse([cx-R*.18,cy-R*.18,cx+R*.18,cy+R*.18],fill=GOLD)
def wrap(d,t,f,W):
    words=t.split(); lines=[]; cur=""
    for w in words:
        s=(cur+" "+w).strip()
        if d.textlength(s,font=f)<=W: cur=s
        else: lines.append(cur); cur=w
    lines.append(cur); return lines
XMP=b'''<?xpacket begin="\xef\xbb\xbf" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" xmlns:dc="http://purl.org/dc/elements/1.1/" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia"><dc:creator><rdf:Seq><rdf:li>The Brial Endowment</rdf:li></rdf:Seq></dc:creator></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>'''
def make(p):
    im=Image.new("RGB",(1000,1500),NAVY); d=ImageDraw.Draw(im)
    # soft vignette
    for r in range(700,0,-10):
        c=tuple(int(NAVY[k]+(20*(1-r/700))) for k in range(3)); d.ellipse([500-r,560-r,500+r,560+r],fill=c)
    star(d,80,72,22,4); d.text((116,59),"THE BRIAL ENDOWMENT",font=fb,fill=CREAM)
    d.text((920-d.textlength("THE VENTURE",font=fb),59),"THE VENTURE",font=fb,fill=GOLD)
    photo=Image.open(R+p["photo"]["url"].lstrip("/")).convert("RGB").resize((860,860),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1,50,2))
    im.paste(photo,(70,130)); d.rectangle([69,129,930,990],outline=GOLD,width=2)
    bw=d.textlength("ILLUSTRATION",font=fbad)+28
    d.rectangle([86,948,86+bw,978],fill=(10,22,40)); d.rectangle([86,948,86+bw,978],outline=GOLD,width=1)
    d.text((100,952),"ILLUSTRATION",font=fbad,fill=CREAM)
    d.text((70,1030),(p["category"]+"  ·  "+p["sub"]).upper(),font=fe,fill=GOLD)
    y=1068
    for L in wrap(d,p["name"],fh,860)[:2]: d.text((70,y),L,font=fh,fill=CREAM); y+=80
    tl=p.get("tagline") or ("Picked for "+p["sub"].lower()+".")
    for L in wrap(d,tl,ft,860)[:2]: d.text((70,y+10),L,font=ft,fill=(214,208,196)); y+=40
    d.line([70,1418,930,1418],fill=(201,169,97),width=1)
    d.text((70,1432),"brialendowment.org/venture",font=fu,fill=CREAM)
    s="See it on Amazon"; d.text((930-d.textlength(s,font=fu),1432),s,font=fu,fill=GOLD)
    im.save(R+"venture/pins/"+p["id"]+".jpg",quality=86,optimize=True,progressive=True,xmp=XMP)
import sys
for p in gen: make(p)
json.dump([p["id"] for p in gen],open("/home/claude/pins/gen_ids.json","w"))
print(len(gen))
