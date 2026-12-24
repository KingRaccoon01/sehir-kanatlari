// Geçici uçak görüntüsü: +Z ileri, +Y yukarı, +X sol. Gerçek modeller gelince bu dosyaya gerek kalmaz.
import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, CylinderGeometry, BoxGeometry, SphereGeometry, CircleGeometry, DoubleSide } from 'three';
export function yerTutucu(P, { jet = false, renk = 0xb3202a } = {}) {
  const kok = new Group(), boya = new MeshStandardMaterial({ color: renk, roughness: .35 }), beyaz = new MeshStandardMaterial({ color: 0xe8e4da, roughness: .4 }), koyu = new MeshStandardMaterial({ color: 0x15181c, roughness: .3 });
  const ekle = (g, m, x = 0, y = 0, z = 0, ust = kok) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; ust.add(o); return o; };
  const L = P.uzunluk, b = P.aciklik, veter = P.kanatAlani / b, kanatY = jet ? 0 : .95;
  ekle(new CylinderGeometry(jet ? .25 : .55, .7, L * .35, 20).rotateX(Math.PI / 2), boya, 0, 0, L * .17); ekle(new CylinderGeometry(.7, .22, L * .62, 20).rotateX(Math.PI / 2), beyaz, 0, 0, -L * .315); ekle(new SphereGeometry(.62, 20, 12).scale(1, .9, 2), koyu, 0, .5, .3);
  ekle(new BoxGeometry(b, .14, veter), beyaz, 0, kanatY, 0); ekle(new BoxGeometry(b * .34, .09, veter * .6), beyaz, 0, .2, -L * .56); ekle(new BoxGeometry(.1, L * .18, veter * .7), boya, 0, L * .1, -L * .56);
  const kanatcik = [-1, 1].map(s => ekle(new BoxGeometry(b * .2, .06, veter * .25).translate(0, 0, -veter * .12), boya, s * b * .38, kanatY, -veter / 2)), flap = [-1, 1].map(s => ekle(new BoxGeometry(b * .22, .06, veter * .28).translate(0, 0, -veter * .13), koyu, s * b * .16, kanatY, -veter / 2));
  const takim = new Group(); kok.add(takim); for (const t of P.takim.tekerlekler) { ekle(new CylinderGeometry(.26, .26, .16, 16).rotateZ(Math.PI / 2), koyu, t.x, t.y + .26, t.z, takim); ekle(new BoxGeometry(.08, -t.y, .1), beyaz, t.x, t.y / 2, t.z, takim); }
  const disk = jet ? null : ekle(new CircleGeometry(1.1, 40), new MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: .22, side: DoubleSide, depthWrite: false }), 0, 0, L * .35), pal = jet ? null : ekle(new BoxGeometry(2.2, .16, .05), koyu, 0, 0, L * .35); if (disk) disk.castShadow = disk.receiveShadow = false;
  const isik = [[b / 2, 0xff2010], [-b / 2, 0x20ff40]].map(([x, c]) => { const m = new MeshBasicMaterial({ color: c }); m.color.multiplyScalar(5); return ekle(new SphereGeometry(.07, 8, 6), m, x, kanatY, 0); });
  return { kok, guncelle(dt, d) { for (const [i, s] of [[0, 1], [1, -1]]) kanatcik[i].rotation.x = -s * d.kumanda.yatis * .35; for (const f of flap) f.rotation.x = -d.flap * .6; takim.scale.y = Math.max(.01, d.takim); if (pal) { pal.rotation.z += dt * (4 + d.devir * 90); pal.visible = d.devir < .25; disk.visible = !pal.visible; } }, isik };
}
