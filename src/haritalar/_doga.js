// Doğa haritalarının (Kapadokya, Alpler) ortak parçaları: gürültü, arazi/nesne malzemeleri, parçalı serpme, dış ufuk, halka rotası.
import { Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, IcosahedronGeometry, MeshStandardMaterial, DataTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, Matrix4, Quaternion, Vector3, Vector4, Color, DoubleSide, MathUtils } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const R = MathUtils.seededRandom, lerp = MathUtils.lerp;
export const ss = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const rast = (i, j) => { let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(rast(i, j), rast(i + 1, j), u), lerp(rast(i, j + 1), rast(i + 1, j + 1), u), v); };
export const fbm = (x, z) => gur(x, z) * .53 + gur(x * 2.03 + 17, z * 2.03) * .27 + gur(x * 4.11, z * 4.11 + 31) * .13 + gur(x * 8.3, z * 8.3) * .07;

/** Sıralı rastgele sayı üreteci (tohumlu). */
export function uretec(tohum) { let i = tohum * 7919; return () => R(++i); }

/** Dikdörtgen piste uzaklık (m); pistin içinde 0. */
export function pistUzakligi(P, x, z) {
  const a = P.bas * Math.PI / 180, dx = x - P.x, dz = z - P.z;
  return Math.hypot(Math.max(0, Math.abs(dx * Math.sin(a) - dz * Math.cos(a)) - P.uzunluk / 2), Math.max(0, Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) - P.genislik / 2));
}
/** Pist merkezine göre ileri (bas yönünde) ve sağa giden dünya noktası. */
export function pistNoktasi(P, ileri, sag = 0) { const a = P.bas * Math.PI / 180; return { x: P.x + Math.sin(a) * ileri + Math.cos(a) * sag, z: P.z - Math.cos(a) * ileri + Math.sin(a) * sag }; }

function gurultuDokusu(n = 512) { // döşenebilir 4 kanal: fbm, fbm, sırtlı, ince
  const veri = new Uint8Array(n * n * 4);
  for (let k = 0; k < 4; k++) {
    const t = new Float32Array(n * n); let gen = .5;
    for (let f = k === 3 ? 32 : 4; f <= 256; f *= 2, gen *= k === 3 ? .75 : .55) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => rast(p % f + k * 977, q % f + f * 13);
      const d = lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); t[y * n + x] += (k === 2 ? 1 - Math.abs(d * 2 - 1) : d) * gen;
    }
    let az = 9, cok = 0; for (const v of t) { if (v < az) az = v; if (v > cok) cok = v; }
    for (let i = 0; i < n * n; i++) veri[i * 4 + k] = (t[i] - az) / (cok - az) * 255;
  }
  const d = new DataTexture(veri, n, n, RGBAFormat); d.wrapS = d.wrapT = RepeatWrapping; d.minFilter = LinearMipmapLinearFilter; d.magFilter = LinearFilter; d.generateMipmaps = true; d.anisotropy = 8; d.needsUpdate = true; return d;
}
let dokuOnbellek = null;

/**
 * Arazi malzemesi. glsl: `vec3 yuzey(vec3 p, vec3 n, vec3 veri, out float puruz, out vec2 egim, out vec3 isima)` tanımlar.
 * yol: [[x,z], ...] çoklu çizgi (en çok 25 nokta); gölgelendiricide yolUzakligi(p.xz) verir.
 */
export function araziMalzemesi(anahtar, glsl, yol) {
  dokuOnbellek ??= gurultuDokusu();
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: .95 }), parcalar = Array.from({ length: 24 }, (_, i) => i < yol.length - 1 ? new Vector4(...yol[i], ...yol[i + 1]) : new Vector4(9e5, 9e5, 9e5, 9e5));
  m.userData.ortakDoku = true;
  m.onBeforeCompile = s => {
    s.uniforms.uGur = { value: dokuOnbellek }; s.uniforms.uYol = { value: parcalar };
    s.vertexShader = 'varying vec3 vDunya, vNor;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvDunya = (modelMatrix*vec4(transformed, 1.)).xyz; vNor = normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vDunya, vNor; uniform sampler2D uGur; uniform vec4 uYol[24]; vec2 egimA = vec2(0.); vec3 isimaA = vec3(0.); float puruzA = .95;
      #define RENK(r,g,b) pow(vec3(r,g,b)/255., vec3(2.2))
      vec4 G(vec2 p) { return texture2D(uGur, p); }
      // döşeme tekrarı görünmesin: k gürültüsüyle değişen iki kaydırılmış örneğin karışımı
      vec4 GD(vec2 p, float k) { float l = k*8., i = floor(l), w = smoothstep(.3, .7, l - i); vec2 x = dFdx(p), y = dFdy(p); vec4 s = vec4(0.); if (w < 1.) s += textureGrad(uGur, p + sin(vec2(3., 7.)*i), x, y)*(1. - w); if (w > 0.) s += textureGrad(uGur, p + sin(vec2(3., 7.)*(i + 1.)), x, y)*w; return s; }
      vec2 don(vec2 p, float a) { return mat2(cos(a), sin(a), -sin(a), cos(a))*p; }
      float yolUzakligi(vec2 p) { float e = 1e12; for (int i = 0; i < 24; i++) { vec2 a = uYol[i].xy, b = uYol[i].zw - a, q = p - a; q -= b*clamp(dot(q,b)/max(dot(b,b), 1.), 0., 1.); e = min(e, dot(q,q)); } return sqrt(e); }
      ${glsl}
      void main() {`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = yuzey(vDunya, normalize(vNor), vColor.rgb, puruzA, egimA, isimaA);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = puruzA;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix)*vec3(egimA.x, 0., egimA.y));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += isimaA;');
  };
  m.customProgramCacheKey = () => anahtar;
  return m;
}

// Yaprak gölgelendiricisi: az üçgenle yakından tüylü görünüm. aIsik burada ışık değil: ignede dal ucuna yakınlık (0..1), yaprakta 1 = yaprak, 0 = gövde.
const YAPRAK = {
  // dallar gövdeden dışa uzanan çizgiler; uçları gürültüyle tırtıklanır. a1/a2: açının dikişsiz olanı seçilir
  igne: `float a1_ = atan(vNesne.z, vNesne.x)/6.28318, a2_ = fract(a1_); vec4 yn = texture2D(uGur, vec2((fwidth(a1_) <= fwidth(a2_) + 1e-5 ? a1_ : a2_)*3., vNesne.y*.9 + vKim));
    float yp = smoothstep(.22, .78, yn.r*.4 + yn.a*.6); if (vIsik > .3 + yp*.95) discard;
    diffuseColor.rgb *= mix(.6, 1.4, yp)*(.62 + .75*vIsik);`,
  // yuvarlak taç: kenarda (bakışa teğet) yapraklar arasından boşluk açılır
  yaprak: `vec3 yw = vNesneN*vNesneN; vec3 yq = vNesne*2.2 + vKim; vec4 yn = texture2D(uGur, yq.zy)*yw.x + texture2D(uGur, yq.xz)*yw.y + texture2D(uGur, yq.xy)*yw.z;
    float yp = smoothstep(.25, .75, yn.r*.45 + yn.a*.55); if (vIsik > .5 && abs(dot(normalize(vNormal), normalize(vViewPosition))) < .75 - yp*.8) discard;
    diffuseColor.rgb *= mix(1., mix(.5, 1.45, yp), vIsik);`,
};

/** Ağaç, kaya, ev gibi nesneler: köşe rengi + örnek rengi; aIsik > 0 köşeler gece parlar (örneklerin bir kısmında). yaprak: 'igne' | 'yaprak' ağaç taçları için. */
export function yapiMalzemesi({ puruz = .92, doku = .35, pay = .7, yaprak = '' } = {}) {
  dokuOnbellek ??= gurultuDokusu();
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: puruz, side: DoubleSide });
  m.userData.ortakDoku = true;
  m.onBeforeCompile = s => {
    s.uniforms.uGur = { value: dokuOnbellek };
    s.vertexShader = 'attribute float aIsik; varying float vIsik, vKim; varying vec3 vYer, vNesne, vNesneN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 yer_ = vec4(transformed, 1.); float kim_ = 0.;
      #ifdef USE_INSTANCING
        yer_ = instanceMatrix*yer_; kim_ = fract(instanceMatrix[3].x*.1731 + instanceMatrix[3].z*.0917);
      #endif
      vYer = (modelMatrix*yer_).xyz; vKim = kim_; vNesne = position; vNesneN = normal; vIsik = ${yaprak ? 'aIsik;' : `aIsik*step(fract(kim_*7.3 + floor(position.x*5. + position.y*9.)*.37), ${pay.toFixed(2)});`}`);
    s.fragmentShader = 'varying float vIsik, vKim; varying vec3 vYer, vNesne, vNesneN; uniform sampler2D uGur;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= ${(1 - doku).toFixed(2)} + ${(2 * doku).toFixed(2)}*(texture2D(uGur, (vYer.xz + vYer.y*.7)/23.).r*.6 + texture2D(uGur, vec2(vYer.x - vYer.z, vYer.y*2.3)/57.).g*.4);${YAPRAK[yaprak] ?? ''}`)
      .replace('#include <normal_fragment_maps>', yaprak ? 'normal = normalize(normal*faceDirection + mat3(viewMatrix)*(yn.rga - .5)*1.5*min(1., vIsik*3.)); if (!gl_FrontFacing) diffuseColor.rgb *= .55;' : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', yaprak ? '' : 'totalEmissiveRadiance += vec3(1., .62, .26)*vIsik*smoothstep(.05, .5, GECE)*3.;');
  };
  m.customProgramCacheKey = () => 'yapi' + doku + pay + yaprak;
  return m;
}

/** Yumrulu yaprak topu: merkezden dışa bakan yumuşak normaller (düz yüzler belli olmaz). */
export function yumru(r, detay, genlik, sx = 1, sy = 1, sz = 1) {
  const g = new IcosahedronGeometry(1, detay), p = g.attributes.position, n = g.attributes.normal, v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = r * (1 + (rast(Math.round(v.x * 40) + Math.round(v.z * 40) * 97, Math.round(v.y * 40)) - .5) * genlik); n.setXYZ(i, v.x / sx, v.y / sy, v.z / sz); p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz); }
  g.normalizeNormals(); return g;
}

/** Geometriyi tek renge boyar (birleştirmeye hazır). renk: hex ya da (x,y,z,Color) => void. isik: sayı ya da (x,y,z) => sayı. */
export function parca(geo, renk, isik = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); const p = g.attributes.position, C = new Float32Array(p.count * 3), c = new Color();
  for (let i = 0; i < p.count; i++) { if (typeof renk === 'function') renk(p.getX(i), p.getY(i), p.getZ(i), c); else c.set(renk); c.toArray(C, i * 3); }
  g.setAttribute('color', new BufferAttribute(C, 3)); g.setAttribute('aIsik', new BufferAttribute(Float32Array.from({ length: p.count }, (_, i) => typeof isik === 'function' ? isik(p.getX(i), p.getY(i), p.getZ(i)) : isik), 1)); return g;
}
export const birlestir = parcalar => mergeGeometries(parcalar);

/** Üçgen çatı prizması (mahya z boyunca) ya da köşe listesinden düz yüzlü geometri. */
export function ucgenler(kose) { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(kose.flat()), 3)); g.computeVertexNormals(); return g; }
export function catiGeo(en, yuk, boy) { const a = en / 2, b = boy / 2, v = [[-a, 0, b], [0, yuk, b], [0, yuk, -b], [-a, 0, -b], [a, 0, b], [a, 0, -b]]; return ucgenler([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 0, 4, 1, 3, 2, 5].map(i => v[i])); }

/**
 * Örnekleri `boy` metrelik karelere bölüp InstancedMesh yapar. ornek: { x, y, z, en, yuk, don, renk? }.
 * uzak verilirse kamera `sinir` metreden uzaktayken o kullanılır. Dönen işlev her karede kamerayla çağrılır.
 */
export function serp(kok, ornekler, yakin, uzak, malzeme, { boy = 1200, sinir = 1500, golge = true } = {}) {
  const kareler = new Map(), liste = [], m = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0), v = new Vector3(), o = new Vector3(), c = new Color();
  for (const e of ornekler) { const k = Math.floor(e.x / boy) + ',' + Math.floor(e.z / boy); if (!kareler.has(k)) kareler.set(k, []); kareler.get(k).push(e); }
  for (const [k, E] of kareler) {
    const [i, j] = k.split(',').map(Number), cx = (i + .5) * boy, cz = (j + .5) * boy;
    const yap = geo => { const im = new InstancedMesh(geo, malzeme, E.length); E.forEach((e, n) => { im.setMatrixAt(n, m.compose(v.set(e.x - cx, e.y, e.z - cz), q.setFromAxisAngle(Y, e.don ?? 0), o.set(e.en, e.yuk, e.en))); im.setColorAt(n, e.renk === undefined ? c.setRGB(1, 1, 1) : c.set(e.renk)); }); im.position.set(cx, 0, cz); im.computeBoundingSphere(); im.receiveShadow = true; kok.add(im); return im; };
    const a = yap(yakin); a.castShadow = golge;
    if (uzak) { const b = yap(uzak); a.visible = false; liste.push({ a, b, cx, cz }); }
  }
  const es = sinir + boy * .5;
  return kamera => { for (const p of liste) { const yakinda = (p.cx - kamera.x) ** 2 + (p.cz - kamera.z) ** 2 < es * es; p.a.visible = yakinda; p.b.visible = !yakinda; } };
}

/** Oyun alanının dışındaki ufuk: kaba ızgara, iç alanın altında 40 m aşağıda devam eder (dikiş görünmez). */
export function disHalka(malzeme, yukseklik, ic, dis, adim, renk) {
  const n = Math.round(dis * 2 / adim) + 1, P = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), I = [], c = new Color();
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 3) {
    const x = i * adim - dis, z = j * adim - dis, icte = Math.max(Math.abs(x), Math.abs(z)) <= ic, h = yukseklik(x, z);
    P[k] = x; P[k + 1] = icte ? h - 40 : h; P[k + 2] = z; renk(x, z, h, c); c.toArray(C, k);
  }
  const icHucre = (i, j) => [i, i + 1].every(a => Math.abs(a * adim - dis) < ic - adim) && [j, j + 1].every(b => Math.abs(b * adim - dis) < ic - adim);
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { if (icHucre(i, j)) continue; const a = j * n + i, s = a + n; I.push(a, s, a + 1, a + 1, s, s + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('color', new BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new Mesh(g, malzeme); m.receiveShadow = true; return m;
}

/** Kapalı rota: noktalar [x,z]; yükseklik arazinin `pay` üstünde, ardışık halkalar arası fark `enFark`'ı aşmaz. */
export function rotaKur(noktalar, zemin, { pay = 110, enFark = 200, r = 45, taban = -1e9 } = {}) {
  const n = noktalar.length, al = i => noktalar[(i + n) % n];
  const y = noktalar.map((p, i) => {
    let e = taban;
    for (const q of [al(i - 1), al(i + 1)]) { const u = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / u, nz = (q[0] - p[0]) / u; for (let t = 0; t <= .6; t += 40 / u) for (const s of [-120, -60, 0, 60, 120]) e = Math.max(e, zemin(p[0] + (q[0] - p[0]) * t + nx * s, p[1] + (q[1] - p[1]) * t + nz * s) + pay); }
    return e;
  });
  for (let t = 0; t < n; t++) for (let i = 0; i < n; i++) y[i] = Math.max(y[i], y[(i + 1) % n] - enFark, y[(i + n - 1) % n] - enFark);
  return noktalar.map(([x, z], i) => ({ x, y: Math.round(y[i]), z, bas: Math.round((Math.atan2(al(i + 1)[0] - al(i - 1)[0], -(al(i + 1)[1] - al(i - 1)[1])) * 180 / Math.PI + 360) % 360), r }));
}

/** Halkaların yönüne uyan kapalı uçuş eğrisi (Hermite), halka başına `adet` nokta: [[x, z], ...]. */
export function rotaEgrisi(H, adet = 24) {
  return H.flatMap((b, i) => { const c = H[(i + 1) % H.length], L = Math.hypot(c.x - b.x, c.z - b.z), rad = Math.PI / 180; return Array.from({ length: adet }, (_, n) => { const k = n / adet, k2 = k * k, k3 = k2 * k, f = (p, t, q, s) => (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * t * L + (3 * k2 - 2 * k3) * q + (k3 - k2) * s * L; return [f(b.x, Math.sin(b.bas * rad), c.x, Math.sin(c.bas * rad)), f(b.z, -Math.cos(b.bas * rad), c.z, -Math.cos(c.bas * rad))]; }); });
}

/** Izgaradaki her noktanın çevre ortalamasına göre çukurluğu (-1 sırt .. 1 vadi tabanı). */
export function cukurluk(h, n, yari, olcek) {
  const T = new Float64Array((n + 1) * (n + 1)), W = n + 1;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) T[(j + 1) * W + i + 1] = h[j * n + i] + T[j * W + i + 1] + T[(j + 1) * W + i] - T[j * W + i];
  const c = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = Math.max(0, i - yari), b = Math.min(n, i + yari + 1), d = Math.max(0, j - yari), e = Math.min(n, j + yari + 1); c[j * n + i] = Math.max(-1, Math.min(1, ((T[e * W + b] - T[d * W + b] - T[e * W + a] + T[d * W + a]) / ((b - a) * (e - d)) - h[j * n + i]) / olcek)); }
  return c;
}
