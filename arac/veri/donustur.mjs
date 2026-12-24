// Ham önbellekten veri/<sehir>.bin.gz, veri/simgeler.json ve önizleme PNG'leri.  node arac/veri/donustur.mjs [sehir...]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import * as G from './geo.mjs';
import { SEHIRLER, yukAlani, YUK_Z, karoX, karoY, binaParcalari, uzunluk, yeraltiMi } from './sehirler.mjs';
import { SIMGELER } from './simge-listesi.mjs';
import { YOL_TURLERI, BINA_TURLERI, CATI_TURLERI, sehirCoz } from '../../src/sehir-veri.js';
import { onizle } from './onizle.mjs';

const BURASI = path.dirname(fileURLToPath(import.meta.url)), KOK = path.join(BURASI, '../..');
const oku = (ad) => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(BURASI, 'onbellek', ad + '.json.gz')))).elements;
const BIRIM = 0.5, KARO = 500, Y_ADIM = 30;

function karma(n) { n = Math.imul((n % 2147483647) ^ 0x5bd1e995, 0x27d4eb2d); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ (n >>> 13)) >>> 0) / 4294967296; }
function gurultu(x, z) { // 250 m ölçekli yumuşak değer gürültüsü
  const c = Math.floor(x / 250), r = Math.floor(z / 250), u = x / 250 - c, v = z / 250 - r, d = (i, j) => karma(i * 7919 + j * 104729);
  return (d(c, r) * (1 - u) + d(c + 1, r) * u) * (1 - v) + (d(c, r + 1) * (1 - u) + d(c + 1, r + 1) * u) * v;
}

const VARSAYILAN = { paris: 18, istanbul: 12, londra: 11, newyork: 14 };

function binaTuru(b, mm) {
  if (/^(apartments|residential|dormitory)$/.test(b)) return 'konut';
  if (/^(house|detached|semidetached_house|terrace|bungalow)$/.test(b)) return 'ev';
  if (/^(commercial|retail|supermarket|hotel|kiosk)$/.test(b)) return 'ticari';
  if (b === 'office') return 'ofis';
  if (/^(industrial|factory|manufacture)$/.test(b)) return 'sanayi';
  if (b === 'mosque') return 'cami';
  if (/^(church|cathedral|chapel|synagogue|temple|religious|monastery)$/.test(b)) return 'dini';
  if (/^(school|university|hospital|public|civic|government|museum|train_station|college|stadium)$/.test(b)) return 'kamu';
  if (b === 'tower' || mm === 'tower') return 'kule';
  if (/^(shed|garage|garages|warehouse|hut|roof|carport|service)$/.test(b)) return 'depo';
  if (/^(palace|castle|historic|ruins|fort)$/.test(b)) return 'tarihi';
  return 'genel';
}
const CATI = { flat: 'duz', gabled: 'besik', hipped: 'kirma', 'half-hipped': 'kirma', pyramidal: 'piramit', dome: 'kubbe', onion: 'sogan', mansard: 'mansard', gambrel: 'mansard', round: 'yuvarlak', skillion: 'tek_egim', cone: 'koni', conical: 'koni' };

// yüksekliği etiketsiz, bina olmayan yapılar: [ölçüt (building ya da man_made), yükseklik, alt yükseklik]
const YAPILAR = [
  [/^(breakwater|groyne|artificial_island)$/, 2, 0], [/^(pier|pontoon|houseboat.*|boat|barge|raft)$/, 4, 0], [/^ship$/, 8, 0],
  [/^(greenhouse|container|containers|static_caravan|portakabin|toilets|bicycle_parking|shelter|canopy)$/, 3.5, 0],
  [/^viaduct$/, 7, 0], [/^(bridge|gantry)$/, 8, 5],
];

function yukseklikler(sehir, t, x, z, tur, kimlik, alanM2) {
  let alt = uzunluk(t.mh) || (parseFloat(t.ml) || 0) * 3.2;
  let h = uzunluk(t.h);
  if (!(h > 0)) {
    const kat = parseFloat(t.l), yapi = YAPILAR.find(([k]) => k.test(t.mm) || k.test(t.b));
    if (kat > 0) h = kat * 3.2 + 1;
    else if (yapi) { h = yapi[1]; alt = alt || yapi[2]; }
    else if (h <= 0) h = 4; // açıkça height=0 yazılmış alçak yapı
    else {
      h = VARSAYILAN[sehir] * (0.65 + 0.5 * gurultu(x, z) + 0.2 * karma(kimlik));
      if (tur === 'ev') h = 6 + 2 * karma(kimlik);
      else if (tur === 'depo') h = 3 + karma(kimlik);
      else if (tur === 'sanayi') h = Math.min(h, 9);
      else if (tur === 'cami' || tur === 'dini') h = Math.max(h, alanM2 > 600 ? 20 : 11);
      else if (alanM2 < 40) h = Math.min(h, 4 + 3 * karma(kimlik));
    }
  }
  h = Math.min(h, 600);
  alt = Math.max(0, Math.min(alt, 560));
  if (h < alt + 0.5) h = alt + 3; // nicemleme sonrası da taban < tavan kalsın
  return [Math.max(2, h), alt];
}

/** Halkayı BIRIM'e nicemle; bozuksa null. isaret: +1 dış, -1 delik. */
function halkaHazirla(p, tol, isaret) {
  const nicemle = (q) => {
    const r = [];
    for (const [x, z] of q) {
      const n = [Math.round(x / BIRIM) * BIRIM, Math.round(z / BIRIM) * BIRIM], o = r.at(-1);
      if (!o || o[0] !== n[0] || o[1] !== n[1]) r.push(n);
    }
    while (r.length > 1 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r.pop();
    return r;
  };
  for (const aday of [nicemle(G.sadelestirHalka(p, tol)), nicemle(p)]) {
    if (aday.length >= 3 && Math.abs(G.alan(aday)) >= 6 && !G.kendiniKeserMi(aday)) return Math.sign(G.alan(aday)) === isaret ? aday : aday.reverse();
  }
  return null;
}

function yukseklikIzgarasi(s, izd, duzelt) {
  const [g, b, k, d] = yukAlani(s);
  const [x0, z1] = izd(b, g), [x1, z0] = izd(d, k);
  const nx = Math.floor((x1 - x0) / Y_ADIM) + 1, nz = Math.floor((z1 - z0) / Y_ADIM) + 1;
  const karolar = new Map();
  const piksel = (px, py) => {
    const tx = Math.floor(px / 256), ty = Math.floor(py / 256), a = tx + '-' + ty;
    let k_ = karolar.get(a);
    if (!k_) karolar.set(a, (k_ = G.pngOku(fs.readFileSync(path.join(BURASI, 'onbellek', `yuk-${YUK_Z}-${a}.png`)))));
    const o = ((py % 256) * 256 + (px % 256)) * k_.kanal;
    return k_.veri[o] * 256 + k_.veri[o + 1] + k_.veri[o + 2] / 256 - 32768;
  };
  // yükseklik alanı dışına düşen köşe pikselleri en yakın indirilen karoya kıstırılır
  const sx0 = Math.floor(karoX(b, YUK_Z)) * 256, sx1 = (Math.floor(karoX(d, YUK_Z)) + 1) * 256 - 1;
  const sy0 = Math.floor(karoY(k, YUK_Z)) * 256, sy1 = (Math.floor(karoY(g, YUK_Z)) + 1) * 256 - 1;
  let v = new Float32Array(nx * nz);
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
    const [lon, lat] = izd.ters(x0 + c * Y_ADIM, z0 + r * Y_ADIM);
    const px = Math.min(sx1 - 1, Math.max(sx0, karoX(lon, YUK_Z) * 256 - 0.5)), py = Math.min(sy1 - 1, Math.max(sy0, karoY(lat, YUK_Z) * 256 - 0.5));
    const i = Math.floor(px), j = Math.floor(py), u = px - i, w = py - j;
    v[r * nx + c] = (piksel(i, j) * (1 - u) + piksel(i + 1, j) * u) * (1 - w) + (piksel(i, j + 1) * (1 - u) + piksel(i + 1, j + 1) * u) * w;
  }
  const izgara = { x0, z0, adim: Y_ADIM, nx, nz, veri: v };
  if (duzelt) { // açma (min sonra max): DEM'deki bina tümseklerini siler, tepeleri korur
    const suz = (f, r_) => {
      const y = new Float32Array(v.length);
      for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
        const l = [];
        for (let j = Math.max(0, r - r_); j <= Math.min(nz - 1, r + r_); j++) for (let i = Math.max(0, c - r_); i <= Math.min(nx - 1, c + r_); i++) l.push(v[j * nx + i]);
        y[r * nx + c] = f(l);
      }
      v = y;
    };
    suz((l) => Math.min(...l), 3); suz((l) => Math.max(...l), 3); suz((l) => l.reduce((a, b_) => a + b_) / l.length, 2);
    izgara.veri = v;
  }
  return izgara;
}

function suMaskesi(r, ogeler, yerel) {
  const su = r.veri, deniz = new Uint8Array(r.w * r.h), kiyi = [];
  for (const e of ogeler) {
    const t = e.tags || {};
    if (t.natural === 'coastline') { kiyi.push(e.geometry.map(yerel)); continue; }
    if (!(t.natural === 'water' || t.waterway === 'riverbank' || t.landuse === 'reservoir' || t.landuse === 'basin')) continue;
    if (t.tunnel === 'yes' || t.covered === 'yes' || t.location === 'underground') continue;
    const halkalar = e.type === 'way' ? [e.geometry.map(yerel)] : G.halkaBirlestir(e.members.filter((m) => m.geometry).map((m) => m.geometry.map(yerel)));
    G.doldur(r, halkalar, (i) => (su[i] = 1));
  }
  if (!kiyi.length) return deniz;
  const set = new Uint8Array(r.w * r.h);
  for (const p of kiyi) for (let i = 1; i < p.length; i++) G.cizgi(r, p[i - 1], p[i], (k) => (set[k] = 1));
  const bilesen = new Int32Array(r.w * r.h), yigin = new Int32Array(r.w * r.h);
  let sayac = 0;
  for (let bas = 0; bas < bilesen.length; bas++) {
    if (set[bas] || bilesen[bas]) continue;
    bilesen[bas] = ++sayac;
    let n = 0; yigin[n++] = bas;
    while (n) {
      const k = yigin[--n], c = k % r.w;
      for (const q of [c > 0 ? k - 1 : -1, c < r.w - 1 ? k + 1 : -1, k - r.w, k + r.w])
        if (q >= 0 && q < bilesen.length && !set[q] && !bilesen[q]) { bilesen[q] = sayac; yigin[n++] = q; }
    }
  }
  // OSM kıyı çizgisi: yürüyüş yönünün sağı deniz. x doğu, z güney iken sağ = (-dz, dx).
  const oy = new Float64Array(sayac + 1);
  for (const p of kiyi) for (let i = 1; i < p.length; i++) {
    const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz);
    if (l < 0.5) continue;
    for (const yan of [1, -1]) {
      const x = (p[i][0] + p[i - 1][0]) / 2 - (dz / l) * yan * r.hucre * 1.5, z = (p[i][1] + p[i - 1][1]) / 2 + (dx / l) * yan * r.hucre * 1.5;
      const c = Math.floor((x - r.x0) / r.hucre), s = Math.floor((z - r.z0) / r.hucre);
      if (c >= 0 && s >= 0 && c < r.w && s < r.h) oy[bilesen[s * r.w + c]] += yan * l;
    }
  }
  oy[0] = 0;
  for (let k = 0; k < su.length; k++) if (!set[k] && oy[bilesen[k]] > 0) su[k] = deniz[k] = 1;
  for (let k = 0; k < su.length; k++) { // kıyı çizgisi hücreleri: komşu çoğunluğu
    if (!set[k]) continue;
    let s = 0, t = 0;
    for (const q of [k - 1, k + 1, k - r.w, k + r.w, k - r.w - 1, k - r.w + 1, k + r.w - 1, k + r.w + 1])
      if (q >= 0 && q < su.length && !set[q]) { t++; s += deniz[q]; }
    if (t && s * 2 >= t) su[k] = deniz[k] = 1;
  }
  return deniz;
}

/** Su hücrelerine düz su yüzeyi kotu (deniz 0), karayı biraz üstünde tut. Her su kütlesi yalnız kendi hücrelerinden
 * kot alır: göl/havuz tek düz kot, uzun nehir 180 m çevresindeki en alçak kendi kotu (akış yönünde alçalır). */
function suKotu(iz, r, su, deniz) {
  const { x0, z0, adim, nx, nz, veri } = iz, enAz = new Map(), enCok = new Map();
  const kutle = new Int32Array(r.w * r.h), yigin = new Int32Array(r.w * r.h), boy = [0];
  for (let bas = 0; bas < kutle.length; bas++) {
    if (!su[bas] || deniz[bas] || kutle[bas]) continue;
    const no = boy.length;
    let n = 0, c0 = r.w, c1 = 0, s0 = r.h, s1 = 0;
    kutle[bas] = no; yigin[n++] = bas;
    while (n) {
      const k = yigin[--n], c = k % r.w, s = (k - c) / r.w;
      c0 = Math.min(c0, c); c1 = Math.max(c1, c); s0 = Math.min(s0, s); s1 = Math.max(s1, s);
      for (let b = Math.max(0, s - 1); b <= Math.min(r.h - 1, s + 1); b++) for (let a = Math.max(0, c - 1); a <= Math.min(r.w - 1, c + 1); a++) {
        const q = b * r.w + a;
        if (su[q] && !deniz[q] && !kutle[q]) { kutle[q] = no; yigin[n++] = q; }
      }
    }
    boy.push(Math.max(c1 - c0, s1 - s0) * r.hucre);
  }
  const tur = new Int32Array(nx * nz), ham = veri.slice(); // tur: 0 kara, -1 deniz, >0 su kütlesi
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, c = Math.floor((x0 + i * adim - r.x0) / r.hucre), s = Math.floor((z0 + j * adim - r.z0) / r.hucre), q = s * r.w + c;
    if (c >= 0 && s >= 0 && c < r.w && s < r.h && su[q]) tur[k] = deniz[q] ? -1 : kutle[q];
    else if (veri[k] < -1.5) tur[k] = -1; // harita dışı batimetri
    if (tur[k] > 0) { enAz.set(tur[k], Math.min(enAz.get(tur[k]) ?? Infinity, ham[k])); enCok.set(tur[k], Math.max(enCok.get(tur[k]) ?? -Infinity, ham[k])); }
  }
  const akarMi = (t) => boy[t] > 1500 || (boy[t] > 400 && enCok.get(t) - enAz.get(t) > 8); // uzun ya da eğimli kütle: akarsu
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, t = tur[k];
    if (t === 0) veri[k] = Math.max(veri[k], 1);
    else if (t < 0) veri[k] = 0;
    else {
      let m = akarMi(t) ? ham[k] : enAz.get(t);
      if (akarMi(t)) for (let b = Math.max(0, j - 6); b <= Math.min(nz - 1, j + 6); b++) for (let a = Math.max(0, i - 6); a <= Math.min(nx - 1, i + 6); a++) if (tur[b * nx + a] === t) m = Math.min(m, ham[b * nx + a]);
      veri[k] = Math.max(0, m);
    }
  }
}

const kenarUzakligi = (h, x, z) => Math.min(...h.map(([ax, az], i) => {
  const [bx, bz] = h[(i + 1) % h.length], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(ax + u * dx - x, az + u * dz - z);
}));
const uzaklik = (h, x, z) => (G.noktaIcinde(h, x, z) ? 0 : kenarUzakligi(h, x, z));

/** Dış hattın parçalarla gerçekten örtülen oranı (üst üste binen ve hattan taşan alan sayılmaz). */
function ortusme(b, parcalar) {
  if (parcalar.reduce((t, p) => t + p.alanM2, 0) < b.alanM2 * 0.5) return 0;
  const xs = b.dis.map((q) => q[0]), zs = b.dis.map((q) => q[1]), hucre = Math.min(4, Math.max(0.5, Math.sqrt(b.alanM2) / 40));
  const r = G.raster(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), hucre), v = r.veri;
  let hat = 0, ortulu = 0;
  G.doldur(r, [b.dis, ...b.delikler], (i) => { v[i] = 1; hat++; });
  for (const p of parcalar) G.doldur(r, [p.dis, ...p.delikler], (i) => { if (v[i] === 1) { v[i] = 2; ortulu++; } });
  return hat ? ortulu / hat : 0;
}

function enKucukDikdortgen(p) { // uzun eksen yönü (three.js rotation.y), genişlik, derinlik
  let en;
  for (let a = 0; a < Math.PI / 2; a += Math.PI / 360) {
    const c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * c - z * s, v = x * s + z * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const al = (u1 - u0) * (v1 - v0);
    if (!en || al < en.al) {
      const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, uzunU = u1 - u0 >= v1 - v0;
      en = { al, yon: uzunU ? a : a - Math.PI / 2, genislik: Math.max(u1 - u0, v1 - v0), derinlik: Math.min(u1 - u0, v1 - v0), x: um * c + vm * s, z: -um * s + vm * c };
    }
  }
  return en;
}
const yuvarla = (v, b = 10) => Math.round(v * b) / b;

export function sehirDonustur(ad) {
  const s = SEHIRLER[ad];
  const kutu = s.alan || s.yukAlani, lat0 = (kutu[0] + kutu[2]) / 2, lon0 = (kutu[1] + kutu[3]) / 2;
  const mLat = 111132.92 - 559.82 * Math.cos((2 * lat0 * Math.PI) / 180), mLon = 111412.84 * Math.cos((lat0 * Math.PI) / 180) - 93.5 * Math.cos((3 * lat0 * Math.PI) / 180);
  const izd = (lon, lat) => [(lon - lon0) * mLon, -(lat - lat0) * mLat];
  izd.ters = (x, z) => [lon0 + x / mLon, lat0 - z / mLat];
  const yerel = (q) => (Array.isArray(q) ? izd(q[0], q[1]) : izd(q.lon, q.lat));
  const [minX, maxZ] = izd(kutu[1], kutu[0]), [maxX, minZ] = izd(kutu[3], kutu[2]);
  const sinir = { minX: Math.round(minX), maxX: Math.round(maxX), minZ: Math.round(minZ), maxZ: Math.round(maxZ) };
  const icte = (x, z) => x >= sinir.minX && x <= sinir.maxX && z >= sinir.minZ && z <= sinir.maxZ;

  const iz = yukseklikIzgarasi(s, izd, !s.yalnizYukseklik);
  let su = [], park = [], orman = [], yollar = [], binalar = [], alanOgeleri = [], yolHam = [], dusenler = [];

  if (!s.yalnizYukseklik) {
    // ---- su / yeşil ----
    alanOgeleri = oku('alan-' + ad);
    const r = G.raster(sinir.minX, sinir.minZ, sinir.maxX, sinir.maxZ, 4);
    const suM = r.veri, deniz = suMaskesi(r, alanOgeleri, yerel);
    su = G.konturlar(r, suM, 3.5, 150);
    suKotu(iz, r, suM, deniz);
    const yesil = (uygun) => {
      const m = new Uint8Array(r.w * r.h);
      for (const e of alanOgeleri) {
        const t = e.tags || {};
        if (!uygun(t)) continue;
        const h = e.type === 'way' ? [e.geometry.map(yerel)] : G.halkaBirlestir(e.members.filter((q) => q.geometry).map((q) => q.geometry.map(yerel)));
        G.doldur(r, h, (i) => (m[i] = suM[i] ? 0 : 1));
      }
      return G.konturlar(r, m, 4, 400);
    };
    park = yesil((t) => t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'grass' || t.landuse === 'cemetery' || t.landuse === 'recreation_ground');
    orman = yesil((t) => t.natural === 'wood' || t.landuse === 'forest');

    // ---- yollar ----
    yolHam = oku('yol-' + ad);
    const GENISLIK = { motorway: 14, trunk: 13, primary: 12, secondary: 10, tertiary: 9, unclassified: 7, residential: 7, living_street: 6, pedestrian: 6, demiryolu: 5 };
    for (const e of yolHam) {
      const t = e.tags || {};
      if (t.mm === 'bridge' || (t.tn && t.tn !== 'no') || e.geometry.type !== 'LineString') continue;
      const tur = t.rw === 'rail' ? 'demiryolu' : t.hw?.replace('_link', '');
      if (!YOL_TURLERI.includes(tur)) continue;
      const w = uzunluk(t.w) || (parseFloat(t.ln) || 0) * 3.3 || GENISLIK[tur] * (t.hw?.endsWith('_link') ? 0.6 : 1);
      const kopru = !!t.br && t.br !== 'no';
      let parca = [];
      const bitir = () => {
        if (parca.length > 1) yollar.push({ tur, kopru, genislik: Math.min(60, Math.max(2, w)), ad: kopru ? t.n || '' : '', nokta: G.sadelestir(parca, 1) });
        parca = [];
      };
      const p = e.geometry.coordinates.map(yerel);
      p.forEach((q, i) => { // sınır içindeki noktalar + çıkış/giriş komşusu
        if (icte(q[0], q[1]) || (p[i - 1] && icte(...p[i - 1])) || (p[i + 1] && icte(...p[i + 1]))) parca.push(q);
        else bitir();
      });
      bitir();
    }

    // ---- binalar ----
    const gorulen = new Set(), etiket = new Map(oku('etiket-' + ad).map((e) => [e.id, e.tags]));
    let yeralti = 0;
    const ham = [];
    for (let i = 0; i < binaParcalari(s.alan).length; i++) for (const e of oku(`bina-${ad}-${i}`)) {
      const anahtar = (e.type === 'relation' ? 'r' : 'w') + e.id;
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      let t = e.tags || {}, disl = [], ic = [];
      if (yeraltiMi(e.type === 'relation' ? t : { man_made: t.mm, ...etiket.get(e.id) })) { yeralti++; continue; }
      if (e.type === 'relation') {
        t = { b: t.building, p: t['building:part'], h: t.height, l: t['building:levels'], mh: t.min_height, ml: t['building:min_level'], rs: t['roof:shape'], n: t.name, mm: t.man_made };
        const kur = (ic_) => G.halkaBirlestir(e.members.filter((m) => m.geometry && (m.role === 'inner') === ic_).map((m) => m.geometry.map(yerel)));
        disl = kur(false); ic = kur(true);
      } else {
        const g = e.geometry, c = g.type === 'Polygon' ? g.coordinates[0] : g.type === 'LineString' ? g.coordinates : null;
        if (!c || c.length < 4 || String(c[0]) !== String(c.at(-1))) continue;
        disl = [c.slice(0, -1).map(yerel)];
      }
      const parcaMi = !!t.p && t.p !== 'no';
      if (!parcaMi && (!t.b || /^(no|demolished|proposed)$/i.test(t.b))) continue;
      if (parcaMi && uzunluk(t.h) <= 0) continue; // yere serili yüzey (height=0 ya da eksi)
      disl.forEach((d, n) => {
        const [x, z] = G.merkez(d);
        if (!icte(x, z)) return;
        const dis = halkaHazirla(d, 0.7, 1);
        if (!dis) return;
        const delikler = ic.filter((h) => G.noktaIcinde(d, ...h[0])).map((h) => halkaHazirla(h, 0.7, -1)).filter((h) => h && Math.abs(G.alan(h)) > 20);
        const alanM2 = Math.abs(G.alan(dis));
        if (alanM2 < 14 && !parcaMi) return;
        const tur = binaTuru(t.b || t.p, t.mm), kimlik = e.id + n;
        const haydarpasa = /haydarpaşa (tren |gar[ıi]?$)/i.test(t.n || '') && alanM2 > 1500; // OSM'deki 7,25 m yanlış
        const [yukseklik, altYukseklik] = yukseklikler(ad, haydarpasa ? { ...t, h: '25' } : t, x, z, tur, kimlik, alanM2);
        const cati = CATI[t.rs] || (tur === 'ev' ? 'besik' : tur === 'cami' && alanM2 < 1500 ? 'kubbe' : 'duz');
        ham.push({ tur, cati, parca: parcaMi, yukseklik, altYukseklik, dis, delikler, x, z, alanM2, adi: t.n || '', etiketli: uzunluk(t.h) > 0 || parseFloat(t.l) > 0 });
      });
    }
    const kenarda = (h, [x, z]) => kenarUzakligi(h, x, z) < 1.5;
    // köşe ortalaması L/U biçimli parçada dışarı düşebilir; o zaman köşelerin çoğuna bak
    const icindeMi = (h, p) => G.noktaIcinde(h, p.x, p.z) || p.dis.filter((q) => G.noktaIcinde(h, ...q) || kenarda(h, q)).length >= p.dis.length * 0.9;
    // parçaları olan dış hat çizilmez (OSM 3B kuralı); parçanın yüksekliği etiketsizse hattınkini alır
    const HUCRE = 100, kova = new Map();
    for (const p of ham) if (p.parca) { const a = Math.floor(p.x / HUCRE) + ',' + Math.floor(p.z / HUCRE); kova.has(a) ? kova.get(a).push(p) : kova.set(a, [p]); }
    for (const b of ham) {
      if (b.parca) continue;
      const xs = b.dis.map((q) => q[0]), zs = b.dis.map((q) => q[1]);
      const ic = [];
      for (let c = Math.floor(Math.min(...xs) / HUCRE); c <= Math.floor(Math.max(...xs) / HUCRE); c++)
        for (let r_ = Math.floor(Math.min(...zs) / HUCRE); r_ <= Math.floor(Math.max(...zs) / HUCRE); r_++)
          for (const p of kova.get(c + ',' + r_) || []) if (p.alanM2 <= b.alanM2 * 1.3 && icindeMi(b.dis, p)) ic.push(p);
      // üstüne binen parçalar (min_height >= hattın tavanı; Tower Bridge ayakları) hattın yerini tutmaz
      if (ortusme(b, ic.filter((p) => p.altYukseklik < b.yukseklik - 0.5 || !b.etiketli)) > 0.55) {
        b.dusuk = true;
        for (const p of ic) if (!p.etiketli && b.etiketli) p.yukseklik = Math.max(b.yukseklik, p.altYukseklik + 3);
      } else b.ic = ic;
    }
    // çizilen gövdeyle aynı tavanı paylaşan parça gövdenin içinde kalır, yüzeyler titreşir: parçayı at (gövdeyi kaplıyorsa gövdeyi)
    for (const b of ham) for (const p of b.ic || []) {
      if (p.gizli || Math.abs(Math.round(p.yukseklik / BIRIM) - Math.round(b.yukseklik / BIRIM)) > 1 || b.delikler.some((d_) => G.noktaIcinde(d_, p.x, p.z))) continue;
      if (p.alanM2 > b.alanM2 * 0.9 && p.altYukseklik <= b.altYukseklik) { b.gizli = true; break; }
      p.gizli = true;
    }
    dusenler = ham.filter((b) => b.dusuk);
    binalar = ham.filter((b) => !b.dusuk && !b.gizli);
    console.log(ad, 'yeraltı elenen', yeralti, 'dış hat', dusenler.length, 'eş tavan', ham.filter((b) => b.gizli).length);
  }

  // karo sırasına diz: indeks = kimlik
  const karoMap = new Map();
  for (const b of binalar) { const a = Math.floor(b.x / KARO) + ',' + Math.floor(b.z / KARO); karoMap.has(a) ? karoMap.get(a).push(b) : karoMap.set(a, [b]); }
  const karolar = [...karoMap].map(([a, l]) => ({ k: a.split(',').map(Number), l: l.sort((p, q) => p.x - q.x) })).sort((a, b) => a.k[1] - b.k[1] || a.k[0] - b.k[0]);
  binalar = karolar.flatMap((k) => k.l);

  // ---- kodla ----
  const cikti = [];
  const bayt = (v) => cikti.push(v & 255);
  const sayi = (v) => { if (!(v >= 0)) throw new Error('geçersiz sayı ' + v); while (v >= 128) { cikti.push((v % 128) | 128); v = Math.floor(v / 128); } cikti.push(v); };
  const isaretli = (v) => sayi(v >= 0 ? v * 2 : -v * 2 - 1);
  const halka = (p, kalem) => { sayi(p.length); for (const [x, z] of p) { const u = Math.round(x / BIRIM), v = Math.round(z / BIRIM); isaretli(u - kalem[0]); isaretli(v - kalem[1]); kalem[0] = u; kalem[1] = v; } };
  const halkalar = (l) => { sayi(l.length); const kalem = [0, 0]; for (const p of l) halka(p, kalem); };

  const adlar = [...new Set(yollar.map((y) => y.ad).filter(Boolean))];
  const baslik = {
    ad, merkez: { lat: lat0, lon: lon0 }, metreDerece: { lat: mLat, lon: mLon }, sinir, birim: BIRIM, karo: KARO,
    yukseklik: { x0: yuvarla(iz.x0), z0: yuvarla(iz.z0), adim: iz.adim, nx: iz.nx, nz: iz.nz, birim: 0.5 },
    sayilar: { bina: binalar.length, yol: yollar.length, su: su.length, park: park.length, orman: orman.length }, adlar,
  };
  const bj = Buffer.from(JSON.stringify(baslik));
  const q = Int32Array.from(iz.veri, (v) => Math.round(v * 2));
  cikti.push(...Buffer.from('SKV1'));
  sayi(bj.length); for (const c of bj) cikti.push(c);
  for (let r = 0; r < iz.nz; r++) for (let c = 0; c < iz.nx; c++) {
    const k = r * iz.nx + c, n = iz.nx;
    isaretli(q[k] - (r && c ? q[k - 1] + q[k - n] - q[k - n - 1] : c ? q[k - 1] : r ? q[k - n] : 0));
  }
  halkalar(su); halkalar(park); halkalar(orman);
  sayi(yollar.length);
  const kalem = [0, 0];
  for (const y of yollar) { bayt(YOL_TURLERI.indexOf(y.tur)); bayt(y.kopru ? 1 : 0); bayt(Math.round(y.genislik / BIRIM)); sayi(y.ad ? adlar.indexOf(y.ad) + 1 : 0); halka(y.nokta, kalem); }
  sayi(karolar.length);
  for (const { k, l } of karolar) {
    isaretli(k[0]); isaretli(k[1]); sayi(l.length);
    const bk = [(k[0] * KARO) / BIRIM, (k[1] * KARO) / BIRIM];
    for (const b of l) {
      bayt(BINA_TURLERI.indexOf(b.tur));
      const alt = Math.round(b.altYukseklik / BIRIM);
      bayt(CATI_TURLERI.indexOf(b.cati) | (b.parca ? 16 : 0) | (alt ? 32 : 0) | (b.delikler.length ? 64 : 0));
      sayi(Math.round(b.yukseklik / BIRIM));
      if (alt) sayi(alt);
      if (b.delikler.length) sayi(b.delikler.length);
      halka(b.dis, bk);
      const dk = [bk[0], bk[1]];
      for (const d of b.delikler) halka(d, dk);
    }
  }
  const paket = zlib.gzipSync(Buffer.from(Uint8Array.from(cikti)), { level: 9 });
  fs.writeFileSync(path.join(KOK, 'veri', ad + '.bin.gz'), paket);

  // ---- simgeler ----
  const h = (x, z) => { const u = Math.round((x - iz.x0) / iz.adim), v = Math.round((z - iz.z0) / iz.adim); return iz.veri[v * iz.nx + u]; };
  const tumu = [...binalar.map((b, i) => ({ ...b, no: i })), ...dusenler];
  const simgeler = [], eksik = [], dolu = (l) => l.map((a) => ({ ...a, delikler: [] })); // avlu da simgenin yeridir
  const aralik = (a, b) => Math.min(...a.dis.map((q) => uzaklik(b.dis, ...q)), ...b.dis.map((q) => uzaklik(a.dis, ...q)));
  /** Simgenin yerindeki bütün binalar: alanının yarısından çoğu dış hatta düşenler + üyeler kalkınca havada asılı kalacak bitişik parçalar. */
  const uyeBul = (hatlar) => {
    const ana = new Set(hatlar), [x0, x1, z0, z1] = [0, 1].flatMap((e) => { const v = hatlar.flatMap((a) => a.dis.map((q) => q[e])); return [Math.min(...v) - 60, Math.max(...v) + 60]; });
    const yakin = tumu.filter((b) => b.no !== undefined && b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1), uye = new Set(yakin.filter((b) => ana.has(b) || ortusme(b, dolu(hatlar)) > 0.5));
    for (let n = -1; n !== uye.size;) {
      n = uye.size;
      for (const b of yakin) if (!uye.has(b) && b.altYukseklik > 2 && [...uye].some((u) => aralik(b, u) < 1.5) && !yakin.some((d) => d !== b && !uye.has(d) && d.altYukseklik < b.altYukseklik && d.yukseklik > b.altYukseklik - 2 && aralik(b, d) < 1.5)) uye.add(b);
    }
    return [...uye];
  };
  for (const [isim, lat, lon, desen, secenek = {}] of SIMGELER[ad]) {
    const [px, pz] = izd(lon, lat), R = secenek.r || 150, uzak = (x, z) => Math.hypot(x - px, z - pz);
    const kayit = { ad: isim, tur: secenek.tur || 'bina' }, cokgen = secenek.cokgen?.map(([la, lo]) => izd(lo, la));
    let nokta = null, uyeler = [], hatlar = [], enPay = 0, kopruEni = 0, eslesme = 'koordinat';
    if (secenek.tur === 'kopru') {
      const l = yollar.filter((y) => y.kopru && desen.test(y.ad) && uzak(...y.nokta[0]) < R * 1.5);
      if (l.length) { nokta = l.flatMap((y) => y.nokta); enPay = Math.max(...l.map((y) => y.genislik)); eslesme = 'ad'; }
      const govde = yolHam.find((e) => e.tags.mm === 'bridge' && desen.test(e.tags.n) && uzak(...yerel(e.geometry.coordinates[0])) < R * 1.5);
      if (l.length && govde) { // ortalama en: uçlardaki genişlemeler (Galata) dikdörtgeni şişiriyor
        const p = govde.geometry.coordinates.map(yerel);
        kopruEni = Math.abs(G.alan(p)) / enKucukDikdortgen(p).genislik;
      }
    } else if (secenek.tur === 'alan') {
      const e = alanOgeleri.find((o) => desen.test(o.tags?.name || '') && o.geometry && uzak(...yerel(o.geometry[0])) < 300);
      if (e) { nokta = e.geometry.map(yerel); eslesme = 'ad'; hatlar = tumu.filter((b) => b.adi && desen.test(b.adi) && uzak(b.x, b.z) < 300); }
    } else if (secenek.tur !== 'nokta') {
      let aday = tumu.filter((b) => cokgen ? G.noktaIcinde(cokgen, b.x, b.z) : b.adi && desen.test(b.adi) && uzak(b.x, b.z) < R);
      if (aday.length) eslesme = 'ad';
      else aday = tumu.filter((b) => G.noktaIcinde(b.dis, px, pz));
      if (!aday.length) aday = tumu.filter((b) => uzak(b.x, b.z) < Math.min(R, 80)).sort((a, b) => b.alanM2 - a.alanM2).slice(0, 1);
      if (aday.length) {
        const enBuyuk = Math.max(...aday.map((a) => a.alanM2));
        nokta = (cokgen ? aday : aday.filter((a) => a.alanM2 > enBuyuk * 0.4)).flatMap((a) => a.dis); // merkez ve eksen ana gövdeden: ek yapılar kaydırmasın
        hatlar = aday; uyeler = uyeBul(aday);
      }
    }
    if (secenek.tur === 'kopru' || secenek.tur === 'alan') uyeler = tumu.filter((b) => b.no !== undefined && (!secenek.yalnizParca || b.parca) && ((cokgen && G.noktaIcinde(cokgen, b.x, b.z)) || secenek.daire?.some(([la, lo, r_]) => { const [x, z] = izd(lo, la); return Math.hypot(b.x - x, b.z - z) < r_; })));
    if (secenek.tur !== 'nokta') {
      kayit.binalar = uyeler.map((b) => b.no).sort((a, b) => a - b);
      if (uyeler.length) kayit.yukseklik = yuvarla(Math.max(...[...hatlar, ...uyeler].map((b) => b.yukseklik)));
      kayit.iz = (hatlar.length ? hatlar : uyeler).filter((a, _, l) => !l.some((b) => b !== a && b.alanM2 > a.alanM2 && ortusme(a, dolu([b])) > 0.98)).map((a) => a.dis.flat());
    }
    const zeminler = uyeler.map((b) => [h(b.x, b.z), b.alanM2]).sort((a, b) => a[0] - b[0]);
    if (nokta) {
      const d = enKucukDikdortgen(nokta);
      Object.assign(kayit, { x: yuvarla(d.x), z: yuvarla(d.z), yon: yuvarla(d.yon, 1000), genislik: yuvarla(d.genislik), derinlik: yuvarla(kopruEni || d.derinlik + enPay) });
    } else {
      if (secenek.tur !== 'nokta') eksik.push(isim);
      Object.assign(kayit, { x: yuvarla(px), z: yuvarla(pz), yon: 0 });
      eslesme = 'yalniz_koordinat';
    }
    // taban: üye binaların alan ağırlıklı ortanca zemini (merkez, yamaçta ya da avluda kalabilir); köprüde su kotu kalır
    let kalan = zeminler.reduce((t, q_) => t + q_[1], 0) / 2;
    kayit.taban = yuvarla(((!/kopru|alan/.test(kayit.tur) && zeminler.find((q_) => (kalan -= q_[1]) <= 0)) || [h(kayit.x, kayit.z)])[0]);
    kayit.eslesme = eslesme;
    simgeler.push(kayit);
  }
  return { paket, simgeler, eksik };
}

const hedef = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SEHIRLER);
const sj = path.join(KOK, 'veri', 'simgeler.json');
const tumSimgeler = fs.existsSync(sj) ? JSON.parse(fs.readFileSync(sj)) : {};
for (const ad of hedef) {
  const t = Date.now(), { paket, simgeler, eksik } = sehirDonustur(ad);
  tumSimgeler[ad] = simgeler;
  const v = await sehirCoz(paket);
  console.log(ad, (paket.length / 1e6).toFixed(2), 'MB', JSON.stringify(v.sayilar), 'eksik simge:', eksik.join(',') || 'yok', ((Date.now() - t) / 1000).toFixed(1), 's');
  console.log(simgeler.map((s) => `  ${s.ad}: ${s.eslesme} (${s.x},${s.z}) h=${s.yukseklik ?? '-'} taban=${s.taban} n=${s.binalar?.length ?? '-'} su=${v.suMu(s.x, s.z)}`).join('\n'));
  fs.writeFileSync(path.join(BURASI, 'onizleme', ad + '.png'), onizle(v, simgeler));
}
fs.writeFileSync(sj, JSON.stringify(tumSimgeler, null, 1).replace(/\[[-\d.,\s]+\]/g, (l) => l.replace(/\s+/g, ''))); // sayı listeleri tek satır
