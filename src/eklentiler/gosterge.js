// Uçuş göstergeleri: tek tuvale çizilir (kare başına DOM güncellemesi yok). Macenta = hedef ve rota.
import { Vector3 } from 'three';
import { oku, yaz } from '../modlar/_puan.js';

const AK = '#ffffff', MACENTA = '#ff4fae', AMBER = '#ffb000', GOLGE = '#06101ecc', PANEL = '#0a162a8c';
const YAZI = 'Bahnschrift,"DIN Alternate","Segoe UI",sans-serif', DER = Math.PI / 180;
const ANA_YONLER = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' };
const nokta = new Vector3();

export default {
  ad: 'gosterge', sira: 20,
  kur(oyun) {
    const tuval = document.createElement('canvas'), duyuru = document.createElement('p'); tuval.id = 'gosterge';
    tuval.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
    duyuru.setAttribute('role', 'status'); duyuru.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none';
    document.getElementById('arayuz').append(tuval, duyuru);
    const c = tuval.getContext('2d');
    let gizli = false, bildirim = null, disarida = false, harita = null, ilkUcus = !oku('ipucu').goruldu, ucusSuresi = 0, W = 0, H = 0;

    const bildir = (metin, iyi = true, sn = 2.5) => { bildirim = { metin, iyi, kalan: sn }; duyuru.textContent = metin; };
    oyun.dinle('bildirim', b => bildir(b.metin, b.iyi));
    oyun.dinle('komut', ({ ad }) => {
      if (ad === 'gosterge') { gizli = !gizli; if (gizli) bildir('Gösterge gizli, H ile aç'); }
      else if (ad === 'yardim') bildir(oyun.ayar.yardim ? 'Uçuş yardımı açık' : 'Uçuş yardımı kapalı', oyun.ayar.yardim);
      else if (ad === 'fareUcus') bildir(oyun.ayar.fareUcus ? 'Fareyle uçuş açık' : 'Fareyle uçuş kapalı');
    });
    oyun.dinle('sinir', ({ disari }) => { disarida = disari; });
    oyun.dinle('geriDonduruldu', () => bildir('Harita sınırından geri döndürüldün', false));
    oyun.dinle('basladi', () => { bildirim = null; disarida = false; ucusSuresi = 0; harita = null; duyuru.textContent = ''; });
    oyun.dinle('durum', ({ durum }) => { if (ilkUcus && (durum === 'menu' || durum === 'sonuc') && ucusSuresi > 20) { ilkUcus = false; yaz('ipucu', { goruldu: true }); } });

    // --- çizim yardımcıları (tasarım birimi: 1280x720)
    function yazi(metin, x, y, boy = 16, renk = AK, hiza = 'center', kalin = 600) {
      c.font = `${kalin} ${boy}px ${YAZI}`; c.textAlign = hiza; c.textBaseline = 'middle'; c.lineWidth = Math.max(3, boy / 6); c.strokeStyle = GOLGE; c.lineJoin = 'round'; c.strokeText(metin, x, y); c.fillStyle = renk; c.fillText(metin, x, y);
    }
    function cizgi(noktalar, renk = AK, kalinlik = 2, kapali = false) {
      c.beginPath(); noktalar.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (kapali) c.closePath();
      c.lineWidth = kalinlik + 2.5; c.strokeStyle = GOLGE; c.stroke(); c.lineWidth = kalinlik; c.strokeStyle = renk; c.stroke();
    }
    const panel = (x, y, en, boy) => { c.fillStyle = PANEL; c.fillRect(x, y, en, boy); };

    function serit(x, y, deger, baslik, birim, adim, sag) { // kayan hız / irtifa şeridi
      const en = 74, boy = 210, s = sag ? 1 : -1, ic = x - s * en / 2, olcek = 22 / adim;
      panel(x - en / 2, y - boy / 2, en, boy); c.save(); c.beginPath(); c.rect(x - en / 2, y - boy / 2, en, boy); c.clip();
      for (let v = Math.floor(deger / adim - 6) * adim; v <= deger + 6 * adim; v += adim) { if (v < 0) continue; const yy = y + (deger - v) * olcek, buyuk = Math.round(v / adim) % 2 === 0; cizgi([[ic, yy], [ic + s * (buyuk ? 10 : 6), yy]], '#ffffffaa', 1.5); if (buyuk) yazi(String(v), ic + s * 15, yy, 13, '#dbe4f2', sag ? 'left' : 'right', 400); }
      c.restore();
      c.fillStyle = '#06101ee6'; c.fillRect(x - en / 2 - 4, y - 19, en + 8, 38); cizgi([[x - en / 2 - 4, y - 19], [x + en / 2 + 4, y - 19], [x + en / 2 + 4, y + 19], [x - en / 2 - 4, y + 19]], AK, 1.5, true);
      yazi(String(Math.round(deger)), x, y + 1, 26); yazi(baslik, x, y - boy / 2 - 25, 15); yazi(birim, x, y - boy / 2 - 9, 12, '#c3cfe2', 'center', 400);
    }

    function yonSeridi(u, hedef) {
      const x = W / 2, y = 34, en = 420, olcek = en / 100; panel(x - en / 2, y - 18, en, 36);
      c.save(); c.beginPath(); c.rect(x - en / 2, y - 20, en, 40); c.clip();
      for (let a = Math.ceil((u.yon - 52) / 5) * 5; a <= u.yon + 52; a += 5) { const d = ((a % 360) + 360) % 360, xx = x + (a - u.yon) * olcek; cizgi([[xx, y + 18], [xx, y + (a % 15 ? 12 : 8)]], '#ffffffbb', 1.5); if (d % 30 === 0 || ANA_YONLER[d]) yazi(ANA_YONLER[d] ?? String(d / 10), xx, y - 4, ANA_YONLER[d] ? 17 : 13, ANA_YONLER[d] ? AK : '#c3cfe2'); }
      c.restore();
      if (hedef) { const kerteriz = Math.atan2(hedef.x - u.p[0], u.p[2] - hedef.z) / DER, fark = ((kerteriz - u.yon + 540) % 360) - 180, xx = x + Math.max(-50, Math.min(50, fark)) * olcek; c.fillStyle = MACENTA; c.beginPath(); c.moveTo(xx, y + 19); c.lineTo(xx - 7, y + 29); c.lineTo(xx + 7, y + 29); c.fill(); }
      cizgi([[x - 7, y - 26], [x, y - 17], [x + 7, y - 26]], AMBER, 2.5); yazi(`${String(Math.round(u.yon) % 360).padStart(3, '0')}°`, x + en / 2 + 30, y, 17);
    }

    function yapayUfuk(u, x, y, r) {
      c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x, y); c.rotate(-u.yatis * DER); const kay = Math.max(-60, Math.min(60, u.yunus)) * r / 28;
      c.fillStyle = '#2f78c4e0'; c.fillRect(-2 * r, -5 * r + kay, 4 * r, 5 * r); c.fillStyle = '#7d5630e0'; c.fillRect(-2 * r, kay, 4 * r, 5 * r);
      cizgi([[-r, kay], [r, kay]], AK, 2);
      for (let a = -30; a <= 30; a += 10) if (a) { const yy = kay - a * r / 28; cizgi([[-14, yy], [14, yy]], '#ffffffcc', 1.2); }
      c.restore();
      c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 2.5; c.strokeStyle = '#06101e'; c.stroke();
      for (const a of [-60, -30, 0, 30, 60]) { const s = Math.sin(a * DER), k = Math.cos(a * DER); cizgi([[x + s * r, y - k * r], [x + s * (r + 7), y - k * (r + 7)]], AK, 1.5); }
      const s = Math.sin(-u.yatis * DER), k = Math.cos(-u.yatis * DER); c.fillStyle = AMBER; c.beginPath(); c.arc(x + s * (r - 6), y - k * (r - 6), 3.5, 0, 7); c.fill();
      cizgi([[x - 30, y], [x - 11, y], [x, y + 8], [x + 11, y], [x + 30, y]], AMBER, 3);
    }

    function motorPaneli(u, x, y) {
      panel(x, y, 190, 132);
      const satir = (ad, deger, yy, renk = AK) => { yazi(ad, x + 12, yy, 14, '#c3cfe2', 'left', 400); yazi(deger, x + 178, yy, 15, renk, 'right'); };
      satir('Gaz', `%${Math.round(u.gaz * 100)}`, y + 16); c.fillStyle = '#ffffff33'; c.fillRect(x + 12, y + 29, 166, 6); c.fillStyle = AK; c.fillRect(x + 12, y + 29, 166 * u.gaz, 6);
      satir('Flap', `%${Math.round(u.flap * 100)}`, y + 52);
      const toplanir = oyun.ucakTanimi.param.takim.toplanir, takim = !toplanir ? 'sabit' : u.takim > .99 ? 'açık' : u.takim < .01 ? 'toplu' : 'hareket ediyor';
      satir('İniş takımı', takim, y + 73, toplanir && u.takim > .99 ? '#7dffa0' : AK);
      satir('Fren', u.fren > .05 ? 'basılı' : 'boş', y + 94, u.fren > .05 ? AMBER : AK);
      satir(oyun.ayar.yardim ? 'G, yardım açık' : 'G, yardım kapalı', (Math.round(u.g * 10) / 10 || 0).toFixed(1), y + 115, Math.abs(u.g) > oyun.ucakTanimi.param.gSiniri * .85 ? AMBER : AK);
    }

    function kokpitSatiri(u, x, y) { // dagci/gezgin kokpitinde kendi kadranında olmayan durumlar
      const en = 244, boy = 30, cy = y + boy / 2, fren = u.fren > .05, g = (Math.round(u.g * 10) / 10 || 0).toFixed(1), gYuksek = Math.abs(u.g) > oyun.ucakTanimi.param.gSiniri * .85;
      panel(x, y, en, boy); c.fillStyle = '#ffffff2e'; c.fillRect(x + 82, y + 6, 1, boy - 12); c.fillRect(x + 142, y + 6, 1, boy - 12);
      yazi(fren ? 'FREN' : 'Fren boş', x + 41, cy, 13, fren ? AMBER : '#c3cfe2', 'center', fren ? 700 : 400);
      yazi(`G ${g}`, x + 112, cy, 13, gYuksek ? AMBER : AK, 'center', 600);
      yazi(oyun.ayar.yardim ? 'Yardım açık' : 'Yardım kapalı', x + 193, cy, 13, oyun.ayar.yardim ? AK : '#c3cfe2', 'center', 400);
    }

    function haritaHazirla() { // zemin/su kuzey yukarı bir kez boyanır
      const D = oyun.dunya, n = 320, yari = D.sinir + 800, t = document.createElement('canvas'); t.width = t.height = n; const g = t.getContext('2d'), veri = g.createImageData(n, n), zemin = D.zemin, su = oyun.ortam.su;
      for (let j = 0, i4 = 0; j < n; j++) for (let i = 0; i < n; i++, i4 += 4) {
        const x = (i + .5) / n * 2 * yari - yari, z = (j + .5) / n * 2 * yari - yari, ic = !su(x, z), h = ic ? zemin(x, z) : 0, golge = ic ? Math.max(-30, Math.min(30, (h - zemin(x + 60, z + 60)) * .9)) : 0, k = Math.min(1, Math.max(0, h / 900));
        const renk = ic ? [96 + 80 * k + golge, 118 + 40 * k + golge, 84 + 50 * k + golge] : [38, 84, 126]; veri.data.set([...renk, 255], i4);
      }
      g.putImageData(veri, 0, 0); harita = { resim: t, yari, dunya: D };
    }
    function kucukHarita(u, x, y, r) {
      if (harita?.dunya !== oyun.dunya) haritaHazirla();
      const D = oyun.dunya, menzil = Math.max(1800, oyun.ucakTanimi.param.seyirHizi * 30), o = r / menzil, a = -u.yon * DER;
      c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = '#26547e'; c.fillRect(x - r, y - r, 2 * r, 2 * r);
      c.translate(x, y); c.rotate(a); c.scale(o, o); c.translate(-u.p[0], -u.p[2]); c.drawImage(harita.resim, -harita.yari, -harita.yari, 2 * harita.yari, 2 * harita.yari);
      c.lineCap = 'butt';
      for (const p of D.pistler ?? []) { const dx = Math.sin(p.bas * DER) * p.uzunluk / 2, dz = -Math.cos(p.bas * DER) * p.uzunluk / 2; c.beginPath(); c.moveTo(p.x - dx, p.z - dz); c.lineTo(p.x + dx, p.z + dz); c.strokeStyle = AK; c.lineWidth = 3.5 / o; c.stroke(); }
      const sira = oyun.gorev?.sira;
      if (sira !== undefined && D.halkalar) { const kalan = D.halkalar.slice(sira); c.beginPath(); c.moveTo(u.p[0], u.p[2]); for (const h of kalan) c.lineTo(h.x, h.z); c.strokeStyle = MACENTA; c.lineWidth = 1.5 / o; c.stroke(); kalan.forEach((h, i) => { c.beginPath(); c.arc(h.x, h.z, (i ? 3 : 5) / o, 0, 7); c.fillStyle = i ? AMBER : MACENTA; c.fill(); }); }
      c.restore();
      const h = oyun.gorev?.hedef; if (h) { const dx = h.x - u.p[0], dz = h.z - u.p[2], ex = (dx * Math.cos(a) - dz * Math.sin(a)) * o, ey = (dx * Math.sin(a) + dz * Math.cos(a)) * o, m = Math.hypot(ex, ey), k = m > r - 6 ? (r - 6) / m : 1; c.fillStyle = MACENTA; c.beginPath(); c.arc(x + ex * k, y + ey * k, 5, 0, 7); c.fill(); c.lineWidth = 1.5; c.strokeStyle = AK; c.stroke(); }
      c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 2.5; c.strokeStyle = '#06101e'; c.stroke();
      c.fillStyle = AMBER; c.strokeStyle = GOLGE; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 6, y + 7); c.lineTo(x, y + 3); c.lineTo(x - 6, y + 7); c.closePath(); c.stroke(); c.fill();
      yazi('K', x + Math.sin(a) * (r + 1), y - Math.cos(a) * (r + 1), 14);
    }

    function hedefIsareti(u, hedef) {
      const k = oyun.kamera.nesne; nokta.set(hedef.x, hedef.y, hedef.z).applyMatrix4(k.matrixWorldInverse); const onde = nokta.z < 0; nokta.applyMatrix4(k.projectionMatrix);
      let x = (nokta.x + 1) / 2 * W, y = (1 - nokta.y) / 2 * H; const uzaklik = Math.hypot(hedef.x - u.p[0], hedef.y - u.p[1], hedef.z - u.p[2]), yazili = uzaklik > 995 ? `${(uzaklik / 1000).toFixed(1)} km` : `${Math.round(uzaklik / 10) * 10} m`;
      const pay = 80;
      if (onde && x > pay && x < W - pay && y > pay && y < H - pay) { cizgi([[x, y - 13], [x + 13, y], [x, y + 13], [x - 13, y]], MACENTA, 2.5, true); yazi(yazili, x, y - 26, 15); return; }
      let dx = x - W / 2, dy = y - H / 2; if (!onde) { dx = dx > 0 ? -1 : 1; dy = 0; } // arkadaysa hangi yana dönüleceğini göster
      const t = Math.min((W / 2 - pay) / Math.max(Math.abs(dx), 1e-3), (H / 2 - pay - 20) / Math.max(Math.abs(dy), 1e-3)), aci = Math.atan2(dy, dx); x = W / 2 + dx * t; y = H / 2 + dy * t;
      c.save(); c.translate(x, y); c.rotate(aci); c.fillStyle = MACENTA; c.strokeStyle = GOLGE; c.lineWidth = 3; c.beginPath(); c.moveTo(20, 0); c.lineTo(-8, -13); c.lineTo(-1, 0); c.lineTo(-8, 13); c.closePath(); c.stroke(); c.fill(); c.restore();
      yazi(yazili, x - Math.cos(aci) * 40, y - Math.sin(aci) * 24, 15);
    }

    function suzulus(s, alt) { // ILS benzeri: elmas neredeyse, oraya uç
      const sinirla = v => Math.max(-1, Math.min(1, v)), x = W / 2 + 225, y = H / 2;
      const elmas = (ex, ey) => { c.fillStyle = MACENTA; c.strokeStyle = GOLGE; c.lineWidth = 3; c.beginPath(); c.moveTo(ex, ey - 8); c.lineTo(ex + 8, ey); c.lineTo(ex, ey + 8); c.lineTo(ex - 8, ey); c.closePath(); c.stroke(); c.fill(); };
      for (const i of [-2, -1, 1, 2]) { c.beginPath(); c.arc(x, y + i * 35, 3.5, 0, 7); c.arc(W / 2 + i * 45, H / 2 + alt, 3.5, 0, 7); c.fillStyle = AK; c.fill(); }
      cizgi([[x - 12, y], [x + 12, y]], AK); cizgi([[W / 2, H / 2 + alt - 12], [W / 2, H / 2 + alt + 12]], AK);
      elmas(x, y + sinirla(s.dikey) * 70); elmas(W / 2 - sinirla(s.yatay) * 90, H / 2 + alt);
    }

    function gorevPaneli(g) {
      if (!g?.metin) return; c.font = `600 17px ${YAZI}`; const en = Math.max(230, c.measureText(g.metin).width + 30), satirlar = g.satirlar ?? [];
      panel(20, 20, en, 40 + satirlar.length * 24); c.fillStyle = MACENTA; c.fillRect(20, 20, 4, 40 + satirlar.length * 24);
      yazi(g.metin, 36, 40, 17, AK, 'left'); satirlar.forEach(([ad, deger], i) => { yazi(ad, 36, 68 + i * 24, 14, '#c3cfe2', 'left', 400); yazi(deger, 20 + en - 12, 68 + i * 24, ad === 'Süre' ? 22 : 15, AK, 'right'); });
    }

    function ipucuMetni(u) {
      if (!ilkUcus || ucusSuresi > 90) return null;
      if (u.yerde && u.yerHizi < 8 && u.gaz < .5) return 'W ile gaz ver';
      if (u.yerde && u.hiz < oyun.stallHizi() * 1.15) return 'Hızlan, pistte kal';
      if (u.yerde) return 'Kalkış için aşağı oka dokun';
      if (ucusSuresi < 14) return 'Oklar: yatış ve yunuslama. A / D: dümen';
      if (u.yukseklik < 120) return 'İniş için: F flap, S gazı kıs, Boşluk fren';
      if (ucusSuresi < 28) return 'C: kamera. H: göstergeyi gizle. P: duraklat';
      return null;
    }

    function kare(dt) {
      const u = oyun.ucus, goster = u && (oyun.durum === 'ucus' || oyun.durum === 'duraklat'), oran = Math.min(devicePixelRatio, 2), en = Math.round(innerWidth * oran), boy = Math.round(innerHeight * oran);
      if (tuval.width !== en || tuval.height !== boy) { tuval.width = en; tuval.height = boy; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, en, boy); if (!goster) return;
      const olcek = Math.max(.75, Math.min(innerWidth / 1280, innerHeight / 720)); W = innerWidth / olcek; H = innerHeight / olcek; c.setTransform(olcek * oran, 0, 0, olcek * oran, 0, 0);
      if (oyun.durum === 'ucus') { ucusSuresi += dt; if (bildirim && (bildirim.kalan -= dt) <= 0) bildirim = null; }
      if (bildirim) yazi(bildirim.metin, W / 2, 170, 24, bildirim.iyi ? AK : AMBER);
      if (gizli) return;
      const g = oyun.gorev;
      yonSeridi(u, g?.hedef);
      serit(W / 2 - 360, H / 2, u.hiz * 3.6, 'Hız', 'km/sa', 20, false);
      serit(W / 2 + 360, H / 2, Math.max(0, u.irtifa), 'İrtifa', 'm', 20, true);
      const vs = u.dikeyHiz, vx = W / 2 + 418; panel(vx - 6, H / 2 - 70, 12, 140); c.fillStyle = vs < -6 ? AMBER : AK; const b = Math.max(-70, Math.min(70, vs * 5)); c.fillRect(vx - 4, H / 2 - Math.max(0, b), 8, Math.abs(b)); cizgi([[vx - 9, H / 2], [vx + 9, H / 2]]); yazi(`${vs > .05 ? '+' : ''}${(Math.round(vs * 10) / 10 || 0).toFixed(1)}`, vx + 4, H / 2 + 86, 14); yazi('m/sn', vx + 4, H / 2 + 102, 11, '#c3cfe2', 'center', 400);
      const kokpitte = oyun.kamera.mod === 'kokpit'; // uçağın kendi göstergeleri görünür kalsın
      if (!kokpitte) { yapayUfuk(u, W / 2, H - 82, 60); motorPaneli(u, 20, H - 152); }
      else if (oyun.ucakTanimi.param.itki.tur !== 'jet') kokpitSatiri(u, 20, H - 48);
      kucukHarita(u, W - 112, H - 112, 92);
      gorevPaneli(g);
      if (g?.suzulus) suzulus(g.suzulus, kokpitte ? -88 : 135);
      if (g?.hedef) hedefIsareti(u, g.hedef);
      // uyarılar
      const uyarilar = [], stall = !u.yerde && (u.stall || u.hiz < oyun.stallHizi() * 1.08), inisHali = u.takim > .9 && u.flap > .1 || oyun.secim.mod === 'inis';
      if (stall) uyarilar.push('STALL: burnu indir, gaz ver');
      if (!u.yerde && !inisHali && u.yukseklik < 80 && vs < -4) uyarilar.push('Alçak irtifa: yüksel');
      else if (!u.yerde && u.yukseklik < 60 && vs < -5) uyarilar.push('Çok hızlı alçalıyorsun');
      if (disarida) uyarilar.push('Harita sınırı: geri dön');
      const atla = g?.suzulus && kokpitte ? 34 : 0; // ilk kutudan sonrakiler süzülüş çizgisinin (H/2 - 88) altına iner
      uyarilar.forEach((m, i) => { c.font = `700 24px ${YAZI}`; const w = c.measureText(m).width + 36, y = H / 2 - 130 + i * 44 + (i && atla); c.fillStyle = AMBER; c.fillRect(W / 2 - w / 2, y - 18, w, 36); c.fillStyle = '#14100a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(m, W / 2, y + 1); });
      if (uyarilar[0] && duyuru.textContent !== uyarilar[0]) duyuru.textContent = uyarilar[0];
      const ipucu = ipucuMetni(u); if (ipucu) yazi(ipucu, W / 2, kokpitte ? 125 : H - 180, 18);
    }
    return { kare };
  },
};
