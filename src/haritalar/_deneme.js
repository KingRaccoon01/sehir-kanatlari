// Deneme adası: çekirdeği tek başına uçurup sınamak ve harita sözleşmesine örnek olmak için.
import { Mesh, PlaneGeometry, MeshStandardMaterial, InstancedMesh, BoxGeometry, ConeGeometry, CylinderGeometry, Matrix4, Quaternion, Vector3, Color, CanvasTexture, RepeatWrapping, MathUtils } from 'three';
import { YukseklikIzgarasi } from '../cekirdek/arazi.js';
import { suMalzemesi } from '../cekirdek/su.js';
import { pistGorunumu } from '../cekirdek/pist.js';

const PIST = { id: 'ana', ad: 'Deneme Pisti', x: -300, z: 900, y: 14, bas: 70, uzunluk: 1600, genislik: 42 };
const R = MathUtils.seededRandom, ys = MathUtils.smoothstep, lerp = MathUtils.lerp;
const rast = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ys(x - i, 0, 1), v = ys(z - j, 0, 1); return lerp(lerp(rast(i, j), rast(i + 1, j), u), lerp(rast(i, j + 1), rast(i + 1, j + 1), u), v); };
const fbm = (x, z) => gur(x, z) * .5 + gur(x * 2.1, z * 2.1) * .25 + gur(x * 4.3, z * 4.3) * .13 + gur(x * 8.9, z * 8.9) * .07;
const pistAci = PIST.bas * Math.PI / 180;
function pistUzakligi(x, z) { const dx = x - PIST.x, dz = z - PIST.z, a = Math.abs(dx * Math.sin(pistAci) - dz * Math.cos(pistAci)) - PIST.uzunluk / 2, b = Math.abs(dx * Math.cos(pistAci) + dz * Math.sin(pistAci)) - PIST.genislik / 2; return Math.hypot(Math.max(a, 0), Math.max(b, 0)); }
function yukseklik(x, z) {
  const u = Math.hypot(x, z * 1.15) + (fbm(x / 1500 + 9, z / 1500) - .5) * 2600, kara = 1 - ys(u, 3300, 4700); let h = lerp(-25, 14 + fbm(x / 900, z / 900) * 60, kara);
  const dag = Math.exp(-(((x - 900) / 1300) ** 2 + ((z + 2000) / 1000) ** 2)); h += dag * kara * (250 + 900 * Math.pow(1 - Math.abs(fbm(x / 1100 + 3, z / 1100 + 7) * 2 - .95), 2)); h = lerp(h, 16, .85 * ys(1 - Math.hypot(x - 1900, z - 1300) / 1000, 0, .4));
  return lerp(PIST.y, h, ys(pistUzakligi(x, z), 90, 500));
}

export default {
  id: 'deneme', ad: 'Deneme Adası', sira: 90, aciklama: 'Çekirdeği sınamak için küçük bir ada.',
  async kur({ kok, carpisma, gece, kalite, ilerle, anizotropi }) {
    await ilerle(.1, 'Arazi yükseltiliyor'); const arazi = YukseklikIzgarasi.uret(301, 12000, yukseklik), h = arazi.yukseklik;
    const cimen = new Color(0x4d6330), kuru = new Color(0x7c7646), kaya = new Color(0x6e6861), kum = new Color(0xb9a678), kar = new Color(0xe9edf2);
    kok.add(arazi.agYap(new MeshStandardMaterial({ vertexColors: true, roughness: .95 }), (x, z, y, ny, c) => { c.copy(cimen).lerp(kuru, fbm(x / 260, z / 260)); c.lerp(kum, 1 - ys(y, 2, 8)); c.lerp(kaya, 1 - ys(ny, .72, .88)); c.lerp(kar, ys(y + fbm(x / 200, z / 200) * 120, 640, 760) * ys(ny, .6, .8)); }));
    const deniz = new Mesh(new PlaneGeometry(120000, 120000).rotateX(-Math.PI / 2), suMalzemesi({ dalgaBoyu: 1.3 })); kok.add(deniz); kok.add(pistGorunumu(PIST, gece, anizotropi));

    await ilerle(.5, 'Kasaba kuruluyor'); const m = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0), v = new Vector3(), o = new Vector3(), renk = new Color();
    const c = document.createElement('canvas'); c.width = c.height = 64; const r = c.getContext('2d'); r.fillStyle = '#000'; r.fillRect(0, 0, 64, 64); for (let i = 0; i < 16; i++) { r.fillStyle = R(i + 5) > .45 ? '#ffc36b' : '#1a1712'; r.fillRect((i % 4) * 16 + 4, Math.floor(i / 4) * 16 + 4, 8, 9); }
    const pencere = new CanvasTexture(c); pencere.wrapS = pencere.wrapT = RepeatWrapping; pencere.repeat.set(3, 5); pencere.anisotropy = anizotropi;
    const binalar = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, .5, 0), new MeshStandardMaterial({ roughness: .8, emissive: gece ? 0xffffff : 0, emissiveMap: pencere, emissiveIntensity: 1.1 }), 170); let n = 0;
    for (let i = 0; i < 170; i++) { const x = 1500 + (i % 13) * 66, z = 850 + Math.floor(i / 13) * 70, en = 22 + R(i) * 18, boy = 22 + R(i + 400) * 18, yuk = 10 + R(i + 800) ** 3 * 95, d = R(i + 90) * .3, y = h(x, z) - 2; binalar.setMatrixAt(n, m.compose(v.set(x, y, z), q.setFromAxisAngle(Y, d), o.set(en, yuk, boy))); binalar.setColorAt(n++, renk.setHSL(.08, .12 + R(i + 7) * .15, .5 + R(i + 60) * .25)); carpisma.kutu(x, z, en, boy, d, y, y + yuk, 'Bina'); }
    binalar.castShadow = binalar.receiveShadow = true; kok.add(binalar);
    const ky = h(1150, 700), kule = new Mesh(new CylinderGeometry(4, 9, 130, 24), new MeshStandardMaterial({ color: 0xd8d2c6, roughness: .6 })); kule.position.set(1150, ky + 65, 700); kule.castShadow = kule.receiveShadow = true; kok.add(kule); carpisma.koni(1150, 700, 9, 4, ky, ky + 130, 'Deneme Kulesi');

    await ilerle(.8, 'Ağaçlar dikiliyor'); const adet = Math.round(9000 * kalite.detay), agac = new InstancedMesh(new ConeGeometry(2.6, 9, 7).translate(0, 4.5, 0), new MeshStandardMaterial({ color: 0x3a5230, roughness: .95 }), adet); n = 0;
    for (let i = 0; n < adet && i < adet * 6; i++) { const x = (R(i * 3) - .5) * 9000, z = (R(i * 3 + 1) - .5) * 9000, y = h(x, z); if (y < 9 || y > 420 || pistUzakligi(x, z) < 110 || fbm(x / 500 + 30, z / 500) < .48 || (x > 1420 && x < 2400 && z > 780 && z < 1900)) continue; const s = .7 + R(i + 5) * .9; agac.setMatrixAt(n++, m.compose(v.set(x, y - .3, z), q.identity(), o.set(s, s * (1 + R(i + 9) * .5), s))); }
    agac.count = n; agac.castShadow = true; kok.add(agac); kok.traverse(k => { if (k.isInstancedMesh) k.computeBoundingSphere(); });

    return {
      sinir: 7000, yerRengi: 0x3c4a3c, ruzgar: { x: 2.5, z: 1 },
      zemin: (x, z) => Math.max(0, h(x, z)), su: (x, z) => h(x, z) < 0,
      pistler: [PIST],
      baslangiclar: [
        { id: 'pist', ad: 'Pist başı', x: PIST.x - Math.sin(pistAci) * 740, z: PIST.z + Math.cos(pistAci) * 740, bas: PIST.bas, hiz: 0 },
        { id: 'hava', ad: 'Ada üstü', x: -2600, y: 420, z: 2200, bas: 60 },
        { id: 'yaklasma', ad: 'Son yaklaşma', x: PIST.x - Math.sin(pistAci) * 3000, y: 150, z: PIST.z + Math.cos(pistAci) * 3000, bas: PIST.bas },
      ],
      halkalar: [[-300, 160, 200, 40], [700, 220, -400, 60], [1700, 260, -300, 120], [2300, 180, 700, 170], [2000, 150, 1700, 235], [900, 140, 2200, 280], [-500, 170, 1900, 300]].map(([x, y, z, bas]) => ({ x, y, z, bas, r: 28 })),
    };
  },
};
