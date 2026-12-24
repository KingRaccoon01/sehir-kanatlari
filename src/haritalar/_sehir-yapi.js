// Bina, çatı, köprü ve rıhtım geometrisi: karo karo tek ağ. Dizin sırası [uzak | ortak | yakın | ayrıntı]: uzakta ilk iki, yakında son üç bölüm
// çizilir. Uzak ve yakın bölümler güneşe göre ikiye ayrılır: gölge haritasına yalnız güneşe bakan yüzler girer.
import { BufferGeometry, BufferAttribute, Mesh, Group, Box3, Sphere, Vector3 } from 'three';
import earcut from 'three/src/extras/lib/earcut.js';
import { BICEM } from './_sehir-cephe.js';
import { rast2 } from './_sehir-alan.js';

export const KARO = 1024, OLCEK = 16;
/** Bölümler: ORTAK her uzaklıkta, AYRINTI yalnız çok yakında, UZAK/YAKIN birbirinin yerine. (4, 5: güneşe sırtını dönen uzak/yakın yüzler) */
export const ORTAK = 0, AYRINTI = 1, UZAK = 2, YAKIN = 3;
const GUNES = [0, 1, 0]; export const gunesYonu = ({ azimut, yukseklik }) => { const a = azimut * Math.PI / 180, y = yukseklik * Math.PI / 180; GUNES.splice(0, 3, Math.sin(a) * Math.cos(y), Math.sin(y), -Math.cos(a) * Math.cos(y)); };
class Karo {
  constructor(x, z) { this.x = x; this.z = z; this.n = 0; this.kap = 4096; this.P = new Int16Array(this.kap * 4); this.Nr = new Int8Array(this.kap * 4); this.A = new Int16Array(this.kap * 4); this.B = new Uint8Array(this.kap * 4); this.C = new Uint8Array(this.kap * 4); this.I = [0, 1, 2, 3, 4, 5].map(() => new Uint32Array(1024)); this.in = [0, 0, 0, 0, 0, 0]; }
  buyut() { this.kap *= 2; for (const a of ['P', 'Nr', 'A', 'B', 'C']) { const y = new this[a].constructor(this.kap * 4); y.set(this[a]); this[a] = y; } }
  indis(s, a, b, c) { if (s > 1 && this.Nr[a * 4] * GUNES[0] + this.Nr[a * 4 + 1] * GUNES[1] + this.Nr[a * 4 + 2] * GUNES[2] <= 0) s += 2; let I = this.I[s]; if (this.in[s] + 3 > I.length) { I = new Uint32Array(I.length * 2); I.set(this.I[s]); this.I[s] = I; } I[this.in[s]++] = a; I[this.in[s]++] = b; I[this.in[s]++] = c; }
}
function birakDizi() { if (!globalThis.sehirSimge) this.array = null; } // GPU'ya geçince bellekte ikinci kopya kalmasın (sehir-test ağı okur)
const kis = v => v < -32768 ? -32768 : v > 32767 ? 32767 : v;

export class Yapi {
  karolar = new Map(); k = null; r = 255; g = 255; b = 255; katman = 0; tohum = 0; cins = 0; isik = 0; H = 10;
  /** Bundan sonra eklenenler (x,z)'nin karosuna gider. */
  yer(x, z) { const boy = Math.max(Math.abs(x), Math.abs(z)) > 6144 ? 2048 : KARO, i = Math.floor(x / boy), j = Math.floor(z / boy), a = boy * 1e6 + (i + 50) * 1000 + j + 50; let k = this.karolar.get(a); if (!k) this.karolar.set(a, k = new Karo((i + .5) * boy, (j + .5) * boy)); this.k = k; return this; }
  /** renk: [r,g,b] 0..255 sRGB; cins: 1 ofis ışığı, 2 duvar (metrik katmanda dip karartması) */
  boya(katman, renk, tohum = 0, cins = 0, isik = 0) { this.katman = katman; this.r = renk[0]; this.g = renk[1]; this.b = renk[2]; this.tohum = tohum; this.cins = cins; this.isik = isik; return this; }
  kose(x, y, z, nx, ny, nz, u, v) {
    const k = this.k; if (k.n === k.kap) k.buyut(); const i = k.n++ * 4;
    k.P[i] = kis(Math.round((x - k.x) * OLCEK)); k.P[i + 1] = kis(Math.round(y * OLCEK)); k.P[i + 2] = kis(Math.round((z - k.z) * OLCEK)); k.Nr[i] = nx * 127; k.Nr[i + 1] = ny * 127; k.Nr[i + 2] = nz * 127;
    k.A[i] = kis(Math.round(u * 32)); k.A[i + 1] = kis(Math.round(v * 16)); k.A[i + 2] = kis(Math.round(this.H * 16)); k.B[i] = this.r; k.B[i + 1] = this.g; k.B[i + 2] = this.b; k.B[i + 3] = this.katman; k.C[i] = this.tohum; k.C[i + 1] = this.cins; k.C[i + 2] = this.isik; return k.n - 1;
  }
  /** a,b altta c,d üstte (c b'nin üstünde): dıştan bakınca. s: bölüm */
  dortgen(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ua, va, ub, vb, uc, vc, ud, vd, s = 0) {
    let nx = (dy - ay) * (bz - az) - (dz - az) * (by - ay), ny = (dz - az) * (bx - ax) - (dx - ax) * (bz - az), nz = (dx - ax) * (by - ay) - (dy - ay) * (bx - ax), L = Math.hypot(nx, ny, nz);
    if (L < 1e-6) { nx = (cy - by) * (bz - az) - (cz - bz) * (by - ay); ny = (cz - bz) * (bx - ax) - (cx - bx) * (bz - az); nz = (cx - bx) * (by - ay) - (cy - by) * (bx - ax); L = Math.hypot(nx, ny, nz) || 1; } nx /= L; ny /= L; nz /= L;
    const p = this.kose(ax, ay, az, nx, ny, nz, ua, va), q = this.kose(bx, by, bz, nx, ny, nz, ub, vb), r = this.kose(cx, cy, cz, nx, ny, nz, uc, vc), t = this.kose(dx, dy, dz, nx, ny, nz, ud, vd); this.k.indis(s, p, t, q); this.k.indis(s, q, t, r);
  }
  /** Dik duvar: a'dan b'ye, y0..y1; v tabandan ölçülür. */
  duvar(ax, az, bx, bz, y0, ya, yb, taban, u0, u1, s = 0) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L, p = this.kose(ax, y0, az, nx, 0, nz, u0, y0 - taban), q = this.kose(bx, y0, bz, nx, 0, nz, u1, y0 - taban), r = this.kose(bx, yb, bz, nx, 0, nz, u1, yb - taban), t = this.kose(ax, ya, az, nx, 0, nz, u0, ya - taban); this.k.indis(s, p, t, q); this.k.indis(s, q, t, r);
  }
  /** Yatay çokgen (delikli). yon: doku ekseni [ex,ez]; ters: alttan görünen yüz */
  yatay(dis, delikler, y, ex = 1, ez = 0, s = 0, ters = false) {
    const n = dis.length / 2, x0 = dis[0], z0 = dis[1], ny = ters ? -1 : 1, b = this.k.n, ekle = p => { for (let i = 0; i < p.length; i += 2) { const dx = p[i] - x0, dz = p[i + 1] - z0; this.kose(p[i], y, p[i + 1], 0, ny, 0, dx * ex + dz * ez, -dx * ez + dz * ex); } };
    ekle(dis); let T;
    if (!delikler?.length && n === 3) T = [0, 1, 2];
    else if (!delikler?.length && n === 4 && disbukey(dis)) T = [0, 1, 2, 0, 2, 3];
    else { let hepsi = dis, ind = null; if (delikler?.length) { hepsi = Array.from(dis); ind = []; for (const d of delikler) { ind.push(hepsi.length / 2); for (const v of d) hepsi.push(v); ekle(d); } } T = earcut(hepsi, ind, 2); }
    for (let i = 0; i < T.length; i += 3) { const p = b + T[i], q = b + T[i + 1], r = b + T[i + 2], P = this.k.P, al = (P[q * 4] - P[p * 4]) * (P[r * 4 + 2] - P[p * 4 + 2]) - (P[r * 4] - P[p * 4]) * (P[q * 4 + 2] - P[p * 4 + 2]); if (al > 0 === !ters) this.k.indis(s, p, r, q); else this.k.indis(s, p, q, r); }
  }
  ucgen(ax, ay, az, bx, by, bz, cx, cy, cz, s = 0) { // dıştan saat yönü tersine; doku: yatay/dikey metre
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; const t = Math.hypot(nx, nz) || 1, ux = t > .05 ? nz / t : 1, uz = t > .05 ? -nx / t : 0, vk = t > .05 ? 1 / Math.max(.3, t) : 0;
    const k = (x, y, z) => this.kose(x, y, z, nx, ny, nz, (x - ax) * ux + (z - az) * uz, vk ? (y - ay) * vk : (z - az)); const p = k(ax, ay, az), q = k(bx, by, bz), r = k(cx, cy, cz); this.k.indis(s, p, q, r);
  }
  /** Dönük kutu; e: birim yön, w: e boyunca en, l: dikine boy. */
  kutu(x, z, ex, ez, w, l, y0, y1, s = 1, ustKatman = null) {
    const a = w / 2, b = l / 2, X = [x - ex * a + ez * b, x + ex * a + ez * b, x + ex * a - ez * b, x - ex * a - ez * b], Z = [z - ez * a - ex * b, z + ez * a - ex * b, z + ez * a + ex * b, z - ez * a + ex * b]; const H = this.H; this.H = y1 - y0;
    for (let i = 0; i < 4; i++) { const j = (i + 1) & 3; this.duvar(X[i], Z[i], X[j], Z[j], y0, y1, y1, y0, 0, i & 1 ? l : w, s); }
    const kt = this.katman; if (ustKatman !== null) this.katman = ustKatman; this.yatay([X[0], Z[0], X[1], Z[1], X[2], Z[2], X[3], Z[3]], null, y1, ex, ez, s); this.katman = kt; this.H = H;
  }
  /** Dik kesik koni / silindir (kenar sayısı n). kapak: üstü kapat */
  koni(x, z, r0, r1, y0, y1, n = 8, s = 1, kapak = false) {
    const H = this.H; this.H = y1 - y0; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), u = 6.28 * r0 / n; this.dortgen(x + ca * r0, y0, z + sa * r0, x + cb * r0, y0, z + sb * r0, x + cb * r1, y1, z + sb * r1, x + ca * r1, y1, z + sa * r1, i * u, 0, (i + 1) * u, 0, (i + 1) * u, y1 - y0, i * u, y1 - y0, s); }
    if (kapak) { const p = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(i / n * 6.28319) * r1, z + Math.sin(i / n * 6.28319) * r1); this.yatay(p, null, y1, 1, 0, s); } this.H = H;
  }
  /** Yarım küre kubbe (basik: yukseklik/r). */
  kubbe(x, z, r, y0, yuk, n = 12, s = 0) { let a0 = r, b0 = y0; for (let i = 1; i <= 4; i++) { const t = i / 4 * 1.5708, a1 = Math.max(.05, r * Math.cos(t)), b1 = y0 + yuk * Math.sin(t); this.koni(x, z, a0, a1, b0, b1, n, s); a0 = a1; b0 = b1; } }

  /** Ağlar: her karo bir Mesh; userData'da kademe başına [başlangıç, sayı] dizin aralıkları. 2x2 komşu karo köşe belleğini paylaşır: dördü de
   *  uzaksa yerlerine tek `buyuk` ağ çizilir (kok.userData.gruplar; seçimi _sehir.js ayrinti yapar). */
  bitir(malzeme) {
    const kok = new Group(), kume = new Map(), BOY = 2 * KARO, gruplar = kok.userData.gruplar = [];
    for (const [a, k] of this.karolar) { if (!k.n) continue; const ad = a >= BOY * 1e6 ? a : Math.floor(k.x / BOY) + ',' + Math.floor(k.z / BOY), l = kume.get(ad); l ? l.push(k) : kume.set(ad, [k]); }
    for (const l of kume.values()) {
      const tek = l.length === 1, X = tek ? l[0].x : (Math.floor(l[0].x / BOY) + .5) * BOY, Z = tek ? l[0].z : (Math.floor(l[0].z / BOY) + .5) * BOY, n = l.reduce((t, k) => t + k.n, 0), oz = {};
      for (const [ad, d, norm] of [['position', 'P', false], ['normal', 'Nr', true], ['aA', 'A', false], ['aB', 'B', true], ['aC', 'C', true]]) { const v = new l[0][d].constructor(n * 4); let o = 0; for (const k of l) { v.set(k[d].subarray(0, k.n * 4), o); o += k.n * 4; } (oz[ad] = new BufferAttribute(v, 4, norm)).onUpload(birakDizi); }
      const P = oz.position.array, ag = (I, kt, veri) => {
        const g = new BufferGeometry(); for (const ad in oz) g.setAttribute(ad, oz[ad]); g.setIndex(new BufferAttribute(I, 1)); g.index.onUpload(birakDizi); g.boundingBox = kt; g.boundingSphere = kt.getBoundingSphere(new Sphere());
        const m = new Mesh(g, malzeme); m.scale.setScalar(1 / OLCEK); m.position.set(X, 0, Z); m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; m.userData = { ...veri, kademe: 'uzak' }; g.setDrawRange(...veri.uzak);
        m.onBeforeShadow = () => g.setDrawRange(...m.userData[m.userData.kademe === 'uzak' ? 'golgeUzak' : 'golgeYakin']); m.onAfterShadow = () => g.setDrawRange(...m.userData[m.userData.kademe]); kok.add(m); return m; };
      let kose = 0; const hepsi = new Box3(), alt = l.map(k => {
        const kt = new Box3(new Vector3(1e9, 1e9, 1e9), new Vector3(-1e9, -1e9, -1e9)), sx = Math.round((k.x - X) * OLCEK), sz = Math.round((k.z - Z) * OLCEK);
        for (let i = kose * 4, s = (kose + k.n) * 4; i < s; i += 4) { const x = P[i] = kis(P[i] + sx), y = P[i + 1], z = P[i + 2] = kis(P[i + 2] + sz); if (x < kt.min.x) kt.min.x = x; if (x > kt.max.x) kt.max.x = x; if (y < kt.min.y) kt.min.y = y; if (y > kt.max.y) kt.max.y = y; if (z < kt.min.z) kt.min.z = z; if (z > kt.max.z) kt.max.z = z; }
        hepsi.union(kt); const I = new Uint32Array(k.in.reduce((a, b) => a + b)), bas = {}; let o = 0; for (const b of [4, 2, 0, 3, 5, 1]) { bas[b] = o; const kay = k.I[b].subarray(0, k.in[b]); for (let i = 0; i < kay.length; i++) I[o + i] = kay[i] += kose; o += kay.length; }
        kose += k.n; return ag(I, kt, { uzak: [0, bas[3]], yakin: [bas[0], bas[1] - bas[0]], tum: [bas[0], I.length - bas[0]], golgeUzak: [bas[2], bas[3] - bas[2]], golgeYakin: [bas[0], bas[5] - bas[0]] }); });
      let buyuk = null; if (!tek) { const say = b => l.reduce((t, k) => t + k.in[b], 0), b2 = say(4), top = b2 + say(2) + say(0), I = new Uint32Array(top); let o = 0; for (const b of [4, 2, 0]) for (const k of l) { I.set(k.I[b].subarray(0, k.in[b]), o); o += k.in[b]; } buyuk = ag(I, hepsi, { uzak: [0, top], golgeUzak: [b2, top - b2] }); }
      gruplar.push({ alt, buyuk });
    }
    this.karolar.clear(); return kok;
  }
}

function disbukey(p) { const n = p.length; let i = 0, isaret = 0; for (; i < n; i += 2) { const j = (i + 2) % n, k = (i + 4) % n, c = (p[j] - p[i]) * (p[k + 1] - p[j + 1]) - (p[j + 1] - p[i + 1]) * (p[k] - p[j]); if (Math.abs(c) < 1e-6) continue; if (!isaret) isaret = Math.sign(c); else if (Math.sign(c) !== isaret) return false; } return true; }
export function cokgenAlani(p) { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return a / 2; }
export function icinde(p, x, z) { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < p[i] + (z - p[i + 1]) / (p[j + 1] - p[i + 1]) * (p[j] - p[i])) ic = !ic; return ic; }
/** Her kenarı kendi payı kadar içeri alır; bozulursa null. */
function icIleri(p, pay) {
  const n = p.length / 2, y = new Array(p.length);
  for (let i = 0; i < n; i++) {
    const h = (i + n - 1) % n, j = (i + 1) % n; let ax = p[2 * i] - p[2 * h], az = p[2 * i + 1] - p[2 * h + 1], bx = p[2 * j] - p[2 * i], bz = p[2 * j + 1] - p[2 * i + 1]; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); ax /= la; az /= la; bx /= lb; bz /= lb;
    const c = ax * bz - az * bx, da = pay[h], db = pay[i]; let ox, oz; // dış normal (dz,-dx): içeri = (-dz, dx)
    if (Math.abs(c) < .12) { const d = (da + db) / 2; ox = -(az + bz) / 2 * d; oz = (ax + bx) / 2 * d; } else { ox = (bx * da - ax * db) / c; oz = (bz * da - az * db) / c; }
    if (Math.hypot(ox, oz) > 4 * Math.max(da, db) + .01) return null; y[2 * i] = p[2 * i] + ox; y[2 * i + 1] = p[2 * i + 1] + oz;
  }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((y[2 * j] - y[2 * i]) * (p[2 * j] - p[2 * i]) + (y[2 * j + 1] - y[2 * i + 1]) * (p[2 * j + 1] - p[2 * i + 1]) <= 0) return null; }
  if (n <= 28) for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const a = 2 * i, b = 2 * i + 2, c = 2 * j, d = 2 * ((j + 1) % n), Y = (o, q, r) => (y[q] - y[o]) * (y[r + 1] - y[o + 1]) - (y[q + 1] - y[o + 1]) * (y[r] - y[o]); if (Y(a, b, c) * Y(a, b, d) < 0 && Y(c, d, a) * Y(c, d, b) < 0) return null; }
  return y;
}
/** Neredeyse doğrusal köşeleri atar (çatı biçimi için); kalan dizinler. */
function koseler(p) { const n = p.length / 2, k = []; for (let i = 0; i < n; i++) { const h = (i + n - 1) % n, j = (i + 1) % n, ax = p[2 * i] - p[2 * h], az = p[2 * i + 1] - p[2 * h + 1], bx = p[2 * j] - p[2 * i], bz = p[2 * j + 1] - p[2 * i + 1]; if (Math.abs(ax * bz - az * bx) > .2 * Math.hypot(ax, az) * Math.hypot(bx, bz)) k.push(i); } return k; }

/** Uzak görünüş için: doğrudan `pay` metreden az sapan köşeleri atar; kalan dizinler. */
function sade(p, pay) { const n = p.length / 2, k = []; for (let i = 0; i < n; i++) k.push(i); for (let i = 0; i < k.length && k.length > 3;) { const a = k[(i + k.length - 1) % k.length], b = k[i], c = k[(i + 1) % k.length], dx = p[2 * c] - p[2 * a], dz = p[2 * c + 1] - p[2 * a + 1], L = Math.hypot(dx, dz) || 1, d = Math.abs((p[2 * b] - p[2 * a]) * dz - (p[2 * b + 1] - p[2 * a + 1]) * dx) / L; if (d < pay) k.splice(i, 1); else i++; } return k; }
/**
 * Bütün binaları kurar. secici(b, bilgi, rs) -> { katman, renk, isik, ofis?, cati, catiKatman, catiRenk, egim?, ekipman?, baca?, minare?, kule? }
 * bilgi: { x, z, alan, H, uzun, disarida }
 */
export async function binalariKur({ binalar, gizli, yapi, malzeme, carpisma, kara, uzakKot, secici, ilerle, atla }) {
  const n = binalar.length, taban = new Float32Array(n), tavan = new Float32Array(n), mx = new Float32Array(n), mz = new Float32Array(n), HUC = 48, kova = new Map(), kutu = new Float32Array(n * 4), yok = new Uint8Array(n), al = new Float32Array(n);
  const kot = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 6140 ? kara(x, z) : uzakKot(x, z), an = (i, j) => (i + 500) * 1001 + j + 500;
  for (let i = 0; i < n; i++) {
    const b = binalar[i], p = b.dis; let xa = 1e9, za = 1e9, xb = -1e9, zb = -1e9, x = 0, z = 0, en = 1e9, top = 0; const m = p.length / 2;
    for (let k = 0; k < p.length; k += 2) { const u = p[k], v = p[k + 1], h = kot(u, v); if (u < xa) xa = u; if (u > xb) xb = u; if (v < za) za = v; if (v > zb) zb = v; x += u; z += v; top += h; if (h < en) en = h; }
    mx[i] = x / m; mz[i] = z / m; kutu.set([xa, za, xb, zb], i * 4); const ort = top / m; taban[i] = b.altYukseklik > 0 ? ort + b.altYukseklik : en - .4; tavan[i] = ort + b.yukseklik; al[i] = Math.abs(cokgenAlani(p));
    if (gizli.has(i) || atla?.(b, mx[i], mz[i], i)) { yok[i] = 1; continue; }
    if (b.kaba) continue; for (let c = Math.floor(xa / HUC); c <= Math.floor(xb / HUC); c++) for (let r = Math.floor(za / HUC); r <= Math.floor(zb / HUC); r++) { const a = an(c, r), l = kova.get(a); l ? l.push(i) : kova.set(a, [i]); }
  }
  let kParca = false; const komsu = (x, z, ben) => { const l = kova.get(an(Math.floor(x / HUC), Math.floor(z / HUC))); let y = -1e9; if (l) for (const i of l) { if (i === ben || x < kutu[i * 4] || z < kutu[i * 4 + 1] || x > kutu[i * 4 + 2] || z > kutu[i * 4 + 3] || taban[i] > taban[ben] + 1) continue; if (tavan[i] > y && icinde(binalar[i].dis, x, z) && !binalar[i].delikler.some(d => icinde(d, x, z))) { y = tavan[i]; kParca = binalar[i].parca; } } return y; };
  const no = malzeme.no, SIVA = no('siva'), pay = [], ort = [], bilgi = {}, stil = {};

  for (let i = 0; i < n; i++) {
    if (i % 12000 === 0) await ilerle(i / n); if (yok[i]) continue;
    const b = binalar[i], p = b.dis, m = p.length / 2, x = mx[i], z = mz[i], T = tavan[i], T0 = taban[i], H = T - T0, rs = k => rast2(i * .37 + k, k * 7.1), tohum = Math.floor(rs(1) * 255), alan = al[i], havada = b.altYukseklik > 0;
    let uz = 0, ex = 1, ez = 0; for (let k = 0, j = m - 1; k < m; j = k++) { const dx = p[2 * k] - p[2 * j], dz = p[2 * k + 1] - p[2 * j + 1], L = Math.hypot(dx, dz); if (L > uz) { uz = L; ex = dx / L; ez = dz / L; } }
    Object.assign(bilgi, { i, x, z, alan, H: b.yukseklik, uzun: uz, disarida: Math.max(Math.abs(x), Math.abs(z)) > 6144 }); const S = secici(b, bilgi, rs), st = BICEM[S.katman], L0 = no(S.katman), LK = S.korKatman ? no(S.korKatman) : st.kor === 'cam' ? L0 : no(st.kor), korRenk = S.korRenk ?? S.renk, cins = S.ofis ? 1 : 0, isik = Math.round((S.isik ?? .35) * 255);
    if (b.yukseklik > 1.5) carpisma.prizma(p, havada ? T0 : T0 - 3, T, S.ad ?? 'Bina'); yapi.yer(x, z);

    // kenar kenar komşu: ortak duvar çizilmez, alçak komşunun üstünde kalan bölüm sağır duvardır
    for (let k = 0; k < m; k++) {
      const j = (k + 1) % m, ax = p[2 * k], az = p[2 * k + 1], dx = p[2 * j] - ax, dz = p[2 * j + 1] - az, L = Math.hypot(dx, dz), nx = dz / L * .8, nz = -dx / L * .8; pay[k] = -1e9; ort[k] = 0; if (b.kaba || L < .8) continue;
      let y = komsu(ax + dx * .5 + nx, az + dz * .5 + nz, i); if (y > T0 + 2 && L > 5) { y = Math.min(y, komsu(ax + dx * .14 + nx, az + dz * .14 + nz, i)); if (y > T0 + 2) y = Math.min(y, komsu(ax + dx * .86 + nx, az + dz * .86 + nz, i)); }
      if (y > T0 + 2) { pay[k] = y; ort[k] = !b.parca && !kParca && T - y < 16 ? 2 : 1; } // 2: gerçek bitişik nizam, 1: kademe
    }
    // çatı biçimi
    // büyük ya da uzun yapıda kubbe bütün tabanı örtmez: düz çatı üstünde ayrı kubbe
    if (S.cati === 'kubbe' && alan > 60 && (m < 7 || alan < uz * uz * 1.4)) { S.cati = 'duz'; if (!havada || alan > 200) S.buyukKubbe = true; }
    let cati = S.cati, sacak = T, ust = null, inme = null; const dl = b.delikler;
    if (cati === 'mansart') { const d = Math.min(1.5, Math.sqrt(alan) * .09), iniyor = Math.min(3.3, H * .28); for (const dd of [d, d * .55]) { inme = []; for (let k = 0; k < m; k++) inme[k] = ort[k] === 2 ? 0 : dd; ust = icIleri(p, inme); if (ust && cokgenAlani(ust) > alan * .35) break; ust = null; } if (ust) sacak = T - iniyor; else cati = 'duz'; }
    let kos = null; if (cati === 'besik' || cati === 'kirma') { kos = koseler(p); if (dl.length || (kos.length !== 4 && (m > 26 || alan > 1400))) cati = 'duz'; else if (kos.length !== 4) cati = 'egik'; }
    let dortlu = null; if (kos?.length === 4 && cati !== 'egik') { const q = kos.map(k => [p[2 * k], p[2 * k + 1], k]); if (!disbukey(q.flatMap(v => [v[0], v[1]]))) cati = 'egik'; else {
      const kn = [0, 1, 2, 3].map(k => Math.hypot(q[(k + 1) & 3][0] - q[k][0], q[(k + 1) & 3][1] - q[k][1])), bitisik = [0, 1, 2, 3].map(k => { let t = 0; for (let e = q[k][2]; e !== q[(k + 1) & 3][2]; e = (e + 1) % m) if (ort[e] === 2) t = 1; return t; });
      let don = kn[0] + kn[2] >= kn[1] + kn[3] ? 0 : 1; if (!don && bitisik[0] + bitisik[2] > bitisik[1] + bitisik[3]) don = 1; else if (don && bitisik[1] + bitisik[3] > bitisik[0] + bitisik[2]) don = 0;
      const r = [0, 1, 2, 3].map(k => q[(k + don) & 3]), bt = [0, 1, 2, 3].map(k => bitisik[(k + don) & 3]), yariEn = (kn[(1 + don) & 3] + kn[(3 + don) & 3]) / 4, boy = (kn[don] + kn[(2 + don) & 3]) / 2, yuk = Math.min(yariEn * (S.egim ?? .55), H * .45, 7); sacak = T - yuk; dortlu = { r, bt, yariEn, boy, yuk }; } }
    let egik = null; if (cati === 'egik') { for (const d of [Math.min(5, Math.sqrt(alan) * .3), 2.6, 1.3]) { const e = []; for (let k = 0; k < m; k++) e[k] = ort[k] === 2 ? 0 : d; const u = icIleri(p, e); if (u && cokgenAlani(u) > 3) { egik = { u, d, yuk: Math.min(d * (S.egim ?? .55), H * .4) }; break; } } if (egik) sacak = T - egik.yuk; else cati = 'duz'; }
    const tepeli = cati === 'piramit' || cati === 'koni' || cati === 'kubbe' || cati === 'sogan'; let tepe = 0; if (tepeli) { tepe = Math.min(Math.sqrt(alan) * (cati === 'kubbe' ? .5 : cati === 'sogan' ? .8 : .7), H * (havada ? .95 : .55)); sacak = T - tepe; }
    const parapet = cati === 'duz' && H > 5 ? (H > 14 ? 1 : .6) : 0;

    // duvarlar
    const kucuk = alan < 60 && b.yukseklik < 9, uzakAyri = !b.kaba && !dortlu && !tepeli && !kucuk, G = uzakAyri || kucuk ? YAKIN : ORTAK, HC = sacak - T0; yapi.H = HC; let kaymaU = Math.floor(rs(3) * 16);
    const duvarHalkasi = (h, disMi) => { const q = h.length / 2; for (let k = 0; k < q; k++) {
      const j = (k + 1) % q, ax = h[2 * k], az = h[2 * k + 1], bx = h[2 * j], bz = h[2 * j + 1], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; let y0 = T0, kor = L < 1.7 || S.kor;
      if (disMi && ort[k]) { if (pay[k] >= sacak - .4) continue; y0 = pay[k] - .8; if (ort[k] === 2) kor = true; } const s = L < 3.2 && b.yukseklik < 45 && alan < 900 && G === YAKIN ? 1 : G, ustu = disMi ? sacak : T;
      if (kor) { yapi.boya(LK, ort[k] === 2 && disMi ? korRenk : S.renk, tohum, cins + 2, 0); yapi.duvar(ax, az, bx, bz, y0, ustu, ustu, T0, 0, st.kor === 'cam' ? Math.max(1, Math.round(L / st.aks)) : L, s); }
      else { const nb = Math.max(1, Math.round(L / st.aks)); yapi.boya(L0, S.renk, tohum, cins, isik); yapi.duvar(ax, az, bx, bz, y0, ustu, ustu, T0, kaymaU, kaymaU + nb, s); kaymaU = (kaymaU + nb + 3) % 400; }
      if (parapet && L > 4 && (alan > 260 || b.yukseklik > 30) && !(disMi && ort[k])) { yapi.boya(SIVA, S.renk.map(v => Math.min(255, v * 1.05 + 8)), tohum); const nx = -(bz - az) / L * .42, nz = (bx - ax) / L * .42; yapi.dortgen(ax, ustu, az, bx, ustu, bz, bx + nx, ustu, bz + nz, ax + nx, ustu, az + nz, 0, 0, L, 0, L, .4, 0, .4, 1); }
    } };
    duvarHalkasi(p, true); for (const d of dl) duvarHalkasi(d, false);
    if (havada) { yapi.boya(SIVA, S.renk, tohum); yapi.yatay(p, dl, T0, ex, ez, ORTAK, true); }

    // çatı
    const CK = no(S.catiKatman), CR = S.catiRenk; yapi.H = 100; yapi.boya(CK, CR, tohum);
    if (cati === 'duz') yapi.yatay(p, dl, T - parapet, ex, ez, G);
    else if (cati === 'mansart') {
      yapi.boya(no('mansart'), CR, tohum, 0, isik); let u = 0; for (let k = 0; k < m; k++) { const j = (k + 1) % m, L = Math.hypot(p[2 * j] - p[2 * k], p[2 * j + 1] - p[2 * k + 1]); if (inme[k] === 0) { if (pay[k] >= T - .4) continue; yapi.boya(LK, korRenk, tohum); } else yapi.boya(L > 2.4 ? no('mansart') : CK, CR, tohum, 0, isik);
        const nb = L > 2.4 ? Math.max(1, Math.round(L / 2.667)) * 2.6667 : L, kayma = e => ((ust[2 * e] - p[2 * e]) * (p[2 * j] - p[2 * k]) + (ust[2 * e + 1] - p[2 * e + 1]) * (p[2 * j + 1] - p[2 * k + 1])) / (L * L) * nb, s = L < 3.2 ? 1 : G; yapi.dortgen(p[2 * k], sacak, p[2 * k + 1], p[2 * j], sacak, p[2 * j + 1], ust[2 * j], T, ust[2 * j + 1], ust[2 * k], T, ust[2 * k + 1], u, 0, u + nb, 0, u + nb + kayma(j), 3.5, u + kayma(k), 3.5, s); if (L > 2.4) u = (u + nb) % 64; }
      yapi.boya(CK, CR, tohum); yapi.yatay(ust, dl, T - .05, ex, ez, G);
    } else if (dortlu) {
      const { r: [A, B, C, D], bt, yariEn, boy, yuk } = dortlu, y0 = sacak, y1 = T, k0 = cati === 'kirma' && !bt[3] ? Math.min(yariEn, boy * .42) : 0, k1 = cati === 'kirma' && !bt[1] ? Math.min(yariEn, boy * .42) : 0; let Ex = (A[0] + D[0]) / 2, Ez = (A[1] + D[1]) / 2, Fx = (B[0] + C[0]) / 2, Fz = (B[1] + C[1]) / 2; const fx = (Fx - Ex) / (boy || 1), fz = (Fz - Ez) / (boy || 1); Ex += fx * k0; Ez += fz * k0; Fx -= fx * k1; Fz -= fz * k1; const sl = Math.hypot(yariEn, yuk);
      yapi.dortgen(A[0], y0, A[1], B[0], y0, B[1], Fx, y1, Fz, Ex, y1, Ez, 0, 0, boy, 0, boy - k1, sl, k0, sl); yapi.dortgen(C[0], y0, C[1], D[0], y0, D[1], Ex, y1, Ez, Fx, y1, Fz, 0, 0, boy, 0, boy - k0, sl, k1, sl);
      if (k1) yapi.ucgen(B[0], y0, B[1], Fx, y1, Fz, C[0], y0, C[1]); if (k0) yapi.ucgen(D[0], y0, D[1], Ex, y1, Ez, A[0], y0, A[1]); yapi.boya(LK, korRenk, tohum); if (!k1) yapi.ucgen(B[0], y0, B[1], Fx, y1, Fz, C[0], y0, C[1]); if (!k0) yapi.ucgen(D[0], y0, D[1], Ex, y1, Ez, A[0], y0, A[1]);
    } else if (egik) {
      const { u, d, yuk } = egik, sl = Math.hypot(d, yuk); for (let k = 0; k < m; k++) { const j = (k + 1) % m, L = Math.hypot(p[2 * j] - p[2 * k], p[2 * j + 1] - p[2 * k + 1]); if (ort[k] === 2) { if (pay[k] >= T - .4) continue; yapi.boya(LK, korRenk, tohum); } else yapi.boya(CK, CR, tohum); yapi.dortgen(p[2 * k], sacak, p[2 * k + 1], p[2 * j], sacak, p[2 * j + 1], u[2 * j], T, u[2 * j + 1], u[2 * k], T, u[2 * k + 1], 0, 0, L, 0, L - d, sl, d, sl, G); }
      yapi.boya(CK, CR, tohum); let cx = 0, cz = 0; for (let k = 0; k < m; k++) { cx += u[2 * k] / m; cz += u[2 * k + 1] / m; } if (disbukey(u)) { const ek = Math.min(2.5, Math.sqrt(cokgenAlani(u)) * .22); for (let k = 0; k < m; k++) { const j = (k + 1) % m; yapi.ucgen(u[2 * k], T, u[2 * k + 1], cx, T + ek, cz, u[2 * j], T, u[2 * j + 1], G); } } else yapi.yatay(u, null, T, ex, ez, G);
    } else if (tepeli) {
      const profil = cati === 'kubbe' ? [[1, 0], [.92, .38], [.71, .71], [.38, .92], [.02, 1]] : cati === 'sogan' ? [[1, 0], [1.08, .25], [.8, .5], [.3, .72], [.02, 1]] : [[1, 0], [.01, 1]];
      for (let q = 1; q < profil.length; q++) { const [s0, h0] = profil[q - 1], [s1, h1] = profil[q]; for (let k = 0; k < m; k++) { const j = (k + 1) % m, X = (e, s) => x + (p[2 * e] - x) * s, Z = (e, s) => z + (p[2 * e + 1] - z) * s, L = Math.hypot(p[2 * j] - p[2 * k], p[2 * j + 1] - p[2 * k + 1]); yapi.dortgen(X(k, s0), sacak + tepe * h0, Z(k, s0), X(j, s0), sacak + tepe * h0, Z(j, s0), X(j, s1), sacak + tepe * h1, Z(j, s1), X(k, s1), sacak + tepe * h1, Z(k, s1), 0, h0 * tepe, L * s0, h0 * tepe, L * s1, h1 * tepe, 0, h1 * tepe); } }
    }
    if (uzakAyri) { // uzaktan: sadeleşmiş dış çizgi, tek kademe duvar, düz çatı
      const q = sade(p, b.yukseklik > 60 ? .6 : 1.3), h = []; for (const k of q) h.push(p[2 * k], p[2 * k + 1]); yapi.H = HC; let u = 0;
      for (let e = 0; e < q.length; e++) { const f = (e + 1) % q.length; let y = 1e9; for (let k = q[e]; k !== q[f]; k = (k + 1) % m) y = Math.min(y, pay[k]); if (y >= T - 1.5) continue; const y0 = y > T0 ? y - .8 : T0, ax = h[2 * e], az = h[2 * e + 1], bx = h[2 * f], bz = h[2 * f + 1], L = Math.hypot(bx - ax, bz - az), sagir = S.kor || y > T0, nb = Math.max(1, Math.round(L / st.aks));
        if (sagir) yapi.boya(LK, korRenk, tohum, cins + 2, 0); else yapi.boya(L0, S.renk, tohum, cins, isik); yapi.duvar(ax, az, bx, bz, y0, T, T, T0, u, u + (sagir && st.kor !== 'cam' ? L : nb), UZAK); u = (u + nb) % 400; }
      yapi.H = 100; yapi.boya(CK, CR, tohum); yapi.yatay(h, dl, T - parapet, ex, ez, UZAK);
    }
    if (b.kaba) continue;

    // çatı üstü: baca duvarı, asansör kulesi, klima, su deposu
    const yb = T - parapet;
    if (S.baca) for (let k = 0, ad = 0; k < m && ad < 3; k++) { const j = (k + 1) % m, dx = p[2 * j] - p[2 * k], dz = p[2 * j + 1] - p[2 * k + 1], L = Math.hypot(dx, dz); if (L < 5 || !(ort[k] === 2 || (S.baca > 1 && L > uz * .7)) || pay[k] > T + 1.5) continue; ad++; const t = .3 + rs(20 + k) * .4, cx = p[2 * k] + dx * t - dz / L * .45, cz = p[2 * k + 1] + dz * t + dx / L * .45, w = Math.min(4.2, L * .3), yk = 1.3 + rs(30 + k) * 1.1; yapi.boya(LK, S.bacaRenk ?? korRenk, tohum); yapi.kutu(cx, cz, dx / L, dz / L, w, .75, T - 2.5, T + yk, 1, SIVA);
      yapi.boya(SIVA, [176, 98, 66], tohum); yapi.kutu(cx, cz, dx / L, dz / L, w * .72, .24, T + yk, T + yk + .55, 1); }
    if (S.ekipman && cati === 'duz' && alan > 110) {
      const adet = Math.min(7, 1 + Math.floor(alan / 420 * S.ekipman)), yer = q => { for (let d = 0; d < 5; d++) { const a = (rs(40 + q * 9 + d) - .5) * uz * .8, c = (rs(41 + q * 9 + d) - .5) * Math.min(uz, alan / uz) * .7, X = x + ex * a - ez * c, Z = z + ez * a + ex * c; if (icinde(p, X, Z) && !dl.some(h => icinde(h, X, Z))) return [X, Z]; } return null; };
      const m0 = yer(0); if (m0) { yapi.boya(LK, S.renk.map(v => v * .92), tohum, 0, 0); const h = 2.6 + rs(9) * (b.yukseklik > 50 ? 4 : 1.2), w = Math.min(uz * .4, 3 + Math.sqrt(alan) * .16); yapi.kutu(m0[0], m0[1], ex, ez, w, Math.min(w, alan / uz * .5), yb, yb + h, b.yukseklik > 60 ? 0 : 1, no('cakil')); }
      for (let q = 1; q < adet; q++) { const c = yer(q); if (!c) continue; const g = 150 + rs(60 + q) * 70; yapi.boya(no('cinko'), [g, g, g + 3], tohum); yapi.kutu(c[0], c[1], ex, ez, 1.4 + rs(70 + q) * 2.6, 1.2 + rs(80 + q) * 1.4, yb, yb + .9 + rs(90 + q) * 1.1, 1); }
      if (S.suDeposu && rs(11) < S.suDeposu) { const c = yer(8); if (c) { const [X, Z] = c; yapi.boya(SIVA, [64, 58, 52], tohum); for (const [a, d] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) yapi.kutu(X + a * 1.1, Z + d * 1.1, 1, 0, .22, .22, yb, yb + 3.4, 1); yapi.boya(SIVA, rs(12) > .5 ? [118, 88, 62] : [92, 72, 56], tohum); yapi.koni(X, Z, 1.9, 1.75, yb + 3.3, yb + 6.8, 9, 1); yapi.boya(SIVA, [72, 66, 60], tohum); yapi.koni(X, Z, 2.05, .1, yb + 6.8, yb + 8.2, 9, 1); } }
    }
    if (S.minare) for (let q = 0; q < S.minare; q++) { // köşede minare
      const ke = Math.floor(rs(13) * m + q * m / 2) % m, X = p[2 * ke] + (p[2 * ke] - x) * .06, Z = p[2 * ke + 1] + (p[2 * ke + 1] - z) * .06, yk = T0 + Math.max(24, H * 2 + 6 + rs(14) * 8), r = .95 + H * .012; yapi.boya(no('tas'), [226, 218, 202], tohum); yapi.kutu(X, Z, ex, ez, r * 2.8, r * 2.8, T0 - 1, T0 + 5, 0); yapi.koni(X, Z, r, r * .9, T0 + 5, yk, 10, 0); yapi.koni(X, Z, r * .95, r * 1.75, yk * .74 + T0 * .26 - 1, yk * .74 + T0 * .26, 10, 0, true); yapi.koni(X, Z, r * 1.75, r * 1.75, yk * .74 + T0 * .26, yk * .74 + T0 * .26 + 1, 10, 0);
      yapi.boya(no('cinko'), [122, 132, 140], tohum); yapi.koni(X, Z, r * 1.05, .06, yk, yk + 5.5, 10, 0); carpisma.koni(X, Z, r + .3, r * .5, T0, yk + 4, 'Minare'); }
    if (S.buyukKubbe) { const r = Math.min(alan / uz, uz) * .36; yapi.boya(no('tas'), [214, 206, 190], tohum); yapi.koni(x, z, r * 1.04, r * 1.04, T - .5, T + r * .3, 14, 0); yapi.boya(no('cinko'), [128, 138, 146], tohum); yapi.kubbe(x, z, r, T + r * .3, r * .78, 16, 0); carpisma.koni(x, z, r, r * .3, T - .5, T + r * 1.05, 'Cami'); }
    if (S.kule) { const e = Math.min(6.5, alan / uz * .5), X = x + ex * (uz * .5 - e * .6), Z = z + ez * (uz * .5 - e * .6), yk = T + Math.max(9, H * .7); yapi.boya(LK, S.renk, tohum, 2); yapi.kutu(X, Z, ex, ez, e, e, T0 - 1, yk, 0); yapi.boya(CK, CR, tohum); yapi.koni(X, Z, e * .72, .05, yk, yk + e * (1 + rs(15) * 1.6), 4, 0); carpisma.kutu(X, Z, e, e, Math.atan2(-ez, ex), T0, yk + e, 'Kilise kulesi'); }
    if (S.anten) { yapi.boya(SIVA, [196, 198, 200], tohum); const yk = T + b.yukseklik * .16; yapi.koni(x, z, 1.1, .3, T - 1, yk, 6, 0); carpisma.koni(x, z, 1.2, .4, T, yk, 'Anten'); }
  }
  return { taban, tavan, yok, mx, mz };
}
