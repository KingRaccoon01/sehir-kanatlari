// Şehirlerin ortak bina malzemesi: kodla çizilen cephe/çatı doku dizisi, gerçek kat-pencere ölçüsü, gece pencereleri.
// Cephe katmanı 4 akslık 4 satırdır (üstten: zemin kat, normal kat, özel kat, son kat). Metrik katman (çatı, sağır duvar) 8 m x 8 m döşenir.
import { DataArrayTexture, MeshStandardMaterial, SRGBColorSpace, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, DoubleSide, BackSide, Vector4 } from 'three';

const B = 512, A = 128;
const rast = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** İki tuvale birlikte çizer: renk (RGB) + veri (R kabartı, G cam, B boyanır mı). */
class Tuval {
  constructor() {
    const yap = () => { const c = document.createElement('canvas'); c.width = c.height = B; return c.getContext('2d', { willReadFrequently: true }); };
    this.r = yap(); this.v = yap();
  }
  /** renk: CSS; y: kabartı 0..255; cam 0..1; boya 0..1 (bina rengiyle çarpılır) */
  k(x, y, w, h, renk, kab = 128, cam = 0, boya = 0) {
    this.r.fillStyle = renk; this.r.fillRect(x, y, w, h);
    this.v.fillStyle = `rgb(${kab},${Math.round(cam * 255)},${Math.round(boya * 255)})`; this.v.fillRect(x, y, w, h);
  }
  benek(adet, tohum, enBuyuk, koyu, acik, ustten = 0, alttan = B) { // kir ve leke: yalnız renk
    for (let i = 0; i < adet; i++) { const s = rast(i + tohum), w = 2 + s * enBuyuk, x = rast(i * 3 + tohum) * B, y = ustten + rast(i * 7 + tohum) * (alttan - ustten); this.r.fillStyle = rast(i * 11 + tohum) > .5 ? koyu : acik; this.r.fillRect(x, y, w, w * (.3 + rast(i + 91))); }
  }
}
const gri = (g, a = 1) => `rgba(${g},${g},${g},${a})`;

function duvarZemini(t, tur, x, y, w, h, tohum) {
  t.k(x, y, w, h, gri(232), 128, 0, 1);
  if (tur === 'tugla') for (let j = 0, s = 0; j < h; j += 4, s++) for (let i = -(s % 2) * 5; i < w; i += 10) { const g = 190 + rast(i * 13 + j * 7 + tohum) * 60; t.r.fillStyle = gri(g | 0); t.r.fillRect(x + Math.max(0, i), y + j, Math.min(9, w - i), 3); }
  else if (tur === 'tas') for (let j = 0, s = 0; j < h; j += 16, s++) for (let i = -(s % 2) * 16; i < w; i += 32) { const g = 222 + rast(i * 3 + j * 5 + tohum) * 26; t.k(x + Math.max(0, i), y + j, Math.min(31, w - i), 15, gri(g | 0), 128, 0, 1); }
  else for (let i = 0; i < 26; i++) { const g = 205 + rast(i + tohum) * 45; t.r.fillStyle = gri(g | 0, .35); t.r.fillRect(x + rast(i * 5 + tohum) * w, y + rast(i * 9 + tohum) * h, 6 + rast(i) * 40, 2 + rast(i * 2) * 12); }
}
function pencere(t, x, y, w, h, p, tohum) {
  const s = p.sove ?? 5, koyu = 34 + rast(tohum) * 22;
  if (s) t.k(x - s, y - s, w + 2 * s, h + 2 * s, p.soveRenk ?? gri(236), 160, 0, p.soveRenk ? 0 : 1);
  if (p.kemer) { t.k(x - s, y - s - 7, w + 2 * s, 8, p.soveRenk ?? gri(240), 178, 0, p.soveRenk ? 0 : 1); }
  t.k(x, y, w, h, p.cerceve ?? '#e9e6df', 84);
  const [sut, sat] = p.bolme ?? [2, 2], c = p.cita ?? 3, gw = (w - c * (sut + 1)) / sut, gh = (h - c * (sat + 1)) / sat;
  for (let j = 0; j < sat; j++) for (let i = 0; i < sut; i++) t.k(x + c + i * (gw + c), y + c + j * (gh + c), gw, gh, `rgb(${koyu | 0},${koyu + 8 | 0},${koyu + 15 | 0})`, 60, 1);
  const g = t.r.createLinearGradient(0, y, 0, y + h * .35); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); t.r.fillStyle = g; t.r.fillRect(x, y, w, h * .35); // üst söve gölgesi
  if (rast(tohum + 7) > .55 && !p.perdesiz) { const o = .25 + rast(tohum + 9) * .6; t.r.fillStyle = 'rgba(214,206,190,.5)'; t.r.fillRect(x + c, y + c, w - 2 * c, (h - 2 * c) * o); }
  if (p.kepenk) for (const q of [x - p.kepenk - 2, x + w + 2]) t.k(q, y, p.kepenk, h, p.kepenkRenk ?? '#d9d6cc', 150);
  t.k(x - s - 2, y + h + s - 2, w + 2 * s + 4, 4, gri(245), 200, 0, 1); // denizlik
}
function korkuluk(t, x, y, w, h, renk = '#1d1f22', aralik = 6) { t.k(x, y, w, 3, renk, 215); t.k(x, y + h - 3, w, 3, renk, 215); for (let i = 0; i < w; i += aralik) t.k(x + i, y, 2, h, renk, 210); }

const DUKKAN = ['#24392f', '#3b1f22', '#1f2b3d', '#2c2a28', '#5b4630', '#7a2a22', '#d8d2c4', '#3f4a4d'];
function dukkan(t, x, y, tohum, p) {
  const r = DUKKAN[Math.floor(rast(tohum) * DUKKAN.length)];
  t.k(x + 5, y + 14, A - 10, A - 14, r, 118); t.k(x + 12, y + 40, A - 24, A - 50, '#30363c', 70, 1); for (let i = 1; i < 3; i++) t.k(x + 12 + i * (A - 24) / 3, y + 40, 3, A - 50, r, 110);
  t.k(x + 5, y + 14, A - 10, 20, r, 150); t.k(x + 18, y + 20, 40 + rast(tohum + 3) * 45, 8, '#e8dfc9', 160);
  if (rast(tohum + 5) > .5) { const c = p.tente ?? ['#8c2f2a', '#2f5140', '#c9b78f', '#33415c'][Math.floor(rast(tohum + 6) * 4)]; t.k(x + 4, y + 34, A - 8, 17, c, 236); for (let i = 0; i < A - 8; i += 16) { t.r.fillStyle = 'rgba(255,255,255,.14)'; t.r.fillRect(x + 4 + i, y + 34, 8, 17); } }
}

/** Pencereli cephe; p alanları her biçemde aşağıda. */
function cephe(p) {
  return t => {
    for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) {
      const x = i * A, y = s * A, T = s * 17 + i * 5 + (p.tohum ?? 0); duvarZemini(t, p.duvar, x, y, A, A, T);
      const [pw, ph] = p.pen, kat = s === 0 ? 'zemin' : s === 2 ? 'ozel' : s === 3 ? 'son' : 'normal', px = x + (A - pw) / 2, py = y + (A - ph) * (p.ust ?? .55);
      if (p.ayak) t.k(x - 6, y, 12, A, gri(236), 176, 0, 1); // aks ayağı
      if (kat === 'zemin' && p.zemin === 'dukkan') { dukkan(t, x, y, T, p); t.k(x, y, A, 9, gri(240), 205, 0, 1); continue; }
      if (kat === 'zemin' && p.zemin === 'lobi') { t.k(x + 4, y + 10, A - 8, A - 16, '#2b3238', 74, 1); t.k(x + A / 2 - 2, y + 10, 4, A - 16, '#8d9194', 140); t.k(x, y, A, 10, gri(225), 190, 0, 1); continue; }
      if (kat === 'zemin' && p.zemin === 'kemer') { t.k(x + 22, y + 26, A - 44, A - 26, '#2e2b28', 60, .7); t.k(x + 14, y + 18, A - 28, 10, gri(246), 190, 0, 1); for (let j = 0; j < A; j += 18) t.k(x, y + j, A, 2, gri(170), 90, 0, 1); continue; }
      if (p.cam === 'bant') { t.k(x, y + 34, A, 62, '#39444c', 90, 1); for (let q = 0; q < 2; q++) t.k(x + q * 64, y + 34, 4, 62, '#9aa0a2', 140); t.k(x, y + 30, A, 4, gri(180), 170, 0, 1); }
      else { pencere(t, px, py, pw, ph, p, T * 3 + 1); if (p.cift) pencere(t, px + p.cift, py, pw, ph, p, T * 3 + 2); }
      const demir = p.balkon === 'demir', balkonlu = p.balkon && (p.balkonHep || kat === 'ozel' || (p.balkonSon && kat === 'son'));
      if (demir && !balkonlu) korkuluk(t, px - 2, py + ph - 26, pw + 4, 26);
      if (demir && balkonlu) { t.k(x, y + A - 8, A, 8, gri(225), 240, 0, 1); korkuluk(t, x, y + A - 42, A, 36); }
      if (p.balkon === 'beton' && balkonlu && (i % 2 === 0 || p.balkonTam)) { t.r.fillStyle = 'rgba(0,0,0,.32)'; t.r.fillRect(x + 4, y + 6, A - 8, A - 50); t.k(x + 2, y + A - 46, A - 4, 40, p.balkonRenk ?? gri(214), 236, 0, p.balkonRenk ? 0 : 1); t.k(x + 2, y + A - 8, A - 4, 8, gri(170), 244, 0, 1); t.k(x + 2, y + A - 48, A - 4, 3, '#6b6f72', 244); }
      if (p.klima && rast(T + 40) > .55) { t.k(x + 6, y + 88, 20, 14, '#dedfdc', 226); t.k(x + 9, y + 91, 9, 8, '#8f9394', 215); }
      if (p.silme) t.k(x, y + A - p.silme, A, p.silme, gri(244), 196, 0, 1);
      if (p.yangin && i % 4 < 2) { const m = '#1f2225'; if (s) { t.k(x + 8, y + A - 24, A - (i % 2 ? 8 : 0) - 8, 5, m, 244); korkuluk(t, x + 8, y + A - 46, A - 16, 24, m, 9); if (i % 2) for (let q = 0; q < 14; q++) t.k(x + 30 + q * 5, y + 20 + q * 6, 9, 3, m, 240); } }
      if (kat === 'son' && p.kornis) { t.k(x, y, A, 12, p.kornisRenk ?? gri(240), 250, 0, p.kornisRenk ? 0 : 1); t.k(x, y + 12, A, 7, gri(120), 90, 0, 1); for (let q = 0; q < A; q += 16) t.k(x + q, y + 10, 8, 8, p.kornisRenk ?? gri(236), 235, 0, p.kornisRenk ? 0 : 1); }
    }
    t.benek(260, 5 + (p.tohum ?? 0), 14, 'rgba(60,52,44,.07)', 'rgba(255,255,255,.07)');
  };
}
/** Giydirme cam cephe */
function camCephe({ cam = [58, 74, 86], metal = '#8f979c', bolme = 2, parapet = 26, tohum = 0, dikey = 4, dolu = 0 }) {
  return t => {
    for (let s = 0; s < 4; s++) for (let i = 0; i < 4; i++) {
      const x = i * A, y = s * A, w = A / bolme; t.k(x, y, A, A, metal, 128);
      for (let q = 0; q < bolme; q++) { const o = .82 + rast(i * 7 + s * 3 + q + tohum) * .36, c = cam.map(v => Math.min(255, v * o) | 0); t.k(x + q * w + dikey / 2, y + 3, w - dikey, A - parapet - 5, `rgb(${c})`, 104, 1);
        t.k(x + q * w + dikey / 2, y + A - parapet, w - dikey, parapet - 2, `rgb(${c.map(v => v * .62 | 0)})`, 112, .28); if (dolu) t.k(x + q * w, y, dolu, A, gri(228), 190, 0, 1); }
      if (s === 0) t.k(x, y, A, 12, metal, 200);
    }
  };
}
/** Metrik dokular: tuvalde y=0 alt kenardır (v yukarı artar). 64 piksel = 1 m. */
const METRIK = {
  cinko: t => { t.k(0, 0, B, B, gri(214), 128, 0, 1); for (let i = 0; i < 90; i++) { t.r.fillStyle = gri(rast(i) > .5 ? 235 : 170, .16); t.r.fillRect(rast(i * 3) * B, rast(i * 7) * B, 10 + rast(i + 3) * 40, 60 + rast(i + 9) * 260); } for (let i = 0; i < 12; i++) { const x = Math.round(i * B / 12); t.k(x, 0, 4, B, gri(236), 220, 0, 1); t.r.fillStyle = gri(110, .8); t.r.fillRect(x + 4, 0, 3, B); } for (const y of [130, 390]) { t.r.fillStyle = gri(140, .5); t.r.fillRect(0, y, B, 2); } },
  mansart: t => { METRIK.cinko(t); for (let i = 0; i < 3; i++) { const x = Math.round((i + .5) * B / 3 - 42); t.k(x - 9, 26, 102, 172, gri(240), 232, 0, 1); t.k(x + 6, 36, 72, 134, '#e4e0d6', 150); for (const q of [x + 10, x + 44]) t.k(q, 40, 30, 126, '#2a333b', 70, 1); t.k(x - 14, 192, 112, 13, gri(196), 252, 0, 1); t.r.fillStyle = 'rgba(0,0,0,.28)'; t.r.fillRect(x + 93, 26, 14, 166); } t.k(0, 0, B, 14, gri(226), 240, 0, 1); },
  kiremit: t => { t.k(0, 0, B, B, gri(205), 110, 0, 1); for (let j = 0; j < 24; j++) for (let i = 0; i < 37; i++) { const y = j * B / 24, x = i * B / 37, g = 165 + rast(i * 17 + j * 31) * 85 | 0; t.k(x, y + 3, 10, 19, gri(g), 200, 0, 1); t.r.fillStyle = 'rgba(0,0,0,.3)'; t.r.fillRect(x + 10, y, 4, 22); t.r.fillRect(x, y, 14, 3); } t.benek(140, 8, 40, 'rgba(70,60,40,.10)', 'rgba(255,240,220,.07)'); },
  arduvaz: t => { t.k(0, 0, B, B, gri(200), 120, 0, 1); for (let j = 0; j < 32; j++) for (let i = 0; i < 26; i++) { const g = 178 + rast(i * 19 + j * 23) * 62 | 0; t.k((i + (j % 2) * .5) * B / 26 - 8, j * 16 + 2, 18, 14, gri(g), 150, 0, 1); } t.benek(120, 3, 46, 'rgba(60,70,50,.10)', 'rgba(255,255,255,.06)'); },
  cakil: t => { t.k(0, 0, B, B, gri(196), 128, 0, 1); t.benek(2600, 1, 3, gri(120, .35), gri(250, .3)); t.benek(60, 77, 90, 'rgba(40,40,40,.10)', 'rgba(255,255,255,.09)'); for (let i = 0; i < 5; i++) t.k(0, i * 103, B, 3, gri(158), 150, 0, 1); for (let i = 0; i < 3; i++) t.k(60 + i * 171, 0, 2, B, gri(168), 145, 0, 1); },
  beton: t => { t.k(0, 0, B, B, gri(212), 128, 0, 1); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const g = 196 + rast(i * 5 + j * 11) * 34 | 0; t.k(i * 64 + 1, j * 64 + 1, 62, 62, gri(g), 134, 0, 1); } t.benek(170, 21, 60, 'rgba(50,46,40,.10)', 'rgba(255,255,255,.06)'); },
  siva: t => { t.k(0, 0, B, B, gri(220), 128, 0, 1); for (let i = 0; i < 70; i++) { t.r.fillStyle = `rgba(70,62,52,${.03 + rast(i) * .07})`; t.r.fillRect(rast(i * 5) * B, rast(i * 9) * B * .5, 3 + rast(i + 2) * 22, 90 + rast(i + 5) * 330); } t.benek(180, 4, 60, 'rgba(90,80,70,.07)', 'rgba(255,255,255,.08)'); for (let j = 1; j < 3; j++) { t.r.fillStyle = gri(150, .22); t.r.fillRect(0, j * 190, B, 5); } },
  tugla: t => { t.k(0, 0, B, B, gri(188), 118, 0, 1); for (let j = 0; j < 102; j++) for (let i = 0; i < 36; i++) { const g = 178 + rast(i * 13 + j * 7) * 70 | 0; t.r.fillStyle = gri(g); t.r.fillRect((i + (j % 2) * .5) * B / 36, j * B / 102, 13, 4); } t.benek(120, 9, 70, 'rgba(30,26,24,.09)', 'rgba(255,255,255,.07)'); },
  tas: t => { t.k(0, 0, B, B, gri(150), 90, 0, 1); for (let j = 0, y = 0; j < 14; j++) { const h = B / 14; for (let i = 0, x = -rast(j) * 50; x < B; i++) { const w = 44 + rast(i * 7 + j * 3) * 50, g = 188 + rast(i * 11 + j * 29) * 56 | 0; t.k(x, y, w - 3, h - 3, gri(g), 170, 0, 1); x += w; } y += h; } t.benek(220, 6, 40, 'rgba(50,56,40,.12)', 'rgba(255,255,255,.06)'); },
  asfalt: t => { t.k(0, 0, B, B, gri(208), 128, 0, 1); t.benek(5000, 2, 3, gri(150, .3), gri(250, .25)); t.benek(26, 41, 120, 'rgba(20,20,20,.12)', 'rgba(255,255,255,.05)'); },
};

/** Biçemler: ciz, aks (m), kat (m), zemin (m), ozel: [çevrim, faz], cam: camın metalikliği, kor: bu cephenin sağır duvar katmanı */
export const BICEM = {
  osman: { ciz: cephe({ duvar: 'tas', pen: [48, 98], ust: .75, bolme: [2, 3], sove: 7, balkon: 'demir', balkonSon: true, silme: 5, zemin: 'dukkan', kornis: true, tohum: 1 }), aks: 2.7, kat: 3.15, zemin: 4.3, ozel: [3, 2], cam: .3, kor: 'siva' },
  sivali: { ciz: cephe({ duvar: 'siva', pen: [44, 82], ust: .6, bolme: [2, 2], sove: 5, kepenk: 17, silme: 0, zemin: 'dukkan', kornis: true, tohum: 2 }), aks: 2.9, kat: 3, zemin: 3.9, ozel: [9, 8], cam: .3, kor: 'siva' },
  betonarme: { ciz: cephe({ duvar: 'siva', pen: [84, 66], ust: .5, bolme: [3, 1], sove: 0, cerceve: '#cfd1cf', balkon: 'beton', balkonTam: false, silme: 9, zemin: 'lobi', tohum: 3 }), aks: 3.4, kat: 2.9, zemin: 3.4, ozel: [2, 0], cam: .35, kor: 'beton' },
  bant: { ciz: cephe({ duvar: 'siva', cam: 'bant', pen: [80, 60], zemin: 'lobi', silme: 4, tohum: 4 }), aks: 3.4, kat: 3.5, zemin: 4.6, ozel: [9, 8], cam: .55, kor: 'beton' },
  apartman: { ciz: cephe({ duvar: 'siva', pen: [72, 62], ust: .5, bolme: [2, 1], sove: 0, cerceve: '#f1f1ee', cita: 4, balkon: 'beton', balkonHep: false, klima: true, silme: 6, zemin: 'dukkan', tohum: 5 }), aks: 3.3, kat: 2.85, zemin: 3.5, ozel: [2, 0], cam: .3, kor: 'siva' },
  mahalle: { ciz: cephe({ duvar: 'siva', pen: [56, 62], ust: .5, bolme: [2, 1], sove: 4, cerceve: '#efece4', klima: true, silme: 3, zemin: 'normal', tohum: 6 }), aks: 3, kat: 2.8, zemin: 3, ozel: [9, 8], cam: .28, kor: 'siva' },
  osmanli: { ciz: cephe({ duvar: 'tas', pen: [42, 76], ust: .6, bolme: [2, 3], kemer: true, sove: 6, silme: 6, zemin: 'kemer', kornis: true, tohum: 7 }), aks: 3.2, kat: 4, zemin: 4.6, ozel: [9, 8], cam: .28, kor: 'tas' },
  yali: { ciz: cephe({ duvar: 'siva', pen: [40, 78], ust: .55, bolme: [2, 3], sove: 6, soveRenk: '#f2efe6', kepenk: 14, kepenkRenk: '#e9e4d8', silme: 7, zemin: 'normal', kornis: true, tohum: 8 }), aks: 2.5, kat: 3.4, zemin: 3.4, ozel: [9, 8], cam: .28, kor: 'siva' },
  georgian: { ciz: cephe({ duvar: 'tugla', pen: [46, 86], ust: .6, bolme: [2, 4], cita: 2, sove: 5, soveRenk: '#ece7db', cerceve: '#f6f4ee', silme: 0, zemin: 'normal', kornis: true, tohum: 9 }), aks: 2.7, kat: 3.1, zemin: 3.4, ozel: [9, 8], cam: .28, kor: 'tugla' },
  viktorya: { ciz: cephe({ duvar: 'tugla', pen: [58, 84], ust: .6, bolme: [2, 2], sove: 6, soveRenk: '#e6dfcf', kemer: true, cerceve: '#f4f2ec', silme: 6, zemin: 'dukkan', kornis: true, tohum: 10 }), aks: 3, kat: 3.2, zemin: 3.9, ozel: [9, 8], cam: .28, kor: 'tugla' },
  yenitugla: { ciz: cephe({ duvar: 'tugla', pen: [66, 88], ust: .7, bolme: [2, 1], sove: 0, cerceve: '#3c4145', perdesiz: true, balkon: 'beton', balkonRenk: '#8b979c', zemin: 'lobi', tohum: 11 }), aks: 3.4, kat: 3, zemin: 3.8, ozel: [2, 0], cam: .38, kor: 'tugla' },
  portland: { ciz: cephe({ duvar: 'tas', pen: [50, 90], ust: .65, bolme: [2, 3], sove: 7, ayak: true, silme: 8, zemin: 'kemer', kornis: true, cerceve: '#4a4d50', tohum: 12 }), aks: 3.3, kat: 3.8, zemin: 5, ozel: [9, 8], cam: .32, kor: 'tas' },
  tenement: { ciz: cephe({ duvar: 'tugla', pen: [46, 78], ust: .5, bolme: [1, 2], sove: 5, soveRenk: '#cfc4ae', kemer: true, yangin: true, zemin: 'dukkan', kornis: true, kornisRenk: '#6e6a62', cerceve: '#ddd8cc', tohum: 13 }), aks: 2.7, kat: 3.1, zemin: 3.8, ozel: [9, 8], cam: .28, kor: 'tugla' },
  prewar: { ciz: cephe({ duvar: 'tugla', pen: [40, 72], cift: 0, ust: .5, bolme: [1, 2], sove: 3, ayak: true, zemin: 'lobi', kornis: true, cerceve: '#5a5e60', tohum: 14 }), aks: 2.6, kat: 3.3, zemin: 5, ozel: [9, 8], cam: .34, kor: 'tugla' },
  kirectasi: { ciz: cephe({ duvar: 'tas', pen: [44, 92], ust: .5, bolme: [1, 2], sove: 0, ayak: true, zemin: 'lobi', kornis: true, cerceve: '#3c4042', tohum: 15 }), aks: 2.4, kat: 3.6, zemin: 6, ozel: [9, 8], cam: .4, kor: 'tas' },
  camMavi: { ciz: camCephe({ cam: [104, 132, 150], bolme: 2, tohum: 1 }), aks: 3, kat: 3.8, zemin: 6, ozel: [9, 8], cam: .85, kor: 'cam' },
  camKoyu: { ciz: camCephe({ cam: [70, 78, 84], metal: '#2c2f32', bolme: 2, parapet: 34, dikey: 9, tohum: 7 }), aks: 3, kat: 3.8, zemin: 6, ozel: [9, 8], cam: .8, kor: 'cam' },
  camAcik: { ciz: camCephe({ cam: [128, 152, 162], metal: '#c8ccce', bolme: 2, parapet: 30, dikey: 5, dolu: 14, tohum: 13 }), aks: 3, kat: 3.7, zemin: 5, ozel: [9, 8], cam: .8, kor: 'cam' },
};

/** Çatı ve sağır duvarlar her şehirde aynı sırada başta durur. */
const METRIK_ADLAR = Object.keys(METRIK);
const ISIK_ADRES = 32;

let onbellek = new Map(); // piksel verisi oturum boyunca saklanır: ikinci yüklemede yeniden çizilmez
function katmanCiz(ad) {
  if (onbellek.has(ad)) return onbellek.get(ad);
  const t = new Tuval(); (METRIK[ad] ?? BICEM[ad].ciz)(t);
  const r = t.r.getImageData(0, 0, B, B).data, v = t.v.getImageData(0, 0, B, B).data, n = new Uint8Array(B * B * 4), H = new Float32Array(B * B), bul = new Float32Array(B * B), ara = new Float32Array(B * B), m = B - 1, R = 6;
  for (let i = 0; i < H.length; i++) H[i] = v[i * 4];
  for (const [g, c, a, b] of [[H, ara, 1, B], [ara, bul, B, 1]]) for (let j = 0; j < B; j++) { let s = 0; for (let k = -R; k <= R; k++) s += g[(k & m) * a + j * b]; for (let i = 0; i < B; i++) { c[i * a + j * b] = s / (2 * R + 1); s += g[((i + R + 1) & m) * a + j * b] - g[((i - R) & m) * a + j * b]; } }
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    const i = y * B + x, k = i * 4, golge = Math.max(.45, 1 - Math.max(0, bul[i] - H[i]) * .0085); for (let q = 0; q < 3; q++) r[k + q] *= golge; r[k + 3] = v[k + 2];
    n[k] = Math.max(0, Math.min(255, 128 + (H[y * B + ((x - 1) & m)] - H[y * B + ((x + 1) & m)]) * .55)); n[k + 1] = Math.max(0, Math.min(255, 128 + (H[((y - 1) & m) * B + x] - H[((y + 1) & m) * B + x]) * .55)); n[k + 2] = v[k + 1]; n[k + 3] = 255;
  }
  const s = { renk: new Uint8Array(r.buffer), veri: n }; onbellek.set(ad, s); return s;
}

/** adlar: şehrin kullandığı cephe biçemleri. Dönen: { malzeme, no(ad), bicem(ad) } */
export async function binaMalzemesi(adlar, { harita, yogunluk, pencere, kalite, anizotropi, ilerle }) {
  const hepsi = [...METRIK_ADLAR, ...adlar], D = hepsi.length, renk = new Uint8Array(B * B * 4 * D), veri = new Uint8Array(B * B * 4 * D);
  for (let i = 0; i < D; i++) { const k = katmanCiz(hepsi[i]); renk.set(k.renk, i * B * B * 4); veri.set(k.veri, i * B * B * 4); if (i % 4 === 3) await ilerle?.(i / D); }
  const doku = (d, sRGB) => { const t = new DataArrayTexture(d, B, B, D); if (sRGB) t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(anizotropi, kalite.detay > .8 ? 8 : 4); t.needsUpdate = true; return t; };
  const tRenk = doku(renk, true), tVeri = doku(veri, false), stil = Array.from({ length: ISIK_ADRES }, (_, i) => { const b = BICEM[hepsi[i]]; return b ? new Vector4(b.kat, b.zemin, b.ozel[0] * 16 + b.ozel[1], b.cam) : new Vector4(0, 0, 0, .3); });
  const m = new MeshStandardMaterial({ roughness: .9, metalness: 0, side: DoubleSide, shadowSide: BackSide }); // arka yüz: geniş düz pist platformu kendi üstüne desenli gölge düşürmesin
  m.binaDokulari = [tRenk, tVeri];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRenkD: { value: tRenk }, uVeriD: { value: tVeri }, uStil: { value: stil }, uPencere: { value: pencere }, uYogun: { value: yogunluk }, uYari: { value: harita.yari } });
    // flat kullanma: ANGLE/D3D11 bunu geometri gölgelendiricisiyle taklit eder (kare başına ~3 ms); değerler zaten yüzey boyunca sabit
    s.vertexShader = 'attribute vec4 aA, aB, aC; varying vec3 vA; varying vec4 vB; varying vec4 vC_; varying vec3 vDunya;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = vec3(aA.x/32., aA.y/16., aA.z/16.); vB = vec4(pow(aB.rgb, vec3(2.2)), aB.a*255.); vC_ = aC*255.;').replace('#include <project_vertex>', '#include <project_vertex>\nvDunya = (modelMatrix*vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`
      varying vec3 vA; varying vec4 vB, vC_; varying vec3 vDunya;
      uniform highp sampler2DArray uRenkD, uVeriD; uniform vec4 uStil[${ISIK_ADRES}]; uniform float uPencere, uYari; uniform sampler2D uYogun;
      float rs(vec3 p) { p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y)*p.z); }
      float yanik(vec2 h, float t, float olasilik) { return step(rs(vec3(h, t)), olasilik); }
      void main() {
      vec4 vC = floor(vC_ + .5); float katmanNo = floor(vB.a + .5); vec4 dRenk, dVeri; vec2 huc; float katNo = 0., kapan, tohum = vC.x, cinsi = vC.y, camM; vec2 gx, gy, tuv; int kt = int(katmanNo);
      { vec4 st = uStil[kt]; camM = st.w; float yB = max(vA.y, .02); vec2 dx = dFdx(vA.xy), dy = dFdy(vA.xy);
        if (st.x < .5) { tuv = vA.xy/8.; gx = dx/8.; gy = dy/8.; huc = floor(vec2(vA.x/2.6667, 0.)); kapan = max(length(vec2(dx.x, dy.x))/2.67, length(vec2(dx.y, dy.y))/3.); katNo = 3.; float bl = 1. + 5.*smoothstep(.06, .4, kapan); gx *= bl; gy *= bl; } // ek yerleri uzakta hareleşmesin
        else { float zy = st.y, n = max(1., floor((vA.z - zy)/st.x + .5) + 1.); if (vA.z < zy + .55*st.x) { n = 1.; zy = vA.z; } float fy = n > 1. ? (vA.z - zy)/(n - 1.) : 1., v = yB < zy ? yB/zy : 1. + (yB - zy)/fy;
          katNo = min(floor(v), n - 1.); float f = clamp(v - katNo, .012, .988), cev = floor(st.z/16.), satir = katNo < .5 ? 0. : (katNo > n - 1.5 && n > 2.5) ? 3. : mod(katNo, cev) == st.z - cev*16. ? 2. : 1.;
          tuv = vec2(vA.x/4., (satir + 1. - f)/4.); gx = vec2(dx.x, -dx.y/fy)/4.; gy = vec2(dy.x, -dy.y/fy)/4.; huc = vec2(floor(vA.x), katNo); kapan = max(length(vec2(dx.x, dy.x)), length(vec2(dx.y, dy.y))/3.2); }
        dRenk = textureGrad(uRenkD, vec3(tuv, katmanNo), gx, gy); dVeri = textureGrad(uVeriD, vec3(tuv, katmanNo), gx, gy); }
      float yakinlik = 1. - smoothstep(.12, .6, kapan), cam = dVeri.b, pr = rs(vec3(huc, tohum)); bool ic = !gl_FrontFacing; if (ic) cam = 0.;`)
      .replace('#include <map_fragment>', /* glsl */`
      vec3 boya = vB.rgb; vec3 yuzey = dRenk.rgb*mix(vec3(1.), boya, dRenk.a); if (camM > .7) { float ct = fract(tohum*.0193); yuzey *= mix(vec3(1.), ct < .3 ? vec3(1.05, 1.02, .9) : ct < .5 ? vec3(.8, 1.02, .95) : ct < .68 ? vec3(1.25, 1.02, .78) : ct < .85 ? vec3(.62, .68, .74) : vec3(1.25, 1.28, 1.3), cam); } if (ic) yuzey = boya*.6;
      yuzey *= mix(1., .72 + .56*pr, cam*yakinlik); // her cam başka
      float yag = rs(vec3(floor(vDunya.xz/9.), tohum)); yuzey *= .95 + .1*yag;
      vec2 yu = (vDunya.xz + uYari)/(2.*uYari); vec4 yogun = texture2D(uYogun, yu); float disi = step(uYari, max(abs(vDunya.x), abs(vDunya.z))); yogun = mix(yogun, vec4(.4, .25, 0., 0.), disi);
      float cukur = uStil[kt].x > .5 || cinsi > 1.5 ? mix(1. - .62*smoothstep(.1, .55, yogun.r), 1., smoothstep(0., 1., vA.y/clamp(vA.z*.9, 7., 24.))) : 1.;
      diffuseColor.rgb = yuzey;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.92, .1 + .12*pr, cam);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cam*camM; diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb*1.5, vec3(.13, .145, .155)), cam*camM);')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec3 e1 = dFdx(-vViewPosition), e2 = dFdy(-vViewPosition); vec3 r1 = cross(e2, normal), r2 = cross(normal, e1); float det = dot(e1, r1); vec2 s1 = gx, s2 = gy; vec3 T = (r1*s1.x + r2*s2.x)*sign(det), K = (r1*s1.y + r2*s2.y)*sign(det); float b = inversesqrt(max(max(dot(T,T), dot(K,K)), 1e-20));
        vec2 e = (dVeri.rg - .50196)*2.; e += cam*(vec2(pr, rs(vec3(huc.yx, tohum + 5.))) - .5)*.035*yakinlik; if (!ic && b < 1e9) normal = normalize(normal*1. + (T*e.x + K*e.y)*b*1.1); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
      if (uPencere > .001 && cam > .01) { float ofis = step(.5, mod(cinsi, 2.)), dukkan = katNo < .5 ? 1. : 0., P = clamp(vC.z/255.*uPencere, 0., 1.); P = mix(P, .62*min(1., uPencere*1.3), dukkan);
        if (ofis > .5) P *= .12 + 1.1*rs(vec3(katNo, tohum, 9.)); // ofiste kat kat yanar
        float l = max(0., log2(max(kapan*1.7, 1e-4))), l0 = floor(l), o0 = exp2(l0); vec2 q = huc + .5; float a = yanik(floor(q/o0) + l0*17., tohum, P), b = yanik(floor(q/(o0*2.)) + (l0 + 1.)*17., tohum, P);
        float y = mix(P, mix(a, b, l - l0), exp2(-.8*l)); vec3 sicak = mix(vec3(1., .5, .18), vec3(1., .74, .42), pr), serin = mix(vec3(.8, .84, .86), vec3(1., .74, .42), rs(vec3(tohum, 3., katNo*step(.6, pr))));
        totalEmissiveRadiance += cam*y*mix(mix(sicak, serin, ofis*.8), vec3(1., .82, .58), dukkan*.6)*(.6 + 1.5*pr*pr + dukkan*.9)*(1. - .35*ofis)*uPencere; }
      if (GECE > .05) totalEmissiveRadiance += diffuseColor.rgb*(1. - cam)*vec3(1., .62, .3)*yogun.g*exp(-max(vA.y, 0.)/11.)*1.1*GECE*step(.5, 1. - step(uYari, max(abs(vDunya.x), abs(vDunya.z))));`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= cukur; reflectedLight.indirectSpecular *= cukur*cukur;');
  };
  const no = ad => { const i = hepsi.indexOf(ad); if (i < 0) throw new Error('Cephe katmanı yok: ' + ad); return i; };
  return { malzeme: m, no, birak() { tRenk.dispose(); tVeri.dispose(); } };
}
