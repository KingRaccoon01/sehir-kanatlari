// Üç uçağın uçuş parametreleri (saf veri; fizik-test.mjs Node'da doğrudan içe aktarır).
// Tekerlek y'si görünen tabanın biraz altındadır: yaylar ağırlıkla ~9 cm çöker, pist kaplaması zeminden 6 cm yukarıdadır.
import { PERVANELI, JET } from '../cekirdek/ucak-parametreleri.js';

/** Kayaklı dağ uçağı (kuyruk tekerlekli): yavaş, çevik, kısa pist. */
export const DAGCI = {
  ...PERVANELI, kutle: 1100, kanatAlani: 26, aciklik: 16.2, uzunluk: 11, seyirHizi: 45, kumandaHizi: 40, gSiniri: 4.5,
  cl0: .34, clEgim: 5, stallAci: 17, cd0: .034, oswald: .8, havaFreni: .04,
  itki: { tur: 'pervane', statik: 4600, guc: 150e3, tepki: .5 },
  flap: { cl: .7, cd: .06, sure: 2 },
  yunusHizi: 1.05, yunusSuresi: .32, yunusSertligi: 6, yatisHizi: 1.7, yatisSuresi: .24, sapmaHizi: .6,
  takim: { toplanir: false, sure: 1, cd: 0, dayanim: 4.5, tekerlekler: [{ x: 1.52, y: -2.185, z: 1.45, fren: true }, { x: -1.52, y: -2.185, z: 1.45, fren: true }, { x: 0, y: -1.2, z: -5.88, dumen: -1 }] },
  govdeNoktalari: [{ x: 0, y: -1.2, z: 4.85 }, { x: 0, y: .15, z: -6.2, dayanikli: true }, { x: 8, y: 1.36, z: .5 }, { x: -8, y: 1.36, z: .5 }, { x: 0, y: -.8, z: 0 }, { x: 0, y: 2.4, z: -5.4 }],
  yardim: { yatis: 55, tirmanis: 18, dalis: 30, egimHizi: 14 },
};
/** Alçak kanatlı gezi uçağı: hızlı, ağır, uzun süzülür. */
export const GEZGIN = {
  ...PERVANELI, kutle: 1650, kanatAlani: 18.5, aciklik: 13, uzunluk: 7.4, seyirHizi: 75, kumandaHizi: 62, gSiniri: 4,
  cl0: .3, clEgim: 5.1, stallAci: 15.5, cd0: .022, oswald: .84, havaFreni: .035,
  itki: { tur: 'pervane', statik: 5600, guc: 260e3, tepki: .7 },
  flap: { cl: .75, cd: .065, sure: 3.5 },
  yunusHizi: .85, yunusSuresi: .45, yunusSertligi: 6.5, yatisHizi: 1.35, yatisSuresi: .34, sapmaHizi: .45,
  takim: { toplanir: false, sure: 1, cd: 0, dayanim: 4.5, tekerlekler: [{ x: 1.3, y: -1.69, z: -.45, fren: true }, { x: -1.3, y: -1.69, z: -.45, fren: true }, { x: 0, y: -1.69, z: 1.9, dumen: true }] },
  govdeNoktalari: [{ x: 0, y: -.3, z: 2.7 }, { x: 0, y: -.2, z: -4.6, dayanikli: true }, { x: 6.55, y: -.05, z: 0 }, { x: -6.55, y: -.05, z: 0 }, { x: 0, y: -.8, z: 0 }, { x: 0, y: 1.8, z: -4.3 }],
  yardim: { yatis: 45, tirmanis: 14, dalis: 25, egimHizi: 11 },
};
/** Çift kuyruklu jet: çok hızlı, takımı toplanır. */
export const SIMSEK = {
  ...JET, kutle: 5200, kanatAlani: 24, aciklik: 10, uzunluk: 12.6, seyirHizi: 160, kumandaHizi: 95, gSiniri: 7.5,
  cl0: .16, clEgim: 4.5, stallAci: 18, cd0: .023, havaFreni: .065,
  itki: { tur: 'jet', statik: 27000, tepki: 1.6 },
  takim: { toplanir: true, sure: 3, cd: .016, dayanim: 5.5, tekerlekler: [{ x: 1.45, y: -1.73, z: -.7, fren: true }, { x: -1.45, y: -1.73, z: -.7, fren: true }, { x: 0, y: -1.73, z: 4, dumen: true }] },
  govdeNoktalari: [{ x: 0, y: 0, z: 6.6 }, { x: 0, y: -.45, z: -5.5, dayanikli: true }, { x: 5, y: -.15, z: -1.5 }, { x: -5, y: -.15, z: -1.5 }, { x: 0, y: -.7, z: 0 }, { x: 1.6, y: 2.3, z: -4.8 }, { x: -1.6, y: 2.3, z: -4.8 }],
};
