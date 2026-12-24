// Şehir dikdörtgenleri [güney, batı, kuzey, doğu] ve sorgular.
export const SEHIRLER = {
  paris: { alan: [48.835, 2.228, 48.899, 2.364] },
  istanbul: { alan: [40.995, 28.940, 41.088, 29.076] },
  londra: { alan: [51.488, -0.156, 51.525, -0.008] },
  newyork: { alan: [40.685, -74.050, 40.775, -73.955] },
  kapadokya: { yalnizYukseklik: true, yukAlani: [38.580, 34.750, 38.700, 34.960] },
};

const ETIKET = '::id=id(), ::geom=geom(), b=t["building"], p=t["building:part"], h=t["height"], l=t["building:levels"], mh=t["min_height"], ml=t["building:min_level"], rs=t["roof:shape"], n=t["name"], mm=t["man_made"]';

export const binaSorgusu = (a) => `[out:json][timeout:180][maxsize:536870912];
(way["building"](${a});way["building:part"](${a}););
convert bina ${ETIKET};
out geom qt;
(relation["building"](${a});relation["building:part"](${a}););
out geom qt;`;

// binaSorgusu'nun istemediği katman/konum etiketleri: yalnız yeraltı adayları ve istasyonlar, geometrisiz
export const etiketSorgusu = (a) => `[out:json][timeout:180][maxsize:536870912];
(${['building', 'building:part'].flatMap((b) => ['"layer"~"^-"', '"level"~"^-"', '"location"', '"tunnel"', '"covered"'].map((f) => `way["${b}"][${f}](${a});`)).join('')}
way["building"~"^(train_station|transportation)$"](${a}););
out tags qt;`;

export const yolSorgusu = (a) => `[out:json][timeout:180][maxsize:536870912];
(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|motorway_link|trunk_link|primary_link)$"](${a});way["railway"="rail"][!"tunnel"](${a});way["man_made"="bridge"](${a}););
convert yol ::id=id(), ::geom=geom(), hw=t["highway"], rw=t["railway"], w=t["width"], ln=t["lanes"], br=t["bridge"], tn=t["tunnel"], n=t["name"], mm=t["man_made"];
out geom qt;`;

export const alanSorgusu = (a) => `[out:json][timeout:180][maxsize:536870912];
(way["natural"~"^(water|coastline|wood)$"](${a});way["waterway"="riverbank"](${a});
way["leisure"~"^(park|garden)$"](${a});way["landuse"~"^(forest|grass|cemetery|recreation_ground|reservoir|basin)$"](${a});way["attraction"="big_wheel"](${a}););
out tags geom qt;
(relation["natural"~"^(water|wood)$"](${a});relation["waterway"="riverbank"](${a});relation["leisure"~"^(park|garden)$"](${a});relation["landuse"~"^(forest|cemetery)$"](${a}););
out geom qt;`;

export const KENAR_M = 1500; // yükseklik ızgarası bina alanının bu kadar dışına taşar
export function yukAlani(s) {
  if (s.yukAlani) return s.yukAlani;
  const [g, b, k, d] = s.alan, dLat = KENAR_M / 111320, dLon = dLat / Math.cos((g * Math.PI) / 180);
  return [g - dLat, b - dLon, k + dLat, d + dLon];
}
export const YUK_Z = 12;
export const karoX = (lon, z) => ((lon + 180) / 360) * 2 ** z;
export const karoY = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z; };
export function binaParcalari(a, ny = 3, nx = 3) {
  const [g, b, k, d] = a, p = [];
  for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++)
    p.push([g + ((k - g) * i) / ny, b + ((d - b) * j) / nx, g + ((k - g) * (i + 1)) / ny, b + ((d - b) * (j + 1)) / nx].map((v) => v.toFixed(5)));
  return p;
}

/** OSM uzunluk etiketi -> metre (yoksa NaN). */
export const uzunluk = (s) => { if (!s) return NaN; const v = parseFloat(String(s).replace(',', '.')); return /'|ft|feet/.test(s) ? v * 0.3048 : v; };

/** Zeminin altında kalan yapı mı? t: OSM etiketleri (yollar için etiket-<şehir> sorgusundan).
 * layer=-1 tek başına ölçüt değil: İstanbul'da 3500'den çok sıradan ev böyle etiketli. */
export function yeraltiMi(t) {
  if (t.location === 'underground' || t.man_made === 'tunnel' || (t.amenity === 'parking' && t.parking === 'underground')) return true;
  if (t.location && t.location !== 'indoor') return false;
  if (t.tunnel && t.tunnel !== 'no') return true;
  if (uzunluk(t.height) > 0 || parseFloat(t['building:levels']) > 0) return !!t.indoor && katAltta(t);
  const katman = parseInt(t.layer) || 0;
  return (katAltta(t) && katman <= 0) || katman <= -2 || (katman < 0 && (!t.building || /^(train_station|air_shaft)$/.test(t.building)));
}
const katAltta = (t) => !!t.level && t.level.split(/[;,]/).every((k) => parseFloat(k) < 0);
