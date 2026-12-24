// Özgün tasarım çift kuyruklu jet: saydam kanopi, yan hava alıkları, toplanır takım, egzoz alevi, kanat ucu izi.
import { Group, Mesh, SphereGeometry, TorusGeometry, BoxGeometry, CylinderGeometry, CircleGeometry, LatheGeometry, ConeGeometry, BufferGeometry, BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, TubeGeometry, CatmullRomCurve3, PlaneGeometry, Vector2, Vector3, AdditiveBlending, DoubleSide, MathUtils } from 'three';
import { ekle, boya, malzemeler, camMalzemesi, tuval, cubuk, govde, profil, mentese, menteseNoktasi, tekerlek, isiklar, kokpit, gizle } from './_govde.js';
import { SIMSEK } from './_parametreler.js';

const GRAFIT = '#2b3644', GUMUS = '#c9ced6', TURUNCU = '#ff6a13', SINIR = [-5.6, 6.9, -.8, .9], GOZ = { x: 0, y: 1.05, z: 2.75 };

const govdeDokusu = () => tuval(2048, 1024, (c, W, H) => {
  for (const yan of [0, 1]) {
    const [z0, z1, y0, y1] = SINIR, X = z => (yan ? (z - z0) / (z1 - z0) : 1 - (z - z0) / (z1 - z0)) * W, Y = y => H / 2 * (yan + 1 - (y - y0) / (y1 - y0));
    const cok = (renk, ...k) => { c.beginPath(); k.forEach(([z, y]) => c.lineTo(X(z), Y(y))); c.closePath(); c.fillStyle = renk; c.fill(); };
    c.save(); c.beginPath(); c.rect(0, yan * H / 2, W, H / 2); c.clip(); c.fillStyle = GRAFIT; c.fillRect(0, yan * H / 2, W, H / 2);
    cok(GUMUS, [7, -.04], [3, -.12], [-5.6, -.1], [-5.6, -1], [7, -1]); // açık renk alt yüz
    cok(TURUNCU, [6.2, -.02], [3, -.07], [-5.6, -.05], [-5.6, -.12], [3, -.15]);
    cok('#141a22', [6.9, .9], [5.7, .9], [5.5, -.1], [6.9, -.1]); // radom
    cok('#10131a', [4.55, .45], [4.1, .9], [1.3, .9], [1.0, .5]); // kanopi altı
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; for (const z of [5.5, 4.6, 1.0, -.6, -2.2, -3.9, -4.9]) { c.beginPath(); c.moveTo(X(z), Y(-1)); c.lineTo(X(z), Y(1)); c.stroke(); }
    for (const y of [-.3, .28]) { c.beginPath(); c.moveTo(X(5.5), Y(y)); c.lineTo(X(-5.6), Y(y)); c.stroke(); }
    c.fillStyle = GUMUS; c.font = 'italic 900 52px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ŞİMŞEK 07', X(3.3), Y(.2)); // kokpit altı: hava alığının önünde, kesintisiz yüzey
    c.restore();
  }
});
const kanatDokusu = () => tuval(1024, 512, c => {
  c.fillStyle = GRAFIT; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#3d4a5b'; c.beginPath(); c.moveTo(300, 0); c.lineTo(760, 0); c.lineTo(520, 512); c.lineTo(200, 512); c.fill();
  c.fillStyle = GUMUS; c.fillRect(0, 0, 1024, 26); c.fillStyle = TURUNCU; c.fillRect(890, 0, 60, 512);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; for (let x = 170; x < 1024; x += 150) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 40, 512); c.stroke(); } c.beginPath(); c.moveTo(0, 190); c.lineTo(1024, 230); c.stroke();
});

function alev(kok) { // egzoz alevi: eklemeli koni, elmas düğümler; boy gaza bağlı
  const m = new ShaderMaterial({ uniforms: { uGuc: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying float vB; varying vec3 vN, vG; void main(){ vB = -position.z; vec4 p = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vG = -p.xyz; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'uniform float uGuc, uT; varying float vB; varying vec3 vN, vG; void main(){ float merkez = pow(abs(dot(normalize(vN), normalize(vG))), 1.5); float elmas = 1. + .9*pow(.5+.5*cos(vB*19. - 0.6), 6.); float titrek = 1. + .12*sin(uT*61. + vB*23.) + .08*sin(uT*37.); vec3 r = mix(vec3(.55,.7,1.6), vec3(1.6,.5,.12), smoothstep(0.,.75,vB)); gl_FragColor = vec4(r*uGuc*uGuc*1.7*elmas*titrek, merkez*(1.-smoothstep(.15,1.,vB))); }' });
  const g = new ConeGeometry(.36, 1, 24, 24, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), k = new Mesh(g, m); k.position.z = -5.75; k.renderOrder = 4; kok.add(k);
  const kor = ekle(new CircleGeometry(.36, 32).rotateY(Math.PI), new MeshBasicMaterial({ color: 0 }), kok, 0, .04, -5.45); kor.castShadow = false; k.position.y = .04;
  return (dt, devir) => { m.uniforms.uT.value += dt; m.uniforms.uGuc.value = devir; k.visible = devir > .08; k.scale.set(.75 + .25 * devir, .75 + .25 * devir, .6 + 4.2 * devir * devir); kor.material.color.setRGB(1, .36, .08).multiplyScalar(.15 + 7 * devir * devir); };
}
/** Kanat ucu buhar izi: dünya konumlarının geçmişi, her karede gövde eksenine çevrilir. */
function iz(kok, uc) {
  const N = 40, gecmis = [], P = new Float32Array(N * 6), R = new Float32Array(N * 8), I = [], g = new BufferGeometry(), p = new Vector3();
  for (let i = 0; i < N - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('color', new BufferAttribute(R, 4)); g.setIndex(I);
  const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide })); m.frustumCulled = false; m.renderOrder = 3; kok.add(m);
  return (dt, ucus, gece) => {
    const guc = MathUtils.clamp(Math.max((Math.abs(ucus.g) - 1.7) / 2.5, (ucus.hiz - 180) / 200), 0, .45) * (ucus.yerde ? 0 : 1);
    kok.updateMatrixWorld();
    if (dt > 0) { gecmis.unshift({ p: uc.clone().applyMatrix4(kok.matrixWorld), guc }); if (gecmis.length > N) gecmis.pop(); if (gecmis[1] && gecmis[1].p.distanceTo(gecmis[0].p) > 60) gecmis.length = 1; } // ışınlanınca sıfırla
    m.visible = gecmis.some(n => n.guc > .01); if (!m.visible) return;
    const parlak = gece > .5 ? .1 : .9;
    for (let i = 0; i < N; i++) { const n = gecmis[Math.min(i, gecmis.length - 1)]; p.copy(n.p); kok.worldToLocal(p); const en = .04 + i * .007, a = n.guc * (1 - i / (N - 1)); P.set([p.x, p.y - en, p.z, p.x, p.y + en, p.z], i * 6); R.set([parlak, parlak, parlak * 1.05, a, parlak, parlak, parlak * 1.05, a], i * 8); }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  };
}

function kur() {
  const kok = new Group(), M = malzemeler(), gm = boya({ map: govdeDokusu(), roughness: .3, metalness: .35 }), kb = boya({ map: kanatDokusu(), roughness: .32, metalness: .35 }), grf = boya({ color: GRAFIT, roughness: .32, metalness: .35 }), trn = boya({ color: TURUNCU }), cam = camMalzemesi(0x8a6a30, .26);
  const titanyum = new MeshStandardMaterial({ color: 0x77706a, metalness: 1, roughness: .34, side: DoubleSide });
  const govdeAgi = govde([[6.85, .02, .02, -.02, 2], [6.3, .18, .16, -.01, 2], [5.4, .38, .33, .02, 2], [4.4, .55, .48, .05, 2.2], [3.0, .66, .60, .08, 2.4], [1.6, .80, .64, .05, 2.8], [0, .98, .64, 0, 3.2], [-2, .94, .60, .01, 3], [-3.8, .76, .54, .03, 2.6], [-5.2, .54, .49, .04, 2], [-5.55, .47, .45, .04, 2]], SINIR, 0, 130, 44, { arka: 1.7, on: 3.95, en: z => .37 * (1 - .3 * MathUtils.clamp((z - 2.8) / 1.15, -1, 1) ** 2) });
  ekle(govdeAgi, gm, kok);
  // yan hava alıkları: kanal, parlak dudak, karanlık ağız
  for (const s of [1, -1]) {
    const kanal = govde([[2.05, .30, .34, -.08, 3.4], [1.0, .38, .40, -.1, 3.6], [-1, .36, .38, -.08, 3], [-3, .18, .24, -.02, 2.4], [-4, .04, .08, 0, 2]], SINIR, s * .82, 60, 28), K = kanal.attributes.position;
    for (let i = 0; i < K.count; i++) K.setX(i, K.getX(i) - s * .3 * (Math.max(0, -1 - K.getZ(i)) / 3) ** 2); // arkası gövdenin içine kaynar
    ekle(kanal, gm, kok);
    ekle(new TorusGeometry(1, .09, 10, 4).rotateZ(Math.PI / 4).scale(.37, .42, .3), new MeshStandardMaterial({ color: 0xc8ccd2, metalness: 1, roughness: .18 }), kok, s * .82, -.08, 2.06);
    ekle(new BoxGeometry(.5, .56, .02), M.koyu, kok, s * .82, -.08, 2.055);
  }
  // kokpit: gövdeye oyulmuş tekne, koltuk, pilot, gösterge paneli; üstünde saydam kanopi ve çerçeve yayları
  const ic = new Group(), TABAN = -.1, kenar = govdeAgi.userData.kenar, tekneMalzemesi = new MeshStandardMaterial({ color: 0x59626c, roughness: .85, side: DoubleSide }); kok.add(ic);
  const tekne = new BufferGeometry(), alt = p => new Vector3(p.x * .9, TABAN, 2.8 + (p.z - 2.8) * .95), ucgen = kenar.flatMap((p, i) => { const r = kenar[(i + 1) % kenar.length]; return [p, alt(p), r, r, alt(p), alt(r), alt(p), new Vector3(0, TABAN, 2.8), alt(r)]; });
  tekne.setFromPoints(ucgen); tekne.computeVertexNormals(); ekle(tekne, tekneMalzemesi, ic);
  ekle(new TubeGeometry(new CatmullRomCurve3(kenar, true, 'centripetal'), 160, .022, 8, true), grf, ic);
  const kumas = new MeshStandardMaterial({ color: 0x4a5340, roughness: .85 }), kask = boya({ color: 0xe8e6e0 }), kutu = (en, boy, der, x, y, z, m = M.koyu, egim = 0) => { ekle(new BoxGeometry(en, boy, der), m, ic, x, y, z).rotation.x = egim; };
  kutu(.42, .98, .1, 0, .45, 1.98, M.koyu, -.12); kutu(.26, .2, .1, 0, 1.0, 1.95, M.deri, -.12); kutu(.42, .12, .5, 0, .06, 2.3); // koltuk
  for (const s of [1, -1]) {
    kutu(.1, .3, 1.35, s * .27, .1, 2.75); // yan konsol
    cubuk([s * .2, .72, 2.22], [s * .24, .48, 2.42], .06, kumas, ic); cubuk([s * .24, .48, 2.42], [s * .1, .42, 2.72], .05, kumas, ic); // kol
    cubuk([s * .1, .18, 2.3], [s * .13, .26, 2.8], .085, kumas, ic); cubuk([s * .13, .26, 2.8], [s * .12, -.04, 3.15], .065, kumas, ic); // bacak
  }
  ekle(new SphereGeometry(1, 24, 16).scale(.21, .34, .16), kumas, ic, 0, .5, 2.2); ekle(new SphereGeometry(.17, 24, 16), kask, ic, 0, .98, 2.28); ekle(new SphereGeometry(.172, 24, 12, 0, Math.PI, Math.PI * .3, Math.PI * .3), new MeshStandardMaterial({ color: 0x20180a, metalness: 1, roughness: .1 }), ic, 0, .98, 2.29);
  cubuk([0, -.05, 2.78], [0, .42, 2.72], .018, M.koyu, ic); // lövye
  kutu(.5, .42, .3, 0, .42, 3.5); kutu(.54, .04, .5, 0, .67, 3.48, M.koyu, .1); // panel ve parlama siperi
  for (const x of [-.15, 0, .15]) ekle(new PlaneGeometry(.12, .15).rotateY(Math.PI), new MeshStandardMaterial({ color: 0x05080a, emissive: x ? 0x1f8f70 : 0x2b6fb8, emissiveIntensity: .5, roughness: .3 }), ic, x, .5, 3.345).castShadow = false;
  const kanopi = ekle(new SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * .6).scale(.5, .72, 1.75), cam, kok, 0, .58, 2.75); kanopi.renderOrder = 2;
  const yaylar = new Group(); kok.add(yaylar); for (const [z, o] of [[3.65, .85], [1.9, .87]]) ekle(new TorusGeometry(1, .03, 8, 40, Math.PI).scale(.5 * o, .73 * o, .4), grf, yaylar, 0, .58, z);
  // kanatlar: ok açılı, flap ve kanatçık
  const kes = (s, x0, x1) => [x0, x1].map(x => { const t = (Math.abs(x) - .9) / 4.1; return [s * x, -.1, 1.5 - 2.6 * t, 3.7 - 2.5 * t, 1]; });
  const flaplar = [], kanatciklar = [], irtifa = [], dumenler = [];
  for (const s of [1, -1]) {
    ekle(profil(kes(s, .8, 5), 0, .735, .065, .012, 5), kb, kok);
    for (const [x0, x1, liste] of [[1.25, 3.0, flaplar], [3.06, 4.95, kanatciklar]]) { const k = kes(s, x0, x1); liste.push([mentese(profil(k, .745, 1, .065, .012, 5), menteseNoktasi(k[0], .75), menteseNoktasi(k[1], .75), kb, kok), s]); }
    ekle(new CylinderGeometry(.07, .07, 1.35, 12).rotateX(Math.PI / 2), trn, kok, s * 5.02, -.1, -1.65); ekle(new ConeGeometry(.07, .3, 12).rotateX(Math.PI / 2), M.metal, kok, s * 5.02, -.1, -.82);
    // burun uzantısı (strake)
    ekle(profil([[s * .5, .0, 3.6, .2, 1], [s * 1.15, -.08, 1.55, 1.6, 1]], 0, 1, .05, 0, 5), kb, kok);
    // tam hareketli yatay kuyruk
    const k = [[s * .72, -.02, -3.5, 1.75, 1], [s * 2.85, -.02, -5.05, .7, 1]]; irtifa.push([mentese(profil(k, 0, 1, .055, 0, 5), menteseNoktasi(k[0], .45), menteseNoktasi(k[1], .45), kb, kok), s]);
    // dışa yatık çift dikey kuyruk
    const kuyruk = new Group(); kuyruk.position.set(s * .68, .38, 0); kuyruk.rotation.z = -s * .36; kok.add(kuyruk);
    const d = (a, b) => profil([[0, 0, -2.7, 2.2, 1], [2.05, 0, -4.55, .85, 1]], a, b, .06, 0, 5).rotateZ(Math.PI / 2);
    ekle(d(0, .66), grf, kuyruk); dumenler.push(mentese(d(.675, 1), [0, 0, -2.7 - .67 * 2.2], [0, 2.05, -4.55 - .67 * .85], trn, kuyruk));
  }
  // lüle ve pitot
  ekle(new LatheGeometry([[.47, 0], [.45, -.2], [.39, -.45], [.35, -.45], [.37, 0]].map(([r, y]) => new Vector2(r, y)), 36).rotateX(Math.PI / 2), titanyum, kok, 0, .04, -5.5);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cubuk([Math.cos(a) * .475, .04 + Math.sin(a) * .475, -5.5], [Math.cos(a) * .395, .04 + Math.sin(a) * .395, -5.95], .012, M.koyu, kok); }
  cubuk([0, -.02, 6.8], [0, -.02, 7.4], .012, M.metal, kok);
  // iniş takımı: bacak menteşe etrafında döner, kapaklar açılır
  const bacaklar = [], kapaklar = [], tekerler = [];
  const bacak = (x, y, z, R, eksen, aci) => {
    const g = new Group(); g.position.set(x, y, z); kok.add(g); const boy = y - (-1.6 + R);
    cubuk([0, 0, 0], [0, -boy, 0], .065, M.metal, g); cubuk([0, -boy * .25, -.35], [0, -boy * .7, 0], .03, M.metal, g);
    tekerler.push(tekerlek(R, R * .34, M, g, 0, -boy, 0)); bacaklar.push([g, eksen, aci]); return g;
  };
  for (const s of [1, -1]) {
    bacak(s * 1.45, -.35, -.7, .33, 'z', -s * 1.55);
    const kapak = new Group(); kapak.position.set(s * 1.7, -.19, -.7); kok.add(kapak); ekle(new BoxGeometry(.04, .65, .8), grf, kapak, 0, -.32, 0); kapaklar.push([kapak, 'z', -s * 1.55]);
  }
  const onTeker = bacak(0, -.4, 4, .26, 'x', -1.55);
  for (const s of [1, -1]) { const kapak = new Group(); kapak.position.set(s * .22, -.45, 4); kok.add(kapak); ekle(new BoxGeometry(.03, .42, .9), grf, kapak, 0, -.2, 0); kapaklar.push([kapak, 'z', -s * 1.55]); }

  const alevCiz = alev(kok), izler = [iz(kok, new Vector3(5.02, -.1, -2.3)), iz(kok, new Vector3(-5.02, -.1, -2.3))];
  const isik = isiklar(kok, { sol: [5.1, -.1, -1.25], sag: [-5.1, -.1, -1.25], cakar: [[1.42, 2.3, -5.0], [-1.42, 2.3, -5.0]], tepe: [0, -.62, -1.2], inis: [[0, -.3, .11, onTeker]] });
  const panel = kokpit(kok, GOZ, { ekran: true, renk: 0x14171d });
  return {
    kok,
    guncelle(dt, u, { kokpitte, gece }) {
      const k = u.kumanda;
      for (const [f] of flaplar) f(-u.flap * .6);
      for (const [f, s] of kanatciklar) f(-s * k.yatis * .4);
      for (const [f, s] of irtifa) f(k.yunus * .32 - s * k.yatis * .1);
      for (const f of dumenler) f(k.sapma * .4);
      // takım: 0 toplu, 1 açık. Açıkken bacaklar dik, kapaklar sarkık; toplanınca gövdeye yatar.
      for (const [g, e, a] of bacaklar) { g.rotation[e] = (1 - u.takim) * a; g.visible = u.takim > .02; }
      const acik = Math.min(1, u.takim * 4); for (const [g, e, a] of kapaklar) { g.rotation[e] = (1 - acik) * a; g.visible = u.takim > .02; }
      onTeker.rotation.y = -k.sapma * .45 * u.takim;
      if (u.yerde) for (const t of tekerler) t.userData.don(u.yerHizi, dt);
      ic.visible = kanopi.visible = yaylar.visible = !kokpitte;
      alevCiz(dt, u.kaza ? 0 : u.devir); for (const f of izler) f(dt, u, gece); isik(dt, u, gece); panel(u, kokpitte, gece); gizle([gm], kokpitte);
    },
  };
}
export default { id: 'simsek', ad: 'Şimşek', sira: 30, aciklama: 'Çift kuyruklu jet. Çok hızlı; takımı toplanır, iz bırakır.', param: SIMSEK, kokpit: GOZ, takipMesafe: 18, kur };
