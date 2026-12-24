// node arac/fizik-test.mjs  -> uçuş fiziğinin tarayıcısız denetimi
import assert from 'node:assert/strict';
import { yeniDurum, adim, ADIM, stallHizi, eksenler, yonelim } from '../src/cekirdek/fizik.js';
import { CarpismaIzgarasi } from '../src/cekirdek/carpisma.js';
import { JET } from '../src/cekirdek/ucak-parametreleri.js';
import { DAGCI, GEZGIN, SIMSEK } from '../src/ucaklar/_parametreler.js';
const ortamYap = (ek = {}) => ({ zemin: () => 0, su: () => false, pistte: (x, z) => Math.abs(x) < 20 && Math.abs(z) < 1500, engel: () => null, ruzgar: { x: 0, z: 0 }, turbulans: 0, ...ek });
const elde = (ek = {}) => ({ yunus: 0, yatis: 0, sapma: 0, gaz: 1, fren: 0, flap: 0, takim: true, yardim: true, ...ek });
function uc(d, param, sure, ortam, komut) {
  const olaylar = [];
  for (let i = 0; i < sure / ADIM && !d.kaza; i++) { adim(d, param, komut(d, i * ADIM), ortam); olaylar.push(...d.olaylar.splice(0)); assert(d.p.every(Number.isFinite) && d.w.every(Number.isFinite), 'sayı bozuldu'); }
  return olaylar;
}
const sina = (ad, is) => { is(); console.log('tamam  ' + ad); };

sina('eksenler: bas=90 doğuya, burun yukarı ve sağ yatış işaretleri', () => {
  const e = eksenler(yonelim(90, 10)); assert(e.ileri[0] > .98 && e.ileri[1] > .17); assert(Math.abs(e.sol[2] + 1) < .02, 'doğuya bakarken sol kuzeydir (-z)');
});
for (const [ad, P, son] of [['dagci', DAGCI, [45, 70]], ['gezgin', GEZGIN, [75, 105]], ['simsek', SIMSEK, [210, 320]]]) {
  const vs = stallHizi(P); console.log(`-- ${ad}: stall ${vs.toFixed(1)} m/s, tam flap ${stallHizi(P, 1).toFixed(1)} m/s`);
  sina(ad + ' yerde durur, kaymaz', () => { const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 1200, bas: 0 }, o); uc(d, P, 5, o, () => elde({ gaz: 0 })); assert(!d.kaza && Math.abs(d.p[2] - 1200) < .3 && Math.abs(d.yatis) < .5 && d.yerde); });
  sina(ad + ' kalkar, tırmanır', () => {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 1400, bas: 0 }, o), ol = uc(d, P, 60, o, d => elde({ flap: .5, yunus: d.hiz > 1.15 * stallHizi(P, d.flap) && d.yunus < 8 ? .6 : 0 })), k = ol.find(e => e.tur === 'kalkis');
    assert(!d.kaza, JSON.stringify(d.kaza)); assert(k?.pistte, 'pistten kalkmadı'); assert(d.irtifa > 60, 'irtifa ' + d.irtifa); console.log(`       kalkış hızı ${k.hiz.toFixed(0)} m/s, 60 sn sonunda ${d.irtifa.toFixed(0)} m`);
  });
  sina(ad + ' tam gaz düz uçuş hızı ve eller serbest kararlılık (türbülanslı)', () => {
    const o = ortamYap({ turbulans: 1, ruzgar: { x: 4, z: 2 } }), d = yeniDurum(P, { x: 0, z: 0, y: 500, bas: 40, hiz: P.seyirHizi }, o); uc(d, P, 150, o, () => elde());
    assert(d.hiz > son[0] && d.hiz < son[1], 'hız ' + d.hiz); assert(Math.abs(d.irtifa - 500) < 60, 'irtifa ' + d.irtifa); assert(Math.abs(d.yatis) < 8); console.log(`       azami ${d.hiz.toFixed(0)} m/s, irtifa sapması ${(d.irtifa - 500).toFixed(1)} m`);
  });
  sina(ad + ' yardımlı dönüş: yatar, döner, irtifa korur, bırakınca düzelir', () => {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 0, y: 500, bas: 0, hiz: P.seyirHizi }, o); uc(d, P, 8, o, () => elde({ yatis: 1 }));
    assert(d.yatis > 35 && d.yon > 25 && d.yon < 355, `yatış ${d.yatis} yön ${d.yon}`); assert(Math.abs(d.irtifa - 500) < 45, 'irtifa ' + d.irtifa); uc(d, P, 5, o, () => elde()); assert(Math.abs(d.yatis) < 4);
  });
  sina(ad + ' yardımlı: motorsuz ve çubuk çekili bile stall olmaz', () => {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 0, y: 1500, bas: 0, hiz: P.seyirHizi }, o), ol = uc(d, P, 40, o, () => elde({ gaz: 0, yunus: 1 })); assert(!ol.some(e => e.tur === 'stall')); assert(d.hiz > vs * .9, 'hız ' + d.hiz);
  });
  sina(ad + ' yardımsız: stall olur, bırakınca kurtulur', () => {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 0, y: 2500, bas: 0, hiz: vs * 1.4 }, o), ol = uc(d, P, 14, o, () => elde({ gaz: 0, yunus: 1, yardim: false })); assert(ol.some(e => e.tur === 'stall'), 'stall olmadı');
    uc(d, P, 14, o, () => elde({ yardim: false })); assert(!d.stall && !d.kaza && d.hiz > vs, `kurtulamadı hız ${d.hiz} alfa ${d.alfa}`); console.log(`       kayıp irtifa ${(2500 - d.irtifa).toFixed(0)} m`);
  });
  sina(ad + ' yardımsız: dalıştan çubuğa dokunmadan çıkar, 2 dk dengede kalır', () => {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 0, y: 3500, bas: 0, hiz: P.seyirHizi, yunus: -20 }, o); let enDik = 0; uc(d, P, 120, o, (d, t) => { if (t > 60) enDik = Math.max(enDik, Math.abs(d.dikeyHiz)); return elde({ gaz: .6, yardim: false }); });
    assert(!d.kaza && enDik < P.seyirHizi * .25, `dikey ${enDik}`); console.log(`       son dakikada en çok ${enDik.toFixed(1)} m/s dikey`);
  });
  sina(ad + ' yardımsız: tam kumanda savurması fiziği bozmaz', () => { const o = ortamYap({ turbulans: 1 }), d = yeniDurum(P, { x: 0, z: 0, y: 4000, bas: 0, hiz: son[1] }, o); let enG = 0; uc(d, P, 40, o, (d, t) => { enG = Math.max(enG, Math.abs(d.g)); return elde({ yardim: false, yunus: Math.sin(t * 1.3), yatis: Math.sin(t * .7), sapma: Math.sin(t * 2.1) }); }); assert(Math.hypot(...d.v) < 450 && enG < P.gSiniri * 1.8, 'g ' + enG); });
  sina(ad + ' yaklaşma ve iniş: yumuşak temas, frenle durma', () => {
    const o = ortamYap(), vy = stallHizi(P, 1) * 1.35, d = yeniDurum(P, { x: 0, z: 2700, y: 90, bas: 0, hiz: vy }, o);
    const ol = uc(d, P, 120, o, d => { const h = d.yukseklik, egim = -h / Math.max(d.p[2] - 1300, 30), is = Math.asin(Math.max(-1, d.dikeyHiz / Math.max(d.hiz, 1)));
      return elde({ flap: 1, gaz: h > 6 && !d.yerde ? Math.max(0, Math.min(1, .3 + (vy - d.hiz) * .15)) : 0, yunus: d.yerde ? 0 : Math.max(-1, Math.min(1, (Math.max(egim, -.09) - is) * 6)), fren: d.yerde ? 1 : 0 }); }), i = ol.find(e => e.tur === 'temas');
    assert(!d.kaza, JSON.stringify(d.kaza)); assert(i?.pistte, 'piste inmedi ' + d.p); assert(i.dikeyHiz < 2.5, 'sert ' + i.dikeyHiz); assert(d.yerHizi < 1 && d.pistte, 'durmadı ' + d.yerHizi + ' z ' + d.p[2]); console.log(`       temas ${i.dikeyHiz.toFixed(2)} m/s, durma z=${d.p[2].toFixed(0)}`);
  });
  sina(ad + ' kazalar: dalış, su, engel', () => {
    const kaza = (ek, k) => { const o = ortamYap(ek), d = yeniDurum(P, { x: 0, z: 0, y: 150, bas: 0, hiz: P.seyirHizi }, o); uc(d, P, 60, o, () => elde(k)); return d.kaza?.neden; };
    assert(['govde', 'sert'].includes(kaza({}, { yunus: -1, yardim: false }))); assert.equal(kaza({ su: () => true }, { yunus: -1, yardim: false }), 'su'); assert.equal(kaza({ engel: (x, y, z) => z < -300 ? 'Kule' : null }, {}), 'engel');
  });
}
sina('jet: itki geç gelir, takım kendiliğinden toplanır', () => {
  const o = ortamYap(), d = yeniDurum(JET, { x: 0, z: 0, y: 600, bas: 0, hiz: 150, gaz: 0 }, o); uc(d, JET, 1, o, () => elde()); assert(d.devir > .2 && d.devir < .6); uc(d, JET, 8, o, () => elde()); assert.equal(d.takim, 0);
});
sina('çarpışma ızgarası: şekiller ve 200 bin binada hız', () => {
  const c = new CarpismaIzgarasi(); c.prizma([0, 0, 40, 0, 40, 10, 10, 10, 10, 40, 0, 40], 0, 20, 'L'); c.kutu(200, 0, 40, 4, Math.PI / 4, 0, 10, 'Kutu'); c.koni(-200, 0, 20, 0, 0, 100, 'Koni'); c.cizgi(0, 50, 300, 100, 90, 300, 1, 'Kablo');
  for (let i = 0; i < 200000; i++) { const x = 1000 + (i % 500) * 30, z = Math.floor(i / 500) * 30; c.prizma([x, z, x + 14, z, x + 14, z + 12, x + 7, z + 16, x, z + 12], 0, 10 + i % 40); }
  c.hazirla(); assert.equal(c.engel(5, 5, 30), 'L'); assert.equal(c.engel(30, 5, 30), null); assert.equal(c.engel(30, 5, 11, 2), 'L'); assert.equal(c.engel(5, 25, 5), null);
  assert.equal(c.engel(212, 5, -12), 'Kutu', 'rotation.y yönü'); assert.equal(c.engel(212, 5, 12), null); assert.equal(c.engel(-200, 50, 9), 'Koni'); assert.equal(c.engel(-200, 90, 9), null); assert.equal(c.engel(50, 70.5, 300), 'Kablo'); assert.equal(c.engel(50, 75, 300), null); assert.equal(c.engel(1005, 5, 5), 'Bina'); assert.equal(c.engel(-1e6, 5, 5), null);
  const b = performance.now(); for (let i = 0; i < 200000; i++) c.engel(1000 + i * 37 % 15000, 5, i * 91 % 12000, .5); const us = (performance.now() - b) / 200; assert(us < 20, us + ' us'); console.log(`       sorgu ${us.toFixed(2)} µs`);
  assert.equal(new CarpismaIzgarasi().hazirla().engel(0, 0, 0), null);
});
console.log('Bütün fizik testleri geçti.');
// yerde fren ve dümen: burun üstü gitmez, komut yönüne döner (kuyruk tekerlekli dahil)
for (const [ad, P] of [['dagci', DAGCI], ['gezgin', GEZGIN], ['simsek', SIMSEK]]) sina(ad + ' yerde: dümen yönü doğru, tam frenle takla atmaz', () => {
  for (const yardim of [true, false]) {
    const o = ortamYap(), d = yeniDurum(P, { x: 0, z: 1400, bas: 0 }, o); uc(d, P, 6, o, () => elde({ gaz: .25, sapma: 1, yardim })); assert(!d.kaza && d.yon > 3 && d.yon < 180, 'dönüş yönü ' + d.yon);
    const e = yeniDurum(P, { x: 0, z: 1400, bas: 0 }, o); uc(e, P, 5, o, () => elde({ yardim })); uc(e, P, 20, o, () => elde({ gaz: 0, fren: 1, yardim })); assert(!e.kaza && e.yerHizi < 1, 'fren ' + JSON.stringify(e.kaza) + e.yerHizi);
  }
});
console.log('Yer testleri geçti.');
