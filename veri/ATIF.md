# Atıf

Menüdeki "Atıflar" ekranı aşağıdaki `> ` satırlarını derlemede olduğu gibi alır (`src/eklentiler/arayuz.js`); metni yalnız burada değiştir.

> Harita verisi © OpenStreetMap katkıcıları, ODbL 1.0 (openstreetmap.org/copyright). OSM'den türetilen veriler de ODbL ile sunulur.
> Yükseklik verisi: Mapzen Terrain Tiles (AWS Open Data) — 3DEP, SRTM, GMTED2010, ETOPO1, EU-DEM ve Birleşik Krallık LIDAR verilerinden derlenmiştir.
> United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data: U.S. National Oceanic and Atmospheric Administration.
> Produced using Copernicus data and information funded by the European Union - EU-DEM layers.
> United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved.
> Etiketlenmemiş bina yükseklikleri tahmindir. Alpler haritası gerçek bir yer değildir; OpenStreetMap ya da başka dış veri içermez, arazisi bilgisayarda aşınma benzetimiyle üretildi.
> 3B çizim: three.js, © 2010-2026 three.js authors, MIT lisansı. Uçaklar, simgeler ve arayüz kodla çizildi.

## Dosya dosya

| Dosya | Kaynak | Lisans |
|---|---|---|
| `paris`, `istanbul`, `londra`, `newyork` `.bin.gz`, `simgeler.json` | OpenStreetMap (Overpass, `arac/veri/indirici.mjs`) + Mapzen terrarium z12 karoları | OSM kısmı ODbL 1.0; yükseklik yukarıdaki atıflarla |
| `kapadokya.bin.gz` | yalnız Mapzen terrarium z12 karoları | yukarıdaki atıflarla |
| `alpler.bin.gz` | dış veri yok: `alp-kanatlari/arac/arazi-pisir.mjs` sabit tohumlu gürültü ve nehir aşınması benzetimiyle üretti, `veri/alpler-uret.mjs` 20 m ızgaraya indirdi | üçüncü taraf lisansı ya da atıf zorunluluğu yok |

- `*.bin.gz` dosyalarındaki OSM türevi veri, ODbL altında türetilmiş veritabanıdır; dağıtılırsa aynı lisansla sunulmalı ve atıf korunmalıdır.
- `alpler.bin.gz` bu türetilmiş veritabanının parçası değildir: OSM verisi içermez, yordamsal üretilmiştir; ODbL koşulları ona uygulanmaz.
- Yükseklik atıflarının metni Tilezen `joerd` deposundaki `docs/attribution.md`'den alındı (24.12.2026): belgede ABD (New York) için 3DEP (U.S. Geological Survey), Birleşik Krallık (Londra) için data.gov.uk LIDAR Composite DTM (Environment Agency) yazıyor.
- Bina yüksekliklerinin etiketlenmemiş olanları tahmindir (bkz. BICIM.md).
- three.js'in MIT bildirimi derlenen sayfanın başına yorum olarak yazılır (`arac/derle.mjs`).
