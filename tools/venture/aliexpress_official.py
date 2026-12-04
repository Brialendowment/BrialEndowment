# Branded originals from verified AliExpress brand stores (4 Dec 2026).
# Verified stores (store page title + outside source): UGREEN Official Store 1100398072, ORICO Official Store 1100438523,
# Vention Official Store 1100719224, UNI-T Official Store 1101258674. Tracking ID be_site.
import json,sys
CD="Computers & devices";G="Gadgets";L="Electrical & electronics";C="Construction & site"
MA="Monitors & accessories";ST="Storage & printing"
STORE={"UGREEN":"UGREEN Official Store","ORICO":"ORICO Official Store","Vention":"Vention Official Store","UNI-T":"UNI-T Official Store"}
A=[
("UGREEN",3223,"UGREEN Hyper-Fast Scroll wireless mouse",CD,MA,"mouse","Sfcac1fbe5ce54f53af5923caa8bdf50cB.jpg","_c4VeVn89"),
("UGREEN",1453,"UGREEN M.2 NVMe and SATA SSD enclosure, 20 Gbps",CD,ST,"ssd","S033141aa9ba74824950a370e26ffa35aA.jpg","_c40u8Q2H"),
("UGREEN",1190,"UGREEN Uno USB-C hub 6 in 1, 4K 60 Hz",CD,MA,"dock","S9e7b9f8a11ad4a5f915b02e6b69f65bb4.jpg","_c4OAbEsZ"),
("UGREEN",1174,"UGREEN dual HDMI USB-C hub 10 in 1",CD,MA,"dock","Sd2fc384a9dbd466fa147a786fdcff31bp.jpg","_c3OPGRdX"),
("UGREEN",991,"UGREEN Max5c ANC wireless headphones",G,"Audio","headphones","S1f96644965634efaa9161fe1a9a4d296E.jpg","_c3pcDALn"),
("UGREEN",889,"UGREEN 240 W USB-C cable with power display",CD,MA,"cable","Sd98dd86768434e43bc67a7182dec8554I.jpg","_c4kGuUiz"),
("UGREEN",708,"UGREEN USB-C to USB-A OTG adapter",CD,MA,"adapter","Saf033202d8b0453083f1948fdcb85a84W.jpg","_c3ipZ3iv"),
("UGREEN",420,"UGREEN USB-C microSD card reader",CD,ST,"usb","S41f48c55811f4c678ed1cfd9108f8fe3C.jpg","_c36UxtX7"),
("UGREEN",274,"UGREEN WS220 Dots wireless earbuds",G,"Audio","earbuds","Sc6a5787d91644920b5ffa045b140718dD.jpg","_c3iE7CiV"),
("UGREEN",306,"UGREEN foldable aluminium laptop stand",CD,MA,"stand","S4e7ada4785c7496ca6d6e437d165a620K.jpg","_c3Wpusgt"),
("UGREEN",267,"UGREEN USB-A to USB-C adapter",CD,MA,"adapter","S04af82d34da34250b0a133ae30094c14h.jpg","_c2Q9bDU5"),
("UGREEN",236,"UGREEN USB-C to USB-B printer cable",CD,ST,"cable","Se9a04473262e4f6baad2f9c16d4105049.jpg","_c3buZEy1"),
("UGREEN",207,"UGREEN vertical laptop stand, aluminium",CD,MA,"stand","Saa41a9126ab948658771cb6f7c183d1dr.jpg","_c3Z1UEu1"),
("UGREEN",112,"UGREEN USB-C to 3.5 mm sound card adapter",CD,MA,"adapter","Sf26f0bdc02244fa4a409207f9b898595O.jpg","_c4NUzNKh"),
("UGREEN",115,"UGREEN semi open USB-C wired earbuds",G,"Audio","earbuds","S0703e1238d0d458ca89bb47f5dd9c7abf.jpg","_c36HsRa1"),
("UGREEN",86,"UGREEN 10 Gbps USB-C hub with HDMI and Ethernet",CD,MA,"dock","S5918f357b44848e69e6aa337e574cd70w.jpg","_c3OWDmXX"),
("ORICO",205,"ORICO cable wrap travel power strip, 65 W GaN",G,"Power & charging","charger","S7c225c0adaac44dc877d4ffbf16290f5r.jpg","_c3ZJGWGD"),
("ORICO",137,"ORICO 2.5 inch hard drive caddy",CD,ST,"hdd","Sbd94167220b849458714d2df33825c71q.jpg","_c3GXgo5T"),
("ORICO",115,"ORICO V3 256 GB microSDXC card",CD,ST,"ssd","S766e8defdcd5405f9c3e25741d0cb968w.png","_c4O6ZrBb"),
("ORICO",69,"ORICO 2.5 inch SATA to USB-C drive enclosure",CD,ST,"hdd","S54e095394c6c4965aed4a56806ffacc2m.jpg","_c37xcu8h"),
("ORICO",62,"ORICO USB 3.0 hard drive docking station",CD,ST,"hdd","S7a7d665c616b4f218d2b766d6d7635eb7.jpg","_c3iIAZYV"),
("ORICO",42,"ORICO 3 port USB 3.0 hub",CD,MA,"usb","Sd2a9dbf82b284f7c8169b240c383c924W.jpg","_c3u8cTLj"),
("ORICO",65,"ORICO 7 port industrial aluminium USB 3.0 hub",CD,MA,"usb","S7657841b1ebc488bac2631032228e660f.png","_c4aMecfX"),
("ORICO",45,"ORICO USB4 40 Gbps NVMe enclosure",CD,ST,"ssd","Sa3cf7afe321f4e579af67a24c3879445p.png","_c3TYZJsV"),
("ORICO",12,"ORICO powered USB 3.0 hub",CD,MA,"usb","S2e8c3675dacf4f0b827d9afcb190af93N.png","_c3S8tlxj"),
("ORICO",13,"ORICO USB-C hub with built in SSD enclosure",CD,MA,"dock","S2974fa06bc0a47b9b0dfa001964304b2j.png","_c4csqFXx"),
("ORICO",25,"ORICO 3.5 inch external hard drive enclosure",CD,ST,"hdd","S486e9ba1393c46c3afab67033abc20b40.jpg","_c4mqu7Eh"),
("ORICO",20,"ORICO 3.5 inch HDD docking station with cooling fan",CD,ST,"hdd","Sb68f7b5701494979ace57f748f296d6dw.jpg","_c3MRkjYN"),
("ORICO",19,"ORICO dual bay docking station with offline clone",CD,ST,"hdd","S6cbc7befa11245de859500c386f394e09.jpg","_c2JGfFwD"),
("ORICO",25,"ORICO foldable aluminium laptop riser",CD,MA,"stand","S9e39c91ecbfd4fd69f3a8b1e19c1448dS.jpg","_c4nSkGw9"),
("ORICO",6,"ORICO 2.5 inch SATA III internal SSD",CD,ST,"ssd","S357a2f3a9f16449aa1d0586de15a809fr.png","_c4pgwLUH"),
("ORICO",16,"ORICO dual bay docking station, 2.5 and 3.5 inch",CD,ST,"hdd","S4f538fe7dfc74f0e8685b96109468b298.jpg","_c4UeQzDr"),
("ORICO",17,"ORICO 25 W desktop power strip with USB-C",G,"Power & charging","charger","S017f9229d41e46a69f82c3cc59e70ae3K.jpg","_c4equxNr"),
("Vention",492,"Vention DisplayPort 1.4 cable, 8K 60 Hz",CD,MA,"cable","S775a6fbe27ba4c618277b823e214372b7.jpg","_c4pEy1Hf"),
("Vention",480,"Vention USB-C hub with HDMI and Ethernet",CD,MA,"dock","S0018cd0a9e504dde9f5eb12a6b909df1M.jpg","_c3HiHj6t"),
("Vention",438,"Vention 4 port USB 3.0 hub",CD,MA,"usb","S4662700c2bd642f58f8d90112ab4034c6.jpg","_c2JhrsY1"),
("Vention",333,"Vention Thunderbolt 4 plug in dock, 6 in 2",CD,MA,"dock","S8d0c4806835f4662ad257e9c7e3674e6a.jpg","_c4sub3DB"),
("Vention",418,"Vention 240 W magnetic USB-C cable",CD,MA,"cable","S3f0ba70ca23e4ba89052b5314ce6cef3p.jpg","_c3QCKFOD"),
("Vention",224,"Vention Cat 7 Ethernet cable",CD,MA,"cable","Sdbfb6c1304e342e98fc34bffc085160fZ.jpg","_c4bj28Fn"),
("Vention",219,"Vention USB-C 3.2 cable, 10 Gbps 100 W",CD,MA,"cable","Seb9bd98ae560479b97cb1e4ab0baa8d5A.jpg","_c3zYeKl7"),
("Vention",113,"Vention USB-C to mini USB cable",CD,MA,"cable","Sdc92171446d143918d09501e8a253fa3g.jpg","_c3DQK6EV"),
("Vention",138,"Vention VGA to HDMI adapter",CD,MA,"adapter","Scbb5142e625b4f568f32639de29330bep.jpg","_c3zmMEQN"),
("Vention",73,"Vention USB-A to USB-C OTG adapter",CD,MA,"adapter","S36d9e611a11947f0819abe4d43d064fcn.png","_c4oEYB7b"),
("Vention",103,"Vention Cat 8 Ethernet cable, 40 Gbps",CD,MA,"cable","S03ed701c9b234019ac6578da955a747c6.jpg","_c2wjUFhn"),
("Vention",83,"Vention 20000 mAh 100 W power bank",G,"Power & charging","powerbank","Sdc6268807c6e4a1f9bb2c0cd3e173870l.jpg","_c32x2GWd"),
("Vention",74,"Vention USB-C to USB 3.0 OTG cable",CD,MA,"adapter","H8af325e8d4fa45b18140f6004e2a56ce4.jpg","_c3ko0F9r"),
("Vention",56,"Vention 8K HDMI 2.1 cable",CD,MA,"cable","Sf3f1843b1f9141f6803d82b08a6bec5bb.png","_c36QkNy9"),
("Vention",54,"Vention Cat 6A slim Ethernet cable",CD,MA,"cable","H46a7139318fe4d0dbfde06fd0031f0dfn.jpg","_c38QhCFB"),
("Vention",50,"Vention right angle HDMI adapter",CD,MA,"adapter","S8793077a1b2d49c7a77075d1709e44b7z.jpg","_c3dJJuop"),
("Vention",70,"Vention USB 3.0 hub with switches",CD,MA,"usb","S40bb4d08d5d941d28e3aff17aac85340R.jpg","_c34jfz4V"),
("UNI-T",30,"UNI-T UT-L72 multimeter test leads, 10 A 1000 V",L,"Workbench","multimeter","S5aa6334ccb374a1ca2cabfffab979d4cN.jpg","_c4KZjbLL"),
("UNI-T",10,"UNI-T UT301 infrared thermometer",C,"Inspection & testing","irgun","Sc4f9c6feb9f84ca1a71831b54106cdd4O.jpg","_c3euECpx"),
("UNI-T",9,"UNI-T UTR-L100KS-H Kelvin test clips",L,"Workbench","clamp","Sb30c1b717ee340899d82c3285bb73c930.jpg","_c3iteHGN"),
("UNI-T",7,"UNI-T UT377A wood moisture meter",C,"Inspection & testing","moisture","S74509a9c6a49409a88a922bdc5657d62b.jpg","_c4Oftd33"),
("UNI-T",3,"UNI-T UPO1000HD digital oscilloscope",L,"Meters & testers","scope","S085cea029bea43a988fcec4a14f49b421.jpg","_c3enOs9T"),
("UNI-T",4,"UNI-T UT219 true RMS clamp meter",L,"Meters & testers","clamp","S63765aa91a284612b8212f00bca8f0c5X.jpg","_c3QSwyUh"),
("UNI-T",3,"UNI-T UT303D+ industrial infrared thermometer",C,"Inspection & testing","irgun","S6802904ad2c8454e84df7407a5d5903bF.jpg","_c3njcWPP"),
("UNI-T",3,"UNI-T UT216 600 A clamp meter",L,"Meters & testers","clamp","S2d3fbf5ef17a41e1885b1eb63e946156w.jpg","_c3kGnWYt"),
("UNI-T",3,"UNI-T UTi260M thermal camera for smartphones",C,"Inspection & testing","thermal","S73b1dcea9ed74edba024260a94920191f.jpg","_c3kBaf4H"),
("UNI-T",2,"UNI-T UT123 mini digital multimeter",L,"Meters & testers","multimeter","S512a509cde044e4cb51eab3232cf6d88O.jpg","_c3uoMXQZ"),
("UNI-T",2,"UNI-T MSO1000HD 4 channel oscilloscope",L,"Meters & testers","scope","S9e3e36b060fe4959bbdc740c54beb6eeN.jpg","_c4LnSOqN"),
("UNI-T",2,"UNI-T UT131 series digital multimeter",L,"Meters & testers","multimeter","Sf701329a546f4002ae5c7910334c2469l.jpg","_c4qEzxm1"),
("UNI-T",2,"UNI-T UT-P04 100 MHz oscilloscope probe",L,"Workbench","scope","HTB1zGhUXwCYW1JjSZFCq6AxLVXar.jpg","_c4c6jZtf"),
("UNI-T",2,"UNI-T UTD2202CEX+ 200 MHz oscilloscope",L,"Meters & testers","scope","S50a976a52a3e4dceb37d8d71427e03c98.jpg","_c3q0VKzT"),
("UNI-T",0,"UNI-T UT25A circuit breaker finder",L,"Meters & testers","tester","Sb94e0bbdaeac4401882d861b44e14d3bs.jpg","_c3zupnat"),
("UNI-T",1,"UNI-T UT15B MAX voltage tester",L,"Meters & testers","tester","S3a49224cb79f4507a2f94e2ea767e56e7.jpg","_c3DGc7IZ"),
]
def img(f):
    ext=f.rsplit(".",1)[1]; return f"https://ae-pic-a1.aliexpress-media.com/kf/{f}_480x480.{'jpg' if ext in ('jpg','jpeg') else ext}"
def items():
    return [{"id":f"vc-ao-{n:03d}","category":cat,"sub":sub,"name":name,"link":"https://s.click.aliexpress.com/e/"+code,"sketch":sk,
             "source":"aliexpress","brand":b,"store":STORE[b],"tagline":"Sold by the "+STORE[b]+" on AliExpress.","photo":{"url":img(f),"source":"aliexpress"},"rank":30+min(8,s//400)}
            for n,(b,s,name,cat,sub,sk,f,code) in enumerate(A,1)]
if __name__=="__main__":
    p=sys.argv[1]; d=json.load(open(p)); d["items"]=[i for i in d["items"] if not i["id"].startswith("vc-ao-")]+items()
    json.dump(d,open(p,"w"),ensure_ascii=False,separators=(",",":")); print(len(A))
