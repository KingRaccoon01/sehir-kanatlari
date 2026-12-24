// Kırmızı-beyaz, kayaklı dağ uçağı (Alp Kanatları'ndan uyarlandı). Kayaklar pistte tekerlekle iner.
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, CatmullRomCurve3, Vector3, LatheGeometry, TorusGeometry, CircleGeometry, CylinderGeometry, BoxGeometry, TubeGeometry, Vector2, Quaternion, MathUtils, DoubleSide } from 'three';
import { ekle, boya, malzemeler, tuval, cubuk, govde, profil, mentese, menteseNoktasi, tekerlek, pervane, isiklar, kokpit, gizle } from './_govde.js';
import { DAGCI } from './_parametreler.js';

const KIRMIZI = '#b3101c', BEYAZ = '#e6e2d8', LACIVERT = '#14213d';
const Z0 = -6.3, Z1 = 4.75, Y0 = -.95, Y1 = 1.45; // gövde yan görünüş dokusunun sınırları
const GOZ = { x: 0, y: 1.02, z: 1.6 }; // kanat hücum kenarının önü: görüş açık

function govdeDokusu(anizotropi) {
  const W = 4096, H = 2048, yap = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, r = yap(), p = yap();
  p.fillStyle = 'rgb(0,82,0)'; p.fillRect(0, 0, W, H); // g: pürüz, b: metal
  for (const yan of [0, 1]) {
    // yan=0 sol (+X), yan=1 sağ. Yazı iki tarafta da düz okunsun diye solda x ters çevrilir.
    const X = z => (yan ? (z - Z0) / (Z1 - Z0) : 1 - (z - Z0) / (Z1 - Z0)) * W, Y = y => H / 2 * (yan + 1 - (y - Y0) / (Y1 - Y0));
    const cok = (c, n, ...k) => { c.beginPath(); k.forEach(([z, y]) => c.lineTo(X(z), Y(y))); c.closePath(); c.fillStyle = n; c.fill(); };
    r.save(); r.beginPath(); r.rect(0, yan * H / 2, W, H / 2); r.clip();
    r.fillStyle = BEYAZ; r.fillRect(0, yan * H / 2, W, H / 2);
    const serit = (n, d, e) => { r.beginPath(); r.moveTo(X(Z1), Y(.10 + d)); r.bezierCurveTo(X(2.5), Y(.12 + d), X(1), Y(-.12 + d), X(-1.5), Y(-.05 + d)); r.bezierCurveTo(X(-3.6), Y(.05 + d), X(-4.6), Y(.45 + d), X(-6.3), Y(1.3 + d)); r.lineTo(X(Z0), Y(e)); r.lineTo(X(Z1), Y(e)); r.closePath(); r.fillStyle = n; r.fill(); };
    serit(LACIVERT, .10, -1); serit(BEYAZ, .045, -1); serit(KIRMIZI, 0, -1);
    cok(r, '#17181b', [4.75, .36], [2.1, .62], [1.86, .70], [1.86, 1.5], [4.75, 1.5]); // parlama önleyici burun üstü
    const cam = (...k) => { cok(r, '#0b1319', ...k); r.lineWidth = 9; r.strokeStyle = '#8d9094'; r.stroke(); cok(p, 'rgb(0,10,60)', ...k); };
    cam([1.80, .74], [1.02, 1.5], [.98, 1.5], [.98, .52], [1.5, .55]); cam([.86, .42], [.86, 1.02], [.12, 1.06], [.12, .42]);
    cam([-.12, .50], [-.12, 1.04], [-.92, 1.04], [-.92, .50]); cam([-1.12, .52], [-1.12, 1.02], [-1.8, 1.0], [-1.8, .52]); cam([-2.0, .56], [-2.0, .98], [-2.5, .88], [-2.5, .58]);
    r.strokeStyle = 'rgba(20,20,25,.42)'; r.lineWidth = 3;
    const ciz = (...k) => { r.beginPath(); k.forEach(([z, y]) => r.lineTo(X(z), Y(y))); r.stroke(); };
    for (const z of [4.3, 3.3, 2.05, -.02, -2.75, -3.7, -4.7, -5.5]) { ciz([z, -1], [z, 1.5]); r.fillStyle = 'rgba(30,30,35,.35)'; for (let y = -.9; y < 1.4; y += .055) { r.fillRect(X(z) + 9, Y(y), 4, 4); r.fillRect(X(z) - 12, Y(y), 4, 4); } }
    ciz([.96, -.45], [.96, 1.15], [.05, 1.15], [.05, -.45], [.96, -.45]); ciz([-.3, -.42], [-.3, 1.12], [-1.95, 1.12], [-1.95, -.42], [-.3, -.42]); ciz([4.3, .02], [2.05, .02]);
    r.fillStyle = '#3a3a3e'; r.fillRect(X(.2) - 12, Y(.2), 24, 9); r.fillRect(X(-1.8) - 12, Y(.2), 24, 9);
    for (let k = 0; k < 6; k++) cok(r, '#141414', [3.05 - k * .13, -.12], [2.98 - k * .13, -.12], [3.02 - k * .13, -.40], [3.09 - k * .13, -.40]); // solungaçlar
    const is = r.createLinearGradient(X(3), 0, X(-.8), 0); is.addColorStop(0, 'rgba(15,12,10,.6)'); is.addColorStop(1, 'rgba(15,12,10,0)'); cok(r, is, [3, -.28], [3, -.44], [-.8, -.72], [-.8, -.38]);
    r.fillStyle = LACIVERT; r.font = `italic 900 ${H * .078}px "Arial Black", Arial, sans-serif`; r.textAlign = 'center'; r.textBaseline = 'middle'; r.fillText('HB-RKN', X(-3.62), Y(.47));
    r.fillStyle = BEYAZ; r.font = `600 ${H * .032}px Arial, sans-serif`; r.fillText('ALP KANATLARI', X(-.95), Y(-.24));
    r.restore();
  }
  const t = new CanvasTexture(r.canvas); t.colorSpace = SRGBColorSpace; const q = new CanvasTexture(p.canvas); t.anisotropy = q.anisotropy = anizotropi; return [t, q];
}
const kanatDokusu = () => tuval(2048, 512, r => { // u: açıklık (0 kök, 1 uç), v: veter (0 hücum kenarı)
  r.fillStyle = BEYAZ; r.fillRect(0, 0, 2048, 512);
  r.fillStyle = KIRMIZI; r.beginPath(); r.moveTo(1500, 0); r.lineTo(2048, 0); r.lineTo(2048, 512); r.lineTo(1640, 512); r.fill(); r.fillStyle = LACIVERT; r.beginPath(); r.moveTo(1455, 0); r.lineTo(1480, 0); r.lineTo(1620, 512); r.lineTo(1595, 512); r.fill();
  const g = r.createLinearGradient(0, 0, 0, 40); g.addColorStop(0, 'rgba(60,62,68,.85)'); g.addColorStop(1, 'rgba(60,62,68,.0)'); r.fillStyle = g; r.fillRect(0, 0, 2048, 40);
  r.strokeStyle = 'rgba(20,20,25,.35)'; r.lineWidth = 2; for (let x = 60; x < 2048; x += 165) { r.beginPath(); r.moveTo(x, 0); r.lineTo(x, 512); r.stroke(); r.fillStyle = 'rgba(30,30,35,.3)'; for (let y = 8; y < 512; y += 14) r.fillRect(x + 6, y, 3, 3); }
  for (const y of [130, 330]) { r.beginPath(); r.moveTo(0, y); r.lineTo(2048, y); r.stroke(); }
});

function kur({ anizotropi }) {
  const kok = new Group(), M = malzemeler(), [harita, puruz] = govdeDokusu(anizotropi);
  const gm = boya({ map: harita, roughnessMap: puruz, metalnessMap: puruz, roughness: 1, metalness: 1 }), kb = boya({ map: kanatDokusu() }), krm = boya({ color: KIRMIZI }), byz = boya({ color: BEYAZ });
  ekle(govde([[4.62, .27, .29, 0, 2], [4.5, .37, .39, 0, 2], [4.1, .45, .48, -.02, 2.1], [3.2, .52, .58, -.03, 2.4], [2.3, .57, .66, -.02, 2.8], [1.86, .60, .72, 0, 3], [1.45, .635, .89, .15, 3.3], [1.0, .66, 1.02, .26, 3.7], [0, .68, 1.04, .27, 4], [-1.6, .66, .99, .28, 4], [-2.6, .54, .82, .34, 3.4], [-3.6, .38, .60, .42, 2.8], [-4.8, .23, .42, .50, 2.3], [-5.8, .12, .29, .55, 2], [-6.25, .05, .20, .57, 2]], [Z0, Z1, Y0, Y1], 0, 110, 40), gm, kok);

  // kanatlar: flap ve kanatçıklar menteşeli
  const DIH = .022, HZ = 1.45, VET = 1.9, kes = (s, x0, x1, uc) => { const k = []; for (let i = 0; i <= 8; i++) { const x = MathUtils.lerp(x0, x1, i / 8); k.push([s * x, 1.18 + x * DIH, HZ, VET, 1]); } if (uc) for (const [d, v, t] of [[.10, .97, .92], [.19, .88, .72], [.25, .74, .42], [.27, .6, .1]]) k.push([s * (x1 + d), 1.18 + (x1 + d) * DIH, HZ - VET * (1 - v) * .55, VET * v, t]); return k; };
  const flaplar = [], kanatciklar = [], irtifa = [], tekerler = [];
  for (const s of [1, -1]) {
    ekle(profil(kes(s, 0, 7.75, true), 0, .745, .15, .035), kb, kok);
    for (const [x0, x1, liste] of [[.7, 4.3, flaplar], [4.36, 7.72, kanatciklar]]) {
      const k = kes(s, x0, x1); liste.push([mentese(profil(k, .755, 1, .15, .035), menteseNoktasi(k[0], .76), menteseNoktasi(k.at(-1), .76), kb, kok), s]);
    }
    // dikme (kanattan gövdeye)
    const dm = ekle(profil([[0, 0, .13, .26, 1], [4.0, 0, .13, .26, 1]], 0, 1, .32, 0), byz, kok), A = new Vector3(s * .6, -.5, .72), B = new Vector3(s * 3.95, 1.17, .72);
    dm.scale.x = A.distanceTo(B) / 4; dm.position.copy(A); dm.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), B.sub(A).normalize()); if (s < 0) dm.quaternion.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI));
    // ana iniş takımı: tekerlek + yanında yerden hafif yukarıda kayak
    const takim = new Group(); takim.position.z = -.15; kok.add(takim);
    cubuk([s * .5, -.62, 1.55], [s * 1.42, -1.62, 1.62], .055, M.metal, takim); cubuk([s * .5, -.66, .55], [s * 1.42, -1.62, 1.55], .045, M.metal, takim); cubuk([s * .62, -.2, 1.5], [s * 1.36, -1.5, 1.6], .04, M.metal, takim);
    tekerler.push(tekerlek(.375, .125, M, takim, s * 1.52, -1.66, 1.6));
    const kayak = new Group(); kayak.position.set(s * 1.72, -1.66, 1.6); kayak.rotation.x = .127; takim.add(kayak); // yerdeki burun açısında yere paralel
    const yol = new CatmullRomCurve3([[.05, 2.98], [-.14, 2.8], [-.26, 2.5], [-.28, 1.6], [-.28, .5], [-.22, .28]].map(([y, z]) => new Vector3(0, y, z))), kg = new BufferGeometry(), kp = [], ki = [];
    for (let i = 0; i <= 30; i++) { const q = yol.getPoint(i / 30), w = i < 5 ? .06 + i * .016 : .14; for (const [a, b] of [[-w, 0], [w, 0], [w, .04], [-w, .04]]) kp.push(q.x + a, q.y + b, q.z); if (i < 30) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; ki.push(a, a + 4, b, b, a + 4, b + 4); } }
    kg.setAttribute('position', new BufferAttribute(new Float32Array(kp), 3)); kg.setIndex(ki); const kn = kg.toNonIndexed(); kn.computeVertexNormals(); ekle(kn.translate(0, -.04, -1.6), krm, kayak);
    cubuk([0, -.29, .75], [0, 0, 0], .025, M.metal, kayak); cubuk([0, -.31, -.8], [0, 0, 0], .025, M.metal, kayak); cubuk([-.2 * s, 0, 0], [0, 0, 0], .03, M.metal, kayak);
    // egzoz
    ekle(new TubeGeometry(new CatmullRomCurve3([new Vector3(s * .42, -.22, 3.35), new Vector3(s * .60, -.26, 3.25), new Vector3(s * .68, -.32, 3.0), new Vector3(s * .70, -.36, 2.72)]), 20, .085, 14, false), new MeshStandardMaterial({ color: 0x6d5a4c, metalness: 1, roughness: .42, side: DoubleSide }), kok);
    // yatay kuyruk + irtifa dümeni
    const kk = uc => [[s * .1, .66, -4.75, 1.3, 1], [s * 2.6, .66, -4.95, 1.05, 1], ...(uc ? [[s * 2.78, .66, -5.03, .9, .7], [s * 2.86, .66, -5.12, .7, .15]] : [])];
    ekle(profil(kk(true), 0, .58, .11, 0), byz, kok); const k = kk(false); irtifa.push(mentese(profil(k, .6, 1, .11, 0), menteseNoktasi(k[0], .6), menteseNoktasi(k[1], .6), krm, kok));
    cubuk([s * .12, .32, -5.2], [s * 1.5, .64, -5.25], .025, M.metal, kok, .6);
  }
  // dikey kuyruk + istikamet dümeni
  const dikey = (a, b) => profil([[0, 0, -4.35, 2.0, 1], [1.5, 0, -5.05, 1.35, 1], [1.72, 0, -5.2, 1.15, .8], [1.8, 0, -5.4, .85, .2]], a, b, .10, 0).rotateZ(Math.PI / 2).translate(0, .62, 0);
  ekle(dikey(0, .6), krm, kok); const dumen = mentese(dikey(.615, 1), [0, .62, -5.55], [0, 2.3, -5.9], byz, kok);
  for (const s of [1, -1]) for (const [w, h] of [[.5, .15], [.15, .5]]) ekle(new BoxGeometry(.04, h, w), byz, kok, s * .076, 1.45, -5.3); // beyaz artı: dış yüzü kuyruğun en kalın yerinin (9 cm) üstünde
  // burun, hava alığı, pitot, anten, tavan farı yuvası
  ekle(new TorusGeometry(.2, .05, 12, 32).scale(1, .55, 1), M.metal, kok, 0, -.42, 4.3); ekle(new CircleGeometry(.2, 24).scale(1, .55, 1), M.koyu, kok, 0, -.42, 4.3);
  const boru = (r, m, ...n) => ekle(new TubeGeometry(new CatmullRomCurve3(n.map(k => new Vector3(...k))), 24, r, 8), m, kok);
  boru(.016, M.metal, [-5.6, 1.25, 1.4], [-5.6, 1.18, 1.75], [-5.6, 1.18, 2.15]); boru(.006, M.koyu, [0, 2.3, -5.3], [0, 1.75, -2.5], [0, 1.5, .2]); boru(.018, M.koyu, [0, 1.36, -1.2], [0, 1.6, -1.28], [0, 1.78, -1.36]);
  // kuyruk tekeri (yönlendirmeli)
  boru(.045, M.metal, [0, .3, -5.45], [0, -.4, -5.62], [0, -.78, -5.88]);
  const kuyrukTeker = new Group(); kuyrukTeker.position.set(0, -.945, -5.88); kok.add(kuyrukTeker); tekerler.push(tekerlek(.155, .055, M, kuyrukTeker, 0, 0, 0)); cubuk([0, .2, 0], [0, 0, 0], .03, M.metal, kuyrukTeker);

  const pal = pervane(kok, 0, 0, 4.86, 1.32, 2, 0xd9dbe0, M);
  const isik = isiklar(kok, { sol: [8.05, 1.36, 1.0], sag: [-8.05, 1.36, 1.0], cakar: [[0, 2.45, -5.7]], tepe: [0, 1.36, -.4], inis: [[2.6, 1.22, 1.46], [-2.6, 1.22, 1.46]] });
  const panel = kokpit(kok, GOZ, { enCok: 260 });
  return {
    kok,
    guncelle(dt, u, { kokpitte, gece }) {
      const k = u.kumanda;
      for (const [f] of flaplar) f(-u.flap * .65);
      for (const [f, s] of kanatciklar) f(-s * k.yatis * .38);
      for (const f of irtifa) f(k.yunus * .42);
      dumen(k.sapma * .42); kuyrukTeker.rotation.y = k.sapma * .4;
      if (u.yerde) for (const t of tekerler) t.userData.don(u.yerHizi, dt);
      pal(u.devir, dt, !u.kaza); isik(dt, u, gece); panel(u, kokpitte, gece); gizle([gm], kokpitte);
    },
  };
}
export default { id: 'dagci', ad: 'Alp Dağcısı', sira: 10, aciklama: 'Kayaklı dağ uçağı. Yavaş, çevik, kısacık mesafede kalkar.', param: DAGCI, kokpit: GOZ, takipMesafe: 19, kur };
