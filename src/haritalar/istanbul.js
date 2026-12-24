// İstanbul: Boğaz ve Haliç, tepelere yayılan kiremit çatılı apartmanlar, minareler.
import veri from 'gomulu:veri/istanbul.bin.gz';
import simge from './_simgeler-istanbul.js';
import { sehirHaritasi } from './_sehir.js';
import { gur, rotaKur, yerelKur } from './_sehir-alan.js';

const Y = yerelKur(41.0415, 29.008, 111056, 84082), sec = (l, r) => l[Math.floor(r * l.length) % l.length];
const BOYA = [[232, 222, 200], [224, 206, 176], [236, 230, 218], [214, 196, 170], [226, 196, 160], [214, 214, 206], [204, 178, 150], [232, 208, 178], [198, 204, 200], [222, 188, 160], [240, 236, 228], [206, 190, 180]], KIREMIT = [[196, 122, 88], [180, 112, 82], [206, 138, 104], [170, 112, 88], [190, 130, 104], [158, 108, 88], [184, 116, 80]], TERAS = [[172, 166, 156], [156, 150, 142], [188, 180, 168], [140, 136, 130]], TAS = [[214, 204, 184], [204, 192, 170]];
const S = {};
function secici(b, { x, z, alan, H }, rs) {
  const r = rs(5), eski = gur(x / 600 + 2, z / 600), tarihi = x < -1300 && z > 1300, isMerkezi = z < -2200 && x > -1200 && x < 2600;
  Object.assign(S, { katman: r > .52 ? 'apartman' : 'mahalle', renk: sec(BOYA, rs(6)), korKatman: null, korRenk: sec(BOYA, rs(16)).map(v => v * .93), kor: false, isik: .4, ofis: false, cati: 'kirma', catiKatman: 'kiremit', catiRenk: sec(KIREMIT, rs(7)), egim: .42, ekipman: 0, baca: rs(17) > .5 ? 1 : 0, bacaRenk: null, suDeposu: 0, minare: 0, buyukKubbe: false, kule: false, anten: false });
  const teras = () => { S.cati = 'duz'; S.catiKatman = 'beton'; S.catiRenk = sec(TERAS, rs(8)); S.ekipman = 1; S.baca = 0; };
  if (b.tur === 'cami') { S.katman = 'osmanli'; S.renk = sec(TAS, r); S.isik = .3; S.baca = 0; if (b.cati === 'kubbe') { S.cati = 'kubbe'; S.catiKatman = 'cinko'; S.catiRenk = [126, 136, 144]; } else { teras(); S.catiKatman = 'cinko'; S.catiRenk = [140, 146, 150]; S.ekipman = 0; S.buyukKubbe = alan > 120 && !b.parca; } if (!b.parca && alan > 90) S.minare = alan > 1100 ? 2 : 1; }
  else if (H > 42 || (isMerkezi && H > 34)) { S.katman = sec(b.tur === 'konut' ? ['betonarme', 'camAcik', 'bant'] : ['camMavi', 'camKoyu', 'camAcik', 'camMavi'], r); S.renk = S.katman[0] === 'c' ? [206, 214, 220] : [222, 216, 206]; S.ofis = b.tur !== 'konut'; S.isik = .45; teras(); S.anten = H > 200; }
  else if (b.tur === 'depo' || b.tur === 'sanayi' || alan < 30) { S.katman = 'mahalle'; S.kor = alan < 60; S.isik = .08; if (rs(9) > .45) { S.cati = 'besik'; S.catiKatman = rs(10) > .5 ? 'cinko' : 'kiremit'; if (S.catiKatman === 'cinko') S.catiRenk = [150, 156, 160]; } else teras(); }
  else if (b.tur === 'kamu' || b.tur === 'tarihi' || b.tur === 'dini') { S.katman = H > 8 && rs(9) > .35 ? 'osmanli' : 'yali'; S.renk = sec([...TAS, [226, 200, 160], [220, 176, 150]], r); S.isik = .2; if (alan > 1600 && rs(9) > .5) teras(); else S.catiRenk = sec(KIREMIT, rs(7)); }
  else if (b.tur === 'ofis' || b.tur === 'ticari') { S.katman = r > .4 ? 'bant' : 'apartman'; S.ofis = true; teras(); }
  else { if (b.tur === 'ev' || (H < 11 && alan < 220 && rs(12) > .72)) S.katman = 'yali'; else if (tarihi && rs(12) > .8 && H > 10) { S.katman = 'osmanli'; S.renk = sec(BOYA, r); } else if (H > 22 && rs(12) > .5) S.katman = 'betonarme'; if (rs(9) > (tarihi ? .74 : .62) + (eski - .5) * .3 || alan > 700) teras(); }
  if (b.cati === 'besik') S.cati = 'besik'; else if (b.cati === 'kubbe' && b.tur !== 'cami') { S.cati = 'kubbe'; S.catiKatman = 'cinko'; S.catiRenk = [128, 138, 146]; } else if (b.cati === 'koni' || b.cati === 'piramit' || b.cati === 'sogan') { S.cati = b.cati; S.catiKatman = 'cinko'; S.catiRenk = [124, 134, 142]; }
  return S;
}

export default sehirHaritasi({
  id: 'istanbul', ad: 'İstanbul', sira: 11, aciklama: 'Boğaz, Haliç, tarihi yarımada ve yedi tepeye yayılan şehir.', veri, simge, secici,
  cepheler: ['apartman', 'mahalle', 'osmanli', 'yali', 'betonarme', 'bant', 'camMavi', 'camKoyu', 'camAcik'],
  pist: { ad: 'Marmara Yüzer Pisti', tur: 'yuzer', x: -900, z: 5180, y: 4, bas: 82, uzunluk: 1700, genislik: 42 },
  deniz: 0, denizEsigi: 4, rihtim: 1.4, suRenk: 0x0a2f3a, dalga: 1, rihtimRenk: [168, 162, 150], kopruRenk: [168, 170, 172], yerRengi: 0x6e6659,
  kopruler: [{ ad: /15 Temmuz/, aciklik: 64, ayakYok: true, kule: [[1872.4, -883.1], [2540.2, -33.6]], inis: [[646, 52], [505, 44.5]] }, { ad: /Haliç Köprüsü/, aciklik: 22 }, { ad: /Galata Köprüsü|Atatürk Köprüsü/, aciklik: 6 }],
  palet: { zemin: 0x9b8f7c, zemin2: 0x8c8270, avlu: 0x857c6e, kaldirim: 0x9b968c, asfalt: 0x515153, yaya: 0xa59c8b, cim: 0x56603a, orman: 0x32461f, bahce: .52 },
  uzak: { taban: 70, tepe: 110 }, uzakGoruntu: { catiRenk: 0x9a6f58, kirRenk: 0x5f6b3c, kirlik: 13000 },
  agac: { bulvar: .28, avlu: .14, renkler: [[70, 90, 42], [58, 80, 44], [84, 98, 50], [50, 72, 42], [92, 100, 54]] },
  arac: { taksiPayi: .14, taksi: 'vec3(.85, .52, .02)', otobus: 'vec3(.62, .60, .10)', otobusPayi: .035, otobusBoy: 1.9 }, trafik: 1.15,
  disSu: { cizgiler: [
    { en: 760, nokta: [[4500, -5140], Y(41.0914, 29.061, 700), Y(41.100, 29.062, 850), Y(41.108, 29.062, 850), Y(41.115, 29.068, 1000), Y(41.125, 29.08, 1300), Y(41.14, 29.075, 2300), Y(41.16, 29.06, 2600), Y(41.17, 29.075, 1700), Y(41.185, 29.085, 1200), Y(41.21, 29.12, 2500), Y(41.24, 29.14, 4000)] },
    { en: 420, nokta: [[-5700, -370], [-6050, -760], [-5980, -1130, 260], [-5700, -1270, 150]] }],
    cokgenler: [[Y(41.23, 28.4), Y(41.245, 28.95), Y(41.235, 29.12), Y(41.215, 29.2), Y(41.19, 29.5), Y(41.6, 29.8), Y(41.6, 28.2)],
      [[-5690, 4990], Y(40.985, 28.91), Y(40.975, 28.87), Y(40.955, 28.82), Y(40.97, 28.7), Y(41.0, 28.45), Y(41.05, 28.2), Y(40.4, 28.2), Y(40.55, 29.0), Y(40.66, 29.35), Y(40.81, 29.3), Y(40.87, 29.23), Y(40.92, 29.13), Y(40.952, 29.095), Y(40.968, 29.035), Y(40.978, 29.022), [1300, 5600], [1240, 5130], [0, 5130], [-3000, 5130]]],
    adalar: [[3530, 14600, 750], [4790, 17900, 950], [6900, 18500, 1300], [9400, 20100, 2100]] },
  dis: { park: .1, bolgeler: [{ icinde: () => true, aci: -18, blok: [96, 62], bukum: 45, mahalle: 900, sokak: 6.5, kat: [3, 7], parsel: 15, kule: .06 }] },
  tekneler: [{ tur: 'vapur', adet: 5, nokta: [[-2500, 2620], [-1500, 2700], [-500, 2900], [350, 3500], [500, 4100]] }, { tur: 'vapur', adet: 3, nokta: [[-2350, 2500], [-1300, 2150], [-250, 1500], [500, 1350]] }, { tur: 'yuk', adet: 4, nokta: [[-900, 4700], [-650, 3300], [-150, 1900], [900, 650], [2000, -500], [3150, -1800], [3500, -3100], [4350, -4500]] }, { tur: 'gezi', adet: 3, nokta: [[-2400, 2350], [-800, 1000], [900, 120], [2200, -750], [3050, -2300]] }],
  baslangiclar: [
    { id: 'halic', ad: 'Tarihi yarımada ve Haliç', x: -1000, z: 3300, y: 330, bas: 288 },
    { id: 'bogaz', ad: 'Boğaz\'a giriş', x: -900, z: 3100, y: 170, bas: 42 },
    { id: 'galata', ad: 'Galata ve Haliç', x: -300, z: 1500, y: 240, bas: 254 },
    { id: 'kopru', ad: 'Kuzeyden köprüye iniş', x: 3700, z: -3300, y: 330, bas: 205 },
  ],
  halkalar: rotaKur([[-1350, 208, -1650, 90], [0, 219, -1650, 90], [1350, 205, -1650, 90], [3202, 174, -1048, 126], [4346, 252, 527, 162], [4346, 278, 2473, 198], [3202, 223, 4048, 234], [1350, 145, 4650, 270], [0, 140, 4650, 270], [-1350, 140, 4650, 270], [-3202, 186, 4048, 306], [-4346, 155, 2473, 342], [-4346, 169, 527, 18], [-3202, 180, -1048, 54]]),
});
