// Şehir alanları: yol/yeşil/su/yaya işaretli uzaklık ızgarası (3 m), bina yoğunluğu ve lamba ızgarası (6 m), kara ve su kotu (32 m).
// Çizim, zemin sorgusu, ağaç/lamba yerleşimi aynı ızgaralardan okur; bu yüzden görünen ile çarpılan zemin birdir. three.js yok.
export const YARI = 6144, HUCRE = 3, N = 4096, ADIM = 32, KN = 385; // 2*YARI = N*HUCRE = (KN-1)*ADIM
const KAT = 8, PAY = 128, ERIM = 15.5; // bayt = 128 + metre*8
export const KANAL = { yol: 0, yesil: 1, su: 2, yaya: 3 };
export const rast2 = (a, b) => { let h = (Math.imul((a * 1024) | 0, 374761393) + Math.imul((b * 1024) | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 1911520717); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }; // tam sayı karması: sin tabanlısı yüklemeye 2 sn ekliyordu
export const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (rast2(i, j) * (1 - u) + rast2(i + 1, j) * u) * (1 - v) + (rast2(i, j + 1) * (1 - u) + rast2(i + 1, j + 1) * u) * v; };
export const fbm = (x, z) => gur(x, z) * .52 + gur(x * 2.03 + 7, z * 2.03) * .27 + gur(x * 4.1, z * 4.1 + 3) * .14 + gur(x * 8.3 + 1, z * 8.3) * .07;

/** Halkaları birlikte çift-tek kuralıyla doldurur; boya(k): hücre dizini. */
export function doldur(halkalar, boya, n = N, hucre = HUCRE, yari = YARI) {
  const satir = new Map();
  for (const p of halkalar) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const ax = p[j], az = p[j + 1], bx = p[i], bz = p[i + 1]; if (az === bz) continue;
    const s0 = Math.max(0, Math.ceil((Math.min(az, bz) + yari) / hucre - .5)), s1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + yari) / hucre - .5) - 1), e = (bx - ax) / (bz - az);
    for (let s = s0; s <= s1; s++) { const x = ax + ((s + .5) * hucre - yari - az) * e; let l = satir.get(s); if (!l) satir.set(s, l = []); l.push(x); }
  }
  for (const [s, l] of satir) { l.sort((a, b) => a - b); for (let i = 0; i + 1 < l.length; i += 2) { const c0 = Math.max(0, Math.ceil((l[i] + yari) / hucre - .5)), c1 = Math.min(n - 1, Math.ceil((l[i + 1] + yari) / hucre - .5) - 1); for (let c = c0; c <= c1; c++) boya(s * n + c); } }
}

export class SehirAlani {
  yari = YARI;
  veri = new Uint8Array(N * N * 4);
  bina = new Uint8Array(N * N); // 1: üstünde bina var
  yogun = new Uint8Array(2048 * 2048 * 4); // R bina yoğunluğu (bulanık), G lamba ışığı, B geniş yoğunluk
  kara = new Float32Array(KN * KN); su = new Float32Array(KN * KN); platform = null;

  /** Doğru parçası boyunca genişliği eklenmiş uzaklık (en büyüğü kalır, kavşaklar kendiliğinden birleşir). */
  serit(kanal, ax, az, bx, bz, yariEn) {
    const V = this.veri, r = yariEn + ERIM, x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r + YARI) / HUCRE)), x1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + r + YARI) / HUCRE)), z0 = Math.max(0, Math.floor((Math.min(az, bz) - r + YARI) / HUCRE)), z1 = Math.min(N - 1, Math.ceil((Math.max(az, bz) + r + YARI) / HUCRE)), dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, r2 = r * r;
    for (let j = z0; j <= z1; j++) { const pz = (j + .5) * HUCRE - YARI - az; for (let i = x0, k = (j * N + x0) * 4 + kanal; i <= x1; i++, k += 4) {
      const px = (i + .5) * HUCRE - YARI - ax; let t = (px * dx + pz * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, d2 = ex * ex + ez * ez; if (d2 > r2) continue;
      const b = Math.min(255, PAY + (yariEn - Math.sqrt(d2)) * KAT); if (b > V[k]) V[k] = b; } }
  }
  /** Çokgen kümesinin (çift-tek) işaretli uzaklığı; var olanla birleşir. */
  cokgenler(kanal, halkalar) {
    if (!halkalar.length) return; const V = this.veri, d = (this.gecici ??= new Uint8Array(N * N)).fill(255); // d: kenara uzaklık *16
    for (const p of halkalar) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const ax = p[j], az = p[j + 1], dx = p[i] - ax, dz = p[i + 1] - az, L = dx * dx + dz * dz || 1, r = ERIM, x0 = Math.max(0, Math.floor((Math.min(ax, p[i]) - r + YARI) / HUCRE)), x1 = Math.min(N - 1, Math.ceil((Math.max(ax, p[i]) + r + YARI) / HUCRE)), z0 = Math.max(0, Math.floor((Math.min(az, p[i + 1]) - r + YARI) / HUCRE)), z1 = Math.min(N - 1, Math.ceil((Math.max(az, p[i + 1]) + r + YARI) / HUCRE));
      for (let s = z0; s <= z1; s++) { const pz = (s + .5) * HUCRE - YARI - az; for (let c = x0, k = s * N + x0; c <= x1; c++, k++) { const px = (c + .5) * HUCRE - YARI - ax; let t = (px * dx + pz * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ez = pz - dz * t, q = Math.sqrt(ex * ex + ez * ez) * 16; if (q < d[k]) d[k] = q; } }
    }
    const ic = new Uint8Array(N * N); doldur(halkalar, k => { ic[k] = 1; });
    for (let k = 0, q = kanal; k < d.length; k++, q += 4) { const b = PAY + (ic[k] ? 1 : -1) * Math.min(127, d[k] / 2); if (b > V[q]) V[q] = b; }
  }
  /** islev(x,z): işaretli uzaklık (+ içeride). Yalnız kosul(x,z) sağlanan hücreler. 4 hücrede bir örneklenip aradaki değerler doğrusal doldurulur. */
  islevle(kanal, islev, kosul) {
    const V = this.veri, a = 4, M = N / a + 1, g = new Float32Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) g[j * M + i] = islev((i * a + .5) * HUCRE - YARI, (j * a + .5) * HUCRE - YARI);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) * HUCRE - YARI, z = (j + .5) * HUCRE - YARI; if (!kosul(x, z)) { i += 3; continue; } const c = i >> 2, r = j >> 2, u = (i & 3) / 4, v = (j & 3) / 4, k = r * M + c, d = (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + M] * (1 - u) + g[k + M + 1] * u) * v; if (d < -15.9) continue; const b = Math.min(255, PAY + d * KAT), q = (j * N + i) * 4 + kanal; if (b > V[q]) V[q] = b; }
  }
  /** İşaretli uzaklık (m, + içeride), gölgelendiriciyle aynı çift doğrusal okuma. */
  uzaklik(kanal, x, z) {
    const u = Math.min(N - 1.001, Math.max(0, (x + YARI) / HUCRE - .5)), v = Math.min(N - 1.001, Math.max(0, (z + YARI) / HUCRE - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = (j * N + i) * 4 + kanal, V = this.veri;
    return ((V[k] * (1 - a) + V[k + 4] * a) * (1 - b) + (V[k + N * 4] * (1 - a) + V[k + N * 4 + 4] * a) * b - PAY) / KAT;
  }
  binaVar(x, z) { const i = Math.floor((x + YARI) / HUCRE), j = Math.floor((z + YARI) / HUCRE); return i >= 0 && j >= 0 && i < N && j < N && this.bina[j * N + i] === 1; }
  #oku(D, x, z) { // çizilen üçgenlerle birebir
    const X = Math.min(KN - 1.000001, Math.max(0, (x + YARI) / ADIM)), Z = Math.min(KN - 1.000001, Math.max(0, (z + YARI) / ADIM)), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * KN + i;
    return u + v <= 1 ? D[k] + (D[k + 1] - D[k]) * u + (D[k + KN] - D[k]) * v : D[k + KN + 1] + (D[k + KN] - D[k + KN + 1]) * (1 - u) + (D[k + 1] - D[k + KN + 1]) * (1 - v);
  }
  karaKotu = (x, z) => this.#oku(this.kara, x, z);
  suKotu = (x, z) => this.#oku(this.su, x, z);
  platformda(x, z) { const p = this.platform; if (!p) return false; const dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.s - dz * p.c) < p.yariBoy && Math.abs(dx * p.c + dz * p.s) < p.yariEn; }
  suMu = (x, z) => this.uzaklik(KANAL.su, x, z) > 0 && !(this.platform?.yuzer && this.platformda(x, z));
  zemin = (x, z) => this.platform?.yuzer && this.platformda(x, z) ? this.platform.y : this.uzaklik(KANAL.su, x, z) > 0 ? this.suKotu(x, z) : this.karaKotu(x, z);

  /** ham(x,z): gerçek kot (suda su yüzeyi). guvenli(x,z): su kotu veriden okunabilir mi. */
  kotlar(ham, guvenli, { denizEsigi = 0, rihtim = 1.6 }) {
    const K = this.kara, S = this.su, n = KN * KN, bilK = new Uint8Array(n), bilS = new Uint8Array(n), suda = new Uint8Array(n), yay = (D, bil, gecis, kosul) => {
      let on = []; for (let k = 0; k < n; k++) if (!bil[k] && (!kosul || kosul[k])) on.push(k);
      for (let t = 0; t < gecis && on.length; t++) { const yeni = [], kalan = []; for (const k of on) { const c = k % KN, r = (k - c) / KN; let top = 0, ad = 0; for (let j = Math.max(0, r - 1); j <= Math.min(KN - 1, r + 1); j++) for (let i = Math.max(0, c - 1); i <= Math.min(KN - 1, c + 1); i++) { const q = j * KN + i; if (bil[q]) { top += D[q]; ad++; } } if (ad) { D[k] = top / ad; yeni.push(k); } else kalan.push(k); } for (const k of yeni) bil[k] = 1; if (!yeni.length) break; on = kalan; }
    };
    for (let j = 0; j < KN; j++) for (let i = 0; i < KN; i++) { const x = i * ADIM - YARI, z = j * ADIM - YARI, k = j * KN + i, h = ham(x, z); suda[k] = this.uzaklik(KANAL.su, x, z) > 0 ? 1 : 0; if (suda[k]) { if (guvenli(x, z)) { S[k] = h < denizEsigi ? 0 : h; bilS[k] = 1; } } else { K[k] = h; bilK[k] = 1; } }
    yay(S, bilS, 400, suda); for (let k = 0; k < n; k++) if (suda[k] && !bilS[k]) { S[k] = 0; bilS[k] = 1; }
    for (let t = 0; t < 3; t++) { const y = S.slice(); for (let k = KN + 1; k < n - KN - 1; k++) if (suda[k] && S[k] > 0) { let top = 0, ad = 0; for (const q of [k, k - 1, k + 1, k - KN, k + KN]) if (suda[q]) { top += S[q]; ad++; } y[k] = top / ad; } S.set(y); }
    yay(S, bilS, 4); yay(K, bilK, 6);
    for (let k = 0; k < n; k++) { if (!bilS[k]) S[k] = K[k] - 6; else if (!bilK[k]) K[k] = S[k] + 2; if (bilS[k] && K[k] < S[k] + rihtim) K[k] = S[k] + rihtim; }
    this.#goletler(suda);
  }
  /** Küçük durgun sular: 32 m'lik kot düğümlerinin arasına düşen havuz çevresindeki araziye oturur, büyük suların (nehir, deniz) düğümleri değişmez. */
  #goletler(suda) {
    const V = this.veri, K = this.kara, S = this.su, gor = new Uint8Array(N * N), yigin = new Int32Array(N * N), buyuk = new Uint8Array(KN * KN), golet = [], dolu = k => V[k * 4 + KANAL.su] > PAY, dugum = p => Math.max(0, Math.min(KN - 2, Math.floor((p + .5) * HUCRE / ADIM)));
    for (let k0 = 0; k0 < N * N; k0++) {
      if (gor[k0] || !dolu(k0)) continue; let n = 1, x0 = N, x1 = 0, z0 = N, z1 = 0; yigin[0] = k0; gor[k0] = 1;
      for (let q = 0; q < n; q++) { // yigin[0..n) sonunda bütün hücreler
        const k = yigin[q], i = k % N, j = (k - i) / N; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < z0) z0 = j; if (j > z1) z1 = j;
        if (i > 0 && !gor[k - 1] && dolu(k - 1)) { gor[k - 1] = 1; yigin[n++] = k - 1; } if (i < N - 1 && !gor[k + 1] && dolu(k + 1)) { gor[k + 1] = 1; yigin[n++] = k + 1; }
        if (j > 0 && !gor[k - N] && dolu(k - N)) { gor[k - N] = 1; yigin[n++] = k - N; } if (j < N - 1 && !gor[k + N] && dolu(k + N)) { gor[k + N] = 1; yigin[n++] = k + N; }
      }
      const nehir = Math.hypot(x1 - x0, z1 - z0) * HUCRE > 700, kose = new Set(); let son = -1;
      for (let q = 0; q < n; q++) { const i = yigin[q] % N, j = (yigin[q] - i) / N; for (let b = dugum(j - 1); b <= dugum(j + 1); b++) for (let a = dugum(i - 1); a <= dugum(i + 1); a++) { const d = b * KN + a; if (d === son) continue; son = d; for (const o of [d, d + 1, d + KN, d + KN + 1]) if (nehir) buyuk[o] = 1; else kose.add(o); } } // su ağı kıyıdan bir hücre taşar
      if (nehir) continue;
      let kot = 0, ad = 0; for (const q of kose) if (suda[q]) { kot += S[q]; ad++; }
      if (ad) kot /= ad; else { kot = 1e9; for (let q = 0; q < n; q++) { const i = yigin[q] % N, j = (yigin[q] - i) / N; kot = Math.min(kot, this.karaKotu((i + .5) * HUCRE - YARI, (j + .5) * HUCRE - YARI)); } kot -= .5; }
      golet.push([kose, kot]);
    }
    const yeni = new Map(); for (const [kose, kot] of golet) for (const q of kose) if (!buyuk[q]) yeni.set(q, Math.min(yeni.get(q) ?? 1e9, Math.max(K[q] - 3, suda[q] ? S[q] : Math.min(kot, K[q] - .3)))); // su ağı karanın üstüne çıkmasın, yamaçta da 3 m'den derine inmesin
    for (const [q, y] of yeni) S[q] = y;
  }
  /** Bina örtüsünden yoğunluk (köşelerde karartma, uzak gölge). */
  yogunlukPisir() {
    const M = 2048, a = new Float32Array(M * M), b = new Float32Array(M * M);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (this.bina[j * N + i]) a[(j >> 1) * M + (i >> 1)] += .25;
    const bulanik = (g, c, R, ax, bx) => { for (let j = 0; j < M; j++) { let s = 0; for (let k = -R; k <= R; k++) s += k >= 0 ? g[k * ax + j * bx] : 0; for (let i = 0; i < M; i++) { c[i * ax + j * bx] = s / (2 * R + 1); s += (i + R + 1 < M ? g[(i + R + 1) * ax + j * bx] : 0) - (i - R >= 0 ? g[(i - R) * ax + j * bx] : 0); } } };
    bulanik(a, b, 2, 1, M); bulanik(b, a, 2, M, 1); for (let k = 0; k < a.length; k++) this.yogun[k * 4] = a[k] * 255;
    bulanik(a, b, 12, 1, M); bulanik(b, a, 12, M, 1); for (let k = 0; k < a.length; k++) { this.yogun[k * 4 + 2] = a[k] * 255; this.yogun[k * 4 + 3] = 255; }
  }
  /** Zemine düşen sokak lambası ışığı. */
  lambaIsigi(x, z, guc = 1, r = 15) {
    const M = 2048, h = 6, V = this.yogun, i0 = Math.max(0, Math.floor((x - r + YARI) / h)), i1 = Math.min(M - 1, Math.ceil((x + r + YARI) / h)), j0 = Math.max(0, Math.floor((z - r + YARI) / h)), j1 = Math.min(M - 1, Math.ceil((z + r + YARI) / h));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = (i + .5) * h - YARI - x, dz = (j + .5) * h - YARI - z, f = Math.max(0, 1 - (dx * dx + dz * dz) / (r * r)), k = (j * M + i) * 4 + 1; V[k] = Math.min(255, V[k] + f * f * 150 * guc); }
  }
}

/** Veri alanı dışındaki kaba coğrafya: { cizgiler: [{ en, nokta: [[x,z,en?],...] }], cokgenler: [[[x,z],...]], adalar: [[x,z,r]] } -> işaretli uzaklık (+ suda). */
export function disSuKur({ cizgiler = [], cokgenler = [], adalar = [] }) {
  const C = cizgiler.map(c => { const p = c.nokta.map(q => [q[0], q[1], (q[2] ?? c.en) / 2]); return { p, k: kutula(p, Math.max(...p.map(q => q[2])) + 400) }; }), P = cokgenler.map(p => ({ p, k: kutula(p, 400) }));
  function kutula(p, r) { return [Math.min(...p.map(q => q[0])) - r, Math.min(...p.map(q => q[1])) - r, Math.max(...p.map(q => q[0])) + r, Math.max(...p.map(q => q[1])) + r]; }
  const uzak = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t]; };
  return (x, z) => {
    let en = -400; const kiy = Math.min(60, 26) * (gur(x / 210, z / 210) - .5) + 90 * (gur(x / 900 + 5, z / 900) - .5); // kıyı cetvelle çizilmiş gibi durmasın
    for (const { p, k } of C) if (x > k[0] && x < k[2] && z > k[1] && z < k[3]) for (let i = 1; i < p.length; i++) { const [d, t] = uzak(x, z, p[i - 1], p[i]); en = Math.max(en, p[i - 1][2] + (p[i][2] - p[i - 1][2]) * t - d + Math.min(.3, 40 / p[i][2]) * kiy * .6); }
    for (const { p, k } of P) if (x > k[0] && x < k[2] && z > k[1] && z < k[3]) { let ic = false, m = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { m = Math.min(m, uzak(x, z, p[j], p[i])[0]); if (p[i][1] > z !== p[j][1] > z && x < p[i][0] + (z - p[i][1]) / (p[j][1] - p[i][1]) * (p[j][0] - p[i][0])) ic = !ic; } en = Math.max(en, (ic ? m : -m) + kiy); }
    for (const [ax, az, r] of adalar) en = Math.min(en, Math.hypot(x - ax, z - az) - r * (.75 + .5 * gur(x / r * 1.7, z / r * 1.7)));
    return en;
  };
}

/** Yarış rotası: [x, y, z, bas] listesi. Yükseklikler altındaki en yüksek engelden 25+ m yukarıdadır (arac/sehir-test.mjs denetler). */
export const rotaKur = (halkalar, r = 32) => halkalar.map(([x, y, z, bas]) => ({ x, y, z, bas, r }));
/** Enlem-boylam -> yerel metre (dış coğrafya tablolarında kullanılır). */
export const yerelKur = (lat0, lon0, mLat, mLon) => (lat, lon, en) => en === undefined ? [(lon - lon0) * mLon, -(lat - lat0) * mLat] : [(lon - lon0) * mLon, -(lat - lat0) * mLat, en];
