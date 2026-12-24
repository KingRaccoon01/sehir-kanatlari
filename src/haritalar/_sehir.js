// Ortak şehir motoru: SKV1 verisinden arazi, su, yol, bina, köprü, ağaç, ışık ve trafik kurar. Şehre özgü her şey tanımdadır (paris.js ...).
import { sehirCoz } from '../sehir-veri.js';
import simgeKayitlari from '../../veri/simgeler.json';
import { SAATLER } from '../cekirdek/hava.js';
import { pistGorunumu } from '../cekirdek/pist.js';
import { SehirAlani, KANAL, YARI, KN, ADIM, disSuKur, doldur, rast2, ss } from './_sehir-alan.js';
import { binaMalzemesi } from './_sehir-cephe.js';
import { Yapi, binalariKur, gunesYonu } from './_sehir-yapi.js';
import { zeminDokulari, zeminMalzemesi, araziKur, suKur, rihtimKur, Seritler, uzakKotKur, uzakKur } from './_sehir-zemin.js';
import { Kume, agacDik, agaclariKur, isiklariKur, Trafik, tekneleriKur } from './_sehir-canli.js';
import { kopruKotlari, kopruKur } from './_sehir-kopru.js';
import { disSehirKur } from './_sehir-dis.js';

const ONDE = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], DOLULUK = { motorway: .8, trunk: .75, primary: .62, secondary: .5, tertiary: .34 }, HIZ = { motorway: 22, trunk: 17, primary: 11, secondary: 10, tertiary: 8 };
const ucBoyut = (y, ek) => { const l = []; for (let i = 0; i < y.nokta.length; i += 2) l.push([y.nokta[i], ek, y.nokta[i + 1]]); return l; };
/** Çizgiler araziye otursun diye en çok `adim` metrede bir nokta. */
function sikilastir(p, adim) { const y = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / adim)); for (let k = 1; k <= n; k++) y.push([a[0] + (b[0] - a[0]) * k / n, a[1] === null ? null : a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n]); } return y; }

export const sehirHaritasi = T => ({ id: T.id, ad: T.ad, aciklama: T.aciklama, sira: T.sira, kur: b => sehirKur(b, T) });

async function sehirKur(b, T) {
  const { kok, carpisma, kalite, gece, ilerle, anizotropi } = b, sure = []; let an = performance.now(); const olc = ad => { const t = performance.now(); sure.push([ad, Math.round(t - an)]); an = t; };
  await ilerle(.02, 'Şehir verisi açılıyor'); const v = await sehirCoz(await b.veri(T.veri)); olc('çöz');
  const TEST = globalThis.location?.hash.startsWith('#test'), simge = { ...T.simge, ...(TEST && globalThis.sehirSimge) } /* sehir-test bütün simgeleri modelsiz gizler */, simgeler = simgeKayitlari[T.id], kural = [...(simge.kopruler ?? []), ...(T.kopruler ?? [])], gizli = new Set(simge.gizleBina ?? []); for (const ad of simge.gizle ?? []) { const s = simgeler.find(q => q.ad === ad); if (!s) throw new Error('simgeler.json içinde yok: ' + ad); if (!s.binalar?.length) console.warn(`gizle: ${ad} için genel bina yok, hiçbir şey gizlenmedi${s.tur === 'kopru' ? ' (tabliye için kopruler: [{ ad, gizle: true }])' : ''}`); for (const i of s.binalar ?? []) gizli.add(i); }

  // --- alanlar
  await ilerle(.08, 'Sokaklar çiziliyor'); const alan = new SehirAlani(), S = v.sinir, icte = (x, z, p = 0) => x > S.minX - p && x < S.maxX + p && z > S.minZ - p && z < S.maxZ + p, P = T.pist, pr = P.bas * Math.PI / 180;
  const platform = alan.platform = { x: P.x, z: P.z, y: P.y, s: Math.sin(pr), c: Math.cos(pr), yariBoy: P.uzunluk / 2 + 60, yariEn: P.genislik / 2 + 38, yuzer: P.tur === 'yuzer' };
  const pistUzak = (x, z) => { const dx = x - P.x, dz = z - P.z, a = Math.abs(dx * platform.s - dz * platform.c) - platform.yariBoy, c = Math.abs(dx * platform.c + dz * platform.s) - platform.yariEn; return Math.hypot(Math.max(a, 0), Math.max(c, 0)); };
  const disSu = disSuKur(T.disSu), dis = disSehirKur({ sinir: S, disSu, ...T.dis, yasak: (x, z) => pistUzak(x, z) < 120 || !!T.dis.yasak?.(x, z) }), yollar = v.yollar.concat(dis.yollar), binalar = v.binalar.concat(dis.binalar); olc('dış şehir');
  alan.cokgenler(KANAL.su, v.su); if (T.disSu) alan.islevle(KANAL.su, disSu, (x, z) => !icte(x, z, -24)); olc('su'); await ilerle(.13, 'Parklar çiziliyor');
  alan.cokgenler(KANAL.yesil, v.park); alan.cokgenler(KANAL.yesil, v.orman); alan.cokgenler(KANAL.yesil, dis.parklar); alan.gecici = null; olc('yeşil');
  for (const y of yollar) { if (y.kopru || y.tur === 'demiryolu') continue; const p = y.nokta, k = y.tur === 'pedestrian' ? KANAL.yaya : KANAL.yol; if (P.tur === 'kara' && pistUzak(p[0], p[1]) < 30) continue; for (let i = 2; i < p.length; i += 2) alan.serit(k, p[i - 2], p[i - 1], p[i], p[i + 1], y.genislik / 2); } olc('yol');
  const ormanM = new Uint8Array(2048 * 2048); doldur(v.orman, k => { ormanM[k] = 1; }, 2048, 6); const ormanda = (x, z) => ormanM[Math.min(2047, Math.max(0, Math.floor((z + YARI) / 6))) * 2048 + Math.min(2047, Math.max(0, Math.floor((x + YARI) / 6)))] === 1;
  await ilerle(.2, 'Arazi yükseltiliyor'); const uzakKot = uzakKotKur(v, disSu, { ...T.uzak, deniz: T.deniz ?? 0 }); alan.kotlar(uzakKot, (x, z) => icte(x, z, -10), { denizEsigi: T.denizEsigi ?? 0, rihtim: T.rihtim ?? 1.6 });
  if (P.tur === 'kara') for (let j = 0, k = 0; j < KN; j++) for (let i = 0; i < KN; i++, k++) { const d = pistUzak(i * ADIM - YARI, j * ADIM - YARI); if (d < 260) alan.kara[k] = P.y + (alan.kara[k] - P.y) * ss(d, 48, 260); }
  olc('kot');
  for (let i = 0; i < binalar.length; i++) { const d = binalar[i]; if (d.kaba || d.altYukseklik > 6 || gizli.has(i)) continue; doldur([d.dis, ...d.delikler], k => { alan.bina[k] = 1; }); } alan.yogunlukPisir(); olc('yoğunluk');

  // --- malzemeler
  await ilerle(.3, 'Cepheler boyanıyor'); const D = zeminDokulari(alan, anizotropi), pencere = gece ? 1 : b.saat === 'gunbatimi' ? .45 : 0;
  const malzeme = await binaMalzemesi(T.cepheler, { harita: alan, yogunluk: D.yogun, pencere, kalite, anizotropi, ilerle: o => ilerle(.3 + o * .12, 'Cepheler boyanıyor') }); olc('cephe');

  // --- yapılar
  gunesYonu({ ...SAATLER[b.saat], ...T.isik?.(b.saat) }); const yapi = new Yapi(), isik = new Kume(7, 4096), isikEkle = (x, y, z, renk, yan = 0) => isik.ekle(x, z, x, y, z, ...renk, yan), aksam = b.saat !== 'gunduz', Uz = platform;
  const bina = await binalariKur({ binalar, gizli, yapi, malzeme, carpisma, kara: (x, z) => alan.uzaklik(KANAL.su, x, z) > 1.5 ? alan.suKotu(x, z) + 1 : alan.karaKotu(x, z), uzakKot, secici: T.secici, ilerle: o => ilerle(.42 + o * .26, 'Binalar yükseliyor'), atla: (q, x, z) => pistUzak(x, z) < 34 || !!T.atla?.(q, x, z) }); olc('bina');
  await ilerle(.7, 'Köprüler kuruluyor'); rihtimKur(alan, yapi, malzeme, T.rihtimRenk ?? [176, 170, 156]); olc('rıhtım');
  const seritler = new Seritler(alan), kopruler = kopruKotlari(yollar, alan, kural); kopruKur(kopruler, alan, yapi, malzeme, carpisma, seritler, T.kopruRenk ?? [178, 174, 166]); olc('köprü');
  { // pist platformu: rıhtım gövdesi, kule ve hangar
    const [ex, ez] = [Uz.s, -Uz.c], yer = (i, y) => [P.x + ex * i - ez * y, P.z + ez * i + ex * y]; yapi.H = 100; yapi.yer(P.x, P.z);
    if (P.tur === 'yuzer') { const n = 12; for (let k = 0; k < n; k++) { const [x, z] = yer((k + .5) / n * 2 * Uz.yariBoy - Uz.yariBoy, 0); yapi.yer(x, z).boya(malzeme.no('beton'), [150, 150, 148], 3); yapi.kutu(x, z, ex, ez, 2 * Uz.yariBoy / n, 2 * Uz.yariEn, P.y - 7, P.y, 0, malzeme.no('asfalt')); }
      for (let k = -9; k <= 9; k++) for (const y of [-1, 1]) { const [x, z] = yer(k / 9 * (Uz.yariBoy - 6), y * (Uz.yariEn + .5)); yapi.yer(x, z).boya(malzeme.no('siva'), [38, 40, 42], 3); yapi.kutu(x, z, ex, ez, 5, 1.4, P.y - 4, P.y - .3, 1); } }
    const [kx, kz] = yer(-P.uzunluk * .12, P.genislik / 2 + 31), [hx, hz] = yer(-P.uzunluk * .12 - 60, P.genislik / 2 + 30), aci = Math.atan2(-ez, ex);
    yapi.yer(kx, kz).boya(malzeme.no('siva'), [228, 226, 220], 11); yapi.kutu(kx, kz, ex, ez, 5, 5, P.y, P.y + 13, 0); yapi.boya(malzeme.no('cinko'), [40, 52, 60], 11); yapi.koni(kx, kz, 3.6, 4.6, P.y + 13, P.y + 16.4, 8, 0, true); yapi.boya(malzeme.no('cinko'), [196, 200, 204], 11); yapi.koni(kx, kz, 4.9, 4.9, P.y + 16.4, P.y + 17, 8, 0, true); carpisma.kutu(kx, kz, 8, 8, aci, P.y, P.y + 17, 'Kule');
    yapi.boya(malzeme.no('cinko'), [186, 192, 196], 12); yapi.kutu(hx, hz, ex, ez, 44, 13, P.y, P.y + 7.5, 0); carpisma.kutu(hx, hz, 44, 13, aci, P.y, P.y + 7.5, 'Hangar');
    if (aksam) { isikEkle(kx, P.y + 18.5, kz, [3, .15, .1], 1); for (let k = 1; k <= 14; k++) { const [x, z] = yer(-P.uzunluk / 2 - 60 - k * 28, 0); isikEkle(x, Math.max(alan.zemin(x, z), P.y - 3) + 2, z, [2.4, 2.3, 2]); } } }

  // --- çizgiler, lambalar, trafik
  await ilerle(.76, 'Trafik akıyor'); const derece = new Map(), an2 = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2); for (const y of yollar) if (y.tur !== 'pedestrian' && y.tur !== 'demiryolu') for (let i = 0; i < y.nokta.length; i += 2) { const uc = i === 0 || i === y.nokta.length - 2, a = an2(y.nokta[i], y.nokta[i + 1]); derece.set(a, (derece.get(a) ?? 0) + (uc ? 1 : 2)); }
  const trafik = new Trafik(), kopruYolu = new Map(kopruler.map(k => [k.yol, k.nokta])), LR = T.lambaRenk ?? [1.5, .95, .5];
  for (const y of yollar) {
    const p = y.nokta, onde = ONDE.includes(y.tur), kn = kopruYolu.get(y); if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > YARI - 60 || (y.kopru && !kn)) continue; if (P.tur === 'kara' && pistUzak(p[0], p[1]) < 30) continue;
    if (y.tur === 'demiryolu') { if (!kn) seritler.ekle(sikilastir(ucBoyut(y, null), 12), 5, 2, .10 + (p.length % 7) * .012); continue; }
    if (onde && y.genislik >= 6) { trafik.ekle(kn ?? ucBoyut(y, null), y.genislik, DOLULUK[y.tur] * (T.trafik ?? 1), HIZ[y.tur], y.tur === 'motorway' || y.tur === 'trunk'); }
    if (onde && !kn && y.genislik >= 7) { let l = sikilastir(ucBoyut(y, null), 11); const kes = (l, uc) => { const pay = (derece.get(an2(uc[0], uc[2])) ?? 0) > 2 ? 9 + y.genislik * .4 : 0; let i = 0; while (i < l.length && Math.hypot(l[i][0] - uc[0], l[i][2] - uc[2]) < pay) i++; return [l.slice(i), pay > 0]; }; const bas = l[0], son = l.at(-1); let gb, gs; [l, gb] = kes(l, bas); l.reverse(); [l, gs] = kes(l, son); l.reverse();
      if (l.length > 2) { seritler.ekle(l, y.genislik, y.genislik > 9.5 ? 1 : 0); if (y.genislik < 20) for (const [var_, a, c] of [[gb, l[0], l[1]], [gs, l.at(-1), l.at(-2)]]) if (var_) { const dx = a[0] - c[0], dz = a[2] - c[2], L = Math.hypot(dx, dz) || 1; seritler.ekle([[a[0] + dx / L * .6, null, a[2] + dz / L * .6], [a[0] + dx / L * 3.8, null, a[2] + dz / L * 3.8]], y.genislik - .8, 3); } } }
    if (aksam) { const l = kn ?? ucBoyut(y, null), ara = y.genislik >= 9 ? 30 : 36; let kal = ara * rast2(p[0], p[1]), t = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], c = l[i], dx = c[0] - a[0], dz = c[2] - a[2], L = Math.hypot(dx, dz); for (; kal < L; kal += ara) { t++; for (const yan of y.genislik >= 12 ? [-1, 1] : [t & 1 ? 1 : -1]) { const o = y.genislik / 2 + .8, x = a[0] + dx / L * kal - dz / L * o * yan, z = a[2] + dz / L * kal + dx / L * o * yan; if (!kn && alan.uzaklik(KANAL.yol, x, z) > 1) continue; const g = onde ? 1 : .62, w = .82 + rast2(x, z) * .4; isikEkle(x, (kn ? a[1] + (c[1] - a[1]) * kal / L : alan.karaKotu(x, z)) + 7.6, z, [LR[0] * g * w, LR[1] * g * w, LR[2] * g * w]); if (Math.abs(x) < YARI && Math.abs(z) < YARI) alan.lambaIsigi(x, z, kn ? .35 : g, onde ? 19 : 15); } } kal -= L; } }
  }
  if (aksam) { for (let i = 0; i < binalar.length; i++) if (!bina.yok[i] && binalar[i].yukseklik > 105) isikEkle(bina.mx[i], bina.tavan[i] + 3, bina.mz[i], [2.6, .10, .06], 1 + rast2(i, 3)); D.yogun.needsUpdate = true; } olc('trafik');

  // --- özel simge yapılar (yapi ve ışık kümesi kapanmadan)
  const ek = await simge.kur({ kok, carpisma, gece, saat: b.saat, kalite, cizer: b.cizer, anizotropi, yapi, malzeme, isik: isikEkle, zemin: alan.zemin, su: alan.suMu, karaKotu: alan.karaKotu, suKotu: alan.suKotu, simge: ad => simgeler.find(q => q.ad === ad), bina: i => ({ ...binalar[i], taban: bina.taban[i], tavan: bina.tavan[i] }), kopru: desen => kopruler.filter(k => desen.test(k.ad ?? '')) }) ?? {};

  await ilerle(.82, 'Ağaçlar dikiliyor'); const agac = agaclariKur(agacDik(alan, ormanda, yollar, T.agac, Math.max(.25, kalite.detay))); olc('ağaç');
  await ilerle(.88, 'Zemin döşeniyor'); const arazi = araziKur(alan, zeminMalzemesi(D, T.palet, kalite.golgeUzak)), su = suKur(alan, D, { renk: T.suRenk, dalga: T.dalga ?? .6 }), cizgi = seritler.bitir(D), _o1 = olc('arazi+su'), uzak = uzakKur(disSu, uzakKot, D, T.palet, T.suRenk, { catiRenk: 0x8a7f74, ...T.uzakGoruntu }), _o2 = olc('çizgi+uzak'), ag = yapi.bitir(malzeme.malzeme), _o3 = olc('yapı ağı'), arac = trafik.bitir(alan, aksam, { taksi: 'vec3(.75, .55, .03)', taksiPayi: 0, otobus: 'vec3(.12, .3, .22)', otobusPayi: .03, otobusBoy: 1.9, ...T.arac }), tekne = tekneleriKur(T.tekneler ?? [], alan);
  kok.add(uzak, arazi, su, ag, cizgi, agac, arac, tekne.kok, pistGorunumu(P, gece, anizotropi)); const isiklar = aksam ? isiklariKur(isik) : null; if (isiklar) kok.add(isiklar);
  for (const g of [uzak, arazi, su, ag, cizgi, agac, arac, isiklar]) if (g) { g.updateMatrixWorld(true); g.updateMatrixWorld = () => {}; } olc('ağlar'); // ~2500 ağ yerinden oynamaz: matrisleri her karede gezilmesin

  // --- uzaklığa göre ayrıntı
  const det = .45 + .55 * kalite.detay, kutuUzak = (k, c) => { const q = k.geometry.boundingBox, s = k.scale.x, dx = Math.max(q.min.x * s + k.position.x - c.x, 0, c.x - q.max.x * s - k.position.x), dz = Math.max(q.min.z * s + k.position.z - c.z, 0, c.z - q.max.z * s - k.position.z), dy = Math.max(0, c.y - q.max.y * s); return Math.hypot(dx, dy, dz); }, kareUzak = (x, z, yari, c, y = 0) => Math.hypot(Math.max(0, Math.abs(c.x - x) - yari), Math.max(0, Math.abs(c.z - z) - yari), Math.max(0, c.y - y));
  const ayrinti = c => {
    for (const { alt, buyuk } of ag.userData.gruplar) { let uzakMi = !!buyuk; for (const k of alt) { const d = kutuUzak(k, c), u = k.userData; u.kademe = d < 950 * det ? 'tum' : d < 2100 * det ? 'yakin' : 'uzak'; k.geometry.setDrawRange(...u[u.kademe]); if (u.kademe !== 'uzak') uzakMi = false; } if (buyuk) { buyuk.visible = uzakMi; for (const k of alt) k.visible = !uzakMi; } }
    for (const t of agac.userData.gruplar ?? []) {
      const uzaklik = q => kareUzak(q.x, q.z, q.yari, c, q.y + 15), sec = (q, s) => q.grup.forEach((o, i) => { o.visible = i === s; }), d = uzaklik(t), s = d < 550 * det ? 1 : d < 1700 * det ? 2 : d < 6000 * det ? 3 : 4; sec(t, s); if (s === 3) t.grup[3].geometry.instanceCount = Math.ceil(t.n * (1 - .6 * ss(d, 1700 * det, 5000 * det)));
      for (const q of t.ceyrek) { const e = s === 1 ? uzaklik(q) : 0; sec(q, s !== 1 ? 4 : e < 130 * det ? 0 : e < 550 * det ? 1 : 2); }
    }
    for (const k of cizgi.children) k.visible = kareUzak(k.position.x, k.position.z, 1100, c) < 1500 * det;
    for (const k of arac.userData.govde) k.visible = kareUzak(k.position.x, k.position.z, 512, c) < 1000 * det; for (const k of arac.userData.isik) k.visible = kareUzak(k.position.x, k.position.z, 1536, c) < 9000 * det;
  };
  if (TEST) globalThis.sehirOlcum = { sure, bina: binalar.length, kopruler, alan, ag, agac, cizgi, arac, uzak, arazi, isiklar, simgeler, gizli, veri: v, taban: bina.taban, tavan: bina.tavan };
  let zaman = 0; ayrinti({ x: T.baslangiclar[0].x, y: 300, z: T.baslangiclar[0].z });
  return {
    zemin: alan.zemin, su: alan.suMu, sinir: T.sinir ?? 5300, yerRengi: T.yerRengi ?? 0x6b665e, ruzgar: T.ruzgar, pistler: [{ id: 'ana', ...P }], halkalar: T.halkalar,
    baslangiclar: [...T.baslangiclar, { id: 'pist', ad: 'Pist başı', x: P.x - Uz.s * (P.uzunluk / 2 - 40), z: P.z + Uz.c * (P.uzunluk / 2 - 40), bas: P.bas, hiz: 0 }],
    isik: saat => ({ gorus: saat === 'gunduz' ? 70000 : saat === 'gunbatimi' ? 42000 : 48000, ...T.isik?.(saat) }),
    engel: (x, y, z, r) => tekne.engel(x, y, z, r) ?? ek.engel?.(x, y, z, r) ?? null,
    kare(dt, oyun) { zaman += dt; arac.userData.saat.value = zaman; tekne.kare(zaman); ayrinti(oyun.kamera.nesne.position); ek.kare?.(dt, oyun); },
    birak() { malzeme.birak(); for (const d of Object.values(D)) d.dispose(); uzak.userData.doku.dispose(); arac.userData.doku.dispose(); ek.birak?.(); },
  };
}
