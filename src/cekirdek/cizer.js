// WebGL çizer, kalite ayarı, otomatik çözünürlük ve son işlemler (bulut, ışıma, ton eşleme)
import { WebGLRenderer, WebGLRenderTarget, HalfFloatType, FloatType, DepthTexture, DepthFormat, NearestFilter, LinearFilter, AdditiveBlending, Vector2, Vector3, ShaderChunk, PCFShadowMap } from 'three';
import { gecis } from './hava.js';

/** detay: haritaların ağaç/uzak ayrıntı miktarı için 0..1 ölçüsü. */
export const KALITELER = {
  dusuk: { ad: 'Düşük', msaa: 0, golgeBoy: 1024, golgeUzak: 900, bulutOlcek: .25, bulutAdim: 30, piksel: 1, detay: .4 },
  orta: { ad: 'Orta', msaa: 4, golgeBoy: 2048, golgeUzak: 2000, bulutOlcek: .34, bulutAdim: 48, piksel: 1.25, detay: .7 },
  yuksek: { ad: 'Yüksek', msaa: 4, golgeBoy: 4096, golgeUzak: 3500, bulutOlcek: .5, bulutAdim: 72, piksel: 1.5, detay: 1 },
};
const DERIN = 'uniform highp sampler2D uDerin; uniform vec3 uP; float derinlik(vec2 uv) { float z = textureLod(uDerin, uv, 0.).r; if (uP.z < .5) z = z*2.-1.; return abs(uP.y)/max(abs(z + uP.x), 1e-9); }\n';

export class Cizer {
  olcek = 1; otomatikOlcek = true; #boyut = new Vector2(); #kare = []; #bekle = 3; #geri = 3; #artti = false; #hedef = null; #rt = null; #ara = null; #bulut = null; #isima = [];
  constructor(tuval) {
    const r = this.r = new WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', reversedDepthBuffer: true, stencil: false, depth: false });
    r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.info.autoReset = false; this.enAnizotropi = r.capabilities.getMaxAnisotropy(); this.tersDerinlik = r.capabilities.reversedDepthBuffer;
    const doku = () => ({ value: null }); this.uP = { value: new Vector3() };
    this.birlestir = gecis(DERIN + /* glsl */`uniform sampler2D uSahne, uBulut; uniform vec2 uBoy;
      void main(){ vec3 c = texture2D(uSahne, vUv).rgb; float D = log2(min(derinlik(vUv), 6e4)); vec4 t = vec4(0); float w = 0.; vec2 p = vUv*uBoy - .5, f = fract(p); p = (floor(p) + .5)/uBoy; // derinliğe duyarlı büyütme
        for (int j = -1; j < 3; j++) for (int i = -1; i < 3; i++) { vec2 o = vec2(i,j), q = p + o/uBoy, m = 1. - abs(o - f)*.5; float k = max(m.x,0.)*max(m.y,0.)*(1e-4 + exp2(-abs(log2(min(derinlik(q), 6e4)) - D)*6.)); t += textureLod(uBulut, q, 0.)*k; w += k; }
        t /= w; gl_FragColor = vec4(min(c*t.a + t.rgb, vec3(200.)), 1.); }`, { uSahne: doku(), uBulut: doku(), uDerin: doku(), uP: this.uP, uBoy: { value: new Vector2() } });
    this.kucult = gecis('uniform sampler2D uD; uniform vec2 uB; void main(){ vec3 s = vec3(0); for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) s += min(texture2D(uD, vUv + (vec2(i,j)*2.-1.)/uB).rgb, vec3(30.)); gl_FragColor = vec4(s*.25, 1.); }', { uD: doku(), uB: { value: new Vector2() } });
    this.buyut = gecis('uniform sampler2D uD; uniform vec2 uB; void main(){ vec3 s = vec3(0); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) s += texture2D(uD, vUv + vec2(i,j)/uB).rgb*float((2-abs(i))*(2-abs(j))); gl_FragColor = vec4(s/16., 1.); }', { uD: doku(), uB: { value: new Vector2() } }, { blending: AdditiveBlending, transparent: true });
    this.son = gecis(ShaderChunk.tonemapping_pars_fragment + /* glsl */`uniform sampler2D uD, uIsima; uniform float uKarart;
      void main(){ vec3 c = mix(texture2D(uD, vUv).rgb, texture2D(uIsima, vUv).rgb/6., .075); vec2 v = vUv - .5; c *= 1. - dot(v,v)*.38; c = ACESFilmicToneMapping(c); float g = dot(c, vec3(.2126,.7152,.0722)); c = max(mix(vec3(g), c, 1.08), 0.)*(1.-uKarart);
        c = mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); c += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5)/255.; gl_FragColor = vec4(c, 1.); }`, { uD: doku(), uIsima: doku(), uKarart: { value: 0 }, toneMappingExposure: { value: 1 } });
    this.kaliteAyarla('orta');
  }
  kaliteAyarla(ad) { this.kaliteAdi = ad; this.kalite = KALITELER[ad]; this.olcek = 1; this.#hedef = null; }
  havaBagla(hava) { this.hava = hava; }
  #kur(w, h) {
    for (const t of [this.#rt, this.#ara, this.#bulut, ...this.#isima]) { t?.depthTexture?.dispose(); t?.dispose(); }
    const k = this.kalite, d = new DepthTexture(w, h, FloatType); d.format = DepthFormat; d.minFilter = d.magFilter = NearestFilter;
    const yap = (a, b, ek = {}) => new WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, ...ek });
    this.#rt = yap(w, h, { depthBuffer: true, depthTexture: d, samples: k.msaa }); this.#ara = yap(w, h); this.#bulut = yap(w * k.bulutOlcek, h * k.bulutOlcek); this.#isima = Array.from({ length: 6 }, (_, i) => yap(w / 2 ** (i + 1), h / 2 ** (i + 1)));
    const b = this.hava.bulut, g = this.hava.isik.shadow; b.malzeme.defines.ADIM_SAYISI = k.bulutAdim; b.malzeme.needsUpdate = true; if (g.mapSize.x !== k.golgeBoy) { g.mapSize.set(k.golgeBoy, k.golgeBoy); } g.camera.far = k.golgeUzak;
  }
  boyutla(kamera) {
    const t = this.r.domElement, oran = Math.min(devicePixelRatio, this.kalite.piksel) * this.olcek, w = Math.max(2, Math.round(t.clientWidth * oran)), h = Math.max(2, Math.round(t.clientHeight * oran)), anahtar = w + 'x' + h + this.kaliteAdi;
    if (anahtar === this.#hedef) return; this.#hedef = anahtar; this.r.setPixelRatio(1); this.r.setSize(w, h, false); this.#kur(w, h); kamera.aspect = w / h; kamera.updateProjectionMatrix(); this.#boyut.set(w, h);
  }
  get boyut() { return this.#boyut; }
  /** Kare sürelerine bakıp iç çözünürlüğü 0.55..1 arasında ayarlar. */
  olcekle(dt) {
    if (!this.otomatikOlcek || dt > .2) return; this.#kare.push(dt); if (this.#kare.length < 45) return;
    const orta = this.#kare.sort((x, y) => x - y)[30]; this.#kare.length = 0; this.#bekle -= orta * 45;
    if (orta > 1 / 50 && this.olcek > .55) { this.olcek = Math.max(.55, this.olcek - .1); if (this.#artti) this.#geri = Math.min(this.#geri * 2, 120); this.#artti = false; this.#bekle = this.#geri; } // artırma tutmadıysa sonrakini geciktir
    else if (orta < 1 / 57 && this.olcek < 1 && this.#bekle < 0) { this.olcek = Math.min(1, this.olcek + .1); this.#artti = true; this.#bekle = this.#geri; }
  }
  /** Gölgelendiricileri kareyi dondurmadan derler; çıktı renk uzayı programı değiştirdiği için gerçek hedef bağlıyken. */
  derle(sahne, kamera) { this.boyutla(kamera); this.r.setRenderTarget(this.#rt); const s = this.r.compileAsync(sahne, kamera); this.r.setRenderTarget(null); return s; }
  ciz(sahne, kamera) {
    const r = this.r, B = this.hava.bulut.u; this.boyutla(kamera); r.info.reset();
    r.setRenderTarget(this.#rt); r.clear(); r.render(sahne, kamera); this.bilgi = { cagri: r.info.render.calls, ucgen: r.info.render.triangles };
    const P = kamera.projectionMatrix.elements; this.uP.value.set(P[10], P[14], this.tersDerinlik ? 1 : 0); B.uP.value.copy(this.uP.value); B.uDerin.value = this.#rt.depthTexture; B.uKam.value.copy(kamera.position); B.uDon.value.setFromMatrix4(kamera.matrixWorld); B.uAci.value.set(1 / P[0], 1 / P[5], 0, 0);
    this.hava.bulut.ciz(r, this.#bulut);
    const b = this.birlestir.u; b.uSahne.value = this.#rt.texture; b.uBulut.value = this.#bulut.texture; b.uDerin.value = this.#rt.depthTexture; b.uBoy.value.set(this.#bulut.width, this.#bulut.height); this.birlestir.ciz(r, this.#ara);
    let once = this.#ara; for (const t of this.#isima) { this.kucult.u.uD.value = once.texture; this.kucult.u.uB.value.set(once.width, once.height); this.kucult.ciz(r, t); once = t; }
    const oto = r.autoClear; r.autoClear = false; for (let i = this.#isima.length - 2; i >= 0; i--) { this.buyut.u.uD.value = this.#isima[i + 1].texture; this.buyut.u.uB.value.set(this.#isima[i + 1].width, this.#isima[i + 1].height); this.buyut.ciz(r, this.#isima[i]); } r.autoClear = oto;
    this.son.u.uD.value = this.#ara.texture; this.son.u.uIsima.value = this.#isima[0].texture; this.son.ciz(r, null);
  }
}
