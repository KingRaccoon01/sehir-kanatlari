// Eyfel Kulesi: dört eğik kafes ayak, kemerler, üç kat, gece altın ışık, tepe feneri ve parıltı.
import { Points, BufferGeometry, BufferAttribute, ShaderMaterial, AdditiveBlending, Mesh, DoubleSide } from 'three';
import { HAVA } from '../cekirdek/hava.js';
import { ara } from './_simge-pl-arac.js';

// yarı genişlik (dış yüz) ve ayak kalınlığı, yüksekliğe göre
const DIS = [[0, 62.4], [10, 57], [20, 51.6], [30, 46.6], [40, 41.9], [50, 37.9], [57.6, 35.2], [70, 30.9], [80, 27.8], [90, 25], [100, 22.6], [115.7, 19.3], [130, 16.3], [145, 13.8], [160, 11.8], [175, 10.2], [190, 9], [210, 7.7], [230, 6.7], [250, 5.8], [276, 4.9]], AYAK = [[0, 25.6], [20, 22.4], [40, 18.6], [57.6, 15.6], [80, 13.2], [115.7, 10.6], [145, 9.2], [175, 8.8], [190, 9]];
const w = y => ara(DIS, y), t = y => ara(AYAK, y), KOYU = [138, 112, 82], ORTA = [160, 131, 97], ACIK = [180, 149, 112], ALTIN = [255, 158, 52];

export function eyfelKur(m) {
  const Y = m.yakin, ku = Y ? 1 : 1.25; m.aydinlat(ALTIN, 0, 320, .8, 1.15); const kafes = r => m.boya('kafes', r), demir = r => m.boya('demir', r);
  // taş ayak kaideleri
  m.boya('tas', [206, 190, 160]); m.cevre(4, () => { const c = 62.4 - 12.8; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.kesik(c + a * 10.2, -4, c + b * 10.2, 7.4, 7.4, 5.4, 5.4, 7.2); m.kutu(c, -4, c, 26, 4.6, 26); });
  // bir yüz panosu: iki köşe hattı arasında çapraz ve yatay
  const pano = (A, B, C, D, e, ince) => { m.kiris(A, C, e, e * .7); m.kiris(B, D, e, e * .7); m.kiris(D, C, e, e * .8); if (ince && Y) { const o = (p, q) => p.map((v, i) => (v + q[i]) / 2), M = o(A, C), ab = o(A, D), cd = o(B, C), k = e * .5; m.kiris(ab, M, k); m.kiris(M, cd, k); for (const [p, q] of [[A, ab], [ab, D], [B, cd], [cd, C]]) m.kiris(o(p, q), o(p === A || p === B ? p : q, M), k * .8); } };
  const ayaklar = (ys, e, renk) => { for (let i = 1; i < ys.length; i++) { const a = ys[i - 1], b = ys[i]; m.cevre(4, () => {
    const K = y => { const d = w(y), k = w(y) - t(y); return [[d, y, d], [d, y, k], [k, y, k], [k, y, d]]; }, P = K(a), Q = K(b); demir(renk); for (let j = 0; j < 4; j++) m.kiris(P[j], Q[j], 1.25 * ku * (e > 1 ? 1 : .8)); kafes(renk); for (let j = 0; j < 4; j++) { const n = (j + 1) & 3; pano(P[j], P[n], Q[n], Q[j], e * ku, e > .9); } }); } };
  ayaklar([3, 14.5, 25.5, 36, 45.5, 54], 1.5, KOYU); ayaklar([62, 72, 81.5, 90.5, 99, 107], 1.2, ORTA); ayaklar([119, 128, 137, 146, 155, 164, 173, 182, 190], .85, ORTA);
  // ayaklar arası çaprazlar (2. kat üstü)
  { const ys = [119, 137, 155, 173, 190]; kafes(ORTA); for (let i = 1; i < ys.length; i++) m.cevre(4, () => { const a = ys[i - 1], b = ys[i], ka = w(a) - t(a), kb = Math.max(.1, w(b) - t(b)); if (ka < 1) return; pano([-ka, a, w(a)], [ka, a, w(a)], [kb, b, w(b)], [-kb, b, w(b)], .8 * ku); }); }
  // tek gövde: 190-276
  { const ys = [190]; while (ys.at(-1) < 270) ys.push(Math.min(272, ys.at(-1) + w(ys.at(-1)) * (Y ? 1.02 : 1.6))); if (ys.at(-1) < 272) ys.push(272); for (let i = 1; i < ys.length; i++) m.cevre(4, () => { const a = ys[i - 1], b = ys[i], A = w(a), C = w(b); demir(ACIK); m.kiris([A, a, A], [C, b, C], 1.1 * ku); m.kiris([0, a, A], [0, b, C], .6 * ku); kafes(ACIK); for (const s of [-1, 1]) { const p = [[s * A, a, A], [0, a, A], [0, b, C], [s * C, b, C]]; pano(...p, .62 * ku); } }); }
  // asansör ve merdiven kuyusu
  kafes(KOYU); m.kiris([0, 116, 0], [0, 274, 0], 3.4, 3.4); demir(KOYU); for (const [a, b] of [[1.7, 1.7], [-1.7, 1.7], [1.7, -1.7], [-1.7, -1.7]]) m.kiris([a, 116, b], [a, 274, b], .4);
  // ayak içi asansör rayları
  if (Y) { demir(KOYU); m.cevre(4, () => { for (const [a, b] of [[3, 56], [62, 110]]) for (const d of [-2, 2]) { const p = y => w(y) - t(y) / 2; m.kiris([p(a) + d, a, p(a) - d], [p(b) + d, b, p(b) - d], .7); } }); }
  // kemerler (dört dış yüz): iki eğri arasında kafes + dikmeler
  m.cevre(4, () => {
    const R0 = 36.8, R1 = 40.4, cy = 2.2, N = Y ? 40 : 20, zz = y => w(y) + .15, n = (R, a) => { const y = cy + Math.sin(a) * R; return [Math.cos(a) * R, y, zz(y)]; }; const a0 = .56, a1 = Math.PI - a0; demir(ORTA);
    for (let i = 0; i < N; i++) { const a = a0 + (a1 - a0) * i / N, b = a0 + (a1 - a0) * (i + 1) / N; demir(ORTA); m.kiris(n(R0, a), n(R0, b), 2.2, 1); m.kiris(n(R1, a), n(R1, b), 1.8, .9); kafes(ACIK); const A = n(R0, b), B = n(R0, a), C = n(R1, a), D = n(R1, b); m.dort(A, B, C, D, [0, 0, .5, 0, .5, 1, 0, 1]); if (Y) { demir(ORTA); m.kiris(B, C, .35); } }
    // kemer ile kiriş arası ince dikmeler
    kafes(ORTA); for (let i = 1; i < 24; i++) { const x = -34 + i / 24 * 68, y = cy + Math.sqrt(Math.max(0, R1 * R1 - x * x)); if (y < 50) { m.kiris([x, y, zz(y)], [x, 51, zz(51)], .5 * ku); } }
  });
  // kat kirişleri ve galeriler
  const kat = (y0, y1, h, galeri, delik) => {
    m.cevre(4, () => { const d = w(y0) + .2, D = h; for (const [y, e] of [[y0, 1.2], [y1, 1.4]]) { demir(ORTA); const q = ara([[y0, d], [y1, D]], y); m.kiris([-q, y, q], [q, y, q], e); } const n = Math.round(d / 2.6); for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n; kafes(ORTA); const A = [a * d, y0, d], B = [b * d, y0, d], C = [b * D, y1, D], E = [a * D, y1, D]; m.kiris(A, C, .75 * ku); m.kiris(B, E, .75 * ku); demir(ORTA); m.kiris(A, E, .5); } // iç yüz
      kafes(KOYU); const k = d - t(y0); if (k > 2) { m.dort([-d, y0, k], [d, y0, k], [d, y1, k], [-d, y1, k], [0, 0, Math.round(2 * d / 12), 0, Math.round(2 * d / 12), 1, 0, 1]); } });
    // döşeme (ortası boş) ve saçak
    demir(ACIK); const s = h - delik, o = (h + delik) / 2; for (const q of [-1, 1]) { m.kutu(0, y1, q * o, 2 * h, .9, s, { alt: true }); if (delik) m.kutu(q * o, y1, 0, s, .9, 2 * delik, { alt: true }); }
    // galeri: kemercikli korkuluk ve saçak
    m.cevre(4, () => { const z = h - .3; demir(ACIK); m.kutu(0, y1 + .9, z, 2 * h, 1.15, .25); m.kiris([-h, y1 + galeri, z - 1.2], [h, y1 + galeri, z - 1.2], 3, .35); const n = Math.round(h / (Y ? 1.4 : 3)); for (let i = 0; i <= n; i++) { const x = -h + 2 * h * i / n; m.kiris([x, y1 + 1, z], [x, y1 + galeri, z], .28); } });
  };
  kat(50.5, 57.6, 35.6, 5, 13); kat(107.5, 115.2, 20.6, 4.2, 0);
  // isim frizi
  demir(ACIK); m.cevre(4, () => m.kutu(0, 55.6, 35.7, 71.4, 1.5, .5));
  // 1. kat pavyonları, 2. kat üst balkonu
  m.boya('cam', [150, 96, 70], .8); for (const [x, z, a, b] of [[0, 23.5, 26, 11], [0, -23.5, 26, 11], [24, 0, 11, 24], [-24, 0, 11, 24]]) m.kesik(x, 58.5, z, a, b, a - 1, b - 1, 5.2);
  demir(ACIK); m.kutu(0, 119.6, 0, 33, .6, 33, { alt: true }); m.boya('cam', [140, 104, 76], .7); m.kutu(0, 116, 0, 26, 3.6, 26); m.cevre(4, () => { demir(ACIK); m.kutu(0, 120.2, 16.3, 32.8, 1.1, .2); });
  // ara kat
  demir(ORTA); m.kutu(0, 195.5, 0, 17.6, .7, 17.6, { alt: true }); m.cevre(4, () => m.kutu(0, 196.2, 8.7, 17.6, 1.1, .2));
  // 3. kat: payandalar, kapalı ve açık balkon, tepe
  demir(ACIK); m.cevre(4, () => { for (const x of [-4.4, -1.5, 1.5, 4.4]) m.kiris([x, 268, 5], [x * 1.6, 275.4, 8.2], .45); }); m.kesik(0, 273.5, 0, 11, 11, 17, 17, 2.2, { alt: true }); m.boya('cam', [172, 140, 104], 1); m.kutu(0, 275.7, 0, 16.4, 3.1, 16.4); demir(ACIK); m.kutu(0, 278.8, 0, 17.2, .6, 17.2, { alt: true }); kafes(ACIK); m.kutu(0, 279.4, 0, 16.6, 2.6, 16.6, { ust: false }); m.boya('demir', ORTA); m.kutu(0, 279.4, 0, 9.4, 4.4, 9.4);
  m.kesik(0, 283.8, 0, 13, 13, 8.4, 8.4, 1.4); m.cevre(4, () => { const l = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; l.push([4 * Math.cos(a) + .4, 285 + 9.5 * Math.sin(a), 0]); } m.it({ don: Math.PI / 4 }, () => m.boru(l, .7)); }); m.donel(0, 0, [[2.6, 285], [2.6, 290], [3.2, 290.4], [3.2, 291.2]], 12); m.donel(0, 0, [[2.2, 294], [2.6, 295], [2.6, 298], [1.5, 300], [0, 300.6]], 12); m.kutu(0, 299, 0, 1.9, 11, 1.9); kafes(ORTA); m.kiris([0, 300, 0], [0, 318, 0], 1.5 * ku, 1.5 * ku); demir(ACIK); for (let y = 302; y < 318; y += 3.2) m.kutu(0, y, 0, 2.6, .5, 2.6); m.boya('duz', [226, 222, 214]); m.kiris([0, 317, 0], [0, 330, 0], .55 * ku);

  // çarpışma
  for (let y = -3; y < 54; y += 3) { const a = Math.max(0, y + 1.5), T = t(a) + .6, c = w(a) - T / 2 + .3; for (const p of [-1, 1]) for (const q of [-1, 1]) m.engelKutu(p * c, q * c, T, T, y, y + 3); }
  for (let y = 54; y < 190; y += 4) { const T = t(y + 2) + .5, c = w(y + 2) - T / 2 + .25; if (w(y) - t(y) < 5) { m.engelKutu(0, 0, 2 * w(y + 2), 2 * w(y + 2), y, y + 4); continue; } for (const p of [-1, 1]) for (const q of [-1, 1]) m.engelKutu(p * c, q * c, T, T, y, y + 4); }
  m.engelKutu(0, 0, 3.8, 3.8, 116, 190); for (let y = 190; y < 272; y += 8) m.engelKutu(0, 0, 2 * w(y + 3), 2 * w(y + 3), y, y + 8);
  for (const q of [-1, 1]) { m.engelKutu(0, q * 24.3, 71.2, 22.6, 50.5, 63); m.engelKutu(q * 24.3, 0, 22.6, 26, 50.5, 63); } m.engelKutu(0, 0, 41.2, 41.2, 107.5, 120.5); m.engelKutu(0, 0, 17.6, 17.6, 195, 197.5); m.engelKutu(0, 0, 17.2, 17.2, 273, 284); m.engelKoni(0, 0, 4.5, 1, 284, 303); m.engelCizgi([0, 300, 0], [0, 329, 0], .9);
  m.cevre(4, () => { let o = null; for (let i = 0; i <= 14; i++) { const a = .56 + (Math.PI - 1.12) * i / 14, y = 2.2 + Math.sin(a) * 38.6, n = [Math.cos(a) * 38.6, y, w(y)]; if (o) m.engelCizgi(o, n, 2); o = n; } });
  m.lamba(0, 331, 0, [4, .2, .1], 1);
}

/** Gece: tepe feneri (iki dönen huzme) ve parıltı (20 bin lamba yerine 3 bin nokta). Gündüz null döner. */
export function eyfelIsik(s, x, y, z, yon) {
  if (s.saat === 'gunduz') return null; const c = Math.cos(yon), n = Math.sin(yon), N = 3000, P = new Float32Array(N * 3), T = new Float32Array(N), r = i => { const q = Math.sin(i * 91.7 + 3.1) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < N; i++) { const h = Math.pow(r(i), 1.25) * 292 + 4, d = w(Math.min(276, h)), k = Math.max(0, d - t(Math.min(190, h))), yuz = Math.floor(r(i + .3) * 4), ic = h < 190 ? k : 0, a = (r(i + .7) < .5 ? -1 : 1) * (ic + r(i + .1) * (d - ic)), [u, v] = [[a, d], [d, a], [-a, -d], [-d, -a]][yuz]; P[i * 3] = u * c + v * n; P[i * 3 + 1] = h; P[i * 3 + 2] = -u * n + v * c; T[i] = r(i + .9); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('aT', new BufferAttribute(T, 1)); const uZ = { value: 0 }, uP = { value: 0 }, uB = { value: 1080 }, ortak = { transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false };
  const noktalar = new Points(g, new ShaderMaterial({ ...ortak, uniforms: { ...HAVA.uniforms, uZ, uP, uB }, vertexShader: 'attribute float aT; uniform float uZ, uP, uB; varying float vG; varying vec3 vD; void main() { vec4 d = modelMatrix*vec4(position, 1.); vD = d.xyz; vec4 g = viewMatrix*d; float an = floor(uZ*9. + aT*37.), s = fract(sin(an*12.9898 + aT*7823.3)*43758.5453); vG = step(.9, s)*uP; gl_Position = projectionMatrix*g; gl_PointSize = vG > 0. ? clamp(uB*1.5/-g.z, 1.6, 26.) : 0.; if (vG <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: HAVA.glsl + 'varying float vG; varying vec3 vD; void main() { vec2 p = gl_PointCoord*2. - 1.; float r = max(0., 1. - length(p)), h = max(0., 1. - abs(p.x)*9.)*max(0., 1. - abs(p.y)) + max(0., 1. - abs(p.y)*9.)*max(0., 1. - abs(p.x)); gl_FragColor = vec4(vec3(1., .95, .85)*(r*r*r*9. + h*2.5)*vG*havaGecirgenligi(vD - cameraPosition), 1.); }' }));
  noktalar.position.set(x, y, z); noktalar.frustumCulled = false; noktalar.visible = false; s.kok.add(noktalar);
  const V = [], K = []; const ek = (yo, e1, e2) => { const i = V.length / 3; for (const [d, q] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { const L = d * 2600, R = 5 + d * 170; V.push(yo * L + e1 * 0, q * R * e2 - d * 30, q * R * e1); K.push(d, q * R); } return [i, i + 1, i + 2, i, i + 2, i + 3]; }, D = []; for (const yo of [-1, 1]) for (const a of [0, Math.PI / 3, 2 * Math.PI / 3]) D.push(...ek(yo, Math.cos(a), Math.sin(a)));
  const hg = new BufferGeometry(); hg.setAttribute('position', new BufferAttribute(new Float32Array(V), 3)); hg.setAttribute('aK', new BufferAttribute(new Float32Array(K), 2)); hg.setIndex(D); const uG = { value: s.gece ? 1 : .15 };
  const huzme = new Mesh(hg, new ShaderMaterial({ ...ortak, side: DoubleSide, uniforms: { ...HAVA.uniforms, uG }, vertexShader: 'attribute vec2 aK; varying vec2 vK; varying vec3 vD; void main() { vK = aK; vec4 d = modelMatrix*vec4(position, 1.); vD = d.xyz; gl_Position = projectionMatrix*viewMatrix*d; }', fragmentShader: HAVA.glsl + 'varying vec2 vK; varying vec3 vD; uniform float uG; void main() { float k = max(0., 1. - abs(vK.y)/(5. + 170.*max(vK.x, 0.))); /* MSAA dış değerlemesi eksiye taşar, pow NaN verir */ vec3 bak = normalize(vD - cameraPosition); float yuz = dot(normalize(cross(dFdx(vD), dFdy(vD)) + 1e-9), bak); /* yandan görülen düzlem ince çizgi, eksenden bakış parlak nokta olmasın */ gl_FragColor = vec4(vec3(1., .93, .78)*k*k*(3. - 2.*k)*yuz*yuz*pow(max(0., 1. - vK.x), 2.)*smoothstep(0., .03, vK.x)*.09*uG*havaGecirgenligi(vD - cameraPosition), 1.); }' }));
  huzme.position.set(x, y + 296, z); huzme.frustumCulled = false; s.kok.add(huzme); let zaman = 0;
  return { kare(dt) { zaman += dt; uZ.value = zaman; uB.value = s.cizer.domElement.height; huzme.rotation.y = zaman * .32; const f = s.gece ? zaman % 75 : 99; uP.value = f < 25 ? Math.min(1, f, (25 - f)) : 0; noktalar.visible = uP.value > 0; } }; // gerçekte saat başı 5 dk; oyunda 75 sn'de bir 25 sn
}
