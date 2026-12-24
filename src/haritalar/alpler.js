// Alpler: aşınma benzetimli dağlar, iki turkuaz göl, buzullar, ladin ormanları, dağ köyleri.
import { Mesh, InstancedMesh, PlaneGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Matrix4 } from 'three';
import { YukseklikIzgarasi } from '../cekirdek/arazi.js';
import { suMalzemesi } from '../cekirdek/su.js';
import { pistGorunumu } from '../cekirdek/pist.js';
import veriYolu from 'gomulu:veri/alpler.bin.gz';
import { lerp, ss, gur, fbm, uretec, pistUzakligi, pistNoktasi, araziMalzemesi, yapiMalzemesi, parca, birlestir, catiGeo, ucgenler, serp, disHalka, rotaKur, cukurluk } from './_doga.js';

const PIST = { id: 'ana', ad: 'Vadi Pisti', x: 200, z: 1160, y: 14, bas: 37, uzunluk: 1500, genislik: 42 };
const BOY = 20480, ADIM = 20, N = 1025, SINIR = 8600;
const KOYLER = [{ x: 1650, z: -1500, adet: 170, yari: 420, kilise: true }, { x: -1250, z: 3900, adet: 90, yari: 300, kilise: true }, { x: 900, z: -520, adet: 30, yari: 180 }];
// vadi yolu: yükseklik haritasında en alçak geçiş aranarak çıkarıldı
const YOL = [[-2800, 6700], [-2400, 6600], [-2200, 6300], [-2800, 5400], [-2800, 4800], [-2600, 4500], [-1900, 3800], [-1400, 3800], [-1100, 3400], [-1100, 3100], [-500, 2300], [300, 1500], [1000, -200], [1500, -900], [1500, -1100], [2400, -1900], [2400, -2400], [2000, -3100], [2000, -4200], [2300, -4700], [2300, -5900], [2400, -6000]];
const ROTA = [[-1780, 6020], [-2060, 3280], [-30, 130], [470, -1470], [920, -5000], [2670, -6790], [5180, -6900], [7080, -5270], [7460, -2520], [5800, 900], [5160, 4490], [3270, 7230], [450, 7730]];

const ZEMIN_GLSL = /* glsl */`
vec3 yuzey(vec3 p, vec3 n, vec3 veri, out float puruz, out vec2 egim, out vec3 isima) {
  float cukur = veri.r*2. - 1., orman = veri.g, uzak = length(p - cameraPosition);
  vec4 a = G(p.xz/2300.), b = G(don(p.xz, .7)/331.), c = GD(don(p.xz, 2.1)/53., b.r), d = GD(don(p.xz, 1.3)/17.9, b.a);
  float h = p.y + (a.r - .5)*230. + (b.g - .5)*90., dik = 1. - n.y;
  vec3 cayir = mix(RENK(74,108,42), RENK(122,134,58), smoothstep(.3, .7, b.r));
  cayir = mix(cayir, RENK(142,128,76), smoothstep(1000., 1500., h)); // yüksek otlak sararır
  cayir = mix(cayir, RENK(56,92,40), smoothstep(.45, .7, a.g*.5 + c.r*.5));
  // vadi tabanında biçilmiş tarlalar
  vec2 q = don(p.xz + (vec2(a.g, a.r) - .5)*160., .66); vec2 hc = floor(q/vec2(110., 62.) + vec2(floor(q.y/62.)*.41, 0.)); float t = fract(sin(dot(hc, vec2(12.9898, 78.233)))*43758.5453);
  cayir = mix(cayir, t < .35 ? RENK(96,132,46) : t < .6 ? RENK(150,142,70) : t < .8 ? RENK(70,100,44) : RENK(122,118,58), (1. - smoothstep(30., 70., h))*.8);
  vec3 renk = mix(cayir, mix(RENK(30,48,30), RENK(52,70,38), c.g), orman*.92);
  // çiçek ve taş benekleri
  renk = mix(renk, RENK(208,196,120), smoothstep(.78, .9, d.g)*smoothstep(.55, .7, b.a)*(1. - smoothstep(60., 350., uzak))*(1. - orman));
  // kaya: katmanlı gri, dik yerlerde
  float yiv = GD(vec2(dot(p.xz, vec2(.83, .55)), p.y*.07)/97., b.g).b*.55 + GD(vec2(dot(p.xz, vec2(-.51, .86)), p.y*.06)/53., b.a).b*.45;
  vec3 kaya = mix(RENK(104,98,92), RENK(150,142,132), b.a); kaya = mix(kaya, RENK(128,104,84), smoothstep(.55, .8, a.g)*.7);
  float kat = G(vec2((p.y + (b.r - .5)*130. + (a.g - .5)*260.)/310., .37)).g; kaya *= (.68 + .58*yiv)*(.8 + .4*kat);
  float kayaMi = max(smoothstep(.27, .46, dik + (c.r - .5)*.2 + (b.g - .5)*.14 + smoothstep(900., 1400., h)*.07), smoothstep(1700., 2050., h));
  renk = mix(renk, kaya, kayaMi);
  renk = mix(renk, RENK(138,130,112), smoothstep(.55, .75, c.g)*smoothstep(1250., 1600., h)*(1. - kayaMi));
  // kar: yükseklikte, dikte tutunamaz; oyuklarda daha aşağıda
  float karCizgisi = 1330. - cukur*300.; float kar = smoothstep(karCizgisi - 110., karCizgisi + 170., h + (c.r - .5)*240. + (d.r - .5)*60.)*(1. - smoothstep(.38, .6, dik + (b.r - .5)*.2 + (.5 - yiv)*.25 - smoothstep(1700., 2500., h)*.14));
  renk = mix(renk, mix(RENK(226,232,242), RENK(250,250,252), c.a), kar);
  // buzul: çanağı dolduran bütün kütle; üstü karlı, altta çıplak buz, akışa dik (eş yükselti boyunca) çatlaklar, alt kenarında buzultaş
  float buz = smoothstep(1180., 1380., h)*smoothstep(.08, .28, cukur + (b.g - .5)*.16)*(1. - smoothstep(.34, .5, dik + (b.r - .5)*.08)), buzul = smoothstep(.2, .5, buz);
  float ciplak = smoothstep(.36, .64, b.a*.5 + a.g*.3 + c.g*.2 + (1700. - h)/2600.);
  float yarik = p.y/14. + (b.r - .5)*4. + (c.r - .5)*.4, yw = fwidth(yarik), yf = fract(yarik) - .5, alan = smoothstep(.5, .68, b.b*.45 + a.b*.25 + c.g*.3), gen = .01 + .085*alan*c.g;
  float catlak = (1. - smoothstep(gen, gen + max(yw, .03), abs(yf)))*alan*(1. - smoothstep(.3, .8, yw))*(.45 + .55*ciplak);
  vec3 buzRengi = mix(RENK(150,192,212), RENK(208,228,238), smoothstep(.3, .7, b.g*.6 + c.a*.4))*(.88 + .2*yiv);
  buzRengi = mix(mix(RENK(216,227,239), RENK(246,249,252), c.a), buzRengi, ciplak*.85);
  renk = mix(renk, RENK(116,111,105)*(.8 + .4*d.r), smoothstep(.03, .2, buz)*(1. - smoothstep(1450., 1750., h))*.7);
  renk = mix(renk, mix(buzRengi, mix(RENK(124,168,192), RENK(48,86,110), smoothstep(gen, 0., abs(yf))), catlak), buzul);
  // kıyı ve göl dibi
  renk = mix(renk, mix(RENK(150,140,118), RENK(186,176,150), d.r), 1. - smoothstep(1.2, 4.5, p.y));
  renk *= .84 + .32*(c.r*.6 + d.r*.4)*(1. - max(kar, buzul)*.75);
  float yu = yolUzakligi(p.xz + (vec2(b.r, b.g) - .5)*14.); renk = mix(renk, mix(RENK(120,114,104), RENK(152,146,134), d.r), (1. - smoothstep(2.6, 3.8, yu))*(1. - buz));
  float kayalik = max(kayaMi*(1. - kar), dik*.8)*(1. - buzul*.85);
  egim = (vec2(c.r, c.g) - .5)*(.25 + kayalik)*(1. - smoothstep(400., 2000., uzak)) + (vec2(d.r, d.g) - .5)*.4*(1. - smoothstep(80., 500., uzak)) + (vec2(b.r, b.g) - .5)*(.12 + kayalik*.9) + vec2(.83, .55)*(yiv - .5)*kayalik*1.2
    + n.xz/max(length(n.xz), .1)*sign(yf)*catlak*buzul*.5; // çatlak duvarları: biri ışıkta biri gölgede
  puruz = mix(.96, .5, max(kar*.6, buzul*(.5 + .5*ciplak))); isima = vec3(0.); return renk;
}`;

function ladin() {
  const yesil = (x, y, z, c) => c.set(0x35562c).multiplyScalar(.6 + y * .7), KAT = 7;
  // normaller göğe doğru yatırılır: iğneler ışığı geçirir, gölge yanı kararmaz
  const goge = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, n.getY(i) + .7); g.normalizeNormals(); return g; };
  const yakin = [parca(new CylinderGeometry(.012, .03, .3, 5, 1, true).translate(0, .08, 0), 0x4a3524)];
  for (let i = 0; i < KAT; i++) {
    const k = i / KAT, boy = .3 - k * .1, g = new ConeGeometry(.25 * (1 - k * .8), boy, 9, 1, true), p = g.attributes.position;
    for (let v = 0; v < p.count; v++) if (p.getY(v) < 0) { const s = v % 2 ? .8 : 1.12; p.setXYZ(v, p.getX(v) * s, p.getY(v) - (v % 2 ? 0 : .03), p.getZ(v) * s); }
    g.computeVertexNormals(); yakin.push(parca(goge(g).rotateY(i * 1.3).translate(0, .24 + k * .72, 0), yesil, (x, y) => y < .24 + k * .72 ? 1 : 0));
  }
  return [birlestir(yakin), parca(goge(new ConeGeometry(.21, .98, 5, 1, true)).translate(0, .5, 0), yesil, .35)];
}
function evler() { // taş zeminli, ahşap üst katlı, geniş saçaklı dağ evleri
  return [0, 1, 2].map(t => {
    const w = [9, 12, 8][t], d = [11, 14, 9][t], ahsap = [0x6b4528, 0x8a5a30, 0x4a2f1c][t], cati = [0x5a3a30, 0x4a4644, 0x7a3428][t];
    const p = [parca(new BoxGeometry(w, 6, d).translate(0, .2, 0), 0xe4ddd0), parca(new BoxGeometry(w + .3, 3.2, d + .3).translate(0, 4.8, 0), ahsap), parca(catiGeo(w + 3, 4, d + 2.6).translate(0, 6.4, 0), cati), parca(new BoxGeometry(1, 2.6, 1).translate(w * .25, 9.4, 1), 0x9a9088), parca(new BoxGeometry(w + .8, .9, 1.4).translate(0, 3.8, d / 2 + .7), 0x7a5230)];
    for (const s of [1, -1]) p.push(parca(ucgenler([[-s * w / 2, 6.4, s * (d / 2 + .15)], [s * w / 2, 6.4, s * (d / 2 + .15)], [0, 10, s * (d / 2 + .15)]]), ahsap));
    for (const y of [1.6, 4.9]) {
      for (let k = -1; k <= 1; k++) for (const s of [1, -1]) p.push(parca(new PlaneGeometry(1.2, 1.3).rotateY(s > 0 ? 0 : Math.PI).translate(k * w * .3, y, s * (d / 2 + .2)), 0x1c2632, 1), parca(new BoxGeometry(1.5, .28, .3).translate(k * w * .3, y - .8, s * (d / 2 + .25)), 0xb8242c));
      for (let k = -1; k <= 1; k++) for (const s of [1, -1]) p.push(parca(new PlaneGeometry(1.1, 1.3).rotateY(s * Math.PI / 2).translate(s * (w / 2 + .2), y, k * d * .3), 0x1c2632, 1));
    }
    return { geo: birlestir(p), w, d };
  });
}
function kiliseGeo() {
  const p = [parca(new BoxGeometry(11, 11, 24).translate(0, 4, -8), 0xf2eee4), parca(catiGeo(12.6, 7, 25).translate(0, 9.5, -8), 0x55463e), parca(new BoxGeometry(6.6, 28, 6.6).translate(0, 12.5, 7), 0xf6f2e8), parca(new ConeGeometry(5, 21, 8).translate(0, 37, 7), 0x7a2a22), parca(new BoxGeometry(.3, 3.6, .3).translate(0, 49, 7), 0xf0c850, 1), parca(new BoxGeometry(1.8, .3, .3).translate(0, 49.6, 7), 0xf0c850, 1)];
  for (const s of [-1, 1]) p.push(parca(ucgenler([[-s * 5.5, 9.5, -8 + s * 12], [s * 5.5, 9.5, -8 + s * 12], [0, 15.6, -8 + s * 12]]), 0xf2eee4), parca(new PlaneGeometry(3, 3).rotateY(s * Math.PI / 2).translate(s * 3.36, 22, 7), 0xfff0c0, 1), parca(new PlaneGeometry(3, 3).rotateY(s > 0 ? 0 : Math.PI).translate(0, 22, 7 + s * 3.36), 0xfff0c0, 1));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.push(parca(new PlaneGeometry(1.6, 4).rotateY(s * Math.PI / 2).translate(s * 5.56, 4.5, -16 + k * 5), 0x3a2a40, 1));
  return birlestir(p);
}

export default {
  id: 'alpler', ad: 'Alpler', sira: 21, aciklama: 'Karlı zirveler, buzullar, turkuaz göller ve dağ köyleri.',
  async kur({ kok, carpisma, gece, veri, ilerle, anizotropi, kalite }) {
    await ilerle(.02, 'Dağlar yükseliyor');
    const fark = new Int16Array(await veri(veriYolu)), ham = new Int16Array(N * N), H = new Float32Array(N * N);
    for (let j = 0, c = 0; j < N; j++) for (let i = 0; i < N; i++, c++) { ham[c] = fark[c] + (i ? ham[c - 1] : 0) + (j ? ham[c - N] : 0) - (i && j ? ham[c - N - 1] : 0); H[c] = ham[c] / 10; }
    await ilerle(.12, 'Kayalar yontuluyor');
    const cukur = cukurluk(H, N, 9, 60), pistAlani = { ...PIST, uzunluk: 9000, genislik: 200 };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = i * ADIM - BOY / 2, z = j * ADIM - BOY / 2; let h = H[k];
      // yamaçlara küçük kaya kırıkları; vadi tabanına hafif dalga
      const e = ss(Math.hypot(H[j * N + Math.min(N - 1, i + 1)] - H[k], H[Math.min(N - 1, j + 1) * N + i] - H[k]) / ADIM, .25, .9);
      h += (1 - Math.abs(gur(x / 71, z / 71) * 2 - 1) - .6) * 13 * e + (gur(x / 33, z / 33) - .5) * 5 * e + ss(h, 8, 30) * (fbm(x / 130, z / 130) - .5) * 5;
      for (const K of KOYLER) { const u = Math.hypot(x - K.x, z - K.z); if (u < K.yari + 500) h = lerp(Math.min(Math.max(h, 7), 26), h, ss(u, K.yari * .7, K.yari + 500)); }
      // yaklaşma hatları alçak ve açık kalsın
      if (pistUzakligi(pistAlani, x, z) < 500) { const a = PIST.bas * Math.PI / 180, ileri = Math.abs((x - PIST.x) * Math.sin(a) - (z - PIST.z) * Math.cos(a)), tavan = PIST.y + Math.max(0, ileri - 750) * .035 + pistUzakligi(pistAlani, x, z) * .4; if (h > tavan) h = tavan; }
      H[k] = lerp(PIST.y, h, ss(pistUzakligi(PIST, x, z), 70, 380));
    }
    const izgara = new YukseklikIzgarasi(H, N, BOY), h = izgara.yukseklik;
    const hucre = (x, z) => Math.min(N - 1, Math.max(0, Math.round((z + BOY / 2) / ADIM))) * N + Math.min(N - 1, Math.max(0, Math.round((x + BOY / 2) / ADIM)));
    const egimAt = (x, z) => Math.hypot(h(x + 14, z) - h(x - 14, z), h(x, z + 14) - h(x, z - 14)) / 28;
    const yolUzak = (x, z) => Math.min(...YOL.slice(1).map((q, i) => { const p = YOL[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); }));
    const koyde = (x, z) => KOYLER.some(K => Math.hypot(x - K.x, z - K.z) < K.yari + 60);
    const acik = (x, z, pay = 120) => pistUzakligi(PIST, x, z) > pay && pistUzakligi(pistAlani, x, z) > 0;
    // orman yoğunluğu: hem zemin rengi hem ağaçlar bundan
    const orman = (x, z, y, e) => y < 4 ? 0 : (1 - ss(y + (fbm(x / 600, z / 600) - .5) * 320, 930, 1120)) * ss(fbm(x / 520 + 3, z / 520) + ss(y, 30, 220) * .18 + ss(e, .12, .35) * .08, .5, .6) * (1 - ss(e, .95, 1.25)) * ss(y, 6, 16) * (acik(x, z) && !koyde(x, z) ? 1 : 0);

    await ilerle(.3, 'Vadiler boyanıyor');
    const zeminMal = araziMalzemesi('alpler', ZEMIN_GLSL, YOL.slice(0, 25));
    kok.add(izgara.agYap(zeminMal, (x, z, y, ny, c) => c.setRGB(cukur[hucre(x, z)] * .5 + .5, orman(x, z, y, Math.sqrt(1 - ny * ny) / ny), 0), 64));
    // ufuk: arazi döşenebilir olduğundan aynı dağlar komşu karolarda sürer
    const sarili = (x, z) => H[((Math.round((z + BOY / 2) / ADIM) % (N - 1)) + N - 1) % (N - 1) * N + ((Math.round((x + BOY / 2) / ADIM) % (N - 1)) + N - 1) % (N - 1)];
    kok.add(disHalka(zeminMal, sarili, BOY / 2, 40960, 160, (x, z, y, c) => c.setRGB(.5, y > 8 && y < 950 ? .6 : 0, 0)));
    const gol = new Mesh(new PlaneGeometry(90000, 90000).rotateX(-Math.PI / 2), suMalzemesi({ renk: 0x0d4f55, dalgaBoyu: .8 })); gol.receiveShadow = true; kok.add(gol);
    kok.add(pistGorunumu(PIST, gece, anizotropi));

    await ilerle(.5, 'Köyler kuruluyor');
    const mal = yapiMalzemesi(), rs = uretec(31), E = evler(), evListe = E.map(() => []), dolu = [], isler = [];
    for (const K of KOYLER) {
      if (K.kilise) {
        const y = h(K.x, K.z) - .6, m = new InstancedMesh(kiliseGeo(), mal, 1); m.setMatrixAt(0, new Matrix4().makeRotationY(.6).setPosition(K.x, y, K.z)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); kok.add(m); dolu.push([K.x, K.z, 30]);
        const s = Math.sin(.6), c = Math.cos(.6); carpisma.kutu(K.x - 8 * s, K.z - 8 * c, 11, 24, .6, y, y + 16, 'Kilise'); carpisma.koni(K.x + 7 * s, K.z + 7 * c, 4.6, 3.5, y, y + 26, 'Çan kulesi'); carpisma.koni(K.x + 7 * s, K.z + 7 * c, 4.5, .3, y + 26, y + 50, 'Çan kulesi');
      }
      for (let i = 0, m = 0; m < K.adet && i < K.adet * 12; i++) {
        const a = rs() * 6.283, u = rs() ** .7 * K.yari, x = K.x + Math.cos(a) * u * .8, z = K.z + Math.sin(a) * u * 1.25, t = Math.floor(rs() * 3), y = h(x, z);
        if (y < 3 || egimAt(x, z) > .3 || !acik(x, z, 260) || yolUzak(x, z) < 14 || dolu.some(([p, q, r]) => Math.hypot(x - p, z - q) < r)) continue;
        const don = .6 + Math.floor(rs() * 4) * Math.PI / 2 + (rs() - .5) * .35, o = .9 + rs() * .25, yy = Math.min(h(x - 6, z - 6), h(x + 6, z + 6), y) - .3;
        dolu.push([x, z, 17]); evListe[t].push({ x, y: yy, z, en: o, yuk: o, don }); m++; carpisma.kutu(x, z, (E[t].w + 2) * o, (E[t].d + 2) * o, don, yy, yy + 9.5 * o, 'Dağ evi');
      }
    }
    E.forEach((e, t) => isler.push(serp(kok, evListe[t], e.geo, null, mal, { boy: 3000 })));
    // köy ve yol lambaları
    const lamba = birlestir([parca(new CylinderGeometry(.12, .16, 6, 5).translate(0, 3, 0), 0x333333), parca(new IcosahedronGeometry(.55, 0).translate(0, 6.2, 0), 0xfff0d0, 3)]), lambalar = [];
    for (let i = 0; i < YOL.length - 1; i++) { const p = YOL[i], q = YOL[i + 1], u = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let s = 0; s < u; s += 45) { const x = p[0] + (q[0] - p[0]) * s / u + 7, z = p[1] + (q[1] - p[1]) * s / u; if (koyde(x, z) && acik(x, z) && h(x, z) > 2) lambalar.push({ x, y: h(x, z), z, en: 1, yuk: 1 }); } }
    isler.push(serp(kok, lambalar, lamba, null, yapiMalzemesi({ pay: 1 }), { boy: 3000, golge: false }));

    await ilerle(.64, 'Ladin ormanları dikiliyor');
    const [agacY, agacU] = ladin(), agaclar = [], adet = Math.round(120000 * kalite.detay), ARA = 29;
    const izler = [];
    for (let z = -SINIR - 500; z < SINIR + 500; z += ARA) for (let x = -SINIR - 500; x < SINIR + 500; x += ARA) {
      const X = x + rs() * ARA, Z = z + rs() * ARA, y = h(X, Z), o = orman(X, Z, y, egimAt(X, Z));
      if (o > .15 + rs() * .8 && yolUzak(X, Z) > 16 && !dolu.some(([p, q, r]) => Math.hypot(X - p, Z - q) < r)) izler.push([X, y, Z]);
    }
    const seyrek = Math.min(1, adet / izler.length);
    for (const [x, y, z] of izler) { if (rs() > seyrek) continue; const s = (13 + rs() * 14) * (1 - ss(y, 700, 1100) * .4); agaclar.push({ x, y: y - 1.2 - egimAt(x, z) * s * .12, z, en: s * (.9 + rs() * .5), yuk: s, don: rs() * 6, renk: [0xffffff, 0xd8e8d0, 0xfff4cc, 0xc0d4d8][Math.floor(rs() * 4)] }); if (s > 17) carpisma.koni(x, z, s * .14, .3, y, y + s * .9, 'Ağaç'); }
    isler.push(serp(kok, agaclar, agacY, agacU, yapiMalzemesi({ yaprak: 'igne' }), { boy: 2048, sinir: 500 }));
    // iri kaya blokları
    const kayaG = parca(new IcosahedronGeometry(.5, 1).scale(1, .65, .85), (x, y, z, c) => c.set(0x8d877e).multiplyScalar(.7 + gur(x * 9, z * 9 + y * 7) * .6)), kayalar = [];
    for (let i = 0; i < 60000 && kayalar.length < 6000 * kalite.detay; i++) { const x = (rs() - .5) * 2 * SINIR, z = (rs() - .5) * 2 * SINIR, y = h(x, z), e = egimAt(x, z); if (y < 1 || e < .2 || e > 1 || y > 1500 || !acik(x, z)) continue; const s = 2 + rs() ** 3 * 11; kayalar.push({ x, y, z, en: s, yuk: s, don: rs() * 6 }); }
    isler.push(serp(kok, kayalar, kayaG, null, mal, { boy: 4096, golge: false }));

    const p = ileri => pistNoktasi(PIST, ileri), zemin = (x, z) => Math.max(0, h(x, z));
    return {
      sinir: SINIR, yerRengi: 0x55624a, ruzgar: { x: -1, z: 1.4 },
      zemin, su: (x, z) => h(x, z) < 0, pistler: [PIST], halkalar: rotaKur(ROTA, zemin, { pay: 130, enFark: 140, r: 45, taban: 170 }), rota: ROTA,
      baslangiclar: [
        { id: 'pist', ad: 'Pist başı', ...p(-PIST.uzunluk / 2 + 60), bas: PIST.bas, hiz: 0 },
        { id: 'gol', ad: 'Göl üstü', x: 1750, y: 320, z: -5000, bas: 182 },
        { id: 'zirve', ad: 'Zirveler arasında', x: 6500, y: 2500, z: 1500, bas: 300 },
        { id: 'koy', ad: 'Köye alçalış', x: 700, y: 260, z: 600, bas: 25 },
      ],
      isik: saat => ({
        gunduz: { azimut: 118, yukseklik: 33, ton: [.94, .99, 1.12], gorus: 75000, sisBoyu: 1300, bulut: { ortu: .28, taban: 2900, tavan: 3700 } },
        gunbatimi: { azimut: 250, yukseklik: 9, guc: .5, ton: [1.12, .86, .88], gorus: 48000, sisBoyu: 1200, bulut: { ortu: .38, taban: 3000, tavan: 3800 } },
        gece: { azimut: 160, yukseklik: 42, guc: .05, ton: [.7, .9, 1.35], gorus: 45000, sisBoyu: 1400, bulut: { ortu: .2, taban: 3000, tavan: 3800 } },
      })[saat],
      kare(dt, oyun) { const k = oyun.kamera.nesne.position; for (const is of isler) is(k); },
    };
  },
};
