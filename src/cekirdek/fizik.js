// Uçuş fiziği: saf JS, DOM ve three.js yok; Node'da doğrudan çalışır.
// Gövde eksenleri: +X sol, +Y yukarı, +Z ileri. Açısal hız w = [burun aşağı, sola sapma, sağa yatış] (rad/sn).
// Dünya: x doğu, y yukarı, z güney. Pusula yönü derece: 0 kuzey (-z), 90 doğu (+x).
export const ADIM = 1 / 120;
const G = 9.81, DER = Math.PI / 180;
const sinirla = (deger, alt, ust) => deger < alt ? alt : deger > ust ? ust : deger;
const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const birim = a => { const u = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / u, a[1] / u, a[2] / u]; };
export const havaYogunlugu = y => 1.225 * Math.exp(-Math.max(y, 0) / 9000);

/** Kuaterniyondan gövde eksenlerinin dünya karşılıkları. */
export function eksenler([x, y, z, w]) {
  return {
    sol: [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
    ust: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
    ileri: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
  };
}
/** Pusula yönü ve burun açısı (derece) -> kuaterniyon. */
export function yonelim(bas, yunus = 0) {
  const a = (180 - bas) * DER / 2, b = -yunus * DER / 2, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return [ca * sb, sa * cb, -sa * sb, ca * cb];
}

function kaldirma(param, alfa, flap) { // [CL, tutunma kaybı oranı 0..1]
  const s = param.stallAci * DER, kayip = 1 / (1 + Math.exp((s - alfa) / .028)) + 1 / (1 + Math.exp((s + alfa) / .028));
  return [(1 - kayip) * (param.cl0 + param.flap.cl * flap + param.clEgim * alfa) + kayip * 1.05 * Math.sin(2 * alfa), kayip];
}
/** Düz uçuşta tutunma kaybı hızı (m/sn). */
export function stallHizi(param, flap = 0, y = 0) {
  const clMax = .93 * (param.cl0 + param.flap.cl * flap + param.clEgim * (param.stallAci - 1.5) * DER);
  return Math.sqrt(2 * param.kutle * G / (havaYogunlugu(y) * param.kanatAlani * clMax));
}

/**
 * Yeni uçuş durumu. baslangic: { x, z, bas, hiz, y?, yunus?, gaz? }. y verilmezse yerde (tekerlek üstünde) başlar.
 */
export function yeniDurum(param, baslangic, ortam) {
  const { x, z, bas = 0, hiz = 0, y, yunus = 0 } = baslangic, yerde = y === undefined;
  const altTeker = Math.min(...param.takim.tekerlekler.map(t => t.y));
  const d = {
    p: [x, yerde ? ortam.zemin(x, z) - altTeker : y, z], v: [0, 0, 0], q: yonelim(bas, yunus), w: [0, 0, 0],
    gaz: 0, devir: 0, flap: 0, takim: yerde || !param.takim.toplanir ? 1 : 0, zaman: 0,
    yerde, havada: yerde ? 0 : 1, pistte: false, stall: false, kayip: 0, trim: 0, trimHiz: Math.max(hiz, 1.2 * stallHizi(param)), hedefEgim: 0, fren: 0, yerYonu: null,
    alfa: 0, beta: 0, hiz, yerHizi: hiz, dikeyHiz: 0, yon: bas, yunus, yatis: 0, irtifa: 0, yukseklik: 0, g: 1, sarsinti: 0,
    kaza: null, olaylar: [], kumanda: { yunus: 0, yatis: 0, sapma: 0 },
  };
  if (yerde) { // yaylar otursun
    const bos = { yunus: 0, yatis: 0, sapma: 0, gaz: 0, fren: 1, flap: 0, takim: true, yardim: true }, durgun = { ...ortam, ruzgar: { x: 0, z: 0 }, turbulans: 0 };
    for (let i = 0; i < 360; i++) adim(d, param, bos, durgun);
    d.zaman = 0; d.v = [0, 0, 0]; d.w = [0, 0, 0]; d.havada = 0; d.yerde = true; d.olaylar.length = 0;
  }
  const yon = eksenler(d.q).ileri; d.v = yon.map(e => e * hiz);
  d.gaz = d.devir = baslangic.gaz ?? (yerde ? 0 : .7);
  return d;
}

/** Yardımcı sabitleme: çubuk -> istenen yatış ve tırmanış açısı -> kumanda yüzeyleri. */
function yardimci(d, param, girdi, hava, dt) {
  const { V, q, vs, egim, yatis } = hava, S = param.kanatAlani, agirlik = param.kutle * G, pay = V / vs;
  // tırmanış açısı: çubuk değiştirir, bırakınca küçük açılar korunur, büyükler yumuşakça yataya döner
  d.hedefEgim += girdi.yunus * param.yardim.egimHizi * DER * dt;
  if (Math.abs(girdi.yunus) < .02) { const a = Math.abs(d.hedefEgim); d.hedefEgim = a < 1 * DER ? 0 : a > 5 * DER ? d.hedefEgim * (1 - dt * .45) : d.hedefEgim; }
  d.hedefEgim = sinirla(d.hedefEgim, -param.yardim.dalis * DER, param.yardim.tirmanis * DER);
  if (!d.yerde) d.hedefEgim = sinirla(d.hedefEgim, egim - 9 * DER, egim + 9 * DER); // gerçek açıdan kopup birikmesin
  let hedef = Math.min(d.hedefEgim, (pay - 1.15) * 40 * DER);
  const alcak = Math.max(0, d.yukseklik - hava.durus);
  if (alcak < 14 && d.takim > .9 && V < 2.2 * vs) hedef = Math.max(hedef, -Math.atan((.7 + .32 * alcak) / V)); // iniş yumuşatma
  // yatış
  let enCok = Math.min(param.yardim.yatis * DER, Math.acos(1 / Math.max(1.0001, .8 * pay * pay)));
  if (alcak < 5) enCok = Math.min(enCok, 10 * DER);
  const hedefYatis = d.yerde ? 0 : sinirla(girdi.yatis + girdi.sapma * .5, -1, 1) * enCok, oran = hava.s * param.yatisHizi;
  const kanatcik = sinirla((hedefYatis - yatis) * 1.8 / Math.max(oran, .2) - d.w[2] * .25 / Math.max(oran, .2), -1, 1);
  // yunuslama: istenen yük katsayısından hücum açısı
  let irtifaDumeni = girdi.yunus * .8;
  if (!d.yerde) {
    const donusPayi = Math.max(.35, Math.cos(yatis)), n = sinirla((Math.cos(egim) + V * (hedef - egim) * 1.1 / G) / donusPayi, -.6, param.gSiniri);
    const cl = n * agirlik / Math.max(q * S, 1), a = sinirla((cl - param.cl0 - param.flap.cl * d.flap) / param.clEgim, -8 * DER, (param.stallAci - 4) * DER);
    const beklenen = G / Math.max(V, 10) * (n - Math.cos(egim) * Math.cos(yatis));
    // ters dinamik: istenen açısal ivmeyi veren dümen, düşük hızda da aynı tepkiyi sağlar
    const s2 = Math.max(hava.s ** 2, .05), ivme = 9 * (a - d.alfa) + 4.6 * (beklenen + d.w[0]);
    irtifaDumeni = (ivme + s2 * param.yunusSertligi * (d.alfa - d.trim) - hava.s * d.w[0] / param.yunusSuresi) * param.yunusSuresi / (s2 * param.yunusHizi);
  } else { d.hedefEgim = girdi.yunus > .1 ? 7 * DER : 0; irtifaDumeni = girdi.yunus > 0 ? sinirla((9 * DER * girdi.yunus - d.alfa) * 9 + d.w[0] * .5, 0, 1) : girdi.yunus; }
  let sapma = girdi.sapma * .5;
  if (d.yerde) { // yerde: çubuk da direksiyon; dokunulmazsa rüzgâra karşı yönü korur
    sapma = girdi.sapma + girdi.yatis;
    if (Math.abs(sapma) > .02 || d.yerYonu === null) d.yerYonu = d.yon; else sapma = (((d.yerYonu - d.yon + 540) % 360) - 180) * .15 + d.w[1] * 1.2;
  } else d.yerYonu = null;
  return { yunus: sinirla(irtifaDumeni, -1, 1), yatis: kanatcik, sapma: sinirla(sapma, -1, 1) };
}

/**
 * Tek sabit adım (ADIM). d yerinde değişir; olaylar d.olaylar'a eklenir.
 * girdi: { yunus, yatis, sapma (-1..1; + burun yukarı / sağ / sağ), gaz 0..1, fren 0..1, flap 0..1, takim: bool, yardim: bool }
 * ortam: { zemin(x,z), su(x,z), pistte(x,z), engel(x,y,z,r) -> null|ad, ruzgar:{x,z}, turbulans 0..1 }
 */
export function adim(d, param, girdi, ortam, dt = ADIM) {
  if (d.kaza) return;
  d.zaman += dt; const t = d.zaman, m = param.kutle, { sol, ust, ileri } = eksenler(d.q);
  // motor, flap, takım
  d.gaz = girdi.gaz; d.devir += (d.gaz - d.devir) * Math.min(1, dt / param.itki.tepki);
  d.flap += sinirla(girdi.flap - d.flap, -dt / param.flap.sure, dt / param.flap.sure);
  d.fren = girdi.fren;
  // rüzgâr ve türbülans
  const zemin = ortam.zemin(d.p[0], d.p[2]); d.yukseklik = d.p[1] - zemin;
  const yere = sinirla(d.yukseklik / 60, 0, 1), turb = ortam.turbulans * yere;
  const ruzgar = [
    ortam.ruzgar.x * (.45 + .55 * yere) + turb * 1.3 * (Math.sin(t * .83 + d.p[2] * .011) + .6 * Math.sin(t * 2.1 + 1.7)),
    turb * 1.1 * (Math.sin(t * 1.13 + d.p[0] * .009) * .8 + .5 * Math.sin(t * 2.7 + .4) + .3 * Math.sin(t * 5.3)),
    ortam.ruzgar.z * (.45 + .55 * yere) + turb * 1.3 * (Math.sin(t * .71 + 2.4 + d.p[0] * .012) + .6 * Math.sin(t * 1.9 + .3))];
  const hava = [d.v[0] - ruzgar[0], d.v[1] - ruzgar[1], d.v[2] - ruzgar[2]], V = Math.hypot(...hava), yonH = birim(hava);
  const vSol = nokta(hava, sol), vUst = nokta(hava, ust), vIleri = nokta(hava, ileri);
  d.alfa = V > 3 ? Math.atan2(-vUst, vIleri) : 0; d.beta = V > 3 ? Math.asin(sinirla(vSol / V, -1, 1)) : 0;
  const rho = havaYogunlugu(d.p[1]), q = .5 * rho * V * V, s = Math.min(V / param.kumandaHizi, 1.7), s2 = s * s;
  const vs = stallHizi(param, d.flap, d.p[1]), yatis = Math.atan2(sol[1], ust[1]), vYatay = Math.hypot(d.v[0], d.v[2]);
  const durus = -Math.min(...param.takim.tekerlekler.map(w => w.y));
  if (param.takim.toplanir) {
    const alcak = d.yukseklik - durus, ac = girdi.yardim ? (d.yerde || (alcak < 160 && V < 1.9 * vs) || (d.takim > .5 && alcak < 40)) : girdi.takim || d.yerde;
    d.takim = sinirla(d.takim + (ac ? dt : -dt) / param.takim.sure, 0, 1);
  }
  // aerodinamik kuvvetler
  const [CL, kayip] = kaldirma(param, d.alfa, d.flap), AR = param.aciklik ** 2 / param.kanatAlani;
  const yh = 16 * Math.max(d.yukseklik, .5) / param.aciklik, yerEtkisi = yh * yh / (1 + yh * yh);
  const CD = param.cd0 + param.flap.cd * d.flap + param.takim.cd * d.takim * (param.takim.toplanir ? 1 : 0) + param.havaFreni * d.fren * (d.yerde ? 2 : 1)
    + CL * CL / (Math.PI * param.oswald * AR) * yerEtkisi + kayip * 1.6 * Math.sin(d.alfa) ** 2 + .6 * d.beta * d.beta;
  const enL = 1.2 * param.gSiniri * m * G, L = sinirla(q * param.kanatAlani * CL * (1 + .08 * (1 - yerEtkisi)), -enL, enL), D = q * param.kanatAlani * CD, Y = -q * param.kanatAlani * .9 * d.beta;
  const kYon = birim(capraz(yonH, sol)), itki = (param.itki.tur === 'jet' ? param.itki.statik : Math.min(param.itki.statik, param.itki.guc * .8 / Math.max(V, 1))) * d.devir * rho / 1.225;
  const F = [0, 1, 2].map(i => kYon[i] * L - yonH[i] * D + sol[i] * Y + ileri[i] * itki); F[1] -= m * G;
  // kumandalar
  // trim, yavaşça izlenen bir hızda 1 g verir: hızlanan uçak burnunu kaldırır, yavaşlayan indirir (dalıştan kendiliğinden çıkar)
  d.trimHiz += (sinirla(V, 1.2 * vs, 1.6 * param.seyirHizi) - d.trimHiz) * Math.min(1, dt / 12);
  const alfa1g = (2 * m * G / (rho * d.trimHiz ** 2 * param.kanatAlani) - param.cl0 - param.flap.cl * d.flap) / param.clEgim;
  d.trim += (sinirla(alfa1g, -4 * DER, (param.stallAci - 6) * DER) - d.trim) * Math.min(1, dt / 1.2);
  const egim = Math.asin(sinirla(d.v[1] / Math.max(Math.hypot(...d.v), 1), -1, 1));
  let k = { yunus: girdi.yunus, yatis: girdi.yatis, sapma: girdi.sapma };
  if (girdi.yardim) k = yardimci(d, param, girdi, { V, q, vs, egim, yatis, s, durus }, dt);
  else {
    d.hedefEgim = egim; d.yerYonu = null; // yük sınırı: yüksek hızda çubuk kanadı koparacak açıya götürmesin
    const aSinir = (param.gSiniri * m * G / Math.max(q * param.kanatAlani, 1) - param.cl0) / param.clEgim;
    k.yunus = Math.min(k.yunus, Math.max(.05, (param.yunusSertligi * (aSinir - d.trim) * param.yunusSuresi) / param.yunusHizi));
  }
  d.kumanda = k;
  // açısal ivmeler: sönüm s ile, kumanda ve kararlılık s² ile ölçeklenir
  const sallan = kayip * s2 * (Math.sin(t * 1.7) * 1.6 + Math.sign(d.w[2] + d.beta + .01) * 1.1);
  const M = [
    -(s2 * param.yunusHizi * k.yunus / param.yunusSuresi - s2 * param.yunusSertligi * (d.alfa - d.trim) - kayip * s2 * 1.5) - s * d.w[0] / param.yunusSuresi,
    -s2 * param.sapmaHizi * k.sapma / .5 + s2 * 5 * d.beta - s * d.w[1] / .5,
    s2 * param.yatisHizi * k.yatis * (1 - .65 * kayip) / param.yatisSuresi + s2 * 1.4 * d.beta - s * d.w[2] / param.yatisSuresi + sallan];
  if (turb) { M[0] += turb * s * .25 * Math.sin(t * 3.1 + 1); M[2] += turb * s * .5 * Math.sin(t * 2.3) * Math.sin(t * .9 + 2); }

  // yer teması
  const ata = param.uzunluk * .22, atz = param.aciklik * .18, I = [m * ata * ata, m * (ata * ata + atz * atz), m * atz * atz];
  let temas = false, enSert = 0; const pistte = ortam.pistte(d.p[0], d.p[2]);
  const carp = neden => { d.kaza = { neden, hiz: Math.hypot(...d.v), dikeyHiz: d.v[1] }; d.olaylar.push({ tur: 'kaza', ...d.kaza }); };
  if (d.yukseklik < param.aciklik + 6) {
    const e = 1.5, n = birim([ortam.zemin(d.p[0] - e, d.p[2]) - ortam.zemin(d.p[0] + e, d.p[2]), 2 * e, ortam.zemin(d.p[0], d.p[2] - e) - ortam.zemin(d.p[0], d.p[2] + e)]);
    const dokun = (yer, sertlik, sonum, teker) => {
      const r = [0, 1, 2].map(i => sol[i] * yer.x + ust[i] * yer.y + ileri[i] * yer.z), X = d.p[0] + r[0], Z = d.p[2] + r[2];
      const dal = (ortam.zemin(X, Z) - d.p[1] - r[1]) * n[1]; if (dal <= 0) return;
      if (ortam.su(X, Z)) return carp('su');
      const wD = [0, 1, 2].map(i => sol[i] * d.w[0] + ust[i] * d.w[1] + ileri[i] * d.w[2]), don = capraz(wD, r), vN = d.v.map((c, i) => c + don[i]), batma = -nokta(vN, n);
      if (teker) { temas = true; enSert = Math.max(enSert, batma); }
      else if (batma > 3 || (!yer.dayanikli && Math.hypot(...d.v) > 16)) return carp(batma > 3 ? 'sert' : 'govde');
      const N = Math.max(0, sertlik * dal + sonum * batma), f = n.map(c => c * N);
      let on = ileri; if (yer.dumen) { const a = -sinirla(k.sapma, -1, 1) * yer.dumen * .5 / (1 + vYatay / 7); /* kuyruk tekeri: dumen -1 */ on = ileri.map((c, i) => c * Math.cos(a) + sol[i] * Math.sin(a)); }
      const boy = birim(on.map((c, i) => c - n[i] * nokta(on, n))), yan = capraz(n, boy), vB = nokta(vN, boy), vY = nokta(vN, yan);
      const muB = teker ? (pistte ? .02 : .055) + (yer.fren ? .45 * d.fren : 0) : .5, muY = teker ? .85 : .5;
      const fB = -N * muB * sinirla(vB / .4, -1, 1), fY = -N * muY * sinirla(vY / 1.2, -1, 1);
      for (let i = 0; i < 3; i++) { f[i] += boy[i] * fB + yan[i] * fY; F[i] += f[i]; }
      const tork = capraz(r, f); M[0] += nokta(tork, sol) / I[0]; M[1] += nokta(tork, ust) / I[1]; M[2] += nokta(tork, ileri) / I[2];
    };
    const K = m * 130 / param.takim.tekerlekler.length, C = m * 14 / param.takim.tekerlekler.length;
    if (d.takim > .95) for (const w of param.takim.tekerlekler) dokun(w, K, C, true);
    for (const g of param.govdeNoktalari) if (!d.kaza) dokun(g, m * 90, m * 8, false);
  }
  if (!d.kaza) for (const g of param.govdeNoktalari) {
    const ad = ortam.engel(d.p[0] + sol[0] * g.x + ust[0] * g.y + ileri[0] * g.z, d.p[1] + sol[1] * g.x + ust[1] * g.y + ileri[1] * g.z, d.p[2] + sol[2] * g.x + ust[2] * g.y + ileri[2] * g.z, .4);
    if (ad) { carp('engel'); d.kaza.ad = d.olaylar.at(-1).ad = ad; break; }
  }
  if (temas && !d.yerde && d.havada > .6) {
    d.olaylar.push({ tur: 'temas', dikeyHiz: enSert, hiz: vYatay, yatis: yatis / DER, pistte });
    if (!d.kaza && enSert > param.takim.dayanim * (girdi.yardim ? 1.4 : 1)) carp('sert');
  }
  if (temas) { d.havada = 0; d.yerde = true; }
  else { d.havada += dt; if (d.yerde && d.havada > .6) { d.yerde = false; d.olaylar.push({ tur: 'kalkis', hiz: V, pistte }); } }
  if (d.kaza) return;
  d.g = nokta([F[0], F[1] + m * G, F[2]], ust) / (m * G); // yer tepkisi dahil: dururken 1

  // tümlev (yarı örtük Euler)
  for (let i = 0; i < 3; i++) { d.v[i] += F[i] / m * dt; d.p[i] += d.v[i] * dt; d.w[i] = sinirla(d.w[i] + M[i] * dt, -6, 6); }
  const [x, y, z, w] = d.q, [a, b, c] = d.w.map(o => o * dt / 2);
  const yeni = [x + w * a + y * c - z * b, y + w * b + z * a - x * c, z + w * c + x * b - y * a, w - x * a - y * b - z * c], u = Math.hypot(...yeni); d.q = yeni.map(o => o / u);

  // göstergeler
  if (!d.stall && kayip > .5 && !d.yerde && V > 8) { d.stall = true; d.olaylar.push({ tur: 'stall' }); } else if (d.stall && (kayip < .15 || d.yerde)) d.stall = false;
  d.kayip = kayip; d.pistte = pistte; d.hiz = V; d.yerHizi = vYatay; d.dikeyHiz = d.v[1]; d.irtifa = d.p[1];
  d.yon = (Math.atan2(ileri[0], -ileri[2]) / DER + 360) % 360; d.yunus = Math.asin(sinirla(ileri[1], -1, 1)) / DER; d.yatis = yatis / DER;
  d.sarsinti = sinirla(kayip * 1.2 + (temas ? vYatay / 90 * (pistte ? .35 : 1) : 0) + turb * .12, 0, 1.5);
}
