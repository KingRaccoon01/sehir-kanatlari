// Geometri, raster ve PNG yardımcıları. Noktalar [x, z] dizileri.
import zlib from 'node:zlib';

export const alan = (p) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
export const merkez = (p) => [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length];
export function noktaIcinde(p, x, z) {
  let ic = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < p[i][0] + ((z - p[i][1]) / (p[j][1] - p[i][1])) * (p[j][0] - p[i][0])) ic = !ic;
  return ic;
}

export function sadelestir(p, tol) { // Douglas-Peucker, açık çizgi
  if (p.length < 3) return p;
  const tut = new Uint8Array(p.length); tut[0] = tut[p.length - 1] = 1;
  const yigin = [[0, p.length - 1]];
  while (yigin.length) {
    const [a, b] = yigin.pop();
    const [ax, az] = p[a], dx = p[b][0] - ax, dz = p[b][1] - az, l = dx * dx + dz * dz;
    let en = tol * tol, k = -1;
    for (let i = a + 1; i < b; i++) {
      const t = l ? Math.max(0, Math.min(1, ((p[i][0] - ax) * dx + (p[i][1] - az) * dz) / l)) : 0;
      const d = (p[i][0] - ax - t * dx) ** 2 + (p[i][1] - az - t * dz) ** 2;
      if (d > en) { en = d; k = i; }
    }
    if (k >= 0) { tut[k] = 1; yigin.push([a, k], [k, b]); }
  }
  return p.filter((_, i) => tut[i]);
}
export function sadelestirHalka(p, tol) { // kapalı halka (son nokta tekrarsız)
  if (p.length < 5) return p;
  let uzak = 0, en = 0;
  p.forEach((q, i) => { const d = (q[0] - p[0][0]) ** 2 + (q[1] - p[0][1]) ** 2; if (d > en) { en = d; uzak = i; } });
  const a = sadelestir(p.slice(0, uzak + 1), tol), b = sadelestir([...p.slice(uzak), p[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

const yon = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
export function kendiniKeserMi(p) {
  const n = p.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % n];
    if (yon(a, b, c) * yon(a, b, d) < 0 && yon(c, d, a) * yon(c, d, b) < 0) return true;
  }
  return false;
}

/** Açık parçaları uç uca ekleyip halkalar kurar. */
export function halkaBirlestir(parcalar) {
  const anahtar = (q) => q[0].toFixed(2) + ',' + q[1].toFixed(2);
  const kalan = parcalar.filter((p) => p.length > 1).map((p) => p.slice()), halkalar = [];
  while (kalan.length) {
    let h = kalan.pop();
    while (anahtar(h[0]) !== anahtar(h.at(-1))) {
      const uc = anahtar(h.at(-1));
      const i = kalan.findIndex((p) => anahtar(p[0]) === uc || anahtar(p.at(-1)) === uc);
      if (i < 0) break;
      const [p] = kalan.splice(i, 1);
      if (anahtar(p[0]) !== uc) p.reverse();
      h = h.concat(p.slice(1));
    }
    if (anahtar(h[0]) === anahtar(h.at(-1)) && h.length > 3) halkalar.push(h.slice(0, -1));
  }
  return halkalar;
}

// ---- raster (hücre merkezi kuralı) ----
export const raster = (x0, z0, x1, z1, hucre) => ({ x0, z0, hucre, w: Math.ceil((x1 - x0) / hucre), h: Math.ceil((z1 - z0) / hucre), get veri() { return (this._v ||= new Uint8Array(this.w * this.h)); } });
/** Halkaların tümünü birlikte çift-tek kuralıyla doldurur. */
export function doldur(r, halkalar, boya) {
  const kesisim = new Map();
  for (const p of halkalar) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j], [bx, bz] = p[i];
    if (az === bz) continue;
    const s0 = Math.max(0, Math.ceil((Math.min(az, bz) - r.z0) / r.hucre - 0.5)), s1 = Math.min(r.h - 1, Math.ceil((Math.max(az, bz) - r.z0) / r.hucre - 0.5) - 1);
    for (let s = s0; s <= s1; s++) {
      const z = r.z0 + (s + 0.5) * r.hucre;
      let l = kesisim.get(s); if (!l) kesisim.set(s, (l = []));
      l.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
  }
  for (const [s, l] of kesisim) {
    l.sort((a, b) => a - b);
    for (let i = 0; i + 1 < l.length; i += 2) {
      const c0 = Math.max(0, Math.ceil((l[i] - r.x0) / r.hucre - 0.5)), c1 = Math.min(r.w - 1, Math.ceil((l[i + 1] - r.x0) / r.hucre - 0.5) - 1);
      for (let c = c0; c <= c1; c++) boya(s * r.w + c);
    }
  }
}
export function cizgi(r, a, b, boya) { // 4-bağlantılı (flood fill sızmasın)
  let x = (a[0] - r.x0) / r.hucre, y = (a[1] - r.z0) / r.hucre;
  const x1 = (b[0] - r.x0) / r.hucre, y1 = (b[1] - r.z0) / r.hucre;
  let cx = Math.floor(x), cy = Math.floor(y);
  const ex = Math.floor(x1), ey = Math.floor(y1), dx = x1 - x, dy = y1 - y, sx = Math.sign(dx), sy = Math.sign(dy);
  let tx = dx ? (sx > 0 ? cx + 1 - x : x - cx) / Math.abs(dx) : Infinity, ty = dy ? (sy > 0 ? cy + 1 - y : y - cy) / Math.abs(dy) : Infinity;
  for (let n = Math.abs(ex - cx) + Math.abs(ey - cy); n >= 0; n--) {
    if (cx >= 0 && cy >= 0 && cx < r.w && cy < r.h) boya(cy * r.w + cx);
    if (tx < ty) { cx += sx; tx += 1 / Math.abs(dx); } else { cy += sy; ty += 1 / Math.abs(dy); }
  }
}

/** İkili maskenin sınır halkaları (dolu taraf hep aynı yanda; çift-tek ile çizilir). */
export function konturlar(r, maske, tol, enAzAlan) {
  const { w, h } = r, dolu = (c, s) => c >= 0 && s >= 0 && c < w && s < h && maske[s * w + c];
  const kenarlar = new Map(), W = w + 1;
  const ekle = (a, b) => { const l = kenarlar.get(a); l ? l.push(b) : kenarlar.set(a, [b]); };
  for (let s = 0; s < h; s++) for (let c = 0; c < w; c++) {
    if (!maske[s * w + c]) continue;
    const k = s * W + c;
    if (!dolu(c, s - 1)) ekle(k, k + 1);
    if (!dolu(c + 1, s)) ekle(k + 1, k + W + 1);
    if (!dolu(c, s + 1)) ekle(k + W + 1, k + W);
    if (!dolu(c - 1, s)) ekle(k + W, k);
  }
  const sonuc = [];
  for (const [bas, l] of kenarlar) {
    while (l.length) {
      const h_ = [bas];
      let onceki = bas, simdi = l.pop();
      while (simdi !== bas) {
        h_.push(simdi);
        const c = kenarlar.get(simdi);
        let i = c.length - 1;
        if (c.length > 1) { // köşe teması: sağa dönen kenarı seç, halka kendini kesmesin
          const d = simdi - onceki, sag = d === 1 ? W : d === W ? -1 : d === -1 ? -W : 1;
          const j = c.indexOf(simdi + sag); if (j >= 0) i = j;
        }
        onceki = simdi; simdi = c.splice(i, 1)[0];
      }
      // köşe merdivenini yumuşat: kenar orta noktaları
      const kose = h_.map((k) => [r.x0 + (k % W) * r.hucre, r.z0 + Math.floor(k / W) * r.hucre]);
      const orta = kose.map((p, i) => { const q = kose[(i + 1) % kose.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
      const p = sadelestirHalka(orta, tol);
      if (p.length >= 3 && Math.abs(alan(p)) >= enAzAlan) sonuc.push(p);
    }
  }
  return sonuc;
}

// ---- PNG ----
export function pngOku(buf) { // 8 bit RGB/RGBA, geçmesiz
  let i = 8, w, h, kanal;
  const idat = [];
  while (i < buf.length) {
    const n = buf.readUInt32BE(i), tur = buf.toString('latin1', i + 4, i + 8), d = buf.subarray(i + 8, i + 8 + n);
    if (tur === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); kanal = d[9] === 6 ? 4 : 3; if (d[8] !== 8 || d[12]) throw new Error('beklenmeyen PNG'); }
    if (tur === 'IDAT') idat.push(d);
    i += 12 + n;
  }
  const ham = zlib.inflateSync(Buffer.concat(idat)), s = w * kanal, c = Buffer.alloc(s * h);
  for (let y = 0; y < h; y++) {
    const f = ham[y * (s + 1)];
    for (let x = 0; x < s; x++) {
      const a = x >= kanal ? c[y * s + x - kanal] : 0, b = y ? c[(y - 1) * s + x] : 0, d = y && x >= kanal ? c[(y - 1) * s + x - kanal] : 0;
      let t = 0;
      if (f === 1) t = a; else if (f === 2) t = b; else if (f === 3) t = (a + b) >> 1;
      else if (f === 4) { const p = a + b - d, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - d); t = pa <= pb && pa <= pc ? a : pb <= pc ? b : d; }
      c[y * s + x] = (ham[y * (s + 1) + 1 + x] + t) & 255;
    }
  }
  return { w, h, kanal, veri: c };
}
export function pngYaz(w, h, rgb) {
  const parca = (tur, d) => {
    const b = Buffer.alloc(12 + d.length);
    b.writeUInt32BE(d.length, 0); b.write(tur, 4); d.copy(b, 8);
    b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length);
    return b;
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const ham = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(ham, y * (w * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), parca('IHDR', ihdr), parca('IDAT', zlib.deflateSync(ham, { level: 9 })), parca('IEND', Buffer.alloc(0))]);
}
