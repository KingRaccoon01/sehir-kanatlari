// Dört şehirde gerçek tuşlarla pistten kalkış ve piste iniş (dağcı): node arac/test.mjs senaryo arac/senaryolar/sehir.mjs <klasör>
import assert from 'node:assert/strict';
const D = Math.PI / 180;
export async function kalkisInis(t, harita, klasor, saat = 'gunduz') {
  const kare = ad => klasor && t.kare(`${klasor}/${harita}-${ad}.jpg`);
  await t.baslat({ harita, ucak: 'dagci', saat, baslangic: 'pist' }); await t.js('window.olaylar = []; for (const o of ["kalkis","temas","kaza"]) oyun.dinle(o, v => olaylar.push({ o, ...v }))');
  await t.bas('KeyF'); await t.birak('KeyF'); await t.tut('KeyW', 2); let d = await t.durum(); while (d.hiz < 32) { await t.ilerlet(.5); d = await t.durum(); assert(d.zaman < 40 && !d.kaza, 'kalkış: ' + JSON.stringify(d.kaza)); }
  await t.tut('ArrowDown', 1.2); await t.ilerlet(6); d = await t.durum(); assert(!d.yerde && !d.kaza && d.irtifa > 15, 'kalkamadı ' + d.irtifa); await kare('kalkis');
  // 4 derecelik hat üstünde, pist başından 1500 m geriden iniş
  const P = await t.js('oyun.dunya.pistler[0]'), s = Math.sin(P.bas * D), c = Math.cos(P.bas * D), geri = P.uzunluk / 2 + 1500; await t.js(`oyun.baslat({ ...oyun.secim, baslangic: { x: ${P.x - s * geri}, z: ${P.z + c * geri}, y: ${P.y + 125}, bas: ${P.bas}, hiz: 36 } })`);
  for (let i = 0; i < 2; i++) { await t.bas('KeyF'); await t.birak('KeyF'); } const ayar = async (k, ac) => ac ? t.bas(k) : t.birak(k); let goruldu = false;
  for (let i = 0; i < 1500; i++) {
    d = await t.durum(); if (d.kaza || (d.yerde && d.yerHizi < 1)) break; const dx = d.p[0] - P.x, dz = d.p[2] - P.z, ileri = dx * s - dz * c, yan = dx * c + dz * s, kalan = Math.max(-ileri - P.uzunluk / 2 + 260, 60), h = d.p[1] - P.y;
    if (d.yerde) { await t.birak('KeyW', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'); await ayar('KeyS', d.gaz > 0); await t.bas('Space'); if (!goruldu) { goruldu = true; await kare('inis'); } await t.ilerlet(.2); continue; }
    const egim = Math.asin(d.dikeyHiz / d.hiz), hedefEgim = -Math.min(.1, h / kalan), hedefYon = P.bas - Math.max(-25, Math.min(25, yan * .3)), yonHata = ((hedefYon - (Math.atan2(d.v[0], -d.v[2]) / D + 360) % 360 + 540) % 360) - 180, hedefYatis = Math.max(-25, Math.min(25, yonHata * 2)), hizH = h < 5 ? 0 : 34 - d.hiz;
    await ayar('ArrowDown', egim < hedefEgim - .012); await ayar('ArrowUp', egim > hedefEgim + .012); await ayar('ArrowRight', d.yatis < hedefYatis - 4); await ayar('ArrowLeft', d.yatis > hedefYatis + 4); await ayar('KeyW', h > 5 && hizH > 1); await ayar('KeyS', h < 5 || hizH < -1); await t.ilerlet(.1);
  }
  await t.birak(); d = await t.durum(); const temas = (await t.js('olaylar')).findLast(o => o.o === 'temas'); assert(!d.kaza, harita + ' iniş kazası ' + JSON.stringify(d.kaza)); assert(temas?.pistte && d.pistte && d.yerHizi < 1, harita + ' pistte durmadı ' + JSON.stringify(temas));
  console.log(harita, 'kalkış ve iniş tamam, temas dikey hızı', temas.dikeyHiz.toFixed(2));
}
export default async function (t, { klasor, secenek }) { for (const h of (secenek.harita ?? 'paris,istanbul,londra,newyork').split(',')) await kalkisInis(t, h, klasor, secenek.saat); }
