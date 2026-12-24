// Köprü ve viyadükler: OSM köprü yollarından tabliye kotu, gövde, ayak ve çarpışma. Uçları yola oturur, su üstünde yükselir.
import { KANAL, YARI, ss } from './_sehir-alan.js';

const anahtar = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
/**
 * kural: [{ ad: RegExp, gizle?, aciklik? (su üstü m), ayakYok? }] her alan, onu veren ilk uyan kuraldan alınır: yalnız gizle yazan kural köprünün kotunu bozmaz.
 * kule: [[x,z],[x,z]] + inis: [[m, kot],[m, kot]] düz asma köprü: kuleler arası sabit `aciklik` kotu, rampa yalnız dışarıda, iki yönde aynı (duzTabliye).
 * Dönen: [{ yol, ad, genislik, tur, gizli, ayakYok, nokta: [[x,y,z],...] }]
 */
export function kopruKotlari(yollar, alan, kural, varsayilanAciklik = 7) {
  const kara = new Set(), dugum = new Map(), kopruler = []; for (const y of yollar) if (!y.kopru) for (let i = 0; i < y.nokta.length; i += 2) kara.add(anahtar(y.nokta[i], y.nokta[i + 1]));
  const dugumBul = (x, z) => { const a = anahtar(x, z); let d = dugum.get(a); if (!d) dugum.set(a, d = { x, z, k: [], ankraj: kara.has(a), su: alan.uzaklik(KANAL.su, x, z) > 0, c: 0, D: 1e9, y: 0 }); return d; };
  for (const y of yollar) {
    if (!y.kopru || Math.max(Math.abs(y.nokta[0]), Math.abs(y.nokta[1])) > YARI - 50) continue; const p = y.nokta, l = [], r = Object.assign({}, ...kural.filter(q => q.ad.test(y.ad ?? '')).reverse());
    for (let i = 0; i < p.length; i += 2) { if (i) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 24)); for (let k = 1; k < n; k++) l.push(dugumBul(p[i - 2] + dx * k / n, p[i - 1] + dz * k / n)); } l.push(dugumBul(p[i], p[i + 1])); }
    for (let i = 1; i < l.length; i++) { const L = Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z); l[i].k.push([l[i - 1], L]); l[i - 1].k.push([l[i], L]); } for (const d of l) d.c = Math.max(d.c, r.aciklik ?? varsayilanAciklik);
    kopruler.push({ yol: y, ad: y.ad, genislik: y.genislik, tur: y.tur, gizli: !!r.gizle, ayakYok: !!r.ayakYok, dugumler: l });
  }
  const hepsi = [...dugum.values()]; for (const d of hepsi) if (d.k.length < 2) d.ankraj = true;
  // bağlı bileşen + ankrajlara uzaklık
  const gez = new Set(); for (const bas of hepsi) { if (gez.has(bas)) continue; const B = [bas]; gez.add(bas); for (let i = 0; i < B.length; i++) for (const [q] of B[i].k) if (!gez.has(q)) { gez.add(q); B.push(q); }
    const A = B.filter(d => d.ankraj), kuyruk = []; for (const d of A) { d.D = 0; d.y0 = alan.uzaklik(KANAL.su, d.x, d.z) > 0 ? alan.suKotu(d.x, d.z) + d.c : alan.karaKotu(d.x, d.z); kuyruk.push(d); } for (let i = 0; i < kuyruk.length; i++) for (const [q, L] of kuyruk[i].k) if (kuyruk[i].D + L < q.D - .01) { q.D = kuyruk[i].D + L; kuyruk.push(q); }
    for (const d of B) { if (d.ankraj) { d.y = d.y0; continue; } let t = 0, w = 0; for (const a of A) { const q = 1 / ((a.x - d.x) ** 2 + (a.z - d.z) ** 2 + 1); t += a.y0 * q; w += q; } const taban = A.length ? t / w : alan.karaKotu(d.x, d.z) + 6, c = d.c, ust = d.su ? alan.suKotu(d.x, d.z) + c : alan.karaKotu(d.x, d.z) + Math.min(c, c > 12 ? c : 6), s = ss(d.D, 0, 30 + c * 9); d.y = Math.max(taban + s, d.su && c <= 12 ? alan.suKotu(d.x, d.z) + c * ss(d.D, 0, 30) : 0, taban + (ust - taban) * s); }
    for (let t = 0; t < 8; t++) { const y = B.map(d => { if (d.ankraj) return d.y; let u = d.y * 2, w = 2; for (const [q] of d.k) { u += q.y; w++; } return u / w; }); B.forEach((d, i) => { d.y = y[i]; }); } }
  for (const k of kopruler) { k.nokta = k.dugumler.map(d => [d.x, d.y, d.z]); delete k.dugumler; } for (const r of kural) if (r.kule) duzTabliye(kopruler, yollar, alan, r); return kopruler;
}

/** Kuleler arası sabit kot; her kulenin dışında `inis` = [uzaklık m, kot] noktasına yumuşak eğimle iner, sonra komşu yolun kendi kotuna geçer. Rampanın üstünden geçtiği aynı tür yol da viyadük olur. */
function duzTabliye(kopruler, yollar, alan, { ad, kule: [[ax, az], [bx, bz]], inis, aciklik }) {
  const L = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / L, ez = (bz - az) / L, kot = alan.suKotu((ax + bx) / 2, (az + bz) / 2) + aciklik, P = .12; // P: eğimin iki uçta yumuşadığı pay
  const yer = (x, z) => { const u = (x - ax) * ex + (z - az) * ez, uc = u > L / 2 ? 1 : 0; return { t: uc ? u - L : -u, yan: Math.abs((x - ax) * ez - (z - az) * ex), I: inis[uc] }; }, icte = (x, z) => { const q = yer(x, z); return q.yan < 40 && q.t < q.I[0]; };
  const uclar = new Set(kopruler.flatMap(k => [k.nokta[0], k.nokta.at(-1)]).map(p => anahtar(p[0], p[2]))), ekler = [], turler = new Set(kopruler.filter(k => ad.test(k.ad ?? '')).map(k => k.tur));
  for (const y of yollar) { if (y.kopru || !turler.has(y.tur)) continue; const p = y.nokta, l = []; let ic = false; for (let i = 0; i < p.length; i += 2) { ic ||= icte(p[i], p[i + 1]); const n = i ? Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 12) : 1; for (let k = 1; k <= n; k++) { const f = i ? k / n : 1, x = i ? p[i - 2] + (p[i] - p[i - 2]) * f : p[0], z = i ? p[i - 1] + (p[i + 1] - p[i - 1]) * f : p[1], e = y.genislik / 2 + 1.8; l.push([x, Math.max(...[-e, 0, e].map(o => alan.karaKotu(x + ez * o, z - ex * o))), z]); } }
    if (ic) ekler.push({ yol: y, ad: y.ad, genislik: y.genislik, tur: y.tur, gizli: false, ayakYok: false, dolgu: true, nokta: l }); }
  for (const k of kopruler.concat(ekler)) for (const p of k.nokta) { const { t, yan, I: [boy, son] } = yer(p[0], p[2]), s = Math.max(0, t / boy); if (yan > 40) continue; p[1] = s < 1 ? kot + (son - kot) * (s < P ? s * s / 2 / P : s > 1 - P ? 1 - P - (1 - s) ** 2 / 2 / P : s - P / 2) / (1 - P) : son + (p[1] - son) * ss(t, boy, boy + 120); }
  // ek viyadüğün başka viyadüğe bağlanmayan ucu toprağa iner
  for (const { nokta: l } of ekler) for (const uc of [l[0], l.at(-1)]) if (!uclar.has(anahtar(uc[0], uc[2])) && !ekler.some(q => q.nokta !== l && [q.nokta[0], q.nokta.at(-1)].some(p => anahtar(p[0], p[2]) === anahtar(uc[0], uc[2])))) { const g = alan.karaKotu(uc[0], uc[2]); for (const p of l) p[1] = Math.max(alan.karaKotu(p[0], p[2]), Math.min(p[1], g + .075 * Math.hypot(p[0] - uc[0], p[2] - uc[2]))); }
  kopruler.push(...ekler);
}

/** Dolgu rampanın hangi kenar parçalarında korkuluk olmaz: aynı kottaki başka bir karayolu viyadüğünün şeridine düşenler (yol ayrımı). Dönen: [i] -> doğru/yanlış, parça i-1..i */
function komsuSeritte(k, kenar, kopruler) {
  const komsu = kopruler.filter(q => q !== k && q.tur !== 'demiryolu' && q.nokta.some(a => k.nokta.some(b => Math.hypot(a[0] - b[0], a[2] - b[2]) < 40)));
  return kenar.map((B, i) => { if (!i) return false; const A = kenar[i - 1], n = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])); for (let j = 0; j <= n; j++) { const f = j / n, x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f, y = k.nokta[i - 1][1] + (k.nokta[i][1] - k.nokta[i - 1][1]) * f;
    for (const q of komsu) for (let s = 1; s < q.nokta.length; s++) { const a = q.nokta[s - 1], b = q.nokta[s], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[2]) * dz) / L / L; if (t >= 0 && t <= 1 && Math.abs((x - a[0]) * dz - (z - a[2]) * dx) / L < q.genislik / 2 + .3 && Math.abs(a[1] + (b[1] - a[1]) * t - y) < 1.6) return true; } } return false; });
}

/** Yol ayrılıp yeniden birleşen dolgu rampalarda (iki ucu ortak iki yol) aradaki orta adanın üstünü kaldırımla kapatır. */
function ortaAdalar(kopruler, yapi, malzeme, carpisma) {
  const uc = p => anahtar(p[0], p[2]), D = kopruler.filter(k => k.dolgu && !k.gizli), N = 10, yer = (l, f) => { const s = f * (l.length - 1), i = Math.min(l.length - 2, s | 0); return l[i].map((v, q) => v + (l[i + 1][q] - v) * (s - i)); };
  D.forEach((a, i) => { for (const b of D.slice(i + 1)) {
    const A = a.nokta; let B = b.nokta; if (uc(A[0]) === uc(B.at(-1))) B = [...B].reverse(); if (uc(A[0]) !== uc(B[0]) || uc(A.at(-1)) !== uc(B.at(-1))) continue;
    const s = A[0], e = A.at(-1), m = yer(A, .5), n = yer(B, .5), solda = (m[0] - n[0]) * (e[2] - s[2]) - (m[2] - n[2]) * (e[0] - s[0]) > 0, [P, R] = solda ? [A, B] : [B, A]; yapi.yer(m[0], m[2]).boya(malzeme.no('beton'), [150, 146, 138], 9);
    for (let k = 0; k < N; k++) { const [p, q, r, t] = [yer(P, k / N), yer(P, (k + 1) / N), yer(R, (k + 1) / N), yer(R, k / N)], y = .1; // yol yüzeyinin (.12) hemen altında: kenarı şerit örter
      yapi.dortgen(p[0], p[1] + y, p[2], q[0], q[1] + y, q[2], r[0], r[1] + y, r[2], t[0], t[1] + y, t[2], p[0], p[2], q[0], q[2], r[0], r[2], t[0], t[2]); const Y = [p, q, r, t].map(v => v[1] + y); carpisma.prizma([p[0], p[2], q[0], q[2], r[0], r[2], t[0], t[2]], Math.min(...Y) - 1.5, Math.max(...Y), 'Köprü'); }
  } });
}

export function kopruKur(kopruler, alan, yapi, malzeme, carpisma, seritler, renk) {
  const bet = malzeme.no('beton'), asf = malzeme.no('asfalt'), tas = malzeme.no('tas'); yapi.H = 100; ortaAdalar(kopruler, yapi, malzeme, carpisma);
  for (const k of kopruler) {
    if (k.gizli) continue; const p = k.nokta, n = p.length, e = k.genislik / 2 + (k.tur === 'demiryolu' ? 1.2 : 1.8), sol = [], sag = []; let boy = 0, sonAyak = -20;
    for (let i = 0; i < n; i++) { const o = p[Math.max(0, i - 1)], s = p[Math.min(n - 1, i + 1)], dx = s[0] - o[0], dz = s[2] - o[2], L = Math.hypot(dx, dz) || 1; sol.push([p[i][0] + dz / L * e, p[i][2] - dx / L * e]); sag.push([p[i][0] - dz / L * e, p[i][2] + dx / L * e]); }
    const acik = k.dolgu ? [sol, sag].map(l => komsuSeritte(k, l, kopruler)) : null; if (acik) { k.korkuluk = []; const pay = (e - k.genislik / 2) / 2 / e; for (let i = 0; i < n; i++) { const l = sol[i], r = sag[i], ic = (u, v) => [u[0] + (v[0] - u[0]) * pay, u[1] + (v[1] - u[1]) * pay]; if (acik[0][i] || acik[0][i + 1]) sol[i] = ic(l, r); if (acik[1][i] || acik[1][i + 1]) sag[i] = ic(r, l); } } // komşu şeritte kenar da banketsiz
    for (let i = 1; i < n; i++) {
      const a = p[i - 1], b = p[i], ya = a[1] + .12, yb = b[1] + .12, L = Math.hypot(b[0] - a[0], b[2] - a[2]), alcak = k.dolgu ? Math.max(ya, yb) - Math.min(alan.karaKotu(a[0], a[2]), alan.karaKotu(b[0], b[2])) : 9, ka = alcak < 6 ? alcak + 1.5 : 1.5 /* yere yakın rampa dolgu gövdeli */, S0 = sol[i - 1], S1 = sol[i], R0 = sag[i - 1], R1 = sag[i], u0 = boy % 64; boy += L; yapi.yer(a[0], a[2]);
      yapi.boya(asf, k.tur === 'demiryolu' ? [96, 88, 80] : [78, 78, 80], 9); yapi.dortgen(S0[0], ya, S0[1], S1[0], yb, S1[1], R1[0], yb, R1[1], R0[0], ya, R0[1], u0, 0, u0 + L, 0, u0 + L, 2 * e, u0, 2 * e); // üst
      yapi.boya(bet, renk, 9); yapi.dortgen(R0[0], ya - ka, R0[1], R1[0], yb - ka, R1[1], S1[0], yb - ka, S1[1], S0[0], ya - ka, S0[1], u0, 0, u0 + L, 0, u0 + L, 2 * e, u0, 2 * e); // alt
      for (const [A, B, g] of [[S0, S1, 1], [R1, R0, -1]]) { const [y0, y1] = g > 0 ? [ya, yb] : [yb, ya], kor = acik?.[g > 0 ? 0 : 1][i] ? 0 : .95; if (acik && kor) k.korkuluk.push([A[0], y0, A[1], B[0], y1, B[1]]); yapi.dortgen(A[0], y0 - ka, A[1], B[0], y1 - ka, B[1], B[0], y1 + kor, B[1], A[0], y0 + kor, A[1], u0, 0, u0 + L, 0, u0 + L, 2.4, u0, 2.4); }
      carpisma.prizma([S0[0], S0[1], S1[0], S1[1], R1[0], R1[1], R0[0], R0[1]], Math.min(ya, yb) - ka, Math.max(ya, yb) + (acik?.[0][i] || acik?.[1][i] ? 0 : .9), k.ad || 'Köprü');
      if (acik && acik[0][i] !== acik[1][i]) { const [A, B, C, D] = acik[0][i] ? [R0, R1, S1, S0] : [S0, S1, R1, R0], f = .2 / e, ic = (u, v) => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]; carpisma.prizma([...A, ...B, ...ic(B, C), ...ic(A, D)], Math.min(ya, yb), Math.max(ya, yb) + .9, k.ad || 'Köprü'); } // yalnız duran korkuluk
      const mx = b[0], mz = b[2], su = alan.uzaklik(KANAL.su, mx, mz) > 0, zem = su ? alan.suKotu(mx, mz) - 2 : alan.karaKotu(mx, mz); if (!k.ayakYok && ka === 1.5 && b[1] - zem > 4.6 && boy - sonAyak > (su ? 38 : 34) && i < n - 1) { sonAyak = boy; const dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L, w = su ? 3 : 1.6; yapi.boya(su ? tas : bet, renk, 9, 2); yapi.kutu(mx, mz, dx, dz, w, e * 1.5, zem, b[1] - ka + .2, 0); carpisma.kutu(mx, mz, w, e * 1.5, Math.atan2(-dz, dx), zem, b[1] - ka, 'Köprü ayağı'); }
    }
    seritler.ekle(p.map(q => [q[0], q[1] + .12, q[2]]), k.genislik, k.tur === 'demiryolu' ? 2 : k.genislik > 9 ? 1 : 0, .06);
  }
}
