// Osmanlı camileri için ortak parçalar: minare, kubbe, alem ve merkezi kubbeli cami kuruluşu. Ölçüler yerel metre; +x kıble yönü.
import { DUZ, TAS, KURSUN, KAFES_CAM, ISIK } from './_simge-in-yapi.js';

const PI = Math.PI, ALTIN = [214, 168, 72];
export const KURSUN_RENK = [132, 141, 149], KUFEKI = [206, 199, 182];
export const kursun = m => m.boya(KURSUN, KURSUN_RENK, { ruf: .52, met: .35, sel: .34 });
export const tas = (m, renk = KUFEKI, sel = .5) => m.boya(TAS, renk, { sel });
export const cam = m => m.boya(KAFES_CAM, [150, 142, 124], { sel: .5 });

export function alem(m, x, y, z, b) { m.carpismasiz(() => { m.boya(DUZ, ALTIN, { ruf: .25, met: .9, sel: .5 }); m.doner(x, z, [[.10 * b, y - .2], [.10 * b, y + .5 * b], [.34 * b, y + .75 * b], [.10 * b, y + 1.0 * b], [.24 * b, y + 1.25 * b], [.07 * b, y + 1.5 * b], [.05 * b, y + 2.0 * b]], { n: 8 }); m.boru([[x, y + 2 * b, z - .28 * b], [x, y + 2.1 * b, z - .42 * b], [x, y + 2.45 * b, z - .46 * b], [x, y + 2.75 * b, z - .30 * b]], .07 * b, 4); m.boru([[x, y + 2 * b, z + .28 * b], [x, y + 2.1 * b, z + .42 * b], [x, y + 2.45 * b, z + .46 * b], [x, y + 2.75 * b, z + .30 * b]], .07 * b, 4); m.boru([[x, y + 2 * b, z - .28 * b], [x, y + 1.95 * b, z], [x, y + 2 * b, z + .28 * b]], .07 * b, 4); }); }

/** h: külah ucuna kadar; r: gövde yarıçapı; serefeler: şerefe kotları; kaide yüksekliği. */
export function minare(m, x, z, h, r, serefeler, { kaide = 12, renk = KUFEKI, kulah = h * .17, kare = 2.7, yiv = true } = {}) {
  const ust = h - kulah; tas(m, renk, .62); m.kutu(x, z, r * kare, r * kare, 0, kaide); m.doner(x, z, [[r * kare * .56, kaide], [r * 1.12, kaide + r * 1.5], [r * 1.12, kaide + r * 1.9]], { n: 8, duz: true });
  let y = kaide + r * 1.8, w = r; const kesit = { n: 16, duz: !yiv };
  for (const e of [...serefeler, null]) {
    const son = e === null ? ust : e - r * 1.15; tas(m, renk, .62); m.doner(x, z, [[w, y], [w * .97, son]], kesit); if (e === null) break;
    m.doner(x, z, [[w * .97, son], [w * 1.12, son + r * .22], [w * 1.12, son + r * .32], [w * 1.36, son + r * .58], [w * 1.36, son + r * .68], [w * 1.66, son + r * .98], [w * 1.72, e]], { n: 16, duz: true }); m.doner(x, z, [[w * 1.72, e], [w * 1.74, e + .12], [w * 1.74, e + 1.15], [w * 1.62, e + 1.2], [w * 1.62, e + .1], [w * .8, e + .08]], { n: 16, duz: true });
    m.boya(ISIK, [255, 206, 130], { sel: .34 }); m.carpismasiz(() => m.doner(x, z, [[w * 1.40, e - r * .46], [w * 1.62, e - r * .24]], { n: 16 })); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; m.isik(x + Math.cos(a) * w * 1.85, e + 1.4, z + Math.sin(a) * w * 1.85, [1.5, 1.05, .52]); }
    m.sus(() => { m.boya(DUZ, [40, 34, 28]); m.pencere(x + w * .95, e + .1, z, 1, 0, .75, 2); }); y = e; w *= .9;
  }
  tas(m, renk, .62); m.doner(x, z, [[w * .97, ust - .5], [w * 1.16, ust - .1], [w * 1.16, ust + .15]], { n: 16, c: false }); kursun(m); m.doner(x, z, [[w * 1.18, ust + .1], [w * .82, ust + kulah * .30], [w * .05, ust + kulah]], { n: 16 }); alem(m, x, h, z, 1.1);
}

/** Pencereli kasnak + kubbe + alem. a0/a1 verilirse yarım. */
export function kasnakliKubbe(m, x, z, r, y, kasnak, h, { pencere = 0, en = 1.1, a0, a1, payanda = false, alemBoy = r * .12 + .5, renk = KUFEKI, n } = {}) {
  const yari = a0 !== undefined, ara = yari ? { a0, a1 } : {}, dilim = n ?? Math.max(12, Math.round(r * (yari ? 1.6 : 2.6))); tas(m, renk); m.doner(x, z, [[r * 1.03, y], [r * 1.03, y + kasnak], [r * 1.07, y + kasnak + .15], [r * 1.07, y + kasnak + .5], [r * .985, y + kasnak + .55]], { n: dilim, ...ara });
  kursun(m); m.kubbe(x, z, r, y + kasnak + .45, h, { n: dilim, ...ara, adim: r > 6 ? 9 : 5 });
  const bas = yari ? a0 : 0, son = yari ? a1 : 2 * PI; cam(m); for (let i = 0; i < pencere; i++) { const a = bas + (son - bas) * (i + .5) / pencere; m.pencere(x + Math.cos(a) * r * 1.03, y + kasnak * .12, z + Math.sin(a) * r * 1.03, Math.cos(a), Math.sin(a), en, kasnak * .76, { pay: .12, dolu: 3 }); }
  if (payanda) for (let i = 0; i <= pencere - (yari ? 0 : 1); i++) { const a = bas + (son - bas) * i / pencere, k = r * 1.03 + .5; tas(m, renk); m.kutu(x + Math.cos(a) * k, z + Math.sin(a) * k, 1.3, en * .75, y, y + kasnak * .92, { don: -a }); }
  if (!yari && alemBoy) alem(m, x, y + kasnak + .4 + h, z, alemBoy);
}
export const agirlikKulesi = (m, x, z, r, y0, y1) => { tas(m); m.doner(x, z, [[r, y0], [r, y1], [r * 1.12, y1 + .2], [r * 1.12, y1 + .6]], { n: 8, duz: true }); cam(m); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI, k = r * Math.cos(PI / 8); m.pencere(x + Math.cos(a) * k, y1 - r * 1.7, z + Math.sin(a) * k, Math.cos(a), Math.sin(a), r * .34, r * 1.3, { dolu: 2 }); } kursun(m); m.kubbe(x, z, r * 1.06, y1 + .55, r * .95, { n: 12, adim: 4 }); alem(m, x, y1 + .5 + r * .95, z, .7); };

/** Duvar yüzlerine kat kat pencere: g = {x0,x1,z0,z1}; siralar: [[y, en, boy, aralik]]. */
export function pencereliGovde(m, g, siralar, { yuzler = [1, 1, 1, 1] } = {}) { const { x0, x1, z0, z1 } = g; for (const [y, en, boy, ara] of siralar) for (const [v, a, b, n] of [[yuzler[0], [x1, z0], [x1, z1], [1, 0]], [yuzler[1], [x0, z1], [x1, z1], [0, 1]], [yuzler[2], [x0, z0], [x0, z1], [-1, 0]], [yuzler[3], [x0, z0], [x1, z0], [0, -1]]]) if (v) m.pencereDizi(a, b, y, n, Math.round((Math.hypot(b[0] - a[0], b[1] - a[1]) - 2) / ara), en, boy); }

/** Dört duvarı kubbeli revak olan şadırvanlı avlu (ortası açık). */
export function avlu(m, { x0, x1, z0, z1 }, h, d, nx, nz, sadirvan = 3.4) {
  const r = d * .43; tas(m); m.kutu((x0 + x1) / 2, z1 - d / 2, x1 - x0, d, 0, h); m.kutu((x0 + x1) / 2, z0 + d / 2, x1 - x0, d, 0, h); m.kutu(x0 + d / 2, (z0 + z1) / 2, d, z1 - z0 - 2 * d, 0, h); m.kutu(x1 - d / 2, (z0 + z1) / 2, d, z1 - z0 - 2 * d, 0, h + .8);
  pencereliGovde(m, { x0, x1, z0, z1 }, [[1.6, 1.5, 2.6, 4.6], [5.6, 1.1, 1.9, 4.6]].map(q => (cam(m), q)), { yuzler: [0, 1, 1, 1] });
  // iç revak kemerleri: koyu açıklık + sütun aralığı
  m.boya(DUZ, [58, 52, 46], { sel: .5 }); const ix0 = x0 + d, ix1 = x1 - d, iz0 = z0 + d, iz1 = z1 - d; for (const [a, b, n, k] of [[[ix0, iz1], [ix1, iz1], [0, -1], nx - 2], [[ix0, iz0], [ix1, iz0], [0, 1], nx - 2], [[ix0, iz0], [ix0, iz1], [1, 0], nz - 2], [[ix1, iz0], [ix1, iz1], [-1, 0], nz - 2]]) m.pencereDizi(a, b, .2, n, k, Math.hypot(b[0] - a[0], b[1] - a[1]) / k - .8, h * .78, { sivri: true });
  const kub = (x, z, y) => { kursun(m); m.doner(x, z, [[r * 1.04, y - .1], [r * 1.04, y + .5]], { n: 8, duz: true, c: false }); m.kubbe(x, z, r, y + .45, r * .72, { n: 12, adim: 4 }); m.sus(() => alem(m, x, y + .4 + r * .72, z, .45)); };
  for (let i = 0; i < nx; i++) for (const z of [z0 + d / 2, z1 - d / 2]) kub(x0 + (x1 - x0) * (i + .5) / nx, z, h); for (let j = 1; j < nz - 1; j++) { const z = z0 + (z1 - z0) * (j + .5) / nz; kub(x0 + d / 2, z, h); kub(x1 - d / 2, z, h + .8); }
  // taç kapı
  const zm = (z0 + z1) / 2; tas(m, [214, 208, 194], .6); m.kutu(x0 - .6, zm, 3, d * 1.05, 0, h + 4); m.boya(DUZ, [44, 36, 30]); m.pencere(x0 - 2.1, .1, zm, -1, 0, 3, 7, { sivri: true }); kursun(m); m.kubbe(x0 + .6, zm, r * .8, h + 4, r * .8, { n: 12, adim: 4 }); alem(m, x0 + .6, h + 4 + r * .8, zm, .6);
  if (sadirvan) { const xm = (ix0 + ix1) / 2; tas(m, [220, 214, 202]); m.doner(xm, zm, [[sadirvan, 0], [sadirvan, 4.2], [sadirvan * 1.15, 4.5], [sadirvan * 1.15, 4.8]], { n: 6, duz: true }); m.boya(DUZ, [60, 54, 48]); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 2 * PI, k = sadirvan * Math.cos(PI / 6); m.pencere(xm + Math.cos(a) * k, .8, zm + Math.sin(a) * k, Math.cos(a), Math.sin(a), sadirvan * .62, 3, { sivri: true }); } kursun(m); m.kubbe(xm, zm, sadirvan * 1.1, 4.8, sadirvan * .7, { n: 12, adim: 4 }); }
}

/**
 * Merkezi kubbeli cami. p: { govde: {x0,x1,z0,z1}, h (gövde), siralar, xm, zm (kubbe merkezi), a (ayak açıklığının yarısı), R, kubbeY (kasnak tabanı), kasnak, kubbeH,
 * yarim: [0..3] yarım kubbeli yönler (0:+x 1:+z 2:-x 3:-z), yarimY, eksedra, kose: köşe kubbesi yarıçapı }
 */
export function camiGovdesi(m, p) {
  const { govde: g, h, xm, zm, a, R, kubbeY, kasnak, kubbeH, yarim, yarimY, kose } = p, gen = a + 1.6; tas(m); m.kutu((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2, g.x1 - g.x0, g.z1 - g.z0, 0, h, { ust: false }); m.boya(TAS, [190, 184, 170], { sel: .5 }); m.kutu((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2, g.x1 - g.x0 + .9, g.z1 - g.z0 + .9, h - .7, h, { ust: false, alt: true }); kursun(m); m.kutu((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2, g.x1 - g.x0 + .6, g.z1 - g.z0 + .6, h - .02, h + .3, { c: false }); cam(m); pencereliGovde(m, g, p.siralar, { yuzler: p.yuzler });
  // orta kare kütle ve kubbe
  tas(m); m.kutu(xm, zm, 2 * gen, 2 * gen, h, kubbeY, { ust: false }); kursun(m); m.kutu(xm, zm, 2 * gen + .8, 2 * gen + .8, kubbeY - .4, kubbeY + .2, { alt: true }); kasnakliKubbe(m, xm, zm, R, kubbeY, kasnak, kubbeH, { pencere: p.kasnakPencere ?? 24, en: R * .10, payanda: true, alemBoy: R * .16 });
  for (const i of [-1, 1]) for (const j of [-1, 1]) agirlikKulesi(m, xm + i * (gen + .3), zm + j * (gen + .3), p.kule ?? R * .2, h, kubbeY + kasnak * .75);
  for (let d = 0; d < 4; d++) m.icinde(xm, 0, zm, -d * PI / 2, () => { // bu çerçevede dışarı = +x
    if (!yarim.includes(d)) { // pencereli alınlık ve kademeli büyük kemer
      const L = 2 * gen, y0 = h + .3, H = kubbeY - y0; cam(m); for (const [o, n, w, b] of [[.06, 7, .085, .24], [.38, 7, .085, .24], [.68, 5, .075, .2]]) m.pencereDizi([gen, -a * (n > 5 ? .86 : .62)], [gen, a * (n > 5 ? .86 : .62)], y0 + H * o, [1, 0], n, L * w * .62, H * b);
      for (let k = 0; k < 4; k++) { const w = L * (1 - k * .16); tas(m); m.kutu(gen + .9, 0, 1.8, w, kubbeY - .2 - (3 - k) * H * .09 - H * .09, kubbeY - .2 - (3 - k) * H * .09, { ust: false }); kursun(m); m.kutu(gen + .9, 0, 2.1, w + .3, kubbeY - .25 - (3 - k) * H * .09, kubbeY - (3 - k) * H * .09); } for (const j of [-1, 1]) { tas(m); m.kutu(gen + 1, j * (gen - 1.2), 2.4, 3.2, h, kubbeY - H * .36); kursun(m); m.kutu(gen + 1, j * (gen - 1.2), 2.8, 3.6, kubbeY - H * .36, kubbeY - H * .36 + .4); }
      return;
    }
    const r = a * .97, yk = p.yarimKasnak ?? 3, uzak = d % 2 ? (d === 1 ? g.z1 - zm : zm - g.z0) : (d === 0 ? g.x1 - xm : xm - g.x0); tas(m); m.kutu(a + r * .30, 0, r * .6, 2 * r * .97, h, yarimY, { ust: false }); kursun(m); m.kutu(a + r * .30, 0, r * .6, 2 * r * .97, yarimY - .05, yarimY + .1, { c: false });
    kasnakliKubbe(m, a, 0, r, yarimY, yk, kubbeY - yarimY - yk - .3, { pencere: 11, en: r * .115, a0: -PI / 2, a1: PI / 2, payanda: true });
    for (const t of p.eksedra ?? [-1, 0, 1]) { const q = t * .95, er = r * (t ? .46 : .42), ex = a + Math.cos(q) * r * .80, ez = Math.sin(q) * r * .80, sigar = Math.min(er, uzak - ex - .4); if (sigar < 1.5) continue; kasnakliKubbe(m, ex, ez, sigar, h, Math.max(1.6, (yarimY - h) * .42), yarimY + yk * .55 - h - Math.max(1.6, (yarimY - h) * .42), { pencere: 5, en: sigar * .2, a0: -q - PI / 2 + 2 * q, a1: q + PI / 2, n: 12 }); }
  });
  for (const i of [-1, 1]) for (const j of [-1, 1]) if (kose) kasnakliKubbe(m, i > 0 ? g.x1 - kose * 1.35 : g.x0 + kose * 1.35, j > 0 ? g.z1 - kose * 1.35 : g.z0 + kose * 1.35, kose, h, 2.2, kose * .8, { pencere: 8, en: kose * .2, n: 16 });
}
