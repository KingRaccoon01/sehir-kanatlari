// Veri alanının dışını dolduran kurgu şehir: bükülmüş sokak ızgarası, bitişik parseller, parklar. Çıktı gerçek veriyle aynı biçimdedir.
import { YARI, gur, fbm, rast2 } from './_sehir-alan.js';

/**
 * bolgeler: [{ icinde(x,z), mahalle? (m: bu boyda, her biri başka yöne bakan parçalara böl), aci (derece), blok: [boy, en], bukum (m), sokak, kat: [enAz, enCok], parsel }]
 * disari: 6144 m dışında da kaba kütleler konur (kaba: true, tek blok = 1-2 kutu).
 */
export function disSehirKur({ sinir, disSu, bolgeler, park = .08, disari = 8200, yasak = () => false }) {
  const yollar = [], binalar = [], parklar = [], icte = (x, z, p = 0) => x > sinir.minX - p && x < sinir.maxX + p && z > sinir.minZ - p && z < sinir.maxZ + p;
  const parcalar = []; bolgeler.forEach((B, bn) => {
    if (!B.mahalle) { parcalar.push({ ...B, bn, ox: 0, oz: 0, cap: disari * 1.45 }); return; }
    const M = B.mahalle, tohum = (i, j) => [(i + .15 + rast2(i, j + 3) * .7) * M, (j + .15 + rast2(j + 7, i) * .7) * M], g = Math.ceil(disari / M);
    const sahip = (x, z) => { x += (gur(x / 260, z / 260) - .5) * 160; z += (gur(x / 260 + 9, z / 260) - .5) * 160; const a = Math.floor(x / M), b = Math.floor(z / M); let en = 1e18, k = 0; for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) { const [p, q] = tohum(i, j), d = (p - x) ** 2 + (q - z) ** 2; if (d < en) { en = d; k = i * 1000 + j; } } return k; };
    for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const [ox, oz] = tohum(i, j), r = rast2(i + 5, j * 3); parcalar.push({ ...B, bn: bn + parcalar.length * 7, ox, oz, cap: M * 1.25, aci: B.aci + (r - .5) * 100, blok: [B.blok[0] * (.8 + r * .5), B.blok[1] * (.9 + rast2(j, i) * .35)], icinde: (x, z) => B.icinde(x, z) && sahip(x, z) === i * 1000 + j }); }
  });
  parcalar.forEach(B => { const { bn, ox, oz, cap } = B;
    const c = Math.cos(B.aci * Math.PI / 180), s = Math.sin(B.aci * Math.PI / 180), [Lx, Lz] = B.blok, bk = B.bukum ?? 0;
    const W = (i, j) => { const u = i * Lx, v = j * Lz, x = ox + u * c - v * s, z = oz + u * s + v * c; return [x + (gur(x / 700 + bn * 9, z / 700) - .5) * bk * 2 + (rast2(i + bn, j) - .5) * bk * .25, z + (gur(x / 700 + 31, z / 700 + bn) - .5) * bk * 2 + (rast2(j, i + bn) - .5) * bk * .25]; };
    const parkMi = (i, j, x, z) => rast2(i * 1.7 + bn * 40, j * 2.3) > .985 || fbm(x / 520 + 17, z / 520) > .76 - park;
    const nx = Math.ceil(cap / Lx), nz = Math.ceil(cap / Lz), uygun = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < disari && !icte(x, z, 2) && B.icinde(x, z);
    for (let j = -nz; j < nz; j++) for (let i = -nx; i < nx; i++) {
      const a = W(i, j), kabaX = ox + (i + .5) * Lx * c - (j + .5) * Lz * s, kabaZ = oz + (i + .5) * Lx * s + (j + .5) * Lz * c; if (Math.max(Math.abs(kabaX), Math.abs(kabaZ)) > disari + 200 || icte(kabaX, kabaZ, -200)) continue;
      const b = W(i + 1, j), e = W(i + 1, j + 1), d = W(i, j + 1), mx = (a[0] + e[0]) / 2, mz = (a[1] + e[1]) / 2, ic = Math.max(Math.abs(mx), Math.abs(mz)) < YARI - 30; if (!B.icinde(mx, mz)) continue;
      const su = q => disSu(q[0], q[1]) > -14, anaI = i % 5 === 0, anaJ = j % 6 === 0, buPark = ic && parkMi(i, j, mx, mz), ust = W(i + .5, j - .5), sol = W(i - .5, j + .5);
      if (ic) for (const [q, ana, oteki] of [[b, anaJ, buPark && parkMi(i, j - 1, ...ust)], [d, anaI, buPark && parkMi(i - 1, j, ...sol)]]) if ((ana || !oteki) && uygun(...a) && uygun(...q) && !su(a) && !su(q)) yollar.push({ tur: ana ? 'secondary' : 'residential', kopru: false, genislik: ana ? 13 : B.sokak ?? 7, ad: null, nokta: new Float32Array([...a, ...q]) });
      if (icte(mx, mz) || su(a) || su(b) || su(e) || su(d) || [a, b, e, d].some(q => icte(q[0], q[1], -4))) continue;
      if (parkMi(i, j, mx, mz) || (B.mahalle && ![a, b, e, d].every(q => B.icinde(q[0], q[1])))) { /* mahalle sınırında artan parça da yeşil */ if (ic) parklar.push(new Float32Array([...a, ...b, ...e, ...d].map((v, k) => v + ((k & 1 ? mz : mx) - v) * .09))); continue; } if (yasak(mx, mz)) continue;
      const P = (u, v) => [(a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + e[0] * u) * v, (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + e[1] * u) * v];
      const uz = Math.max(sinir.minX - mx, mx - sinir.maxX, sinir.minZ - mz, mz - sinir.maxZ), px = ((B.sokak ?? 7) / 2 + 3.2) / Lx, pz = ((B.sokak ?? 7) / 2 + 3.2) / Lz, derin = Math.min(.5 - pz - .04, 13 / Lz), [k0, k1] = B.kat, yog = fbm(mx / 700 + 3, mz / 700 + 8);
      const adet = ic ? Math.max(2, Math.round(Lx * (1 - 2 * px) / ((B.parsel ?? 17) * (1 + Math.min(1.4, Math.max(0, uz) / 1500))))) : 1;
      for (const [v0, v1] of [[pz, pz + derin], [1 - pz - derin, 1 - pz]]) { let y = k0 + (k1 - k0) * yog; for (let k = 0; k < adet; k++) {
        const u0 = px + (1 - 2 * px) * k / adet, u1 = px + (1 - 2 * px) * (k + 1) / adet, r = rast2(i * 13 + k * 3 + v0 * 50, j * 7 + bn); if (r > .95 && ic) continue; const kat = Math.max(2, Math.round(y + (r - .5) * (k1 - k0) * .7)), H = (B.kule && rast2(i + k, j) > 1 - B.kule * yog ? kat * 2.6 : kat) * 3.1 + 1, q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
        binalar.push({ tur: 'konut', cati: 'duz', parca: false, yukseklik: H, altYukseklik: 0, dis: new Float32Array(q.flat()), delikler: [], kurgu: true, kaba: !ic }); } }
    }
  });
  return { yollar, binalar, parklar };
}
