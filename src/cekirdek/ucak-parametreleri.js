// Örnek uçuş parametreleri (saf veri). Alanların anlamı: SOZLESME.md > Uçak.
export const PERVANELI = {
  kutle: 1100, kanatAlani: 16.5, aciklik: 11, uzunluk: 8.2, seyirHizi: 60, kumandaHizi: 55, gSiniri: 4.5,
  cl0: .32, clEgim: 5, stallAci: 16, cd0: .029, oswald: .78, havaFreni: .03,
  itki: { tur: 'pervane', statik: 4200, guc: 165e3, tepki: .5 },
  flap: { cl: .65, cd: .05, sure: 2.5 },
  yunusHizi: 1, yunusSuresi: .35, yunusSertligi: 6.5, yatisHizi: 1.9, yatisSuresi: .22, sapmaHizi: .5,
  takim: { toplanir: false, sure: 1, cd: 0, dayanim: 4, tekerlekler: [{ x: 1.25, y: -1.3, z: -.45, fren: true }, { x: -1.25, y: -1.3, z: -.45, fren: true }, { x: 0, y: -1.3, z: 1.6, dumen: true }] },
  govdeNoktalari: [{ x: 0, y: -.2, z: 2.6 }, { x: 0, y: .1, z: -5, dayanikli: true }, { x: 5.5, y: .9, z: .2 }, { x: -5.5, y: .9, z: .2 }, { x: 0, y: -.7, z: 0 }, { x: 0, y: 1.4, z: -4.8 }],
  yardim: { yatis: 55, tirmanis: 16, dalis: 30, egimHizi: 14 },
};
export const JET = {
  kutle: 4800, kanatAlani: 19, aciklik: 9.5, uzunluk: 12, seyirHizi: 150, kumandaHizi: 95, gSiniri: 7,
  cl0: .15, clEgim: 4.6, stallAci: 17, cd0: .029, oswald: .75, havaFreni: .06,
  itki: { tur: 'jet', statik: 20000, tepki: 2 },
  flap: { cl: .75, cd: .07, sure: 3 },
  yunusHizi: 1.3, yunusSuresi: .3, yunusSertligi: 9, yatisHizi: 3, yatisSuresi: .2, sapmaHizi: .35,
  takim: { toplanir: true, sure: 3, cd: .025, dayanim: 5, tekerlekler: [{ x: 1.3, y: -1.5, z: -.8, fren: true }, { x: -1.3, y: -1.5, z: -.8, fren: true }, { x: 0, y: -1.5, z: 3.6, dumen: true }] },
  govdeNoktalari: [{ x: 0, y: 0, z: 6 }, { x: 0, y: .1, z: -5.5, dayanikli: true }, { x: 4.75, y: 0, z: -.8 }, { x: -4.75, y: 0, z: -.8 }, { x: 0, y: -.6, z: 0 }, { x: 0, y: 2.4, z: -5 }],
  yardim: { yatis: 65, tirmanis: 28, dalis: 40, egimHizi: 18 },
};
