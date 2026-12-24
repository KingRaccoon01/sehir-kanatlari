// Şehir haritaları denetimi: node arac/sehir-test.mjs [sayfa.html] [şehir,şehir]
// Simgeler gizlenince yerleri boşalıyor ve komşular duruyor; gece bütün bakışlarda çizim çağrısı bütçede.
// Pist düz/kuru/boş, yaklaşma hattı açık, halka yolu engelsiz ve jete uygun, başlangıçlar boşta, köprü altı açık, şehir değiştirince sızıntı yok.
import path from 'node:path'; import { tarayiciAc } from './test.mjs';
const t = await tarayiciAc(process.argv[2] ? { sayfa: path.resolve(process.argv[2]) } : {}), sehirler = (process.argv[3] ?? 'paris,istanbul,londra,newyork').split(',');
function denetle() { // sayfanın içinde çalışır
  const D = oyun.dunya, E = oyun.ortam.engel, sonuc = [], bak = (ad, iyi, not = '') => sonuc.push({ ad, iyi, not }), rad = Math.PI / 180;
  let kotu = 0; for (let x = -D.sinir - 900; x <= D.sinir + 900; x += 37) for (let z = -D.sinir - 900; z <= D.sinir + 900; z += 41) if (!Number.isFinite(D.zemin(x, z))) kotu++; bak('zemin her yerde sonlu', !kotu, kotu);
  const P = D.pistler[0], s = Math.sin(P.bas * rad), c = -Math.cos(P.bas * rad), nokta = (i, y) => [P.x + s * i - c * y, P.z + c * i + s * y];
  let sapma = 0, dolu = 0, islak = 0; for (let i = -P.uzunluk / 2; i <= P.uzunluk / 2; i += 10) for (let y = -P.genislik / 2; y <= P.genislik / 2; y += 7) { const [x, z] = nokta(i, y); sapma = Math.max(sapma, Math.abs(D.zemin(x, z) - P.y)); if (E(x, P.y + 4, z, 8)) dolu++; if (D.su(x, z)) islak++; }
  bak('pist düz', sapma < .05, sapma.toFixed(3)); bak('pist boş', !dolu, dolu); bak('pist kuru', !islak, islak); bak('pist uzun', P.uzunluk >= 1400, P.uzunluk);
  // iniş görevi: 4 derece süzülüş, temas noktası pist başından 320 m içeride, jet 5,1 km'den başlar
  let enDar = 1e9, carpan = null; const hedef = -P.uzunluk / 2 + 320; for (let u = 100; u <= 5400; u += 20) for (const y of [-40, 0, 40]) { const [x, z] = nokta(hedef - u, y), yuk = P.y + u * Math.tan(4 * rad); enDar = Math.min(enDar, yuk - D.zemin(x, z) - Math.min(12, u * .03)); const e = E(x, yuk, z, 12); if (e) carpan ??= `${e} ${u} m'de`; }
  bak('yaklaşma arazisi açık', enDar > 0, enDar.toFixed(1) + ' m'); bak('yaklaşma engelsiz', !carpan, carpan ?? '');
  let kalkis = null; for (let u = 0; u <= 3000; u += 20) { const [x, z] = nokta(P.uzunluk / 2 + u, 0), e = E(x, P.y + 14 + u * .14, z, 14); if (e) kalkis ??= `${e} ${u} m'de`; } bak('kalkış hattı açık (%14)', !kalkis, kalkis ?? '');
  for (const b of D.baslangiclar) { const yer = b.y === undefined, y = yer ? D.zemin(b.x, b.z) + 3 : b.y; let e = E(b.x, y, b.z, 8); if (!yer) for (let u = 0; u < 900; u += 10) { const x = b.x + Math.sin(b.bas * rad) * u, z = b.z - Math.cos(b.bas * rad) * u; e ||= E(x, y, z, 14) || (D.zemin(x, z) > y - 25 ? 'zemin' : null); } bak('başlangıç ' + b.id, !e && Math.max(Math.abs(b.x), Math.abs(b.z)) < D.sinir, e ?? ''); }
  const H = D.halkalar, n = H.length; bak('halka sayısı 12-18', n >= 12 && n <= 18, n); let enYakin = 1e9, enKisa = 1e9, enYaricap = 1e9, enDik = 0, disari = 0; carpan = null;
  for (let i = 0; i < n; i++) {
    const b = H[i], q = H[(i + 1) % n], L = Math.hypot(q.x - b.x, q.z - b.z), y = (h, e) => e === 'x' ? Math.sin(h.bas * rad) * L : e === 'z' ? -Math.cos(h.bas * rad) * L : 0; enKisa = Math.min(enKisa, L); if (Math.max(Math.abs(b.x), Math.abs(b.z)) > D.sinir) disari++;
    // halkaların yönüne uyan Hermite eğrisi: uçağın uçacağı yol
    const yer = (e, k) => (2 * k ** 3 - 3 * k * k + 1) * b[e] + (k ** 3 - 2 * k * k + k) * y(b, e) + (3 * k * k - 2 * k ** 3) * q[e] + (k ** 3 - k * k) * y(q, e), hiz = (e, k) => (6 * k * k - 6 * k) * (b[e] - q[e]) + (3 * k * k - 4 * k + 1) * y(b, e) + (3 * k * k - 2 * k) * y(q, e), ivme = (e, k) => (12 * k - 6) * (b[e] - q[e]) + (6 * k - 4) * y(b, e) + (6 * k - 2) * y(q, e);
    for (let k = 0; k <= 1; k += 8 / L) { const vx = hiz('x', k), vz = hiz('z', k), v = Math.hypot(vx, vz); enYaricap = Math.min(enYaricap, v ** 3 / Math.abs(vx * ivme('z', k) - vz * ivme('x', k) || 1e-9)); enDik = Math.max(enDik, Math.abs(hiz('y', k)) / v);
      for (const duz of [1, 0]) { const al = e => duz ? b[e] + (q[e] - b[e]) * k : yer(e, k), x = al('x'), h = al('y'), z = al('z'), e = E(x, h, z, 20); enYakin = Math.min(enYakin, h - D.zemin(x, z)); if (e) carpan ??= `${e} (${i}. halkadan sonra ${Math.round(x)}, ${Math.round(h)}, ${Math.round(z)})`; } }
    for (let k = 0; k < 24; k++) { const a = k / 12 * Math.PI, e = E(b.x + Math.cos(b.bas * rad) * Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, b.z + Math.sin(b.bas * rad) * Math.cos(a) * b.r, 3); if (e) carpan ??= `${e} (${i}. halkanın çemberi)`; }
  }
  bak('halka yolu zeminden yüksek', enYakin > 40, enYakin.toFixed(0) + ' m'); bak('halka yolu engelsiz', !carpan, carpan ?? ''); bak('halkalar arası uzun', enKisa > 1200, enKisa.toFixed(0) + ' m'); bak('halkalar sınır içinde', !disari, disari);
  bak('dönüş yarıçapı jete uygun', enYaricap > 2800, enYaricap.toFixed(0) + ' m'); bak('dikey eğim makul', enDik < .13, (enDik * 100).toFixed(1) + '%'); // 200 m/sn'de 2800 m = 55 derece yatış; yardım açık jet ~62 derece yatıyor, kalanı düzeltme payı
  // su üstündeki bütün köprülerin tabliyesi çarpar, altından geçilir
  let kopru = 0, kapali = []; for (const k of sehirOlcum.kopruler) if (!k.gizli) for (let i = 1; i < k.nokta.length; i++) { const a = k.nokta[i - 1], b = k.nokta[i], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2; if (!D.su(x, z) || y - D.zemin(x, z) < 6) continue; kopru++; if (!E(x, y, z, 1)) kapali.push('delik ' + k.ad); const alt = E(x, y - 4, z, 1); if (alt && alt !== 'Köprü ayağı' && alt !== 'Tekne') kapali.push(`${alt}: ${k.ad}`); }
  bak('köprü altı açık', kapali.length <= kopru * .12, `${kapali.length}/${kopru} ${[...new Set(kapali)].slice(0, 4)}`);
  // yol ayrımında rampa korkuluğu, aynı kottaki komşu viyadüğün şeridine girmiyor (1 m arayla)
  const rampa = sehirOlcum.kopruler.filter(k => k.dolgu); let giren = 0, korkuluk = 0; for (const k of rampa) for (const [ax, ay, az, bx, by, bz] of k.korkuluk) { const n = Math.ceil(Math.hypot(bx - ax, bz - az)); for (let j = 0; j <= n; j++) { korkuluk++; const f = j / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, z = az + (bz - az) * f; if (sehirOlcum.kopruler.some(q => q !== k && q.tur !== 'demiryolu' && q.nokta.some((b, i) => { if (!i) return false; const a = q.nokta[i - 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[2]) * dz) / L / L; return t >= 0 && t <= 1 && Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / L < q.genislik / 2 && Math.abs(a[1] + (b[1] - a[1]) * t - y) < 1.5; }))) giren++; } }
  if (rampa.length) bak('korkuluk komşu şeride girmiyor', korkuluk > 0 && !giren, `${giren}/${korkuluk} m`);
  // düz tabliyeli köprüler: kuleler arası düz, yaklaşımlar sıçramasız ve kambursuz, iki yön aynı kotta, yol toprağa gömülü değil. [simge, yol adı, kule, kule, yaklaşım sonu, yaklaşım sonu] (simge ekseninde m)
  for (const [ad, re, k0, k1, u0, u1] of [['sehitler_koprusu', /15 Temmuz/, -560, 520, -1200, 1030], ['tower_bridge', /Tower Bridge/, -141, 135, -247, 201]]) {
    const sk = sehirOlcum.simgeler.find(q => q.ad === ad); if (!sk) continue; const C = Math.cos(sk.yon), N = Math.sin(sk.yon), orta = [], yon = [[], []]; let egim = 0, kambur = 0, gomulu = 0, yonFarki = 0;
    for (const k of sehirOlcum.kopruler) {
      const l = k.nokta.map(([x, y, z]) => ({ u: (x - sk.x) * C - (z - sk.z) * N, v: (x - sk.x) * N + (z - sk.z) * C, x, y, z })).filter(q => q.u > u0 && q.u < u1 && Math.abs(q.v) < 25).sort((a, b) => a.u - b.u);
      l.forEach((q, i) => { if (q.u > k0 && q.u < k1) orta.push(q.y); else if (q.y < D.zemin(q.x, q.z) - .3) gomulu++; const o = l[i - 1]; if (!o || q.u - o.u < 4) return; const e = (q.y - o.y) / (q.u - o.u); egim = Math.max(egim, Math.abs(e)); if (q.u < k0 ? e < -.002 : o.u > k1 && e > .002) kambur++; });
      if (re.test(k.ad ?? '')) for (const q of l) yon[q.v > 0 ? 1 : 0].push(q);
    }
    if (ad === 'sehitler_koprusu') for (const q of yon[0]) yonFarki = Math.max(yonFarki, Math.abs(q.y - yon[1].reduce((a, b) => Math.abs(b.u - q.u) < Math.abs(a.u - q.u) ? b : a).y)); // gidiş ve geliş ayrı yol
    const fark = Math.max(...orta) - Math.min(...orta); bak(`${ad} kuleler arası düz`, orta.length > 8 && fark <= 3, `${fark.toFixed(2)} m, ${orta.length} nokta`); bak(`${ad} yaklaşımı sıçramasız`, egim < .1 && !kambur && !gomulu && yonFarki < 1.5, `en dik %${(egim * 100).toFixed(1)}, kambur ${kambur}, gömülü ${gomulu}, yön farkı ${yonFarki.toFixed(2)} m`);
  }
  return sonuc;
}
// Ünlü köprülerin OSM yol adı (kopruler kuralı için)
const KOPRU = { sehitler_koprusu: '15 Temmuz', galata_koprusu: 'Galata Köprüsü', tower_bridge: 'Tower Bridge', brooklyn_koprusu: 'Brooklyn Bridge', manhattan_koprusu: 'Manhattan Bridge' };
/** Bütün simgeler gizliyken: yerlerinde ne çarpışma ne ağ köşesi kalmalı; dokunulmayan komşular yerinde durmalı. */
function gizliDenetle(KOPRU) { // sayfanın içinde çalışır
  const D = oyun.dunya, E = oyun.ortam.engel, O = sehirOlcum, B = O.veri.binalar, sonuc = [], bak = (ad, iyi, not = '') => sonuc.push({ ad, iyi, not }), genel = e => e && e !== 'Tekne' && !/^Köprü/.test(e);
  const ic = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < p[i] + (z - p[i + 1]) / (p[j + 1] - p[i + 1]) * (p[j] - p[i])) c = !c; return c; };
  const derin = (p, x, z) => ic(p, x, z) && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => ic(p, x + a, z + b)), kutu = p => { const k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { k[0] = Math.min(k[0], p[i]); k[1] = Math.min(k[1], p[i + 1]); k[2] = Math.max(k[2], p[i]); k[3] = Math.max(k[3], p[i + 1]); } return k; };
  const ornek = (p, adim) => { const k = kutu(p), l = []; for (let x = k[0] + adim / 2; x < k[2]; x += adim) for (let z = k[1] + adim / 2; z < k[3]; z += adim) if (ic(p, x, z)) l.push([x, z]); return l; }, uzak = (k, x, z) => Math.hypot(Math.max(k[0] - x, 0, x - k[2]), Math.max(k[1] - z, 0, z - k[3]));
  // köşe havuz/rıhtım duvarının üstü ya da simgeyle örtüşen, listede olmayan komşunun duvarı olabilir (komşuyu 3. adım ayrıca sınar)
  const cevre = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [3, 0], [-3, 0], [0, 3], [0, -3]], mesru = (x, y, z) => cevre.some(([a, b]) => D.zemin(x + a, z + b) > y - 1.5) || B.some((b, i) => !O.gizli.has(i) && y < O.tavan[i] + 2 && (cevre.some(([a, c]) => ic(b.dis, x + a, z + c)) || b.dis.some((q, j) => !(j & 1) && Math.hypot(q - x, b.dis[j + 1] - z) < 1)));
  const kose = []; for (const { alt } of O.ag.userData.gruplar) { const m = alt[0], P = m.geometry.attributes.position.array, s = m.scale.x; kose.push([m.position.x, m.position.z, s, P]); }
  for (const s of O.simgeler) {
    const uye = new Set(s.binalar), izler = s.iz ?? [], izK = izler.map(kutu), notlar = [], ust = (s.yukseklik ?? 60) + 10;
    // 1. çarpışma: dış hattın içinde (kenardan 2 m içeride) hiçbir yükseklikte genel bina yok
    let dolu = 0, n = 0; for (const p of izler) for (const [x, z] of ornek(p, 4)) { if (!derin(p, x, z)) continue; n++; const y0 = D.zemin(x, z); for (let y = 3; y < ust; y += 4) { const e = E(x, y0 + y, z, .3); if (genel(e)) { if (!dolu++) notlar.push(`${e} ${Math.round(x)},${Math.round(z)} +${y}`); break; } } }
    // 2. çizim: ağda aynı yerde yerden 3 m yukarıda köşe yok (köprü tabliyesi aynı ağda olduğundan köprülerde yalnız çarpışma)
    let ag = 0; if (s.tur !== 'kopru') for (const [mx, mz, o, P] of kose) { if (!izK.some(k => uzak(k, mx, mz) < 1500)) continue; for (let i = 0; i < P.length; i += 4) { const x = P[i] * o + mx, z = P[i + 2] * o + mz; for (let q = 0; q < izler.length; q++) if (uzak(izK[q], x, z) === 0 && P[i + 1] * o > D.zemin(x, z) + 3 && derin(izler[q], x, z) && !mesru(x, P[i + 1] * o, z) && !ag++) notlar.push(`ağ ${Math.round(x)},${Math.round(z)} +${(P[i + 1] * o - D.zemin(x, z)).toFixed(1)}`); } }
    // 3. komşular: 40 m çevredeki listede olmayan her bina hâlâ çarpar; hiçbirinin alanının yarısı simgenin içinde değil; havada asılı parça kalmadı
    let komsu = 0, yitik = 0, ortak = 0, asili = 0; const G = [...uye].map(i => [B[i], kutu(B[i].dis)]);
    B.forEach((b, i) => {
      if (O.gizli.has(i)) return; const k = kutu(b.dis), mx = (k[0] + k[2]) / 2, mz = (k[1] + k[3]) / 2; if (!izK.some(q => uzak(q, mx, mz) < 40)) return; const l = ornek(b.dis, Math.min(3, (k[2] - k[0]) / 4, (k[3] - k[1]) / 4)).filter(([x, z]) => !b.delikler.some(d => ic(d, x, z))); if (!l.length || b.yukseklik <= 1.5) return; komsu++;
      const [x, z] = l[l.length >> 1]; if (!E(x, (O.taban[i] + O.tavan[i]) / 2, z, .3)) { yitik++; notlar.push(`#${i} yitik`); }
      if (l.filter(([x, z]) => izler.some(p => ic(p, x, z))).length > l.length / 2) { ortak++; notlar.push(`#${i} simgenin içinde`); }
      if (b.altYukseklik > 2 && G.some(([u]) => { for (let q = 0; q < b.dis.length; q += 2) if ([[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([dx, dz]) => ic(u.dis, b.dis[q] + dx, b.dis[q + 1] + dz))) return true; return false; }) && !B.some((a, j) => { if (j === i || O.gizli.has(j) || a.altYukseklik >= b.altYukseklik || a.yukseklik < b.altYukseklik - 2) return false; const q = kutu(a.dis); return q[0] < k[2] + 1.5 && q[2] > k[0] - 1.5 && q[1] < k[3] + 1.5 && q[3] > k[1] - 1.5; })) { asili++; notlar.push(`#${i} asılı`); }
    });
    // 4. listede yanlış üye yok: her üye ya simgenin içinde ya da yerden kopuk bir parçası
    let yanlis = 0; if (s.tur === 'bina') for (const i of uye) { const b = B[i], k = kutu(b.dis), l = ornek(b.dis, Math.min(3, (k[2] - k[0]) / 4, (k[3] - k[1]) / 4)); if (!(b.altYukseklik > 2) && l.filter(([x, z]) => izler.some(p => ic(p, x, z))).length < l.length * .4) { yanlis++; notlar.push(`#${i} yanlış üye`); } }
    if (s.tur === 'alan') B.forEach((b, i) => { if (b.parca && !uye.has(i) && Math.hypot(b.dis[0] - s.x, b.dis[1] - s.z) < s.genislik / 2) { ortak++; notlar.push(`#${i} çarkın içinde`); } });
    // 5. köprü: tabliye gizli, zeminden 12+ m yüksek bölümünde tabliyeden 170 m yukarıya kadar bina yok (alçak rampalar komşu binaların ve başka köprülerin arasından geçer)
    if (s.tur === 'kopru') { const re = new RegExp(KOPRU[s.ad]), l = O.kopruler.filter(k => re.test(k.ad ?? '')); if (!l.length || !l.every(k => k.gizli)) notlar.push('tabliye gizlenmedi'); for (const k of l) for (let i = 1; i < k.nokta.length - 1; i++) { const [x, y, z] = k.nokta[i]; if (y < D.zemin(x, z) + (s.ad === 'galata_koprusu' ? 0 : 12)) continue; n++; for (let h = 0; h < 170; h += 3) { const e = E(x, y + (h || .5), z, 1); if (genel(e) || e?.startsWith('Köprü') && !O.kopruler.some(q => !q.gizli && q.nokta.some(p => Math.hypot(p[0] - x, p[2] - z) < 40))) { dolu++; notlar.push(`${e} tabliyede ${Math.round(x)},${Math.round(z)} +${h}`); break; } } } }
    bak(`gizli ${s.ad}`, n > 0 && !dolu && !ag && !yitik && !ortak && !asili && !yanlis && !notlar.length, `${uye.size} üye, ${n} nokta, ${komsu} komşu${ag ? `, ağda ${ag} köşe` : ''} ${notlar.slice(0, 6).join(' | ')}`);
  }
  return sonuc;
}
/** Gece Yüksek 1080p: başlangıçlar ve köşeden bütün şehre bakış, 8 yön; en çok çizim çağrısı. */
async function enCokCagri(harita) {
  await t.baslat({ harita, saat: 'gece' }); let en = 0, yer = ''; const l = [...await t.js('oyun.dunya.baslangiclar.filter(b => b.y).map(b => [b.x, b.y, b.z])'), [4500, 900, 4500], [0, 900, 2500], [0, 900, -4500]];
  for (const [x, y, z] of l) for (let bas = 0; bas < 360; bas += 45) { await t.baslat({ harita, saat: 'gece', x, y, z, bas }); await t.ilerlet(.05); const c = (await t.olc(1)).cagri; if (c > en) { en = c; yer = `${x},${y},${z} yön ${bas}`; } } return { ad: 'gece çizim çağrısı < 600', iyi: en < 600, not: `en çok ${en} (${yer})` };
}
let kod = 0; const bellek = {}, yaz = s => { console.log(s.iyi ? '  tamam ' : '  HATA  ', s.ad, s.not); if (!s.iyi) kod = 1; };
try {
  for (const harita of [...sehirler, sehirler[0]]) {
    await t.baslat({ harita }); const b = await t.olc(3), tekrar = !!bellek[harita]; console.log(`== ${harita} yükleme ${t.yukleme} ms, geometri ${b.geometri}, doku ${b.doku}`);
    if (tekrar) { const iyi = b.geometri <= bellek[harita].geometri + 5 && b.doku <= bellek[harita].doku + 2; console.log(iyi ? '  tamam ' : '  HATA  ', 'geri dönünce sızıntı yok', `önce ${bellek[harita].geometri}/${bellek[harita].doku}`); if (!iyi) kod = 1; break; }
    bellek[harita] = b; for (const s of await t.js(`(${denetle})()`)) yaz(s); yaz(await enCokCagri(harita));
    // bütün simgeler gizli, özel modeller olmadan (başka saat: harita yeniden kurulsun)
    const adlar = await t.js('sehirOlcum.simgeler.map(s => s.ad)'), uyari = t.hatalar.length; await t.js(`globalThis.sehirSimge = { gizle: ${JSON.stringify(adlar)}, gizleBina: [], kopruler: [{ ad: /${adlar.map(a => KOPRU[a]).filter(Boolean).join('|') || '^$'}/, gizle: true }], kur() {} }`); await t.baslat({ harita, saat: 'gunbatimi' });
    for (const s of await t.js(`(${gizliDenetle})(${JSON.stringify(KOPRU)})`)) yaz(s); const bos = await t.js('sehirOlcum.simgeler.filter(s => !s.binalar?.length).map(s => s.ad)'), gelen = t.hatalar.splice(uyari); yaz({ ad: 'boş listeli gizle uyarıyor', iyi: gelen.length === bos.length && bos.every((a, i) => gelen[i].includes(`gizle: ${a} `)), not: bos.join() || 'boş liste yok' }); await t.js('globalThis.sehirSimge = null');
  }
  if (t.hatalar.some(h => !h.startsWith('warning'))) kod = 1; console.log(t.hatalar.length ? t.hatalar.slice(0, 5) : 'konsol temiz');
} catch (e) { console.log(e.stack); kod = 1; }
t.kapat(); process.exit(kod);
