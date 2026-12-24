// İstanbul ve New York simgelerinin ortak model kurucusu: her yapı iki ağ (gövde + yalnız yakında görünen süs), hepsi tek malzeme.
// Modeller yerel metreyle yazılır (y=0 yapının tabanı); çarpışma aynı çağrılardan çıkar, böylece görünen şekle uyar.
import { BufferAttribute, BufferGeometry, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2 } from 'three';

export const DUZ = 0, TAS = 1, KURSUN = 2, SIVA = 3, KAFES_CAM = 5, KULE = 6, DELIKLI = 7, CAM = 8, IZGARA = 9, KUSAK = 10, EKRAN = 11, MAKAS = 12, ISIK = 13, LED = 14, BAKIR = 15, KEMERLI = 17;
const PI = Math.PI, yuvarla = v => Math.max(0, Math.min(255, Math.round(v)));

export function simgeMalzemesi(saat) {
  const m = new MeshStandardMaterial({ roughness: 1, metalness: 0 }), aksam = { value: saat === 'gece' ? 1 : saat === 'gunbatimi' ? .4 : 0 };
  m.onBeforeCompile = s => {
    s.uniforms.uAksam = aksam;
    s.vertexShader = 'attribute vec4 aRenk, aMal; attribute vec2 aDoku; varying vec4 vRenk, vMal; varying vec2 vDoku; varying vec3 vDis;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRenk = aRenk; vMal = aMal; vDoku = aDoku; vDis = mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`
varying vec4 vRenk, vMal; varying vec2 vDoku; varying vec3 vDis; uniform float uAksam;
float sR(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float sG(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(sR(i), sR(i + vec2(1, 0)), f.x), mix(sR(i + vec2(0, 1)), sR(i + vec2(1, 1)), f.x), f.y); }
float sKutu(vec2 f, vec2 a, vec2 b, vec2 w) { vec2 q = smoothstep(a - w, a + w, f)*(1. - smoothstep(b - w, b + w, f)); return q.x*q.y; }
vec3 sTon(float h) { return clamp(abs(fract(h + vec3(0., .667, .333))*6. - 3.) - 1., 0., 1.); }
void main() {`).replace('#include <map_fragment>', /* glsl */`
float tur = floor(vMal.x*255. + .5), ruf = vMal.y, met = vMal.z, sel = vRenk.a; vec3 renk = pow(vRenk.rgb, vec3(2.2)), isi = vec3(0.); vec2 u = vDoku, w = max(fwidth(u), vec2(1e-4)); float px = max(w.x, w.y), yakin = 1. - smoothstep(.12, .7, px);
if (tur < .5) renk *= .93 + .14*sG(u*.7);
else if (tur < 1.5 || tur == 10.) { float b = .62, r = floor(u.y/b), x = u.x/1.3 + .5*mod(r, 2.) + .3*sR(vec2(r, 3.)); vec2 c = vec2(floor(x), r), f = vec2(fract(x)*1.3, fract(u.y/b)*b); float d = min(min(f.x, 1.3 - f.x), min(f.y, b - f.y)), dz = 1. - smoothstep(.012, .03 + px, d);
  if (tur == 10.) renk = mod(r, 3.) < 1. ? renk : renk*vec3(.80, .56, .44); renk *= (1. + (sR(c) - .5)*.24*yakin)*(1. - .34*dz*yakin)*(.80 + .22*sG(u*.16) + .16*sG(u*vec2(.9, .12) + 7.)); }
else if (tur < 2.5) { float x = u.x/.95; vec2 c = vec2(floor(x), floor(u.y/2.1 + .5*mod(floor(x), 2.))); float d = abs(fract(x) - .5), dz = smoothstep(.40, .47, d)*(1. - smoothstep(.3, 1.2, px)); renk *= (.88 + .20*sG(u*.35) + .10*(sR(c) - .5)*yakin)*(1. - .30*dz); ruf += .14*(sR(c + 9.) - .5)*yakin; }
else if (tur < 3.5) renk *= .78 + .26*sG(u*.21) + .14*sG(u*vec2(1.4, .16) + 5.) + .05*yakin*(sG(u*5.) - .5);
else if (tur < 5.5) { vec2 g = abs(fract(u/.42) - .5); float ka = smoothstep(.34, .40, max(g.x, g.y)); ka = mix(ka, .35, smoothstep(.1, .4, px)); isi = vec3(1., .62, .28)*uAksam*sel*3.*(1. - ka)*(.6 + .4*sR(floor(u/.42))); renk = mix(vec3(.022, .03, .036), renk, ka); ruf = mix(.18, .8, ka); sel = 0.; }
else if (tur < 9.5 || tur > 16.5) { vec2 c = floor(u), f = fract(u); float yok = smoothstep(.35, 1.1, px), h = sR(c + floor(vMal.w*255. + .5)), ort; float p;
  if (tur > 16.5) { vec2 q = vec2(f.x - .5, f.y); float ust = .66 + .55*sqrt(max(0., .0625 - q.x*q.x)); p = (1. - smoothstep(.23 - w.x, .23 + w.x, abs(q.x)))*smoothstep(.16 - w.y, .16 + w.y, q.y)*(1. - smoothstep(ust - w.y, ust + w.y, q.y)); ort = .28; float cer = (1. - smoothstep(.31 - w.x, .31 + w.x, abs(q.x)))*smoothstep(.10, .12, f.y)*(1. - smoothstep(ust + .07, ust + .08 + w.y, q.y)); renk *= mix(mix(.90, 1.12, cer)*(1. - .28*smoothstep(.93, .96, f.y)*(1. - yok)), 1., yok*.6); float sut = smoothstep(.44, .46, abs(q.x)); renk *= 1. + .10*sut*(1. - yok); }
  else if (tur < 6.5) { p = sKutu(f, vec2(.20, .24), vec2(.80, .80), w); float serit = sKutu(vec2(f.x, .5), vec2(.18, 0.), vec2(.82, 1.), vec2(w.x, .01)); renk = mix(renk*(.94 + .1*sR(c.xx)), vec3(.19, .19, .20), mix(serit, .62, yok)*.72); ort = .34; }
  else if (tur < 7.5) { p = sKutu(f, vec2(.27, .20), vec2(.73, .78), w); renk *= 1. - .16*smoothstep(.90, .95, f.y)*(1. - yok); ort = .27; }
  else if (tur < 8.5) { p = sKutu(f, vec2(.035, .05), vec2(.965, .80), w); ort = .70; }
  else { p = sKutu(f, vec2(.17, .17), vec2(.83, .83), w); if (mod(c.y, 15.) > 12.5) { p *= .9; h = 1.; renk *= .8; } ort = .43; }
  p = mix(p, ort, yok); float golge = 1. - .45*smoothstep(.62, .80, f.y)*(1. - yok); vec3 cam = tur > 7.5 && tur < 8.5 ? renk*(.75 + .35*h*(1. - yok*.7)) : vec3(.030, .040, .050)*golge; renk = tur > 7.5 && tur < 8.5 ? mix(renk*.45, cam, p) : mix(renk, cam, p); ruf = mix(ruf, .10, p); met = tur > 7.5 && tur < 8.5 ? met*(.4 + .6*p) : met*(1. - p);
  float acik = mix(step(1. - vMal.w*.5 - .22, h), .34, yok); isi = mix(vec3(1., .66, .34), vec3(.92, .92, 1.), step(.72, fract(h*37.)))*p*acik*uAksam*1.15*(.45 + .8*fract(h*91.)); }
else if (tur < 11.5) { float no = floor(vMal.w*255. + .5), z = ZAMAN; vec2 q = u; float a = sR(vec2(no, 1.)), t = floor(z*.16 + a*7.); float t2 = fract(z*.16 + a*7.), d1 = sR(vec2(no, t)), d2 = sR(vec2(t, no + 5.)); vec3 A = .5 + .5*cos(6.2832*(d1 + vec3(0., .33, .67))), B = .5 + .5*cos(6.2832*(d2 + vec3(.1, .45, .75)));
  float s = d1 < .33 ? smoothstep(.45, .55, sin(length(q - .5)*18. - z*2.)*.5 + .5) : d1 < .66 ? smoothstep(.4, .6, fract(q.x*1.5 + q.y*(d2 - .5)*4. + z*.12)) : smoothstep(.45, .55, sG(q*vec2(3., 4.) + z*.3)); vec3 e = mix(A, B, s)*(.7 + .3*q.y); e = mix(e, vec3(1.), .8*sKutu(q, vec2(.12, .3 + .3*d2), vec2(.12 + .6*smoothstep(.0, .3, t2), .38 + .3*d2), w)); float cer = sKutu(q, vec2(.012), vec2(.988), w); isi = e*e*cer*mix(.55, 1.7, uAksam); renk = vec3(.02); ruf = .35; sel = 0.; }
else if (tur < 12.5) { vec2 f = fract(u); float k = max(.055, px*.55), d = min(min(abs(f.x - f.y), abs(1. - f.x - f.y))*.7, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y))); if (d > k) discard; }
else if (tur < 13.5) { isi = renk*sel*6.*uAksam; sel = 0.; }
else if (tur < 14.5) { isi = mix(vec3(1.), sTon(u.x*.0011 - ZAMAN*.035 + u.y*.004), .86)*uAksam*2.6; }
else { float l = sG(u*vec2(1.1, .16)), g = sG(u*.5 + 3.); renk = mix(renk*.62, renk*1.18, .25 + .75*l)*(.86 + .28*g); }
diffuseColor.rgb = renk; vec3 sDis = normalize(vDis); isi += renk*sel*uAksam*vec3(1.12, .80, .50)*(.42 + .34*max(0., -sDis.y) + .26*(1. - abs(sDis.y)) + .30*dot(sDis.xz, vec2(.8, .6)))*1.5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ruf, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += isi;');
  };
  m.customProgramCacheKey = () => 'simge-in'; return m;
}

class Dizi { // büyüyen köşe deposu
  P = []; N = []; D = []; R = []; M = []; I = [];
  ag(malzeme) {
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(this.N), 3, true)); g.setAttribute('aDoku', new BufferAttribute(new Float32Array(this.D), 2)); g.setAttribute('aRenk', new BufferAttribute(new Uint8Array(this.R), 4, true)); g.setAttribute('aMal', new BufferAttribute(new Uint8Array(this.M), 4, true)); g.setIndex(new BufferAttribute(new Uint32Array(this.I), 1)); g.computeBoundingSphere(); const o = new Mesh(g, malzeme); o.castShadow = o.receiveShadow = true; return o;
  }
}

export class Model {
  /** yer: { x, y, z, yon } (yon = rotation.y); ad: çarpınca görünen ad */
  constructor(s, malzeme, yer, ad) { this.s = s; this.malzeme = malzeme; this.yer = yer; this.ad = ad; this.katlar = [new Dizi(), new Dizi()]; this.kat = this.katlar[0]; this.carp = true; this.T = { x: 0, y: 0, z: 0, c: 1, s: 0, a: 0 }; this.boya(DUZ, [200, 200, 200]); }
  boya(tur, renk, { ruf = .85, met = 0, sel = 0, ek = 0 } = {}) { this.b = [yuvarla(renk[0]), yuvarla(renk[1]), yuvarla(renk[2]), yuvarla(sel * 255), tur, yuvarla(ruf * 255), yuvarla(met * 255), yuvarla(ek * 255)]; return this; }
  /** is içindeki her şey (x,y,z)'ye taşınır, aci kadar döner (rotation.y) */
  icinde(x, y, z, aci, is) { const o = this.T, [X, Z] = this.don(x, z), a = o.a + aci; this.T = { x: X, y: o.y + y, z: Z, c: Math.cos(a), s: Math.sin(a), a }; is(); this.T = o; }
  sus(is) { const k = this.kat, c = this.carp; this.kat = this.katlar[1]; this.carp = false; is(); this.kat = k; this.carp = c; }
  carpismasiz(is) { const c = this.carp; this.carp = false; is(); this.carp = c; }
  don(x, z) { const T = this.T; return [T.x + x * T.c + z * T.s, T.z - x * T.s + z * T.c]; }
  dunya(x, y, z) { const [a, b] = this.don(x, z), c = Math.cos(this.yer.yon), s = Math.sin(this.yer.yon); return [this.yer.x + a * c + b * s, this.yer.y + this.T.y + y, this.yer.z - a * s + b * c]; }
  yerele(X, Z) { const c = Math.cos(this.yer.yon), s = Math.sin(this.yer.yon), dx = X - this.yer.x, dz = Z - this.yer.z; return [dx * c - dz * s, dx * s + dz * c]; }
  isik(x, y, z, renk, yanip = 0) { this.s.isik(...this.dunya(x, y, z), renk, yanip); }

  kose(x, y, z, nx, ny, nz, u, v) { const T = this.T, k = this.kat, L = 127 / (Math.hypot(nx, ny, nz) || 1); k.P.push(T.x + x * T.c + z * T.s, T.y + y, T.z - x * T.s + z * T.c); k.N.push((nx * T.c + nz * T.s) * L, ny * L, (nz * T.c - nx * T.s) * L); k.D.push(u, v); k.R.push(this.b[0], this.b[1], this.b[2], this.b[3]); k.M.push(this.b[4], this.b[5], this.b[6], this.b[7]); return k.P.length / 3 - 1; }
  /** Sarım yönünü köşe normallerine göre kendisi düzeltir. */
  ucgen(i, j, l) { const { P, N, I } = this.kat, a = i * 3, b = j * 3, c = l * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], d = (y1 * z2 - z1 * y2) * (N[a] + N[b] + N[c]) + (z1 * x2 - x1 * z2) * (N[a + 1] + N[b + 1] + N[c + 1]) + (x1 * y2 - y1 * x2) * (N[a + 2] + N[b + 2] + N[c + 2]); d < 0 ? I.push(i, l, j) : I.push(i, j, l); }
  /** Dört köşe [x,y,z]; n dışa bakan yön ipucu. doku: her köşenin [u,v]'si (yoksa metre). */
  dortgen(a, b, c, d, n, doku) {
    let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (nx * n[0] + ny * n[1] + nz * n[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), D = doku ?? [[0, 0], [L, 0], [L, H], [0, H]], k = [a, b, c, d].map((p, i) => this.kose(...p, nx, ny, nz, ...D[i])); this.ucgen(k[0], k[1], k[2]); this.ucgen(k[0], k[2], k[3]);
  }
  /** Dik gövde. p: [[x,z],...]. acik: pencere bölmesi eni (m), kat: kat yüksekliği (m); verilirse duvar başına tam sayıda bölme. ust: tavan çiz. */
  prizma(p, y0, y1, { acik = 0, kat = 0, ust = true, alt = false, c = this.carp } = {}) {
    let alan = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; alan += q[0] * r[1] - r[0] * q[1]; }); const yon = alan > 0 ? 1 : -1; let toplam = 0;
    const katSayisi = kat ? Math.max(1, Math.round((y1 - y0) / kat)) : y1 - y0;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .01) return; const u0 = acik ? 0 : toplam, u1 = acik ? Math.max(1, Math.round(L / acik)) : toplam + L; toplam += L; this.dortgen([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [dz * yon, 0, -dx * yon], [[u0, 0], [u1, 0], [u1, katSayisi], [u0, katSayisi]]); });
    if (ust || alt) { const f = ShapeUtils.triangulateShape(p.map(q => new Vector2(q[0], q[1])), []), tut = this.b; if (tut[4] >= 5 && tut[4] !== KUSAK) { this.b = [...tut]; this.b[4] = SIVA; } for (const [y, n] of [ust && [y1, 1], alt && [y0, -1]].filter(Boolean)) { const k = p.map(q => this.kose(q[0], y, q[1], 0, n, 0, q[0], q[1])); for (const t of f) this.ucgen(k[t[0]], k[t[1]], k[t[2]]); } this.b = tut; }
    if (c) this.cPrizma(p, y0, y1);
  }
  kutu(x, z, en, boy, y0, y1, o = {}) { const a = o.don ?? 0, c = Math.cos(a), s = Math.sin(a); this.prizma([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = i * en / 2, q = j * boy / 2; return [x + p * c + q * s, z - p * s + q * c]; }), y0, y1, o); }
  /** Eğimli/yatık kutu: iki uç noktası arasında, kesiti en (yatay) x kalin (dikey). */
  kiris(a, b, en, kalin, c = this.carp) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, t = d.map(v => v / L), y = Math.hypot(t[0], t[2]) > .02 ? [t[2], 0, -t[0]] : [1, 0, 0], yl = Math.hypot(...y), q = y.map(v => v / yl), r = [t[1] * q[2] - t[2] * q[1], t[2] * q[0] - t[0] * q[2], t[0] * q[1] - t[1] * q[0]], k = (o, i, j) => [0, 1, 2].map(e => o[e] + q[e] * i * en / 2 + r[e] * j * kalin / 2); for (const [i, j, i2, j2] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) { const n = [0, 1, 2].map(e => q[e] * (i + i2) + r[e] * (j + j2)); this.dortgen(k(a, i, j), k(b, i, j), k(b, i2, j2), k(a, i2, j2), n); } if (c) this.cCizgi(a, b, Math.max(en, kalin) * .5); }
  /** Döner yüzey. prof: [[r,y],...] aşağıdan yukarı; n dilim; a0..a1 açı aralığı (0 = +x, π/2 = +z); duz: yüzlü (çokgen kule). */
  doner(x, z, prof, { n = 24, a0 = 0, a1 = 2 * PI, duz = false, c = this.carp, dilim = 0, boluk = 0 } = {}) {
    const R = Math.max(...prof.map(p => p[0])), eg = []; for (let i = 1; i < prof.length; i++) { const dr = prof[i][0] - prof[i - 1][0], dy = prof[i][1] - prof[i - 1][1], L = Math.hypot(dr, dy) || 1; eg.push([dy / L, -dr / L, L]); } let v = 0; const yaricap = a => dilim ? 1 + boluk * Math.abs(Math.sin(a * dilim / 2)) : 1;
    for (let i = 1; i < prof.length; i++) {
      const e = eg[i - 1], yum = q => q && q[0] * e[0] + q[1] * e[1] > .8 ? [(q[0] + e[0]) / 2, (q[1] + e[1]) / 2] : e, alt = yum(eg[i - 2]), ust = yum(eg[i]), L = e[2]; if (L < 1e-4) continue;
      const halka = (a, r, y, n_, w, aN) => { const k = yaricap(a); return this.kose(x + Math.cos(a) * r * k, y, z + Math.sin(a) * r * k, Math.cos(aN) * n_[0], n_[1], Math.sin(aN) * n_[0], (a - a0) * R, w); };
      let o0, o1; for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n; if (duz) { if (j === n) break; const b = a0 + (a1 - a0) * (j + 1) / n, m = (a + b) / 2, k = [halka(a, prof[i - 1][0], prof[i - 1][1], e, v, m), halka(b, prof[i - 1][0], prof[i - 1][1], e, v, m), halka(b, prof[i][0], prof[i][1], e, v + L, m), halka(a, prof[i][0], prof[i][1], e, v + L, m)]; if (prof[i - 1][0] > .01) this.ucgen(k[0], k[1], k[2]); if (prof[i][0] > .01) this.ucgen(k[0], k[2], k[3]); continue; }
        const k0 = halka(a, prof[i - 1][0], prof[i - 1][1], alt, v, a), k1 = halka(a, prof[i][0], prof[i][1], ust, v + L, a); if (j) { if (prof[i - 1][0] > .01) this.ucgen(o0, k0, k1); if (prof[i][0] > .01) this.ucgen(o0, k1, o1); } o0 = k0; o1 = k1; }
      v += L; if (c && Math.abs(prof[i][1] - prof[i - 1][1]) > .05) { const ters = prof[i][1] < prof[i - 1][1], [p, q] = ters ? [prof[i], prof[i - 1]] : [prof[i - 1], prof[i]]; this.cKoni(x, z, p[0], q[0], p[1], q[1]); }
    }
  }
  /** Kubbe (a0..a1 verilirse yarım kubbe): r yarıçap, h yükseklik. */
  kubbe(x, z, r, y, h, o = {}) { const k = o.adim ?? 7; this.doner(x, z, Array.from({ length: k + 1 }, (_, i) => { const t = i / k * PI / 2; return [i === k ? 0 : r * Math.cos(t), y + h * Math.sin(t)]; }), { n: Math.max(8, Math.round(r * 2.4)), ...o }); }
  /** Duvara oturan kemerli yüzey (pencere, kapı): taban ortası (x,y,z), dışa yön (nx,nz). */
  pencere(x, y, z, nx, nz, en, boy, { sivri = false, pay = .07, dolu = 4 } = {}) {
    const L = Math.hypot(nx, nz); nx /= L; nz /= L; x += nx * pay; z += nz * pay; const r = en / 2, k = [[-r, 0], [r, 0]], tepe = boy - (sivri ? r * 1.35 : r); for (let i = 0; i <= dolu * 2; i++) { const t = i / dolu - 1; k.push(sivri ? [-t * r, tepe + r * 1.35 * Math.pow(1 - Math.abs(t) ** 1.7, .8)] : [Math.cos((t + 1) / 2 * PI) * r, tepe + Math.sin((t + 1) / 2 * PI) * r]); }
    const id = k.map(([a, b]) => this.kose(x - nz * a, y + b, z + nx * a, nx, 0, nz, a + 20, b)); for (let i = 1; i < id.length - 1; i++) this.ucgen(id[0], id[i], id[i + 1]);
  }
  /** a-b duvarı boyunca eşit aralıklı kemerli pencereler (n: dışa yön). */
  pencereDizi(a, b, y, n, adet, en, boy, o) { for (let i = 0; i < adet; i++) { const t = (i + .5) / adet; this.pencere(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, n[0], n[1], en, boy, o); } }
  /** Parametrik yüzey: f(i/nu, j/nv) -> [x,y,z]; normal sayısal türevden, disa: +1/-1. */
  yuzey(f, nu, nv, disa = 1) { const k = [], e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), a = f(u + e, v), a2 = f(u - e, v), b = f(u, Math.min(1, v + e)), b2 = f(u, Math.max(0, v - e)), d = [0, 1, 2].map(q => a[q] - a2[q]), g = [0, 1, 2].map(q => b[q] - b2[q]); k.push(this.kose(...p, (g[1] * d[2] - g[2] * d[1]) * disa, (g[2] * d[0] - g[0] * d[2]) * disa, (g[0] * d[1] - g[1] * d[0]) * disa, u * 24, p[1])); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * (nu + 1) + i; this.ucgen(k[o], k[o + 1], k[o + nu + 2]); this.ucgen(k[o], k[o + nu + 2], k[o + nu + 1]); } }
  /** Çizgi boyunca boru; r sayı ya da t -> yarıçap. */
  boru(p, r, n = 6, c = this.carp) { const R = typeof r === 'number' ? () => r : r; let once, U = 0; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], t = [0, 1, 2].map(e => b[e] - a[e]), L = Math.hypot(...t) || 1, yd = Math.hypot(t[0], t[2]), s1 = yd > .02 * L ? [t[2] / yd, 0, -t[0] / yd] : [1, 0, 0], s2 = [(t[1] * s1[2] - t[2] * s1[1]) / L, (t[2] * s1[0] - t[0] * s1[2]) / L, (t[0] * s1[1] - t[1] * s1[0]) / L], w = R(i / (p.length - 1)); if (i) U += Math.hypot(...[0, 1, 2].map(e => q[e] - p[i - 1][e])); const h = Array.from({ length: n + 1 }, (_, j) => { const d = j / n * 2 * PI, N = [0, 1, 2].map(e => s1[e] * Math.cos(d) + s2[e] * Math.sin(d)); return this.kose(q[0] + N[0] * w, q[1] + N[1] * w, q[2] + N[2] * w, ...N, U, j); }); if (once) for (let j = 0; j < n; j++) { this.ucgen(once[j], h[j], h[j + 1]); this.ucgen(once[j], h[j + 1], once[j + 1]); } once = h; if (c && i) this.cCizgi(p[i - 1], q, Math.max(w, .15)); }); }

  cPrizma(p, y0, y1) { const n = []; for (const q of p) { const w = this.dunya(q[0], 0, q[1]); n.push(w[0], w[2]); } const Y = this.yer.y + this.T.y; this.s.carpisma.prizma(n, Y + y0, Y + y1, this.ad); }
  cKoni(x, z, r0, r1, y0, y1) { const w = this.dunya(x, 0, z); this.s.carpisma.koni(w[0], w[2], r0, r1, w[1] + y0, w[1] + y1, this.ad); }
  cCizgi(a, b, r) { this.s.carpisma.cizgi(...this.dunya(...a), ...this.dunya(...b), r, this.ad); }

  bitir(uzaklik = 1500) { const g = new Group(); g.position.set(this.yer.x, this.yer.y, this.yer.z); g.rotation.y = this.yer.yon; for (const k of this.katlar) if (k.I.length) g.add(k.ag(this.malzeme)); g.userData = { sus: this.katlar[1].I.length ? g.children.at(-1) : null, uzaklik }; if (g.userData.sus) g.userData.sus.castShadow = false; this.s.kok.add(g); return g; }
}

/** Verilen kayıtta simge yapıyı kurar; süsleri uzaklığa göre açıp kapatan `kare` döner. */
export function simgeKumesi(s) {
  const malzeme = simgeMalzemesi(s.saat), gruplar = [];
  return {
    ekle(yer, ad, is, uzaklik) { const m = new Model(s, malzeme, yer, ad); is(m); gruplar.push(m.bitir(uzaklik)); },
    simge(kimlik, ad, is, uzaklik) { const k = s.simge(kimlik); this.ekle({ x: k.x, y: k.taban, z: k.z, yon: k.yon }, ad, m => is(m, k), uzaklik); },
    kare: (dt, oyun) => { const c = oyun.kamera.nesne.position; for (const g of gruplar) if (g.userData.sus) g.userData.sus.visible = Math.hypot(g.position.x - c.x, g.position.z - c.z) < g.userData.uzaklik * (.45 + .55 * s.kalite.detay); },
  };
}

/** Genel binanın dış hattı model koordinatında; buyut: dışa kaydırma (m). */
export function yerelIz(m, b, buyut = 0) {
  const p = []; for (let i = 0; i < b.dis.length; i += 2) p.push(m.yerele(b.dis[i], b.dis[i + 1])); if (!buyut) return p; let alan = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; alan += q[0] * r[1] - r[0] * q[1]; }); const y = alan > 0 ? 1 : -1;
  return p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b2 = p[(i + 1) % p.length], n = (u, v) => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / L * y, -(v[0] - u[0]) / L * y]; }, n1 = n(a, q), n2 = n(q, b2), k = buyut / Math.max(.4, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [q[0] + (n1[0] + n2[0]) * k, q[1] + (n1[1] + n2[1]) * k]; });
}
/** simgeler.json'da kaydı olmayan yapı: verilen noktayı içeren genel binalar (dizin değişse de bulunur). */
export function noktadakiBinalar(s, noktalar) {
  const bulunan = noktalar.map(() => null); for (let i = 0, b; (b = s.bina(i)).dis; i++) { const p = b.dis; if (Math.abs(p[0] - noktalar[0][0]) > 900 || Math.abs(p[1] - noktalar[0][1]) > 900) continue; noktalar.forEach(([x, z], k) => { let ic = false; for (let q = 0, j = p.length - 2; q < p.length; j = q, q += 2) if (p[q + 1] > z !== p[j + 1] > z && x < p[q] + (z - p[q + 1]) / (p[j + 1] - p[q + 1]) * (p[j] - p[q])) ic = !ic; if (ic && (!bulunan[k] || b.yukseklik > bulunan[k].yukseklik)) bulunan[k] = b; }); } return bulunan;
}

/** Köprü tabliyesinin model koordinatındaki kotu ve kenarları: x -> { y, z0, z1 } (genel tabliye olduğu gibi kalır, üstüne giydirilir). */
export function tabliyeOku(m, kayitlar, enCok = 40) {
  const l = []; for (const k of kayitlar) for (let i = 1; i < k.nokta.length; i++) { const a = k.nokta[i - 1], b = k.nokta[i], [ax, az] = m.yerele(a[0], a[2]), [bx, bz] = m.yerele(b[0], b[2]); if (Math.abs(az) < enCok && Math.abs(bz) < enCok && Math.abs(bx - ax) > Math.abs(bz - az)) l.push([ax, a[1] - m.yer.y, az, bx, b[1] - m.yer.y, bz, k.genislik / 2 + 1.8]); }
  return x => { let y = -1e9, z0 = 1e9, z1 = -1e9; for (const q of l) { const t = (x - q[0]) / (q[3] - q[0]); if (t < -.001 || t > 1.001) continue; const z = q[2] + (q[5] - q[2]) * t; y = Math.max(y, q[1] + (q[4] - q[1]) * t); z0 = Math.min(z0, z - q[6]); z1 = Math.max(z1, z + q[6]); } return y > -1e8 ? { y: y + .12, z0, z1 } : null; };
}
/** Asma halat: kule tepeleri arasında parabol; dönen f(x) yüksekliği. */
export const parabol = (x0, y0, x1, y1, enAlt) => { const xm = (x0 + x1) / 2, L = (x1 - x0) / 2; return x => { const t = (x - xm) / L; return enAlt + (t < 0 ? y0 - enAlt : y1 - enAlt) * t * t; }; };
export const aralik = (a, b, adim) => { const n = Math.max(1, Math.round((b - a) / adim)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
