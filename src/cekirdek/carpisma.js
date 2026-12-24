// Yüz binlerce engel için ızgaralı çarpışma. Önce ekle, sonra bir kez hazirla(), sonra engel() sor. three.js yok.
const HUCRE = 64;
export class CarpismaIzgarasi {
  #tur = []; #y0 = []; #y1 = []; #bas = [0]; #veri = []; #ad = []; #sinir = []; #hucreBas = null; #hucreler = null; #x0 = 0; #z0 = 0; #en = 0; #boy = 0; #h = HUCRE;
  get adet() { return this.#tur.length; }
  #ekle(tur, y0, y1, veri, ad, xa, za, xb, zb) {
    if (this.#hucreBas) throw new Error('CarpismaIzgarasi: hazirla() sonrası engel eklenemez');
    if (![y0, y1, xa, za, xb, zb].every(Number.isFinite)) throw new Error('CarpismaIzgarasi: geçersiz sayı (' + ad + ')');
    this.#tur.push(tur); this.#y0.push(y0); this.#y1.push(y1); for (const v of veri) this.#veri.push(v); this.#bas.push(this.#veri.length); this.#ad.push(ad); this.#sinir.push(xa, za, xb, zb);
  }
  /** Dik prizma. noktalar: [x0,z0, x1,z1, ...] (sıra yönü önemsiz, içbükey olabilir, kapanış noktası tekrarlanmaz). */
  prizma(noktalar, y0, y1, ad = 'Bina') {
    let xa = Infinity, za = Infinity, xb = -Infinity, zb = -Infinity;
    for (let i = 0; i < noktalar.length; i += 2) { xa = Math.min(xa, noktalar[i]); xb = Math.max(xb, noktalar[i]); za = Math.min(za, noktalar[i + 1]); zb = Math.max(zb, noktalar[i + 1]); }
    this.#ekle(0, y0, y1, noktalar, ad, xa, za, xb, zb);
  }
  /** Dönük kutu. en: yerel x, boy: yerel z, donus: mesh.rotation.y ile aynı radyan. */
  kutu(x, z, en, boy, donus, y0, y1, ad) {
    const c = Math.cos(donus), s = Math.sin(donus), n = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = a * en / 2, q = b * boy / 2; n.push(x + p * c + q * s, z - p * s + q * c); }
    this.prizma(n, y0, y1, ad);
  }
  /** Dik kesik koni / silindir: tabanda r0, tepede r1. Kule, kubbe, minare, sivri çatı. */
  koni(x, z, r0, r1, y0, y1, ad) { const r = Math.max(r0, r1); this.#ekle(1, y0, y1, [x, z, r0, r1], ad, x - r, z - r, x + r, z + r); }
  /** Kalın doğru parçası: köprü kablosu, kiriş, eğik ayak. */
  cizgi(x0, y0, z0, x1, y1, z1, r, ad) { this.#ekle(2, Math.min(y0, y1) - r, Math.max(y0, y1) + r, [x0, y0, z0, x1, y1, z1, r], ad, Math.min(x0, x1) - r, Math.min(z0, z1) - r, Math.max(x0, x1) + r, Math.max(z0, z1) + r); }

  hazirla() {
    if (this.#hucreBas) return this;
    const n = this.adet, S = this.#sinir; let xa = Infinity, za = Infinity, xb = -Infinity, zb = -Infinity;
    for (let i = 0; i < n; i++) { xa = Math.min(xa, S[i * 4]); za = Math.min(za, S[i * 4 + 1]); xb = Math.max(xb, S[i * 4 + 2]); zb = Math.max(zb, S[i * 4 + 3]); }
    if (!n) xa = za = xb = zb = 0;
    while ((xb - xa) * (zb - za) / this.#h ** 2 > 1e6) this.#h *= 2;
    this.#x0 = xa; this.#z0 = za; this.#en = Math.floor((xb - xa) / this.#h) + 1; this.#boy = Math.floor((zb - za) / this.#h) + 1;
    const bas = new Uint32Array(this.#en * this.#boy + 1), gez = is => { for (let i = 0; i < n; i++) { const a = this.#hx(S[i * 4]), b = this.#hx(S[i * 4 + 2]), c = this.#hz(S[i * 4 + 1]), d = this.#hz(S[i * 4 + 3]); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) is(z * this.#en + x, i); } };
    gez(h => bas[h + 1]++); for (let i = 1; i < bas.length; i++) bas[i] += bas[i - 1];
    const dolu = bas.slice(), liste = new Uint32Array(bas.at(-1)); gez((h, i) => { liste[dolu[h]++] = i; });
    this.#hucreBas = bas; this.#hucreler = liste; this.#tur = Uint8Array.from(this.#tur); this.#y0 = Float32Array.from(this.#y0); this.#y1 = Float32Array.from(this.#y1); this.#bas = Uint32Array.from(this.#bas); this.#veri = Float32Array.from(this.#veri); this.#sinir = Float32Array.from(S);
    return this;
  }
  #hx(x) { return Math.floor((x - this.#x0) / this.#h); }
  #hz(z) { return Math.floor((z - this.#z0) / this.#h); }

  /** r yarıçaplı küre bir engele değiyorsa engelin adı, değilse null. */
  engel(x, y, z, r = 0) {
    const a = Math.max(0, this.#hx(x - r)), b = Math.min(this.#en - 1, this.#hx(x + r)), c = Math.max(0, this.#hz(z - r)), d = Math.min(this.#boy - 1, this.#hz(z + r)), S = this.#sinir;
    for (let hz = c; hz <= d; hz++) for (let hx = a; hx <= b; hx++) {
      const h = hz * this.#en + hx;
      for (let k = this.#hucreBas[h]; k < this.#hucreBas[h + 1]; k++) {
        const i = this.#hucreler[k]; if (y > this.#y1[i] + r || y < this.#y0[i] - r || x < S[i * 4] - r || x > S[i * 4 + 2] + r || z < S[i * 4 + 1] - r || z > S[i * 4 + 3] + r) continue;
        if (this.#deger(i, x, y, z, r)) return this.#ad[i] ?? 'Bina';
      }
    }
    return null;
  }
  #deger(i, x, y, z, r) {
    const V = this.#veri, a = this.#bas[i], b = this.#bas[i + 1];
    if (this.#tur[i] === 1) { const u = Math.min(1, Math.max(0, (y - this.#y0[i]) / (this.#y1[i] - this.#y0[i] || 1))); return Math.hypot(x - V[a], z - V[a + 1]) < V[a + 2] + (V[a + 3] - V[a + 2]) * u + r; }
    if (this.#tur[i] === 2) { const dx = V[a + 3] - V[a], dy = V[a + 4] - V[a + 1], dz = V[a + 5] - V[a + 2], px = x - V[a], py = y - V[a + 1], pz = z - V[a + 2], t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1))); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) < V[a + 6] + r; }
    let icinde = false;
    for (let j = a, k = b - 2; j < b; k = j, j += 2) {
      const xj = V[j], zj = V[j + 1], dx = V[k] - xj, dz = V[k + 1] - zj;
      if ((zj > z) !== (V[k + 1] > z) && x < dx * (z - zj) / dz + xj) icinde = !icinde;
      const t = Math.min(1, Math.max(0, ((x - xj) * dx + (z - zj) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - xj - dx * t, z - zj - dz * t) < r) return true;
    }
    return icinde;
  }
}
