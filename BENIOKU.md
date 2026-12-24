# Şehir Kanatları

Tarayıcıda çalışan uçuş oyunu: altı harita (Paris, İstanbul, Londra, New York, Kapadokya, Alpler), üç uçak, üç görev (serbest uçuş, halka yarışı, iniş görevi).

## Açmak

`index.html`'e çift tıkla. Kurulum ve internet gerekmez; dosya tek başına taşınabilir. Tarayıcıda WebGL 2 ve **donanım hızlandırma açık olmalı** (Brave: Ayarlar > Sistem). Oyun ağırsa Ayarlar'dan kaliteyi düşür. Dizüstünde fişe tak: pilde "en iyi güç verimliliği" kipi işlemciyi ve ekran kartını kısar, şehirlerin yüklenmesi birkaç kat uzar.

## Tuşlar

| Ne yapar | Klavye ve fare | Oyun kolu |
|---|---|---|
| Gaz | W / S | Sağ / sol tetik |
| Yunuslama ve yatış | Oklar (aşağı ok burnu kaldırır) | Sol çubuk |
| Dümen | A / D | Sağ çubuk |
| Flap aç / kapa | F / R | B / LB |
| Fren | Boşluk ya da B | A |
| İniş takımı (yalnız jet) | G | RB |
| Kamera | C ya da 1-4; fareyle sürükle bak, tekerlek uzaklık | X |
| Uçuş yardımı | Y | Y |
| Fareyle uçuş | N | Ayarlardan |
| Göstergeyi gizle | H | Yön tuşu aşağı |
| Duraklat | P ya da Esc | Start |
| Baştan başla | Backspace | Back / Select |

Menüde yön tuşları ya da sol çubuk gezinir, Enter / A seçer, Esc / B geri döner, Start uçurur.

Kalkış: F ile flap aç, W ile tam gaz, hızlanınca aşağı oku yumuşakça tut.

## Derleme ve test

Node ile, proje klasöründe. three.js ve rolldown `C:/Dev/threejs/node_modules`'ten gelir (`NODE_MODULES` ile değişir); tarayıcılı testler Brave'i görünmez, sessiz ve ağsız açar (`BRAVE` ile başka yol verilir).

```
node arac/derle.mjs                  # index.html'i üretir
node arac/fizik-test.mjs             # fizik ve çarpışma
node arac/mod-test.mjs               # puan, halka, kayıt
node arac/veri/test.mjs              # şehir verisi
node arac/sehir-test.mjs             # dört şehir (önce derle)
node arac/doga-test.mjs              # Kapadokya ve Alpler (önce derle)
node arac/test.mjs senaryo arac/senaryolar/ucus.mjs CIKTI_KLASORU   # test adasında tam uçuş
node arac/test.mjs senaryo arac/senaryolar/sehir.mjs CIKTI_KLASORU sayfa=index.html   # şehirlerde kalkış ve iniş
node arac/test.mjs senaryo arac/senaryolar/sinir.mjs CIKTI_KLASORU sayfa=index.html   # iniş görevi başlangıçları ve harita sınırı
```

Kod düzeni ve arayüzler `SOZLESME.md`'de, veri biçimi `veri/BICIM.md`'de, kaynak ve lisanslar `veri/ATIF.md`'dedir.
