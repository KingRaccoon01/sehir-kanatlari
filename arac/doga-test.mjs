// Doğa haritaları denetimi: node arac/doga-test.mjs [sayfa.html]
// zemin sonlu, pist düz, yaklaşma hattı açık, halka yolu engelsiz, dönüş yarıçapı jete uygun, başlangıçlar boşta.
import path from 'node:path'; import { tarayiciAc } from './test.mjs';
const t = await tarayiciAc(process.argv[2] ? { sayfa: path.resolve(process.argv[2]) } : {});
function denetle() { // sayfanın içinde çalışır
  const D = oyun.dunya, E = oyun.ortam.engel, sonuc = [], hata = (ad, iyi, not = '') => sonuc.push({ ad, iyi, not }), rad = Math.PI / 180;
  let kotu = 0; for (let x = -D.sinir - 900; x <= D.sinir + 900; x += 37) for (let z = -D.sinir - 900; z <= D.sinir + 900; z += 41) if (!Number.isFinite(D.zemin(x, z))) kotu++;
  hata('zemin her yerde sonlu', !kotu, kotu);
  for (const P of D.pistler) {
    const s = Math.sin(P.bas * rad), c = -Math.cos(P.bas * rad), nokta = (i, y) => [P.x + s * i - c * y, P.z + c * i + s * y];
    let sapma = 0, engelli = 0; for (let i = -P.uzunluk / 2; i <= P.uzunluk / 2; i += 10) for (let y = -P.genislik / 2; y <= P.genislik / 2; y += 7) { const [x, z] = nokta(i, y); sapma = Math.max(sapma, Math.abs(D.zemin(x, z) - P.y)); if (E(x, P.y + 4, z, 8)) engelli++; }
    hata('pist düz ' + P.id, sapma < .05, sapma.toFixed(3)); hata('pist boş ' + P.id, !engelli, engelli);
    // iniş görevi: 4 derece süzülüş, temas noktası pist başından 320 m içeride; en hızlı uçak 160 m/s * 32 sn
    let enDar = 1e9, carpan = null; const hedef = -P.uzunluk / 2 + 320;
    for (let u = 100; u <= 5400; u += 20) for (const y of [-40, 0, 40]) { const [x, z] = nokta(hedef - u, y), yuk = P.y + u * Math.tan(4 * rad); enDar = Math.min(enDar, yuk - D.zemin(x, z) - Math.min(12, u * .03)); carpan ||= E(x, yuk, z, 12); }
    hata('yaklaşma arazisi açık', enDar > 0, 'en dar pay ' + enDar.toFixed(1) + ' m'); hata('yaklaşma engelsiz', !carpan, carpan ?? '');
  }
  for (const b of D.baslangiclar) { const yer = b.y === undefined, y = yer ? D.zemin(b.x, b.z) + 3 : b.y; let c = E(b.x, y, b.z, 8); if (!yer) for (let u = 0; u < 700; u += 10) { const x = b.x + Math.sin(b.bas * rad) * u, z = b.z - Math.cos(b.bas * rad) * u; c ||= E(x, y, z, 12) ?? (D.zemin(x, z) > y - 25 ? 'arazi' : null); } hata('başlangıç boş ' + b.id, !c, c ?? ''); }
  const H = D.halkalar, n = H.length; hata('halka sayısı 10-16', n >= 10 && n <= 16, n);
  let enYakin = 1e9, carpan = null, enKisa = 1e9, enYaricap = 1e9, enDik = 0, disari = 0;
  for (let i = 0; i < n; i++) {
    const b = H[i], c = H[(i + 1) % n], L = Math.hypot(c.x - b.x, c.z - b.z);
    enKisa = Math.min(enKisa, L); if (Math.max(Math.abs(b.x), Math.abs(b.z)) > D.sinir) disari++;
    // halkaların yönüne uyan Hermite eğrisi: uçağın gerçekten uçacağı yol; dikeyde halkadan yatay geçilir
    const yon = (h, e) => e === 'x' ? Math.sin(h.bas * rad) * L : e === 'z' ? -Math.cos(h.bas * rad) * L : 0;
    const konum = (e, k) => (2 * k ** 3 - 3 * k * k + 1) * b[e] + (k ** 3 - 2 * k * k + k) * yon(b, e) + (3 * k * k - 2 * k ** 3) * c[e] + (k ** 3 - k * k) * yon(c, e);
    const hiz = (e, k) => (6 * k * k - 6 * k) * (b[e] - c[e]) + (3 * k * k - 4 * k + 1) * yon(b, e) + (3 * k * k - 2 * k) * yon(c, e), ivme = (e, k) => (12 * k - 6) * (b[e] - c[e]) + (6 * k - 4) * yon(b, e) + (6 * k - 2) * yon(c, e);
    for (let k = 0; k <= 1; k += 8 / L) {
      const vx = hiz('x', k), vz = hiz('z', k), v = Math.hypot(vx, vz); enYaricap = Math.min(enYaricap, v ** 3 / Math.abs(vx * ivme('z', k) - vz * ivme('x', k))); enDik = Math.max(enDik, Math.abs(hiz('y', k)) / v);
      for (const düz of [1, 0]) { const al = e => düz ? b[e] + (c[e] - b[e]) * k : konum(e, k), x = al('x'), y = al('y'), z = al('z'); enYakin = Math.min(enYakin, y - D.zemin(x, z)); carpan ||= E(x, y, z, 20); }
    }
    for (let k = 0; k < 24; k++) { const q = k / 24 * 2 * Math.PI, x = b.x + Math.cos(b.bas * rad) * Math.cos(q) * b.r, z = b.z + Math.sin(b.bas * rad) * Math.cos(q) * b.r, y = b.y + Math.sin(q) * b.r; if (E(x, y, z, 3) || D.zemin(x, z) > y - 3) carpan ||= 'halka ' + (i + 1); }
  }
  hata('halka yolu arazinin üstünde', enYakin > 40, 'en az ' + enYakin.toFixed(0) + ' m'); hata('halka yolu engelsiz', !carpan, carpan ?? ''); hata('halkalar arası uzun', enKisa > 1200, enKisa.toFixed(0) + ' m');
  // 200 m/sn'de 62 derece yatış ~2170 m yarıçap; %20 pay
  hata('dönüş yarıçapı jete uygun', enYaricap > 2600, enYaricap.toFixed(0) + ' m'); hata('dikey eğim makul', enDik < .13, (enDik * 100).toFixed(1) + '%'); hata('halkalar sınır içinde', !disari, disari);
  return sonuc;
}
// Uçhisar Kalesi: çizilen ağa yatay ışın atılır; ilk değdiği yer (1 m payla) katı, 3 m önü boş olmalı
function kaleDenetle() {
  const E = oyun.ortam.engel, zemin = oyun.dunya.zemin; let ag = null; oyun.sahne.traverse(m => { if (m.isInstancedMesh && m.geometry.attributes.position.count > 1e5) ag = m; });
  const P = ag.geometry.attributes.position.array, renk = ag.geometry.attributes.color.array, cx = -4301, cz = 1132, y0 = zemin(cx, cz); let isin = 0, duvar = 0, delik = 0;
  for (let a = 0; a < 24; a++) for (const yan of [-60, -30, 0, 30, 60]) for (let y = y0 + 4; y < y0 + 125; y += 11) {
    const dx = -Math.sin(a / 24 * 6.28319), dz = Math.cos(a / 24 * 6.28319), ox = cx - dx * 300 - dz * yan, oz = cz - dz * 300 + dx * yan; let t = 1e9, dik = 0;
    for (let i = 0; i < P.length; i += 9) { // yön yatay: üçgeni ışına dik düzleme izdüşür, köken içinde mi bak; pencere ve bayrak (koyu yeşil kanal) kaya değil
      if (renk[i + 1] < .05) continue;
      const ya = P[i + 1] - y, yb = P[i + 4] - y, yc = P[i + 7] - y; if ((ya > 0 && yb > 0 && yc > 0) || (ya < 0 && yb < 0 && yc < 0)) continue;
      const ua = (P[i] - ox) * dz - (P[i + 2] - oz) * dx, ub = (P[i + 3] - ox) * dz - (P[i + 5] - oz) * dx, uc = (P[i + 6] - ox) * dz - (P[i + 8] - oz) * dx, A = ub * yc - uc * yb, B = uc * ya - ua * yc, C = ua * yb - ub * ya, T = A + B + C;
      if (!T || !((A >= 0 && B >= 0 && C >= 0) || (A <= 0 && B <= 0 && C <= 0))) continue;
      const g = k => (P[i + k] - ox) * dx + (P[i + k + 2] - oz) * dz, u = (A * g(0) + B * g(3) + C * g(6)) / T; if (u >= t) continue; t = u;
      const e = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], f = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; dik = Math.abs(n[0] * dx + n[2] * dz) / Math.hypot(...n);
    }
    const yer = u => [ox + dx * u, y, oz + dz * u]; if (t > 1e8 || dik < .5 || zemin(yer(t)[0], yer(t)[2]) > y) continue;
    isin++; if (E(...yer(t - 3), 0) === 'Uçhisar Kalesi') duvar++; if (!E(...yer(t + .5), 1)) delik++;
  }
  return [{ ad: 'kale: görünmez duvar yok', iyi: isin > 300 && duvar / isin < .02, not: duvar + '/' + isin }, { ad: 'kale: içinden geçilmiyor', iyi: delik / isin < .02, not: delik + '/' + isin }];
}
let kod = 0;
try {
  for (const harita of ['kapadokya', 'alpler']) {
    await t.baslat({ harita }); console.log('== ' + harita);
    for (const s of [...await t.js(`(${denetle})()`), ...harita === 'kapadokya' ? await t.js(`(${kaleDenetle})()`) : []]) { console.log(s.iyi ? '  tamam ' : '  HATA  ', s.ad, s.not); if (!s.iyi) kod = 1; }
  }
  if (t.hatalar.some(h => !h.startsWith('warning'))) kod = 1; console.log(t.hatalar.length ? t.hatalar.length + ' konsol iletisi' : 'konsol temiz');
} catch (e) { console.log(e.stack); kod = 1; }
t.kapat(); process.exit(kod);
