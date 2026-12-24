// Paris: krem taş Haussmann cepheleri, çinko mansart çatılar, Seine ve La Défense.
import veri from 'gomulu:veri/paris.bin.gz';
import simge from './_simgeler-paris.js';
import { sehirHaritasi } from './_sehir.js';
import { gur, rotaKur, yerelKur } from './_sehir-alan.js';

const Y = yerelKur(48.867, 2.296, 111208, 73366), sec = (l, r) => l[Math.floor(r * l.length) % l.length];
const TAS = [[242, 212, 158], [234, 200, 144], [246, 222, 176], [226, 192, 138], [240, 208, 166], [218, 186, 136]], SIVA = [[244, 232, 206], [234, 212, 174], [246, 236, 214], [222, 200, 166], [238, 208, 168], [224, 212, 192]];
// çatılar: güneşte ısınmış çinko, eskimiş kurşun, taze gri çinko, yer yer pas ve kiremit
const CINKO = [[146, 141, 134], [122, 119, 116], [168, 161, 149], [104, 108, 116], [140, 129, 116], [178, 171, 160], [90, 93, 100], [132, 134, 138], [156, 138, 120], [150, 108, 84]], ARDUVAZ = [[84, 91, 102], [96, 102, 112], [76, 84, 96]], KIREMIT = [[168, 104, 78], [152, 98, 76]], CAKIL = [[168, 164, 156], [150, 148, 144], [184, 180, 170]];
const S = {};
function secici(b, { x, z, alan, H, i }, rs) {
  const defans = x < -2600 && z < -1500, dis = gur(x / 900 + 3, z / 900 + 8), r = rs(5), merkez = Math.hypot(x - 2400, z + 200) < 3600;
  Object.assign(S, { katman: 'osman', renk: sec(TAS, r), korKatman: null, korRenk: sec(SIVA, rs(6)), kor: false, isik: .46, ofis: false, cati: 'mansart', catiKatman: 'cinko', catiRenk: sec(CINKO, rs(7)), egim: .5, ekipman: 0, baca: 1, bacaRenk: null, suDeposu: 0, minare: 0, buyukKubbe: false, kule: false, anten: false });
  if (H > 42 || (defans && H > 26)) { S.katman = sec(b.tur === 'konut' && H < 110 ? ['betonarme', 'bant'] : ['camMavi', 'camKoyu', 'camAcik', 'camMavi', 'bant'], r); S.renk = S.katman === 'camKoyu' ? [120, 124, 128] : S.katman[0] === 'c' ? [210, 220, 226] : [214, 210, 202]; S.ofis = b.tur !== 'konut'; S.isik = .4; S.cati = 'duz'; S.catiKatman = 'cakil'; S.catiRenk = sec(CAKIL, rs(8)); S.ekipman = 1; S.baca = 0; }
  else if (b.tur === 'dini') { S.katman = 'portland'; S.renk = [214, 202, 178]; S.cati = 'besik'; S.egim = 1.1; S.catiKatman = 'arduvaz'; S.catiRenk = sec(ARDUVAZ, r); S.kule = alan > 350 && !b.parca; S.isik = .1; S.baca = 0; }
  else if (b.tur === 'depo' || b.tur === 'sanayi' || alan < 34) { S.katman = 'sivali'; S.renk = sec(SIVA, r); S.kor = alan < 60; S.cati = rs(9) > .5 ? 'besik' : 'duz'; S.catiKatman = rs(10) > .5 ? 'cinko' : 'cakil'; S.baca = 0; S.isik = .1; }
  else if (b.tur === 'kamu' || b.tur === 'tarihi') { S.katman = H > 9 ? 'portland' : 'sivali'; S.renk = sec(TAS, r); S.catiKatman = 'arduvaz'; S.catiRenk = sec(ARDUVAZ, rs(8)); S.isik = .25; S.ofis = true; if (alan > 2500 && r > .6) { S.cati = 'duz'; S.catiKatman = 'cakil'; S.catiRenk = sec(CAKIL, rs(8)); S.ekipman = 1; } }
  else if (H < 9.5) { S.katman = 'sivali'; S.renk = sec(SIVA, r); S.cati = rs(9) > .3 ? 'besik' : 'duz'; S.catiKatman = rs(10) > .55 ? 'cinko' : 'kiremit'; if (S.catiKatman === 'kiremit') S.catiRenk = sec(KIREMIT, rs(8)); if (S.cati === 'duz') { S.catiKatman = 'cakil'; S.catiRenk = sec(CAKIL, rs(8)); } S.isik = .3; }
  else if (rs(11) > (merkez ? .93 : .52 + dis * .5) || b.tur === 'ticari' && alan > 1200) { const yeni = b.tur === 'ofis' || b.tur === 'ticari'; S.katman = yeni ? 'bant' : 'betonarme'; S.ofis = yeni; S.renk = sec(SIVA, r); S.cati = 'duz'; S.catiKatman = 'cakil'; S.catiRenk = sec(CAKIL, rs(8)); S.ekipman = 1; S.baca = 0; }
  else if (rs(12) > .7) { S.katman = 'sivali'; S.renk = sec(SIVA, r); if (rs(13) > .8) { S.catiKatman = 'arduvaz'; S.catiRenk = sec(ARDUVAZ, rs(8)); } }
  if (b.cati !== 'duz' && b.cati !== 'mansard' && S.cati !== 'duz') S.cati = b.cati === 'yuvarlak' || b.cati === 'tek_egim' ? 'besik' : b.cati; if (b.cati === 'kubbe' || b.cati === 'sogan') { S.cati = b.cati; S.catiKatman = 'arduvaz'; S.catiRenk = [92, 104, 114]; } if (b.parca && S.cati === 'mansart' && H < 6) S.cati = 'duz'; if (b.tur === 'kule') S.baca = 0;
  return S;
}

export default sehirHaritasi({
  id: 'paris', ad: 'Paris', sira: 10, aciklama: 'Seine kıyısında taş cepheler, çinko çatılar ve bulvarlar.', veri, simge, secici,
  cepheler: ['osman', 'sivali', 'betonarme', 'bant', 'portland', 'camMavi', 'camKoyu', 'camAcik'],
  pist: { ad: 'Longchamp Pisti', tur: 'kara', x: -4480, z: 1230, y: 29, bas: 8, uzunluk: 1500, genislik: 42 },
  deniz: 25, rihtim: 2.4, suRenk: 0x20302a, dalga: .42, rihtimRenk: [206, 194, 168], kopruRenk: [214, 202, 176], yerRengi: 0x857b6a,
  kopruler: [{ ad: /Périphérique|Ligne|Boulevard|Autoroute/, aciklik: 9 }],
  palet: { zemin: 0xa89d8a, zemin2: 0x9b9384, avlu: 0x8f8778, kaldirim: 0xa29c90, asfalt: 0x4b4b4d, yaya: 0xb5a88f, cim: 0x4a5a34, orman: 0x34481f, bahce: .46 },
  uzak: { taban: 55, tepe: 62 }, uzakGoruntu: { deniz: 25, catiRenk: 0xa39581, kirRenk: 0x66703f, kirlik: 12000 },
  agac: { bulvar: .8, avlu: .05, renkler: [[74, 98, 44], [88, 108, 50], [66, 92, 46], [98, 112, 56], [82, 96, 40]] },
  arac: { taksiPayi: .05, taksi: 'vec3(.03)', otobus: 'vec3(.10, .32, .26)', otobusPayi: .03, otobusBoy: 1.9 },
  disSu: { cizgiler: [
    { en: 165, nokta: [[4960, 2275], Y(48.842, 2.367), Y(48.837, 2.377), Y(48.826, 2.390), Y(48.815, 2.41), Y(48.79, 2.415), Y(48.75, 2.42), Y(48.70, 2.40), Y(48.6, 2.47)] }, { en: 90, nokta: [Y(48.815, 2.41), Y(48.82, 2.45), Y(48.83, 2.5), Y(48.85, 2.56), Y(48.88, 2.7)] },
    { en: 170, nokta: [[-2334, 3545], Y(48.83, 2.262), Y(48.823, 2.252), Y(48.822, 2.236), Y(48.829, 2.2235), Y(48.842, 2.2225), Y(48.853, 2.2255), [-4975, 918]] },
    { en: 110, nokta: [[-1726, -3540], [-1560, -3850], Y(48.906, 2.281), Y(48.912, 2.292), Y(48.925, 2.325), Y(48.937, 2.335), Y(48.952, 2.31), Y(48.945, 2.27), Y(48.94, 2.25), Y(48.925, 2.215), Y(48.90, 2.16), Y(48.87, 2.13), Y(48.90, 2.09), Y(48.95, 2.14)] }, { en: 75, nokta: [[-1382, -3540], [-1200, -3850], Y(48.907, 2.284)] }] },
  dis: { park: .07, bolgeler: [{ icinde: () => true, aci: 24, blok: [118, 78], bukum: 30, mahalle: 1500, sokak: 8, kat: [3, 7], parsel: 17, kule: .05 }] },
  tekneler: [{ tur: 'gezi', adet: 5, nokta: [[-1700, 2700], [-1150, 1750], [-600, 1180], [150, 560], [900, 450], [1700, 480], [2500, 820], [3200, 1130]] }, { tur: 'mavna', adet: 3, nokta: [[-2150, 3350], [-1700, 2640], [-1190, 1720], [-560, 1100], [250, 520]] }],
  baslangiclar: [
    { id: 'seine', ad: 'Seine üstü, Eyfel karşıda', x: 1900, z: 480, y: 210, bas: 262 },
    { id: 'zafer', ad: 'Şanzelize ve Zafer Takı', x: 2100, z: 260, y: 170, bas: 295 },
    { id: 'montmartre', ad: 'Montmartre üstünden şehir', x: 3700, z: -3300, y: 330, bas: 205 },
    { id: 'defans', ad: 'La Défense ekseni', x: -1500, z: -1400, y: 300, bas: 296 },
  ],
  halkalar: rotaKur([[-1350, 202, -5050, 90], [0, 148, -5050, 90], [1350, 145, -5050, 90], [3202, 155, -4448, 126], [4346, 180, -2873, 162], [4346, 164, -927, 198], [3202, 161, 648, 234], [1350, 156, 1250, 270], [0, 155, 1250, 270], [-1350, 178, 1250, 270], [-3202, 202, 648, 306], [-4346, 280, -927, 342], [-4346, 358, -2873, 18], [-3202, 280, -4448, 54]]),
});
