# SKV1 şehir veri biçimi

Dosyalar: `paris`, `istanbul`, `londra`, `newyork`, `kapadokya` (`.bin.gz`, gzip). Çözücü: `src/sehir-veri.js`.
`alpler.bin.gz` SKV1 değildir; biçimi en alttadır.

```js
import { sehirCoz } from './sehir-veri.js';
const sehir = await sehirCoz(bayt);   // Uint8Array | ArrayBuffer | base64 dizgisi (gzip'li ya da açık)
```

## Koordinat

Metre; x = doğu, y = yukarı (deniz 0), z = güney. (0,0) = `merkez`.
`x = (boylam - merkez.lon) * metreDerece.lon`, `z = -(enlem - merkez.lat) * metreDerece.lat`.

## İkili düzen (gzip açıldıktan sonra)

`varint` = işaretsiz LEB128. `zz` = zigzag varint (v>=0 → 2v, v<0 → -2v-1). `u8` = bir bayt.

1. `"SKV1"` (4 bayt)
2. `varint n` + n bayt UTF-8 JSON başlık:
   `{ad, merkez:{lat,lon}, metreDerece:{lat,lon}, sinir:{minX,maxX,minZ,maxZ}, birim:0.5, karo:500,
   yukseklik:{x0,z0,adim,nx,nz,birim:0.5}, sayilar:{bina,yol,su,park,orman}, adlar:[köprü adları]}`
3. Yükseklik: `nx*nz` adet `zz`, satır satır (z dışta, x içte). Değer = tahmin + zz;
   tahmin = sol + üst - sol_üst (ilk satırda sol, ilk sütunda üst, ilk örnekte 0). Metre = değer * yukseklik.birim.
4. `su`, `park`, `orman`: her biri `varint halkaSayısı` + halkalar. Katmanın başında kalem (0,0).
5. Yollar: `varint n`; her yol: `u8 tur`, `u8 bayrak` (bit0 = köprü), `u8 genişlik` (birim), `varint adNo`
   (0 = yok, yoksa adlar[adNo-1]; yalnız köprülerde), halka biçiminde nokta dizisi. Kalem tüm yollar boyunca sürer (başta 0,0).
6. Binalar: `varint karoSayısı`; her karo: `zz ix`, `zz iz`, `varint binaSayısı`. Kalem karonun köşesi
   (`ix*karo/birim`, `iz*karo/birim`) ile başlar, karo içinde sürer. Her bina:
   - `u8 tur`
   - `u8 bayrak`: bit0-3 çatı, bit4 building:part, bit5 alt yükseklik var, bit6 delik var
   - `varint yükseklik` (birim), [bit5: `varint altYükseklik`], [bit6: `varint delikSayısı`]
   - dış halka (karo kalemi), delikler (dış halkanın son noktasından başlayan ayrı bir kalem; delikler arasında sürer)

**Halka / nokta dizisi:** `varint n` + n çift `(zz dx, zz dz)`; her nokta kalemi ilerletir. Metre = kalem * birim.
Kapalı halkalarda ilk nokta tekrarlanmaz.

Numaralar:
- yol türü: motorway, trunk, primary, secondary, tertiary, unclassified, residential, living_street, pedestrian, demiryolu
- bina türü: genel, konut, ev, ticari, ofis, sanayi, dini, cami, kamu, kule, depo, tarihi
- çatı: duz, besik, kirma, piramit, kubbe, sogan, mansard, yuvarlak, tek_egim, koni

## Çözülmüş nesne

| alan | içerik |
|---|---|
| başlık alanları | `ad, merkez, metreDerece, sinir, birim, karo, sayilar, adlar` |
| `yukseklik` | `{x0, z0, adim, nx, nz, veri: Float32Array}`; `veri[r*nx+c]` noktası `(x0+c*adim, z0+r*adim)` |
| `h(x,z)` | çift doğrusal zemin kotu; su üstünde su yüzeyi kotu |
| `su, park, orman` | `Float32Array [x0,z0,x1,z1,...]` halkaları; **tüm liste birlikte çift-tek (evenodd)** kuralıyla doldurulur (adalar/delikler ayrı halkadır) |
| `suMu(x,z)` | su içinde mi (doğrusal tarama; çok sık çağrılacaksa bir ızgaraya pişirin) |
| `yollar` | `{tur, kopru, genislik, ad, nokta: Float32Array}` |
| `binalar` | `{tur, cati, parca, yukseklik, altYukseklik, dis, delikler}`; dizideki indeks = bina kimliği |
| `karolar` | `{ix, iz, x, z, bas, son}`: `binalar[bas..son-1]` bu 500 m karoda (merkezine göre) |

- `yukseklik` zeminden çatıya metredir (mutlak kot değil); `altYukseklik` > 0 ise hacim o kottan başlar.
  Bina tabanı için `h()` kullanın.
- `(x,z)` düzleminde shoelace alanı (`Σ x_j*z_i - x_i*z_j`, j = önceki) dış halkada pozitif, delikte negatiftir.
- `sinir` dışında bina/yol/su yoktur (kenara taşan birkaç parça olabilir); yükseklik ızgarası her yönde ~1,5 km daha taşar.
- Kapadokya yalnız yükseklik içerir (diğer listeler boş, `sinir` = ızgara alanı).

## Nasıl üretildi (yaklaşıklıklar)

- Su: 4 m raster (su poligonları + coastline'ın sağ tarafı), sonra kontur; 150 m² altı atılır. Sürekli akarsu çizgileri (poligonu olmayan dereler) yok.
- Zemin: terrarium z12, 30 m ızgara. Şehirlerde bina tümsekleri morfolojik açma + bulanıklaştırmayla silindi,
  kara en az 1 m; deniz 0. Her su kütlesi yalnız kendi hücrelerinden kot alır (deniz ya da komşu su sayılmaz): göl/havuz tek
  düz kot (kendi en alçağı), akarsu (1,5 km'den uzun ya da 400 m'den uzun ve 8 m'den çok eğimli) 180 m çevresindeki kendi en alçağı.
- Yükseklik: `height`, yoksa `building:levels*3.2+1`, yoksa şehir ortalaması (Paris 18, İstanbul 12, Londra 11, New York 14 m)
  × konuma bağlı deterministik gürültü; tür/alan düzeltmeli. Etiketsiz bina dışı yapılar: mendirek 2 m, iskele/duba/yüzen ev 4,
  gemi 8, sera/konteyner/tuvalet 3,5, viyadük 7, köprü 5-8 m (alt-üst). `height=0` yazılmış bina 4 m; `height<=0` parça atılır.
- Yeraltı yapıları atıldı (`location=underground`, `man_made=tunnel`, yalnız eksi katlı, yer üstü ölçüsü olmayan `layer<=-2` ve
  `layer<0` istasyon). `layer=-1` tek başına yeraltı sayılmaz. Kural: `arac/veri/sehirler.mjs` `yeraltiMi`.
- `building:part` parçaları dış hattın gerçekten (üst üste binenler bir kez sayılarak) %55'inden fazlasını örtüyorsa dış hat atılmıştır (hattın tavanından yukarıda başlayan
  parçalar sayılmaz; Tower Bridge ayağı = 0-9 m hat + 9-47 m parça). Kalan hatla aynı tavanı paylaşan parça (±0,5 m) da atılır.
- Sadeleştirme: bina 0,7 m, yol 1 m, su 3,5 m, yeşil 4 m; nicemleme 0,5 m.
- Tüneller alınmadı.

## simgeler.json

`{sehir: [{ad, tur: bina|kopru|alan|nokta, x, z, yon, genislik, derinlik, taban, yukseklik?, binalar, iz, eslesme}]}`
(kapadokya'daki `nokta` türünde yalnız konum vardır: `binalar` ve `iz` yok)

- `yon`: three.js `rotation.y` (radyan); modelin yerel +x ekseni yapının uzun eksenine denk gelir.
- `genislik` (uzun) / `derinlik`: en küçük çevreleyen dikdörtgen. Köprüde genislik = OSM köprü yollarının uzunluğu,
  derinlik = tabliyenin ortalama eni (`man_made=bridge` alanı; yoksa yol eksenlerinin açıklığı + en geniş yol).
- `binalar`: özel model konunca gizlenecek `binalar` indeksleri; `bina`, `alan` ve `kopru` türlerinin hepsinde vardır.
  Üye: alanının yarısından çoğu simgenin dış hattında kalan her bina ve parça, bir de üyeler kalkınca havada desteksiz
  kalan bitişik parçalar. `alan` ve `kopru`da dış hat yoktur, üyeler `arac/veri/simge-listesi.mjs`'teki `daire`
  (`[enlem, boylam, yarıçap m]`) ya da `cokgen` ile seçilir. Yalnız `galata_koprusu`nun listesi boştur (OSM'de binası yok).
- `iz`: üyelerin yer izi halkaları `[[x, z, x, z, ...], ...]`; gizleyince boşalan yer. Modelin oturacağı sınır budur.
- `x, z, yon, genislik, derinlik`: ana gövdeden (en büyük hattın %40'ından küçük ek yapılar sayılmaz). `taban`: üyelerin
  alan ağırlıklı ortanca zemini; köprüde ve binası olmayan simgede (x,z) su/zemin kotu.
- Köprülerde üyeler kuleler, ankrajlar ve kapı binalarıdır; tabliye bina değildir (oyunda `kopruler: [{ ad, gizle: true }]`).
  Alçak yaklaşım rampalarının yanındaki ve altındaki gerçek binalar üye değildir, yerinde kalır.
- Üye sayılmayan benzer adlı komşular: Hôtel du Louvre (#40568), Oratoire, Carrousel takı; London Bridge istasyonu
  (#29653, #29658) ve Shard Place; St Paul's School; One Rockefeller Plaza. `arac/veri/test.mjs` bir bölümünü denetler.
- `invalides` bütün yapıdır, `invalides_kubbe` yalnız Dôme kilisesi (onun alt kümesi): yalnız kubbeyi modelleyen ikincisini gizler.
- `eslesme`: `ad` (OSM adıyla), `koordinat` (bilinen koordinattaki bina), `yalniz_koordinat` (yalnız konum).
- `ozgurluk_heykeli`: `binalar` ve `yukseklik` (46,9 m) yalnız yıldız kale ile kaidedir, OSM'de heykelin kendisi yok.
  Heykel (yaklaşık 46 m, meşaleyle zeminden 93 m) özel modelle kaidenin üstüne konmalı.
- `suleymaniye`: 10 kayıt; ana gövde (0-20 m, çatı düz), içinden yükselen kubbe kütlesi (0-53 m) ve 4 minare (55 m, her biri
  12 m'lik kaide hattıyla). Yarım kubbeler ve kubbe biçimi yok, özel model gerekir.
- `topkapi`: 2.-4. avlulardaki tüm binalar (elle çizilen alan, `arac/veri/simge-listesi.mjs`); çoğunun yüksekliği tahmindir.

## alpler.bin.gz

Alpler haritasının arazisi; yalnız yükseklik içerir (göl, orman, köy ve yolları `src/haritalar/alpler.js` kurar). Başlığı yoktur.

- gzip içinde 1025 × 1025 adet işaretli 16 bit tamsayı (küçük uçlu), satır satır (z dışta, x içte). Aralık 20 m, kenar 20 480 m; birim desimetre.
- Fark kodlu: `değer = fark + sol + üst - sol_üst` (ızgara dışı 0). Metre = değer / 10. Çözen kod `alpler.js`'in `kur` işlevindedir.
- Harita merkezi (0,0) ızgaranın ortasıdır; x doğu, z güney. Negatif değerler göl tabanıdır.
- Gerçek dünya verisi değildir. Asıl arazi `alp-kanatlari/arac/arazi-pisir.mjs`'te üretilir: sabit tohumlu gürültü, tektonik yükselme, nehir aşınması ve
  heyelan açısı (2048², 10 m, iki yönde döşenebilir). `node veri/alpler-uret.mjs` bunu 3 × 3 ağırlıklı ortalamayla 20 m'ye indirir ve vadi ortaya
  gelsin diye x'te 640 m kaydırır; yanında `../alp-kanatlari/src/{arazi.bin,arazi.json,yukseklik.js}` ister.
