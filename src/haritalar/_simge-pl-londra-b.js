// Londra simge modelleri 2: The Shard, Gherkin, One Canada Square, Buckingham, Beyaz Kule, Nelson Sütunu, Westminster Köprüsü.
import { ara, kabuk, kemerliKopru } from './_simge-pl-arac.js';

const PI = Math.PI, PORTLAND = [234, 230, 218], KURSUN = [140, 150, 156], ALTIN = [255, 196, 84];

export function shard(m) {
  const s = m.s.simge('shard'), P = [], Y = m.yakin; for (const i of s.binalar) { const b = m.s.bina(i); if (b.yukseklik > 200) for (let k = 0; k < b.dis.length; k += 2) P.push([b.dis[k] - s.x, b.dis[k + 1] - s.z]); else kabuk(m, b, { ox: s.x, oz: s.z, y1: b.yukseklik, duvar: ['cam', [186, 204, 214]], cati: ['duz', [170, 172, 174]], pay: .1, pencere: .4, ad: 'The Shard' }); }
  // tabanın dışbükey zarfı, 8 köşeye indirilmiş
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const carp = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), yari = q => { const h = []; for (const p of q) { while (h.length > 1 && carp(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  let H = [...yari(P), ...yari([...P].reverse())]; while (H.length > 8) { let en = 1e9, k = 0; H.forEach((b, i) => { const t = Math.abs(carp(H.at(i - 1), b, H[(i + 1) % H.length])); if (t < en) { en = t; k = i; } }); H.splice(k, 1); } H.reverse(); // dıştan bakınca saat yönü tersine
  const C = [0, 1].map(k => H.reduce((t, p) => t + p[k], 0) / H.length), TEPE = 326, YUK = [306, 292, 310, 288, 302, 296, 309, 290], uc = (p, y, pay = 0) => { const k = 1 - y / TEPE, dx = p[0] - C[0], dz = p[1] - C[1], L = Math.hypot(dx, dz); return [C[0] + dx * k + dx / L * pay, y, C[1] + dz * k + dz / L * pay]; }, e = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  m.aydinlat([190, 212, 255], 236, 312, 0, 1); H.forEach((a, i) => { const b = H[(i + 1) % H.length], h = YUK[i % 8], A = e(a, b, -.012), Bq = e(b, a, .045); for (let k = 0; k < 8; k++) { const y0 = k ? h * k / 8 : -3, y1 = h * (k + 1) / 8, tepe = k > 6; m.boya('cam', tepe ? [226, 236, 244] : [226, 236, 242], tepe ? .12 : .42).dort(uc(A, y0, .4), uc(Bq, y0, .4), uc(Bq, y1, .4), uc(A, y1, .4)); } m.boya('duz', [210, 216, 220]).kiris(uc(A, 0, .5), uc(A, h, .5), .4); });
  m.boya('cam', [110, 126, 138], .4); for (let k = 0; k < 5; k++) H.forEach((a, i) => { const b = H[(i + 1) % H.length], y = k * 56; m.dort(uc(a, y, -.9), uc(b, y, -.9), uc(b, y + 56, -.9), uc(a, y + 56, -.9)); }); m.boya('demir', [200, 206, 212]); for (let y = 250; y < 304; y += 7) m.kutu(C[0], y, C[1], 40 * (1 - y / TEPE), .5, 34 * (1 - y / TEPE), { alt: true });
  for (let y = -3; y < 298; y += 12) m.engelPrizma(H.flatMap(q => { const u = uc(q, Math.max(0, y + 3), .5); return [u[0], u[2]]; }), y, y + 12); m.engelKoni(C[0], C[1], 3, 1, 298, 310); m.lamba(C[0], 312, C[1], [4, .2, .1], 1);
}

export function gherkin(m) {
  const R = [[0, 24.4], [10, 25.6], [30, 27.3], [55, 28.3], [72, 28.2], [95, 26.8], [115, 24.2], [132, 20.6], [146, 16.6], [158, 12.2], [168, 7.8], [175, 4], [179.6, .4]], Y = m.yakin, n = Y ? 36 : 18, K = Y ? 44 : 22, r = y => ara(R, y), nokta = (i, j) => { const y = 8 + 171.6 * (j / K) ** .97, a = (i + (j & 1) * .5) / n * 2 * PI, q = r(y); return [Math.cos(a) * q, y, -Math.sin(a) * q]; }; m.aydinlat([196, 220, 255], 150, 182, 0, .9);
  const yuz = (a, b, c) => { const o = [0, 1, 2].map(k => (a[k] + b[k] + c[k]) / 3), f = ((Math.atan2(-o[2], o[0]) / (2 * PI) * 6 - o[1] / 86) % 1 + 2) % 1; m.boya('camduz', f < .3 ? [58, 76, 86] : [196, 220, 226], o[1] > 165 ? .9 : .4).ucgen(a, b, c); }; // koyu sarmal bantlar
  for (let j = 0; j < K; j++) for (let i = 0; i < n; i++) { const t = j & 1, a = nokta(i, j), b = nokta(i + 1, j); if (t) { const c = nokta(i + 1, j + 1); yuz(a, b, c); yuz(a, c, nokta(i, j + 1)); } else { const c = nokta(i, j + 1); yuz(a, b, c); yuz(b, nokta(i + 1, j + 1), c); } if (Y) { m.boya('duz', [222, 228, 232]); m.kiris(a, nokta(t ? i + 1 : i, j + 1), .22); m.kiris(a, nokta(t ? i : i - 1, j + 1), .22); } }
  m.boya('camduz', [90, 104, 112], .8).donel(0, 0, [[22, -3], [22, 8]], 24); m.boya('duz', [232, 236, 238]); for (let i = 0; i < 18; i++) for (const d of [-1, 1]) { const a = i / 18 * 2 * PI, b = a + d * PI / 18; m.kiris([Math.cos(a) * 24.6, -2, -Math.sin(a) * 24.6], [Math.cos(b) * 25.4, 8.4, -Math.sin(b) * 25.4], .8); } m.boya('duz', [30, 34, 38]).donel(0, 0, [[4, 175], [0, 180.6]], 12);
  for (let y = -3; y < 178; y += 9) m.engelKoni(0, 0, r(y) + .4, r(y + 9) + .4, y, y + 9); m.lamba(0, 181.4, 0, [4, .2, .1], 1);
}

export function canary(m) { // çentikli köşeler, paslanmaz çelik, piramit çatı
  const C = [214, 220, 224], ha = (a, b, c) => [-a, -c, -c, -c, -c, -b, c, -b, c, -c, a, -c, a, c, c, c, c, b, -c, b, -c, c, -a, c]; m.aydinlat([200, 214, 255], 200, 240, 0, .8); m.boya('izgara', C, .5).prizma(ha(29.5, 29.5, 24.5), 8, 196); m.prizma(ha(26.5, 26.5, 22), 196, 209); m.boya('camduz', [110, 124, 134], .9).prizma(ha(28.5, 28.5, 24), -3, 8); m.boya('demir', [186, 194, 200]).prizma(ha(27, 27, 22.4), 203, 205); m.boya('kursun', [206, 214, 220]).kesik(0, 209, 0, 44, 44, .4, .4, 30); m.boya('demir', [226, 232, 236]); m.cevre(4, () => { m.kiris([22, 209, 22], [0, 239, 0], .7); for (let y = 212; y < 236; y += 4) { const w = 22 * (1 - (y - 209) / 30); m.kutu(0, y, w, 2 * w, .35, .3); } });
  m.engelKutu(0, 0, 59, 49, -3, 209); m.engelKutu(0, 0, 49, 59, -3, 209); m.engelKoni(0, 0, 27, 1, 209, 239); m.lamba(0, 240.6, 0, [7, 7, 7], 1);
}

export function buckingham(m) {
  const s = m.s.simge('buckingham'), T = PORTLAND, T2 = [244, 240, 230], tas = (r = T) => m.boya('tas', r); m.aydinlat([255, 210, 146], 0, 27, .3, .05); s.binalar.forEach((i, k) => { const b = m.s.bina(i); if (b.yukseklik > 5) kabuk(m, b, { ox: s.x, oz: s.z, y1: b.yukseklik * .92 + k * .03, duvar: ['klasik', T], cati: ['kursun', [168, 174, 178]], catiH: 1.4, pay: 1.2, ad: 'Buckingham Sarayı' }); });
  m.it({ don: s.yon }, () => m.it({ x: -16, z: -72, don: PI }, () => { // doğu cephesi
    for (const [x, w] of [[0, 17], [-47, 13], [47, 13]]) { m.boya('klasik', T, .25).kutu(x, -3, 0, w, 26, 4.4); for (let i = 0; i < 4; i++) tas().sutun(x + (i - 1.5) * w * .29, 7.4, 2.7, .72, 13.4); tas(T2).kutu(x, 20.8, 1, w + 1.4, 1.7, 5.4); m.levha([[x - w / 2 - .7, 22.5], [x + w / 2 + .7, 22.5], [x, 22.5 + w * .27]], [], -1.4, 3.6); }
    tas(T2).kutu(0, 21.8, -.4, 108, 1, 1.4); m.kutu(0, 6.8, 2.6, 18, .5, 3.4); m.boya('duz', [230, 230, 226]).kiris([0, 24, -4], [0, 40, -4], .3); m.boya('duz', [30, 44, 120]).kutu(2.6, 35.6, -4, 5, 3, .1); m.boya('duz', [206, 30, 44]).kutu(2.6, 36.8, -4, 5.1, .7, .16); m.kutu(2.6, 35.5, -4, .7, 3.2, .16);
  }));
  const ax = -4068, az = 518.4; m.it({ x: ax - s.x, y: m.s.zemin(ax, az) - s.taban, z: az - s.z, don: s.yon + PI }, () => { // Victoria Anıtı: gizlenen genel gövdenin yerinde
    const M = [244, 243, 238]; tas(M).donel(0, 0, [[14, -2], [14, .8], [11.6, 1], [11.6, 1.8], [0, 1.9]], 24); m.kutu(0, 1.8, 0, 7, 6, 7); m.kutu(0, 7.8, 0, 4.6, 9.4, 4.6); m.kutu(0, 17.2, 0, 5.6, .8, 5.6); m.cevre(4, () => { m.boya('duz', M).heykel(0, 5, 3.4, 5.6); m.boya('duz', [86, 104, 92]).heykel(7.4, 1.7, 7.4, 3.6); }); m.boya('altin', ALTIN); m.heykel(0, 18, 0, 6.6); for (const q of [-1, 1]) m.kiris([0, 22.4, 0], [q * 2.4, 25, 0], .3, 1.6); m.engelKoni(0, 0, 14, 11.6, -2, 1.9, 'Victoria Anıtı'); m.engelKoni(0, 0, 5, 2.6, 1.9, 25, 'Victoria Anıtı'); });
}

export function beyazKule(m) {
  const T = [226, 216, 194], T2 = [240, 234, 218], W = 34, D = 31.5, pencere = (x, y, w, h, z) => m.boya('pencere', T2, .35).dort([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]); m.aydinlat([255, 214, 150], 0, 34, .95, .8); m.boya('moloz', T).kutu(0, -3, 0, W, 29, D); m.boya('kursun', KURSUN); m.besik(-W / 2 + 3, W / 2 - 3, -D / 2 + 2, 0, 26, 2.6); m.besik(-W / 2 + 3, W / 2 - 3, 0, D / 2 - 2, 26, 2.6); m.boya('moloz', T).donel(W / 2, -D / 4, [[5.4, -3], [5.4, 26], [0, 26.2]], 12, { bas: -PI / 2, son: PI / 2 });
  m.cevre(4, (_, i) => { const d = i & 1 ? W / 2 : D / 2, u = i & 1 ? D : W; m.boya('moloz', T); for (let x = -u / 2 + 1; x < u / 2; x += 2.2) m.kutu(x, 26, d - .4, 1.2, 1.6, .8); for (let k = 0; k <= 5; k++) m.kutu(-u / 2 + k / 5 * u, -3, d + .3, 1.5, 27, .8); for (let k = 0; k < 5; k++) for (const [y, h] of [[6, 3], [13, 3.6], [19.6, 3.4]]) pencere(-u / 2 + (k + .5) / 5 * u, y, 2, h, d + .06); });
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.it({ x: a * (W / 2 - .6), z: b * (D / 2 - .6) }, () => { m.boya('moloz', T); if (a > 0 && b > 0) m.donel(0, 0, [[3.6, -3], [3.6, 32]], 14); else m.kutu(0, -3, 0, 6, 35, 6); m.boya('tas', T2).kutu(0, 31.6, 0, 6.6, .8, 6.6); if (!(a > 0 && b > 0)) m.cevre(4, () => pencere(0, 27.4, 1.6, 3.2, 3.08)); m.boya('kursun', [120, 132, 138]).donel(0, 0, [[3, 32.4], [3.1, 33.4], [2.5, 34.8], [1.2, 36], [.4, 37.4], [.1, 38.4]], 12, { yumusak: true }); m.boya('altin', ALTIN).kiris([0, 38.2, 0], [0, 41, 0], .14); m.kutu(.6, 40, 0, 1.2, .6, .08); m.engelKutu(0, 0, 6.4, 6.4, -3, 37); }); m.engelKutu(0, 0, W + 1, D + 1, -3, 28);
}

export function nelson(m) { // ölçüler verideki parçalardan: kaide 14 m, gövde 43 m'ye, heykel tepesi 51,6 m
  const T = [206, 200, 186], BR = [84, 82, 70]; m.aydinlat([255, 224, 176], 0, 52, .6, .3); m.boya('tas', T);
  for (const [w, y] of [[16.4, 1.9], [10.4, 2.6], [9, 3.5], [7.8, 4.5]]) m.kutu(0, -2, 0, w, y + 2, w);
  m.kutu(0, 4.5, 0, 5.4, 7.6, 5.4); m.kutu(0, 12, 0, 6.8, 1, 6.8, { alt: true }); m.kutu(0, 13, 0, 4.6, 1, 4.6); m.boya('duz', BR).cevre(4, () => m.kutu(0, 5.6, 2.7, 4.2, 4.4, .2));
  m.boya('tas', T).donel(0, 0, [[2.1, 14], [2.1, 14.5], [1.7, 15.2], [1.45, 41.4]], 20); if (m.yakin) m.cevre(20, () => m.kiris([1.68, 15.3, 0], [1.46, 41.2, 0], .14)); m.boya('duz', BR).donel(0, 0, [[1.45, 41], [1.6, 41.8], [2.3, 43]], 12); m.kutu(0, 43, 0, 4.6, 1, 4.6, { alt: true });
  m.boya('tas', T).donel(0, 0, [[1.4, 44], [1.4, 45.7], [1.1, 46]], 12); m.boya('duz', [176, 170, 156]).heykel(0, 46, 0, 5.6);
  m.cevre(4, () => m.it({ z: 12.2 }, () => { m.boya('tas', T).kutu(0, -2, 0, 3.2, 4.9, 6.8); m.it({ y: 1.3 }, () => { m.boya('duz', BR).kesik(0, 1.6, -.4, 1.7, 4.8, 1.2, 4.2, 1.5); m.kesik(0, 2.2, 1.7, 1.9, 1.7, 1.3, 1.3, 2); for (const q of [-1, 1]) m.kutu(q * .5, 1.6, 2.4, .5, .5, 1.6); }); m.engelKutu(0, 0, 3.2, 6.8, -2, 5); }), PI / 4);
  m.engelKutu(0, 0, 16.4, 16.4, -2, 2); m.engelKutu(0, 0, 8.4, 8.4, 2, 4.5); m.engelKutu(0, 0, 6, 6, 4.5, 14); m.engelKoni(0, 0, 1.9, 1.6, 14, 43); m.engelKoni(0, 0, 2.6, 1.6, 43, 46); m.engelKoni(0, 0, 1.2, .5, 46, 51.6);
}

export function westminsterKoprusu(m, e) {
  const n = 7, g = e.L / n; m.aydinlat([220, 244, 214], e.su, e.su + 9, .5, .3); kemerliKopru(m, { L: e.L, w: 25, ust: e.ust, su: e.su, ayak: 3, kemerler: Array.from({ length: n }, (_, i) => ({ c: (i + .5) * g, w: g - 3, yuk: Math.max(2, e.ust((i + .5) * g) - e.su - 3), omuz: 1.4 })), yan: ['demir', [128, 158, 128]], korkuluk: ['demir', [150, 178, 146]] });
  for (let i = 1; i < n; i++) for (const q of [-1, 1]) { const x = i * g, y = e.ust(x); m.boya('demir', [120, 150, 122]).kiris([x, y + 1, q * 12.4], [x, y + 5.4, q * 12.4], .3); m.boya('duz', [250, 244, 224]); for (const d of [-.8, 0, .8]) m.kutu(x + d, y + (d ? 4.8 : 5.4), q * 12.4, .55, .7, .55); m.lamba(x, y + 5.6, q * 12.4, [1.6, 1.25, .75]); }
}
