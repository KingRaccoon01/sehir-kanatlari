// Küçük örnek alanla ölçüm + aday dikdörtgenlerde bina sayımı.
import { overpass, defter } from './indirici.mjs';
import { binaSorgusu, SEHIRLER } from './sehirler.mjs';
await overpass('ornek2-paris', binaSorgusu([48.855, 2.330, 48.862, 2.342]));
for (const [ad, s] of Object.entries(SEHIRLER)) {
  if (!s.alan) continue;
  const j = await overpass('sayim-' + ad, `[out:json][timeout:120];way["building"](${s.alan});out count;`);
  console.log(ad, j.elements[0].tags);
}
console.log((defter.toplam / 1e6).toFixed(2), 'MB');
