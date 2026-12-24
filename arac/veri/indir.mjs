// Tüm ham veriyi önbelleğe indirir (önbellekte olan tekrar inmez).  node arac/veri/indir.mjs
import { overpass, overpassBolerek, yukseklikKaro, defter } from './indirici.mjs';
import { SEHIRLER, binaSorgusu, etiketSorgusu, yolSorgusu, alanSorgusu, yukAlani, YUK_Z, karoX, karoY, binaParcalari } from './sehirler.mjs';

for (const [ad, s] of Object.entries(SEHIRLER)) {
  const [g, b, k, d] = yukAlani(s);
  for (let x = Math.floor(karoX(b, YUK_Z)); x <= Math.floor(karoX(d, YUK_Z)); x++)
    for (let y = Math.floor(karoY(k, YUK_Z)); y <= Math.floor(karoY(g, YUK_Z)); y++) await yukseklikKaro(YUK_Z, x, y);
  if (s.yalnizYukseklik) continue;
  await overpass(`alan-${ad}`, alanSorgusu(s.alan));
  await overpass(`yol-${ad}`, yolSorgusu(s.alan));
  await overpass(`etiket-${ad}`, etiketSorgusu(s.alan));
  let i = 0;
  for (const p of binaParcalari(s.alan)) await overpassBolerek(`bina-${ad}-${i++}`, p, binaSorgusu);
  console.log(ad, 'bitti:', (defter.toplam / 1e6).toFixed(2), 'MB');
}
console.log('TOPLAM', (defter.toplam / 1e6).toFixed(2), 'MB');
