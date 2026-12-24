// Londra: tuğla teraslar, Portland taşı, City ve Canary Wharf'ın cam kuleleri, Thames kıvrımları.
import veri from 'gomulu:veri/londra.bin.gz';
import simge from './_simgeler-londra.js';
import { sehirHaritasi } from './_sehir.js';
import { gur, rotaKur, yerelKur } from './_sehir-alan.js';

const Y = yerelKur(51.5065, -.082, 111259, 69431), sec = (l, r) => l[Math.floor(r * l.length) % l.length];
const TUGLA = [[186, 158, 118], [172, 142, 104], [160, 92, 70], [148, 84, 64], [178, 118, 86], [140, 98, 76], [196, 172, 134], [152, 104, 80]], SIVA = [[238, 232, 216], [232, 226, 212], [226, 220, 206]], TAS = [[224, 218, 202], [214, 208, 192], [230, 224, 210]], ARDUVAZ = [[92, 98, 108], [104, 108, 116], [84, 90, 100], [112, 108, 106]], KIREMIT = [[142, 84, 66], [128, 80, 66]], CAKIL = [[150, 148, 144], [132, 132, 130], [166, 164, 158], [112, 114, 116]];
const S = {};
function secici(b, { x, z, alan, H }, rs) {
  const r = rs(5), bati = x < -2700, city = Math.hypot(x - 0, z + 850) < 900, canary = Math.hypot(x - 4400, z - 250) < 900, tv = gur(x / 260 + 4, z / 260);
  Object.assign(S, { katman: tv > .5 ? 'georgian' : 'viktorya', renk: TUGLA[Math.floor((tv * 5 + r * 3)) % TUGLA.length], korKatman: null, korRenk: null, kor: false, isik: .36, ofis: false, cati: 'besik', catiKatman: 'arduvaz', catiRenk: sec(ARDUVAZ, rs(7)), egim: .62, ekipman: 0, baca: 2, bacaRenk: null, suDeposu: 0, minare: 0, buyukKubbe: false, kule: false, anten: false });
  const duz = () => { S.cati = 'duz'; S.catiKatman = 'cakil'; S.catiRenk = sec(CAKIL, rs(8)); S.ekipman = 1; S.baca = 0; };
  if (H > 48 || ((city || canary) && H > 32)) { S.katman = b.tur === 'konut' ? sec(['yenitugla', 'camAcik', 'betonarme'], r) : sec(['camMavi', 'camKoyu', 'camAcik', 'camMavi', 'camAcik'], r); S.renk = S.katman[0] === 'c' ? [206, 216, 222] : S.katman === 'betonarme' ? [196, 190, 180] : sec(TUGLA, rs(6)); S.ofis = b.tur !== 'konut'; S.isik = .45; duz(); }
  else if (b.tur === 'dini') { S.katman = 'portland'; S.renk = sec(TAS, r); S.egim = 1; S.kule = alan > 260 && !b.parca; S.isik = .1; S.baca = 0; }
  else if (b.tur === 'depo' || b.tur === 'sanayi' || alan < 30) { S.katman = 'viktorya'; S.kor = alan < 60; S.isik = .08; S.baca = 0; if (alan > 500) { S.katman = 'bant'; S.renk = [176, 180, 182]; S.catiKatman = 'cinko'; S.catiRenk = [156, 162, 166]; } }
  else if (b.tur === 'kamu' || b.tur === 'tarihi') { S.katman = r > .3 ? 'portland' : 'viktorya'; if (S.katman === 'portland') S.renk = sec(TAS, rs(6)); S.isik = .25; S.ofis = true; if (alan > 1500) duz(); }
  else if (b.tur === 'ofis' || b.tur === 'ticari' || ((city || (x < -900 && x > -3200 && z < 300)) && H > 14 && alan > 350)) { S.katman = sec(['portland', 'bant', 'portland', 'camAcik', 'georgian', 'yenitugla'], r); if (S.katman === 'portland' || S.katman === 'bant') S.renk = sec(TAS, rs(6)); else if (S.katman[0] === 'c') S.renk = [214, 220, 224]; S.ofis = true; duz(); if (S.katman === 'portland' && rs(9) > .5) { S.cati = 'mansart'; S.catiKatman = 'arduvaz'; S.catiRenk = sec(ARDUVAZ, rs(7)); } }
  else if (bati && rs(11) > .45) { S.katman = 'yali'; S.renk = sec(SIVA, rs(6)); S.cati = 'mansart'; }
  else if (H > 15 || alan > 420) { S.katman = rs(12) > .45 ? 'yenitugla' : rs(13) > .5 ? 'betonarme' : 'viktorya'; S.renk = S.katman === 'betonarme' ? [190, 184, 174] : sec(TUGLA, rs(6)); duz(); }
  else if (rs(14) > .86) { S.catiKatman = 'kiremit'; S.catiRenk = sec(KIREMIT, rs(8)); }
  S.korRenk = S.renk.map(v => v * .92); if (b.cati === 'kubbe' || b.cati === 'sogan' || b.cati === 'koni' || b.cati === 'piramit') { S.cati = b.cati; S.catiKatman = 'arduvaz'; S.catiRenk = [116, 126, 132]; } else if (b.cati === 'mansard') S.cati = 'mansart'; else if (b.cati === 'kirma') S.cati = 'kirma'; if (b.parca && S.cati === 'besik' && b.cati === 'duz') duz();
  return S;
}

export default sehirHaritasi({
  id: 'londra', ad: 'Londra', sira: 12, aciklama: 'Thames boyunca tuğla mahalleler, köprüler ve cam kuleler.', veri, simge, secici,
  cepheler: ['georgian', 'viktorya', 'yenitugla', 'portland', 'yali', 'betonarme', 'bant', 'camMavi', 'camKoyu', 'camAcik'],
  pist: { ad: 'Thames Yüzer Pisti', tur: 'yuzer', x: 3600, z: 1130, y: 5, bas: 352, uzunluk: 1500, genislik: 40 },
  deniz: 0, denizEsigi: 4, rihtim: 2.6, suRenk: 0x2b2c22, dalga: .45, rihtimRenk: [150, 146, 138], kopruRenk: [176, 176, 172], yerRengi: 0x68635a,
  kopruler: [{ ad: /Tower Bridge/, aciklik: 8.5, kule: [[406.8, 237.3], [515.1, -17.9]] /* kıyı kuleleri: yan açıklıklar da düz */, inis: [[106, 2.7], [66, 4.1]] }, { ad: /Bridge/, aciklik: 9 }],
  palet: { zemin: 0x8d867a, zemin2: 0x7f7a70, avlu: 0x787268, kaldirim: 0x99958c, asfalt: 0x48494b, yaya: 0xa29a8b, cim: 0x475c33, orman: 0x31491f, bahce: .62 },
  uzak: { taban: 22, tepe: 34 }, uzakGoruntu: { catiRenk: 0x7d6a5e, kirRenk: 0x5a7038, kirlik: 15000 },
  agac: { bulvar: .3, avlu: .17, renkler: [[70, 96, 42], [84, 106, 48], [60, 86, 42], [92, 108, 54], [76, 92, 38]] },
  arac: { taksiPayi: .12, taksi: 'vec3(.015)', otobus: 'vec3(.62, .02, .02)', otobusPayi: .09, otobusBoy: 2.9 }, ruzgar: { x: 3, z: -1 },
  disSu: { cizgiler: [
    { en: 340, nokta: [[3920, 2030], [3905, 2300], Y(51.4845, -.0235), Y(51.4838, -.0085), Y(51.4895, .001), Y(51.499, .0035), Y(51.5055, -.0005, 380), Y(51.5085, .005, 420), Y(51.506, .0105, 420), Y(51.499, .0185, 450), Y(51.4965, .0365, 480), Y(51.496, .065, 520), Y(51.505, .085, 600), Y(51.514, .115, 700), Y(51.5, .17, 800), Y(51.47, .25, 900), Y(51.46, .36, 1100), Y(51.48, .48, 1800)] },
    { en: 230, nokta: [[-3083, 2040], Y(51.4865, -.1268), Y(51.4838, -.145), Y(51.4825, -.1667), Y(51.468, -.185), Y(51.465, -.205), Y(51.468, -.216), Y(51.485, -.23), Y(51.474, -.25), Y(51.488, -.28), Y(51.463, -.3), Y(51.42, -.31), Y(51.4, -.36)] }],
    cokgenler: [[Y(51.5082, .012), Y(51.5082, .04), Y(51.5066, .04), Y(51.5066, .012)]] },
  dis: { park: .13, bolgeler: [{ icinde: () => true, aci: 14, blok: [112, 64], bukum: 45, mahalle: 1200, sokak: 7, kat: [2, 4], parsel: 16, kule: .05 }] },
  tekneler: [{ tur: 'gezi', adet: 5, nokta: [[-2990, 1500], [-2880, 500], [-2350, -200], [-1300, -440], [-300, -330], [450, 50], [1300, 420], [1900, 330]] }, { tur: 'mavna', adet: 3, nokta: [[700, 190], [1500, 480], [2100, 180], [2700, -330], [3250, -200], [3400, 60]] }],
  baslangiclar: [
    { id: 'thames', ad: 'Thames, Tower Bridge\'e doğru', x: 2100, z: 560, y: 170, bas: 283 },
    { id: 'westminster', ad: 'Westminster', x: -1500, z: 150, y: 190, bas: 250 },
    { id: 'city', ad: 'City kuleleri', x: -2100, z: 600, y: 260, bas: 58 },
    { id: 'canary', ad: 'Canary Wharf', x: 1700, z: 250, y: 280, bas: 92 },
  ],
  halkalar: rotaKur([[-1700, 154, -1250, 90], [0, 180, -1250, 90], [1700, 185, -1250, 90], [3552, 263, -648, 126], [4696, 340, 927, 162], [4696, 263, 2873, 198], [3552, 185, 4448, 234], [1700, 140, 5050, 270], [0, 150, 5050, 270], [-1700, 140, 5050, 270], [-3552, 140, 4448, 306], [-4696, 140, 2873, 342], [-4696, 140, 927, 18], [-3552, 140, -648, 54]]),
});
