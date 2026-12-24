// Yükseklik ızgarası: çizilen üçgenlerle birebir aynı zemin sorgusu + parçalı (görüşe göre elenen) arazi ağı.
import { Group, Mesh, BufferGeometry, BufferAttribute, Color } from 'three';
export class YukseklikIzgarasi {
  /** n*n örnek; satırlar kuzeyden güneye (z artar), sütunlar batıdan doğuya. Merkez (0,0), kenar uzunluğu boy metre. */
  constructor(yukseklikler, n, boy) { this.h = yukseklikler; this.n = n; this.boy = boy; this.adim = boy / (n - 1); }
  static uret(n, boy, islev) { const h = new Float32Array(n * n), a = boy / (n - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = islev(i * a - boy / 2, j * a - boy / 2); return new YukseklikIzgarasi(h, n, boy); }
  yukseklik = (x, z) => {
    const n = this.n, X = Math.min(n - 1.000001, Math.max(0, (x + this.boy / 2) / this.adim)), Z = Math.min(n - 1.000001, Math.max(0, (z + this.boy / 2) / this.adim)), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * n + i, h = this.h;
    return u + v <= 1 ? h[k] + (h[k + 1] - h[k]) * u + (h[k + n] - h[k]) * v : h[k + n + 1] + (h[k + n] - h[k + n + 1]) * (1 - u) + (h[k + 1] - h[k + n + 1]) * (1 - v);
  };
  /** renk(x, z, h, normalY, hedefColor) her köşeyi boyar; malzeme vertexColors: true olmalı. parca: hücre sayısı. */
  agYap(malzeme, renk, parca = 50) {
    const kok = new Group(), { n, adim: a, boy } = this, H = (i, j) => this.h[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))], c = new Color();
    for (let pj = 0; pj < n - 1; pj += parca) for (let pi = 0; pi < n - 1; pi += parca) {
      const w = Math.min(parca, n - 1 - pi), d = Math.min(parca, n - 1 - pj), K = (w + 1) * (d + 1), P = new Float32Array(K * 3), N = new Float32Array(K * 3), C = new Float32Array(K * 3), I = new Uint32Array(w * d * 6), x0 = pi * a - boy / 2, z0 = pj * a - boy / 2; let k = 0, t = 0;
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++, k += 3) { const I_ = pi + i, J = pj + j, h = H(I_, J), nx = H(I_ - 1, J) - H(I_ + 1, J), nz = H(I_, J - 1) - H(I_, J + 1), u = Math.hypot(nx, 2 * a, nz); P[k] = i * a; P[k + 1] = h; P[k + 2] = j * a; N[k] = nx / u; N[k + 1] = 2 * a / u; N[k + 2] = nz / u; renk(x0 + i * a, z0 + j * a, h, 2 * a / u, c); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; }
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const q = j * (w + 1) + i, s = q + w + 1; I.set([q, s, q + 1, q + 1, s, s + 1], t); t += 6; }
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('color', new BufferAttribute(C, 3)); g.setIndex(new BufferAttribute(I, 1));
      const m = new Mesh(g, malzeme); m.position.set(x0, 0, z0); m.receiveShadow = m.castShadow = true; kok.add(m);
    }
    return kok;
  }
}
