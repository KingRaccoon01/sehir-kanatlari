// Şehrin canlı katmanı: ağaçlar, sokak lambaları, akan trafik (konumu gölgelendirici hesaplar), tekneler.
import { Group, Mesh, Points, InstancedMesh, InstancedBufferGeometry, InstancedBufferAttribute, BufferGeometry, BufferAttribute, IcosahedronGeometry, OctahedronGeometry, CylinderGeometry, BoxGeometry, MeshStandardMaterial, MeshDepthMaterial, RGBADepthPacking, ShaderMaterial, AdditiveBlending, DataTexture, RGFormat, FloatType, NearestFilter, Sphere, Vector3, Matrix4, Quaternion, Color } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { HAVA } from '../cekirdek/hava.js';
import { YARI, ADIM, KN, KANAL, gur, rast2 } from './_sehir-alan.js';

const KARO = 1024;
/** Noktaları karolara böler. sinif: { ekle(x,z,...deger), karolar } */
class Kume { constructor(en, karo = KARO) { this.en = en; this.karo = karo; this.k = new Map(); } ekle(x, z, ...d) { const i = Math.floor(x / this.karo), j = Math.floor(z / this.karo), a = i + ',' + j; let k = this.k.get(a); if (!k) this.k.set(a, k = { x: (i + .5) * this.karo, z: (j + .5) * this.karo, v: [] }); k.v.push(...d); } get adet() { let t = 0; for (const k of this.k.values()) t += k.v.length / this.en; return t; } }

// --- ağaç
function agacGovdesi(ayrinti) {
  const parca = [], topla = (g, x, y, z, s, sy, t) => { g = mergeVertices(g.deleteAttribute('uv') && g.deleteAttribute('normal') ? g : g); const p = g.attributes.position, n = new Float32Array(p.count * 3), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const v = new Vector3().fromBufferAttribute(p, i).normalize(), r = .8 + .42 * gur(v.x * 2.2 + t * 3 + 9, v.y * 2.2 + v.z * 1.7 + 5); n.set([v.x, v.y * .9 + .25, v.z], i * 3); p.setXYZ(i, x + v.x * r * s, y + v.y * r * sy, z + v.z * r * s); const o = Math.max(.3, Math.min(1, .55 + .5 * v.y)); c.set([o, o, 0], i * 3); } g.setAttribute('normal', new BufferAttribute(n, 3)); g.setAttribute('color', new BufferAttribute(c, 3)); parca.push(g); };
  if (ayrinti === 2) { topla(new IcosahedronGeometry(1, 1), 0, 6, 0, 3.1, 3.3, 1); topla(new IcosahedronGeometry(1, 1), 1.7, 4.3, 1.1, 2.4, 2.2, 2); topla(new IcosahedronGeometry(1, 1), -1.6, 4.6, -1.3, 2.5, 2.4, 3); topla(new IcosahedronGeometry(1, 1), -.6, 4, 1.9, 2.1, 1.8, 4); } else topla(ayrinti < 0 ? new OctahedronGeometry(1, 0) : new IcosahedronGeometry(1, ayrinti), 0, 5, 0, ayrinti < 0 ? 4.1 : 3.6, 4, 1);
  if (ayrinti > 0) { const g = new CylinderGeometry(.14, .26, 3.4, 5, 1, true).translate(0, 1.7, 0); g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([.6, .6, 1], i * 3); g.setAttribute('color', new BufferAttribute(c, 3)); parca.push(g); }
  return mergeGeometries(parca);
}
const AGAC_VS = 'attribute vec4 aYer; attribute vec4 aTur;\n', AGAC_YER = `float aci = aTur.a*6.2832; mat2 dn = mat2(cos(aci), sin(aci), -sin(aci), cos(aci)); transformed.xz = dn*transformed.xz; transformed *= vec3(aYer.w, aYer.w*(.8 + aTur.a*.5), aYer.w); transformed += aYer.xyz;`;
/** kume: Kume(8): x,y,z,olcek, r,g,b,donus */
export function agaclariKur(kume) {
  const kok = new Group(), m = new MeshStandardMaterial({ roughness: .95, vertexColors: true }), dm = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  m.onBeforeCompile = s => { s.vertexShader = AGAC_VS + 'varying vec3 vR; varying vec3 vP; varying vec3 vC2;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'float ac0 = aTur.a*6.2832; vec3 objectNormal = normal; objectNormal.xz = mat2(cos(ac0), sin(ac0), -sin(ac0), cos(ac0))*objectNormal.xz;').replace('#include <begin_vertex>', `vec3 transformed = position; vP = position; vC2 = color; vR = pow(aTur.rgb, vec3(2.2)); ${AGAC_YER}`).replace('#include <color_vertex>', 'vColor = vec4(1.);');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vR; varying vec3 vP; varying vec3 vC2; float yp(vec3 p) { vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); vec4 h = vec4(0., 57., 113., 170.); float n = dot(i, vec3(1., 57., 113.)); vec4 a = fract(sin(n + h)*43758.5), b = fract(sin(n + h + 1.)*43758.5); vec4 m = mix(a, b, f.x); vec2 q = mix(m.xz, m.yw, f.y); return mix(q.x, q.y, f.z); }\nvoid main() {')
      .replace('#include <map_fragment>', 'float px = length(fwidth(vP)), yk = 1. - smoothstep(.1, .8, px), nr = mix(.5, yp(vP*2.3 + vR*40.)*.45 + yp(vP*7.1)*.55, 1. - smoothstep(.3, 1.6, px)); diffuseColor.rgb = vC2.b > .5 ? vec3(.10, .08, .06) : vR*vC2.r*(.45 + 1.1*nr);')
      .replace('#include <normal_fragment_maps>', 'if (vC2.b < .5) { vec3 g = vec3(yp(vP*6.1 + 7.), yp(vP*6.1 + 19.), yp(vP*6.1 + 31.)) - .5; normal = normalize(normal + g*1.5*yk); if (yk > .3 && abs(dot(normal, normalize(vViewPosition))) < .42*yp(vP*11.)) discard; }'); };
  dm.onBeforeCompile = s => { s.vertexShader = AGAC_VS + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; ${AGAC_YER}`); };
  const govde = [agacGovdesi(2), agacGovdesi(1), agacGovdesi(0), agacGovdesi(-1)];
  const kur = (v, X, Z, yari, detaylar) => { // detaylar: hangi ayrıntı düzeyleri kurulacak
    const n = v.length / 8, Y = new Float32Array(n * 4), T = new Uint8Array(n * 4); let en = 1e9, cok = -1e9; for (let i = 0; i < n; i++) { const q = i * 8; Y.set([v[q] - X, v[q + 1], v[q + 2] - Z, v[q + 3]], i * 4); en = Math.min(en, v[q + 1]); cok = Math.max(cok, v[q + 1]); T.set([v[q + 4], v[q + 5], v[q + 6], v[q + 7]], i * 4); }
    const ay = new InstancedBufferAttribute(Y, 4), at = new InstancedBufferAttribute(T, 4, true), grup = []; for (const d of detaylar) { const g0 = govde[d], g = new InstancedBufferGeometry(); g.index = g0.index; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, g0.attributes[a]); g.setAttribute('aYer', ay); g.setAttribute('aTur', at); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(0, (en + cok) / 2, 0), Math.hypot(yari * 1.4143 + 6, (cok - en) / 2 + 12)); const o = new Mesh(g, m); o.customDepthMaterial = dm; o.position.set(X, 0, Z); o.castShadow = o.receiveShadow = true; o.visible = false; kok.add(o); grup[d] = o; }
    return { x: X, z: Z, y: (en + cok) / 2, n, yari, grup };
  };
  // uzak karo tek ağ (gölgesiz); yakındaki karo dört çeyreğe bölünür ki ayrıntılı ağaç yalnız gerçekten yakına çizilsin
  for (const k of kume.k.values()) {
    const C = [[], [], [], []], yari = KARO / 2; for (let q = 0; q < k.v.length; q += 8) { const c = C[(k.v[q] > k.x ? 1 : 0) + (k.v[q + 2] > k.z ? 2 : 0)]; for (let i = 0; i < 8; i++) c.push(k.v[q + i]); }
    const t = kur(k.v, k.x, k.z, yari, [2, 3]); t.grup[2].castShadow = t.grup[3].castShadow = false; t.ceyrek = C.flatMap((v, i) => v.length ? [kur(v, k.x + (i & 1 ? .5 : -.5) * yari, k.z + (i & 2 ? .5 : -.5) * yari, yari / 2, [0, 1, 2])] : []); (kok.userData.gruplar ??= []).push(t);
  }
  return kok;
}

// --- ışık noktaları
/** kume: Kume(7): x,y,z, r,g,b (doğrusal, 0..), yaniponme */
export function isiklariKur(kume) {
  const m = new ShaderMaterial({ uniforms: { ...HAVA.uniforms, uBoy: { value: 1080 } }, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
    vertexShader: 'attribute vec4 aR; uniform float uBoy; varying vec3 vR; varying vec3 vG; uniform vec4 uHava[8]; void main() { vec4 d = modelMatrix*vec4(position, 1.); vG = d.xyz - cameraPosition; vec4 v = viewMatrix*d; gl_Position = projectionMatrix*v; float z = max(-v.z, 1.), s = uBoy*projectionMatrix[1][1]*.5/z*1.15, p = clamp(s, 1.7, 20.); gl_PointSize = p; float son = aR.w > .5 ? step(.55, fract(uHava[1].w*.6 + aR.w*.37)) : 1.; vR = aR.rgb*max(.16, min(1., s*s/(p*p)*3.))*son; }',
    fragmentShader: `${HAVA.glsl} varying vec3 vR; varying vec3 vG; void main() { vec2 q = gl_PointCoord*2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(vR*(exp(-r*5.)*1.6 + .12*(1. - r))*havaGecirgenligi(vG), 1.); }` });
  const kok = new Group(); for (const k of kume.k.values()) { const n = k.v.length / 7, P = new Float32Array(n * 3), R = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = i * 7; P.set([k.v[q] - k.x, k.v[q + 1], k.v[q + 2] - k.z], i * 3); R.set([k.v[q + 3], k.v[q + 4], k.v[q + 5], k.v[q + 6]], i * 4); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('aR', new BufferAttribute(R, 4)); const o = new Points(g, m); o.position.set(k.x, 0, k.z); o.renderOrder = 3; kok.add(o); }
  return kok;
}

// --- trafik: aynı hızla kayan bir "bant"; her parça kendi üstüne düşen araçları çizer, parça sınırlarında kopma olmaz
const ARALIK = 46;
export const kotDokusu = alan => { const v = new Float32Array(KN * KN * 2); for (let i = 0; i < KN * KN; i++) { v[2 * i] = alan.kara[i]; v[2 * i + 1] = alan.su[i]; } const t = new DataTexture(v, KN, KN, RGFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
const ARAC_VS = /* glsl */`attribute vec4 aHat, aAkis; attribute vec3 aKot; uniform highp sampler2D uKot; uniform float uSaat;
  float ah(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
  float karaKot(vec2 p) { vec2 g = clamp((p + ${YARI}.)/${ADIM}., 0., ${KN - 1.001}); ivec2 i = ivec2(g); vec2 f = g - vec2(i); float a = texelFetch(uKot, i, 0).r, b = texelFetch(uKot, i + ivec2(1, 0), 0).r, c = texelFetch(uKot, i + ivec2(0, 1), 0).r, d = texelFetch(uKot, i + ivec2(1, 1), 0).r; return f.x + f.y <= 1. ? a + (b - a)*f.x + (c - a)*f.y : d + (c - d)*(1. - f.x) + (b - d)*(1. - f.y); }
  bool arac(vec2 koken, out vec3 yer, out vec2 yon, out float kim) { vec2 a = aHat.xy, b = aHat.zw; float L = length(b - a), v = aKot.z; yon = (b - a)/L; float yol = v*uSaat, s = mod(yol + aAkis.z*${ARALIK}. - aAkis.x, aAkis.w*${ARALIK}.); float no = mod(floor((aAkis.x + s - yol)/${ARALIK}. + .5), 997.); kim = ah(vec2(no, mod(aAkis.y, 991.))); if (s > L) return false; vec2 p = a + yon*s + vec2(-yon.y, yon.x)*fract(aAkis.y)*20.; yer = vec3(p.x, aKot.x > -900. ? mix(aKot.x, aKot.y, s/L) : karaKot(p + koken), p.y); return true; }
`;
export class Trafik {
  kume = new Kume(11); no = 0;
  /** nokta: [[x,y|null,z]...]; en: yol genişliği; doluluk 0..1; hiz m/sn; tekYon */
  ekle(nokta, en, doluluk, hiz, tekYon = false) {
    const serit = en > 11 ? 2 : 1; this.no++;
    for (const ters of tekYon ? [0] : [0, 1]) { const p = ters ? [...nokta].reverse() : nokta; for (let q = 0; q < serit; q++) { const yan = tekYon ? (q - (serit - 1) / 2) * 3.2 + Math.max(0, Math.min(6, en / 2 - 2 - (serit - 1) * 1.6)) : Math.max(1.5, en * .5 * (q + .5) / serit); let s0 = 0; const kimlik = this.no * 4 + ters * 2 + q;
      for (let i = 1; i < p.length; i++) { const [ax, ay, az] = p[i - 1], [bx, by, bz] = p[i], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue; const N = Math.max(1, Math.ceil(L / ARALIK)); for (let j = 0; j < N; j++) this.kume.ekle((ax + bx) / 2, (az + bz) / 2, ax, az, bx, bz, s0, kimlik + Math.min(.99, yan / 20), j, N, ay ?? -999, by ?? -999, hiz * (.92 + q * .16) + doluluk * 1000); s0 += L; } } }
  }
  bitir(alan, gece, renkler) {
    const doku = kotDokusu(alan), saat = { value: 0 }, kok = new Group(); kok.userData = { saat, doku, govde: [], isik: [] };
    const kasa = (w, h, l, y, z, c) => { const g = new BoxGeometry(w, h, l).translate(0, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, r = new Float32Array(n * 3); for (let i = 0; i < n; i++) r.set([c, g.attributes.normal.getY(i) > .5 && c > 0 ? 0 : c, 0], i * 3); g.setAttribute('color', new BufferAttribute(r, 3)); return g; };
    const govde = mergeGeometries([kasa(1.8, .75, 4.4, .65, 0, 0), kasa(1.55, .55, 2.3, 1.28, -.2, 1), kasa(1.86, .3, 4.0, .28, 0, 2)]), m = new MeshStandardMaterial({ roughness: .35, metalness: .2, vertexColors: true });
    m.onBeforeCompile = s => { s.uniforms.uKot = { value: doku }; s.uniforms.uSaat = saat; s.vertexShader = ARAC_VS.replaceAll('v = aKot.z;', 'v = mod(aKot.z, 100.);') + 'varying vec3 vBoya; varying float vCam;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 yer; vec2 yon; float kim; bool var_ = arac(modelMatrix[3].xz, yer, yon, kim) && kim < aKot.z/1000.; float cins = fract(kim*317.7); vec3 objectNormal = normal; mat2 ar = mat2(yon.y, -yon.x, yon.x, yon.y); objectNormal.xz = ar*objectNormal.xz;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; bool otobus = cins > ${(1 - renkler.otobusPayi).toFixed(3)}; if (otobus) transformed *= vec3(1.4, ${renkler.otobusBoy.toFixed(2)}, 2.6); transformed.xz = ar*transformed.xz; transformed = var_ ? transformed + yer : vec3(0., -999., 0.); float bh = fract(kim*91.3); vBoya = otobus ? ${renkler.otobus} : bh < ${renkler.taksiPayi.toFixed(2)} ? ${renkler.taksi} : bh < .5 ? vec3(.62, .63, .64) : bh < .68 ? vec3(.03) : bh < .85 ? vec3(.2, .21, .23) : bh < .92 ? vec3(.33, .03, .03) : vec3(.04, .09, .24); vCam = color.r; if (color.r > 1.5) vBoya = vec3(.02);`).replace('#include <color_vertex>', 'vColor = vec4(1.);');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vBoya; varying float vCam;\nvoid main() {').replace('#include <map_fragment>', 'diffuseColor.rgb = vCam > .5 && vCam < 1.5 ? vec3(.02, .025, .03) : vBoya;'); };
    const im = new ShaderMaterial({ uniforms: { ...HAVA.uniforms, uKot: { value: doku }, uSaat: saat, uBoy: { value: 1080 } }, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false,
      vertexShader: ARAC_VS.replaceAll('v = aKot.z;', 'v = mod(aKot.z, 100.);') + 'uniform float uBoy; varying vec3 vR; varying vec3 vG; void main() { vec3 yer; vec2 yon; float kim; if (!arac(modelMatrix[3].xz, yer, yon, kim) || kim > aKot.z/1000.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; } vec4 d = modelMatrix*vec4(yer + vec3(0., .8, 0.), 1.); vG = d.xyz - cameraPosition; float on = dot(normalize(vG.xz + 1e-4), yon); d.xz += yon*(on < 0. ? 2.3 : -2.3); vec4 v = viewMatrix*d; gl_Position = projectionMatrix*v; float s = uBoy*projectionMatrix[1][1]*.5/max(-v.z, 1.)*1.1, p = clamp(s, 1.6, 14.); gl_PointSize = p; vR = (on < 0. ? vec3(1., .93, .78)*(5. + 6.*max(0., -on)) : vec3(1., .06, .03)*3.2)*max(.12, min(1., s*s/(p*p)*2.)); }',
      fragmentShader: `${HAVA.glsl} varying vec3 vR; varying vec3 vG; void main() { vec2 q = gl_PointCoord*2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(vR*(exp(-r*5.) + .1*(1. - r))*havaGecirgenligi(vG), 1.); }` });
    // far ve stop ışıkları köşe başına bir nokta: büyük karolarda tek çağrı (gövdeler 1024 m'de kalır, uzakta hiç çizilmez)
    const grup = [...this.kume.k.values()].map(k => [k, false]); if (gece) { const b = new Kume(11, 3072); for (const [{ v }] of grup) for (let q = 0; q < v.length; q += 11) b.ekle((v[q] + v[q + 2]) / 2, (v[q + 1] + v[q + 3]) / 2, ...v.slice(q, q + 11)); for (const k of b.k.values()) grup.push([k, true]); }
    for (const [k, isikMi] of grup) {
      const n = k.v.length / 11, H = new Float32Array(n * 4), A = new Float32Array(n * 4), K = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = i * 11, v = k.v; H.set([v[q] - k.x, v[q + 1] - k.z, v[q + 2] - k.x, v[q + 3] - k.z], i * 4); A.set([v[q + 4], v[q + 5], v[q + 6], v[q + 7]], i * 4); K.set([v[q + 8], v[q + 9], v[q + 10]], i * 3); }
      if (!isikMi) { const g = new InstancedBufferGeometry(); g.index = govde.index; for (const a of ['position', 'normal', 'color']) g.setAttribute(a, govde.attributes[a]); g.setAttribute('aHat', new InstancedBufferAttribute(H, 4)); g.setAttribute('aAkis', new InstancedBufferAttribute(A, 4)); g.setAttribute('aKot', new InstancedBufferAttribute(K, 3)); g.instanceCount = n; g.boundingSphere = new Sphere(new Vector3(0, 60, 0), 900); const o = new Mesh(g, m); o.position.set(k.x, 0, k.z); o.receiveShadow = true; o.visible = false; kok.add(o); kok.userData.govde.push(o); }
      else { const f = new BufferGeometry(); f.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); f.setAttribute('aHat', new BufferAttribute(H, 4)); f.setAttribute('aAkis', new BufferAttribute(A, 4)); f.setAttribute('aKot', new BufferAttribute(K, 3)); f.boundingSphere = new Sphere(new Vector3(0, 60, 0), 2400); const p = new Points(f, im); p.position.set(k.x, 0, k.z); p.renderOrder = 3; kok.add(p); kok.userData.isik.push(p); }
    }
    return kok;
  }
}

// --- tekneler
const tekneKutu = (l, y0, y1, z, w, renk) => { const g = new BoxGeometry(w, y1 - y0, l).translate(0, (y0 + y1) / 2, z); g.deleteAttribute('uv'); const c = new Color(renk), n = g.attributes.position.count, r = new Float32Array(n * 3); for (let i = 0; i < n; i++) r.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new BufferAttribute(r, 3)); return g; };
function govdeSiviri(l, w, h, renk) { const g = tekneKutu(l, -1, h, 0, w, renk), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getZ(i) > 0) { p.setX(i, p.getX(i) * .12); p.setZ(i, p.getZ(i) * (p.getY(i) > 0 ? 1.12 : 1)); } else p.setX(i, p.getX(i) * (p.getY(i) > 0 ? .9 : .7)); } const h2 = g.toNonIndexed(); h2.computeVertexNormals(); return h2; }
const TEKNELER = {
  vapur: { boy: 58, en: 12, yuk: 14, hiz: 7, yap: () => [govdeSiviri(58, 13, 3.2, 0xf2f0ea), tekneKutu(40, 3.2, 6, -2, 11.4, 0xf4f2ec), tekneKutu(39.6, 4.2, 5.4, -2, 11.6, 0x2a3440), tekneKutu(32, 6, 8.6, -3, 10, 0xf4f2ec), tekneKutu(31.6, 6.9, 8, -3, 10.2, 0x2a3440), tekneKutu(7, 8.6, 11, 8, 7, 0xf4f2ec), tekneKutu(4, 8.6, 14, -6, 3.4, 0xd9a21c), tekneKutu(58.4, 2.2, 2.7, -.2, 11.9, 0xc8871a)] },
  gezi: { boy: 46, en: 9, yuk: 5, hiz: 5, yap: () => [govdeSiviri(46, 9, 1.8, 0xe9e7e0), tekneKutu(34, 1.8, 4.2, -3, 7.6, 0x26323a), tekneKutu(34.4, 4.2, 4.5, -3, 8, 0xf1efe8), tekneKutu(4, 4.4, 6, 10, 4, 0xf1efe8)] },
  mavna: { boy: 62, en: 10, yuk: 5, hiz: 3.5, yap: () => [govdeSiviri(62, 10, 2.2, 0x23282c), tekneKutu(40, 2.1, 3.4, 3, 8, 0x7a4a33), tekneKutu(8, 2.2, 6.4, -24, 7, 0xe6e2d6)] },
  yuk: { boy: 150, en: 24, yuk: 26, hiz: 6, yap: () => [govdeSiviri(150, 24, 9, 0x7c2b22), tekneKutu(92, 9, 16, 8, 21, 0x3f6d8c), tekneKutu(40, 16, 21, 24, 21, 0xb06a2c), tekneKutu(30, 16, 19, -18, 21, 0x5d7f58), tekneKutu(14, 9, 27, -58, 20, 0xeceae2), tekneKutu(14.3, 23, 25, -58, 20.4, 0x24303a)] },
  feribot: { boy: 90, en: 20, yuk: 18, hiz: 7, yap: () => [govdeSiviri(90, 20, 4, 0xd2622a), tekneKutu(74, 4, 10, -3, 18, 0xdb6a2e), tekneKutu(74.3, 6, 8, -3, 18.4, 0x2a2e33), tekneKutu(50, 10, 13, -3, 14, 0xe07434), tekneKutu(8, 13, 16.5, 16, 10, 0xe07434)] },
};
/** rotalar: [{ tur, adet, nokta: [[x,z],...] }] gidip gelir. */
export function tekneleriKur(rotalar, alan) {
  const kok = new Group(), liste = [], m = new MeshStandardMaterial({ vertexColors: true, roughness: .55 }), izM = new MeshStandardMaterial({ color: 0xdfe9ea, transparent: true, opacity: .33, depthWrite: false, roughness: 1 });
  for (const r of rotalar) { const uz = [0]; for (let i = 1; i < r.nokta.length; i++) uz.push(uz.at(-1) + Math.hypot(r.nokta[i][0] - r.nokta[i - 1][0], r.nokta[i][1] - r.nokta[i - 1][1])); for (let k = 0; k < r.adet; k++) liste.push({ r, uz, bas: (k + .37) / r.adet * uz.at(-1) * 2, x: 0, z: 0, y: 0, d: 0, T: TEKNELER[r.tur] }); }
  const turler = [...new Set(liste.map(t => t.T))].map(T => { const ait = liste.filter(t => t.T === T), g = mergeGeometries(T.yap().map(g => g.index ? g.toNonIndexed() : g)), o = new InstancedMesh(g, m, ait.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; kok.add(o); return { o, ait }; });
  const ig = new BufferGeometry(); ig.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, .5, -.35, 0, -2.6, 0, 0, -.2, 0, 0, .5, 0, 0, -.2, .35, 0, -2.6]), 3)); ig.setAttribute('normal', new BufferAttribute(new Float32Array(18).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const iz = new InstancedMesh(ig, izM, Math.max(1, liste.length)); iz.frustumCulled = false; iz.renderOrder = 2; if (liste.length) kok.add(iz);
  const M = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0), v = new Vector3(), s = new Vector3(1, 1, 1), s2 = new Vector3();
  const kare = zaman => { let n = 0; for (const { o, ait } of turler) { ait.forEach((t, i) => { const top = t.uz.at(-1), g = (t.bas + zaman * t.T.hiz) % (2 * top), geri = g > top, u = geri ? 2 * top - g : g; let k = 1; while (k < t.uz.length - 1 && t.uz[k] < u) k++; const a = t.r.nokta[k - 1], b = t.r.nokta[k], f = (u - t.uz[k - 1]) / (t.uz[k] - t.uz[k - 1]), dx = (b[0] - a[0]) * (geri ? -1 : 1), dz = (b[1] - a[1]) * (geri ? -1 : 1), hedef = Math.atan2(dx, dz); let fark = hedef - t.d; fark = Math.atan2(Math.sin(fark), Math.cos(fark)); t.d += fark * (t.ilk ? .008 : 1); t.ilk = true; t.x = a[0] + (b[0] - a[0]) * f; t.z = a[1] + (b[1] - a[1]) * f; t.y = alan.suKotu(t.x, t.z) + Math.sin(zaman * .7 + t.bas) * .12; q.setFromAxisAngle(Y, t.d); o.setMatrixAt(i, M.compose(v.set(t.x, t.y, t.z), q, s)); iz.setMatrixAt(n++, M.compose(v.set(t.x, t.y + .25, t.z), q, s2.set(t.T.en * 2, 1, t.T.boy))); }); o.instanceMatrix.needsUpdate = true; } iz.instanceMatrix.needsUpdate = true; };
  kare(0);
  return { kok, liste, kare, engel: (x, y, z, r) => { for (const t of liste) { if (y > t.y + t.T.yuk + r) continue; const dx = x - t.x, dz = z - t.z, c = Math.cos(t.d), sn = Math.sin(t.d), i = dx * sn + dz * c, k = dx * c - dz * sn; if (Math.abs(i) < t.T.boy / 2 + r && Math.abs(k) < t.T.en / 2 + r) return 'Tekne'; } return null; } };
}

/** Ağaç dikme: orman, park, bulvar, avlu. tanim: { bulvar 0..1, avlu 0..1, renkler: [[r,g,b]...] } */
export function agacDik(alan, ormanda, yollar, { bulvar, avlu, renkler }, detay) {
  const kume = new Kume(8); let n = 0; const dik = (x, z, buyuk) => { const s = (.75 + rast2(x, z) * .55) * buyuk, r = renkler[Math.floor(rast2(z, x) * renkler.length)], o = .82 + rast2(x + 3, z) * .36; kume.ekle(x, z, x, alan.karaKotu(x, z) - .15, z, s, Math.min(255, r[0] * o), Math.min(255, r[1] * o), Math.min(255, r[2] * o), rast2(x, z + 9) * 255); n++; };
  const bos = (x, z, pay) => !alan.binaVar(x, z) && alan.uzaklik(KANAL.yol, x, z) < -pay && alan.uzaklik(KANAL.su, x, z) < -2.5 && alan.uzaklik(KANAL.yaya, x, z) < -.4 && !alan.platformda(x, z);
  const A = 9; for (let j = 0; j < 2 * YARI / A; j++) for (let i = 0; i < 2 * YARI / A; i++) {
    const x = (i + rast2(i, j) * .9) * A - YARI, z = (j + rast2(j, i + 5) * .9) * A - YARI, t = rast2(i + 11, j + 3); if (t > detay) continue; const y = alan.uzaklik(KANAL.yesil, x, z), or = ormanda(x, z);
    if (or ? t < .72 : y > 1 ? t < .16 + .7 * (gur(x / 60, z / 60) > .5) : t < avlu * (.4 + 1.2 * (gur(x / 120 + 7, z / 120) > .5)) && alan.uzaklik(KANAL.yol, x, z) < -4) if (bos(x, z, 1.4)) { let duvarda = false; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (alan.binaVar(x + a, z + b)) duvarda = true; if (!duvarda) dik(x, z, or ? 1.25 : 1.05); }
  }
  for (const y of yollar) { if (y.kopru || y.genislik < 8.5 || y.tur === 'demiryolu' || y.tur === 'motorway' || y.tur === 'trunk' || rast2(y.nokta[0], y.nokta[1]) > bulvar) continue; const p = y.nokta; for (let k = 2; k < p.length; k += 2) { const dx = p[k] - p[k - 2], dz = p[k + 1] - p[k - 1], L = Math.hypot(dx, dz); for (let u = 5; u < L - 3; u += 9 / Math.max(.4, detay)) for (const yan of [-1, 1]) { const o = y.genislik / 2 + 1.7, x = p[k - 2] + dx / L * u - dz / L * o * yan, z = p[k - 1] + dz / L * u + dx / L * o * yan; if (Math.abs(x) < YARI && Math.abs(z) < YARI && bos(x, z, .9)) dik(x, z, .95); } } }
  return kume;
}
export { Kume };
