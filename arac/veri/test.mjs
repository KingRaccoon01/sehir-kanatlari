// Çıktı denetimi.  node --test arac/veri/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sehirCoz, BINA_TURLERI, CATI_TURLERI, YOL_TURLERI } from '../../src/sehir-veri.js';
import { alan, kendiniKeserMi, noktaIcinde } from './geo.mjs';
import { yeraltiMi } from './sehirler.mjs';

const veri = (ad) => new URL(`../../veri/${ad}`, import.meta.url);
const simgeler = JSON.parse(fs.readFileSync(veri('simgeler.json')));
const defter = JSON.parse(fs.readFileSync(new URL('indirme-defteri.json', import.meta.url)));
const cift = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]);

// [enlem, boylam, suMu]
const NOKTALAR = {
  paris: [[48.8626, 2.3000, false], [48.8638, 2.3135, true], [48.8583, 2.3375, true], [48.8656, 2.3212, false], [48.8450, 2.3400, false]],
  istanbul: [[41.0220, 28.9950, true], [41.0200, 28.9550, false], [40.9990, 28.9850, true], [41.0370, 28.9850, false], [41.0060, 28.9750, false], [41.0320, 29.0080, true]],
  londra: [[51.5080, -0.1175, true], [51.5080, -0.1281, false], [51.5070, -0.0880, true], [51.5150, -0.0900, false]],
  newyork: [[40.7500, -74.0200, true], [40.6950, -74.0300, true], [40.7064, -73.9975, true], [40.7580, -73.9855, false], [40.6950, -73.9900, false], [40.7000, -74.0150, true], [40.7700, -73.9750, false]],
  kapadokya: [],
};
// simge: [en az, en çok] yükseklik
const YUKSEKLIK = {
  paris: { eyfel: [280, 335], montparnasse: [195, 215], notre_dame: [60, 100] },
  istanbul: { galata_kulesi: [50, 75], camlica_kulesi: [320, 375], ayasofya: [40, 80] },
  londra: { shard: [290, 315], big_ben: [80, 100], st_pauls: [80, 115] },
  newyork: { empire_state: [370, 450], one_wtc: [400, 550], chrysler: [270, 320] },
};

// yeraltı istasyonunun cadde üstüne bina olarak çıktığı yerler: 40 m çevredeki araç yolu noktaları
// bina içinde olmamalı (yaya pasajları gerçek binaların içinden geçebilir)
const ACIK_YOL = {
  newyork: { times_square: [40.7560, -73.9866], times_square_kuzey: [40.7585, -73.9852], herald_square: [40.7497, -73.9879], columbus_circle: [40.7681, -73.9819], chambers_wtc: [40.7127, -74.0096], delancey_essex: [40.7186, -73.9875] },
  istanbul: { levent: [41.0768, 29.0137], gayrettepe: [41.0691, 29.0112], osmanbey: [41.0656, 28.9946], uskudar: [41.0212, 29.0461], sishane: [41.0281, 28.9719] },
  paris: { etoile: [48.8743, 2.2952] },
  londra: { bank: [51.5130, -0.0875], oxford_circus: [51.5152, -0.1420] },
};
// bina olarak kalması gereken gerçek istasyonlar
const GAR = { newyork: { grand_central: [40.7527, -73.9772], oculus: [40.7115, -74.0113] }, londra: { waterloo: [51.5031, -0.1132] }, istanbul: { haydarpasa: [40.9962, 29.0186] }, paris: { orsay: [48.8600, 2.3266] } };
// [ana yolların bina içinde kalan en çok uzunluğu m, ızgarada komşu iki örnek arası en çok basamak m]; ölçülen değerin biraz üstü
const TAVAN = { paris: [100, 14], istanbul: [100, 20], londra: [350, 9], newyork: [450, 15] };
// adı ya da yeri simgeye benzeyen ama gizlenmemesi gereken gerçek komşular
const KOMSU = { paris: { louvre: [40568] }, londra: { shard: [29653, 29658] }, istanbul: {}, newyork: {} };
const ANA_YOL = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];

test('yeraltı kuralı', () => {
  for (const t of [{ building: 'train_station', location: 'underground' }, { building: 'yes', man_made: 'tunnel' }, { building: 'yes', indoor: 'room', level: '-1;-2' }, { 'building:part': 'corridor', layer: '-1' }, { building: 'train_station', layer: '-2' }])
    assert.ok(yeraltiMi(t), JSON.stringify(t));
  for (const t of [{ building: 'yes' }, { building: 'yes', layer: '-1' }, { building: 'train_station', layer: '-2', location: 'surface' }, { building: 'train_station', layer: '-1', 'building:levels': '1' }, { building: 'retail', height: '10', level: '-1' }, { building: 'yes', level: '-1;0' }])
    assert.ok(!yeraltiMi(t), JSON.stringify(t));
});

test('indirme bütçesi', () => assert.ok(defter.toplam < 100e6, `${defter.toplam}`));

for (const ad of Object.keys(NOKTALAR)) test(ad, async () => {
  const paket = fs.readFileSync(veri(ad + '.bin.gz'));
  assert.ok(paket.length < 6e6, `boyut ${paket.length}`);
  const v = await sehirCoz(paket);
  const b64 = await sehirCoz(paket.toString('base64'));
  assert.equal(b64.binalar.length, v.binalar.length);
  const { minX, maxX, minZ, maxZ } = v.sinir;
  const yerel = (lat, lon) => [(lon - v.merkez.lon) * v.metreDerece.lon, -(lat - v.merkez.lat) * v.metreDerece.lat];

  assert.ok(v.yukseklik.veri.every((y) => Number.isFinite(y) && y > -50 && y < 2500), 'yükseklik');
  assert.equal(v.binalar.length, v.sayilar.bina);
  assert.equal(v.yollar.length, v.sayilar.yol);
  if (ad === 'kapadokya') {
    assert.ok(v.h(...yerel(38.6298, 34.8056)) > v.h(...yerel(38.6431, 34.8289)) + 80, 'Uçhisar Göreme’den yüksek');
    return;
  }
  assert.ok(v.binalar.length > 20000 && v.yollar.length > 3000 && v.su.length && v.park.length);

  let bozuk = 0;
  for (const b of v.binalar) {
    assert.ok(BINA_TURLERI.includes(b.tur) && CATI_TURLERI.includes(b.cati));
    assert.ok(b.yukseklik >= 2 && b.yukseklik <= 600 && b.altYukseklik < b.yukseklik);
    for (const [n, h] of [b.dis, ...b.delikler].entries()) {
      const p = cift(h);
      if (p.length < 3 || !(n ? alan(p) < 0 : alan(p) > 0) || kendiniKeserMi(p)) bozuk++;
      for (const [x, z] of p) assert.ok(x > minX - 500 && x < maxX + 500 && z > minZ - 500 && z < maxZ + 500, `sınır ${x},${z}`);
    }
  }
  assert.equal(bozuk, 0, 'bozuk poligon');
  for (const k of v.karolar) for (let i = k.bas; i < k.son; i++) {
    const p = v.binalar[i].dis;
    assert.ok(Math.abs(p[0] - k.x - v.karo / 2) < v.karo + 600, 'karo');
  }
  for (const y of v.yollar) {
    assert.ok(YOL_TURLERI.includes(y.tur) && y.genislik >= 2 && y.nokta.length >= 4 && y.nokta.every(Number.isFinite));
  }
  for (const p of [...v.su, ...v.park, ...v.orman]) assert.ok(p.length >= 6 && p.every(Number.isFinite));

  for (const [lat, lon, su] of NOKTALAR[ad]) assert.equal(v.suMu(...yerel(lat, lon)), su, `su ${lat},${lon}`);
  for (const s of simgeler[ad]) {
    assert.notEqual(s.eslesme, 'yalniz_koordinat', s.ad);
    if (s.ad !== 'london_eye') assert.equal(v.suMu(s.x, s.z), s.tur === 'kopru', `${s.ad} su/kara`); // London Eye nehrin üstüne taşar
    for (const i of s.binalar) assert.ok(i >= 0 && i < v.binalar.length);
    assert.equal(new Set(s.binalar).size, s.binalar.length, `${s.ad} yinelenen üye`);
    assert.ok(s.binalar.length || s.ad === 'galata_koprusu', `${s.ad} üyesiz: gizle hiçbir şey yapmaz`); // Galata'nın OSM'de binası yok
    assert.ok(s.iz.every((p) => p.length >= 6 && p.every(Number.isFinite)) && !!s.iz.length === !!s.binalar.length, `${s.ad} iz`);
    for (const i of KOMSU[ad][s.ad] ?? []) assert.ok(!s.binalar.includes(i), `${s.ad}: komşu bina #${i} üye olmuş`);
  }
  for (const [isim, [alt, ust]] of Object.entries(YUKSEKLIK[ad])) {
    const y = simgeler[ad].find((s) => s.ad === isim).yukseklik;
    assert.ok(y >= alt && y <= ust, `${isim} ${y}`);
  }

  // ---- yollar bina içinden geçmesin ----
  const KOVA = 50, kova = new Map();
  v.binalar.forEach((b, i) => {
    if (b.altYukseklik > 0) return;
    const p = cift(b.dis), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    const kayit = { p, d: b.delikler.map(cift), i };
    for (let c = Math.floor(Math.min(...xs) / KOVA); c <= Math.max(...xs) / KOVA; c++) for (let r = Math.floor(Math.min(...zs) / KOVA); r <= Math.max(...zs) / KOVA; r++) {
      const a = c + ',' + r; kova.has(a) ? kova.get(a).push(kayit) : kova.set(a, [kayit]);
    }
  });
  const binada = (x, z) => (kova.get(Math.floor(x / KOVA) + ',' + Math.floor(z / KOVA)) || []).find((b) => noktaIcinde(b.p, x, z) && !b.d.some((d) => noktaIcinde(d, x, z)));
  const acik = Object.entries(ACIK_YOL[ad]).map(([isim, k]) => ({ isim, k: yerel(...k), n: 0, icerde: [] }));
  let icerde = 0;
  for (const y of v.yollar) {
    if (y.tur === 'demiryolu' || y.kopru) continue;
    const p = cift(y.nokta);
    for (let i = 1; i < p.length; i++) {
      const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.round(l / 5));
      for (let t = 0; t < n; t++) {
        const u = (t + 0.5) / n, x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, b = binada(x, z);
        if (b && ANA_YOL.includes(y.tur)) icerde += l / n;
        if (y.tur !== 'pedestrian') for (const a of acik) if (Math.hypot(x - a.k[0], z - a.k[1]) < 40) { a.n++; if (b) a.icerde.push(b.i); }
      }
    }
  }
  for (const a of acik) {
    assert.ok(a.n > 5, `${a.isim}: yakında yol yok`);
    assert.ok(a.icerde.length <= 1, `${a.isim}: yol bina içinde ${a.icerde}`); // tek 5 m örnek: sadeleşmiş bina köşesi payı
  }
  for (const [isim, k] of Object.entries(GAR[ad])) assert.equal(v.binalar[binada(...yerel(...k))?.i]?.tur, 'kamu', `${isim} kayıp`);

  const { nx, nz, veri: g } = v.yukseklik;
  let basamak = 0;
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
    const k = r * nx + c;
    if (c) basamak = Math.max(basamak, Math.abs(g[k] - g[k - 1]));
    if (r) basamak = Math.max(basamak, Math.abs(g[k] - g[k - nx]));
  }
  console.log(ad, 'ana yol bina içinde', Math.round(icerde), 'm, en büyük basamak', basamak, 'm');
  assert.ok(icerde <= TAVAN[ad][0], `ana yol bina içinde ${icerde} m`);
  assert.ok(basamak <= TAVAN[ad][1], `basamak ${basamak} m`);
  assert.ok(simgeler[ad].every((s) => s.derinlik === undefined || s.derinlik >= 5), 'simge derinliği');
});
