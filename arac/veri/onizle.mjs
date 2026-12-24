// Kuşbakışı önizleme PNG'si (kuzey yukarıda). Simgeler kırmızı artı.
import * as G from './geo.mjs';

const ciftler = (p) => Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]);

export function onizle(v, simgeler, pencere, genislik = 1800) {
  const sinir = pencere || v.sinir;
  const hucre = (sinir.maxX - sinir.minX) / genislik;
  const r = G.raster(sinir.minX, sinir.minZ, sinir.maxX, sinir.maxZ, hucre);
  const { w, h } = r, rgb = new Uint8Array(w * h * 3);
  const boya = (renk) => (i) => rgb.set(renk, i * 3);
  let tepe = 1;
  for (const y of v.yukseklik.veri) tepe = Math.max(tepe, y);
  for (let s = 0; s < h; s++) for (let c = 0; c < w; c++) { // zemin: kot rengi + gölge
    const x = sinir.minX + c * hucre, z = sinir.minZ + s * hucre, y = v.h(x, z);
    const t = Math.pow(Math.max(0, y) / tepe, 0.8), golge = Math.max(0.55, Math.min(1.35, 1 + (v.h(x - 30, z - 30) - y) * -0.035));
    rgb.set([Math.min(255, (225 - 70 * t) * golge), Math.min(255, (218 - 110 * t) * golge), Math.min(255, (200 - 130 * t) * golge)], (s * w + c) * 3);
  }
  for (const [liste, renk] of [[v.park, [160, 205, 130]], [v.orman, [110, 165, 95]], [v.su, [90, 150, 215]]])
    G.doldur(r, liste.map(ciftler), boya(renk));
  for (const y of v.yollar) {
    const p = ciftler(y.nokta), renk = y.tur === 'demiryolu' ? [120, 80, 140] : y.kopru ? [230, 120, 20] : [255, 255, 255];
    for (let i = 1; i < p.length; i++) G.cizgi(r, p[i - 1], p[i], boya(renk));
  }
  for (const b of v.binalar) {
    const t = Math.min(1, b.yukseklik / 120);
    G.doldur(r, [ciftler(b.dis), ...b.delikler.map(ciftler)], boya(t < 0.3 ? [150 - 250 * t, 130 - 220 * t, 125 - 160 * t] : [75 + 250 * (t - 0.3), 40, 110]));
  }
  for (const s of simgeler) {
    for (let k = -9; k <= 9; k++) for (let e = -1; e <= 1; e++) {
      for (const [dc, ds] of [[k, e], [e, k]]) {
        const c = Math.floor((s.x - sinir.minX) / hucre) + dc, q = Math.floor((s.z - sinir.minZ) / hucre) + ds;
        if (c >= 0 && q >= 0 && c < w && q < h) rgb.set([225, 0, 0], (q * w + c) * 3);
      }
    }
  }
  return G.pngYaz(w, h, rgb);
}
