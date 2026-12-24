// Şehir zemini: uzaklık ızgarasından yol/kaldırım/park çizen arazi, su, rıhtım duvarı, yol çizgileri ve ufka kadar uzanan kaba çevre.
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, DataTexture, RGBAFormat, RepeatWrapping, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, Color } from 'three';
import { suMalzemesi } from '../cekirdek/su.js';
import { YARI, HUCRE, N, ADIM, KN, KANAL, fbm, ss, rast2 } from './_sehir-alan.js';

let gurultuVerisi = null;
/** Döşenebilir 4 kanallı gürültü: R yumuşak, G ince, B lekeli, A tane. */
function gurultuDokusu(n = 512) {
  if (!gurultuVerisi) {
    const v = gurultuVerisi = new Uint8Array(n * n * 4), kat = (f, t) => { const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = rast2(i + t * 131, t); return (x, y) => { const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), p = (i + 1) % f, q = (j + 1) % f; return (g[j * f + i] * (1 - u) + g[j * f + p] * u) * (1 - w) + (g[q * f + i] * (1 - u) + g[q * f + p] * u) * w; }; };
    const O = [4, 8, 16, 32, 64, 128, 256].map((f, i) => kat(f, i + 3)), L = [8, 24, 72, 200].map((f, i) => kat(f, i + 20));
    for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const o = O.map(f => f(x, y)); v[k] = 255 * (o[0] * .5 + o[1] * .25 + o[2] * .15 + o[3] * .1); v[k + 1] = 255 * (o[3] * .35 + o[4] * .3 + o[5] * .2 + o[6] * .15); const l = L[0](x, y) * .4 + L[1](x, y) * .3 + L[2](x, y) * .2 + L[3](x, y) * .1; v[k + 2] = 255 * ss(l, .3, .7); v[k + 3] = 255 * rast2(x * 1.3 + 5, y * 1.7); }
  }
  const t = new DataTexture(gurultuVerisi, n, n, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const izgaraDokusu = (veri, n, aniz) => { const t = new DataTexture(veri, n, n, RGBAFormat); t.wrapS = t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniz; t.needsUpdate = true; return t; };
const hex = h => { const c = new Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

/** palet: { zemin, zemin2, avlu, kaldirim, asfalt, yaya, cim, orman } sRGB hex; bahce 0..1 (avlu yeşilliği) */
export function zeminDokulari(alan, aniz) { return { harita: izgaraDokusu(alan.veri, N, Math.min(8, aniz)), yogun: izgaraDokusu(alan.yogun, 2048, 4), gurultu: gurultuDokusu() }; }

const DUNYA_VS = s => 'varying vec3 vDunya;\n' + s.replace('#include <project_vertex>', '#include <project_vertex>\nvDunya = (modelMatrix*vec4(transformed, 1.)).xyz;');
export function zeminMalzemesi(D, palet, golgeUzak) {
  const m = new MeshStandardMaterial({ roughness: .95 }), P = Object.fromEntries(Object.entries(palet).filter(([, v]) => typeof v === 'number' && v > 1).map(([k, v]) => [k, hex(v)]));
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uHarita: { value: D.harita }, uYogun: { value: D.yogun }, uGur: { value: D.gurultu } }); s.vertexShader = DUNYA_VS(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vDunya; uniform sampler2D uHarita, uYogun, uGur; float puruz; vec4 yogun; float disari;
      void main() { vec2 uvH = (vDunya.xz + ${YARI}.)/${2 * YARI}.; vec4 uz = (texture2D(uHarita, uvH)*255. - 128.)/8.; if (uz.b > 0.) discard; yogun = texture2D(uYogun, uvH);`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 p = vDunya.xz; float pk = max(length(dFdx(p)), length(dFdy(p))), w = clamp(pk*.6, .04, 9.), yakin = 1. - smoothstep(.08, .45, pk), orta = 1. - smoothstep(.6, 3., pk);
      vec4 g1 = texture2D(uGur, p/610.), g2 = texture2D(uGur, p/83.), g3 = texture2D(uGur, p/11.), g4 = texture2D(uGur, p/2.3);
      #define ORT(a, b) smoothstep(-w, w, a - (b))
      float ince = mix(.5, g3.g, orta), tane = mix(.5, g4.g, yakin);
      // avlu ve meydan: yoğunluğa göre taş döşeme, toprak, küçük bahçe
      vec3 c = mix(${P.zemin}, ${P.zemin2}, smoothstep(.35, .65, g1.b*.5 + g2.r*.5)); vec2 ks = abs(fract(p/1.2) - .5); float derz = smoothstep(.46, .49, max(ks.x, ks.y))*yakin;
      c = mix(c, ${P.avlu}, smoothstep(.15, .5, yogun.r)*.7); c *= (.8 + .4*ince)*(.9 + .2*tane); c *= 1. - .22*derz;
      float bahce = smoothstep(.5, .62, g2.b*.55 + g1.g*.45 + ${(palet.bahce - .5).toFixed(2)})*(1. - smoothstep(.3, .7, yogun.r)*.75)*smoothstep(3.4, 6., -uz.r);
      vec3 cim = mix(${P.cim}, ${P.cim}*vec3(1.35, 1.18, .8), smoothstep(.35, .75, g2.r*.6 + g1.r*.4))*(.72 + .56*mix(.5, g3.g, orta))*(.82 + .36*tane);
      c = mix(c, cim*.92, bahce);
      // park: çim, içinde yürüyüş yolu izleri
      float yesil = ORT(uz.g, 0.); vec3 park = mix(cim, ${P.orman}*(.7 + .6*ince), smoothstep(.45, .62, g1.b*.5 + g2.b*.5)*.55);
      float patika = smoothstep(.030, .012, abs(texture2D(uGur, p/420. + .37).r - .5))*orta; park = mix(park, ${P.yaya}*.9, patika*.8*smoothstep(1., 4., uz.g)); c = mix(c, park, yesil);
      // yaya alanı
      float yaya = ORT(uz.a, 0.); vec2 dk = abs(fract(p*mat2(.8, .6, -.6, .8)/.9) - .5); c = mix(c, ${P.yaya}*(.84 + .32*ince)*(1. - .2*smoothstep(.45, .49, max(dk.x, dk.y))*yakin), yaya*(1. - .0*yesil));
      // kaldırım, bordür, asfalt
      float kal = ORT(uz.r, -3.1)*(1. - yesil*.55); vec2 kd = abs(fract(p/.75) - .5); c = mix(c, ${P.kaldirim}*(.86 + .28*ince)*(1. - .16*smoothstep(.44, .49, max(kd.x, kd.y))*yakin), kal);
      c = mix(c, ${P.kaldirim}*1.22, ORT(uz.r, -.28)*mix(.4, 1., orta)); float yol = ORT(uz.r, 0.);
      vec3 asf = ${P.asfalt}*(.82 + .36*ince)*(.88 + .24*tane)*(.92 + .22*smoothstep(.4, .7, g2.b)); asf *= 1. - .22*smoothstep(1.3, 0., uz.r)*orta; c = mix(c, asf, yol); puruz = mix(.95, .82 - .12*g2.b, yol);
      // kıyı bordürü
      c = mix(c, ${P.kaldirim}*.9, ORT(uz.b, -3.2)*(1. - yol));
      diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = puruz;')
      .replace('#include <emissivemap_fragment>', `if (GECE > .05) totalEmissiveRadiance += diffuseColor.rgb*vec3(1., .60, .28)*yogun.g*(1.9 + .9*yol)*GECE;`)
      .replace('#include <aomap_fragment>', `float kap = 1. - .6*smoothstep(.12, .75, yogun.r); reflectedLight.indirectDiffuse *= kap; reflectedLight.indirectSpecular *= kap; float ug = smoothstep(${(golgeUzak * .75).toFixed(0)}., ${golgeUzak.toFixed(0)}., length(vDunya - cameraPosition)); reflectedLight.directDiffuse *= 1. - ug*.62*smoothstep(.12, .6, yogun.r);`);
  };
  return m;
}

export function araziKur(alan, malzeme) {
  const kok = new Group(), P0 = 96, K = alan.kara, H = (i, j) => K[Math.min(KN - 1, Math.max(0, j)) * KN + Math.min(KN - 1, Math.max(0, i))];
  for (let pj = 0; pj < KN - 1; pj += P0) for (let pi = 0; pi < KN - 1; pi += P0) {
    const n = P0 + 1, P = new Float32Array(n * n * 3), Nr = new Float32Array(n * n * 3), I = []; let karada = false;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) { const a = pi + i, b = pj + j, dx = H(a - 1, b) - H(a + 1, b), dz = H(a, b - 1) - H(a, b + 1), u = Math.hypot(dx, 2 * ADIM, dz); P[k] = i * ADIM; P[k + 1] = H(a, b); P[k + 2] = j * ADIM; Nr[k] = dx / u; Nr[k + 1] = 2 * ADIM / u; Nr[k + 2] = dz / u; }
    for (let j = 0; j < P0; j++) for (let i = 0; i < P0; i++) { const x = (pi + i) * ADIM - YARI, z = (pj + j) * ADIM - YARI; let suda = true; for (const [a, b] of [[0, 0], [.33, 0], [.66, 0], [1, 0], [0, .33], [.33, .33], [.66, .33], [1, .33], [0, .66], [.33, .66], [.66, .66], [1, .66], [0, 1], [.33, 1], [.66, 1], [1, 1]]) if (alan.uzaklik(KANAL.su, x + a * ADIM, z + b * ADIM) < 9) { suda = false; break; } if (suda) continue; karada = true; const q = j * n + i, s = q + n; I.push(q, s, q + 1, q + 1, s, s + 1); }
    if (!karada) continue; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(Nr, 3)); g.setIndex(I); const m = new Mesh(g, malzeme); m.position.set(pi * ADIM - YARI, 0, pj * ADIM - YARI); m.receiveShadow = true; kok.add(m);
  }
  return kok;
}

/** Su: yalnız su olan hücreler; yüzey kotu akarsuda değişir. */
export function suKur(alan, D, { renk, dalga }) {
  const m = suMalzemesi({ renk, dalgaBoyu: dalga }), once = m.onBeforeCompile;
  m.onBeforeCompile = s => {
    once(s); Object.assign(s.uniforms, { uHarita: { value: D.harita }, uYogun: { value: D.yogun } }); s.vertexShader = DUNYA_VS(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('p.yx/61.', 'p*mat2(.42, .55, -.55, .42)/41.').replace('p/240.', 'p*mat2(.9, -.44, .44, .9)/190.').replace('- 2.008)*.16', '- 2.008)*.16*mix(1., .55, smoothstep(300., 4000., uzakD))').replace('uniform sampler2D uDalga;', 'varying vec3 vDunya; uniform sampler2D uHarita, uYogun; uniform sampler2D uDalga;')
      .replace('#include <map_fragment>', `vec2 uvS = (vDunya.xz + ${YARI}.)/${2 * YARI}.; float kiyi = (texture2D(uHarita, uvS).b*255. - 128.)/8.; diffuseColor.rgb = mix(diffuseColor.rgb*vec3(1.5, 1.45, 1.2) + .012, diffuseColor.rgb, smoothstep(0., 15., kiyi));`)
      // şehir ışıklarının dalgada uzayan yansıması: yansıyan ışın boyunca lamba ızgarasını örnekle
      .replace('#include <emissivemap_fragment>', /* glsl */`if (GECE > .05) { vec3 bk = normalize(vDunya - cameraPosition), nn = normalize(vec3(egimD.x*1.3, 1., egimD.y*1.3)), rr = reflect(bk, nn); rr.y = abs(rr.y); vec2 yd = normalize(rr.xz + 1e-5); float eg = rr.y/max(length(rr.xz), 1e-3), fr = .03 + .97*pow(1. - clamp(dot(-bk, nn), 0., 1.), 5.), tp = 0.; float t = 16.;
        for (int i = 0; i < 6; i++) { float yk = eg*t; tp += texture2D(uYogun, uvS + yd*t/${2 * YARI}.).g*exp(-yk/16.)*(.6 + .4*float(i)*.3); t *= 1.75; } totalEmissiveRadiance += vec3(1., .62, .3)*tp*fr*3.6*GECE + vec3(1., .6, .3)*texture2D(uYogun, uvS).g*.02*GECE; }`);
  };
  const kok = new Group(), P0 = 96;
  for (let pj = 0; pj < KN - 1; pj += P0) for (let pi = 0; pi < KN - 1; pi += P0) {
    const no = new Map(), P = [], Nr = [], I = [], kose = (i, j) => { const a = j * KN + i; if (!no.has(a)) { no.set(a, P.length / 3); P.push((i - pi) * ADIM, alan.su[a], (j - pj) * ADIM); Nr.push(0, 1, 0); } return no.get(a); };
    for (let j = pj; j < Math.min(KN - 1, pj + P0); j++) for (let i = pi; i < Math.min(KN - 1, pi + P0); i++) { let var_ = false; for (let b = 0; b <= 8 && !var_; b++) for (let a = 0; a <= 8 && !var_; a++) var_ = alan.uzaklik(KANAL.su, i * ADIM - YARI + a * 4, j * ADIM - YARI + b * 4) > -2; if (!var_) continue; const q = kose(i, j), r = kose(i + 1, j), s = kose(i, j + 1), t = kose(i + 1, j + 1); I.push(q, s, r, r, s, t); }
    if (!I.length) continue; const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(Nr), 3)); g.setIndex(I); const o = new Mesh(g, m); o.position.set(pi * ADIM - YARI, 0, pj * ADIM - YARI); o.receiveShadow = true; kok.add(o);
  }
  return kok;
}

/** Kıyı çizgisini uzaklık ızgarasından çıkarır (yürüyen kareler): rıhtım duvarı ve taş kenar. */
export function rihtimKur(alan, yapi, malzeme, renk) {
  const V = alan.veri, k = KANAL.su, tas = malzeme.no('tas'), bet = malzeme.no('beton'), U = (i, j) => V[(j * N + i) * 4 + k] - 128 + .01, mer = i => (i + .5) * HUCRE - YARI; let boy = 0; yapi.H = 100;
  const egim = (x, z) => { const e = 3, gx = alan.uzaklik(k, x + e, z) - alan.uzaklik(k, x - e, z), gz = alan.uzaklik(k, x, z + e) - alan.uzaklik(k, x, z - e), L = Math.hypot(gx, gz) || 1; return [-gx / L, -gz / L]; }; // karaya doğru
  const parca = (ax, az, bx, bz) => { // karaya doğru yön, ax->bx'in sol/sağına göre sırala
    if (Math.hypot(bx - ax, bz - az) < .05) return; const [ux, uz] = egim(ax, az), [vx, vz] = egim(bx, bz); if ((bz - az) * ux - (bx - ax) * uz > 0) { parcaYaz(bx, bz, ax, az, vx, vz, ux, uz); } else parcaYaz(ax, az, bx, bz, ux, uz, vx, vz); };
  const parcaYaz = (ax, az, bx, bz, ux, uz, vx, vz) => {
    const ka = alan.karaKotu(ax, az) + .14, kb = alan.karaKotu(bx, bz) + .14, sa = Math.min(alan.suKotu(ax, az), alan.suKotu(bx, bz)) - 1.5, L = Math.hypot(bx - ax, bz - az), u0 = boy % 64; boy += L; yapi.yer(ax, az).boya(tas, renk, 40); yapi.duvar(ax, az, bx, bz, sa, ka, kb, sa, u0, u0 + L);
    const g = 1.7; yapi.boya(bet, renk.map(v => Math.min(255, v * 1.12)), 40); yapi.dortgen(ax, ka, az, bx, kb, bz, bx + vx * g, alan.karaKotu(bx + vx * g, bz + vz * g) + .1, bz + vz * g, ax + ux * g, alan.karaKotu(ax + ux * g, az + uz * g) + .1, az + uz * g, u0, 0, u0 + L, 0, u0 + L, g, u0, g); };
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const q = (j * N + i) * 4 + k, bu = V[q]; if (bu < 84 || bu > 172) continue; // eğim 8/m: sıfırdan bir hücre uzakta kenar olamaz
    const a = U(i, j), b = U(i + 1, j), c = U(i + 1, j + 1), d = U(i, j + 1), s = (a > 0) + (b > 0) * 2 + (c > 0) * 4 + (d > 0) * 8; if (s === 0 || s === 15) continue;
    const x = mer(i), z = mer(j), h = HUCRE, ust = [x + h * a / (a - b), z], sag = [x + h, z + h * b / (b - c)], alt = [x + h * d / (d - c), z + h], sol = [x, z + h * a / (a - d)], C = (p, r) => parca(p[0], p[1], r[0], r[1]);
    switch (s) { case 1: case 14: C(sol, ust); break; case 2: case 13: C(ust, sag); break; case 4: case 11: C(sag, alt); break; case 8: case 7: C(alt, sol); break; case 3: case 12: C(sol, sag); break; case 6: case 9: C(ust, alt); break; case 5: C(sol, ust); C(sag, alt); break; case 10: C(ust, sag); C(alt, sol); break; }
  }
}

/** Yol çizgileri ve demiryolu: araziye oturan şeritler. serit: { nokta:[x,y?,z..], ... } */
export class Seritler {
  parca = new Map();
  constructor(alan) { this.alan = alan; }
  /** nokta: [[x,y,z]...], en m, tur: 0 iki yön kesik, 1 çok şerit, 2 ray, 3 yaya geçidi */
  ekle(nokta, en, tur, kaydir = .09) {
    if (nokta.length < 2) return; const [x0, , z0] = nokta[nokta.length >> 1], i = Math.floor(x0 / 2048), j = Math.floor(z0 / 2048), a = i + ',' + j; let k = this.parca.get(a); if (!k) this.parca.set(a, k = { x: (i + .5) * 2048, z: (j + .5) * 2048, P: [], U: [], I: [] }); let yolBoyu = 0, b0 = k.P.length / 3;
    for (let q = 0; q < nokta.length; q++) { const [x, y, z] = nokta[q], o = nokta[Math.max(0, q - 1)], s = nokta[Math.min(nokta.length - 1, q + 1)]; let tx = s[0] - o[0], tz = s[2] - o[2]; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L; if (q) yolBoyu += Math.hypot(x - o[0], z - o[2]);
      for (const y_ of [-1, 1]) { const X = x - tz * y_ * en / 2, Z = z + tx * y_ * en / 2; k.P.push(X - k.x, (y ?? this.alan.karaKotu(X, Z)) + kaydir, Z - k.z); k.U.push(y_ * en / 2, yolBoyu, en, tur); } if (q) { const v = b0 + q * 2; k.I.push(v - 2, v, v - 1, v - 1, v, v + 1); } }
  }
  bitir(D) {
    const m = new MeshStandardMaterial({ roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), kok = new Group();
    m.onBeforeCompile = s => {
      s.uniforms.uYogun = { value: D.yogun }; s.uniforms.uGur = { value: D.gurultu }; s.vertexShader = 'attribute vec4 aS; varying vec4 vS;\n' + DUNYA_VS(s.vertexShader).replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vS; varying vec3 vDunya; uniform sampler2D uYogun, uGur;\nvoid main() {').replace('#include <map_fragment>', /* glsl */`
        float x = vS.x, y = vS.y, e = vS.z*.5, wx = max(fwidth(x), .02), wy = max(fwidth(y), .02), al = 0.; vec3 c = vec3(.78, .77, .72); float eski = .55 + .45*texture2D(uGur, vDunya.xz/7.).g;
        #define CIZGI(m, g) (1. - smoothstep(g - wx*.5, g + wx*.5 + .001, abs(x - (m))))*min(1., (g)*2./wx)
        float kesik = smoothstep(.0, wy, mod(y, 9.) - 5.)*(1. - smoothstep(9. - wy, 9., mod(y, 9.)));
        if (vS.w < .5) al = CIZGI(0., .08)*kesik;
        else if (vS.w < 1.5) { float se = vS.z > 11. ? 3.3 : vS.z*.5; al = CIZGI(0., .1); for (float q = 1.; q < 5.; q++) if (q*se < e - 1.2) al = max(al, max(CIZGI(q*se, .07), CIZGI(-q*se, .07))*kesik); al = max(al, max(CIZGI(e - .45, .07), CIZGI(.45 - e, .07))*.8); }
        else if (vS.w < 2.5) { float ay = abs(abs(x) - .7175), ray = 1. - smoothstep(.05, .05 + wx, ay), tr = smoothstep(0., wy, mod(y, .65) - .4)*step(abs(x), 1.3); float ko = 1. - smoothstep(e - .8, e, abs(x)); c = mix(vec3(.17, .15, .13)*(.7 + .6*eski), vec3(.10, .085, .07), tr*(1. - smoothstep(.2, .6, wy))*.8); c = mix(c, vec3(.42, .40, .38), ray*min(1., .1/wx)); al = ko*.97; eski = 1.; }
        else al = step(.5, fract(x/1.0))*(1. - smoothstep(.6, 1.6, wx));
        diffuseColor = vec4(c, al*eski); if (diffuseColor.a < .01) discard;`)
        .replace('#include <emissivemap_fragment>', `if (GECE > .05) totalEmissiveRadiance += diffuseColor.rgb*vec3(1., .62, .3)*texture2D(uYogun, (vDunya.xz + ${YARI}.)/${2 * YARI}.).g*2.*GECE;`);
    };
    for (const k of this.parca.values()) { const g = new BufferGeometry(), n = k.P.length / 3, Nr = new Float32Array(n * 3); for (let i = 1; i < Nr.length; i += 3) Nr[i] = 1; g.setAttribute('position', new BufferAttribute(new Float32Array(k.P), 3)); g.setAttribute('normal', new BufferAttribute(Nr, 3)); g.setAttribute('aS', new BufferAttribute(new Float32Array(k.U), 4)); g.setIndex(k.I); const o = new Mesh(g, m); o.position.set(k.x, 0, k.z); o.receiveShadow = true; o.renderOrder = 1; kok.add(o); }
    return kok;
  }
}

/** Veri alanının dışındaki kotlar. ham: veri ızgarası; dışında şehre özgü yumuşak arazi. */
export function uzakKotKur(v, disSu, { taban, tepe, olcek = 2600, deniz = 0 }) {
  const { x0, z0, adim, nx, nz } = v.yukseklik, x1 = x0 + (nx - 1) * adim, z1 = z0 + (nz - 1) * adim, { minX, maxX, minZ, maxZ } = v.sinir;
  return (x, z) => { const px = Math.max(x0 - x, x - x1, 0), pz = Math.max(z0 - z, z - z1, 0), d = Math.hypot(px, pz); let h = v.h(x, z); if (d > 0) h += (taban + (fbm(x / olcek + 40, z / olcek) - .42) * tepe * 2 - h) * ss(d, 0, 2600);
    if (x > minX && x < maxX && z > minZ && z < maxZ) return h; const s = disSu(x, z); if (s > 0) return deniz; return s > -320 ? Math.min(Math.max(h, deniz + 2), deniz + 2.2 + (-s) * .16) : Math.max(h, deniz + 2); };
}

/** Ufka uzanan çevre: seyrek ızgara, kaba su/yeşil haritası ve gürültüden çatı-sokak dokusu. */
export function uzakKur(disSu, uzakKot, D, palet, suRengi, { deniz = 0, kirlik = 11000, kirRenk = 0x5d6a42, catiRenk }) {
  const M = 512, B = 49152, v = new Uint8Array(M * M * 4); for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k += 4) { const x = (i + .5) / M * B - B / 2, z = (j + .5) / M * B - B / 2, s = disSu(x, z), r = Math.hypot(x, z); v[k] = Math.max(0, Math.min(255, 128 + s / 1.6)); v[k + 1] = 255 * Math.min(1, ss(r + (fbm(x / 3000, z / 3000) - .5) * 14000, kirlik, kirlik * 1.9) + ss(fbm(x / 900 + 31, z / 900), .6, .68)); v[k + 2] = 255 * ss(fbm(x / 1500 + 11, z / 1500 + 9), .35, .65); v[k + 3] = 255; }
  const doku = izgaraDokusu(v, M, 4), koor = []; for (let d = 60000, a = 6500; d > YARI + 300; d = d - a < YARI + 300 ? 0 : d - a, a = Math.max(300, a * .74)) koor.push(-d); const e = 16; for (let i = 0; i <= e; i++) koor.push(-(YARI - 40) + i * 2 * (YARI - 40) / e); for (let i = koor.length - e - 2; i >= 0; i--) koor.push(-koor[i]);
  const n = koor.length, P = new Float32Array(n * n * 3), I = [], g = new BufferGeometry(); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) { const x = koor[i], z = koor[j], r = Math.max(Math.abs(x), Math.abs(z)); P[k] = x; P[k + 1] = uzakKot(x, z) - (r < YARI + 10 ? 1.5 : 0); P[k + 2] = z; }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if (Math.max(Math.abs(koor[i] + koor[i + 1]), Math.abs(koor[j] + koor[j + 1])) / 2 < YARI - 60) continue; const q = j * n + i, s = q + n; I.push(q, s, q + 1, q + 1, s, s + 1); }
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new MeshStandardMaterial({ roughness: .95 }), kucuk = Object.fromEntries(Object.entries({ ...palet, su: suRengi, kir: kirRenk, cati: catiRenk }).filter(([, q]) => typeof q === 'number' && q > 1).map(([k, q]) => [k, hex(q)]));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uUzak: { value: doku }, uGur: { value: D.gurultu } }); s.vertexShader = DUNYA_VS(s.vertexShader); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vDunya; uniform sampler2D uUzak, uGur; float suO;\nvoid main() {')
    .replace('#include <map_fragment>', /* glsl */`vec2 p = vDunya.xz; vec4 u = texture2D(uUzak, p/${B}. + .5); if (max(abs(p.x), abs(p.y)) > ${B / 2}.) { u.g = 1.; } float sd = (u.r*255. - 128.)*1.6, wp = max(length(dFdx(p)), length(dFdy(p))); suO = smoothstep(-wp - 2., wp + 2., sd);
      vec4 a = texture2D(uGur, p/2100.), b = texture2D(uGur, p*mat2(.8, .6, -.6, .8)/390.), c4 = texture2D(uGur, p/97.); float sok = smoothstep(.42, .5, c4.r)*.6 + .4*c4.b; vec3 sehir = mix(${kucuk.cati}, ${kucuk.zemin}, smoothstep(.35, .7, b.b))*(.62 + .62*c4.g); sehir = mix(sehir, ${kucuk.asfalt}, (1. - sok)*.5); sehir = mix(sehir, ${kucuk.cim}, smoothstep(.55, .8, b.r + a.b*.3 - .1)*.6);
      vec3 kir = mix(${kucuk.kir}, ${kucuk.orman}, smoothstep(.4, .7, a.b*.6 + b.b*.4))*(.8 + .4*c4.g); vec3 c = mix(sehir, kir, u.g*.9); diffuseColor.rgb = mix(c, ${kucuk.su}, suO);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .3, suO);').replace('#include <normal_fragment_maps>', 'normal = normalize(mix(normal, (viewMatrix*vec4(0., 1., 0., 0.)).xyz, suO));')
    .replace('#include <emissivemap_fragment>', /* glsl */`if (GECE > .05) { float nk = texture2D(uGur, p/160.).a*.4 + texture2D(uGur, p/900.).a*.6; totalEmissiveRadiance += vec3(1., .62, .32)*(1. - suO)*(1. - u.g)*1.8*(.018 + .5*pow(nk, 9.) + .05*smoothstep(.5, .8, b.g))*GECE; }`)
    .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= mix(.72, 1., max(suO, u.g)); reflectedLight.indirectDiffuse *= mix(.7, 1., max(suO, u.g));'); };
  const o = new Mesh(g, m); o.receiveShadow = false; o.userData.doku = doku; return o;
}
