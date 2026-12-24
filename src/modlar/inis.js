// İniş görevi: son yaklaşmadan başla, süzülüş kapılarını izle, yumuşak kon ve pistte dur.
import { InstancedMesh, TorusGeometry, MeshStandardMaterial, Object3D } from 'three';
import { inisPuani, yonVektoru, enIyiSkor, skorKaydet } from './_puan.js';
import { stallHizi } from '../cekirdek/fizik.js';

const EGIM = Math.tan(4 * Math.PI / 180), YOK = 'Bu haritada pist yok. Başka bir harita ya da mod seç.';
function pistBilgisi(dunya) {
  const pist = dunya.pistler?.[0]; if (!pist) throw new Error(YOK);
  const n = yonVektoru(pist.bas), hedefIleri = -pist.uzunluk / 2 + Math.min(320, pist.uzunluk * .25);
  return { pist, n, hedefIleri,
    /** Pist merkezine göre ileri (iniş yönünde) ve sağa uzaklık. */
    konum: (x, z) => ({ ileri: (x - pist.x) * n.x + (z - pist.z) * n.z, sag: -(x - pist.x) * n.z + (z - pist.z) * n.x }),
    nokta: ileri => ({ x: pist.x + n.x * ileri, z: pist.z + n.z * ileri }) };
}

export default {
  id: 'inis', ad: 'İniş görevi', sira: 3, aciklama: 'Son yaklaşmadan piste yumuşak iniş yap.',
  uygun: dunya => !!dunya.pistler?.length,
  baslangicSec(oyun) {
    const P = oyun.ucakTanimi.param, { pist, hedefIleri, nokta } = pistBilgisi(oyun.dunya), mesafe = P.seyirHizi * 32, yer = nokta(hedefIleri - mesafe);
    return { ...yer, y: Math.max(pist.y + mesafe * EGIM, oyun.dunya.zemin(yer.x, yer.z) + 60), bas: pist.bas, hiz: stallHizi(P, .5) * 1.4, gaz: .45 };
  },
  kur(oyun) {
    const { pist, hedefIleri, konum, nokta } = pistBilgisi(oyun.dunya), rekor = enIyiSkor(oyun.secim), P = oyun.ucakTanimi.param;
    Object.assign(oyun.girdi.kumanda, { flap: .5, takim: true }); oyun.ucus.flap = .5; oyun.ucus.takim = 1;
    const mesafe = P.seyirHizi * 32, adet = Math.max(1, Math.floor((mesafe - 250) / 260));
    const boya = new MeshStandardMaterial({ color: 0x111111, emissive: 0xff1486, emissiveIntensity: 2 });
    const kapilar = new InstancedMesh(new TorusGeometry(1, .03, 4, 4).rotateZ(Math.PI / 4), boya, adet), yer = new Object3D();
    for (let i = 0; i < adet; i++) { const uzak = 250 + i * 260, k = nokta(hedefIleri - uzak); yer.position.set(k.x, pist.y + uzak * EGIM, k.z); yer.rotation.y = (180 - pist.bas) * Math.PI / 180; yer.scale.set(20, 12, 12); yer.updateMatrix(); kapilar.setMatrixAt(i, yer.matrix); }
    kapilar.computeBoundingSphere(); oyun.sahne.add(kapilar);

    let temas = null, havadaSure = 0, bitti = false;
    const hedef = nokta(hedefIleri), gorev = oyun.gorev = { metin: '', hedef: { x: hedef.x, y: pist.y + 2, z: hedef.z }, satirlar: [], suzulus: null };
    function bitir(durdu, neden) {
      bitti = true;
      if (neden) return oyun.bitir({ basarili: false, baslik: neden, yildiz: 0, satirlar: temas ? [['Temas hızı', temas.dikeyHiz.toFixed(1) + ' m/sn']] : [] });
      const s = inisPuani({ ...temas, pistGenisligi: pist.genislik, durdu });
      const yeni = skorKaydet(oyun.secim, { deger: s.puan, yildiz: s.yildiz });
      const satirlar = [['Temas sertliği', `${temas.dikeyHiz.toFixed(1)} m/sn · ${s.bolumler.sertlik}/40`], ['Merkez çizgisi', `${Math.abs(temas.merkez).toFixed(1)} m · ${s.bolumler.merkez}/25`], ['Temas noktası', `${temas.nokta >= 0 ? '+' : '−'}${Math.abs(temas.nokta).toFixed(0)} m · ${s.bolumler.nokta}/25`], ['Pistte durma', `${s.bolumler.durus}/10`]];
      if (rekor) satirlar.push(['Önceki en iyi', `${rekor.deger} puan`]);
      oyun.bitir({ basarili: s.yildiz > 0, baslik: ['İniş yetersiz', 'İndin', 'İyi iniş', 'Kusursuz iniş'][s.yildiz], yildiz: s.yildiz, puan: s.puan, rekor: yeni, satirlar });
    }
    const birakDinle = oyun.dinle('temas', o => {
      if (bitti) return; const k = konum(oyun.ucus.p[0], oyun.ucus.p[2]);
      if (!o.pistte) return bitir(false, 'Pist dışına kondun');
      if (temas) temas.dikeyHiz = Math.max(temas.dikeyHiz, o.dikeyHiz); // sekme
      else { temas = { dikeyHiz: o.dikeyHiz, merkez: k.sag, nokta: k.ileri - hedefIleri }; oyun.yay('bildirim', { metin: o.dikeyHiz < 1.5 ? 'Yumuşak temas' : 'Sert temas', iyi: o.dikeyHiz < 1.5 }); }
    });
    oyun.yay('gorev', gorev);
    return {
      adim(dt) {
        const u = oyun.ucus; if (u.kaza || bitti) return;
        havadaSure = u.yerde ? 0 : havadaSure + dt; if (temas && havadaSure > 8) { temas = null; oyun.yay('bildirim', { metin: 'Pas geçtin, tekrar dene', iyi: false }); }
        if (!temas || !u.yerde) return;
        if (!oyun.ortam.pistte(u.p[0], u.p[2])) return bitir(false, 'Pistten çıktın');
        if (u.yerHizi < 1.5) bitir(true);
      },
      kare() {
        const u = oyun.ucus, k = konum(u.p[0], u.p[2]), kalan = hedefIleri - k.ileri, yukseklik = u.p[1] - pist.y;
        gorev.suzulus = !u.yerde && kalan > 40 ? { dikey: (yukseklik - kalan * EGIM) / Math.max(12, kalan * .03), yatay: k.sag / Math.max(12, kalan * .05) } : null;
        gorev.metin = temas ? 'Gazı kes (S), frene bas (Boşluk)' : u.yerde ? 'Piste kon' : 'Kapıların içinden süzülüp piste kon';
        gorev.satirlar = [[pist.ad ?? 'Pist', `${Math.max(0, kalan / 1000).toFixed(1)} km`]];
        if (rekor) gorev.satirlar.push(['En iyi', `${rekor.deger} puan`]);
        kapilar.visible = !temas;
      },
      birak() { birakDinle(); kapilar.removeFromParent(); kapilar.geometry.dispose(); boya.dispose(); kapilar.dispose(); },
    };
  },
};
