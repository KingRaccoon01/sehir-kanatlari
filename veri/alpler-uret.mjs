// veri/alpler.bin.gz üretici: alp-kanatlari'nın aşınma arazisini (2048², 10 m, döşenebilir) 20 m'lik 1025² ızgaraya indirir.
// Biçim: gzip(int16 LE desimetre; fark kodlu: sol + üst - sol_üst tahmini). Vadi haritanın ortasından geçsin diye kaydırılır.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { araziCoz } from '../../alp-kanatlari/src/yukseklik.js';
const K = new URL('../../alp-kanatlari/src/', import.meta.url), bilgi = JSON.parse(fs.readFileSync(new URL('arazi.json', K)));
const A = araziCoz(zlib.gunzipSync(fs.readFileSync(new URL('arazi.bin', K))), bilgi), n = 1025, ham = new Int16Array(n * n), fark = new Int16Array(n * n);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const a = (i * 2 - 64 + bilgi.n) % bilgi.n, b = (j * 2) % bilgi.n; let t = 0;
  for (const [di, dj, g] of [[0, 0, 4], [1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 1], [-1, 1, 1], [1, -1, 1], [-1, -1, 1]]) t += g * A.h[((b + dj + bilgi.n) % bilgi.n) * bilgi.n + (a + di + bilgi.n) % bilgi.n];
  const c = j * n + i; ham[c] = Math.round(t / 16 * 10); fark[c] = ham[c] - (i ? ham[c - 1] : 0) - (j ? ham[c - n] : 0) + (i && j ? ham[c - n - 1] : 0);
}
const cikti = zlib.gzipSync(Buffer.from(fark.buffer), { level: 9 }); fs.writeFileSync(new URL('alpler.bin.gz', import.meta.url), cikti); console.log((cikti.length / 1e6).toFixed(2), 'MB');
