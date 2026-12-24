// Alçak kanatlı, üç tekerlekli kırmızı-beyaz gezi uçağı (Alp Uçuşu'ndan uyarlandı).
import { Group, SphereGeometry, TorusGeometry, BoxGeometry, DoubleSide, MeshStandardMaterial } from 'three';
import { ekle, boya, malzemeler, camMalzemesi, tuval, cubuk, govde, profil, mentese, menteseNoktasi, tekerlek, pervane, isiklar, kokpit, gizle } from './_govde.js';
import { GEZGIN } from './_parametreler.js';

const KIRMIZI = '#c51a14', BEYAZ = '#f1eee6', SINIR = [-4.7, 2.6, -.85, .85], GOZ = { x: 0, y: .9, z: .35 };

const govdeDokusu = () => tuval(2048, 1024, (c, W, H) => {
  for (const yan of [0, 1]) {
    const [z0, z1, y0, y1] = SINIR, X = z => (yan ? (z - z0) / (z1 - z0) : 1 - (z - z0) / (z1 - z0)) * W, Y = y => H / 2 * (yan + 1 - (y - y0) / (y1 - y0));
    const cok = (renk, ...k) => { c.beginPath(); k.forEach(([z, y]) => c.lineTo(X(z), Y(y))); c.closePath(); c.fillStyle = renk; c.fill(); };
    c.save(); c.beginPath(); c.rect(0, yan * H / 2, W, H / 2); c.clip(); c.fillStyle = BEYAZ; c.fillRect(0, yan * H / 2, W, H / 2);
    cok(KIRMIZI, [2.6, 1], [1.7, 1], [1.45, -1], [2.6, -1]); // burun
    cok(KIRMIZI, [1.5, -.06], [1.5, .1], [-4.7, .12], [-4.7, -.02], [-1.5, -.16]); cok('#23262d', [1.5, -.14], [1.5, -.1], [-1.4, -.2], [-4.7, -.07], [-4.7, -.11], [-1.5, -.26]);
    cok('#1d1f22', [1.75, .44], [1.62, .9], [-.55, .9], [-.75, .5], [.2, .34]); // kanopi altı kokpit boşluğu
    c.strokeStyle = 'rgba(30,30,35,.35)'; c.lineWidth = 2; for (const z of [1.9, -.9, -2, -3.1]) { c.beginPath(); c.moveTo(X(z), Y(-1)); c.lineTo(X(z), Y(1)); c.stroke(); }
    c.fillStyle = '#23262d'; c.font = 'italic 900 74px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HB-ALP', X(-1.85), Y(.3));
    c.restore();
  }
});
const kanatDokusu = () => tuval(1024, 256, c => {
  c.fillStyle = BEYAZ; c.fillRect(0, 0, 1024, 256); c.fillStyle = KIRMIZI; c.beginPath(); c.moveTo(850, 0); c.lineTo(1024, 0); c.lineTo(1024, 256); c.lineTo(910, 256); c.fill();
  c.fillStyle = 'rgba(70,72,80,.8)'; c.fillRect(0, 0, 1024, 14); c.strokeStyle = 'rgba(30,30,35,.3)'; c.lineWidth = 2; for (let x = 40; x < 1024; x += 120) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
});

function kur() {
  const kok = new Group(), M = malzemeler(), gm = boya({ map: govdeDokusu() }), kb = boya({ map: kanatDokusu() }), krm = boya({ color: KIRMIZI }), byz = boya({ color: BEYAZ }), cam = camMalzemesi(0x35566e, .28);
  ekle(govde([[2.5, .26, .27, 0, 2], [2.35, .43, .42, 0, 2.1], [2.1, .56, .54, 0, 2.2], [1.5, .68, .66, 0, 2.4], [.7, .74, .73, 0, 2.5], [-.4, .70, .70, 0, 2.5], [-1.6, .54, .58, .02, 2.3], [-2.8, .34, .40, .05, 2.1], [-3.9, .18, .24, .08, 2], [-4.65, .05, .08, .1, 2]], SINIR), gm, kok);
  // kanopi, çerçevesi ve pilot
  const kanopi = ekle(new SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI * .62).scale(.56, .62, 1.3), cam, kok, 0, .55, .45); kanopi.renderOrder = 2;
  const cerceve = ekle(new TorusGeometry(1, .025, 8, 40, Math.PI).scale(.55, .63, .6), byz, kok, 0, .55, .62);
  const ic = new Group(); kok.add(ic); ekle(new BoxGeometry(.42, .55, .12), M.deri, ic, 0, .62, -.12); ekle(new SphereGeometry(.16, 20, 14), new MeshStandardMaterial({ color: 0xc8956f, roughness: .7 }), ic, 0, .9, .15); ekle(new SphereGeometry(.175, 20, 14, 0, Math.PI * 2, 0, Math.PI * .55), M.koyu, ic, 0, .92, .14); ekle(new SphereGeometry(.24, 16, 12).scale(1, 1, .7), new MeshStandardMaterial({ color: 0x23406a, roughness: .8 }), ic, 0, .62, .12);
  ekle(new BoxGeometry(.8, .08, .3), M.koyu, ic, 0, .68, 1.15);

  const flaplar = [], kanatciklar = [], irtifa = [], tekerler = [];
  const y = x => -.38 + .05 * x, kes = (s, x0, x1, uc) => { const v = x => 1.95 - .13 * x, hz = x => 1.3 - .06 * x, k = []; for (let i = 0; i <= 6; i++) { const x = x0 + (x1 - x0) * i / 6; k.push([s * x, y(x), hz(x), v(x), 1]); } if (uc) k.push([s * (x1 + .12), y(x1 + .12), hz(x1) - .12, v(x1) * .8, .6], [s * (x1 + .18), y(x1 + .18), hz(x1) - .25, v(x1) * .55, .1]); return k; };
  for (const s of [1, -1]) {
    ekle(profil(kes(s, .2, 6.35, true), 0, .735, .14, .025, 6.6), kb, kok);
    for (const [x0, x1, liste] of [[.75, 3.4, flaplar], [3.48, 6.3, kanatciklar]]) { const k = kes(s, x0, x1); liste.push([mentese(profil(k, .745, 1, .14, .025, 6.6), menteseNoktasi(k[0], .75), menteseNoktasi(k.at(-1), .75), kb, kok), s]); }
    ekle(new SphereGeometry(1, 24, 16).scale(.13, .13, .75), krm, kok, s * 6.45, y(6.45), .4); // kanat ucu deposu
    const kk = [[s * .08, .14, -3.45, 1.15, 1], [s * 2.3, .14, -3.75, .68, 1]], uc = [...kk, [s * 2.45, .14, -3.88, .45, .2]];
    ekle(profil(uc, 0, .6, .1, 0, 6.6), byz, kok); irtifa.push(mentese(profil(kk, .615, 1, .1, 0, 6.6), menteseNoktasi(kk[0], .62), menteseNoktasi(kk[1], .62), krm, kok));
    // ana takım: bacak + teker kaportası
    cubuk([s * 1.1, -.38, -.2], [s * 1.2, -1.2, -.45], .06, byz, kok, .6);
    tekerler.push(tekerlek(.3, .1, M, kok, s * 1.3, -1.26, -.45)); ekle(new SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * .6).scale(.16, .3, .55), krm, kok, s * 1.3, -1.17, -.5);
  }
  const dikey = (a, b) => profil([[0, 0, -2.9, 1.7, 1], [1.45, 0, -3.95, .85, 1], [1.62, 0, -4.15, .6, .2]], a, b, .09, 0, 6.6).rotateZ(Math.PI / 2).translate(0, .22, 0);
  ekle(dikey(0, .62), krm, kok); const dumen = mentese(dikey(.635, 1), [0, .22, -3.95], [0, 1.67, -4.5], krm, kok);
  for (const s of [1, -1]) for (const [w, h] of [[.3, .09], [.09, .3]]) ekle(new BoxGeometry(.006, h, w), byz, kok, s * .058, 1.05, -3.85);
  // burun takımı
  const burun = new Group(); burun.position.set(0, -1.34, 1.9); kok.add(burun); tekerler.push(tekerlek(.22, .08, M, burun, 0, 0, 0));
  cubuk([0, .85, -.1], [0, .24, 0], .05, M.metal, burun); for (const s of [1, -1]) cubuk([s * .1, .26, 0], [s * .1, 0, 0], .025, M.metal, burun);

  const pal = pervane(kok, 0, 0, 2.62, 1.2, 3, 0xc51a14, M);
  const isik = isiklar(kok, { sol: [6.58, y(6.55), .45], sag: [-6.58, y(6.55), .45], cakar: [[0, 1.86, -4.4]], tepe: [0, -.74, -.9], inis: [[2.2, y(2.2), 1.2], [-2.2, y(2.2), 1.2]] });
  const panel = kokpit(kok, GOZ, { enCok: 380, renk: 0x191c22 });
  return {
    kok,
    guncelle(dt, u, { kokpitte, gece }) {
      const k = u.kumanda;
      for (const [f] of flaplar) f(-u.flap * .65);
      for (const [f, s] of kanatciklar) f(-s * k.yatis * .38);
      for (const f of irtifa) f(k.yunus * .4);
      dumen(k.sapma * .42); burun.rotation.y = -k.sapma * .4;
      if (u.yerde) for (const t of tekerler) t.userData.don(u.yerHizi, dt);
      ic.visible = cerceve.visible = kanopi.visible = !kokpitte;
      pal(u.devir, dt, !u.kaza); isik(dt, u, gece); panel(u, kokpitte, gece); gizle([gm], kokpitte);
    },
  };
}
export default { id: 'gezgin', ad: 'Alp Gezgini', sira: 20, aciklama: 'Alçak kanatlı gezi uçağı. Hızlı, ağır, uzun uzun süzülür.', param: GEZGIN, kokpit: GOZ, takipMesafe: 15, kur };
