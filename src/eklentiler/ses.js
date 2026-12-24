// Bütün sesler WebAudio ile kodla üretilir. sesKur() canlı ve çevrimdışı (arac/ses-dok.mjs) aynı yoldan çalışır.
const sinirla = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
let tohum = 7; const rast = () => (tohum = (tohum * 16807) % 2147483647) / 2147483647;

function tampon(ctx, sn, is) { const b = ctx.createBuffer(1, Math.round(sn * ctx.sampleRate), ctx.sampleRate); is(b.getChannelData(0), ctx.sampleRate); return b; }
/** Döngü tıklamasız: fazladan üretilen kuyruk başa çapraz geçirilir. */
function gurultu(ctx, sn, kahve) {
  return tampon(ctx, sn, (d, hz) => { const g = hz / 10 | 0, ham = new Float32Array(d.length + g); let s = 0; for (let i = 0; i < ham.length; i++) { const w = rast() * 2 - 1; ham[i] = kahve ? (s = (s + .02 * w) / 1.02) * 3.5 : w; }
    d.set(ham.subarray(0, d.length)); for (let i = 0; i < g; i++) d[i] = ham[i] * (i / g) + ham[d.length + i] * (1 - i / g); });
}

const DEVIR_REF = 20; // motor tamponlarının kaydedildiği devir (tur/sn); çalma hızı = gerçek devir / DEVIR_REF
/** Dört zamanlı motor: her silindirin gücü, zamanı ve egzoz hışırtısı biraz farklı; iki turda bir döngü. */
function atesleme(ctx, silindir, yumusak = 0) {
  return tampon(ctx, 4, (d, hz) => {
    const guc = Array.from({ length: silindir }, () => .72 + .56 * rast()), kayma = guc.map(() => (rast() - .5) * .002), aralik = 2 / DEVIR_REF / silindir;
    const at = .0009 + yumusak * .0014, dus = .0026 + yumusak * .0032, nef = .95 + yumusak * .6;
    for (let n = 0; n < Math.round(4 / aralik); n++) {
      const bas = Math.round((n * aralik + kayma[n % silindir] + (rast() - .5) * .0016) * hz), g = guc[n % silindir] * (.8 + .4 * rast()); let nefes = 0;
      for (let i = 0; i < .05 * hz; i++) { const t = i / hz; nefes += (.42 - yumusak * .12) * (rast() * 2 - 1 - nefes); d[(bas + i + d.length) % d.length] += g * (t / at * Math.exp(1 - t / at) - .3 * t / dus * Math.exp(1 - t / dus) + nef * nefes * Math.exp(-t / (.009 + yumusak * .004))) * .58; }
    }
  });
}
/** Pala geçişi: tur başına palaSayisi vuruş, her pala biraz farklı; ortalaması sıfır. Genlik kipini de bu sürer. */
function palaVurusu(ctx, pala) {
  return tampon(ctx, 1, (d, hz) => { const guc = Array.from({ length: pala }, () => .7 + .6 * rast()); let ort = 0; for (let i = 0; i < d.length; i++) { const f = i / hz * DEVIR_REF * pala; ort += d[i] = guc[Math.round(f) % pala] * (.5 + .5 * Math.cos(6.2832 * f)) ** 2.5; } ort /= d.length; for (let i = 0; i < d.length; i++) d[i] -= ort; });
}

/** Sesin oyundan okuduğu her şey; kayıt ve döküm de bunu kullanır. */
export function sesDurumu(oyun) {
  const u = oyun.ucus, d = oyun.durum, P = oyun.ucakTanimi?.param;
  if (!u || !P || d === 'menu' || d === 'yukleniyor') return { acik: false };
  const k = oyun.kamera.nesne.position, p = oyun.poz.konum, mesafe = oyun.kamera.mod === 'gecis' || oyun.kamera.mod === 'sabit' ? k.distanceTo(p) : 0;
  const vr = mesafe ? ((p.x - k.x) * u.v[0] + (p.y - k.y) * u.v[1] + (p.z - k.z) * u.v[2]) / Math.max(mesafe, 1) : 0, vs = oyun.stallHizi();
  return { acik: d !== 'duraklat', tur: oyun.ucakTanimi.id, jet: P.itki.tur === 'jet', calisiyor: !u.kaza, devir: u.devir, hiz: u.hiz, seyir: P.seyirHizi, alfa: u.alfa * 180 / Math.PI, flap: u.flap, takim: u.takim,
    uyari: !u.yerde && !u.kaza && u.hiz > 8 && (u.stall || u.alfa * 180 / Math.PI > P.stallAci - 3.5 || u.hiz < 1.1 * vs), yerde: u.yerde && !u.kaza, yerHizi: u.yerHizi, pistte: u.pistte, fren: u.fren,
    kokpit: oyun.kamera.mod === 'kokpit', mesafe, vr, ses: oyun.ayar.ses };
}

export function sesKur(ctx, cikis = ctx.destination) {
  const G = (v, h) => { const g = ctx.createGain(); g.gain.value = v; if (h) g.connect(h); return g; };
  const F = (tip, f, h, q = .7, kazanc = 0) => { const b = ctx.createBiquadFilter(); b.type = tip; b.frequency.value = f; b.Q.value = q; b.gain.value = kazanc; if (h) b.connect(h); return b; };
  const O = (tip, f, h) => { const o = ctx.createOscillator(); o.type = tip; o.frequency.value = f; if (h) o.connect(h); o.start(); return o; };
  const dongu = (b, h, hiz = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = hiz; if (h) s.connect(h); s.start(); return s; };
  const beyaz = gurultu(ctx, 4), kahve = gurultu(ctx, 6, true);

  // çıkış: ana ses -> sıkıştırıcı -> yumuşak sınırlayıcı. Biçimleyici ±1 dışını sert keser; bu yüzden giriş 8'e bölünür, eğri ±8'i kapsar (tanh .9'u aşamaz)
  const egri = ctx.createWaveShaper(), sinir = G(1 / 8, egri); egri.curve = Float32Array.from({ length: 8193 }, (_, i) => .9 * Math.tanh((i / 4096 - 1) * 8 / .9)); egri.connect(cikis);
  const sik = ctx.createDynamicsCompressor(); sik.threshold.value = -14; sik.knee.value = 18; sik.ratio.value = 3; sik.attack.value = .006; sik.release.value = .25; sik.connect(F('highpass', 24, sinir));
  const ana = G(0, sik), kabin = F('lowpass', 18000, ana), efekt = G(1, kabin), temasYolu = G(1, efekt), uyariYolu = G(1, ana), cinlama = G(.8, ana), surekli = G(0, kabin), motorYolu = G(1, surekli);
  // açık alan yankısı: yalnız çarpma sesleri gider, kuyruğu doğal söner
  const yanki = ctx.createConvolver(); yanki.buffer = tampon(ctx, 3.4, (d, hz) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / hz; y += (.5 * Math.exp(-t * 1.6) + .05) * (rast() * 2 - 1 - y); d[i] = y * Math.exp(-t * 1.35) * Math.min(1, t / .02) * Math.min(1, (3.4 - t) / .3); } });
  const carpma = G(1, efekt); carpma.connect(yanki); yanki.connect(G(1.5, efekt));

  // pervaneli: silindir ateşlemesi + pala vuruşu; ikisi aynı devire kilitli, düzensiz egzoz ve hava gürültüsüyle yumuşatılmış
  const pervaneli = ({ silindir, pala, bos, tam, egzoz, vurus, hava, egzozGurultu, kip, kes, kesAralik, suz2Oran = 1.2, yumusak = 0, havaF = 580, rezonans, seviye }) => {
    const cik = G(0, F('highpass', 46, motorYolu, .6)), suz = F('lowpass', kes, cik, .55), suz2 = F('lowpass', kes * suz2Oran, suz, .55), govde = rezonans.reduce((h, [f, q, k]) => F('peaking', f, h, q, k), suz2), titre = G(1, govde);
    const ates = dongu(atesleme(ctx, silindir, yumusak), G(egzoz, titre)), pv = dongu(palaVurusu(ctx, pala), G(vurus, govde)), kipG = G(kip, titre.gain); pv.connect(kipG);
    const havaKip = G(0, cik), hb = F('bandpass', havaF, havaKip, .45); dongu(beyaz, hb); const havaG = G(0, havaKip.gain); pv.connect(havaG); // palanın havayı dövmesi
    dongu(beyaz, F('bandpass', 9500, G(.12, havaKip), .8), .97); // 6-15 kHz ince hava; aynı pala kipini izler
    // düzensiz egzoz ve gövde homurtusu: yavaş gezinen gürültü ve hafif pala kipiyle organikleşir
    const egG = G(0, cik), egF = F('bandpass', 240, egG, .65); dongu(kahve, egF, .9 + yumusak * .4); const egKip = G(0, egG.gain); pv.connect(egKip);
    const nefes = F('lowpass', 3.2, null, .5); dongu(kahve, nefes, .8); nefes.connect(G(.18, havaKip.gain)); nefes.connect(G(.35, egG.gain));
    const yavas = F('lowpass', 1.5, null, .5); dongu(kahve, yavas, .5); yavas.connect(G(.014, ates.playbackRate)); yavas.connect(G(.014, pv.playbackRate)); // devir hafifçe gezinir
    return (d, k, an) => { const v = d.devir, hiz = (bos + v * (tam - bos)) / DEVIR_REF * an.dop, kc = kes + v * kesAralik;
      k(ates.playbackRate, hiz, .1); k(pv.playbackRate, hiz, .1); k(suz.frequency, kc, .1); k(suz2.frequency, kc * suz2Oran, .1);
      k(hb.frequency, havaF * (.8 + .4 * v) * an.dop, .12); k(egF.frequency, (180 + 170 * v) * an.dop, .12);
      k(havaKip.gain, hava * (.3 + .85 * v), .1); k(havaG.gain, hava * (.25 + .65 * v), .1);
      k(egG.gain, egzozGurultu * (.4 + 1.05 * v), .1); k(egKip.gain, egzozGurultu * (.25 + .6 * v), .1);
      k(cik.gain, an.acik ? seviye * (.62 + .38 * Math.sqrt(v)) : 0, .1); };
  };
  const jet = () => {
    const cik = G(0, F('highpass', 42, motorYolu, .6)), yumusak = F('lowpass', 2200, cik, .5), T = G(0, yumusak);
    // gürleme: üç bant kahverengi gürültü, yavaş ve düzensiz dalgalanır
    const alt = G(0, cik), altF = F('lowpass', 140, alt, .7); dongu(kahve, altF);
    const orta = G(0, cik), ortaF = F('bandpass', 260, orta, .55); dongu(kahve, ortaF, 1.37);
    const catirti = G(0, yumusak), catF = F('bandpass', 500, catirti, .65); dongu(beyaz, catF, .83);
    const dalga = F('lowpass', 7, null, .5); dongu(kahve, dalga, .9); for (const g of [alt, orta, catirti]) dalga.connect(G(.35, g.gain));
    // türbin: birbirinden hafif kaymış çiftler (vuruşlu, saf ıslık değil) + dar bantlı kanat hışırtısı
    const gezinti = F('lowpass', 3, null, .5); dongu(kahve, gezinti, .6);
    const osc = [[1, .5, 'triangle'], [1.007, .42, 'triangle'], [2.013, .26, 'sine'], [1.988, .24, 'sine'], [3.03, .13, 'sine'], [2.975, .12, 'sine'], [4.51, .05, 'sine'], [4.46, .05, 'sine']].map(([oran, g, tip]) => { const o = O(tip, 200 * oran, G(g, T)); gezinti.connect(G(2.2 * oran, o.frequency)); return [o, oran]; });
    const kanat = G(0, yumusak), kanatF = F('bandpass', 1200, kanat, 7); dongu(beyaz, kanatF);
    return (d, k, an) => { const f = (150 + 250 * d.devir) * an.dop, v = d.devir; for (const [o, oran] of osc) k(o.frequency, f * oran, .15); k(kanatF.frequency, f * 5.2, .15);
      k(altF.frequency, 110 + 130 * v, .15); k(ortaF.frequency, (200 + 240 * v) * an.dop, .15); k(catF.frequency, (380 + 260 * v) * an.dop, .15);
      k(alt.gain, .32 + .46 * v, .15); k(orta.gain, .34 + 1.02 * v, .15); k(catirti.gain, .04 + .09 * v, .15); k(T.gain, .072 - .022 * v, .15); k(kanat.gain, .08 - .038 * v, .15); k(cik.gain, an.acik ? .72 - .18 * v : 0, .1); };
  };
  const motorlar = {
    // yıldız motor, iki uzun pala: ağır, pat pat, belirgin vuruş
    dagci: pervaneli({ silindir: 7, pala: 2, bos: 10.5, tam: 34, egzoz: .9, vurus: .22, hava: .28, egzozGurultu: .55, kip: 1.15, kes: 650, kesAralik: 580, suz2Oran: 1.25, yumusak: .35, havaF: 520, rezonans: [[120, 1, 4], [290, 1.1, 6], [620, 1, 2]], seviye: .48 }),
    // düz altı silindir, üç pala: daha yumuşak, sıcak ve homurtulu gezi uçağı
    gezgin: pervaneli({ silindir: 6, pala: 3, bos: 12.5, tam: 43, egzoz: .78, vurus: .14, hava: .36, egzozGurultu: .9, kip: .45, kes: 480, kesAralik: 420, suz2Oran: 1.1, yumusak: .9, havaF: 440, rezonans: [[160, .9, 4], [360, 1.1, 5], [760, 1, -2]], seviye: .58 }),
    simsek: jet(),
  };

  // rüzgâr (hız), hücum açısı uğultusu, yuvarlanma, flap/takım motoru
  const rg = G(0, surekli), rf = F('bandpass', 500, rg, .5); dongu(kahve, rf);
  const ig = G(0, surekli), iff = F('bandpass', 1300, F('lowpass', 2600, ig), 1.2); dongu(beyaz, iff);
  const vg = G(0, surekli), vf = F('bandpass', 180, vg, 1.4); dongu(kahve, vf);
  const yg = G(0, surekli), yf = F('lowpass', 200, yg), tekerKaynak = dongu(kahve, yf), yo = G(0, surekli), yoF = F('bandpass', 420, yo, .8); dongu(beyaz, yoF);
  // pist derzleri: tekerlek hızıyla sıklaşan tok vuruşlar
  const derz = dongu(tampon(ctx, 2, (d, hz) => { for (let n = 0; n < 8; n++) for (const [ara, guc] of [[0, 1], [.05, .7]]) { const bas = Math.round((n * .25 + ara + rast() * .012) * hz), g = guc * (.6 + .5 * rast()); for (let i = 0; i < .09 * hz; i++) { const t = i / hz; d[(bas + i) % d.length] += g * Math.sin(6.2832 * 62 * t) * Math.min(1, t / .003) * Math.exp(-t / .02); } } })), derzG = G(0, surekli); derz.connect(derzG);
  const hg = G(0, surekli), ho = O('sawtooth', 190, F('bandpass', 700, hg, 2)); O('square', 6.5, G(14, ho.frequency));

  // tek seferlik sesler
  const zarf = (e, an, g, a, sure) => { e.gain.setValueAtTime(0, an); e.gain.linearRampToValueAtTime(g, an + a); e.gain.exponentialRampToValueAtTime(g * .001, an + sure); e.gain.linearRampToValueAtTime(0, an + sure + .02); };
  const patla = (an, { b = kahve, tip = 'lowpass', f0, f1 = f0, q = .7, g, a = .005, sure }, hedef = efekt) => {
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const f = F(tip, f0, null, q), e = G(0, hedef); s.connect(f).connect(e);
    f.frequency.setValueAtTime(f0, an); f.frequency.exponentialRampToValueAtTime(f1, an + sure); zarf(e, an, g, a, sure); s.start(an, rast() * 3); s.stop(an + sure + .05);
  };
  const ton = (an, f, g, sure, { tip = 'sine', f1 = f, hedef = cinlama, a = .006 } = {}) => {
    const o = ctx.createOscillator(), e = G(0, hedef); o.type = tip; o.frequency.setValueAtTime(f, an); o.frequency.exponentialRampToValueAtTime(f1, an + sure); o.connect(e); zarf(e, an, g, a, sure); o.start(an); o.stop(an + sure + .05);
  };
  const can = (an, f, g = .16) => { ton(an, f, g, 1.3); ton(an, f * 2.76, g * .25, .5); ton(an, f * 2, g * .3, .9); };
  /** Stall uyarısı: motorla çakışmayan yumuşak orta-üst harmonikli bip. */
  const bip = an => { const e = G(0, uyariYolu); for (const [f, g] of [[523, 1], [1046, .48], [1569, .14]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(G(g, e)); o.start(an); o.stop(an + .3); } e.gain.setValueAtTime(0, an); e.gain.linearRampToValueAtTime(.135, an + .03); e.gain.setValueAtTime(.135, an + .19); e.gain.linearRampToValueAtTime(0, an + .27); };
  // çarpmada uçağın kütlesi ve gövdesi: bas perdesi, metal perdesi, ezilme sayısı, patlama gücü
  const CARPMA = { dagci: { bas: 62, metal: 1.25, parca: 16, ates: .75 }, gezgin: { bas: 54, metal: 1, parca: 20, ates: .9 }, simsek: { bas: 42, metal: .72, parca: 26, ates: 1.25 } };

  let oncekiTakim = null, oncekiFlap = null, sonAn = -1, tur = 'gezgin', uyariBasi = null, uyariSonu = -1, sonrakiBip = 0, sonCalisiyor = true, sonTemasAn = -1, sonKazaAn = -1;
  return {
    /** an: ctx zamanı; her karede çağrılır. */
    guncelle(d, an) {
      const k = (p, v, tc = .05) => p.setTargetAtTime(v, an, tc), dt = sonAn < 0 ? 0 : an - sonAn; sonAn = an;
      k(ana.gain, d.acik ? d.ses : 0, .03); if (!d.acik) return;
      sonCalisiyor = d.calisiyor;
      tur = motorlar[d.tur] ? d.tur : d.jet ? 'simsek' : 'gezgin';
      const uzaklik = d.mesafe ? 1 / (1 + (d.mesafe / 60) ** 1.3) : 1, dop = 343 / (343 + sinirla(d.vr, -160, 160));
      k(kabin.frequency, d.kokpit ? (d.jet ? 900 : 1500) : d.mesafe ? 500 + 17000 / (1 + d.mesafe / 120) : 18000, .08);
      k(surekli.gain, d.calisiyor ? 1 : 0, .04);
      // stall uyarısı: anlık titreşimle başlamaz (.12 sn), başlayınca en az üç bip çalar, koşul .5 sn aranmazsa susar
      if (!d.calisiyor || d.yerde) { uyariBasi = null; uyariSonu = -1; }
      else if (d.uyari) { uyariBasi ??= an; if (an - uyariBasi > .12) uyariSonu = Math.max(uyariSonu, an + .5, uyariBasi + 1.35); } else if (an > uyariSonu) uyariBasi = null;
      const uyariAktif = an < uyariSonu;
      if (uyariAktif && an >= sonrakiBip) { bip(an + .005); sonrakiBip = an + .45; }
      k(motorYolu.gain, (d.kokpit ? .8 : 1) * (.25 + .75 * uzaklik) * (uyariAktif ? .6 : 1), .08);
      for (const [ad, motor] of Object.entries(motorlar)) motor(d, k, { dop, acik: d.calisiyor && ad === tur });
      const h = sinirla(d.hiz / d.seyir, 0, 1.7);
      k(rg.gain, .02 + .22 * h * h / (1 + .35 * h * h) * (d.kokpit ? .7 : 1) * uzaklik, .15); k(rf.frequency, (220 + 330 * h) * dop, .15); k(ig.gain, .03 * Math.max(0, h - .5) * uzaklik, .15); k(iff.frequency, 800 + 600 * h, .15);
      k(vg.gain, d.yerde ? 0 : sinirla((Math.abs(d.alfa) - 8) / 8) * sinirla(h * 1.5) * .9, .1); // tutunma sınırında gövde uğultusu
      const y = d.yerde ? sinirla(d.yerHizi / 45) : 0; k(yg.gain, .95 * y + (d.fren > .5 ? .2 * y : 0), .05); k(yf.frequency, 130 + d.yerHizi * 6); k(tekerKaynak.playbackRate, .7 + y); k(yo.gain, .38 * y + (d.fren > .5 ? .14 * y : 0), .05); k(yoF.frequency, 280 + d.yerHizi * 5);
      k(derzG.gain, d.yerde ? .48 * sinirla(d.yerHizi / 14) : 0, .05); k(derz.playbackRate, sinirla(d.yerHizi / 22, .15, 2.4), .08);
      const flapHizi = dt && oncekiFlap !== null ? Math.abs(d.flap - oncekiFlap) / dt : 0, takimHizi = dt && oncekiTakim !== null ? Math.abs(d.takim - oncekiTakim) / dt : 0;
      k(hg.gain, flapHizi > .02 || takimHizi > .02 ? .07 : 0, .06); k(ho.frequency, takimHizi > .02 ? 130 : 210, .03);
      if (oncekiTakim !== null && d.takim !== oncekiTakim && (d.takim === 0 || d.takim === 1) && Math.abs(d.takim - oncekiTakim) < .2) { patla(an, { f0: 320, f1: 90, g: .7, sure: .18 }); ton(an, 95, .25, .16, { f1: 55, hedef: efekt }); }
      oncekiFlap = d.flap; oncekiTakim = d.takim;
    },
    olay(ad, v, an) {
      if (ad === 'temas') { // lastik cıyaklaması (iki teker art arda) -> süspansiyon darbesi -> uzun yuvarlanma vurgusu
        if (!sonCalisiyor || v.kaza || Math.abs(an - sonKazaAn) < .005) return;
        sonTemasAn = an; temasYolu.gain.cancelScheduledValues(an); temasYolu.gain.setValueAtTime(1, an);
        const s = sinirla(v.dikeyHiz / 2.2, .52, 1), hizli = sinirla(v.hiz / 40, .5, 1);
        if (v.pistte && v.hiz > 8) for (const [ara, f, g] of [[0, 1280, 1], [.065, 1080, .82]]) {
          patla(an + ara, { b: beyaz, tip: 'bandpass', f0: f, f1: f * .74, q: 7.5, g: 3.4 * g * hizli, a: .009, sure: .27 }, temasYolu);
          patla(an + ara, { b: beyaz, tip: 'bandpass', f0: f * 1.9, f1: f * 1.45, q: 8.5, g: 1.7 * g * hizli, a: .009, sure: .21 }, temasYolu);
          ton(an + ara, f * 1.03, .065 * g * hizli, .17, { tip: 'triangle', f1: f * .78, hedef: temasYolu, a: .008 });
          ton(an + ara, f * 1.06, .04 * g * hizli, .15, { tip: 'sine', f1: f * .8, hedef: temasYolu, a: .008 });
        }
        ton(an + .025, 92, .85 * s, .32, { f1: 38, hedef: temasYolu, a: .006 }); patla(an + .025, { f0: 540, f1: 88, g: 1.7 * s, sure: .3 }, temasYolu); patla(an + .055, { b: beyaz, tip: 'bandpass', f0: 760, f1: 480, q: 5, g: .6 * s, sure: .18 }, temasYolu); ton(an + .24, 66, .35 * s, .24, { f1: 40, hedef: temasYolu, a: .016 });
        patla(an + .04, { f0: 720, f1: 180, g: 2 * hizli, a: .04, sure: 3.3 }, temasYolu);
        patla(an + .05, { b: beyaz, tip: 'bandpass', f0: 460, f1: 240, q: .9, g: .55 * hizli, a: .06, sure: 3.0 }, temasYolu);
      } else if (ad === 'kaza') {
        sonCalisiyor = false; sonKazaAn = an; temasYolu.gain.cancelScheduledValues(an);
        if (Math.abs(an - sonTemasAn) < .002) temasYolu.gain.setValueAtTime(0, an); else temasYolu.gain.setTargetAtTime(0, an, .008);
        const C = CARPMA[tur];
        if (v.neden === 'su') { // tok dalış, yükselen su perdesi, dökülen serpinti, kabarcıklar
          ton(an, C.bas * 1.3, .8, .7, { f1: 28, hedef: carpma }); patla(an, { f0: 900, f1: 90, g: 1.8, a: .008, sure: 2 }, carpma); patla(an, { b: beyaz, f0: 3200, f1: 400, g: .5, a: .03, sure: 1.8 }, carpma); patla(an + .25, { b: beyaz, tip: 'bandpass', f0: 1700, f1: 700, q: .6, g: .34, a: .3, sure: 4 }, carpma);
          for (let i = 0; i < 26; i++) { const t = an + .5 + rast() ** .8 * 2.3, f = 260 + rast() * 620; ton(t, f, .022 * (1 - i / 34), .07 + rast() * .09, { f1: f * 1.7, hedef: carpma, a: .012 }); } return;
        }
        ton(an, C.bas * 1.6, 1, 1.1, { f1: C.bas * .45, hedef: carpma, a: .004 }); ton(an + .02, C.bas, .7, 2.4, { f1: C.bas * .5, hedef: carpma, a: .02 }); // bas darbesi
        patla(an, { f0: 2600, f1: 90, g: 1.9 * C.ates, a: .003, sure: 4.2 }, carpma); patla(an, { b: beyaz, f0: 4500, f1: 220, g: .5, a: .002, sure: .55 }, carpma);
        for (let i = 0; i < C.parca; i++) { // sac ezilmesi: birbirine uymayan dar rezonanslar, giderek seyrelir
          const oran = i / C.parca, t = an + .03 + oran ** 1.5 * 1.5 + rast() * .06, f = (230 + rast() * 1500) * C.metal; for (const kat of [1, 1.47, 2.31]) patla(t, { b: beyaz, tip: 'bandpass', f0: f * kat, f1: f * kat * (.7 + rast() * .25), q: 16, g: 1.5 * (1 - .75 * oran) / kat, a: .004, sure: .1 + rast() * .28 }, carpma);
        }
        patla(an + .12, { b: beyaz, tip: 'bandpass', f0: 900 * C.metal, f1: 330 * C.metal, q: 2, g: .6, a: .08, sure: 2.6 }, carpma); // sürüklenme
        for (let i = 0; i < 9; i++) { const f = (900 + rast() * 1900) * C.metal; ton(an + .7 + rast() * 1.7, f, .035 * (1 - i / 14), .12 + rast() * .25, { hedef: carpma, a: .002 }); } // düşen parçalar
      } else if (ad === 'halka') { const son = v.sira >= v.toplam, f = 660 * 2 ** ([0, 2, 4, 7, 9][v.sira % 5] / 12); can(an, f); can(an + .09, f * 1.5, .11); if (son) [2, 2.52, 3].forEach((o, i) => can(an + .3 + i * .12, 523 * o / 1.6, .13)); }
      else if (ad === 'sonuc') { // halkadan ayrı: daha uzun, sıcak Mib majör9 (başarılı) ya da Do minör (başarısız) kapanış akoru
        if (v.basarili) {
          ton(an + .08, 155.6, .12, 2.4, { tip: 'triangle', a: .06 }); ton(an + .08, 233.1, .09, 2.4, { tip: 'triangle', a: .08 });
          [311.1, 392.0, 466.2, 587.3, 698.5].forEach((f, i) => { const t = an + .1 + i * .14; ton(t, f, .13, 2.1 - i * .08, { tip: 'triangle', a: .015 }); ton(t, f * 2, .04, 1.3, { a: .02 }); });
        } else {
          ton(an + .08, 130.8, .12, 2.3, { tip: 'triangle', a: .06 });
          [196.0, 174.6, 155.6, 130.8].forEach((f, i) => { const t = an + .1 + i * .26; ton(t, f, .13, 1.9 - i * .1, { tip: 'triangle', a: .02 }); ton(t, f * 2, .07, 1.1, { a: .02 }); });
        }
      }
    },
  };
}

export default {
  ad: 'ses', sira: 80,
  kur(oyun) {
    let ctx = null, s = null, kolBasili = false, kolla = false, sessizSure = 0;
    const baslat = () => { // tarayıcı kuralı: ses ancak kullanıcı hareketiyle açılır
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended') ctx.resume();
    };
    const caliyor = () => ctx?.state === 'running';
    /** Oyun kolu düğmesi her tarayıcıda "kullanıcı hareketi" sayılmaz: her basışta dene, uçuşta hâlâ kapalıysa bir kez söyle. */
    function kolIleAc(dt) {
      if (caliyor()) return;
      const basili = [...(navigator.getGamepads?.() ?? [])].some(g => g?.connected && g.buttons.some(b => b.pressed));
      if (basili && !kolBasili) { kolla = true; baslat(); } kolBasili = basili;
      if (!kolla || oyun.durum !== 'ucus' || !oyun.ayar.ses) return;
      const once = sessizSure; sessizSure += dt; if (once < 1 && sessizSure >= 1) oyun.yay('bildirim', { metin: 'Ses için klavyede bir tuşa bas', iyi: true });
    }
    oyun.dinle('basladi', () => { sessizSure = 0; });
    for (const e of ['keydown', 'pointerdown']) addEventListener(e, baslat, { capture: true });
    for (const ad of ['temas', 'kaza', 'halka', 'sonuc']) oyun.dinle(ad, v => { if (ad === 'temas' && oyun.ucus?.kaza) return; if (caliyor()) s?.olay(ad, v, ctx.currentTime + .01); });
    oyun.sesAraci = { sesKur, durum: () => sesDurumu(oyun), baglam: () => ctx };
    return { kare(dt) { kolIleAc(dt); if (caliyor()) (s ??= sesKur(ctx)).guncelle(sesDurumu(oyun), ctx.currentTime); } };
  },
};
