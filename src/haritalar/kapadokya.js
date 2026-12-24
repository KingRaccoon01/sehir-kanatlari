// Kapadokya: gerçek arazi (30 m veri + işlenmiş aşınma), peri bacaları, Uçhisar Kalesi, Göreme ve onlarca sıcak hava balonu.
import { Group, InstancedMesh, InstancedBufferAttribute, LatheGeometry, BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, PlaneGeometry, CircleGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, Vector2, Vector3, Matrix4, Color, DoubleSide, AdditiveBlending } from 'three';
import { YukseklikIzgarasi } from '../cekirdek/arazi.js';
import { pistGorunumu } from '../cekirdek/pist.js';
import { sehirCoz } from '../sehir-veri.js';
import veriYolu from 'gomulu:veri/kapadokya.bin.gz';
import { R, lerp, ss, rast, gur, fbm, uretec, pistUzakligi, pistNoktasi, araziMalzemesi, yapiMalzemesi, parca, birlestir, yumru, serp, disHalka, rotaKur, rotaEgrisi, cukurluk } from './_doga.js';

const PIST = { id: 'ana', ad: 'Kapadokya Pisti', x: -1400, z: -2900, y: 1034, bas: 150, uzunluk: 1500, genislik: 42 };
const GOREME = { x: -2272, z: -344 }, UCHISAR = { x: -4301, z: 1132 }, URGUP = { x: 4963, z: 977 };
const BOY = 13440, ADIM = 16, SINIR = 6500;
// Göreme'den pistin güneyine ve Ürgüp'e giden toprak yollar
const YOL = [[-5600, 1900], [-4550, 1500], [-3900, 800], [-3000, 250], [-2272, -200], [-1500, -500], [-600, -900], [300, -700], [1400, -200], [2500, 300], [3600, 800], [4963, 977], [5800, 1500]];
// 200 m/sn'de 62 derece yatış ~2170 m yarıçap ister; rota 2600 m altına inmez (doga-test denetler)
const ROTA = [[-3350, -1440], [-4390, 430], [-4270, 2560], [-2990, 4280], [-960, 5050], [1200, 4720], [3070, 3590], [4130, 1690], [3970, -470], [2660, -2180], [630, -2910], [-1500, -2570]];

const ZEMIN_GLSL = /* glsl */`
vec3 yuzey(vec3 p, vec3 n, vec3 veri, out float puruz, out vec2 egim, out vec3 isima) {
  float cukur = veri.r*2. - 1., uzak = length(p - cameraPosition);
  vec4 a = G(p.xz/1730.), b = G(don(p.xz, .7)/263.), c = GD(don(p.xz, 2.1)/41., b.r), d = GD(don(p.xz, 1.3)/7.3, c.b);
  float dik = smoothstep(.06, .24, 1. - n.y);
  // tüf katmanları: yükseklikle değişen bantlar, gürültüyle dalgalanır
  float kat = p.y + (a.r - .5)*70. + (b.g - .5)*14.;
  vec3 tuf = mix(RENK(226,205,172), RENK(212,166,134), smoothstep(-.2, .5, sin(kat*.071) + .55*sin(kat*.193 + 1.7)));
  tuf = mix(tuf, RENK(196,148,94), smoothstep(.55, .95, sin(kat*.034 + 2.)));
  tuf = mix(tuf, RENK(240,230,208), smoothstep(.5, .9, sin(kat*.052 + 4.4) + .2*sin(kat*.31)));
  tuf *= .9 + .2*smoothstep(-.3, .3, sin(kat*.62 + b.r*5.));
  // yamaç yivleri: yatayda sık, dikeyde uzun çizgiler
  float yiv = GD(vec2(dot(p.xz, vec2(.83, .55)), p.y*.12)/61., b.g).b*.5 + GD(vec2(dot(p.xz, vec2(-.51, .86)), p.y*.1)/37., b.a).b*.5;
  tuf *= mix(1., .62 + .62*yiv, dik);
  // düzlükler: bozkır ve tarlalar
  vec3 bozkir = mix(RENK(176,148,98), RENK(196,166,112), b.r);
  bozkir = mix(bozkir, RENK(138,132,82), smoothstep(.45, .72, a.g*.6 + b.a*.4));
  vec2 q = don(p.xz + (vec2(a.g, a.r) - .5)*190., .42); vec2 boy = vec2(130., 74.); vec2 h = floor(q/boy + vec2(floor(q.y/74.)*.37, 0.)); float t = fract(sin(dot(h, vec2(12.9898, 78.233)))*43758.5453);
  vec3 tarla = t < .3 ? RENK(206,170,96) : t < .5 ? RENK(150,108,76) : t < .68 ? RENK(118,128,66) : t < .82 ? RENK(184,140,100) : RENK(216,196,138);
  float bag = step(.82, t) + step(.5, t)*step(t, .68); float sira = mix(.6, smoothstep(-.2, .6, sin(q.y*1.1 + sin(q.x*.03))), 1. - smoothstep(.5, 1.6, fwidth(q.y*1.1)));
  tarla = mix(tarla, tarla*(.72 + .46*sira), clamp(bag, 0., 1.)*(1. - smoothstep(150., 500., uzak))); tarla *= .86 + .28*c.g;
  float tarlaMi = smoothstep(.985, .997, n.y)*smoothstep(.46, .54, G(p.xz/2900. + .31).g);
  vec3 duz = mix(bozkir, tarla, tarlaMi*.85);
  vec3 renk = mix(duz, tuf, max(dik, smoothstep(.04, .4, cukur)*.6*(1. - tarlaMi)));
  // vadi tabanları: bodur yeşillik ve kavak diplerindeki nem
  float yesil = smoothstep(.12, .5, cukur)*smoothstep(.36, .62, b.g*.55 + c.r*.45)*(1. - dik);
  renk = mix(renk, mix(RENK(84,104,54), RENK(128,132,70), c.a), yesil*.9);
  // tek tük çalı ve taş
  float cali = smoothstep(.68, .84, GD(don(p.xz, .4)/29., b.a).g*.6 + c.a*.4)*(1. - smoothstep(300., 1400., uzak)); renk = mix(renk, RENK(98,100,62), cali*(1. - dik)*.55);
  renk *= .84 + .32*(c.r*.6 + d.r*.4);
  float yu = yolUzakligi(p.xz + (vec2(b.r, b.g) - .5)*22.); float yol = 1. - smoothstep(4., 6.5, yu);
  renk = mix(renk, RENK(214,192,156)*(.9 + .2*d.r), yol);
  egim = (vec2(c.r, c.g) - .5)*(.35 + dik*.6)*(1. - smoothstep(300., 1500., uzak)) + (vec2(d.r, d.g) - .5)*.35*(1. - smoothstep(80., 500., uzak)) + (vec2(b.r, b.g) - .5)*dik*.7;
  egim += vec2(.83, .55)*(yiv - .5)*dik*1.1;
  puruz = .97; isima = vec3(0.); return renk;
}`;

// --- peri bacası geometrileri (birim yükseklik) -------------------------------------------------------------
const TUF = [new Color(0xe3cfae), new Color(0xd8ab8a), new Color(0xcf9f6c), new Color(0xefe3cb)];
function tufRengi(x, y, z, c) { const k = y * 9 + Math.sin(Math.atan2(z, x) * 3) * .5, i = Math.abs(Math.floor(k)) % 4; c.copy(TUF[i]).lerp(TUF[(i + 1) % 4], ss(k - Math.floor(k), .6, 1)); c.multiplyScalar(.74 + .24 * gur(Math.atan2(z, x) * 7, y * 3) + .2 * gur(y * 26, 3.5) - .14 * (1 - ss(y, 0, .18))); }
function torna(profil, dilim, puruz, tohum) {
  const ara = dilim > 6 ? profil.flatMap(([r, y], i) => i < profil.length - 1 ? [[r, y], [(r + profil[i + 1][0]) / 2 * (1 + (rast(tohum, i) - .5) * .22), (y + profil[i + 1][1]) / 2]] : [[r, y]]) : profil;
  const g = new LatheGeometry(ara.map(([r, y]) => new Vector2(r, y)), dilim), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const a = Math.round((Math.atan2(z, x) / (2 * Math.PI) + 1) * dilim) % dilim, k = 1 + (rast(a + tohum, Math.round(y * 23)) - .5) * puruz + (rast(a + tohum * 3, 5) - .5) * puruz; p.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals(); return g;
}
function pencere(x, y, z, en, boy, isik = 1) { const a = Math.atan2(x, z); return parca(new PlaneGeometry(en, boy).rotateY(a).translate(x, y, z), 0x2a1a10, isik); }
function bacalar(dilim, ayrinti) {
  const sapka = (x, z, o, t) => [parca(torna([[.25, -.1], [.19, .12], [.14, .36], [.11, .58], [.085, .72], [.072, .78]], dilim, .22, t).scale(o, o, o).translate(x, 0, z), tufRengi),
    parca(torna([[.05, .755], [.145, .775], [.135, .84], [.085, .93], [0, .985]], dilim, .28, t + 9).scale(o, o, o).translate(x, 0, z), 0x8d6a52)];
  const koni = (x, z, o, t) => [parca(torna([[.33, -.1], [.23, .14], [.16, .4], [.1, .66], [.045, .9], [0, 1]], dilim, .24, t).scale(o, o, o).translate(x, 0, z), tufRengi)];
  const sutun = (x, z, o, t) => [parca(torna([[.2, -.1], [.135, .2], [.125, .5], [.13, .68], [.1, .76]], dilim, .18, t).scale(o, o, o).translate(x, 0, z), tufRengi),
    parca(torna([[.1, .755], [.15, .765], [.085, .9], [0, 1.02]], dilim, .2, t + 4).scale(o, o, o).translate(x, 0, z), 0x97735a)];
  // oyulmuş koni: kapı ve pencereli
  const oyma = () => { const p = [parca(torna([[.44, -.1], [.35, .15], [.27, .4], [.17, .68], [.07, .9], [0, 1]], dilim, .14, 41), tufRengi)];
    if (ayrinti) for (const [y, r, n] of [[.07, .405, 1], [.22, .325, 4], [.36, .27, 3], [.52, .222, 3], [.66, .178, 2]]) for (let i = 0; i < n; i++) { const a = i * 2.1 + y * 17; p.push(pencere(Math.sin(a) * r * 1.02, y, Math.cos(a) * r * 1.02, .045, n === 1 ? .11 : .058)); }
    return p; };
  return [sapka(0, 0, 1, 1), koni(0, 0, 1, 2), sutun(0, 0, 1, 3), [...sapka(-.13, 0, 1, 5), ...sapka(.14, .05, .76, 6)], [...koni(0, 0, 1, 7), ...koni(.22, .12, .62, 8), ...koni(-.2, .14, .48, 9), ...sapka(-.06, -.24, .66, 10)], oyma()].map(birlestir);
}
function evler() { // düz damlı taş evler, kemerli pencereli; taban 1x1x1 ölçekte ~9x6x8 m
  const liste = [];
  for (let t = 0; t < 4; t++) {
    const tas = [0xe6d5b4, 0xd9bd94, 0xefe2c6, 0xcfa985][t], en = [9, 11, 7, 10][t], yuk = [5, 7, 8, 4.5][t], boy = 8, p = [parca(new BoxGeometry(en, yuk + 3, boy).translate(0, yuk / 2 - 1.5, 0), tas), parca(new BoxGeometry(en + .5, .5, boy + .5).translate(0, yuk + .2, 0), 0xb99a74), parca(new BoxGeometry(1, 1.6, 1).translate(en * .3, yuk + 1, -boy * .2), 0xc4a47c)];
    if (t === 1) p.push(parca(new BoxGeometry(en * .5, 3.4, boy * .7).translate(-en * .2, yuk + 2, 0), tas), parca(new BoxGeometry(en * .5 + .4, .4, boy * .7 + .4).translate(-en * .2, yuk + 3.8, 0), 0xb99a74));
    if (t === 2) p.push(parca(new IcosahedronGeometry(2.3, 1).scale(1, .65, 1).translate(0, yuk + .3, .5), 0xd8c4a2));
    for (const [s, gen] of [[1, boy], [-1, boy]]) for (let y = 1.8; y < yuk - .8; y += 2.7) for (let x = -en / 2 + 1.6; x <= en / 2 - 1.5; x += 2.6) p.push(parca(new PlaneGeometry(.9, 1.3).rotateY(s > 0 ? 0 : Math.PI).translate(x, y, s * (gen / 2 + .06)), 0x32241a, y < 3 && Math.abs(x) < 1 ? 0 : 1), parca(new CylinderGeometry(.45, .45, .12, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, y + .65, s * (gen / 2 + .03)), 0x8a6a4c));
    for (const s of [1, -1]) for (let y = 1.8; y < yuk - .8; y += 2.7) p.push(parca(new PlaneGeometry(.9, 1.3).rotateY(s * Math.PI / 2).translate(s * (en / 2 + .06), y, 0), 0x32241a, 1));
    liste.push(birlestir(p));
  }
  return liste;
}

// --- Uçhisar Kalesi: oyuklarla delik deşik dev tüf kütlesi ---------------------------------------------------
function kaleKur(kok, carpisma, zemin, mal) {
  // [dx, dz, yarıçap, yükseklik, tohum, sivri]: dik duvarlı ana gövdeler ve çevresindeki sivri kaya dişleri
  const kutleler = [[0, 0, 74, 88, 11], [46, -30, 56, 62, 23], [-54, 26, 58, 50, 37], [26, 52, 46, 36, 51], [-22, -56, 46, 44, 61], [-16, 8, 50, 126, 71, 1], [22, -10, 42, 106, 83, 1], [4, 34, 34, 84, 89, 1], [-44, -12, 36, 88, 93, 1], [52, -34, 38, 84, 95, 1], [84, -48, 30, 52, 91, 1], [-60, 30, 36, 72, 99, 1], [-94, 44, 30, 42, 97, 1], [64, 34, 30, 54, 103, 1], [-66, -34, 30, 52, 109, 1], [-6, 80, 26, 40, 113, 1], [12, -84, 28, 50, 127, 1], [-24, -58, 30, 66, 131, 1]];
  const p = [], rs = uretec(77), acik = new Color(0xe2cdab), koyu = new Color(0xb98d66), oyuk = new Color(0x7d5c44);
  // sırtlı gürültü: yatayda sık, düşeyde uzun (yağmur yivleri) + iri çıkıntılar
  const yiv = (x, y, z) => 1 - Math.abs(gur(x / 13 + 40, y / 60 + z / 17) * 2 - 1), iri = (x, y, z) => (gur(x / 34 + 9, y / 38) + gur(z / 34, y / 38 + 5) - 1) * .5 + (fbm((x + z) / 21, (y * .6 + x - z) / 21) - .5) * .35;
  for (const [dx, dz, yari, yuk, t, sivri] of kutleler) {
    const x = UCHISAR.x + dx, z = UCHISAR.z + dz, taban = zemin(x, z) - 14, H = yuk + 14, S = sivri ? 22 : 40, D = sivri ? 28 : 84;
    const profil = f => sivri ? (f < .72 ? 1 - f * .72 : .4816 * ((1 - f) / .28) ** .62) * .85 + .15 * (1 - f) ** 4 : .8 * (1 - f ** 3.2) ** .6 + .35 * (1 - f) ** 5;
    const nokta = (a, f) => { // yüzey noktası: gövde ve pencereler aynı işlevi kullanır
      const r = profil(f) * yari, u = x + Math.sin(a) * r, w = z + Math.cos(a) * r, k = 1 + iri(u + t, f * H, w) * .95 + (yiv(u, f * H, w) - .6) * (sivri ? .3 : .24);
      return new Vector3(x + Math.sin(a) * r * k, taban + f * H * (1 + (gur(Math.sin(a) * 2 + t, Math.cos(a) * 2 + 7) - .5) * .4 * f), z + Math.cos(a) * r * k);
    };
    const g = new LatheGeometry(Array.from({ length: S + 1 }, (_, i) => new Vector2(1, i / S)), D), K = g.attributes.position;
    for (let i = 0; i < K.count; i++) { const f = i % (S + 1) / S, v = nokta(Math.floor(i / (S + 1)) % D / D * Math.PI * 2, f); K.setXYZ(i, v.x, v.y, v.z); }
    const K0 = K.array; g.computeVertexNormals();
    p.push(parca(g, (vx, vy, vz, c) => c.copy(acik).lerp(koyu, ss(fbm(vx / 45 + vz / 60, vy / 28), .35, .7) * .75).lerp(oyuk, (1 - ss(yiv(vx, vy - taban, vz), .15, .6)) * .5).multiplyScalar(.82 + .2 * ss(vy - taban, 8, 50))));
    for (let i = 0; i < yari * .5; i++) { // oyulmuş odalar: küçük, düzensiz pencere kümeleri
      const a0 = rs() * Math.PI * 2, f0 = .16 + rs() * (sivri ? .5 : .68), adet = 2 + Math.floor(rs() * 5);
      for (let k = 0; k < adet; k++) {
        const f = f0 + (rs() - .5) * 3 / H + Math.floor(k / 3) * 6.5 / H, a = a0 + (k % 3 * 5 + rs() * 1.5) / (profil(f) * yari), v = nokta(a, f), e = 2 / yari;
        const n = nokta(a + e, f).sub(nokta(a - e, f)).cross(nokta(a, f + .02).sub(nokta(a, f - .02))).normalize(), en = .6 + rs() * .7;
        p.push(parca(new CircleGeometry(en, 8).scale(1, 1.15 + rs() * .5, 1).applyMatrix4(new Matrix4().lookAt(n, new Vector3(), new Vector3(0, 1, 0)).setPosition(v.addScaledVector(n, .35))), 0x2a1a10, rs() < .4 ? 1 : 0));
      }
    }
    // çarpışma: çizilen ağın 4 m'lik yatay dilimleri (her boylam çizgisinde yüzeyin o yükseklikteki noktası)
    const m = S + 1; let tepeY = 0; for (let j = 0; j < D; j++) tepeY = Math.max(tepeY, K0[(j * m + S) * 3 + 1]);
    for (let y0 = taban; y0 < tepeY; y0 += 4) {
      const y = Math.min(y0 + 2, (y0 + tepeY) / 2), halka = [];
      for (let j = 0; j < D; j++) { let i = 0; while (i < S && K0[(j * m + i + 1) * 3 + 1] < y) i++; const a = (j * m + i) * 3, b = a + (i < S ? 3 : 0), t = i < S ? Math.max(0, (y - K0[a + 1]) / (K0[b + 1] - K0[a + 1])) : 0; halka.push(lerp(K0[a], K0[b], t), lerp(K0[a + 2], K0[b + 2], t)); }
      carpisma.prizma(halka, y0, Math.min(y0 + 4, tepeY), 'Uçhisar Kalesi');
    }
    if (t === 71) { const tepe = nokta(0, 1).y - taban - H; p.push(parca(new CylinderGeometry(.3, .3, 14, 5).translate(x, taban + H + tepe + 5, z), 0x777777), parca(new BoxGeometry(7, 4.2, .2).translate(x + 3.6, taban + H + tepe + 10, z), 0xc81420)); }
  }
  const m = new InstancedMesh(birlestir(p), mal, 1); m.setMatrixAt(0, new Matrix4()); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); kok.add(m);
}

// --- sıcak hava balonları -----------------------------------------------------------------------------------
const PALET = [['#d7263d', '#f4d35e', '#1b4f9c'], ['#f26419', '#fff1d0', '#06aed5'], ['#2a9d8f', '#e9c46a', '#e76f51'], ['#6a1b9a', '#ff5fa2', '#ffd23f'], ['#0b3d91', '#ffffff', '#d7263d'], ['#1f7a3a', '#f5f0d0', '#e8871e'], ['#111133', '#ff3b30', '#ffcc00'], ['#e8e2d0', '#c8102e', '#2b2b2b']];
function balonDokusu(i) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), [a, b, d] = PALET[i], D = 256 / 16;
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  const kare = (renk, x, y, e, y2) => { g.fillStyle = renk; g.fillRect(x, y, e, y2); };
  if (i % 4 === 0) { for (let k = 0; k < 16; k += 2) kare(k % 4 ? b : d, k * D, 0, D, 256); kare(b, 0, 118, 256, 20); }
  else if (i % 4 === 1) { for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? d : b; g.beginPath(); for (let x = 0; x <= 256; x += 32) g.lineTo(x, 60 + k * 52 + (x / 32 % 2) * 34); for (let x = 256; x >= 0; x -= 32) g.lineTo(x, 88 + k * 52 + (x / 32 % 2) * 34); g.fill(); } }
  else if (i % 4 === 2) { for (let x = 0; x < 16; x++) for (let y = 3; y < 12; y++) if ((x + y) % 2) kare(y < 7 ? b : d, x * D, y * 16, D, 16); }
  else { for (let k = -8; k < 16; k += 2) { g.fillStyle = k % 4 ? b : d; g.beginPath(); g.moveTo(k * D * 2, 256); g.lineTo(k * D * 2 + D * 2, 256); g.lineTo(k * D * 2 + 160, 0); g.lineTo(k * D * 2 + 128, 0); g.fill(); } }
  kare('rgba(0,0,0,.28)', 0, 244, 256, 12); for (let k = 0; k < 16; k++) kare('rgba(0,0,0,.22)', k * D, 0, 1.5, 256);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const ZARF = [[.16, 0], [.24, .05], [.48, .16], [.78, .34], [.96, .52], [1, .66], [.93, .8], [.72, .92], [.42, .98], [0, 1]], ZARF_R = 10, ZARF_H = 23;
function balonKur(kok, zemin, gece, adaylar, egri) {
  const rs = uretec(5), balonlar = [];
  for (let i = 0; balonlar.length < 44 && i < 4000; i++) {
    const [mx, mz, yay] = adaylar[i % adaylar.length], a = rs() * 6.283, u = Math.sqrt(rs()) * yay, x = mx + Math.cos(a) * u, z = mz + Math.sin(a) * u, o = .8 + rs() * .45, yuk = i % 9 === 0 ? 14 + rs() * 25 : 70 + rs() * rs() * 380;
    if (pistUzakligi({ ...PIST, uzunluk: 14000 }, x, z) < 700 || balonlar.some(b => Math.hypot(b.ax - x, b.az - z) < 130)) continue;
    // halka yolundan uzak dur
    if (egri.some(p => Math.hypot(x - p[0], z - p[1]) < 240)) continue;
    let taban = 0; for (let k = 0; k < 9; k++) taban = Math.max(taban, zemin(x + (k % 3 - 1) * 70, z + (Math.floor(k / 3) - 1) * 70));
    balonlar.push({ ax: x, az: z, ay: taban + yuk, o, faz: rs() * 100, yay: 30 + rs() * 40, hiz: .02 + rs() * .025, desen: balonlar.length % 8, x, y: taban + yuk, z });
  }
  const zarfG = new LatheGeometry(ZARF.map(([r, y]) => new Vector2(r * ZARF_R, y * ZARF_H)), 32), gruplar = [];
  // gece zarfın içi alevle aydınlanır (alt kısım daha parlak)
  for (let d = 0; d < 8; d++) {
    const n = balonlar.filter(b => b.desen === d).length, doku = balonDokusu(d), mal = new MeshStandardMaterial({ map: doku, roughness: .62, side: DoubleSide, emissive: 0xffffff, emissiveMap: doku, emissiveIntensity: 0 });
    mal.onBeforeCompile = s => { s.vertexShader = 'attribute float aAlev; varying float vAlev;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlev = aAlev*(1. - .75*uv.y);'); s.fragmentShader = 'varying float vAlev;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb*vec3(1., .62, .3)*vAlev + diffuseColor.rgb*.06*(1. - GECE);'); };
    mal.customProgramCacheKey = () => 'balon';
    const g = zarfG.clone(), alev = new InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aAlev', alev);
    const m = new InstancedMesh(g, mal, n); m.castShadow = true; m.frustumCulled = false; kok.add(m); gruplar.push({ m, alev, no: 0 });
  }
  const sepetP = [parca(new BoxGeometry(2.6, 1.5, 1.8).translate(0, -4.6, 0), 0x7a5128), parca(new BoxGeometry(2.8, .22, 2).translate(0, -3.85, 0), 0x3c2814)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { sepetP.push(parca(new CylinderGeometry(.05, .05, 4.4, 3).rotateZ(-sx * .12).rotateX(sz * .08).translate(sx * 1.4, -1.6, sz * 1), 0x2a2420), parca(new BoxGeometry(.4, .75, .4).translate(sx * .6, -3.45, sz * .45), [0x2b4a7a, 0x8a2f2f, 0x335533, 0x222222][(sx + 1) / 2 + sz + 1])); }
  const sepet = new InstancedMesh(birlestir(sepetP), yapiMalzemesi({ doku: .2 }), balonlar.length); sepet.frustumCulled = false; sepet.castShadow = true; kok.add(sepet);
  const alevM = new InstancedMesh(new ConeGeometry(.75, 3.4, 8, 1, true).translate(0, 1.7, 0), new MeshBasicMaterial({ color: new Color(1, .5, .12).multiplyScalar(gece ? 16 : 5), transparent: true, opacity: .85, blending: AdditiveBlending, depthWrite: false }), balonlar.length); alevM.frustumCulled = false; kok.add(alevM);
  const M = new Matrix4(), S = new Vector3();
  function guncelle(t) {
    for (const g of gruplar) g.no = 0;
    balonlar.forEach((b, i) => {
      const a = t * b.hiz + b.faz; b.x = b.ax + Math.cos(a) * b.yay; b.z = b.az + Math.sin(a) * b.yay; b.y = b.ay + Math.sin(a * 2.3) * 9;
      const g = gruplar[b.desen], yanma = Math.max(0, Math.sin(t * .55 + b.faz * 3) - .55) / .45, titrek = .75 + .25 * Math.sin(t * 31 + i) * Math.sin(t * 17 + i * 2);
      M.makeScale(b.o, b.o, b.o).setPosition(b.x, b.y, b.z); g.m.setMatrixAt(g.no, M); sepet.setMatrixAt(i, M); g.alev.array[g.no++] = gece ? .24 + yanma * titrek * 1.9 : yanma * titrek * .25;
      const s = yanma > 0 ? b.o * (.5 + yanma) * titrek : gece ? b.o * .12 : 0; alevM.setMatrixAt(i, M.makeScale(s, s, s).setPosition(b.x, b.y - 3.4 * b.o, b.z));
    });
    for (const g of gruplar) { g.m.instanceMatrix.needsUpdate = true; g.alev.needsUpdate = true; }
    sepet.instanceMatrix.needsUpdate = alevM.instanceMatrix.needsUpdate = true;
  }
  guncelle(0);
  return {
    balonlar, guncelle,
    engel(x, y, z, r) {
      for (const b of balonlar) {
        const dx = x - b.x, dz = z - b.z, u = (y - b.y) / b.o; if (Math.abs(dx) > 16 + r || Math.abs(dz) > 16 + r || u < -7 - r || u > ZARF_H + r) continue;
        const d = Math.hypot(dx, dz), rr = u < 0 ? 2 : ZARF_R * Math.sin(Math.min(1, Math.max(.06, u / ZARF_H * .82)) * Math.PI) ** .8;
        if (d < rr * b.o + r) return 'Sıcak hava balonu';
      }
      return null;
    },
  };
}

export default {
  id: 'kapadokya', ad: 'Kapadokya', sira: 20, aciklama: 'Peri bacaları, kaya köyleri ve gökte onlarca balon.',
  async kur({ kok, carpisma, gece, veri, ilerle, anizotropi, kalite }) {
    await ilerle(.02, 'Vadiler açılıyor');
    const sehir = await sehirCoz(await veri(veriYolu)), y = sehir.yukseklik;
    // veriyi iki kez yumuşat (30 m basamakları ve dikiş çizgisi gitsin)
    let ham = y.veri;
    for (let k = 0; k < 2; k++) { const s = new Float32Array(ham.length); for (let r = 0; r < y.nz; r++) for (let c = 0; c < y.nx; c++) { let t = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) t += ham[Math.min(y.nz - 1, Math.max(0, r + dr)) * y.nx + Math.min(y.nx - 1, Math.max(0, c + dc))] * (2 - Math.abs(dr)) * (2 - Math.abs(dc)); s[r * y.nx + c] = t / 16; } ham = s; }
    const taban = (x, z) => { // Catmull-Rom
      const u = Math.min(y.nx - 3.001, Math.max(1, (x - y.x0) / y.adim)), v = Math.min(y.nz - 3.001, Math.max(1, (z - y.z0) / y.adim)), i = u | 0, j = v | 0, a = u - i, b = v - j;
      const k = (p0, p1, p2, p3, t) => p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
      const s = q => { const o = (j + q) * y.nx + i; return k(ham[o - 1], ham[o], ham[o + 1], ham[o + 2], a); };
      return k(s(-1), s(0), s(1), s(2), b);
    };
    await ilerle(.12, 'Tüf yamaçları aşındırılıyor');
    const n = BOY / ADIM + 1, H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = taban(i * ADIM - BOY / 2, j * ADIM - BOY / 2);
    const cukur = cukurluk(H, n, 14, 14), genis = cukurluk(H, n, 45, 40);
    for (let j = 1, c = n; j < n - 1; j++, c = j * n) {
      for (let i = 1; i < n - 1; i++) {
        const k = c + i, x = i * ADIM - BOY / 2, z = j * ADIM - BOY / 2, egim = Math.hypot(taban(x + 30, z) - taban(x - 30, z), taban(x, z + 30) - taban(x, z - 30)) / 60, e = ss(egim, .06, .3), pu = pistUzakligi(PIST, x, z);
        const bx = x + (gur(x / 90, z / 90) - .5) * 60, bz = z + (gur(x / 90 + 7, z / 90) - .5) * 60;
        let h = H[k] - cukur[k] * 14 * e - genis[k] * 24; // vadileri derinleştir, sırtları keskinleştir
        h -= (1 - Math.abs(gur(bx / 47, bz / 47) * 2 - 1)) ** 3 * 9 * e + (1 - Math.abs(gur(bx / 19, bz / 19) * 2 - 1)) ** 3 * 3 * e; // yağmur yivleri
        h += (fbm(x / 140, z / 140) - .5) * 5;
        H[k] = lerp(PIST.y, h, ss(pu, 80, 450));
      }
      if (j % 200 === 0) await ilerle(.12 + .3 * j / n, 'Tüf yamaçları aşındırılıyor');
    }
    // yaklaşma hattını açık tut
    for (const s of [-1, 1]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * ADIM - BOY / 2, z = j * ADIM - BOY / 2, a = PIST.bas * Math.PI / 180, ileri = ((x - PIST.x) * Math.sin(a) - (z - PIST.z) * Math.cos(a)) * s, yan = Math.abs((x - PIST.x) * Math.cos(a) + (z - PIST.z) * Math.sin(a));
      if (ileri < 750 || ileri > 4000 || yan > 450) continue; const tavan = PIST.y + (ileri - 750) * .045 + Math.max(0, yan - 120) * .5; if (H[j * n + i] > tavan) H[j * n + i] = tavan;
    }
    const izgara = new YukseklikIzgarasi(H, n, BOY), zemin = izgara.yukseklik;
    const zeminMal = araziMalzemesi('kapadokya', ZEMIN_GLSL, YOL);
    const hucre = (x, z) => Math.round((z + BOY / 2) / ADIM) * n + Math.round((x + BOY / 2) / ADIM);
    kok.add(izgara.agYap(zeminMal, (x, z, h, ny, c) => c.setRGB(cukur[hucre(x, z)] * .5 + .5, 0, 0), 120));
    // ufuk: kenardan devam eden bozkır tepeleri ve doğu-güneydoğuda karlı Erciyes
    await ilerle(.45, 'Erciyes yükseliyor');
    const disY = (x, z) => {
      const cx = Math.max(-BOY / 2, Math.min(BOY / 2, x)), cz = Math.max(-BOY / 2, Math.min(BOY / 2, z)), u = Math.hypot(x - cx, z - cz), d = Math.hypot(x - 27000, z - 9000);
      const erciyes = 2750 * Math.max(0, 1 - d / 11000) ** 1.7 * (1 + (1 - Math.abs(gur(Math.atan2(z - 9000, x - 27000) * 9, d / 2500) * 2 - 1) - .6) * .22);
      return lerp(zemin(cx, cz), 1090 + (fbm(x / 4200, z / 4200) - .42) * 520, ss(u, 0, 2600)) + erciyes;
    };
    kok.add(disHalka(zeminMal, disY, BOY / 2, 40320, 280, (x, z, h, c) => c.setRGB(.5, 0, 0)));
    // Erciyes karı: ayrı ince örtü yerine tepe koni
    {
      const g = new LatheGeometry([[3300, 1950], [2300, 2350], [1400, 2800], [700, 3250], [0, 3850]].map(([r, h]) => new Vector2(r, h)), 48), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 27000, z = p.getZ(i) + 9000; if (p.getX(i) || p.getZ(i)) p.setY(i, disY(x, z) + 14 - (p.getY(i) < 2000 ? 90 : 0) - (p.getY(i) < 2400 && p.getY(i) >= 2000 ? rast(i % 49, 3) * 60 : 0)); else p.setY(i, disY(27000, 9000) + 30); p.setX(i, x); p.setZ(i, z); }
      g.computeVertexNormals(); const kar = new InstancedMesh(parca(g, 0xf2f4f8), yapiMalzemesi({ puruz: .6, doku: .08 }), 1); kar.setMatrixAt(0, new Matrix4()); kar.computeBoundingSphere(); kok.add(kar);
    }
    const pist = PIST; kok.add(pistGorunumu(pist, gece, anizotropi));

    const mal = yapiMalzemesi();
    const egimAt = (x, z) => Math.hypot(zemin(x + 12, z) - zemin(x - 12, z), zemin(x, z + 12) - zemin(x, z - 12)) / 24;
    const yolUzak = (x, z) => Math.min(...YOL.slice(1).map((q, i) => { const p = YOL[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); }));
    const bos = (x, z, pay = 200) => Math.abs(x) < SINIR + 200 && Math.abs(z) < SINIR + 200 && pistUzakligi(PIST, x, z) > pay && yolUzak(x, z) > 14 && pistUzakligi({ ...PIST, uzunluk: 6500, genislik: 160 }, x, z) > 60;

    // --- köyler ---
    await ilerle(.55, 'Göreme kuruluyor');
    const rs = uretec(11), evListe = [[], [], [], []], dolu = new Set();
    for (const [K, adet, yari] of [[GOREME, 330, 430], [UCHISAR, 220, 420], [URGUP, 260, 520]]) for (let i = 0, m = 0; m < adet && i < adet * 8; i++) {
      const a = rs() * 6.283, u = rs() ** .8 * yari, x = K.x + Math.cos(a) * u * 1.2, z = K.z + Math.sin(a) * u, h = `${Math.round(x / 15)},${Math.round(z / 15)}`;
      if (dolu.has(h) || !bos(x, z) || egimAt(x, z) > .45 || (K === UCHISAR && Math.hypot(x - K.x, z - K.z) < 190)) continue; dolu.add(h); m++;
      const tip = Math.floor(rs() * 4), o = .85 + rs() * .35, don = Math.floor(rs() * 4) * Math.PI / 2 + (gur(x / 200, z / 200) - .5) * 1.4, yy = Math.min(zemin(x - 4, z - 4), zemin(x + 4, z + 4), zemin(x, z)) - .2;
      evListe[tip].push({ x, y: yy, z, en: o, yuk: o, don }); carpisma.kutu(x, z, [9, 11, 7, 10][tip] * o, 8 * o, don, yy, yy + [5.5, 11, 9.5, 5][tip] * o, 'Taş ev');
    }
    const kameraIsleri = evler().map((g, i) => serp(kok, evListe[i], g, null, mal, { boy: 3000 }));
    // minareli cami (Göreme ve Ürgüp meydanı)
    for (const K of [GOREME, URGUP]) {
      const yy = zemin(K.x, K.z) - .5, g = birlestir([parca(new BoxGeometry(16, 9, 14).translate(0, 4.5, 0), 0xe2cfa8), parca(new IcosahedronGeometry(6.5, 2).scale(1, .7, 1).translate(0, 9, 0), 0x8f9aa4), parca(new CylinderGeometry(1.5, 1.8, 30, 10).translate(11, 15, 5), 0xe8d9b8), parca(new CylinderGeometry(2.3, 2.3, 1, 10).translate(11, 24, 5), 0xfff0c8, gece ? 1 : 0), parca(new ConeGeometry(1.6, 8, 10).translate(11, 34, 5), 0x6e7a84)]);
      const m = new InstancedMesh(g, mal, 1); m.setMatrixAt(0, new Matrix4().makeTranslation(K.x, yy, K.z)); m.castShadow = true; m.computeBoundingSphere(); kok.add(m);
      carpisma.kutu(K.x, K.z, 16, 14, 0, yy, yy + 14, 'Cami'); carpisma.koni(K.x + 11, K.z + 5, 2.4, .5, yy, yy + 38, 'Minare');
    }
    kaleKur(kok, carpisma, zemin, yapiMalzemesi({ doku: .2, pay: .9 }));

    // --- peri bacaları: vadilerde kümeler ---
    await ilerle(.68, 'Peri bacaları diziliyor');
    const bacaG = bacalar(9, true), bacaUzak = bacalar(5, false), baca = bacaG.map(() => []);
    const merkezler = [[GOREME.x + 520, GOREME.z - 250, 4], [GOREME.x - 520, GOREME.z + 250, 0], [GOREME.x + 200, GOREME.z + 650, 1], [GOREME.x - 100, GOREME.z - 650, 3], [-3300, 500, 2], [-700, 600, 4], [URGUP.x - 800, URGUP.z - 400, 0], [-3800, 2000, 1]].map(([x, z, t]) => ({ x, z, t, adet: 110, yari: 260 }));
    for (let i = 0; merkezler.length < 190 && i < 20000; i++) {
      const x = (rs() - .5) * 2 * (SINIR + 100), z = (rs() - .5) * 2 * (SINIR + 100), c = cukur[hucre(x, z)], e = egimAt(x, z);
      if (c < .12 && e < .16) continue; if (rs() > .25 + c) continue; merkezler.push({ x, z, t: Math.floor(rs() * 5), adet: 12 + rs() * 34, yari: 80 + rs() * 130 });
    }
    const bacaDolu = new Set();
    for (const M of merkezler) {
      const tint = [0xffffff, 0xfff2e4, 0xf6d8c8, 0xfffaf0, 0xf0d2b4][Math.floor(rs() * 5)];
      for (let i = 0, k = 0; k < M.adet * kalite.detay && i < M.adet * 4; i++) {
        const a = rs() * 6.283, u = Math.sqrt(rs()) * M.yari, x = M.x + Math.cos(a) * u, z = M.z + Math.sin(a) * u, h = `${Math.round(x / 11)},${Math.round(z / 11)}`;
        const tip = rs() < .7 ? M.t : rs() < .22 ? 5 : Math.floor(rs() * 5), buyuk = 1 - u / M.yari * .55, boyu = (10 + rs() ** 2 * 34) * buyuk * (tip === 2 ? 1.25 : 1), en = boyu * (.75 + rs() * .5) * (tip === 2 ? .8 : 1);
        if (bacaDolu.has(h) || !bos(x, z, 260) || egimAt(x, z) > .75 || dolu.has(`${Math.round(x / 15)},${Math.round(z / 15)}`)) continue; bacaDolu.add(h); k++;
        const yy = Math.min(zemin(x, z), zemin(x + en * .2, z), zemin(x - en * .2, z), zemin(x, z + en * .2), zemin(x, z - en * .2)) - .5;
        baca[tip].push({ x, y: yy, z, en, yuk: boyu, don: rs() * 6.28, renk: tint }); carpisma.koni(x, z, en * .26, en * .07, yy, yy + boyu, 'Peri bacası');
      }
    }
    // Uçhisar'ın eteği: kaleye yaslanan sivri kayalar, sonra yamaçlara dağılan kümeler (ayrı üreteç: haritanın kalanı değişmesin)
    const ru = uretec(211), uDolu = [], uKume = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4 + ru() * .5, u = i < 5 ? 175 : 300 + ru() * 420; return [UCHISAR.x + Math.cos(a) * u, UCHISAR.z + Math.sin(a) * u, i < 5 ? 55 : 60 + ru() * 60, [1, 0, 1, 2, 0][i % 5]]; });
    const enAlcak = (x, z, r) => { let y = zemin(x, z); for (let k = 0; k < 8; k++) y = Math.min(y, zemin(x + Math.cos(k * .7854) * r, z + Math.sin(k * .7854) * r)); return y; }; // çevredeki en alçak zemin: yamaçta aşağı kenar açıkta kalmasın
    const evde = (x, z) => [-1, 0, 1].some(i => [-1, 0, 1].some(j => dolu.has(`${Math.round(x / 15) + i},${Math.round(z / 15) + j}`))), uUzak = (x, z) => Math.hypot(x - UCHISAR.x, z - UCHISAR.z);
    for (const [mx, mz, yay, t] of uKume) for (let i = 0, k = 0; k < 13 * kalite.detay && i < 90; i++) {
      const a = ru() * 6.283, u = Math.sqrt(ru()) * yay, x = mx + Math.cos(a) * u, z = mz + Math.sin(a) * u, tip = ru() < .75 ? t : ru() < .2 ? 5 : 1, boyu = (9 + ru() ** 2 * 24) * (1.1 - u / yay * .5), en = boyu * (.8 + ru() * .45);
      if (uUzak(x, z) < 130 || !bos(x, z, 260) || egimAt(x, z) > .75 || evde(x, z) || uDolu.some(q => Math.hypot(q[0] - x, q[1] - z) < 11)) continue; uDolu.push([x, z]); k++;
      const yy = Math.min(enAlcak(x, z, en * .45) + boyu * .1 + .2, zemin(x, z), zemin(x + en * .2, z), zemin(x - en * .2, z), zemin(x, z + en * .2), zemin(x, z - en * .2)) - .5; // gövde kökü yy'nin boyu * .1 altında biter
      baca[tip].push({ x, y: yy, z, en, yuk: boyu, don: ru() * 6.28, renk: 0xfff2e0 }); carpisma.koni(x, z, en * .26, en * .07, yy, yy + boyu, 'Peri bacası');
    }
    for (let i = 0; i < 6; i++) kameraIsleri.push(serp(kok, baca[i], bacaG[i], bacaUzak[i], mal, { boy: 2240, sinir: 500 }));

    // --- kavaklar, çalılar, kayalar ---
    await ilerle(.82, 'Kavaklar dikiliyor');
    const kavakY = birlestir([parca(new CylinderGeometry(.03, .05, .3, 5).translate(0, .14, 0), 0x8a7a64), parca(yumru(.16, 2, .3, 1, 2.7, 1).translate(0, .6, 0), (x, yy, z, c) => c.set(0x657c36).multiplyScalar(.7 + yy * .5 + gur(x * 40, z * 40 + yy * 30) * .3), 1)]);
    const kavakU = parca(new ConeGeometry(.17, .9, 5).translate(0, .55, 0), 0x62793a);
    const agacY = birlestir([parca(new CylinderGeometry(.06, .08, .4, 5).translate(0, .2, 0), 0x6a5038), ...[[0, .62, 0, .34], [.22, .5, .08, .24], [-.18, .48, -.14, .22]].map(([x, yy, z, r]) => parca(yumru(r, 1, .34, 1, .92, 1).translate(x, yy, z), (a, b, d, c) => c.set(0x616d38).multiplyScalar(.6 + b * .6 + gur(a * 25, d * 25) * .3), 1))]);
    const agacU = parca(new IcosahedronGeometry(.38, 0).scale(1, .9, 1).translate(0, .52, 0), 0x616d38);
    const kayaY = parca(new IcosahedronGeometry(.5, 0).scale(1, .6, .8), (x, yy, z, c) => c.set(0xc9ad8a).multiplyScalar(.75 + gur(x * 9, z * 9 + yy * 7) * .5));
    const kavak = [], agac = [], kaya = [];
    for (let i = 0; i < 150000 && kavak.length < 7000 * kalite.detay; i++) { // vadi tabanında sıra sıra kavaklıklar
      const x = (rs() - .5) * 2 * SINIR, z = (rs() - .5) * 2 * SINIR; if (cukur[hucre(x, z)] < .2 || fbm(x / 400 + 5, z / 400) < .48) continue;
      for (let k = 0; k < 9; k++) { const X = x + (k % 3) * 9 + rs() * 3, Z = z + Math.floor(k / 3) * 9 + rs() * 3; if (!bos(X, Z) || egimAt(X, Z) > .3) continue; const o = 9 + rs() * 9; kavak.push({ x: X, y: zemin(X, Z) - .4, z: Z, en: o, yuk: o, don: rs() * 6 }); }
    }
    for (let i = 0; i < 120000 && agac.length < 9000 * kalite.detay; i++) { const x = (rs() - .5) * 2 * SINIR, z = (rs() - .5) * 2 * SINIR, c = cukur[hucre(x, z)], koy = [GOREME, URGUP, UCHISAR].some(K => Math.hypot(x - K.x, z - K.z) < 600); if (!(koy ? rs() < .7 : c > .02 && fbm(x / 250, z / 250 + 9) > .55) || !bos(x, z) || egimAt(x, z) > .5 || dolu.has(`${Math.round(x / 15)},${Math.round(z / 15)}`)) continue; const o = 3 + rs() * 5; agac.push({ x, y: zemin(x, z) - .3, z, en: o, yuk: o, don: rs() * 6, renk: rs() < .2 ? 0xe8d8a0 : 0xffffff }); }
    for (let i = 0; i < 60000 && kaya.length < 8000 * kalite.detay; i++) { const x = (rs() - .5) * 2 * SINIR, z = (rs() - .5) * 2 * SINIR; if (egimAt(x, z) < .2 || !bos(x, z)) continue; const o = 1.5 + rs() ** 3 * 8; kaya.push({ x, y: zemin(x, z), z, en: o, yuk: o, don: rs() * 6 }); }
    // Uçhisar yamaçları: bodur çalılar, seyrek ağaç, taş ve birkaç kavak öbeği
    const yaprakMal = yapiMalzemesi({ yaprak: 'yaprak' }), uYer = pay => { const a = ru() * 6.283, u = 125 + ru() ** 1.3 * 620, x = UCHISAR.x + Math.cos(a) * u, z = UCHISAR.z + Math.sin(a) * u; return bos(x, z) && egimAt(x, z) < .7 && !evde(x, z) && !uDolu.some(q => Math.hypot(q[0] - x, q[1] - z) < pay) ? [x, z, zemin(x, z)] : null; };
    const caliG = parca(yumru(.5, 1, .5, 1, .7, 1).translate(0, .2, 0), (a, b, d, c) => c.set(0x6b7042).multiplyScalar(.55 + b * .8 + gur(a * 9, d * 9) * .3), 1), cali = [];
    for (let i = 0; i < 1500 * kalite.detay; i++) { const q = uYer(4); if (!q || fbm(q[0] / 90, q[1] / 90) < .4) continue; const o = 1.6 + ru() ** 2 * 3.4; cali.push({ x: q[0], y: enAlcak(q[0], q[1], o * .4), z: q[1], en: o, yuk: o * (.7 + ru() * .5), don: ru() * 6, renk: ru() < .4 ? 0xe8d8a0 : 0xffffff }); }
    for (let i = 0; i < 90 * kalite.detay; i++) { const q = uYer(5); if (q) { const o = 3 + ru() * 4; agac.push({ x: q[0], y: q[2] - .3, z: q[1], en: o, yuk: o, don: ru() * 6 }); } }
    kameraIsleri.push(serp(kok, cali, caliG, null, yaprakMal, { boy: 6720, golge: false }));
    for (let i = 0; i < 150 * kalite.detay; i++) { const q = uYer(4); if (!q) continue; const o = 1 + ru() ** 2 * 5; kaya.push({ x: q[0], y: q[2], z: q[1], en: o, yuk: o, don: ru() * 6 }); }
    for (let i = 0; i < 9; i++) { const q = uYer(12); if (q) for (let k = 0; k < 7; k++) { const x = q[0] + (k % 4) * 7 + ru() * 3, z = q[1] + (k >> 2) * 7 + ru() * 3, o = 8 + ru() * 7; if (bos(x, z) && !evde(x, z) && uUzak(x, z) > 130) kavak.push({ x, y: zemin(x, z) - .4, z, en: o, yuk: o, don: ru() * 6 }); } }
    kameraIsleri.push(serp(kok, kavak, kavakY, kavakU, yaprakMal, { boy: 2240, sinir: 400 }), serp(kok, agac, agacY, agacU, yaprakMal, { boy: 2240, sinir: 300 }), serp(kok, kaya, kayaY, null, mal, { boy: 2688, golge: false }));

    await ilerle(.93, 'Balonlar şişiriliyor');
    const halkalar = rotaKur(ROTA, zemin, { pay: 120, enFark: 90, r: 45 });
    const balon = balonKur(kok, zemin, gece, [[GOREME.x, GOREME.z, 1500], [GOREME.x + 600, GOREME.z + 900, 1400], [-3600, 800, 900], [-600, 700, 1500], [1800, 600, 2000], [500, 2600, 2000]], rotaEgrisi(halkalar));

    const p = (ileri) => pistNoktasi(PIST, ileri);
    let t = 0;
    return {
      sinir: SINIR, yerRengi: 0x9a7f5c, ruzgar: { x: 1.2, z: .6 },
      zemin, engel: balon.engel, pistler: [pist], halkalar, balonlar: balon.balonlar, rota: ROTA,
      baslangiclar: [
        { id: 'pist', ad: 'Pist başı', ...p(-PIST.uzunluk / 2 + 60), bas: PIST.bas, hiz: 0 },
        { id: 'goreme', ad: 'Balonların arasında', x: GOREME.x - 1300, y: 1330, z: GOREME.z - 900, bas: 122 },
        { id: 'uchisar', ad: 'Uçhisar üstü', x: UCHISAR.x - 900, y: 1620, z: UCHISAR.z - 700, bas: 127 },
        { id: 'urgup', ad: 'Ürgüp vadileri', x: URGUP.x - 700, y: 1400, z: URGUP.z + 1900, bas: 300 },
      ],
      isik: saat => ({
        gunduz: { azimut: 135, yukseklik: 34, ton: [1.06, .98, .96], gorus: 55000, sisBoyu: 1600, bulut: { ortu: .24, taban: 3000, tavan: 3800 } },
        gunbatimi: { azimut: 284, yukseklik: 6, guc: .55, ton: [1.16, .84, .82], gorus: 42000, sisBoyu: 1700, bulut: { ortu: .36, taban: 3200, tavan: 3900 } },
        gece: { sisBoyu: 1600, gorus: 40000, bulut: { ortu: .16, taban: 3200, tavan: 3900 } },
      })[saat],
      kare(dt, oyun) { t += dt; balon.guncelle(t); const k = oyun.kamera.nesne.position; for (const is of kameraIsleri) is(k); },
    };
  },
};
