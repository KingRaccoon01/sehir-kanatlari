// Halka yarışı: süre ilk halkada başlar, kaçırılan halka ceza saniyesi ekler.
import { Group, Mesh, TorusGeometry, CylinderGeometry, MeshStandardMaterial, MeshBasicMaterial } from 'three';
import { CEZA, halkaGecisi, madalyaSinirlari, madalya, sureYaz, farkYaz, yonVektoru, enIyiSkor, skorKaydet } from './_puan.js';

const ADLAR = { altin: 'Altın madalya', gumus: 'Gümüş madalya', bronz: 'Bronz madalya' };
const YOK = 'Bu haritada halka rotası yok. Başka bir harita ya da mod seç.';

export default {
  id: 'yaris', ad: 'Halka yarışı', sira: 2, aciklama: 'Halkalardan sırayla geç, süreni kır.',
  uygun: dunya => (dunya.halkalar?.length ?? 0) > 1,
  baslangicSec(oyun) {
    const h = oyun.dunya.halkalar?.[0]; if (!h) throw new Error(YOK);
    const n = yonVektoru(h.bas), mesafe = oyun.ucakTanimi.param.seyirHizi * 5, x = h.x - n.x * mesafe, z = h.z - n.z * mesafe;
    return { x, z, y: Math.max(h.y, oyun.dunya.zemin(x, z) + 60), bas: h.bas, gaz: .8 };
  },
  kur(oyun) {
    const halkalar = oyun.dunya.halkalar; if (!this.uygun(oyun.dunya)) throw new Error(YOK);
    const toplam = halkalar.length, sinir = madalyaSinirlari(halkalar, oyun.ucakTanimi.param.seyirHizi), rekor = enIyiSkor(oyun.secim);
    const kok = new Group(), isikli = (renk, guc) => new MeshStandardMaterial({ color: 0x111111, emissive: renk, emissiveIntensity: guc, roughness: .6 });
    const siradaki = isikli(0xff1486, 3.2), sonraki = isikli(0xffa200, 1.5), uzaktaki = isikli(0xdfe8ff, .55);
    const direk = new Mesh(new CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, -.5, 0), new MeshBasicMaterial({ color: 0xff1486, transparent: true, opacity: .4 }));
    const dis = new Mesh(new TorusGeometry(1.28, .014, 6, 64), siradaki);
    const cemberler = halkalar.map(h => { const m = new Mesh(new TorusGeometry(h.r, Math.max(1.3, h.r * .065), 10, 72), uzaktaki); m.position.set(h.x, h.y, h.z); m.rotation.y = (180 - h.bas) * Math.PI / 180; kok.add(m); return m; });
    kok.add(direk, dis); oyun.sahne.add(kok);

    let sira = 0, kacan = 0, gecilen = 0, baslangicAni = null, zaman = 0, once = [...oyun.ucus.p]; const ara = [];
    const sure = () => (baslangicAni === null ? 0 : zaman - baslangicAni) + kacan * CEZA;
    const gorev = oyun.gorev = { metin: '', hedef: null, satirlar: [], sira: 0 };
    function boya() {
      cemberler.forEach((m, i) => { m.visible = i >= sira; m.material = i === sira ? siradaki : i === sira + 1 ? sonraki : uzaktaki; m.scale.setScalar(1); });
      const h = halkalar[sira]; direk.visible = dis.visible = !!h; if (!h) return;
      dis.position.copy(cemberler[sira].position); dis.rotation.y = cemberler[sira].rotation.y; direk.position.set(h.x, h.y - h.r, h.z); direk.scale.set(Math.max(.8, h.r * .035), Math.max(1, h.y - h.r - oyun.dunya.zemin(h.x, h.z)), Math.max(.8, h.r * .035));
      gorev.hedef = { x: h.x, y: h.y, z: h.z }; gorev.sira = sira;
    }
    function yazdir() {
      gorev.metin = sira === 0 ? 'İlk halkadan geç, süre başlasın' : `Halka ${Math.min(sira + 1, toplam)} / ${toplam}`;
      gorev.satirlar = [['Süre', sureYaz(sure())]];
      if (kacan) gorev.satirlar.push(['Kaçan', `${kacan} (+${kacan * CEZA} sn)`]);
      if (rekor) gorev.satirlar.push(['Rekor', sureYaz(rekor.deger)]);
    }
    function bitir() {
      const toplamSure = sure(), m = madalya(toplamSure, sinir, kacan, toplam), basarili = kacan * 2 <= toplam;
      const yeni = basarili && skorKaydet(oyun.secim, { deger: toplamSure, ara, madalya: m }, { kucukIyi: true });
      const satirlar = [['Süre', sureYaz(toplamSure)], ['Geçilen halka', `${gecilen} / ${toplam}`]];
      if (kacan) satirlar.push(['Ceza', `+${kacan * CEZA} sn`]);
      if (rekor) satirlar.push(['Önceki rekor', `${sureYaz(rekor.deger)} (${farkYaz(toplamSure - rekor.deger)})`]);
      satirlar.push(['Altın / gümüş / bronz', [sinir.altin, sinir.gumus, sinir.bronz].map(sureYaz).join(' / ')]);
      oyun.bitir({ basarili, baslik: m ? ADLAR[m] : basarili ? 'Parkur tamam' : 'Çok fazla halka kaçtı', madalya: m, rekor: yeni, satirlar });
    }
    const birakDinle = oyun.dinle('geriDonduruldu', () => { once = [...oyun.ucus.p]; });
    boya(); yazdir(); oyun.yay('gorev', gorev);
    return {
      adim(dt) {
        const u = oyun.ucus; zaman += dt; if (u.kaza || sira >= toplam) return;
        const sonuc = halkaGecisi(once, u.p, halkalar[sira]); once = [...u.p]; if (!sonuc) return;
        baslangicAni ??= zaman;
        if (sonuc === 'gecti') {
          gecilen++; ara[sira] = sure(); const fark = rekor?.ara?.[sira];
          oyun.yay('halka', { sira: sira + 1, toplam });
          if (sira > 0) oyun.yay('bildirim', { metin: Number.isFinite(fark) ? farkYaz(ara[sira] - fark) : sureYaz(ara[sira]), iyi: !(ara[sira] > fark) });
        } else { kacan++; oyun.yay('bildirim', { metin: `Halka kaçtı, +${CEZA} sn`, iyi: false }); }
        sira++; boya(); yazdir(); if (sira >= toplam) return bitir(); oyun.yay('gorev', gorev);
      },
      kare() { if (sira >= toplam) return; yazdir(); const nabiz = 1 + .05 * Math.sin(oyun.hava.zaman * 5); dis.scale.setScalar(halkalar[sira].r * nabiz); },
      birak() { birakDinle(); kok.removeFromParent(); kok.traverse(n => { n.geometry?.dispose(); n.material?.dispose(); }); sonraki.dispose(); uzaktaki.dispose(); siradaki.dispose(); },
    };
  },
};
