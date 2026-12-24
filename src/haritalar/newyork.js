// New York: Manhattan ızgarası, kireçtaşı ve cam gökdelenler, çatılarda su depoları, geniş nehirler.
import veri from 'gomulu:veri/newyork.bin.gz';
import simge from './_simgeler-newyork.js';
import { sehirHaritasi } from './_sehir.js';
import { gur, rotaKur, yerelKur } from './_sehir-alan.js';

const Y = yerelKur(40.73, -74.0025, 111050, 84478), sec = (l, r) => l[Math.floor(r * l.length) % l.length];
const TUGLA = [[156, 88, 66], [142, 80, 62], [170, 104, 78], [128, 78, 64], [182, 134, 100], [196, 160, 122], [150, 104, 84], [116, 76, 64]], ACIK = [[206, 188, 156], [214, 202, 178], [192, 172, 142], [222, 214, 198], [184, 160, 132]], TAS = [[216, 206, 186], [204, 194, 174], [224, 216, 200], [196, 186, 170]], CATI = [[128, 126, 122], [92, 92, 94], [190, 192, 194], [150, 146, 138], [72, 72, 74], [168, 160, 148]];
const S = {};
function secici(b, { x, z, alan, H }, rs) {
  const r = rs(5), t = rs(6), manhattan = x > -900 && x < 4000 && z < 3400, alcak = !manhattan;
  Object.assign(S, { katman: 'tenement', renk: sec(TUGLA, t), korKatman: null, korRenk: null, kor: false, isik: .4, ofis: false, cati: 'duz', catiKatman: 'cakil', catiRenk: sec(CATI, rs(7)), egim: .5, ekipman: 1, baca: 0, bacaRenk: null, suDeposu: 0, minare: 0, buyukKubbe: false, kule: false, anten: false });
  const kosum = b.parca ? gur(x / 45 + 7, z / 45) : r; // aynı kulenin kademeleri aynı cepheyi alsın
  if (H > 130) { S.katman = sec(b.tur === 'konut' ? ['camAcik', 'camMavi', 'kirectasi', 'prewar'] : ['camMavi', 'camKoyu', 'kirectasi', 'camMavi', 'camAcik', 'camKoyu', 'kirectasi', 'bant'], kosum); S.ofis = b.tur !== 'konut'; S.isik = .5; }
  else if (H > 58) { S.katman = sec(b.tur === 'konut' ? ['prewar', 'yenitugla', 'camAcik', 'prewar', 'betonarme'] : ['kirectasi', 'prewar', 'camKoyu', 'prewar', 'camMavi', 'bant', 'kirectasi'], kosum); S.ofis = b.tur !== 'konut' && kosum > .35; S.isik = .44; S.suDeposu = .5; }
  else if (H > 24) { S.katman = sec(['prewar', 'prewar', 'yenitugla', 'kirectasi', 'tenement', 'bant'], kosum); S.suDeposu = .42; }
  else { S.suDeposu = H > 16 && manhattan ? .24 : 0; if (alcak && alan < 160 && rs(9) > .75) { S.cati = 'besik'; S.catiKatman = 'arduvaz'; S.catiRenk = sec([[96, 92, 92], [120, 92, 80], [88, 96, 104]], rs(8)); S.katman = 'mahalle'; S.renk = sec([...ACIK, [200, 208, 210]], t); } }
  if (S.katman === 'kirectasi') S.renk = sec(TAS, t); else if (S.katman === 'prewar') S.renk = t > .45 ? sec(ACIK, rs(8)) : sec(TUGLA, rs(8)); else if (S.katman === 'yenitugla') S.renk = t > .5 ? sec(ACIK, rs(8)) : sec(TUGLA, rs(8)); else if (S.katman === 'betonarme' || S.katman === 'bant') S.renk = [206, 200, 190]; else if (S.katman[0] === 'c') S.renk = [208, 216, 222];
  if (b.tur === 'dini') { S.katman = 'portland'; S.renk = sec([[170, 122, 96], [204, 196, 180]], r); S.cati = 'besik'; S.egim = 1; S.catiKatman = 'arduvaz'; S.catiRenk = [96, 102, 110]; S.kule = alan > 250 && !b.parca; S.isik = .1; S.suDeposu = 0; }
  else if (b.tur === 'kamu' || b.tur === 'tarihi') { if (H < 60) { S.katman = r > .5 ? 'portland' : 'prewar'; S.renk = sec(TAS, t); } }
  else if (b.tur === 'depo' || b.tur === 'sanayi' || alan < 28) { S.kor = alan < 60; S.isik = .1; S.suDeposu = 0; if (alan > 900) { S.katman = 'bant'; S.renk = [172, 170, 164]; } }
  S.korRenk = S.renk.map(v => v * .88); if (b.cati === 'piramit' || b.cati === 'kubbe' || b.cati === 'koni' || b.cati === 'sogan') { S.cati = b.cati; S.catiKatman = 'cinko'; S.catiRenk = [108, 142, 128]; } else if (b.cati === 'besik' || b.cati === 'kirma') { S.cati = b.cati; S.catiKatman = 'arduvaz'; S.catiRenk = [104, 106, 112]; }
  return S;
}

export default sehirHaritasi({
  id: 'newyork', ad: 'New York', sira: 13, aciklama: 'Hudson\'dan Manhattan gökdelenlerine, Brooklyn köprülerine.', veri, simge, secici,
  cepheler: ['tenement', 'prewar', 'kirectasi', 'yenitugla', 'portland', 'mahalle', 'betonarme', 'bant', 'camMavi', 'camKoyu', 'camAcik'],
  pist: { ad: 'Hudson Yüzer Pisti', tur: 'yuzer', x: -2180, z: 2850, y: 4, bas: 19, uzunluk: 1700, genislik: 42 },
  deniz: 0, denizEsigi: 4, rihtim: 1.7, suRenk: 0x17282b, dalga: .75, rihtimRenk: [150, 146, 138], kopruRenk: [150, 148, 144], yerRengi: 0x66625c,
  kopruler: [{ ad: /Brooklyn Bridge|Manhattan Bridge|Williamsburg Bridge/, aciklik: 41, ayakYok: true }, { ad: /Queensboro/, aciklik: 40 }],
  palet: { zemin: 0x8c887f, zemin2: 0x7f7b73, avlu: 0x75716a, kaldirim: 0xa19e97, asfalt: 0x47484a, yaya: 0x9c968a, cim: 0x505e34, orman: 0x364a20, bahce: .4 },
  uzak: { taban: 22, tepe: 38 }, uzakGoruntu: { catiRenk: 0x7c6d63, kirRenk: 0x5d6c3b, kirlik: 15000 },
  agac: { bulvar: .3, avlu: .06, renkler: [[78, 98, 42], [92, 108, 50], [66, 88, 42], [104, 110, 54], [84, 94, 38]] },
  arac: { taksiPayi: .3, taksi: 'vec3(.88, .56, .01)', otobus: 'vec3(.72, .75, .78)', otobusPayi: .03, otobusBoy: 1.9 }, trafik: 1.25,
  disSu: { cizgiler: [
    { en: 1330, nokta: [[60, -4975], [820, -6500], Y(40.80, -73.978), Y(40.8517, -73.9527, 1100), Y(40.95, -73.9, 1300), Y(41.1, -73.89, 2600)] },
    { en: 420, nokta: [[3990, -3287], [4330, -3600], [4860, -4050], [5750, -4900]] }, { en: 300, nokta: [[3990, -2460], [4600, -3250], [5100, -4000], [5750, -4900], Y(40.785, -73.922, 500), Y(40.79, -73.9, 900), Y(40.8, -73.85, 1500), Y(40.81, -73.78, 3000), Y(40.9, -73.6, 12000)] },
    { en: 190, nokta: [Y(40.782, -73.927), Y(40.80, -73.93), Y(40.835, -73.934), Y(40.87, -73.915), Y(40.878, -73.925)] }],
    cokgenler: [[[-3990, 3620], [-3990, 5100], [-1480, 5100], [-670, 4960], Y(40.675, -74.018), Y(40.665, -74.01), Y(40.65, -74.025), Y(40.635, -74.037), Y(40.609, -74.036), Y(40.572, -74.0), Y(40.56, -73.9), Y(40.58, -73.75), Y(40.6, -73.3), Y(40.2, -73.3), Y(40.2, -73.98), Y(40.45, -74.0), Y(40.45, -74.2), Y(40.49, -74.25), Y(40.53, -74.15), Y(40.58, -74.07), Y(40.607, -74.057), Y(40.643, -74.073), Y(40.645, -74.09), Y(40.65, -74.07), Y(40.665, -74.075), Y(40.69, -74.06)],
      [Y(40.735, -74.12), Y(40.7, -74.115), Y(40.65, -74.14), Y(40.65, -74.16), Y(40.7, -74.14), Y(40.73, -74.13)]] },
  dis: { park: .05, bolgeler: [{ icinde: (x, z) => x < -400 - (z + 5000) * .5 && x < 0, aci: 26, blok: [170, 68], bukum: 8, mahalle: 3000, sokak: 9, kat: [2, 5], parsel: 15, kule: .05 }, { icinde: (x, z) => x > 0 && z < -4900, aci: 29, blok: [240, 80], bukum: 0, sokak: 10, kat: [5, 11], parsel: 18, kule: .12 }, { icinde: (x, z) => (x > 0 && z >= -4900) || (x > -1500 && z > 4000), aci: -20, blok: [180, 70], bukum: 10, mahalle: 3000, sokak: 9, kat: [2, 5], parsel: 14, kule: .06 }] },
  tekneler: [{ tur: 'feribot', adet: 3, nokta: [[-1050, 3500], [-1700, 4300], [-2250, 5150]] }, { tur: 'yuk', adet: 2, nokta: [[-2750, 5200], [-1450, 1600], [-1250, 0], [-600, -2300], [-100, -4600]] }, { tur: 'gezi', adet: 5, nokta: [[-1350, 1200], [-1080, -300], [-800, -1700], [-300, -3400]] }, { tur: 'gezi', adet: 4, nokta: [[-300, 3500], [500, 2900], [1100, 2620], [2250, 2300], [2950, 1200], [2850, -200], [3150, -1300]] }],
  baslangiclar: [
    { id: 'liman', ad: 'Limandan Aşağı Manhattan', x: -2600, z: 4500, y: 230, bas: 36 },
    { id: 'hudson', ad: 'Hudson üstünden Midtown', x: -1500, z: 600, y: 330, bas: 42 },
    { id: 'east', ad: 'East River köprüleri', x: 3000, z: 900, y: 210, bas: 222 },
    { id: 'park', ad: 'Central Park\'tan güneye', x: 2300, z: -5200, y: 420, bas: 206 },
  ],
  halkalar: rotaKur([[-2479, 262, -190, 29], [-1655, 228, -1677, 29], [-831, 256, -3164, 29], [593, 295, -4492, 65], [2525, 334, -4729, 101], [4228, 295, -3785, 137], [5051, 256, -2021, 173], [4679, 217, -110, 209], [3855, 221, 1377, 209], [3031, 255, 2864, 209], [1607, 294, 4192, 245], [-325, 255, 4429, 281], [-2028, 262, 3485, 317], [-2851, 300, 1721, 353]]),
});
