// Üç uçağın gaz artışı, halka, stall, iniş, kaza ve suya düşüş seslerini gerçek uçuştan WAV'a döker; zaman damgaları olaylar.txt'dedir.
//   node arac/ses-dok.mjs [ÇIKTI_KLASORU] [sayfa=DENEME=1 ile derlenmiş sayfa; yoksa kendisi derler] [ucak=dagci,gezgin,simsek]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { tarayiciAc } from './test.mjs';
const arg = process.argv.slice(2), secenek = Object.fromEntries(arg.filter(a => a.includes('=')).map(a => a.split('=')));
const klasor = path.resolve(arg.find(a => !a.includes('=')) ?? path.join(os.tmpdir(), 'sehir-kanatlari-ses')), D = Math.PI / 180; fs.mkdirSync(klasor, { recursive: true });
const t = await tarayiciAc({ deneme: true, sayfa: secenek.sayfa && path.resolve(secenek.sayfa), en: 640, boy: 360 }); let kod = 0; const damgalar = [];
const tus = async k => { await t.bas(k); await t.birak(k); }, ayar = async (k, ac) => ac ? t.bas(k) : t.birak(k);
for (const ucak of (secenek.ucak ?? 'dagci,gezgin,simsek').split(',')) {
  await t.baslat({ harita: 'deneme', ucak, baslangic: 'pist', kalite: 'dusuk' });
  await t.js(`window.kayit = []; window.kayitAni = 0; if (!window.kayitKurulu) { window.kayitKurulu = true;
    oyun.eklentiler.push({ kare(dt) { if (!dt || oyun.durum === 'menu' || oyun.durum === 'yukleniyor') return; kayitAni += dt; kayit.push({ an: kayitAni, d: oyun.sesAraci.durum() }); } });
    for (const ad of ['kalkis', 'stall', 'temas', 'kaza', 'halka', 'sonuc']) oyun.dinle(ad, v => kayit.push({ an: kayitAni, ad, v: { ...v } })); }`);
  const bolum = [], isaret = async ad => bolum.push([await t.js('kayitAni'), 'BÖLÜM ' + ad]), pist = await t.js('oyun.dunya.pistler[0]'), vs = await t.js('oyun.stallHizi()'), s = Math.sin(pist.bas * D), c = Math.cos(pist.bas * D);
  const git = b => t.js(`oyun.baslat({ ...oyun.secim, baslangic: ${JSON.stringify(b)} })`);
  // 1) rölanti, gaz artışı, kalkış
  await isaret('gaz'); await t.ilerlet(2); await tus('KeyF'); await t.bas('KeyW'); let d = await t.durum(); while (d.yerde && d.zaman < 40) { await ayar('ArrowDown', d.hiz > 1.2 * vs && d.yunus < 11); await t.ilerlet(.25); d = await t.durum(); } await t.ilerlet(4); await t.birak();
  // 2) halka çınlamaları ve görev sonucu (kazadan uzakta)
  await git({ x: -2600, y: 420, z: 2200, bas: 60 }); await isaret('halka'); for (let i = 1; i <= 4; i++) { await t.js(`oyun.yay('halka', { sira: ${i}, toplam: 4 })`); await t.ilerlet(.8); } await t.js("oyun.yay('sonuc', { basarili: true })"); await t.ilerlet(2.5);
  // 3) stall ve kurtarma (yardım kapalı)
  await git({ x: -1500, z: 2500, y: 1200, bas: 60, hiz: vs * 1.5, gaz: .5 }); await isaret('stall'); await t.js('oyun.ayarla({ yardim: false })'); await t.tut('KeyS', 1.5); await t.bas('ArrowDown'); await t.ilerlet(7); await t.birak(); await t.tut('KeyW', 1.5); await t.ilerlet(1.5); await t.js('oyun.ayarla({ yardim: true })');
  // 4) iniş: alçak yaklaşma, kokpitten bir bölüm
  const vy = vs * 1.25; await git({ x: pist.x - s * 1100, y: pist.y + 40, z: pist.z + c * 1100, bas: pist.bas, hiz: vy, gaz: .35 }); await isaret('iniş'); await tus('KeyF'); await tus('KeyF'); await tus('Digit2');
  for (let i = 0; i < 700; i++) {
    d = await t.durum(); if (d.kaza || (d.yerde && d.yerHizi < 4)) break; if (i === 40) await tus('Digit1');
    if (d.yerde) { await t.birak('ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'KeyW'); await ayar('KeyS', d.gaz > 0); await t.bas('Space'); await t.ilerlet(.2); continue; }
    const ileri = (d.p[0] - pist.x) * s - (d.p[2] - pist.z) * c, yan = (d.p[0] - pist.x) * c + (d.p[2] - pist.z) * s, h = d.yukseklik - 2, egim = Math.asin(d.dikeyHiz / d.hiz), hedef = -Math.min(.09, Math.max(h, .5) / Math.max(-ileri - 500, 60));
    const hata = ((pist.bas - Math.max(-20, Math.min(20, yan * .3)) - (Math.atan2(d.v[0], -d.v[2]) / D + 360) % 360 + 540) % 360) - 180, yatis = Math.max(-25, Math.min(25, hata * 2)), hizH = h < 4 ? -9 : vy - d.hiz;
    await ayar('ArrowDown', egim < hedef - .012); await ayar('ArrowUp', egim > hedef + .012); await ayar('ArrowRight', d.yatis < yatis - 4); await ayar('ArrowLeft', d.yatis > yatis + 4); await ayar('KeyW', hizH > 1.5); await ayar('KeyS', hizH < -1.5); await t.ilerlet(.1);
  }
  await t.birak(); assert(!d.kaza, ucak + ' inişte kaza');
  // 5) karaya çarpma, 6) suya düşüş; ikisinde de kuyruk sonuna kadar
  await git({ x: -1500, z: 2500, y: 45, bas: 60, yunus: -35, hiz: vs * 2 }); await isaret('kaza'); await t.js('oyun.ayarla({ yardim: false })'); for (let i = 0; i < 40 && !(await t.durum()).kaza; i++) await t.ilerlet(.25); await t.ilerlet(4.5);
  await git({ x: 0, z: 5600, y: 60, bas: 180, yunus: -30, hiz: vs * 2 }); await isaret('su'); for (let i = 0; i < 40 && !(await t.durum()).kaza; i++) await t.ilerlet(.25); assert.equal((await t.durum()).kaza?.neden, 'su'); await t.ilerlet(4.5); await t.js('oyun.ayarla({ yardim: true })');
  // çevrimdışı işle
  const sonuc = await t.js(`(async () => {
    const hz = 44100, sure = kayitAni + .5, ctx = new OfflineAudioContext(1, Math.ceil(hz * sure), hz), s = oyun.sesAraci.sesKur(ctx);
    for (const k of kayit) k.d ? s.guncelle({ ...k.d, ses: 1 }, k.an) : s.olay(k.ad, k.v, k.an + .01);
    const x = (await ctx.startRendering()).getChannelData(0), b = new Uint8Array(44 + x.length * 2), v = new DataView(b.buffer), yaz = (o, m) => [...m].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    yaz(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); yaz(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, hz, true); v.setUint32(28, hz * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); yaz(36, 'data'); v.setUint32(40, x.length * 2, true);
    let tepe = 0, sicrama = 0, sessiz = 0, enSessiz = 0, sessizYer = 0, pencere = 0;
    for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); tepe = Math.max(tepe, a); if (i) sicrama = Math.max(sicrama, Math.abs(x[i] - x[i - 1])); v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
      pencere += x[i] * x[i]; if (i % 4410 === 4409) { if (i > hz && i < x.length - hz && Math.sqrt(pencere / 4410) < .004) { sessiz += .1; if (sessiz > enSessiz) { enSessiz = sessiz; sessizYer = i / hz; } } else sessiz = 0; pencere = 0; } }
    let ikili = ''; for (let i = 0; i < b.length; i += 32768) ikili += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    return { b64: btoa(ikili), sure, tepe: 20 * Math.log10(tepe), sicrama, enSessiz, sessizYer };
  })()`);
  const olaylar = await t.js(`(() => { const l = kayit.filter(k => k.ad).map(k => [k.an, k.ad + ' ' + JSON.stringify(k.v)]); let acik = false; for (const { an, d } of kayit) if (d && !!d.uyari !== acik) { acik = !!d.uyari; l.push([an, 'stall uyarısı koşulu ' + (acik ? 'başladı' : 'bitti')]); } return l; })()`);
  damgalar.push(ucak + '.wav', ...[...bolum, ...olaylar].sort((a, b) => a[0] - b[0]).map(([an, ne]) => `${an.toFixed(2).padStart(7)} sn  ${ne}`), '');
  const yol = path.join(klasor, ucak + '.wav'); fs.writeFileSync(yol, Buffer.from(sonuc.b64, 'base64'));
  console.log(yol, `süre ${sonuc.sure.toFixed(0)} sn, tepe ${sonuc.tepe.toFixed(1)} dBFS, en büyük örnek sıçraması ${sonuc.sicrama.toFixed(2)}, en uzun sessizlik ${sonuc.enSessiz.toFixed(1)} sn (${sonuc.sessizYer.toFixed(0)}. sn)  [${bolum.map(([an, ad]) => `${ad.slice(6)} ${an.toFixed(0)}s`).join(', ')}]`);
  if (!(sonuc.tepe < 0 && sonuc.enSessiz < 2.5)) kod = 1; // kaza kuyruğunun sonu sessizdir
}
fs.writeFileSync(path.join(klasor, 'olaylar.txt'), damgalar.join('\n'));
// canlı yol: ses ancak tuşla açılır, duraklatınca susar
await t.baslat({ harita: 'deneme', ucak: 'dagci', baslangic: 'pist', kalite: 'dusuk' }); await tus('KeyW'); await t.ilerlet(.2);
const canli = await t.js('({ durum: oyun.sesAraci.baglam()?.state })'); await tus('KeyP'); await t.ilerlet(.1); const dur = await t.js('oyun.sesAraci.durum().acik');
console.log('canlı ses bağlamı', canli.durum, 'duraklatınca açık mı', dur); if (canli.durum !== 'running' || dur) kod = 1;
console.log(t.hatalar.length ? t.hatalar : 'konsol temiz', kod ? 'KALDI' : 'GEÇTİ'); t.kapat(); process.exit(kod || (t.hatalar.length ? 1 : 0));
