// Gerçek tuşlarla tam uçuş: kalkış, tırmanış, dönüş, kameralar, stall ve kurtarma, iniş, kaza, yeniden başlama.
import assert from 'node:assert/strict';
const D = Math.PI / 180;
export default async function (t, { klasor, secenek }) {
  const kare = ad => t.kare(`${klasor}/${ad}.jpg`), yaz = async ad => { const d = await t.durum(); console.log(ad.padEnd(14), `durum=${d.durum} hız=${(d.hiz).toFixed(1)} irtifa=${d.irtifa.toFixed(0)} dikey=${d.dikeyHiz.toFixed(1)} yön=${d.yon.toFixed(0)} yatış=${d.yatis.toFixed(0)} yerde=${d.yerde}`); return d; };
  await t.baslat({ harita: 'deneme', ucak: 'dagci', ...secenek, baslangic: 'pist' });
  await t.js('window.olaylar = []; for (const o of ["kalkis","temas","stall","kaza","basladi"]) oyun.dinle(o, v => olaylar.push({ o, ...v }))'); const olay = async ad => (await t.js('olaylar')).findLast(o => o.o === ad);
  // kalkış
  await t.bas('KeyF'); await t.birak('KeyF'); await t.tut('KeyW', 2); let d = await t.durum(); while (d.hiz < 32) { await t.ilerlet(.5); d = await t.durum(); assert(d.zaman < 40 && !d.kaza); }
  await t.tut('ArrowDown', 1.2); await t.ilerlet(6); d = await yaz('kalkış'); assert(!d.yerde && d.irtifa > 18 && await olay('kalkis')); await kare('1-kalkis');
  // tırmanış ve dönüş
  await t.bas('KeyR'); await t.birak('KeyR'); await t.tut('ArrowDown', 1.5); await t.ilerlet(16); d = await yaz('tırmanış'); assert(d.irtifa > 80); const yon0 = d.yon; await t.bas('ArrowRight'); await t.ilerlet(5); await kare('2-donus'); d = await yaz('dönüş'); assert(d.yatis > 30); await t.birak(); await t.ilerlet(3); d = await yaz('düzelme'); assert(Math.abs(d.yatis) < 6 && Math.abs(((d.yon - yon0 + 540) % 360) - 180) > 40);
  for (const [tus, ad] of [['Digit2', 'kokpit'], ['Digit3', 'yorunge'], ['Digit4', 'gecis'], ['Digit1', 'takip']]) { await t.bas(tus); await t.birak(tus); await t.ilerlet(1.5); assert.equal((await t.durum()).kamera, ad); await kare('3-kamera-' + ad); }
  // duraklat: durum donmalı
  await t.bas('KeyP'); await t.birak('KeyP'); const once = await t.durum(); await t.ilerlet(1); assert.deepEqual((await t.durum()).p, once.p); assert.equal(once.durum, 'duraklat'); await t.bas('KeyP'); await t.birak('KeyP');
  // stall: yardımı kapat, gazı kes, çek; sonra bırakıp kurtar
  await t.js('oyun.ayarla({ yardim: true }); oyun.baslat({ ...oyun.secim, baslangic: { x: -1500, z: 2500, y: 900, bas: 60 } })'); await t.bas('KeyY'); await t.birak('KeyY'); await t.tut('KeyS', 2); await t.bas('ArrowDown'); for (let i = 0; i < 40 && !await olay('stall'); i++) await t.ilerlet(.5);
  assert(await olay('stall'), 'stall olmadı'); await kare('4-stall'); await yaz('stall'); await t.birak(); await t.tut('KeyW', 2); await t.ilerlet(9); d = await yaz('kurtarma'); assert(!d.stall && !d.kaza && d.hiz > 30); await t.bas('KeyY'); await t.birak('KeyY');
  // iniş: tuşlara kısa kısa basarak süzülüş hattını izle
  await t.js('oyun.baslat({ ...oyun.secim, baslangic: "yaklasma" })'); for (let i = 0; i < 2; i++) { await t.bas('KeyF'); await t.birak('KeyF'); } const pist = await t.js('oyun.dunya.pistler[0]'), s = Math.sin(pist.bas * D), c = Math.cos(pist.bas * D), ayar = async (k, ac) => ac ? t.bas(k) : t.birak(k); let goruldu = false;
  for (let i = 0; i < 1200; i++) {
    d = await t.durum(); if (d.kaza || (d.yerde && d.yerHizi < 1)) break; const dx = d.p[0] - pist.x, dz = d.p[2] - pist.z, ileri = dx * s - dz * c, yan = dx * c + dz * s, kalan = Math.max(-ileri - 560, 60), h = d.p[1] - pist.y;
    if (d.yerde) { await t.birak('KeyW', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'); await ayar('KeyS', d.gaz > 0); await t.bas('Space'); if (!goruldu) { goruldu = true; await kare('5-inis'); } await t.ilerlet(.2); continue; }
    const egim = Math.asin(d.dikeyHiz / d.hiz), hedefEgim = -Math.min(.1, h / kalan), hedefYon = pist.bas - Math.max(-25, Math.min(25, yan * .3)), yonHata = ((hedefYon - (Math.atan2(d.v[0], -d.v[2]) / D + 360) % 360 + 540) % 360) - 180, hedefYatis = Math.max(-25, Math.min(25, yonHata * 2)), hizH = h < 5 ? 0 : 34 - d.hiz;
    await ayar('ArrowDown', egim < hedefEgim - .012); await ayar('ArrowUp', egim > hedefEgim + .012); await ayar('ArrowRight', d.yatis < hedefYatis - 4); await ayar('ArrowLeft', d.yatis > hedefYatis + 4); await ayar('KeyW', h > 5 && hizH > 1); await ayar('KeyS', h < 5 || hizH < -1); await t.ilerlet(.1);
  }
  await t.birak(); d = await yaz('iniş'); const temas = await olay('temas'); console.log('temas', JSON.stringify(temas)); assert(!d.kaza, JSON.stringify(d.kaza)); assert(temas?.pistte && temas.dikeyHiz < 3 && d.pistte); await kare('6-durdu');
  // kaza: binaya uç, sonra Backspace ile yeniden başla
  await t.js('oyun.baslat({ ...oyun.secim, baslangic: { x: 700, z: 700, y: 60, bas: 90, hiz: 55 } })'); for (let i = 0; i < 60 && !(await t.durum()).kaza; i++) await t.ilerlet(.25); d = await yaz('çarpışma'); assert.equal(d.kaza?.neden, 'engel'); console.log('kaza', JSON.stringify(await olay('kaza'))); await kare('7-kaza');
  await t.bas('Backspace'); await t.birak('Backspace'); await t.ilerlet(.5); d = await yaz('yeniden'); assert(d.durum === 'ucus' && !d.kaza); console.log('SENARYO GEÇTİ');
}
