// Ortak pist görünümü: işaretler, numaralar, gece kenar ışıkları. Zemini harita düzler; bu yalnız görüntü.
import { Group, Mesh, PlaneGeometry, MeshStandardMaterial, CanvasTexture, SRGBColorSpace, InstancedMesh, SphereGeometry, MeshBasicMaterial, Matrix4, Color } from 'three';
/** pist: { x, z, y, bas, uzunluk, genislik } */
export function pistGorunumu(pist, gece, anizotropi = 8) {
  const { uzunluk: U, genislik: G } = pist, kok = new Group(), W = 1024, H = 8192, c = document.createElement('canvas'); c.width = W; c.height = H; const r = c.getContext('2d'), mx = W / G, my = H / U;
  r.fillStyle = '#3b3d40'; r.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { const k = 48 + (i * 7919 % 26); r.fillStyle = `rgba(${k},${k},${k + 3},.35)`; r.fillRect(i * 104729 % W, i * 1299709 % H, 9, 26); }
  const iz = r.createLinearGradient(W * .3, 0, W * .7, 0); iz.addColorStop(0, 'rgba(15,15,16,0)'); iz.addColorStop(.5, 'rgba(15,15,16,.5)'); iz.addColorStop(1, 'rgba(15,15,16,0)'); r.fillStyle = iz; for (const y of [.05, .72]) r.fillRect(0, H * y, W, H * .23);
  r.fillStyle = '#e4e4de'; r.fillRect(W * .035, 0, W * .02, H); r.fillRect(W * .945, 0, W * .02, H); for (let y = 90; y < U - 90; y += 50) r.fillRect(W / 2 - .45 * mx, y * my, .9 * mx, 30 * my);
  for (const uc of [0, 1]) { r.save(); if (uc) { r.translate(W, H); r.rotate(Math.PI); } for (let i = 0; i < 8; i++) r.fillRect(W * (.09 + i * .108), 6 * my, W * .062, 24 * my); for (const s of [.2, .68]) r.fillRect(W * s, Math.min(300, U * .25) * my, W * .12, 40 * my);
    // uc=0 dokunun üstü pistin ileri ucudur; oradan gelen uçak ters yöne bakar
    const no = String(Math.round(((pist.bas + (uc ? 0 : 180)) % 360) / 10) || 36).padStart(2, '0'); r.translate(W / 2, 52 * my); r.rotate(Math.PI); r.scale(mx, my); r.font = 'bold 13px Arial'; r.textAlign = 'center'; r.textBaseline = 'middle'; r.fillText(no, 0, 0); r.restore(); }
  const doku = new CanvasTexture(c); doku.colorSpace = SRGBColorSpace; doku.anisotropy = anizotropi; const yuzey = new Mesh(new PlaneGeometry(G, U), new MeshStandardMaterial({ map: doku, roughness: .88 })); yuzey.rotation.x = -Math.PI / 2; yuzey.position.y = .06; yuzey.receiveShadow = true; kok.add(yuzey);
  const n = Math.floor(U / 60) + 1, isik = new InstancedMesh(new SphereGeometry(.34, 6, 4), new MeshBasicMaterial({ color: 0xffffff }), n * 2 + 24), m = new Matrix4(), renk = new Color(); let i = 0; const siddet = gece ? 14 : .9, koy = (x, z, h) => { isik.setMatrixAt(i, m.makeTranslation(x, .35, z)); isik.setColorAt(i++, renk.set(h).multiplyScalar(siddet)); };
  for (let k = 0; k < n; k++) for (const s of [-1, 1]) koy(s * (G / 2 + 1.5), -U / 2 + k * U / (n - 1), 0xffe2ad); for (let k = 0; k < 12; k++) { const x = (k / 11 - .5) * G; koy(x, U / 2 + 2, 0x30ff70); koy(x, -U / 2 - 2, 0xff3020); }
  kok.add(isik); kok.position.set(pist.x, pist.y, pist.z); kok.rotation.y = -pist.bas * Math.PI / 180; return kok;
}
