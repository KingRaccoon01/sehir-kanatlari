# Şehir Kanatları: çekirdek sözleşmesi

Bu belge kodla birebir uyumludur. Çalışan örnek: `src/haritalar/_deneme.js` (yalnız testlerde yüklenir), `src/ucaklar/gezgin.js`.

## Komutlar
```
node arac/derle.mjs                      # index.html (tek dosya, file:// ile internetsiz açılır)
node arac/fizik-test.mjs                 # fizik + çarpışma testleri (tarayıcısız)
node arac/test.mjs kare CIKTI.png harita=deneme saat=gunbatimi x=0 y=300 z=0 bas=90 hiz=60 kamera=takip sure=1
node arac/test.mjs kare CIKTI.jpg harita=deneme kamera=sabit yer=-800,250,900 hedef=0,100,0 fov=60
node arac/test.mjs senaryo arac/senaryolar/ucus.mjs CIKTI_KLASORU     # gerçek tuşlarla tam uçuş
node arac/sehir-test.mjs [SAYFA.html] [paris,londra]  # şehir denetimi: pist, yaklaşma, halkalar, köprüler, gece çizim çağrısı, simge gizleme, sızıntı
node arac/test.mjs hiz harita=deneme x=0 y=300 z=0 sure=4             # kare süresi, çizim çağrısı, üçgen
node arac/test.mjs video CIKTI.mp4 harita=deneme saat=gece x=0 y=300 z=0 sure=10 [senaryo=DOSYA.mjs]
```
- **Kaynak değişince önce derle**; test aracı `index.html`'i açar (`sayfa=DOSYA.html` başka derlemeyi). `harita` yazılmazsa ya da `deneme` ise araç, deneme adasını da içeren sayfayı kendi geçici profiline derler; ada oyuncuya giden derlemede yoktur. Elle: `DENEME=1` ortam değişkeniyle `node arac/derle.mjs BASKA.html`. Kendi betiğinde `tarayiciAc({ deneme: true })`. Ortak seçenekler: `ucak= mod= saat= kalite= baslangic=KIMLIK en= boy=`. `y` yoksa uçak yerde başlar.
- Araç tarayıcıyı ağsız ve ayrı geçici profille (`%TEMP%/sehir-kanatlari-profil-N`, yeniden kullanılır) açar; yalnız kendi sürecini kapatır, aynı anda birden çok kez çalıştırılabilir. Konsol hatası varsa çıkış kodu 1.
- three `C:/Dev/threejs/node_modules`'ten çözülür (`NODE_MODULES` ile değişir). Paket indirme, `import()` (dinamik) kullanma.
- Senaryo dosyası: `export default async (t, { klasor, secenek }) => {}`. `t`: `baslat(sec) ilerlet(sn) bas(kod...) birak(kod...) tut(kod, sn) durum() js(ifade) kare(yol) sabitKamera(yer, hedef, fov) olc(kareSayisi)`. Kendi betiğinde: `import { tarayiciAc } from './test.mjs'`; `yeniProfil: KLASÖR` boş profille ilk açılışı (soğuk gölgelendirici önbelleği) dener; dönen `t`'de ayrıca `cdp hatalar kapat() kayitBasla(yol) kayitBitir()`; `canli: true` gerçek zamanlı açar (yoksa saat yalnız `ilerlet` ile yürür).

## Dosya düzeni ve kayıt
Şu klasörlerdeki her `*.js` derlemede **kendiliğinden** kaydolur (`export default` tanım; `_` ile başlayan yardımcı sayılır; `sira` küçük olan önce, yoksa 50). Ortak bir listeyi düzenlemek gerekmez, sayı sınırı yoktur.

`src/haritalar/` · `src/ucaklar/` · `src/modlar/` · `src/eklentiler/` (menü, HUD, ses...)

Çekirdek `src/cekirdek/` altındadır. Oyuna girmeyenler: `haritalar/_deneme.js` (test adası), artık kullanılmayan `ucaklar/_deneme-*.js`, `_yer-tutucu.js` ve `eklentiler/_gecici-arayuz.js`.

## Koordinat
Metre. **x doğu, y yukarı (deniz 0), z güney** (kuzey = -z), merkez (0,0). Yön `bas` hep pusula derecesi: 0 kuzey, 90 doğu; ileri = `(sin bas, 0, -cos bas)`. Model +Z ileri, +Y yukarı, +X sol.
Bir nesneyi `bas` yönüne çevirmek: ileri ucu +Z olan model için `rotation.y = (180 - bas) * π/180`, ileri ucu -Z olan için `-bas * π/180`.

## Harita
```js
export default { id, ad, aciklama, sira, async kur(b) { ...; return dunya; } };
```
`b`: `kok` (Group; her şeyi buna ekle), `carpisma` (CarpismaIzgarasi, doldur; `hazirla()`'yı çekirdek çağırır), `saat` ('gunduz'|'gunbatimi'|'gece'), `gece` (bool), `kalite` (`detay` 0..1, `golgeUzak`, ...; KALITELER satırı), `await veri(yol)` (ArrayBuffer), `await ilerle(0..1, 'metin')` (yükleme çubuğu; uzun işleri böl, aralarda çağır), `cizer` (WebGLRenderer), `anizotropi`.

`dunya` alanları:

| Alan | Zorunlu | Anlam |
|---|---|---|
| `zemin(x,z)` | evet | Tekerleğin basacağı yükseklik. Su üstünde su yüzeyi. **Çizilen ağla aynı** olmalı, her yerde sonlu sayı. Saniyede binlerce kez çağrılır: ucuz olsun, nesne üretme |
| `baslangiclar` | evet | `[{ id, ad, x, z, bas, hiz?, y?, yunus?, gaz? }]`; ilki varsayılan. `y` yoksa yerde başlar; `y` var `hiz` yoksa uçağın `seyirHizi`; `gaz` yoksa yerde 0, havada .7 |
| `sinir` | evet | Yarı kenar (m), kare alan. Dışarı uzaklaşırken `sinir` olayı, 800 m sonra uçak geri çevrilir; içeri dönen uçağa karışılmaz |
| `su(x,z)` | | true: temas kaza sayılır |
| `pistler` | | `[{ id, ad, x, y, z, bas, uzunluk, genislik }]` merkez + yön. Zemini pist boyunca `y`'de düz olmalı |
| `halkalar` | | Yarış rotası, sırayla: `[{ x, y, z, bas, r }]` (`bas`: geçiş yönü) |
| `engel(x,y,z,r)` | | Izgaraya sığmayan/hareketli engeller; ad ya da null |
| `ruzgar` | | `{ x, z }` m/sn (estiği yöne doğru hız) |
| `isik(saat)` | | SAATLER alanlarını ezer: `{ azimut, yukseklik, guc, ton:[r,g,b], gece, gorus, sisBoyu, bulut:{ortu,taban,tavan} }` |
| `yerRengi` | | Yansımalarda altta görülecek ortalama zemin rengi (hex) |
| `kare(dt, oyun)` | | Her karede (duraklatınca hayır) |
| `birak()` | | Ek kaynaklar. `kok` altındaki geometri/malzeme/doku kendiliğinden bırakılır; paylaşılan doku için `malzeme.userData.ortakDoku = true` |

Yükleme sırasında sahne çizilmez; gölgelendiriciler sonda `cizer.derle` ile kareyi dondurmadan derlenir. Harita+saat+kalite aynıysa `kur` yeniden çağrılmaz. Hata fırlatırsa menüye dönülür ve `hata` olayı çıkar.

**İkili veri:** `import yol from 'gomulu:veri/paris.bin.gz'` (yol proje köküne göre) derlemede gzip+base64 gömülür (zaten gzip ise olduğu gibi); `await b.veri(yol)` yalnız o an açar ve **açılmış** ArrayBuffer verir. İçe aktarılmayan dosya gömülmez.

**Çarpışma** (`b.carpisma`; ad verilmezse 'Bina'; 200 bin binada sorgu ~1 µs):
`prizma([x0,z0,x1,z1,...], y0, y1, ad)` (içbükey olur, delik yok) · `kutu(x, z, en, boy, donusRadyan, y0, y1, ad)` (`donus` = `mesh.rotation.y`) · `koni(x, z, r0, r1, y0, y1, ad)` (kule, kubbe, minare) · `cizgi(x0,y0,z0, x1,y1,z1, r, ad)` (köprü kablosu, eğik ayak). Köprü altı ya da kemer açıklığı için `y0`'ı yukarıdan başlat. Aynı sorguyu kameralar da kullanır.

**Hazır yardımcılar:** `cekirdek/arazi.js` `new YukseklikIzgarasi(Float32Array, n, boy)` ya da `.uret(n, boy, (x,z)=>h)`, `.yukseklik(x,z)`, `.agYap(malzeme, (x,z,h,normalY,renk)=>{}, parca)` · `cekirdek/su.js` `suMalzemesi({ renk, dalgaBoyu })` (yatay düzlem) · `cekirdek/pist.js` `pistGorunumu(pist, gece, anizotropi)`.

**Çizim kuralları**
- `MeshStandardMaterial`/`Physical` kullan: ortam ışığı `scene.environment`'tan gelir, ayrı ortam ışığı yoktur (Lambert/Phong gölgede simsiyah kalır). Işık ekleme; güneş/ay çekirdekte.
- Çıktı ölçeği: ışıksız `1` beyaza yakındır. Gece pencere/lamba `emissive` 1-3, küçük lamba 5-15 (ışıma kendiliğinden).
- Sis/hava perspektifi hazır malzemelerde kendiliğindendir. Kendi `ShaderMaterial`'inde: `import { HAVA } from cekirdek/hava.js`, `uniforms: { ...HAVA.uniforms }`, parça gölgelendiricisine `HAVA.glsl`, sonda `renk = sisUygula(renk, dunyaKonumu - cameraPosition)`; `fog: true` yazma. `GECE`, `ZAMAN`, `ISIK_YONU`, `ISIK_RENGI`, `ORTAM_ISIGI` makroları da gelir. Standart malzemede `onBeforeCompile` ile bunlar parça gölgelendiricide hazırdır.
- Bulut, derinliğe göre sonradan bindirilir: derinlik yazmayan saydam nesne uzaktaki bulutun arkasında kalır. Halka gibi önemli nesneler `depthWrite: true` olsun.
- Derinlik ters + 32 bit kayan (yakın .3, uzak 80 km). Aynı düzlemde iki yüzey çizme; yol/pist kaplamasını en az 5 cm kaldır.
- Bina kümelerini ~500-1000 m karelere birleştir (konumları kare merkezine göre yaz, mesh.position ile taşı) ki görüş ve gölge elemesi çalışsın. `InstancedMesh`'te `computeBoundingSphere()` çağır. Gölge düşürenlere `castShadow`, alanlara `receiveShadow`. Bütçe (Yüksek, 1080p, RTX 4060): `hiz` çıktısında p95 < 12 ms, çizim çağrısı < 600.

## Şehir simgeleri

Paris, İstanbul, Londra ve New York ortak motorla kurulur: `src/haritalar/_sehir.js` (akış) ve `_sehir-{alan,cephe,yapi,zemin,canli,kopru,dis}.js`. Şehre özgü her şey `<sehir>.js`
tanımındadır (cephe seçici, palet, pist, rota, tekneler, veri dışı coğrafya). Ünlü yapıların özel modeli `src/haritalar/_simgeler-<sehir>.js` dosyasına yazılır; şehir modülü onu zaten içe alır, başka dosyaya dokunmak gerekmez:

```js
export default {
  gizle: ['eyfel'],                 // veri/simgeler.json adları: o simgenin bütün genel binaları (çizim + çarpışma + yer izi) kalkar
  gizleBina: [1234],                // isteğe bağlı: tek tek bina dizini (veri dizini; dönüştürücü yeniden çalışırsa değişir)
  kopruler: [                       // OSM yol adına göre; her alan onu veren ilk kuraldan alınır, önce burası sonra şehir tanımı (yalnız `gizle` yazmak köprünün kotunu değiştirmez)
    { ad: /Tower Bridge/, gizle: true },          // genel tabliye, ayak, çarpışma ve yol çizgisi çizilmez (trafik ve lambalar tabliye kotunda kalır)
    { ad: /Galata Köprüsü/, aciklik: 6, ayakYok: true }, // genel tabliye kalsın; su üstü yükseklik (m) ver, ayaklarını kendin yap
    // düz tabliye (15 Temmuz, Tower Bridge): kuleler arası sabit `aciklik` kotu, rampa yalnız kulelerin dışında; `inis` = kuleden [uzaklık m, yol kotu]. Rampadaki aynı tür kara yolu da viyadük olur
    { ad: /15 Temmuz/, aciklik: 64, ayakYok: true, kule: [[x, z], [x, z]], inis: [[646, 52], [505, 43]] },
  ],
  kur(s) { return { kare(dt, oyun) {}, engel(x, y, z, r) {}, birak() {} }; }, // eşzamansız olabilir; dönüş ve alanları isteğe bağlı
};
```

`kur` binalar ve köprüler kurulduktan sonra, ağlar GPU'ya gitmeden önce bir kez çağrılır. `s` içeriği:

| alan | ne |
|---|---|
| `kok`, `carpisma`, `saat`, `gece`, `kalite`, `cizer`, `anizotropi` | haritadakiyle aynı. `kok`'a eklenen ağların geometri/malzeme/dokusu otomatik bırakılır; yalnız `uniforms` içinde duran dokuyu `birak()`'ta sen bırak |
| `simge(ad)` | simgeler.json kaydı: `x, z, yon (rotation.y), genislik, derinlik, taban, yukseklik, binalar, iz (boşalan yerin [x,z,...] halkaları)` (anlamları: veri/BICIM.md) |
| `bina(i)` | genel bina: `dis, delikler, tur, yukseklik, altYukseklik`, gerçek kotla `taban, tavan` |
| `kopru(/ad/)` | `[{ ad, genislik, tur, gizli, nokta: [[x, y, z], ...] }]`: yolun tabliye üst kotu, en çok 24 m arayla. Gidiş ve geliş ayrı yolsa birden çok kayıt gelir. Özel tabliyeni bu kota oturt: araçlar tam bu kotta gider |
| `zemin(x,z)`, `karaKotu(x,z)`, `suKotu(x,z)`, `su(x,z)` | çizilen yüzey; suda `zemin` su kotudur |
| `isik(x, y, z, [r,g,b], yanip)` | akşam/gece ışık noktası (doğrusal renk, sokak lambası ≈ `[1.5,.95,.5]`); `yanip` > 0: kırmızı ikaz gibi yanıp söner. Gündüz çağırmak zararsız |
| `yapi`, `malzeme` | ortak bina ağı: **ek çizim çağrısı yok**, gece pencereleri hazır. `yapi.yer(x,z)` (karo seç), `yapi.H = duvar yüksekliği`, `yapi.boya(malzeme.no('tas'), [r,g,b], tohum, cins, isik)`, sonra `duvar / dortgen / yatay / ucgen / kutu / koni / kubbe` (imzalar `_sehir-yapi.js`). Katmanlar: `cinko mansart kiremit arduvaz cakil beton siva tugla tas asfalt` ve şehrin `cepheler` listesi |

Kurallar:
- `gizle` simgenin bütün genel parçalarını kaldırır, komşu gerçek binalara dokunmaz. `kopru` ve `alan` türlerinde de çalışır (Tower Bridge kuleleri, London Eye); tabliye için ayrıca `kopruler: [{ ad, gizle: true }]` yaz. Listesi boş simgede konsola "gizle: X için genel bina yok" uyarısı düşer (şimdi yalnız `galata_koprusu`: `gizle`'ye yazma, `kopruler` yeter). Yalnız Dôme'u modelleyen `invalides_kubbe`'yi, bütün yapıyı modelleyen `invalides`'i gizler.
- `sehir-test` simge denetimini modellerin olmadan yapar: `#test` sayfasında `globalThis.sehirSimge = { gizle, gizleBina, kopruler, kur }` şehrin simge modülünün yerine geçer.
- `gizle` yazılınca simgenin yeri boş kalır; modelin zemine `s.zemin` ile otursun, çarpışmasını `s.carpisma` ile kendin ekle (kemer ve köprü altları açık kalsın: parça parça kutu/prizma).
- `yapi`'nin son parametresi `s` bölümdür: 0 (ORTAK) her uzaklıkta, 1 (AYRINTI) yalnız ~1 km'den yakında çizilir. Simge gövdesi 0, küçük süs 1.
- Gölgelendiricide `flat varying` kullanma: ANGLE/D3D11'de kare başına birkaç ms'ye mal oluyor.
- Yarış rotası ve başlangıçlar genel binalara göre denetlendi; rotanın en dar yarıçapı 2800 m'den büyük olmalı (200 m/s'de ~55° yatış). Modelini ekledikten sonra `node arac/sehir-test.mjs <sayfa.html> <sehir>` çalıştır; bütün satırlar "tamam" olmalı. Kalkış/iniş: `arac/senaryolar/sehir.mjs`.
- Bütçe: 1080p Yüksek'te p95 < 12 ms ve < 600 çizim çağrısı; şehirler simgesiz gece en çok ~450 çağrıda, kalan pay simgelerindir; tek simge için 5-10 çağrıyı geçme, tekrar eden parçaları birleştir ya da `yapi`'ye yaz.

## Uçak
```js
export default { id, ad, aciklama, sira, param, kokpit: { x, y, z }, takipMesafe: 13, kur(b) { return { kok, guncelle(dt, ucus, { kokpitte, gece }), birak?() }; } };
```
`b`: `{ kalite, cizer, anizotropi }`; `kur` async olabilir. `kok`'un konum ve dönüşünü çekirdek verir; köken ağırlık merkezidir. `guncelle` içinde `ucus.kumanda {yunus,yatis,sapma}`, `flap`, `takim` (0 toplu..1 açık), `devir` 0..1, `fren` kullanılır.

`param` (örnekler: `cekirdek/ucak-parametreleri.js` PERVANELI ~55-74 m/s, JET ~150-240 m/s). `...PERVANELI` ile yayıp farkı yazmak en kolayı:
- `kutle` kg, `kanatAlani` m², `aciklik`, `uzunluk` m, `seyirHizi` m/s (havada başlangıç hızı), `kumandaHizi` m/s (kumandaların tam etkili olduğu hız; stall'ın ~1.7-2 katı), `gSiniri`
- `cl0`, `clEgim` (1/rad), `stallAci` (derece), `cd0`, `oswald`, `havaFreni` (havada frenin ek sürüklemesi)
- `itki`: `{ tur: 'pervane', statik N, guc W, tepki sn }` ya da `{ tur: 'jet', statik N, tepki sn }`
- `flap`: `{ cl, cd, sure }` (tam flapta eklenen)
- `yunusHizi/yatisHizi/sapmaHizi` (kumandaHizi'nda azami rad/s), `yunusSuresi/yatisSuresi` (tepki sn), `yunusSertligi` (burun kararlılığı)
- `takim`: `{ toplanir, sure, cd, dayanim (m/s, üstü kaza), tekerlekler: [{ x, y, z, fren?, dumen? }] }`; `y` temas noktası. Yardım açıkken toplanır takım kendiliğinden iner/kalkar
- `govdeNoktalari`: `[{ x, y, z, dayanikli? }]` burun, kuyruk, kanat uçları, gövde altı; engele ya da yere hızla değen kaza yapar. `dayanikli` (kuyruk) hafif sürtmeyi bağışlar. Tekerlek yerdeyken hepsi zeminden yukarıda olmalı
- `yardim`: `{ yatis, tirmanis, dalis (derece), egimHizi (derece/sn) }`

Yeni parametre seti `arac/fizik-test.mjs`'teki `for` listesine eklenip geçirilmeli.

- `takim.tekerlekler[].dumen`: `true` burun tekeri, `-1` kuyruk tekeri (ters kırılır). Temas noktası görünen lastik tabanından ~13 cm (kuyrukta ~10 cm) aşağı yazılır: yaylar çöker, pist kaplaması zeminden 6 cm yukarıdadır.

**Uçaklar** (`src/ucaklar/`): `dagci` (kayaklı dağ uçağı, yavaş ve çevik), `gezgin` (alçak kanatlı gezi uçağı, hızlı ve ağır), `simsek` (jet, toplanır takım). Parametreleri `_parametreler.js`'te (saf veri), ortak model parçaları (gövde, kanat profili, menteşe, pervane, ışıklar, kokpit paneli) `_govde.js`'te. `_deneme-*.js` kayda girmeyen eski yer tutuculardır.

**Sesler** `src/eklentiler/ses.js`: oyun durumundan kendiliğinden üretilir; `temas kaza halka sonuc` olaylarını dinler (`halka`: `{ sira (1'den), toplam }`). Dinlemek için `node arac/ses-dok.mjs [KLASÖR] [sayfa=DERLEME.html] [ucak=...]` üç uçağın WAV'ını ve olay zamanlarını (`olaylar.txt`) döker. Yeni pervaneli uçak kendi motoru için `motorlar`'a, çarpma tınısı için `CARPMA`'ya aynı kimlikle satır ekler; yoksa `gezgin` / `simsek` kullanılır.

## Oyun nesnesi (`oyun`, sayfada `window.oyun`)
- `durum`: `menu yukleniyor ucus duraklat kaza sonuc`
- `haritalar ucaklar modlar` (tanım listeleri), `saatler kaliteler` (kimlik -> `{ ad }`)
- `await baslat({ harita, ucak, mod='serbest', saat='gunduz', baslangic? })` (`baslangic`: kimlik ya da nesne), `yenidenBasla() duraklat() devam() menuyeDon() komut(ad)`
- `ayar`, `ayarla({...})` (kalıcı): `kalite otomatikCozunurluk yardim tersYunus fareUcus ses(0..1) turbulans(0..1)`. Kalite değişimi harita ayrıntısına sonraki `baslat`'ta yansır. Varsayılanlar ve kayıt süzgeci `cekirdek/ayar.js`'te: türü ya da aralığı yanlış kayıt varsayılana döner
- `ucus` (yalnız oku; menüde ve yüklemede null olabilir): `p v q w` · `hiz` (hava hızı m/s) `yerHizi dikeyHiz irtifa` · `yukseklik` (zeminden ağırlık merkezine) · `g` yer tepkisi dahil (dururken 1) · `yon yunus yatis` derece · `alfa beta` radyan · `g gaz devir flap takim fren kumanda` · `yerde pistte stall sarsinti kaza` · `zaman` (bu uçuşun saniyesi)
- `poz { konum, donus }` ara değerli çizim konumu · `secim dunya ucak ucakTanimi` · `ortam.zemin/su/engel/pistBul(x,z)` · `stallHizi()` m/s · `kamera.mod`, `kamera.sec('takip'|'kokpit'|'yorunge'|'gecis')`, `kamera.sabitle([x,y,z],[hx,hy,hz],fov)`, `kamera.nesne` · `sahne` · `hava.saat`, `hava.zaman`
- `dinle(olay, is)` -> bırakma işlevi; `yay(olay, veri)`

| Olay | Veri |
|---|---|
| `durum` | `{ durum, onceki }` |
| `yukleme` | `{ oran 0..1, metin }` |
| `basladi` | `{ secim }` (her başlangıç ve yeniden başlama) |
| `kalkis` | `{ hiz, pistte }` |
| `temas` | `{ dikeyHiz (iniş sertliği, + aşağı), hiz, yatis, pistte }` |
| `stall` | `{}` |
| `kaza` | `{ neden: 'engel'|'su'|'sert'|'govde', ad?, hiz, dikeyHiz }` |
| `sinir` / `geriDonduruldu` | `{ disari }` / `{}` |
| `gorev` / `sonuc` | modun yaydığı / `bitir` verisi |
| `kamera` `ayar` `komut` `hata` | `{ mod }` `{ degisen }` `{ ad }` `{ ileti }` |

## Mod (halka yarışı, iniş görevi)
`export default { id, ad, aciklama, sira, baslangicSec?(oyun) -> başlangıç nesnesi, kur(oyun) -> { adim?(dt), kare?(dt), birak?() } }`

`kur` her başlangıçta ve yeniden başlamada çağrılır (`oyun.ucus` hazırdır); öncekinin `birak`'ı çalışır, sahneye eklenen nesneleri ve dinleyicileri orada kaldır. `adim` 1/120 sn sabit adımda çalışır (halka geçişi burada denetlenir). HUD için `oyun.gorev = { metin, hedef: { x, y, z } | null, satirlar?: [[ad, deger]] }` yaz ve `oyun.yay('gorev', oyun.gorev)`. Bitince `oyun.bitir({ basarili, baslik, satirlar: [[ad, deger]], puan? })`.

Mevcut modlar `serbest`, `yaris`, `inis`. Puan, halka geçişi ve skor kaydı DOM'suz `src/modlar/_puan.js`'te; sınaması `node arac/mod-test.mjs`.

- `uygun(dunya) -> bool` (isteğe bağlı): harita modu desteklemiyorsa menü o haritada seçtirmez (yüklenince öğrenip hatırlar). Harita tanımı `eksik: ['yaris']` yazarsa hiç yüklenmeden de kilitli olur. Desteklenmeyen haritada `baslangicSec`/`kur`, "Bu haritada ... yok." ile başlayan hata fırlatır.
- Kaza: `bitir` yalnız `ucus` durumunda çalışır; kazayı `kaza` olayından işle. `adim` içinde önce `oyun.ucus.kaza`'ya bak (olay, `adim`'dan sonra yayılır).
- `oyun.gorev` ek alanları: `sira` (sıradaki halkanın dizini; küçük harita rotayı buradan çizer), `suzulus: { dikey, yatay } | null` (-1..1 süzülüş göstergesi).
- Yayılan olaylar: `halka` `{ sira (geçilen halka, 1'den), toplam }`, `bildirim` `{ metin, iyi }` (HUD ortada kısa süre gösterir).
- `bitir` verisinde sonuç ekranının ayrıca çizdiği alanlar: `madalya` ('altin'|'gumus'|'bronz'), `yildiz` 0..3, `puan`, `rekor` (bool).
- Skorlar `localStorage['sehir-kanatlari.skor']`, anahtar `harita|mod|uçak`.

## Eklenti (menü, HUD, ses)
`export default { ad, sira, kur(oyun) -> { kare?(dt) } }`. Bir kez kurulur; `kare` her durumda her karede çağrılır. DOM `#arayuz` içine; doğrudan çocukları fare olaylarını alır, geçirgen olacaklara `pointer-events:none` ver.

Mevcut: `arayuz.js` (menü, yükleme, duraklatma, kaza, sonuç, ayarlar, Atıflar: metni `veri/ATIF.md`'nin `> ` satırları; klavye, fare ve oyun koluyla gezilir), `gosterge.js` (HUD, `#gosterge` tuvali; `bildirim`, `komut:gosterge`, `oyun.gorev` dinler/okur).

## Tuşlar (`event.code`, Türkçe Q/F'de aynı yer)
W/S gaz · oklar yunuslama (aşağı ok = burun yukarı) ve yatış · A/D dümen · F/R flap aç/kapa · Boşluk ya da B fren · G takım · C kamera, 1-4 doğrudan · fare sürükle bak, tekerlek uzaklık · N fareyle uçuş · Y yardım · P/Esc duraklat · Backspace yeniden · H göstergeyi gizle (`komut` `gosterge`). Oyun kolu: sol çubuk uçuş, sağ yatay dümen, tetikler gaz, A fren, B/LB flap, X kamera, Y yardım, RB takım, Start duraklat, Back/Select yeniden, yön tuşu aşağı gösterge. Menü ve ekranlarda: yön tuşları / sol çubuk gezinir, A seçer, B geri, menüde Start uçurur.
