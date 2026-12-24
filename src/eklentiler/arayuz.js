// Menü, yükleme, duraklatma, kaza ve sonuç ekranları. Klavye, fare ve oyun koluyla gezilir.
import { oku, yaz, eksikModlar, enIyiSkor, sureYaz } from '../modlar/_puan.js';
import { haritaSimgesi, ucakSimgesi } from './_simgeler.js';
import STIL from './_stil.js';
import ATIF from '../../veri/ATIF.md';

const IPUCLARI = ['Aşağı ok burnu kaldırır, gerçek lövye gibi.', 'Stall uyarısında burnu indir, gaz ver.', 'İnişte flap aç, gazı kıs, pist eşiğini hedefle.', 'C ile kamera değiştir; 2 kokpit görünümü.', 'H göstergeyi gizler, manzara sana kalır.', 'Halka yarışında süre ilk halkada başlar.', 'Yardım açıkken tuşları bırakınca uçak kendini toplar.'];
const KAZA = { engel: k => `${k.ad ?? 'Bir engel'} ile çarpıştın.`, su: () => 'Suya indin.', sert: () => 'Yere çok sert çarptın.', govde: () => 'Gövde yere sürttü.' };
const TUSLAR = [['Gaz', 'W / S', 'Sağ / sol tetik'], ['Yunuslama ve yatış', 'Oklar (aşağı ok burnu kaldırır)', 'Sol çubuk'], ['Dümen', 'A / D', 'Sağ çubuk'], ['Flap aç / kapa', 'F / R', 'B / LB'], ['Fren', 'Boşluk ya da B', 'A'], ['İniş takımı', 'G', 'RB'], ['Kamera', 'C ya da 1–4, fareyle bak', 'X'], ['Uçuş yardımı', 'Y', 'Y'], ['Fareyle uçuş', 'N', 'Ayarlardan'], ['Göstergeyi gizle', 'H', 'Yön tuşu aşağı'], ['Duraklat', 'P ya da Esc', 'Start'], ['Baştan başla', 'Backspace', 'Back / Select']];
const AYARLAR = [['otomatikCozunurluk', 'Otomatik çözünürlük', 'Kare hızı düşerse görüntüyü küçültür'], ['yardim', 'Uçuş yardımı', 'Yatışı sınırlar, stall’dan korur, inişi yumuşatır'], ['tersYunus', 'Ters yunuslama', 'Yukarı ok burnu kaldırır'], ['fareUcus', 'Fareyle uçuş', 'İmleci ekran ortasından uzaklaştırdıkça döner']];
const kacis = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export default {
  ad: 'arayuz', sira: 10,
  kur(oyun) {
    const kok = document.getElementById('arayuz'), stil = document.createElement('style'); stil.textContent = STIL; document.head.append(stil);
    const ekran = document.createElement('main'); ekran.id = 'ekran'; kok.append(ekran);
    const bul = (liste, id) => liste.find(o => o.id === id) ?? liste[0];
    const kayitli = oku('secim'), secim = { harita: bul(oyun.haritalar, kayitli.harita).id, ucak: bul(oyun.ucaklar, kayitli.ucak).id, mod: bul(oyun.modlar, kayitli.mod).id, saat: Object.hasOwn(oyun.saatler, kayitli.saat) ? kayitli.saat : Object.keys(oyun.saatler)[0] };
    let sayfa = 'menu', acilis = 0, hata = '', kaza = null, sonuc = null, ipucu = 0;

    // Haritanın hangi modu desteklediği: tanımda `eksik` yazıyorsa ya da bir kez yüklenip görüldüyse
    const eksikMi = (harita, mod) => !!(bul(oyun.haritalar, harita).eksik?.includes(mod) || eksikModlar(harita).includes(mod));

    const secenek = (grup, id, ad, ic = '', ek = '', kapali = false) => `<button type="button" class="secenek ${grup}" data-grup="${grup}" data-id="${kacis(id)}" aria-pressed="${secim[grup] === id}"${kapali ? ' disabled' : ''}>${ic}<b>${kacis(ad)}</b>${ek ? `<small>${kacis(ek)}</small>` : ''}</button>`;
    const dugme = (is, ad, sinif = '') => `<button type="button" class="${sinif}" data-is="${is}">${ad}</button>`;
    const enIyiYazi = () => { const k = enIyiSkor(secim); if (!k) return ''; return secim.mod === 'yaris' ? `En iyi süren ${sureYaz(k.deger)}` : `En iyi puanın ${k.deger}`; };

    const SAYFALAR = {
      menu() {
        if (eksikMi(secim.harita, secim.mod)) secim.mod = oyun.modlar[0].id;
        const harita = bul(oyun.haritalar, secim.harita), mod = bul(oyun.modlar, secim.mod);
        return `<div class="pafta">
<header><h1>Şehir Kanatları</h1><nav>${dugme('kontroller', 'Kontroller', 'ince')}${dugme('ayarlar', 'Ayarlar', 'ince')}${dugme('kunye', 'Atıflar', 'ince')}</nav></header>
${hata ? `<p class="hata" role="alert">${kacis(hata)}</p>` : ''}
<section aria-label="Harita"><h2>Nereye uçuyoruz?</h2><div class="sira haritalar">${oyun.haritalar.map(h => secenek('harita', h.id, h.ad, haritaSimgesi(h.id))).join('')}</div><p class="aciklama">${kacis(harita.aciklama ?? '')}</p></section>
<div class="ikili">
<section aria-label="Uçak"><h2>Uçak</h2><div class="sira">${oyun.ucaklar.map(u => secenek('ucak', u.id, u.ad, ucakSimgesi(u.param.itki.tur), `seyir ${Math.round(u.param.seyirHizi * 3.6)} km/sa`)).join('')}</div><p class="aciklama">${kacis(bul(oyun.ucaklar, secim.ucak).aciklama ?? '')}</p></section>
<section aria-label="Görev ve saat"><h2>Görev</h2><div class="sira">${oyun.modlar.map(m => secenek('mod', m.id, m.ad, '', eksikMi(secim.harita, m.id) ? 'bu haritada yok' : '', eksikMi(secim.harita, m.id))).join('')}</div><p class="aciklama">${kacis(mod.aciklama ?? '')}</p>
<h2>Saat</h2><div class="sira">${Object.entries(oyun.saatler).map(([id, s]) => secenek('saat', id, s.ad)).join('')}</div></section>
</div>
<footer><p><strong>${kacis(harita.ad)}, ${kacis(bul(oyun.ucaklar, secim.ucak).ad)}, ${kacis(mod.ad.toLocaleLowerCase('tr'))}</strong><span>${enIyiYazi()}</span></p>${dugme('uc', 'Uçuşa başla', 'ana')}</footer></div>`;
      },
      ayarlar: () => `<div class="kart genis"><h2>Ayarlar</h2>
<h3>Görüntü kalitesi</h3><div class="sira">${Object.entries(oyun.kaliteler).map(([id, k]) => `<button type="button" class="secenek" data-kalite="${id}" aria-pressed="${oyun.ayar.kalite === id}"><b>${k.ad}</b></button>`).join('')}</div><p class="aciklama">Harita ayrıntısı bir sonraki uçuşta değişir.</p>
${AYARLAR.map(([ad, etiket, acik]) => `<button type="button" class="anahtar" role="switch" data-ayar="${ad}" aria-checked="${!!oyun.ayar[ad]}"><b>${etiket}</b><small>${acik}</small><i>${oyun.ayar[ad] ? 'Açık' : 'Kapalı'}</i></button>`).join('')}
${[['ses', 'Ses'], ['turbulans', 'Türbülans']].map(([ad, etiket]) => `<label class="kaydirac"><b>${etiket}</b><input type="range" min="0" max="1" step="0.1" value="${oyun.ayar[ad]}" data-aralik="${ad}"><output>%${Math.round(oyun.ayar[ad] * 100)}</output></label>`).join('')}
<footer>${dugme('geri', 'Geri', 'ana')}</footer></div>`,
      kontroller: () => `<div class="kart genis"><h2>Kontroller</h2><table><thead><tr><th>Ne yapar</th><th>Klavye ve fare</th><th>Oyun kolu</th></tr></thead><tbody>${TUSLAR.map(s => `<tr>${s.map(h => `<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table><footer>${dugme('geri', 'Geri', 'ana')}</footer></div>`,
      kunye: () => `<div class="kart genis"><h2>Atıflar</h2>${ATIF.match(/^> .+/gm).map(satir => `<p>${kacis(satir.slice(2))}</p>`).join('')}<footer>${dugme('geri', 'Geri', 'ana')}</footer></div>`,
      yukleme: () => `<div class="yukleme"><h2>${kacis(bul(oyun.haritalar, secim.harita).ad)}</h2><div class="rota" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i>${ucakSimgesi(bul(oyun.ucaklar, secim.ucak).param.itki.tur)}</div><p class="durum">Hazırlanıyor</p><p class="ipucu">${IPUCLARI[ipucu % IPUCLARI.length]}</p></div>`,
      duraklat: () => `<div class="kart"><h2>Duraklatıldı</h2>${dugme('devam', 'Uçuşa dön', 'ana')}${dugme('yeniden', 'Baştan başla')}${dugme('ayarlar', 'Ayarlar')}${dugme('kontroller', 'Kontroller')}${dugme('menu', 'Ana menü')}</div>`,
      kaza: () => `<div class="kart"><h2>Kaza</h2><p class="neden">${kacis(KAZA[kaza?.neden]?.(kaza) ?? 'Uçak hasar gördü.')}</p>${kaza ? `<dl><dt>Hız</dt><dd>${Math.round(kaza.hiz * 3.6)} km/sa</dd><dt>Düşey hız</dt><dd>${Math.abs(kaza.dikeyHiz).toFixed(1)} m/sn</dd></dl>` : ''}${dugme('yeniden', 'Yeniden dene', 'ana')}${dugme('menu', 'Ana menü')}</div>`,
      sonuc: () => `<div class="kart sonuc ${sonuc.basarili ? '' : 'basarisiz'}">${sonuc.madalya ? `<div class="madalya ${sonuc.madalya}" aria-hidden="true"></div>` : ''}<h2>${kacis(sonuc.baslik)}</h2>${sonuc.yildiz !== undefined ? `<p class="yildizlar" aria-label="3 yıldızdan ${sonuc.yildiz}">${[1, 2, 3].map(i => `<span class="${i <= sonuc.yildiz ? 'dolu' : ''}">★</span>`).join('')}</p>` : ''}${sonuc.puan !== undefined ? `<p class="puan">${sonuc.puan}<small> puan</small></p>` : ''}${sonuc.rekor ? '<p class="rekor">Yeni rekor</p>' : ''}<dl>${(sonuc.satirlar ?? []).map(([a, d]) => `<dt>${kacis(a)}</dt><dd>${kacis(d)}</dd>`).join('')}</dl>${dugme('yeniden', 'Tekrar uç', 'ana')}${dugme('menu', 'Ana menü')}</div>`,
    };

    const odaklanabilir = () => [...ekran.querySelectorAll('button:not(:disabled), input')];
    function ciz(odak) {
      const onceki = document.activeElement, iz = onceki && ekran.contains(onceki) ? ['data-grup', 'data-is', 'data-ayar', 'data-kalite', 'data-aralik', 'data-id'].filter(a => onceki.hasAttribute(a)).map(a => `[${a}="${CSS.escape(onceki.getAttribute(a))}"]`).join('') : '';
      ekran.hidden = !sayfa; ekran.dataset.sayfa = sayfa ?? ''; ekran.dataset.durum = oyun.durum; ekran.innerHTML = sayfa ? SAYFALAR[sayfa]() : '';
      if (!sayfa) return document.activeElement?.blur();
      (ekran.querySelector(odak || iz || 'button.ana') ?? odaklanabilir()[0])?.focus({ preventScroll: true });
    }
    function git(yeni, odak = 'button.ana') { sayfa = yeni; acilis = performance.now(); ciz(odak); }
    const kokSayfa = () => ({ menu: 'menu', duraklat: 'duraklat', kaza: 'kaza', sonuc: 'sonuc', yukleniyor: 'yukleme' })[oyun.durum] ?? null;
    const altSayfada = () => sayfa === 'ayarlar' || sayfa === 'kontroller' || sayfa === 'kunye';
    const geri = () => { if (altSayfada()) git(kokSayfa(), `[data-is="${sayfa}"]`); else if (sayfa === 'duraklat') oyun.devam(); };

    function ucur() {
      hata = ''; yaz('secim', secim); ipucu++;
      oyun.baslat({ ...secim }).catch(() => {});
    }
    const ISLER = { uc: ucur, geri, devam: () => oyun.devam(), yeniden: () => oyun.yenidenBasla(), menu: () => oyun.menuyeDon(), ayarlar: () => git('ayarlar'), kontroller: () => git('kontroller', '[data-is="geri"]'), kunye: () => git('kunye', '[data-is="geri"]') };
    ekran.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      // uçuşta basılı kalan Boşluk/Enter, yeni açılan ekranda düğmeyi tetiklemesin
      if (e.detail === 0 && e.isTrusted && performance.now() - acilis < 350) return;
      const d = b.dataset;
      if (d.grup) { secim[d.grup] = d.id; hata = ''; yaz('secim', secim); ciz(); }
      else if (d.kalite) { oyun.ayarla({ kalite: d.kalite }); ciz(); }
      else if (d.ayar) { oyun.ayarla({ [d.ayar]: !oyun.ayar[d.ayar] }); ciz(); }
      else ISLER[d.is]?.();
    });
    ekran.addEventListener('input', e => { const ad = e.target.dataset.aralik; if (!ad) return; oyun.ayarla({ [ad]: +e.target.value }); e.target.nextElementSibling.textContent = `%${Math.round(e.target.value * 100)}`; });

    /** Ok yönündeki en yakın öğeye odaklanır. */
    function gez(dx, dy) {
      const liste = odaklanabilir(), simdiki = document.activeElement; if (!liste.includes(simdiki)) return liste[0]?.focus();
      if (simdiki.type === 'range' && dx) { simdiki.value = +simdiki.value + dx * .1; return simdiki.dispatchEvent(new Event('input', { bubbles: true })); }
      const orta = o => { const k = o.getBoundingClientRect(); return { x: k.x + k.width / 2, y: k.y + k.height / 2, k }; }, a = orta(simdiki); let enIyi = null, enAz = Infinity;
      for (const o of liste) {
        if (o === simdiki) continue; const b = orta(o), ileri = dx ? (b.x - a.x) * dx : (b.y - a.y) * dy; if (ileri < 4) continue;
        const bosluk = dx ? Math.max(0, b.k.top - a.k.bottom, a.k.top - b.k.bottom) : Math.max(0, b.k.left - a.k.right, a.k.left - b.k.right), yan = dx ? Math.abs(b.y - a.y) : Math.abs(b.x - a.x), puan = ileri + bosluk * 4 + yan * .3;
        if (dx && bosluk > 0) continue; if (puan < enAz) { enAz = puan; enIyi = o; }
      }
      enIyi?.focus(); // kenarda odak yerinde kalır
    }
    const YONLER = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    addEventListener('keydown', e => {
      if (!sayfa || sayfa === 'yukleme' || e.ctrlKey || e.altKey || e.metaKey) return;
      if (YONLER[e.code]) { e.preventDefault(); if (performance.now() - acilis > 250 || !e.repeat) gez(...YONLER[e.code]); }
      else if (altSayfada() && (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyP')) { e.preventDefault(); e.stopImmediatePropagation(); geri(); }
    }, true);

    // oyun kolu: yön tuşu / sol çubuk gezinir, A seçer, B geri, menüde Start uçurur
    let kolOnce = {}, tekrar = 0;
    function kol(dt) {
      const k = [...(navigator.getGamepads?.() ?? [])].find(g => g?.connected); if (!k) return;
      const bas = i => !!k.buttons[i]?.pressed, x = (bas(15) || k.axes[0] > .6 ? 1 : 0) - (bas(14) || k.axes[0] < -.6 ? 1 : 0), y = (bas(13) || k.axes[1] > .6 ? 1 : 0) - (bas(12) || k.axes[1] < -.6 ? 1 : 0);
      const simdi = { a: bas(0), b: bas(1), start: bas(9), yon: x || y ? `${x},${y}` : '' }, once = kolOnce; kolOnce = simdi;
      if (!sayfa || sayfa === 'yukleme') return;
      if (simdi.yon) { tekrar -= dt; if (simdi.yon !== once.yon || tekrar <= 0) { tekrar = simdi.yon !== once.yon ? .4 : .14; gez(x, x ? 0 : y); } }
      if (performance.now() - acilis < 250) return;
      if (simdi.a && !once.a) document.activeElement?.click?.();
      else if (simdi.b && !once.b) geri();
      else if (simdi.start && !once.start && sayfa === 'menu') ucur();
    }

    oyun.dinle('durum', ({ durum }) => { if (durum === 'kaza') { kaza = null; } if (durum !== 'sonuc') git(kokSayfa()); });
    oyun.dinle('kaza', k => { kaza = k; if (sayfa === 'kaza') ciz(); });
    oyun.dinle('sonuc', s => { sonuc = s; git('sonuc'); });
    oyun.dinle('hata', ({ ileti }) => {
      // halkası ya da pisti olmayan harita: modu o haritada seçilemez yap
      if (/^Bu haritada .* yok\./.test(ileti)) yaz('eksik', { ...oku('eksik'), [secim.harita]: [...eksikModlar(secim.harita), secim.mod] });
      hata = 'Uçuş açılamadı: ' + ileti; if (sayfa === 'menu') ciz();
    });
    oyun.dinle('basladi', ({ secim: s }) => {
      const eksik = oyun.modlar.filter(m => m.uygun && !m.uygun(oyun.dunya)).map(m => m.id);
      yaz('eksik', { ...oku('eksik'), [s.harita]: eksik });
    });
    oyun.dinle('yukleme', ({ oran, metin }) => {
      if (sayfa !== 'yukleme') return;
      const rota = ekran.querySelector('.rota'); rota.style.setProperty('--oran', oran); rota.setAttribute('aria-valuenow', Math.round(oran * 100)); if (metin) ekran.querySelector('.durum').textContent = metin;
    });
    git('menu');
    return { kare: kol };
  },
};
