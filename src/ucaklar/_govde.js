// Üç uçağın ortak yapı taşları. İleri +Z, yukarı +Y, sol +X.
import { Group, Mesh, BufferGeometry, BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, CylinderGeometry, SphereGeometry, TorusGeometry, BoxGeometry, CircleGeometry, PlaneGeometry, Vector3, Quaternion, MathUtils, DoubleSide, AdditiveBlending } from 'three';

export const ekle = (g, m, ust, x = 0, y = 0, z = 0) => { const k = new Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = !m.transparent; ust.add(k); return k; };
export const boya = o => new MeshPhysicalMaterial({ roughness: .34, clearcoat: .55, clearcoatRoughness: .16, side: DoubleSide, ...o });
export const malzemeler = () => ({
  metal: new MeshStandardMaterial({ color: 0x9a9da2, metalness: 1, roughness: .28 }), koyu: new MeshStandardMaterial({ color: 0x17181a, roughness: .75 }),
  lastik: new MeshStandardMaterial({ color: 0x101011, roughness: .95 }), deri: new MeshStandardMaterial({ color: 0x3a2a20, roughness: .7 }),
});
export const camMalzemesi = (renk = 0x223a4c, saydamlik = .34) => new MeshPhysicalMaterial({ color: renk, roughness: .04, metalness: .2, transparent: true, opacity: saydamlik, depthWrite: false, clearcoat: 1, envMapIntensity: 1.6 });
export function tuval(en, boy, ciz) { const c = document.createElement('canvas'); c.width = en; c.height = boy; ciz?.(c.getContext('2d'), en, boy); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 16; return t; }

/** İki nokta arasına çubuk; yass: kesiti x yönünde ezme oranı. */
export function cubuk(a, b, r, m, ust, yass = 1) {
  const A = new Vector3(...a), B = new Vector3(...b), k = ekle(new CylinderGeometry(r, r, A.distanceTo(B), 12).scale(yass, 1, 1), m, ust);
  k.position.copy(A).add(B).multiplyScalar(.5); k.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), B.sub(A).normalize()); return k;
}

/** Kesitlerden pürüzsüz gövde. K: [z, yarım en, yarım boy, merkez y, köşelilik], z azalan. sinir: yan görünüş dokusu [z0,z1,y0,y1]; dokunun üst yarısı sol, alt yarısı sağ yan.
 * delik: { arka, on, en(z) } sırtta kokpit açıklığı bırakır (en: yarım genişlik); kenar noktaları geometry.userData.kenar'dadır. */
export function govde(K, sinir, x = 0, B = 100, C = 36, delik = null) {
  const [Z0, Z1, Y0, Y1] = sinir, on = K[0][0], arka = K.at(-1)[0];
  const enter = z => { let i = 0; while (i < K.length - 2 && z < K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], u = (z - b[0]) / (c[0] - b[0]), h = c[0] - b[0];
    return [1, 2, 3, 4].map(k => { const m0 = (c[k] - a[k]) / (c[0] - a[0] || 1) * h, m1 = (d[k] - b[k]) / (d[0] - b[0] || 1) * h; return (2 * u ** 3 - 3 * u * u + 1) * b[k] + (u ** 3 - 2 * u * u + u) * m0 + (-2 * u ** 3 + 3 * u * u) * c[k] + (u ** 3 - u * u) * m1; }); };
  const nokta = (z, a, h = new Vector3()) => { const [w, y, cy, e] = enter(z), c = Math.cos(a), s = Math.sin(a), f = q => Math.sign(q) * Math.pow(Math.abs(q), 2 / e); return h.set(w * f(c), cy + y * f(s), z); };
  const P = [], N = [], U = [], I = [], p = new Vector3(), a1 = new Vector3(), a2 = new Vector3(), b1 = new Vector3(), b2 = new Vector3();
  const DELIK_SUTUN = 8, aci = (yan, j, z) => { // delik varken üst sütunlar açıklığın kenarına hizalanır
    if (!delik) return (yan ? Math.PI / 2 : -Math.PI / 2) + j / C * Math.PI;
    const [w, , , e] = enter(z), enX = Math.min(delik.en(z), w * .6), ust = yan ? j : C - j, sagda = xx => Math.acos((xx / w) ** (e / 2)), a = ust <= DELIK_SUTUN ? sagda(enX * ust / DELIK_SUTUN) : MathUtils.lerp(sagda(enX), -Math.PI / 2, (ust - DELIK_SUTUN) / (C - DELIK_SUTUN));
    return yan ? Math.PI - a : a; };
  const satirZ = i => MathUtils.lerp(on, arka, i / B), delikte = i => delik && satirZ(i) <= delik.on && satirZ(i + 1) >= delik.arka;
  const uv = (yan, z, y) => { const u = (z - Z0) / (Z1 - Z0); U.push(yan ? u : 1 - u, ((1 - yan) + (y - Y0) / (Y1 - Y0)) / 2); };
  for (const yan of [0, 1]) {
    const o = P.length / 3;
    for (let i = 0; i <= B; i++) for (let j = 0; j <= C; j++) {
      const z = satirZ(i), a = aci(yan, j, z), e = .02; nokta(z, a, p);
      nokta(Math.min(z + e, on), a, a1); nokta(Math.max(z - e, arka), a, a2); nokta(z, a + e, b1); nokta(z, a - e, b2); a1.sub(a2); b1.sub(b2); a1.crossVectors(b1, a1).normalize();
      P.push(p.x + x, p.y, p.z); N.push(a1.x, a1.y, a1.z); uv(yan, z, p.y);
    }
    for (let i = 0; i < B; i++) for (let j = 0; j < C; j++) { if (delikte(i) && (yan ? j < DELIK_SUTUN : j >= C - DELIK_SUTUN)) continue; const q = o + i * (C + 1) + j, s = q + C + 1; I.push(q, s, q + 1, q + 1, s, s + 1); }
    for (const [z, yon] of [[on, 1], [arka, -1]]) { // uç kapakları
      const m = P.length / 3, cy = enter(z)[2]; P.push(x, cy, z); N.push(0, 0, yon); uv(yan, z, cy);
      for (let j = 0; j <= C; j++) { nokta(z, aci(yan, j, z), p); P.push(p.x + x, p.y, p.z); N.push(0, 0, yon); uv(yan, z, p.y); }
      for (let j = 0; j < C; j++) yon > 0 ? I.push(m, m + 1 + j, m + 2 + j) : I.push(m, m + 2 + j, m + 1 + j);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
  if (delik) { // açıklığın çevresi: sol kenar öne -> arkaya, arka, sağ kenar arkaya -> öne, ön
    const satirlar = []; for (let i = 0; i < B; i++) if (delikte(i)) { satirlar.push(i); if (!delikte(i + 1)) satirlar.push(i + 1); }
    const ustNokta = (i, k) => nokta(satirZ(i), aci(k < 0 ? 1 : 0, k < 0 ? -k : C - k, satirZ(i))).clone(), n = DELIK_SUTUN, sira = Array.from({ length: 2 * n - 1 }, (_, k) => n - 1 - k), son = satirlar.at(-1);
    g.userData.kenar = [...satirlar.map(i => ustNokta(i, n)), ...sira.map(k => ustNokta(son, k)), ...satirlar.toReversed().map(i => ustNokta(i, -n)), ...sira.toReversed().map(k => ustNokta(satirlar[0], k))];
  }
  return g;
}

/** Kanat profili dilimi: veterin a..b arası; kesit [x, y, zHücum, veter, kalınlık çarpanı]. */
export function profil(kesit, a = 0, b = 1, t = .13, bombe = .03, acikl = 8) {
  const n = 16, yk = c => t / .2 * (.2969 * Math.sqrt(c) - .126 * c - .3516 * c * c + .2843 * c ** 3 - .1015 * c ** 4), kam = c => bombe * 4 * c * (1 - c), cc = i => { const k = i / n; return a + (b - a) * (a === 0 ? k * k : k); };
  const hal = []; for (let i = n; i >= 0; i--) hal.push([cc(i), 1]); for (let i = a === 0 ? 1 : 0; i <= n; i++) hal.push([cc(i), -1]); hal.push(hal[0]);
  const P = [], U = [], I = [], m = hal.length; kesit.forEach(([x, y, z, v, k]) => hal.forEach(([c, u]) => { P.push(x, y + (kam(c) + u * yk(c)) * v * k, z - c * v); U.push(Math.abs(x) / acikl, 1 - c); }));
  const yon = kesit.at(-1)[0] > kesit[0][0];
  for (let s = 0; s < kesit.length - 1; s++) for (let i = 0; i < m - 1; i++) { const q = s * m + i, r = q + m; yon ? I.push(q, q + 1, r, q + 1, r + 1, r) : I.push(q, r, q + 1, q + 1, r, r + 1); }
  for (const s of [0, kesit.length - 1]) { const q = P.length / 3; for (let i = 0; i < m; i++) { P.push(...P.slice((s * m + i) * 3, (s * m + i) * 3 + 3)); U.push(U[(s * m + i) * 2], U[(s * m + i) * 2 + 1]); } for (let i = 1; i < m - 2; i++) (s === 0) === yon ? I.push(q, q + i + 1, q + i) : I.push(q, q + i, q + i + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/**
 * Menteşeli yüzey: geometriyi p0-p1 ekseninde döndüren işlev verir.
 * + açı: yatay yüzeyde arka kenar yukarı, dikeyde arka kenar sağa (-X... +sapma).
 */
export function mentese(g, p0, p1, m, ust) {
  const A = new Vector3(...p0), B = new Vector3(...p1), orta = A.clone().add(B).multiplyScalar(.5), eksen = B.sub(A).normalize(), grup = new Group();
  if (Math.abs(eksen.x) > Math.abs(eksen.y) ? eksen.x < 0 : eksen.y < 0) eksen.negate();
  g.translate(-orta.x, -orta.y, -orta.z); grup.position.copy(orta); ust.add(grup); ekle(g, m, grup); return aci => grup.quaternion.setFromAxisAngle(eksen, aci);
}
/** Bir kanadın veter oranı f'teki menteşe noktası (kesit dizisinden). */
export const menteseNoktasi = ([x, y, z, v], f) => [x, y, z - f * v];

/** Lastik + jant; .userData.don(yerHizi, dt) ile döner. */
export function tekerlek(R, kalin, M, ust, x, y, z) {
  const g = new Group(), ic = new Group(); g.position.set(x, y, z); ust.add(g); g.add(ic);
  ekle(new TorusGeometry(R - kalin, kalin, 14, 28).rotateY(Math.PI / 2), M.lastik, ic);
  ekle(new CylinderGeometry((R - kalin) * .85, (R - kalin) * .85, kalin * 1.3, 20).rotateZ(Math.PI / 2), M.metal, ic);
  for (const a of [0, Math.PI / 2]) ekle(new BoxGeometry(kalin * 1.4, (R - kalin) * 1.5, .03).rotateX(a), M.koyu, ic);
  g.userData.don = (v, dt) => { ic.rotation.x += v / R * dt; }; return g;
}

/** Dönen pervane: yavaşken paller, hızlıyken bulanık disk. */
export function pervane(ust, x, y, z, R, palSayisi, renk, M) {
  const g = new Group(); g.position.set(x, y, z); ust.add(g);
  ekle(new SphereGeometry(.27, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 2), new MeshStandardMaterial({ color: renk, metalness: .9, roughness: .16 }), g, 0, 0, -.14);
  const paller = new Group(); g.add(paller);
  for (let i = 0; i < palSayisi; i++) { const d = new Group(); d.rotation.z = i * Math.PI * 2 / palSayisi; paller.add(d);
    ekle(new SphereGeometry(1, 12, 10).scale(.09, R / 2, .018).rotateY(.45).translate(0, R / 2, 0), M.koyu, d); ekle(new BoxGeometry(.1, .1, .02).rotateY(.45), new MeshStandardMaterial({ color: 0xd9a20c, roughness: .5 }), d, 0, R - .09, 0); }
  const doku = tuval(256, 256, c => {
    c.translate(128, 128);
    for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, k = Math.pow(.5 + .5 * Math.cos(a * palSayisi), 3); c.fillStyle = `rgba(25,26,28,${.05 + .26 * k})`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 124, a, a + Math.PI * 2 / 90 + .002); c.fill(); }
    c.strokeStyle = 'rgba(215,165,20,.16)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.stroke();
  });
  const disk = ekle(new CircleGeometry(R, 64), new MeshStandardMaterial({ map: doku, transparent: true, depthWrite: false, side: DoubleSide, roughness: .8, envMapIntensity: .4 }), g);
  let aci = 0;
  return (devir, dt, calisiyor) => { const hiz = calisiyor ? 30 + devir * 60 : 0; aci += hiz * dt; const bulanik = hiz > 24; paller.visible = !bulanik; disk.visible = bulanik; paller.rotation.z = aci; disk.rotation.z = aci * .21; };
}

/** Seyir, çakar ve iniş ışıkları. yer: { sol, sag, cakar: [], tepe, inis: [] } konum dizileri; inis'te dördüncü öğe farın bağlı olduğu parça. */
export function isiklar(kok, { sol, sag, cakar, tepe, inis }) {
  const lamba = (renk, [x, y, z, ust = kok], r = .05) => { const m = ekle(new SphereGeometry(r, 10, 8), new MeshBasicMaterial({ color: renk }), ust, x, y, z); m.castShadow = false; return { m, renk }; };
  const sabit = [lamba(0xff2010, sol), lamba(0x10ff40, sag)], flas = cakar.map(p => lamba(0xffffff, p)), isaret = lamba(0xff1808, tepe, .065), farlar = inis.map(p => lamba(0xfff2d8, p, .075));
  const doku = tuval(128, 128, c => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.45, '#777'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const havuz = ekle(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }), kok); havuz.frustumCulled = false; havuz.renderOrder = 3;
  const yon = new Vector3(), Y = new Vector3(0, 1, 0), q = new Quaternion(); let t = 0;
  return (dt, ucus, gece) => {
    t += dt; const g = gece > .5 ? 1 : 0;
    for (const { m, renk } of sabit) m.material.color.set(renk).multiplyScalar(1 + g * 7);
    const cak = t % 1.3 < .05 || (t % 1.3 > .15 && t % 1.3 < .2); for (const { m, renk } of flas) m.material.color.set(renk).multiplyScalar(cak ? 8 + g * 25 : .35);
    isaret.m.material.color.set(isaret.renk).multiplyScalar(t % 1.1 < .12 ? 5 + g * 12 : .25);
    const farAcik = g && ucus.takim > .9 && !ucus.kaza; for (const { m, renk } of farlar) m.material.color.set(renk).multiplyScalar(farAcik ? 14 : .5);
    havuz.visible = !!farAcik && ucus.yukseklik < 90; if (!havuz.visible) return;
    kok.updateMatrixWorld(); yon.set(0, 0, 1).applyQuaternion(kok.quaternion).setY(0).normalize();
    const uzak = 30 + ucus.yukseklik * 2.2; havuz.position.copy(kok.position).addScaledVector(yon, uzak); havuz.position.y = kok.position.y - ucus.yukseklik + .15; kok.worldToLocal(havuz.position);
    havuz.quaternion.copy(kok.quaternion).invert().multiply(q.setFromAxisAngle(Y, Math.atan2(yon.x, yon.z))); havuz.scale.set(7 + uzak * .14, 1, 12 + uzak * .3);
    havuz.material.color.setRGB(1, .93, .78).multiplyScalar(.2 * MathUtils.clamp((90 - ucus.yukseklik) / 60, 0, 1));
  };
}

// --- kokpit: gösterge paneli ve cam çerçevesi ---
const derece = Math.PI / 180;
function kadran(c, x, y, r, ad, deger, oran) {
  c.fillStyle = '#05070a'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = '#6d737b'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#dfe4ea'; c.lineWidth = 2;
  for (let i = 0; i <= 20; i++) { const a = (135 + i * 13.5) * derece, k = i % 5 ? .88 : .8; c.beginPath(); c.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); c.lineTo(x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94); c.stroke(); }
  const a = (135 + MathUtils.clamp(oran, 0, 1) * 270) * derece; c.strokeStyle = '#ffb53a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78); c.stroke();
  c.fillStyle = '#9aa4ae'; c.font = '600 15px Arial'; c.fillText(ad, x, y - r * .36); c.fillStyle = '#fff'; c.font = '700 24px Consolas,monospace'; c.fillText(deger, x, y + r * .52);
}
function ufuk(c, x, y, w, h, u, cizgi) {
  c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); c.translate(x, y); c.rotate(-u.yatis * derece); c.translate(0, u.yunus * 3);
  c.fillStyle = '#2b6fb8'; c.fillRect(-400, -600, 800, 600); c.fillStyle = '#7a5128'; c.fillRect(-400, 0, 800, 600); c.strokeStyle = '#fff'; c.lineWidth = 2;
  for (let a = -60; a <= 60; a += 10) { const g = a ? 26 : 200; c.beginPath(); c.moveTo(-g, -a * 3); c.lineTo(g, -a * 3); c.stroke(); }
  c.restore(); c.strokeStyle = cizgi; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 46, y); c.lineTo(x - 16, y); c.lineTo(x, y + 12); c.lineTo(x + 16, y); c.lineTo(x + 46, y); c.stroke();
}
function panelCiz(c, u, ekran, enCok) {
  const kmh = u.hiz * 3.6; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = ekran ? '#0c0f14' : '#23211f'; c.fillRect(0, 0, 1024, 320);
  if (ekran) {
    for (const x of [14, 352, 690]) { c.fillStyle = '#020405'; c.fillRect(x, 10, 320, 196); c.strokeStyle = '#475260'; c.lineWidth = 6; c.strokeRect(x, 10, 320, 196); }
    ufuk(c, 512, 108, 312, 188, u, '#ffd23a'); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(356, 92, 82, 32); c.fillRect(586, 92, 82, 32); c.fillStyle = '#3dffb0'; c.font = '700 24px Consolas,monospace'; c.fillText(kmh.toFixed(0), 397, 108); c.fillText(u.irtifa.toFixed(0), 627, 108);
    c.strokeStyle = '#2fd6ff'; c.lineWidth = 2; c.beginPath(); c.arc(206, 108, 80, 0, 7); c.stroke(); c.save(); c.translate(206, 108); c.rotate(-u.yon * derece); c.fillStyle = '#cfe9ff'; c.font = '700 18px Consolas';
    for (let i = 0; i < 12; i++) { c.fillText(['K', '3', '6', 'D', '12', '15', 'G', '21', '24', 'B', '30', '33'][i], 0, -64); c.rotate(30 * derece); } c.restore();
    c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(206, 42); c.lineTo(196, 22); c.lineTo(216, 22); c.fill(); c.fillStyle = '#fff'; c.font = '700 26px Consolas'; c.fillText(u.yon.toFixed(0).padStart(3, '0') + '°', 206, 108);
    const cubukDeger = (ad, v, y, renk) => { c.textAlign = 'left'; c.fillStyle = '#9fb0c0'; c.font = '600 18px Consolas'; c.fillText(ad, 708, y); c.fillStyle = '#1b2430'; c.fillRect(790, y - 9, 200, 18); c.fillStyle = renk; c.fillRect(790, y - 9, 200 * MathUtils.clamp(v, 0, 1), 18); c.textAlign = 'center'; };
    cubukDeger('GAZ', u.gaz, 32, '#3dffb0'); cubukDeger('MOTOR', u.devir, 60, '#2fd6ff'); cubukDeger('FLAP', u.flap, 88, '#ffd23a');
    c.font = '700 22px Consolas'; c.fillStyle = u.takim > .99 ? '#3dff70' : u.takim < .01 ? '#556070' : '#ffb53a'; c.fillText(u.takim > .99 ? 'TAKIM AÇIK' : u.takim < .01 ? 'TAKIM TOPLU' : 'TAKIM ...', 850, 120);
    c.fillStyle = '#cfe9ff'; c.fillText(`G ${(Math.round(u.g * 10) / 10 || 0).toFixed(1)}  V/S ${Math.round(u.dikeyHiz) || 0}`, 850, 153); c.fillStyle = u.stall ? '#ff4030' : '#556070'; c.fillText(u.stall ? 'STALL' : u.fren > .5 ? 'FREN' : '', 850, 186);
  } else { // tek sıra: ekranın altı ve oyun göstergeleri kapatmasın
    const k = (x, ad, deger, oran) => kadran(c, x, 90, 54, ad, deger, oran);
    k(172, 'km/sa', kmh.toFixed(0), kmh / enCok); k(284, 'İRTİFA m', u.irtifa.toFixed(0), u.irtifa % 1000 / 1000); k(396, 'YÖN', u.yon.toFixed(0).padStart(3, '0'), u.yon / 360);
    ufuk(c, 512, 100, 108, 180, u, '#ffd23a'); c.strokeStyle = '#6d737b'; c.lineWidth = 6; c.strokeRect(458, 10, 108, 180);
    k(628, 'm/sn', u.dikeyHiz.toFixed(1), .5 + u.dikeyHiz / 30); k(740, 'GAZ %', (u.gaz * 100).toFixed(0), u.gaz); k(852, 'FLAP %', (u.flap * 100).toFixed(0), u.flap);
    c.fillStyle = u.stall ? '#ff3020' : '#3a1512'; c.beginPath(); c.arc(284, 176, 12, 0, 7); c.fill(); c.fillStyle = '#b8c0c8'; c.font = '600 15px Arial'; c.fillText('STALL', 330, 176);
  }
}
/** goz: kokpit kamerasının yeri. ekran: cam kokpit (jet). enCok: hız kadranının sonu (km/sa). */
export function kokpit(kok, goz, { ekran = false, enCok = 300, renk = 0x1b1a19 } = {}) {
  const g = new Group(); g.position.set(goz.x, goz.y, goz.z); g.visible = false; kok.add(g);
  const k = new MeshStandardMaterial({ color: renk, roughness: .85 }), doku = tuval(1024, 320), ciz = doku.image.getContext('2d');
  const panel = new Mesh(new PlaneGeometry(1.3, .406).rotateY(Math.PI), new MeshStandardMaterial({ map: doku, emissiveMap: doku, emissive: 0xffffff, emissiveIntensity: .35, roughness: .6 })); panel.position.set(0, -.385, .75); panel.rotation.x = .12; g.add(panel);
  const kutu = (en, boy, der, x, y, z) => { const m = new Mesh(new BoxGeometry(en, boy, der), k); m.position.set(x, y, z); g.add(m); return m; };
  ekle(new CylinderGeometry(.05, .05, 1.34, 16).rotateZ(Math.PI / 2).scale(1, .5, 1.6), k, g, 0, -.17, .78).castShadow = false; // parlama siperi
  for (const s of [-1, 1]) { kutu(.34, .5, .1, s * .82, -.44, .74); kutu(.07, .07, .9, s * .84, -.2, .35); cubuk([s * .72, -.18, .8], [s * .5, .34, .62], .022, k, g).castShadow = false; }
  const hudCam = new MeshBasicMaterial({ transparent: true, opacity: .06, depthWrite: false, side: DoubleSide });
  if (ekran) { ekle(new TorusGeometry(.6, .014, 8, 48, Math.PI), k, g, 0, -.2, .72).scale.set(1.05, .95, 1); // kanopi yayı ve HUD camı
    for (const s of [-1, 1]) cubuk([s * .12, -.16, .72], [s * .11, -.11, .71], .006, k, g); const cam = new Mesh(new PlaneGeometry(.22, .12), hudCam); cam.position.set(0, -.05, .71); g.add(cam); }
  else { cubuk([-.5, .34, .62], [.5, .34, .62], .022, k, g).castShadow = false; cubuk([0, .34, .62], [0, .44, .55], .012, k, g); }
  let son = -1;
  return (ucus, kokpitte, gece) => {
    g.visible = kokpitte; if (!kokpitte) { son = -1; return; }
    hudCam.color.set(0x3dffb0).multiplyScalar(gece > .5 ? .05 : 1); // ışıksız malzeme gece ortamla birlikte kararmaz
    panel.material.emissiveIntensity = gece > .5 ? .55 : .3; if (Math.abs(ucus.zaman - son) < .06 && son >= 0) return; son = ucus.zaman; panelCiz(ciz, ucus, ekran, enCok); doku.needsUpdate = true;
  };
}
/** Kokpitten bakarken dış gövdeyi görünmez yapar; gölge düşürmeye devam eder. */
export const gizle = (malzemeListesi, gizli) => { for (const m of malzemeListesi) m.colorWrite = m.depthWrite = !gizli; };
