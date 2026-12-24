// Gökyüzü, güneş/ay, ortam ışığı, hava perspektifi (sis) ve hacimsel bulut. Bütün haritalar bunu paylaşır.
import { ShaderChunk, ShaderLib, FogExp2, ShaderMaterial, Mesh, BufferGeometry, BufferAttribute, Vector3, Vector2, Vector4, Color, Matrix3, WebGLRenderTarget, HalfFloatType, LinearFilter, RepeatWrapping, EquirectangularReflectionMapping, PMREMGenerator, DataUtils, Data3DTexture, RedFormat, NoBlending, MathUtils } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SunLight } from 'three/addons/lights/SunLight.js';

/** Bütün malzemelerin gördüğü ortak hava verisi (tek dizi; three uniform kopyalarken referansı korur). */
const uHava = { value: new Float32Array(32) };
const HAVA_GLSL = /* glsl */`
#ifndef HAVA_VAR
#define HAVA_VAR
uniform vec4 uHava[8];
#define ISIK_YONU uHava[0].xyz
#define GECE uHava[0].w
#define ISIK_RENGI uHava[1].rgb
#define ZAMAN uHava[1].w
#define ORTAM_ISIGI uHava[2].rgb
vec3 ufukRengi(vec3 yon) {
  float a = acos(clamp(dot(normalize(yon.xz + 1e-6), uHava[7].xy), -1., 1.))/3.14159265;
  return a < .12 ? mix(uHava[3].rgb, uHava[4].rgb, smoothstep(0., .12, a)) : a < .4 ? mix(uHava[4].rgb, uHava[5].rgb, smoothstep(.12, .4, a)) : mix(uHava[5].rgb, uHava[6].rgb, smoothstep(.4, 1., a));
}
vec3 havaGecirgenligi(vec3 gor) { // gor: kameradan noktaya (dünya ekseni, metre)
  float k = gor.y/uHava[3].w, f = abs(k) < 1e-3 ? 1. : (1. - exp(-clamp(k, -40., 40.)))/k;
  return exp(-uHava[2].w*exp(-max(cameraPosition.y, 0.)/uHava[3].w)*length(gor)*f*vec3(.82, 1., 1.28));
}
vec3 sisUygula(vec3 renk, vec3 gor) { vec3 T = havaGecirgenligi(gor); return renk*T + ufukRengi(gor)*(1. - T); }
#endif
`;
/** Kendi ShaderMaterial'ini yazanlar için: uniforms: { ...HAVA.uniforms }, parça gölgelendiricide HAVA.glsl ve sisUygula(). */
export const HAVA = { uniforms: { uHava }, glsl: HAVA_GLSL };

// three'nin sis parçalarını hava perspektifiyle değiştir; hazır bütün malzemelerde kendiliğinden çalışır
ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vGor;\n#endif';
ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvGor = mvPosition.xyz;\n#endif';
ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vGor;\nuniform vec3 fogColor; uniform float fogDensity;\n${HAVA_GLSL}\n#endif`;
ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = sisUygula(gl_FragColor.rgb, vGor*mat3(viewMatrix));\n#endif';
for (const s of Object.values(ShaderLib)) if (s.uniforms?.fogColor) s.uniforms.uHava = uHava;

const TAM = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** Tek tam ekran geçişi. */
export function gecis(fragmentShader, uniforms = {}, ek = {}) {
  const malzeme = new ShaderMaterial({ uniforms, vertexShader: TAM, fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false, ...ek }), dortgen = new FullScreenQuad(malzeme);
  return { u: uniforms, malzeme, ciz(r, hedef) { r.setRenderTarget(hedef); dortgen.render(r); } };
}

const SACILMA = /* glsl */`uniform vec3 uIsik, uTon; uniform float uGuc, uGece;
#define PI 3.14159265
const float RY = 6360e3, RA = 6420e3; const vec3 BR = vec3(5.8e-6,13.5e-6,33.1e-6); const float BM = 6e-6; const vec3 BO = vec3(.65e-6,1.881e-6,.085e-6)*.75;
float ozon(float h) { return max(0., 1.-abs(h-25000.)/15000.); }
float kure(vec3 o, vec3 d, float r) { float b = dot(o,d), c = dot(o,o)-r*r, k = b*b-c; return k < 0. ? -1. : -b+sqrt(k); }
vec3 gokRengi(vec3 d) {
  vec3 o = vec3(0., RY+400., 0.); float L = kure(o,d,RA)/20., mu = dot(d,uIsik); vec3 sR = vec3(0), sM = vec3(0); float oR = 0., oM = 0., oO = 0.;
  for (int i = 0; i < 20; i++) { vec3 p = o + d*(float(i)+.5)*L; float h = length(p)-RY, hr = exp(-h/8000.)*L, hm = exp(-h/1300.)*L; oR += hr; oM += hm; oO += ozon(h)*L;
    float l = kure(p,uIsik,RA)/8., aR = 0., aM = 0., aO = 0.; for (int j = 0; j < 8; j++) { float q = max(length(p + uIsik*(float(j)+.5)*l)-RY, 0.); aR += exp(-q/8000.)*l; aM += exp(-q/1300.)*l; aO += ozon(q)*l; }
    vec3 t = exp(-(BR*(oR+aR) + BM*1.1*(oM+aM) + BO*(oO+aO))); sR += t*hr; sM += t*hm; }
  float g = .76, pR = 3./(16.*PI)*(1.+mu*mu), pM = 3./(8.*PI)*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 gun = 21.*uGuc*uTon*(sR*BR*pR + sM*BM*pM + sR*BR*.055*vec3(1.35,1.2,1.75)); float e = max(d.y, 0.);
  return gun + uGece*1.4*(mix(vec3(.020,.028,.052), vec3(.004,.007,.018), pow(e, .45)) + vec3(.034,.022,.012)*exp(-e*9.));
}`;
function gunesGecirgenligi(yon) { // atmosferden süzülen güneş ışığı; SACILMA ile aynı katsayılar
  const RY = 6360e3, RA = 6420e3, o = RY + 400, b = o * yon.y, L = -b + Math.sqrt(b * b - o * o + RA * RA); let r = 0, m = 0, z = 0;
  for (let i = 0; i < 32; i++) { const s = (i + .5) * L / 32, h = Math.hypot(o + yon.y * s, Math.sqrt(1 - yon.y ** 2) * s) - RY; r += Math.exp(-h / 8000) * L / 32; m += Math.exp(-h / 1300) * L / 32; z += Math.max(0, 1 - Math.abs(h - 25000) / 15000) * L / 32; }
  return [[5.8e-6, .49e-6], [13.5e-6, 1.41e-6], [33.1e-6, .064e-6]].map(([k, o3]) => Math.exp(-(k * r + 6.6e-6 * m + o3 * z)));
}

/** Saat ön ayarları. Harita isik(saat) ile istediği alanı ezebilir. azimut/yukseklik derece (pusula), gorus metre. */
export const SAATLER = {
  gunduz: { ad: 'Gündüz', azimut: 222, yukseklik: 43, guc: .28, ton: [.97, .97, 1.12], gece: 0, gorus: 60000, sisBoyu: 1500, bulut: { ortu: .40, taban: 1500, tavan: 2500 } },
  gunbatimi: { ad: 'Gün batımı', azimut: 268, yukseklik: 5, guc: .5, ton: [1.1, .85, .9], gece: .12, gorus: 30000, sisBoyu: 900, bulut: { ortu: .5, taban: 1600, tavan: 2600 } },
  gece: { ad: 'Gece', azimut: 140, yukseklik: 36, guc: .036, ton: [.72, .92, 1.3], gece: 1, gorus: 30000, sisBoyu: 900, bulut: { ortu: .26, taban: 1700, tavan: 2600 } },
};

function bulutGurultusu(n = 64) { // döşenebilir 3B Worley fbm
  const toplam = new Float32Array(n ** 3), veri = new Uint8Array(n ** 3);
  [[4, .56], [8, .28], [16, .16]].forEach(([f, agirlik], o) => {
    const nk = new Float32Array(f ** 3 * 3).map((_, i) => MathUtils.seededRandom(i * 7 + o * 9001 + 3)), sar = k => (k + f) % f;
    for (let z = 0, c = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, c++) {
      const X = x / n * f, Y = y / n * f, Z = z / n * f, i = X | 0, j = Y | 0, k = Z | 0; let e = 9;
      for (let w = -1; w < 2; w++) for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const p = (sar(k + w) * f * f + sar(j + v) * f + sar(i + u)) * 3, dx = i + u + nk[p] - X, dy = j + v + nk[p + 1] - Y, dz = k + w + nk[p + 2] - Z, r = dx * dx + dy * dy + dz * dz; if (r < e) e = r; }
      toplam[c] += agirlik * Math.max(0, 1 - Math.sqrt(e));
    }
  });
  let enAz = 9, enCok = 0; for (const v of toplam) { enAz = Math.min(enAz, v); enCok = Math.max(enCok, v); } for (let i = 0; i < veri.length; i++) veri[i] = (toplam[i] - enAz) / (enCok - enAz) * 255;
  const t = new Data3DTexture(veri, n, n, n); t.format = RedFormat; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const LUT_GLSL = /* glsl */`uniform sampler2D uGok; vec3 gok(vec3 d) { float e = asin(clamp(d.y, -1., 1.))/1.5707963; return textureLod(uGok, vec2(atan(d.x, d.z)/6.2831853 + .5, .5 + .5*sign(e)*sqrt(abs(e))), 0.).rgb; }`;

export class Hava {
  #lut = new WebGLRenderTarget(512, 256, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping, generateMipmaps: false });
  #cevre = new WebGLRenderTarget(256, 128, { type: HalfFloatType, depthBuffer: false, wrapS: RepeatWrapping }); #pmremRT = null;
  constructor(cizer, sahne) {
    this.cizer = cizer; this.sahne = sahne; const gurultu = this.gurultu = bulutGurultusu();
    this.isik = new SunLight(0xffffff, 1); this.isik.castShadow = true; this.isik.shadow.camera.near = 1; this.isik.shadow.normalBias = .25; this.isik.shadow.bias = -.00006; sahne.add(this.isik);
    // ilk kademe yakında bitsin ki uçağın kendi gölgesi keskin olsun
    const golge = this.isik.shadow; Object.defineProperty(golge._cascadeSplits, 1, { get: () => Math.min(140, golge.camera.far * .2), set() { } });
    sahne.fog = new FogExp2(0xffffff, 1e-4); // yalnız USE_FOG'u açar; hesap uHava'dan
    const u = this.u = { uIsik: { value: new Vector3() }, uTon: { value: new Vector3() }, uGuc: { value: 1 }, uGece: { value: 0 } };
    this.lutG = gecis(SACILMA + 'void main(){ float v = vUv.y*2.-1., e = max(sign(v)*v*v*PI*.5, .003), a = (vUv.x-.5)*2.*PI; gl_FragColor = vec4(min(gokRengi(vec3(sin(a)*cos(e), sin(e), cos(a)*cos(e))), vec3(40.)), 1.); }', u);
    this.cevre = { uGok: { value: this.#lut.texture }, uYer: { value: new Color() }, uBeyaz: { value: new Color() }, uHava };
    this.cevreG = gecis(LUT_GLSL + HAVA_GLSL + /* glsl */`uniform vec3 uYer, uBeyaz; void main(){ float e = (vUv.y-.5)*3.14159265, a = (vUv.x-.5)*6.2831853; vec3 d = vec3(cos(a)*cos(e), sin(e), sin(a)*cos(e));
      vec3 g = min(gok(vec3(d.x, max(d.y, .004), d.z)), vec3(6.)); g = mix(g, uBeyaz, .25*smoothstep(.05,.3,d.y)); gl_FragColor = vec4(mix(mix(uYer, ufukRengi(d), smoothstep(-.35, 0., d.y)*.7), g, smoothstep(-.02,.02,d.y)), 1.); }`, this.cevre);
    this.pmrem = new PMREMGenerator(cizer);
    const gokU = { uGok: { value: this.#lut.texture }, uGurultu: { value: gurultu }, uHava, uDisk: { value: new Vector4() } }; this.gokU = gokU;
    const ucgen = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.kubbe = new Mesh(ucgen, new ShaderMaterial({ uniforms: gokU, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
      vertexShader: 'varying vec3 vYon; void main(){ vYon = vec3(position.x/projectionMatrix[0][0], position.y/projectionMatrix[1][1], -1.)*mat3(viewMatrix); gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: LUT_GLSL + HAVA_GLSL + /* glsl */`varying vec3 vYon; uniform highp sampler3D uGurultu; uniform vec4 uDisk;
        float rast(vec3 p) { p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y)*p.z); }
        void main() { vec3 d = normalize(vYon); vec3 r = mix(ufukRengi(d), gok(d), smoothstep(.0, .035, d.y)); float yuk = smoothstep(-.005, .03, d.y), mu = dot(d, ISIK_YONU);
          if (GECE > .05 && d.y > 0.) { vec3 p = d*190., h = floor(p); float s = rast(h); vec3 o = fract(p) - .5 - (vec3(rast(h+7.), rast(h+13.), rast(h+29.)) - .5)*.6; float par = s > .982 ? pow((s-.982)/.018, 3.)*4. + .5 : 0.;
            r += GECE*smoothstep(.12, .45, d.y)*par*smoothstep(.27, .0, length(o))*mix(vec3(1.,.8,.6), vec3(.7,.85,1.2), rast(h+3.))*(.8+.2*sin(ZAMAN*3.+s*900.)); }
          float disk = smoothstep(uDisk.x, uDisk.y, mu); // güneş ya da ay
          if (disk > 0.) { vec3 t = normalize(cross(ISIK_YONU, vec3(0,1,0))), b = cross(t, ISIK_YONU); vec2 a = vec2(dot(d,t), dot(d,b))/sqrt(1.-uDisk.y*uDisk.y); float leke = GECE > .5 ? .62 + .55*texture(uGurultu, vec3(a*.16+.4, .3)).r : 1.; r = mix(r, ISIK_RENGI*uDisk.z*leke, disk*yuk); }
          if (d.y > .02) { vec2 p = d.xz/(d.y+.10)*.22 + vec2(ZAMAN*.00022, 0.); vec2 q = vec2(p.x*.45+p.y*.2, p.y*1.7); // sirrus
            float n = texture(uGurultu, vec3(q*.5, .1)).r*.55 + texture(uGurultu, vec3(q*1.7+n0(p), .5)).r*.3 + texture(uGurultu, vec3(q*4.1, .8)).r*.15; float m = smoothstep(.42, .85, n)*smoothstep(.03, .25, d.y)*.5;
            r = mix(r, ISIK_RENGI*(.42 + .9*pow(max(mu,0.), 12.)) + ORTAM_ISIGI*.7, m); }
          gl_FragColor = vec4(r, 1.); }`.replace('float rast(', 'float n0(vec2 p) { return texture(uGurultu, vec3(p*.21, .6)).r*.35; }\nfloat rast(') }));
    this.kubbe.frustumCulled = false; this.kubbe.renderOrder = -1e6; sahne.add(this.kubbe);
    this.#bulutKur(gurultu);
  }

  /** saat: SAATLER anahtarı; ezme: aynı alanlardan bir bölümü; yer: uzaktan bakınca zeminin ortalama rengi. */
  ayarla(saat, ezme = {}, yer = 0x55604a) {
    const s = this.saat = { ...SAATLER[saat], ...ezme, bulut: { ...SAATLER[saat].bulut, ...ezme?.bulut } }, h = uHava.value, az = s.azimut * Math.PI / 180, yk = s.yukseklik * Math.PI / 180, r = this.cizer;
    const yon = this.yon = new Vector3(Math.sin(az) * Math.cos(yk), Math.sin(yk), -Math.cos(az) * Math.cos(yk)); this.u.uIsik.value.copy(yon); this.u.uTon.value.set(...s.ton); this.u.uGuc.value = s.guc; this.u.uGece.value = s.gece;
    this.lutG.ciz(r, this.#lut); const W = 512, H = 256, ham = new Uint16Array(W * H * 4); r.readRenderTargetPixels(this.#lut, 0, 0, W, H, ham); r.setRenderTarget(null);
    const oku = (a, v) => { const i = (Math.round(v * (H - 1)) * W + ((Math.round((a / (2 * Math.PI) + .5) * W) % W + W) % W)) * 4; return [0, 1, 2].map(k => DataUtils.fromHalfFloat(ham[i + k])); };
    const a0 = Math.atan2(yon.x, yon.z), ufuk = [0, .12, .4, 1].map(f => { const p = oku(a0 + f * Math.PI, .555), q = oku(a0 - f * Math.PI, .555); return p.map((x, i) => (x + q[i]) / 2); }), tavan = Math.max(...ufuk[2]) * 3.2, kis = Math.min(1, tavan / Math.max(...ufuk[0]));
    ufuk[0] = ufuk[0].map(x => x * kis); // güneşin dibindeki parlama sisi yakmasın
    const ort = [0, 0, 0]; let ag = 0; for (let j = 0; j < 8; j++) { const e = (j + .5) / 8 * Math.PI / 2, w = Math.cos(e) * Math.sin(e); for (let i = 0; i < 16; i++) { oku(i / 16 * 2 * Math.PI, .5 + .5 * Math.sqrt(e / (Math.PI / 2))).forEach((x, k) => { ort[k] += Math.min(x, 6) * w; }); ag += w; } }
    const isik = gunesGecirgenligi(yon).map((x, i) => x * 4.6 * s.guc * s.ton[i]);
    h.set([yon.x, yon.y, yon.z, s.gece, ...isik, h[7], ...ort.map(x => x / ag), 3 / s.gorus, ...ufuk[0], s.sisBoyu, ...ufuk[1], 0, ...ufuk[2], 0, ...ufuk[3], 0]); const yb = Math.hypot(yon.x, yon.z); h[28] = yon.x / yb; h[29] = yon.z / yb;
    this.isik.color.setRGB(...isik); const g = Math.max(...isik) || 1; this.isik.color.multiplyScalar(1 / g); this.isik.intensity = g * Math.PI; this.isik.position.copy(yon);
    const aci = s.gece > .5 ? .0115 : .0072; this.gokU.uDisk.value.set(Math.cos(aci * 1.12), Math.cos(aci), s.gece > .5 ? 34 : 45, 0);
    const yr = new Color(yer); this.cevre.uYer.value.setRGB(...[yr.r, yr.g, yr.b].map((x, i) => x * (isik[i] * Math.max(yon.y, .05) + ort[i] / ag))); this.cevre.uBeyaz.value.setRGB(...isik.map((x, i) => x * .5 + ort[i] / ag * .5));
    this.cevreG.ciz(r, this.#cevre); r.setRenderTarget(null); this.#cevre.texture.mapping = EquirectangularReflectionMapping; this.#pmremRT = this.pmrem.fromEquirectangular(this.#cevre.texture, this.#pmremRT); this.sahne.environment = this.#pmremRT.texture;
    this.bulut.u.uBulut.value.set(s.bulut.ortu, s.bulut.taban, s.bulut.tavan, 0);
  }
  guncelle(dt) { uHava.value[7] += dt; }
  get zaman() { return uHava.value[7]; }

  #bulutKur(gurultu) {
    const u = { uHava, uGurultu: { value: gurultu }, uDerin: { value: null }, uKam: { value: new Vector3() }, uDon: { value: new Matrix3() }, uAci: { value: new Vector4() }, uP: { value: new Vector3() }, uBulut: { value: new Vector4() } };
    // uP: (P22, P32, ters derinlik mi) -> doğrusal derinlik
    this.bulut = gecis(HAVA_GLSL.replaceAll('cameraPosition', 'uKam').replace('uniform vec4 uHava[8];', 'uniform vec4 uHava[8]; uniform vec3 uKam;') + /* glsl */`uniform highp sampler3D uGurultu; uniform highp sampler2D uDerin; uniform mat3 uDon; uniform vec4 uAci, uBulut; uniform vec3 uP;
    float derinlik(vec2 uv) { float z = textureLod(uDerin, uv, 0.).r; if (uP.z < .5) z = z*2.-1.; return abs(uP.y)/max(abs(z + uP.x), 1e-9); }
    float yogunluk(vec3 p, bool ince) { float h = (p.y-uBulut.y)/(uBulut.z-uBulut.y); if (h < 0. || h > 1.) return 0.; p.x += ZAMAN*6.; p.z += ZAMAN*2.;
      float o = textureLod(uGurultu, vec3(p.xz/14000., .35), 0.).r*.65 + textureLod(uGurultu, vec3(p.zx/5200., .7), 0.).r*.35; o = smoothstep(.62-uBulut.x*.55, 1.0-uBulut.x*.55, o);
      float d = o*smoothstep(0., .10, h)*smoothstep(1., .18+.45*o, h); if (d < .02) return 0.;
      d -= (1.-textureLod(uGurultu, p/1700., 0.).r)*.55; if (d < 0.) return 0.; if (ince) d -= (1.-textureLod(uGurultu, p/390., 0.).r)*.22; return clamp(d*2.4, 0., 1.); }
    float hg(float m, float g) { return (1.-g*g)/pow(1.+g*g-2.*g*m, 1.5)*.0796; }
    void main() { vec3 y = uDon*vec3((vUv*2.-1.)*uAci.xy, -1.); float u = length(y), D = derinlik(vUv)*u; vec3 d = y/u; if (abs(d.y) < 1e-4) d.y = 1e-4;
      float ign = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))), a = (uBulut.y-uKam.y)/d.y, b = (uBulut.z-uKam.y)/d.y, t0 = max(min(a,b), 0.), t1 = min(max(a,b), min(D, 34000.)); vec3 C = vec3(0); float T = 1., ta = 0., tw = 0.;
      if (t1 > t0) { float mu = dot(d, ISIK_YONU), faz = mix(hg(mu,.72), hg(mu,-.15), .5)*4.6 + .34, us = clamp(1. + (t1-t0)/14000., 1., 2.3), once = 0.;
        for (int i = 0; i < ADIM_SAYISI; i++) { float sx = pow((float(i)+1.)/float(ADIM_SAYISI), us)*(t1-t0), adim = sx-once, t = t0 + once + adim*ign; once = sx; if (T < .02) break; vec3 p = uKam + d*t; float q = yogunluk(p, t < 11000.);
          if (q > .001) { float L = yogunluk(p+ISIK_YONU*45., false)*70. + yogunluk(p+ISIK_YONU*140., false)*130. + yogunluk(p+ISIK_YONU*330., false)*230.; float h = (p.y-uBulut.y)/(uBulut.z-uBulut.y);
            vec3 S = ISIK_RENGI*(exp(-L*.017)*.75 + exp(-L*.004)*.25)*faz*(1.-.5*exp(-q*7.))*1.9 + ORTAM_ISIGI*(.5+.75*h) + GECE*vec3(.020,.013,.007)*(1.-h); float e = exp(-q*.014*adim), w = T*(1.-e); C += S*w; ta += t*w; tw += w; T *= e; } } }
      if (tw > 1e-4) { float m = ta/tw, k = 1.-smoothstep(16000., 34000., m); C = sisUygula(C/tw, d*m)*tw*k; T = mix(1., T, k); }
      gl_FragColor = vec4(C, T); }`, u, { defines: { ADIM_SAYISI: 48 } });
  }
}
