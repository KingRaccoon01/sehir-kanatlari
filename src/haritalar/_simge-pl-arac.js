// Paris ve Londra simgelerinin ortak model aracı: kodla çizilen doku dizisi, tek malzeme, geometri yazıcısı, yakın/uzak sürüm.
import { BufferGeometry, BufferAttribute, Mesh, MeshStandardMaterial, Matrix4, DataArrayTexture, SRGBColorSpace, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, DoubleSide, Vector4 } from 'three';
import earcut from 'three/src/extras/lib/earcut.js';

const B = 512, TAU = Math.PI * 2, rast = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, gri = (g, a = 1) => `rgba(${g | 0},${g | 0},${g | 0},${a})`;

/** Renk ve veri (R kabartı, G cam, B görünürlük) tuvaline birlikte çizer; y aşağı, dokunun altı y = 512. */
class Tuval {
  constructor() { const yap = () => { const c = document.createElement('canvas'); c.width = c.height = B; return c.getContext('2d', { willReadFrequently: true }); }; this.r = yap(); this.v = yap(); }
  #iki(renk, kab, cam, gor, is) { this.r.fillStyle = this.r.strokeStyle = renk; is(this.r); this.v.fillStyle = this.v.strokeStyle = `rgb(${kab},${Math.round(cam * 255)},${gor * 255})`; is(this.v); }
  k(x, y, w, h, renk, kab = 128, cam = 0, gor = 1) { this.#iki(renk, kab, cam, gor, c => c.fillRect(x, y, w, h)); }
  dolu(yol, renk, kab = 128, cam = 0, gor = 1) { this.#iki(renk, kab, cam, gor, c => { c.beginPath(); yol(c); c.fill(); }); }
  cizgi(yol, en, renk, kab = 200, cam = 0, gor = 1) { this.#iki(renk, kab, cam, gor, c => { c.lineWidth = en; c.beginPath(); yol(c); c.stroke(); }); }
  leke(adet, tohum, boy, koyu, acik) { for (let i = 0; i < adet; i++) { const w = 2 + rast(i + tohum) * boy; this.r.fillStyle = rast(i * 11 + tohum) > .5 ? koyu : acik; this.r.fillRect(rast(i * 3 + tohum) * B, rast(i * 7 + tohum) * B, w, w * (.3 + rast(i + 91))); } }
  akinti(adet, tohum) { for (let i = 0; i < adet; i++) { this.r.fillStyle = `rgba(60,52,42,${.02 + rast(i + tohum) * .05})`; this.r.fillRect(rast(i * 5 + tohum) * B, rast(i * 9 + tohum) * B * .6, 3 + rast(i + 2) * 18, 80 + rast(i + 5) * 260); } }
}
const CAM = '#262d34', tasSira = (t, sira, en, koyu = 222, acik = 28) => { t.k(0, 0, B, B, gri(200), 118); const h = B / sira; for (let j = 0; j < sira; j++) for (let i = 0, x = -rast(j * 3 + 1) * en; x < B; i++) { const w = en * (.75 + rast(i * 7 + j * 3) * .5); t.k(x, j * h, w - 2, h - 2, gri(koyu + rast(i * 11 + j * 29) * acik), 140); x += w; } t.akinti(50, 3); t.leke(160, 6, 40, 'rgba(70,62,46,.07)', 'rgba(255,255,255,.06)'); };
const sivriYol = (x, y, w, h, tepe = .8) => c => { const t = w * tepe; c.moveTo(x, y + h); c.lineTo(x, y + t); c.quadraticCurveTo(x + w * .06, y + t * .35, x + w / 2, y); c.quadraticCurveTo(x + w * .94, y + t * .35, x + w, y + t); c.lineTo(x + w, y + h); c.closePath(); };
const yuvarlakYol = (x, y, w, h) => c => { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); };

/** Katmanlar. m: [en, boy] bir döşemenin metresi (0: yüze bir kez); cam: camın metalikliği, kaba: pürüz (eksi: metal), hucre: gece pencere ızgarası */
const KATMAN = {
  duz: { m: [8, 8], kaba: .8, ciz(t) { t.k(0, 0, B, B, gri(236)); t.leke(260, 4, 60, 'rgba(90,80,70,.06)', 'rgba(255,255,255,.08)'); } },
  tas: { m: [7, 7], kaba: .88, ciz(t) { tasSira(t, 12, 84); } },
  moloz: { m: [6, 6], kaba: .95, ciz(t) { tasSira(t, 20, 40, 160, 85); t.leke(300, 9, 30, 'rgba(60,54,44,.12)', 'rgba(255,250,235,.10)'); } },
  demir: { m: [3, 3], kaba: .6, ciz(t) { t.k(0, 0, B, B, gri(226)); for (const y of [0, 256]) { t.k(0, y + 8, B, 60, gri(240), 176); for (let i = 0; i < 16; i++) for (const q of [22, 52]) t.dolu(c => c.arc(i * 32 + 16, y + q, 6, 0, TAU), gri(250), 235); } t.leke(200, 2, 50, 'rgba(60,40,24,.10)', 'rgba(255,240,220,.08)'); } },
  // kafes kiriş: iki kenar başlığı + çapraz; arası boş
  kafes: { m: [1, 1], kaba: .6, ciz(t) { t.k(0, 0, B, B, gri(205), 60, 0, 0); const cz = (e, r, k) => { for (const [a, b] of [[0, 256], [256, 512]]) { t.cizgi(c => { c.moveTo(a - 20, -20); c.lineTo(b + 20, B + 20); }, e, r, k); t.cizgi(c => { c.moveTo(b + 20, -20); c.lineTo(a - 20, B + 20); }, e, r, k); } }; cz(50, gri(196), 150); cz(20, gri(240), 215); for (const y of [0, B - 74]) { t.k(0, y, B, 74, gri(232), 215); for (let i = 0; i < 8; i++) t.dolu(c => c.arc(i * 64 + 32, y + 37, 10, 0, TAU), gri(252), 245); } } },
  kursun: { m: [6, 6], kaba: .62, ciz(t) { t.k(0, 0, B, B, gri(214)); t.akinti(90, 8); for (let i = 0; i < 90; i++) { t.r.fillStyle = gri(rast(i) > .5 ? 245 : 165, .14); t.r.fillRect(rast(i * 3) * B, rast(i * 7) * B, 10 + rast(i + 3) * 40, 60 + rast(i + 9) * 220); } for (let i = 0; i < 8; i++) { t.k(i * 64, 0, 7, B, gri(242), 225); t.r.fillStyle = gri(90, .5); t.r.fillRect(i * 64 + 7, 0, 5, B); } for (const y of [170, 420]) t.k(0, y, B, 3, gri(170), 100); } },
  arduvaz: { m: [6, 6], kaba: .72, ciz(t) { t.k(0, 0, B, B, gri(150), 100); for (let j = 0; j < 24; j++) for (let i = -1; i < 20; i++) t.k((i + (j % 2) * .5) * B / 19, j * B / 24, B / 19 - 2, B / 24 - 2, gri(176 + rast(i * 19 + j * 23) * 66), 130 + rast(i + j * 7) * 40); t.leke(90, 3, 46, 'rgba(50,60,46,.10)', 'rgba(255,255,255,.07)'); } },
  altin: { m: [4, 4], kaba: -.34, ciz(t) { t.k(0, 0, B, B, gri(240)); t.leke(200, 5, 50, 'rgba(120,80,20,.10)', 'rgba(255,255,255,.14)'); } },
  // giydirme cam: 4 aks x 2 kat
  cam: { m: [6, 7.6], cam: .85, kaba: .5, hucre: [4, 2], ciz(t) { for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const x = i * 128, y = s * 256, o = .86 + rast(i * 7 + s * 3) * .28; t.k(x, y, 128, 256, gri(150), 170); t.k(x + 4, y + 10, 120, 190, `rgb(${150 * o | 0},${166 * o | 0},${176 * o | 0})`, 110, 1); t.k(x + 4, y + 204, 120, 46, `rgb(${112 * o | 0},${124 * o | 0},${134 * o | 0})`, 116, .4); } } },
  camduz: { m: [6, 6], cam: .85, kaba: .3, hucre: [3, 2], ciz(t) { t.k(0, 0, B, B, 'rgb(140,158,170)', 128, 1); t.leke(80, 5, 90, 'rgba(60,80,96,.10)', 'rgba(230,244,250,.10)'); } },
  // metal kaplama + kare pencere (Canary Wharf, Grande Arche): 4 aks x 2 kat
  izgara: { m: [6, 7.6], cam: .7, kaba: .45, hucre: [4, 2], ciz(t) { t.k(0, 0, B, B, gri(232), 170); for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const x = i * 128, y = s * 256; t.k(x, y, 128, 3, gri(150), 90); t.k(x, y, 3, 256, gri(160), 90); t.k(x + 18, y + 44, 92, 152, '#55626c', 80, 1); t.k(x + 62, y + 44, 4, 152, gri(170), 130); } } },
  // iki katlı klasik cephe: altta kemerli, üstte alınlıklı pencere, aks başına gömme ayak
  klasik: { m: [5, 0], cam: .3, kaba: .85, hucre: [1, 3], ciz(t) { tasSira(t, 26, 70, 214, 30); for (const x of [-30, 482]) { t.k(x, 14, 60, 498, gri(244), 205); t.k(x - 5, 14, 70, 18, gri(250), 232); t.k(x - 5, 262, 70, 12, gri(250), 232); } t.k(0, 0, B, 22, gri(250), 250); t.k(0, 22, B, 8, gri(150), 90); t.k(0, 272, B, 20, gri(248), 245); t.k(0, 292, B, 8, gri(150), 90);
    t.dolu(yuvarlakYol(150, 322, 212, 200), gri(248), 215); t.dolu(yuvarlakYol(176, 346, 160, 166), CAM, 50, 1); t.k(253, 346, 6, 166, gri(226), 120); t.k(176, 430, 160, 6, gri(226), 120);
    t.k(150, 86, 212, 182, gri(248), 210); t.dolu(c => { c.moveTo(136, 84); c.lineTo(256, 42); c.lineTo(376, 84); c.closePath(); }, gri(252), 240); t.k(178, 98, 156, 160, CAM, 50, 1); t.k(253, 98, 6, 160, gri(226), 120); for (const y of [146, 200]) t.k(178, y, 156, 5, gri(226), 120); t.k(140, 254, 232, 14, gri(250), 240); } },
  // dikey (perpendicular) gotik cephe: iki sıra çubuklu pencere, aralarda taş panolar
  gotik: { m: [4, 0], cam: .3, kaba: .88, hucre: [3, 3], ciz(t) { tasSira(t, 36, 60, 214, 28); for (let r = 0; r < 3; r++) { const y = r * 170 + 2; t.k(0, y, B, 9, gri(252), 245); for (let i = 0; i < 9; i++) { t.k(i * 57 + 5, y + 12, 47, 22, gri(204), 130); t.dolu(c => c.arc(i * 57 + 28, y + 23, 8, 0, TAU), gri(248), 225); } t.k(96, y + 42, 320, 120, gri(246), 212); for (let i = 0; i < 3; i++) t.dolu(sivriYol(110 + i * 100, y + 48, 88, 112, .7), '#38424b', 60, 1); t.k(110, y + 108, 290, 7, gri(240), 190); }
    for (const x of [-40, 472]) { t.k(x, 0, 80, B, gri(246), 235); for (let j = 0; j < 9; j++) t.k(x + 24, j * 57 + 8, 32, 42, gri(200), 165); } } },
  // dar çubuklu taş pano (Elizabeth Kulesi gövdesi): az ve ince pencere
  pano: { m: [3.9, 0], cam: .3, kaba: .88, hucre: [3, 1], ciz(t) { t.k(0, 0, B, B, gri(226), 140); for (let i = 0; i <= 6; i++) t.k(i * 85 - 9, 0, 18, B, gri(250), 225); for (let i = 0; i < 6; i++) { t.dolu(sivriYol(i * 85 + 15, 30, 56, 440, 1), gri(198), 105); if (i % 2) t.dolu(sivriYol(i * 85 + 24, 120, 38, 250, 1), '#38424b', 60, 1); } t.k(0, 0, B, 20, gri(252), 240); t.k(0, 480, B, 32, gri(244), 220); t.akinti(40, 5); } },
  // tek büyük sivri kemerli vitray
  vitray: { m: [0, 0], cam: .35, kaba: .88, hucre: [2, 3], ciz(t) { t.k(0, 0, B, B, gri(226), 150); t.dolu(sivriYol(16, 4, 480, 508, .8), gri(250), 220); t.dolu(sivriYol(56, 44, 400, 468, .8), CAM, 40, 1); for (const x of [56, 256]) t.cizgi(sivriYol(x + 6, 190, 188, 330, .8), 14, gri(238), 190); t.k(249, 190, 14, 322, gri(238), 190); t.cizgi(c => c.arc(256, 160, 62, 0, TAU), 13, gri(238), 190); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; t.cizgi(c => c.arc(256 + Math.cos(a) * 32, 160 + Math.sin(a) * 32, 22, 0, TAU), 6, gri(232), 180); } for (const x of [150, 356]) t.k(x - 4, 260, 8, 252, gri(232), 180); for (let y = 300; y < B; y += 46) t.k(56, y, 400, 4, gri(120), 120); } },
  // yuvarlak kemerli taş pencere
  pencere: { m: [0, 0], cam: .3, kaba: .88, hucre: [1, 2], ciz(t) { t.k(0, 0, B, B, gri(228), 150); t.dolu(yuvarlakYol(40, 20, 432, 492), gri(250), 222); t.dolu(yuvarlakYol(104, 84, 304, 428), CAM, 40, 1); t.k(248, 84, 16, 428, gri(228), 170); for (const y of [240, 370]) t.k(104, y, 304, 12, gri(228), 170); } },
  gul: { m: [0, 0], cam: .35, kaba: .88, hucre: [3, 3], ciz(t) { t.k(0, 0, B, B, gri(232), 150); const d = r => c => c.arc(256, 256, r, 0, TAU); t.dolu(d(252), gri(250), 225); t.dolu(d(222), CAM, 40, 1); const isin = (n, r0, r1, e) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; t.cizgi(c => { c.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); c.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1); }, e, gri(244), 195); t.cizgi(c => c.arc(256 + Math.cos(a + Math.PI / n) * r1, 256 + Math.sin(a + Math.PI / n) * r1, r1 * Math.PI / n * .8, 0, TAU), e * .7, gri(240), 190); } }; isin(24, 128, 196, 8); isin(12, 34, 104, 9); t.cizgi(d(124), 11, gri(246), 200); t.cizgi(d(32), 12, gri(246), 200); } },
  // Elizabeth Kulesi kadranı: opal cam, siyah demir, Roma rakamları; ibreler ayrı geometri
  kadran: { m: [0, 0], kaba: .5, ciz(t) { t.k(0, 0, B, B, '#c9a24a', 190); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) t.dolu(c => c.arc(x * B, y * B, 58, 0, TAU), '#23324a', 150); const d = r => c => c.arc(256, 256, r, 0, TAU); t.dolu(d(254), '#1b2434', 210); t.dolu(d(238), '#f6f1df', 140); t.cizgi(d(226), 5, '#1b2434'); t.cizgi(d(202), 4, '#1b2434'); t.cizgi(d(128), 5, '#1b2434'); t.cizgi(d(60), 3, '#39435a');
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, r0 = i % 5 ? 208 : 202; t.cizgi(c => { c.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); c.lineTo(256 + Math.cos(a) * 226, 256 + Math.sin(a) * 226); }, i % 5 ? 4 : 9, '#1b2434'); } for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; t.cizgi(c => { c.moveTo(256 + Math.cos(a) * 30, 256 + Math.sin(a) * 30); c.lineTo(256 + Math.cos(a) * 128, 256 + Math.sin(a) * 128); }, 2, '#5a6274'); }
    'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((y, i) => { for (const c of [t.r, t.v]) { c.save(); c.translate(256, 256); c.rotate(i / 12 * TAU); c.fillStyle = c === t.r ? '#141b28' : 'rgb(190,0,255)'; c.font = 'bold 58px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(.82, 1.12); c.fillText(y, 0, -146); c.restore(); } }); } },
  // eşkenar dörtgen cam (Louvre piramidi)
  baklava: { m: [4.4, 6.6], cam: .8, kaba: .3, hucre: [2, 2], ciz(t) { t.k(0, 0, B, B, '#8fa2ab', 110, 1); for (let i = -2; i < 4; i++) for (const y of [1, -1]) { t.cizgi(c => { c.moveTo(i * 256, y > 0 ? 0 : B); c.lineTo(i * 256 + 512, y > 0 ? B : 0); }, 13, '#dfe5e8', 215); } } },
};
const ADLAR = Object.keys(KATMAN), NO = Object.fromEntries(ADLAR.map((a, i) => [a, i])); let onbellek = null;
function dokular() {
  if (onbellek) return onbellek; const D = ADLAR.length, renk = new Uint8Array(B * B * 4 * D), veri = new Uint8Array(B * B * 4 * D), H = new Float32Array(B * B), m = B - 1;
  ADLAR.forEach((ad, l) => {
    const t = new Tuval(); KATMAN[ad].ciz(t); const r = t.r.getImageData(0, 0, B, B).data, v = t.v.getImageData(0, 0, B, B).data, o = l * B * B * 4; for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) H[y * B + x] = v[((m - y) * B + x) * 4];
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const k = o + (y * B + x) * 4, q = ((m - y) * B + x) * 4, h = H[y * B + x], ort = (H[((y - 9) & m) * B + x] + H[((y + 9) & m) * B + x] + H[y * B + ((x - 9) & m)] + H[y * B + ((x + 9) & m)]) / 4, golge = Math.max(.5, 1 - Math.max(0, ort - h) * .006); for (let c = 0; c < 3; c++) renk[k + c] = r[q + c] * golge; renk[k + 3] = 255;
      veri[k] = Math.min(255, Math.max(0, 128 + (H[y * B + ((x - 1) & m)] - H[y * B + ((x + 1) & m)]) * .5)); veri[k + 1] = Math.min(255, Math.max(0, 128 + (H[((y - 1) & m) * B + x] - H[((y + 1) & m) * B + x]) * .5)); veri[k + 2] = v[q + 1]; veri[k + 3] = v[q + 2]; }
  });
  return onbellek = { renk, veri, D };
}

/** isikGucu: gece 1, gün batımında az, gündüz 0 */
export function simgeMalzemesi({ kalite, anizotropi, saat }) {
  const { renk, veri, D } = dokular(), doku = (d, s) => { const t = new DataArrayTexture(d, B, B, D); if (s) t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(anizotropi, 8); t.needsUpdate = true; return t; };
  const tRenk = doku(renk, true), tVeri = doku(veri, false), stil = ADLAR.map(a => { const k = KATMAN[a]; return new Vector4(k.cam ?? 0, k.kaba, k.hucre?.[0] ?? 0, k.hucre?.[1] ?? 0); }), guc = saat === 'gece' ? 1 : saat === 'gunbatimi' ? .3 : 0;
  const m = new MeshStandardMaterial({ roughness: .9, metalness: 0, side: DoubleSide, alphaToCoverage: kalite.msaa > 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uRenkD: { value: tRenk }, uVeriD: { value: tVeri }, uStil: { value: stil }, uIsikGucu: { value: guc } });
    s.vertexShader = 'attribute vec2 aU; attribute vec4 aR, aI; varying vec2 vU_; varying vec4 vR, vI; varying float vNy;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvU_ = aU; vR = vec4(pow(aR.rgb, vec3(2.2)), aR.a*255.); vI = vec4(aI.rgb*aI.rgb, aI.a); vNy = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`varying vec2 vU_; varying vec4 vR, vI; varying float vNy; uniform highp sampler2DArray uRenkD, uVeriD; uniform vec4 uStil[${D}]; uniform float uIsikGucu;
      float rs(vec3 p) { p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y)*p.z); }
      void main() { float kat = floor(vR.a + .5); vec4 st = uStil[int(kat)], dRenk = texture(uRenkD, vec3(vU_, kat)), dVeri = texture(uVeriD, vec3(vU_, kat)); vec2 gx = dFdx(vU_), gy = dFdy(vU_); float sik = max(length(gx), length(gy)), cam = dVeri.b, pr = 0.; vec2 huc = floor(vU_*st.zw + 1e-3); if (st.z > .5) pr = rs(vec3(huc, kat)); float yakinlik = 1. - smoothstep(.15, .7, sik*max(st.z, 1.));`)
      .replace('#include <map_fragment>', /* glsl */`diffuseColor.rgb = dRenk.rgb*vR.rgb; if (st.x > .6) diffuseColor.rgb *= mix(1., .82 + .36*pr, cam*yakinlik);
        diffuseColor.a = mix(clamp((dVeri.a - .5)/max(fwidth(dVeri.a), .02) + .5, 0., 1.), dVeri.a, smoothstep(.0015, .008, sik)); if (diffuseColor.a < ${kalite.msaa > 0 ? '.04' : '.4'}) discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(abs(st.y), .08 + .1*pr, cam);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(cam*st.x, step(st.y, 0.));')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec3 e1 = dFdx(-vViewPosition), e2 = dFdy(-vViewPosition), r1 = cross(e2, normal), r2 = cross(normal, e1); float det = dot(e1, r1); vec3 T = (r1*gx.x + r2*gy.x)*sign(det), K = (r1*gx.y + r2*gy.y)*sign(det); float b = inversesqrt(max(max(dot(T,T), dot(K,K)), 1e-20)); vec2 e = (dVeri.rg - .50196)*2.; e += cam*st.x*(vec2(pr, fract(pr*7.7)) - .5)*.03*yakinlik; if (b < 1e9) normal = normalize(normal + (T*e.x + K*e.y)*b); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`if (uIsikGucu > 0.) { vec3 nD = inverseTransformDirection(normal, viewMatrix); /* yüzler yönüne ve kabartısına göre ayrışsın */ totalEmissiveRadiance += diffuseColor.rgb*vI.rgb*(1. - cam*.8)*clamp(1.05 - .55*vNy + .7*(vNy - nD.y) + .2*dot(nD.xz, vec2(.6, .8)), .15, 1.8)*uIsikGucu*1.25; // aşağıdan aydınlatma: tavan parlak, çatı sönük
        if (cam > .01 && vI.a > 0.) totalEmissiveRadiance += cam*mix(vI.a, step(pr, vI.a), yakinlik)*mix(vec3(1., .6, .26), vec3(1., .84, .62), fract(pr*5.3))*(.5 + .9*fract(pr*9.1))*uIsikGucu; }`);
  };
  return { malzeme: m, birak() { tRenk.dispose(); tVeri.dispose(); } };
}

/** Kemer çizgisi: sol alttan sağ alta [x,y] noktaları. yuk verilirse sivri (gotik) kemer. */
export function kemer(cx, w, y0, omuz, yuk = 0, n = 8) {
  const l = [[cx - w / 2, y0], [cx - w / 2, omuz]]; if (!yuk) for (let i = 1; i < 2 * n; i++) { const a = Math.PI * (1 - i / (2 * n)); l.push([cx + Math.cos(a) * w / 2, omuz + Math.sin(a) * w / 2]); }
  else { const R = (yuk * yuk + w * w / 4) / w, son = Math.atan2(yuk, w / 2 - R); for (let i = 1; i <= n; i++) { const a = Math.PI + (son - Math.PI) * i / n; l.push([cx - w / 2 + R + Math.cos(a) * R, omuz + Math.sin(a) * R]); } for (let i = l.length - 2; i > 1; i--) l.push([2 * cx - l[i][0], l[i][1]]); }
  l.push([cx + w / 2, omuz], [cx + w / 2, y0]); return l;
}
/** Tabanında kapı boşlukları olan dikdörtgen yüz. */
export const kapiliYuz = (x0, x1, y0, y1, kapilar = []) => [[x0, y0], ...kapilar.flat(), [x1, y0], [x1, y1], [x0, y1]];
export const daire = (cx, cy, r, n = 24) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * TAU) * r, cy + Math.sin(i / n * TAU) * r]);
export const ara = (tablo, y) => { let i = 1; while (i < tablo.length - 1 && tablo[i][0] < y) i++; const [a, p] = tablo[i - 1], [b, q] = tablo[i]; return p + (q - p) * Math.min(1, Math.max(0, (y - a) / (b - a))); };

const _m = new Matrix4(), _n = new Matrix4();
/** Geometri yazıcısı. Yerel eksen: y=0 yapının tabanı; `it` ile iç içe taşınır/döner/aynalanır. */
export class Model {
  constructor(yakin, konum, s) { this.yakin = yakin; this.konum = konum; this.s = s; this.kap = 8192; this.n = 0; this.P = new Float32Array(this.kap * 3); this.N = new Int8Array(this.kap * 4); this.U = new Float32Array(this.kap * 2); this.R = new Uint8Array(this.kap * 4); this.I = new Uint8Array(this.kap * 4); this.D = []; this.M = new Matrix4(); this.ayna = false; this.katman = 'tas'; this.renk = [255, 255, 255]; this.isikR = null; this.pencereP = 0; this.y0 = 0; this.y1 = 1; this.g0 = 1; this.g1 = 1; }
  boya(katman, renk, pencere = 0) { if (!(katman in NO)) throw new Error('Simge katmanı yok: ' + katman); this.katman = katman; this.renk = renk; this.pencereP = pencere; return this; }
  /** Gece dıştan aydınlatma rengi (0..255) ve y0..y1 arasında gücü. */
  aydinlat(renk, y0 = 0, y1 = 1, g0 = 1, g1 = 1) { this.isikR = renk; this.y0 = y0; this.y1 = y1; this.g0 = g0; this.g1 = g1; return this; }
  /** o: { x, y, z, don (y ekseni), egX, egZ, ayna (x'i çevir), olcek } */
  it({ x = 0, y = 0, z = 0, don = 0, egX = 0, egZ = 0, ayna = false, olcek = 1 }, is) {
    const eski = this.M.clone(), ea = this.ayna; this.M.multiply(_m.makeTranslation(x, y, z)); if (don) this.M.multiply(_m.makeRotationY(don)); if (egX) this.M.multiply(_m.makeRotationX(egX)); if (egZ) this.M.multiply(_m.makeRotationZ(egZ)); if (olcek !== 1) this.M.multiply(_m.makeScale(olcek, olcek, olcek)); if (ayna) { this.M.multiply(_m.makeScale(-1, 1, 1)); this.ayna = !ea; }
    is(this); this.M = eski; this.ayna = ea;
  }
  /** Dört yön (kare simetri) ya da n eşit açı. */
  cevre(n, is, a0 = 0) { for (let i = 0; i < n; i++) this.it({ don: a0 + i / n * TAU }, () => is(this, i)); }
  kose(x, y, z, nx, ny, nz, u, v) {
    if (this.n === this.kap) { this.kap *= 2; for (const [a, c] of [['P', 3], ['N', 4], ['U', 2], ['R', 4], ['I', 4]]) { const d = new this[a].constructor(this.kap * c); d.set(this[a]); this[a] = d; } }
    const i = this.n++, e = this.M.elements, Y = e[1] * x + e[5] * y + e[9] * z + e[13]; this.P[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; this.P[i * 3 + 1] = Y; this.P[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, c = e[2] * nx + e[6] * ny + e[10] * nz, L = 127 / (Math.hypot(a, b, c) || 1); this.N[i * 4] = a * L; this.N[i * 4 + 1] = b * L; this.N[i * 4 + 2] = c * L; this.U[i * 2] = u; this.U[i * 2 + 1] = v;
    this.R[i * 4] = this.renk[0]; this.R[i * 4 + 1] = this.renk[1]; this.R[i * 4 + 2] = this.renk[2]; this.R[i * 4 + 3] = NO[this.katman];
    if (this.isikR) { const t = Math.min(1, Math.max(0, (Y - this.y0) / (this.y1 - this.y0))), g = Math.sqrt(this.g0 + (this.g1 - this.g0) * t); for (let k = 0; k < 3; k++) this.I[i * 4 + k] = Math.min(255, Math.sqrt(this.isikR[k] / 255) * 255 * g); } this.I[i * 4 + 3] = this.pencereP * 255; return i;
  }
  uc(a, b, c) { if (this.ayna) this.D.push(a, c, b); else this.D.push(a, b, c); }
  /** a,b altta, c b'nin, d a'nın üstünde (dıştan bakınca saat yönü tersine); uv metredir, katmanın ölçüsüne bölünür. uv yoksa yüze bir kez döşenir. */
  dort(a, b, c, d, uv) {
    const ux = b[0] - a[0] + c[0] - d[0], uy = b[1] - a[1] + c[1] - d[1], uz = b[2] - a[2] + c[2] - d[2], vx = d[0] - a[0] + c[0] - b[0], vy = d[1] - a[1] + c[1] - b[1], vz = d[2] - a[2] + c[2] - b[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, [mu, mv] = KATMAN[this.katman].m; let t;
    if (uv) t = uv; else { const L = Math.hypot(ux, uy, uz) / 2, H = Math.hypot(vx, vy, vz) / 2, u1 = mu ? (mv ? L / mu : Math.max(1, Math.round(L / mu))) : 1, v0 = mu && mv && Math.abs(ny) < Math.hypot(nx, nz) ? a[1] / mv : 0, v1 = mv ? v0 + H / mv : 1; t = [0, v0, u1, v0, u1, v1, 0, v1]; }
    const p = this.kose(...a, nx, ny, nz, t[0], t[1]), q = this.kose(...b, nx, ny, nz, t[2], t[3]), r = this.kose(...c, nx, ny, nz, t[4], t[5]), s = this.kose(...d, nx, ny, nz, t[6], t[7]); this.uc(p, q, r); this.uc(p, r, s);
  }
  ucgen(a, b, c) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(ux, uy, uz) || 1, N = Math.hypot(nx, ny, nz) || 1, [mu, mv] = KATMAN[this.katman].m, su = (vx * ux + vy * uy + vz * uz) / L, sv = N / L, W = mu || L, H = mv || sv; this.uc(this.kose(...a, nx, ny, nz, 0, 0), this.kose(...b, nx, ny, nz, L / W, 0), this.kose(...c, nx, ny, nz, su / W, sv / H)); }
  /** Kutu: (x,z) merkez, y taban. uc: üst yüz, alt: alt yüz */
  kutu(x, y, z, w, h, d, { ust = true, alt = false } = {}) { this.kesik(x, y, z, w, d, w, d, h, { ust, alt }); }
  /** Kesik piramit: tabanda w x d, tepede w1 x d1. */
  kesik(x, y, z, w, d, w1, d1, h, { ust = true, alt = false } = {}) {
    const A = [[-1, 1], [1, 1], [1, -1], [-1, -1]], a = A.map(([p, q]) => [x + p * w / 2, y, z + q * d / 2]), b = A.map(([p, q]) => [x + p * w1 / 2, y + h, z + q * d1 / 2]); for (let i = 0; i < 4; i++) { const j = (i + 1) & 3; this.dort(a[i], a[j], b[j], b[i]); }
    if (ust && w1 > .01) this.dort(b[0], b[1], b[2], b[3]); if (alt) this.dort(a[3], a[2], a[1], a[0]);
  }
  /** a'dan b'ye kiriş; w yatay, h dikine kalınlık. Kafes katmanında döşeme kirişin enine uyar. */
  kiris(a, b, w, h = w, uclar = false) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L; let sx = -dz, sy = 0, sz = dx, q = Math.hypot(sx, sz); if (q < 1e-3) { sx = 1; sz = 0; q = 1; } sx /= q; sz /= q; const tx = sy * dz - sz * dy, ty = sz * dx - sx * dz, tz = sx * dy - sy * dx, k = this.katman === 'kafes';
    const n = (p, i, j) => [p[0] + sx * i * w / 2 + tx * j * h / 2, p[1] + sy * i * w / 2 + ty * j * h / 2, p[2] + sz * i * w / 2 + tz * j * h / 2], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) { const c = C[i], e = C[(i + 1) & 3], en = i & 1 ? h : w, m = KATMAN[this.katman].m[0] || 1, u = k ? Math.max(1, Math.round(L / en / 2)) : L / m, v = k ? 1 : en / m; this.dort(n(a, ...e), n(a, ...c), n(b, ...c), n(b, ...e), [0, 0, 0, v, u, v, u, 0]); }
    if (uclar) { this.dort(...C.map(c => n(b, ...c)).reverse()); this.dort(...C.map(c => n(a, ...c))); }
  }
  boru(noktalar, w, h = w) { for (let i = 1; i < noktalar.length; i++) this.kiris(noktalar[i - 1], noktalar[i], w, h); }
  /** Dönel yüzey: profil [[r, y], ...] aşağıdan yukarı. yumusak: dikine de yuvarlak; bas/son: açı aralığı */
  donel(x, z, profil, n = 16, { yumusak = false, bas = 0, son = TAU, koseli = false } = {}) {
    const [mu, mv] = KATMAN[this.katman].m, R = Math.max(...profil.map(p => p[0])), cevre = R * (son - bas), tu = mu ? Math.max(1, Math.round(cevre / mu)) : n, yuz = profil.slice(1).map((p, i) => { const [r0, y0] = profil[i], L = Math.hypot(p[0] - r0, p[1] - y0) || 1; return [(p[1] - y0) / L, (r0 - p[0]) / L, L]; }); let boy = mv ? profil[0][1] : 0; const top = yuz.reduce((t, q) => t + q[2], 0);
    for (let s = 0; s < yuz.length; s++) {
      const [r0, y0] = profil[s], [r1, y1] = profil[s + 1], q = yuz[s], nr = k => { if (!yumusak) return q; const a = yuz[Math.max(0, k - 1)], b = yuz[Math.min(yuz.length - 1, k)]; return [a[0] + b[0], a[1] + b[1]]; }, a = nr(s), b = nr(s + 1), v0 = mv ? boy / mv : boy / top; boy += q[2]; const v1 = mv ? boy / mv : boy / top; if (q[2] < 1e-4) continue;
      let on = -1, onu = -1; const nokta = (i, aci) => { const c = Math.cos(aci), t = Math.sin(aci), N = koseli ? (bas + (i + .5) / n * (son - bas)) : aci, cn = Math.cos(N), tn = Math.sin(N); return [c, t, cn, tn]; };
      const yaz = (i, k) => { const aci = bas + i / n * (son - bas), [c, t, cn, tn] = koseli ? nokta(k, aci) : nokta(i, aci), u = i / n * tu; return [this.kose(x + c * r0, y0, z - t * r0, cn * a[0], a[1], -tn * a[0], u, v0), this.kose(x + c * r1, y1, z - t * r1, cn * b[0], b[1], -tn * b[0], u, v1)]; };
      for (let i = 0; i < n; i++) { let p, r; if (koseli) { [p, r] = yaz(i, i); } else if (i) { p = on; r = onu; } else [p, r] = yaz(0, 0); const [q2, s2] = yaz(i + 1, i); if (r0 > 1e-3) this.uc(p, q2, s2); if (r1 > 1e-3) this.uc(p, s2, r); on = q2; onu = s2; }
    }
  }
  /** Yerel xy düzleminde, +z'ye bakan düz yüz; dis/delikler [[x,y],...] */
  yuz(dis, delikler = [], z = 0, ters = false) {
    const duz = [], ind = [], [mu, mv] = KATMAN[this.katman].m; for (const p of dis) duz.push(p[0], p[1]); for (const d of delikler) { ind.push(duz.length / 2); for (const p of d) duz.push(p[0], p[1]); } const T = earcut(duz, ind.length ? ind : null, 2), b = this.n; let xa = 1e9, xb = -1e9, ya = 1e9, yb = -1e9; for (const p of dis) { xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
    for (let i = 0; i < duz.length; i += 2) this.kose(duz[i], duz[i + 1], z, 0, 0, ters ? -1 : 1, (duz[i] - xa) / (mu || xb - xa), mv ? duz[i + 1] / mv : (duz[i + 1] - ya) / (yb - ya));
    for (let i = 0; i < T.length; i += 3) { const [p, q, r] = [T[i], T[i + 1], T[i + 2]], al = (duz[2 * q] - duz[2 * p]) * (duz[2 * r + 1] - duz[2 * p + 1]) - (duz[2 * r] - duz[2 * p]) * (duz[2 * q + 1] - duz[2 * p + 1]); if (al > 0 === !ters) this.uc(b + p, b + q, b + r); else this.uc(b + p, b + r, b + q); }
  }
  /** xy çizgisini z0..z1 boyunca uzatır (kemer içi, pah). Çizginin sağına bakar; ters: soluna. */
  serit(cizgi, z0, z1, ters = false) { let boy = 0; const [mu, mv] = KATMAN[this.katman].m, D = Math.abs(z1 - z0); for (let i = 1; i < cizgi.length; i++) { const p = cizgi[i - 1], q = cizgi[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1e-4) continue; const u0 = boy / (mu || 4); boy += L; const u1 = boy / (mu || 4), v = D / (mv || 4), a = [p[0], p[1], z0], b = [q[0], q[1], z0], c = [q[0], q[1], z1], d = [p[0], p[1], z1]; if (ters !== z1 > z0) this.dort(a, b, c, d, [u0, 0, u1, 0, u1, v, u0, v]); else this.dort(b, a, d, c, [u1, 0, u0, 0, u0, v, u1, v]); } }
  /** Kalın levha: ön, arka ve kenarlar. dis saat yönü tersine, delikler herhangi yönde. */
  levha(dis, delikler, z0, z1) { const yon = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a > 0; }; this.yuz(dis, delikler, z1); this.yuz(dis, delikler, z0, true); const h = p => [...p, p[0]]; this.serit(h(dis), z0, z1, !yon(dis)); for (const d of delikler) this.serit(h(d), z0, z1, yon(d)); }
  /** Yatay çokgen gövde: p = [x0,z0,x1,z1,...] (sıra önemsiz). delik desteklenir; cati: false üstü açık */
  prizma(p, y0, y1, { delikler = [], cati = true } = {}) {
    const alan = q => { let a = 0; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1]; return a; };
    const duvar = (q, ic) => { const n = q.length / 2, t = alan(q) > 0 !== ic; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b] = t ? [j, i] : [i, j]; if (Math.hypot(q[2 * a] - q[2 * b], q[2 * a + 1] - q[2 * b + 1]) < .05) continue; this.dort([q[2 * a], y0, q[2 * a + 1]], [q[2 * b], y0, q[2 * b + 1]], [q[2 * b], y1, q[2 * b + 1]], [q[2 * a], y1, q[2 * a + 1]]); } };
    duvar(p, false); for (const d of delikler) duvar(d, true); if (cati) this.tavan(p, y1, delikler);
  }
  tavan(p, y, delikler = []) { const hepsi = [...p], ind = []; for (const d of delikler) { ind.push(hepsi.length / 2); hepsi.push(...d); } const T = earcut(hepsi, ind.length ? ind : null, 2), b = this.n, [mu, mv] = KATMAN[this.katman].m; for (let i = 0; i < hepsi.length; i += 2) this.kose(hepsi[i], y, hepsi[i + 1], 0, 1, 0, hepsi[i] / (mu || 6), hepsi[i + 1] / (mv || 6)); for (let i = 0; i < T.length; i += 3) { const [p0, q, r] = [T[i], T[i + 1], T[i + 2]], al = (hepsi[2 * q] - hepsi[2 * p0]) * (hepsi[2 * r + 1] - hepsi[2 * p0 + 1]) - (hepsi[2 * r] - hepsi[2 * p0]) * (hepsi[2 * q + 1] - hepsi[2 * p0 + 1]); if (al < 0) this.uc(b + p0, b + q, b + r); else this.uc(b + p0, b + r, b + q); } }
  /** Beşik çatı: x boyunca mahya; alin: üçgen alınlıklar */
  besik(x0, x1, z0, z1, y, h, { alin = true, kirma0 = 0, kirma1 = 0 } = {}) { const zm = (z0 + z1) / 2, a = x0 + kirma0, b = x1 - kirma1; this.dort([x0, y, z1], [x1, y, z1], [b, y + h, zm], [a, y + h, zm]); this.dort([x1, y, z0], [x0, y, z0], [a, y + h, zm], [b, y + h, zm]); if (alin || kirma1) this.ucgen([x1, y, z1], [x1, y, z0], [b, y + h, zm]); if (alin || kirma0) this.ucgen([x0, y, z0], [x0, y, z1], [a, y + h, zm]); }
  /** Sütun: kaide + gövde + başlık */
  sutun(x, y, z, r, h, n = this.yakin ? 10 : 6) { this.donel(x, z, this.yakin ? [[r * 1.3, y], [r * 1.3, y + r * .5], [r, y + r * .8], [r * .86, y + h - r * 1.6], [r * 1.35, y + h - r * .5], [r * 1.35, y + h]] : [[r, y], [r * .9, y + h]], n); }
  /** Ayakta insan biçimli heykel; uzakta bir taş kütlesi */
  heykel(x, y, z, h) { this.donel(x, z, (this.yakin ? [[.17, 0], [.2, .08], [.13, .42], [.2, .68], [.18, .8], [.06, .85], [.085, .92], [.07, .98], [0, 1]] : [[.18, 0], [.17, .8], [0, 1]]).map(([r, t]) => [r * h, y + t * h]), this.yakin ? 7 : 4, { yumusak: true }); }
  /** Kare tabanlı sivri kule (pinnacle) */
  sivri(x, y, z, w, h, kule = h) { this.kesik(x, y + kule, z, w * 1.15, w * 1.15, .02, .02, h, { ust: false }); this.kutu(x, y, z, w, kule, w, { ust: false }); }

  // --- çarpışma: yalnız yakın sürüm yazılırken, geçerli dönüşümle dünyaya
  #dunya(is) { if (!this.yakin) return; is(_n.multiplyMatrices(this.konum, this.M).elements); }
  engelKutu(x, z, w, d, y0, y1, ad = this.ad) { this.#dunya(e => this.s.carpisma.kutu(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14], w, d, Math.atan2(-e[2], e[0]), y0 + e[13], y1 + e[13], ad)); }
  engelKoni(x, z, r0, r1, y0, y1, ad = this.ad) { this.#dunya(e => this.s.carpisma.koni(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14], r0, r1, y0 + e[13], y1 + e[13], ad)); }
  engelCizgi(a, b, r, ad = this.ad) { this.#dunya(e => { const t = p => [0, 1, 2].map(i => e[i] * p[0] + e[4 + i] * p[1] + e[8 + i] * p[2] + e[12 + i]); this.s.carpisma.cizgi(...t(a), ...t(b), r, ad); }); }
  engelPrizma(p, y0, y1, ad = this.ad) { this.#dunya(e => { const q = []; for (let i = 0; i < p.length; i += 2) q.push(e[0] * p[i] + e[8] * p[i + 1] + e[12], e[2] * p[i] + e[10] * p[i + 1] + e[14]); this.s.carpisma.prizma(q, y0 + e[13], y1 + e[13], ad); }); }
  /** x boyunca w genişlikte, z boyunca d derinlikte duvarda kemer boşluğunun üstü: basamak basamak */
  engelKemer(cizgi, z, d, tavan, x0, x1) { let en = 0; for (const p of cizgi) en = Math.max(en, p[1]); const orta = (cizgi[0][0] + cizgi.at(-1)[0]) / 2, w = cizgi.at(-1)[0] - cizgi[0][0]; this.engelKutu((x0 + cizgi[0][0]) / 2, z, cizgi[0][0] - x0, d, cizgi[0][1] - 3, tavan); this.engelKutu((x1 + cizgi.at(-1)[0]) / 2, z, x1 - cizgi.at(-1)[0], d, cizgi[0][1] - 3, tavan); const N = 8; for (let i = 0; i < N; i++) { const a = cizgi[0][0] + w * i / N, b = a + w / N, m = Math.abs(a - orta) > Math.abs(b - orta) ? a + w / N * .4 : b - w / N * .4; let y = 0; for (let k = 1; k < cizgi.length; k++) { const p = cizgi[k - 1], q = cizgi[k]; if (q[0] > p[0] && m >= p[0] && m <= q[0]) y = p[1] + (q[1] - p[1]) * (m - p[0]) / (q[0] - p[0]); } this.engelKutu((a + b) / 2, z, w / N, d, y, tavan); } }
  lamba(x, y, z, renk, yanip = 0) { this.#dunya(e => this.s.isik(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], renk, yanip)); }

  ag(malzeme) {
    const g = new BufferGeometry(), n = this.n; g.setAttribute('position', new BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new BufferAttribute(this.N.slice(0, n * 4), 4, true)); g.setAttribute('aU', new BufferAttribute(this.U.slice(0, n * 2), 2)); g.setAttribute('aR', new BufferAttribute(this.R.slice(0, n * 4), 4, true)); g.setAttribute('aI', new BufferAttribute(this.I.slice(0, n * 4), 4, true));
    g.setIndex(new BufferAttribute(n > 65535 ? Uint32Array.from(this.D) : Uint16Array.from(this.D), 1)); g.computeBoundingSphere(); const m = new Mesh(g, malzeme); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.copy(this.konum); m.name = this.ad; return m;
  }
}

/**
 * modeller: [{ ad, x, y, z, yon, gecis? (m, yakın sürümün uzaklığı), kur(m, veri) }]; `kur` iki kez çağrılır: m.yakin true / false.
 * Dönen: { kare(kamera), malzeme, birak, ucgen }
 */
/** Gizlenen simgelerin boşalan yerine motorun diktiği ağaçları siler (modelin içinden çıkmasınlar). Ağaçlar kur'dan sonra dikildiği için ilk karede çağrılır. */
function agaclariSil(s, adlar, binalar) {
  const izler = [...adlar.flatMap(ad => s.simge(ad).iz), ...binalar.map(i => s.bina(i).dis)].map(p => { const x = p.filter((_, i) => !(i & 1)), z = p.filter((_, i) => i & 1); return { p, x0: Math.min(...x) - 3, x1: Math.max(...x) + 3, z0: Math.min(...z) - 3, z1: Math.max(...z) + 3 }; }), gorulen = new Set(); let silinen = 0;
  const yakinMi = ({ p }, x, z) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const [a, b, c, d] = [p[j], p[j + 1], p[i], p[i + 1]], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); if (Math.hypot(a + u * t - x, b + v * t - z) < 3) return true; if (d > z !== b > z && x < (a - c) * (z - d) / (b - d) + c) ic = !ic; } return ic; };
  s.kok.traverse(o => { const y = o.geometry?.attributes.aYer; if (!y || gorulen.has(y)) return; gorulen.add(y); for (let i = 0; i < y.count; i++) { const x = y.getX(i) + o.position.x, z = y.getZ(i) + o.position.z; if (izler.some(k => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && yakinMi(k, x, z))) { y.setW(i, 0); silinen++; } } y.needsUpdate = true; });
  return silinen;
}
export function simgeleriKur(s, modeller, gizlenen = [], gizliBina = []) {
  const { malzeme, birak } = simgeMalzemesi(s), liste = [], ucgen = {};
  for (const o of modeller) { const konum = new Matrix4().makeRotationY(o.yon ?? 0).setPosition(o.x, o.y, o.z), yap = yakin => { const m = new Model(yakin, konum, s); m.ad = o.ad; o.kur(m); const a = m.ag(malzeme); s.kok.add(a); (ucgen[o.ad] ??= []).push(m.D.length / 3); return a; }; liste.push({ x: o.x, y: o.y, z: o.z, d: o.gecis ?? 1300, ad: o.ad, konum, yakin: yap(true), uzak: yap(false) }); }
  const sec = k => { for (const l of liste) { const y = Math.hypot(k.x - l.x, k.y - l.y, k.z - l.z) < l.d * (s.kalite.detay * .5 + .5); l.yakin.visible = y; l.uzak.visible = !y; } }; sec({ x: 0, y: 0, z: 0 });
  if (globalThis.location?.hash.startsWith('#test')) globalThis.simgeOlcum = { ucgen, liste };
  let ilk = true;
  return { liste, kare: oyun => { if (ilk) { ilk = false; const silinen = agaclariSil(s, gizlenen, gizliBina); if (globalThis.simgeOlcum) globalThis.simgeOlcum.silinen = silinen; } sec(oyun.kamera.nesne.position); }, malzeme, birak, ucgen };
}

/** Yatay çokgeni (x,z dizisi) içeri alır; küçük girintileri önce siler. Köşe sayısı korunur: [sade, iç] */
export function icAl(p, pay, hata = 1.5) {
  let q = []; for (let i = 0; i < p.length; i += 2) q.push([p[i], p[i + 1]]); for (let i = 0; i < q.length && q.length > 4;) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, d = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / L; if (d < hata * (L < 12 ? 1 : .4)) q.splice(i, 1); else i++; }
  let al = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) al += q[j][0] * q[i][1] - q[i][0] * q[j][1]; const y = al > 0 ? 1 : -1, n = q.length, ic = q.map((b, i) => { const a = q[(i + n - 1) % n], c = q[(i + 1) % n], L1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, L2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, ax = (b[0] - a[0]) / L1, az = (b[1] - a[1]) / L1, bx = (c[0] - b[0]) / L2, bz = (c[1] - b[1]) / L2; let nx = -(az + bz) * y, nz = (ax + bx) * y; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const co = Math.max(.5, nx * -az * y + nz * ax * y), g = Math.min(pay / co, L1 * .7 + 1, L2 * .7 + 1, pay * 1.6); return [b[0] + nx * g, b[1] + nz * g]; });
  return [q.flat(), ic.flat()];
}

/** Genel binanın gerçek hattından özel cepheli gövde. b: s.bina(i); (ox,oz) modelin dünya konumu, yon 0 olmalı. */
export function kabuk(m, b, { ox, oz, y0 = -3, y1, duvar, cati, catiH = 0, pay = 3, pencere = .25, sivri = false, ad }) {
  const yer = p => { const q = []; for (let i = 0; i < p.length; i += 2) q.push(p[i] - ox, p[i + 1] - oz); return q; }, ham = yer(b.dis), dl = b.delikler.map(yer), [dis, ic] = icAl(ham, pay, m.yakin ? 1 : 2.2), dh = dl.filter(d => d.length > 7).map(d => icAl(d, -pay, m.yakin ? 1 : 2.2));
  m.boya(...duvar, pencere).prizma(dis, y0, y1, { delikler: dh.map(d => d[0]), cati: !catiH }); m.engelPrizma(ham, y0, y1 + (catiH < 8 ? catiH * .5 : 0), ad); if (!catiH) { return; }
  m.boya(...cati); const n = dis.length / 2;
  if (sivri || (n === 4 && catiH > 0 && pay > 90)) { const e = [0, 1, 2, 3].map(i => Math.hypot(dis[(2 * i + 2) % 8] - dis[2 * i], dis[(2 * i + 3) % 8] - dis[2 * i + 1])); let k = e[0] >= e[1] ? 0 : 1; const P = i => [dis[2 * ((i + k) & 3)], y1, dis[2 * ((i + k) & 3) + 1]], o = (a, c, t) => [a[0] + (c[0] - a[0]) * t, y1 + catiH, a[2] + (c[2] - a[2]) * t], A = P(0), B_ = P(1), C = P(2), D = P(3), E = o(A, D, .5), F = o(B_, C, .5), al = (C[0] - A[0]) * (D[2] - B_[2]) - (C[2] - A[2]) * (D[0] - B_[0]); const yz = (...q) => { if (al > 0) q.reverse(); q.length === 4 ? m.dort(...q) : m.ucgen(...q); }; yz(A, B_, F, E); yz(C, D, E, F); yz(B_, C, F); yz(D, A, E); return; }
  const egim = (d, i, ters) => { const k = d.length / 2; let al = 0; for (let q = 0, j = d.length - 2; q < d.length; j = q, q += 2) al += d[j] * d[q + 1] - d[q] * d[j + 1]; for (let q = 0; q < k; q++) { const r = (q + 1) % k, [a, c] = al > 0 !== ters ? [r, q] : [q, r]; m.dort([d[2 * a], y1, d[2 * a + 1]], [d[2 * c], y1, d[2 * c + 1]], [i[2 * c], y1 + catiH, i[2 * c + 1]], [i[2 * a], y1 + catiH, i[2 * a + 1]]); } };
  egim(dis, ic, false); for (const [d, i] of dh) egim(d, i, true); m.tavan(ic, y1 + catiH, dh.map(d => d[1]));
}
/**
 * Kemerli köprü: yerel x boyunca 0..L, z ±w/2. ust(x): yol kotu, su: su kotu; kemerler: [{ c, w, yuk, omuz }] (omuz: su üstünde kemer başlangıcı)
 */
export function kemerliKopru(m, { L, w, ust, su, kemerler, yan, korkuluk, ayak = null, ad }) {
  const N = Math.max(2, Math.ceil(L / 9)), tepe = []; for (let i = N; i >= 0; i--) tepe.push([L * i / N, ust(L * i / N) + .1]); const K = kemerler.map(k => kemer(k.c, k.w, su - 3, su + k.omuz, 0, 6).map(([x, y]) => [x, y <= su + k.omuz ? y : su + k.omuz + (y - su - k.omuz) * k.yuk / (k.w / 2)]));
  const dis = [[0, su - 3], ...K.flat(), [L, su - 3], ...tepe]; m.boya(...yan); for (const q of [-1, 1]) m.yuz(dis, [], q * w / 2, q < 0); for (const k of K) m.serit(k, -w / 2, w / 2);
  for (let i = 0; i < N; i++) { const a = L * i / N, b = L * (i + 1) / N, ya = ust(a) + .1, yb = ust(b) + .1, z = w / 2; m.boya('duz', [84, 84, 86]); m.dort([a, ya, z - 3], [b, yb, z - 3], [b, yb, 3 - z], [a, ya, 3 - z]); m.boya('tas', [196, 190, 178]); for (const q of [-1, 1]) { const z0 = q > 0 ? z : 3 - z, z1 = q > 0 ? z - 3 : -z; m.dort([a, ya + .15, z0], [b, yb + .15, z0], [b, yb + .15, z1], [a, ya + .15, z1]); } m.boya(...korkuluk); for (const q of [-1, 1]) m.kiris([a, ya + .55, q * (z - .2)], [b, yb + .55, q * (z - .2)], .45, 1.1);
    const x = (a + b) / 2; let alt = su - 3, ka = 1e9; for (const k of kemerler) for (const u of [a, x, b]) { const d = Math.abs(u - k.c) / (k.w / 2); ka = Math.min(ka, d < 1 ? su + k.omuz + Math.sqrt(1 - d * d) * k.yuk : su - 3); } if (ka < 1e8) alt = ka; m.engelKutu(x, 0, b - a, w, alt, Math.max(ya, yb) + 1.1, ad); }
  if (ayak) for (const k of kemerler.slice(1)) { const x = k.c - k.w / 2 - ayak / 2; m.boya(...yan); for (const q of [-1, 1]) { m.it({ x, z: q * w / 2, don: q > 0 ? 0 : Math.PI }, () => m.donel(0, 0, [[ayak * .75, su - 3], [ayak * .75, su + 3], [ayak * .6, su + 3.4], [ayak * .6, ust(x) + 1.2]], 8, { bas: Math.PI, son: 2 * Math.PI })); } }
}
/** Dünya noktalarından köprü ekseni: ilk noktadan sona düz çizgi. Dönen: { x, z, yon, L, ust(x) } */
export function kopruEkseni(noktalar) { const a = noktalar[0], b = noktalar.at(-1), L = Math.hypot(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / L, ez = (b[2] - a[2]) / L, t = noktalar.map(p => [(p[0] - a[0]) * ex + (p[2] - a[2]) * ez, p[1]]).sort((p, q) => p[0] - q[0]); return { x: a[0], z: a[2], yon: Math.atan2(-ez, ex), L, ust: x => ara(t, x) }; }
