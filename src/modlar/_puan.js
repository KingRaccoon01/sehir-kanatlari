// Puan, halka geçişi ve skor kaydı: DOM ve three.js yok, arac/mod-test.mjs Node'da sınar.
const D = Math.PI / 180;
export const CEZA = 10; // kaçırılan halka başına saniye

/** Geçiş yönü: pusula derecesi -> yatay birim vektör. */
export const yonVektoru = bas => ({ x: Math.sin(bas * D), z: -Math.cos(bas * D) });

/**
 * Uçağın once -> simdi doğru parçası halka düzlemini ileri yönde kesti mi?
 * 'gecti': çemberin içinden · 'kacti': yakınından ama dışından · null: kesişim yok ya da uzakta.
 */
export function halkaGecisi(once, simdi, halka) {
  const n = yonVektoru(halka.bas), s0 = (once[0] - halka.x) * n.x + (once[2] - halka.z) * n.z, s1 = (simdi[0] - halka.x) * n.x + (simdi[2] - halka.z) * n.z;
  if (!(s0 < 0 && s1 >= 0)) return null;
  const oran = s0 / (s0 - s1), uzak = Math.hypot(...[halka.x, halka.y, halka.z].map((merkez, i) => once[i] + (simdi[i] - once[i]) * oran - merkez));
  if (uzak <= halka.r * .94) return 'gecti';
  return uzak <= Math.max(halka.r * 8, 300) ? 'kacti' : null;
}

/** Madalya sınırları (sn): rota uzunluğu uçağın seyir hızıyla kat edilirse çıkan süreye göre. */
export function madalyaSinirlari(halkalar, seyirHizi) {
  let yol = 0; for (let i = 1; i < halkalar.length; i++) yol += Math.hypot(halkalar[i].x - halkalar[i - 1].x, halkalar[i].y - halkalar[i - 1].y, halkalar[i].z - halkalar[i - 1].z);
  const ideal = yol / seyirHizi;
  return { altin: ideal * 1.15, gumus: ideal * 1.4, bronz: ideal * 1.8 };
}
/** Altın için hiç halka kaçırılmamalı; yarıdan fazlası kaçtıysa madalya yok. */
export function madalya(sure, sinir, kacan, toplam) {
  if (kacan * 2 > toplam) return null;
  if (sure <= sinir.altin && !kacan) return 'altin';
  return sure <= sinir.gumus ? 'gumus' : sure <= sinir.bronz ? 'bronz' : null;
}

const oran = (deger, tam, sifir) => Math.min(1, Math.max(0, (sifir - deger) / (sifir - tam))); // tam ve altı 1, sifir ve üstü 0
/** dikeyHiz m/sn, merkez: orta çizgiden m, nokta: hedef temas noktasından m, durdu: pistte durdu mu. */
export function inisPuani({ dikeyHiz, merkez, nokta, pistGenisligi, durdu }) {
  const bolumler = { sertlik: Math.round(40 * oran(dikeyHiz, .8, 5)), merkez: Math.round(25 * oran(Math.abs(merkez), 1.5, pistGenisligi / 2)), nokta: Math.round(25 * oran(Math.abs(nokta), 90, 600)), durus: durdu ? 10 : 0 };
  const puan = bolumler.sertlik + bolumler.merkez + bolumler.nokta + bolumler.durus;
  return { puan, yildiz: !durdu ? 0 : puan >= 85 ? 3 : puan >= 65 ? 2 : puan >= 40 ? 1 : 0, bolumler };
}

export function sureYaz(sn) { const yuzde = Math.round(Math.abs(sn) * 100); return `${Math.floor(yuzde / 6000)}:${String(Math.floor(yuzde / 100) % 60).padStart(2, '0')}.${String(yuzde % 100).padStart(2, '0')}`; }
export const farkYaz = sn => (sn < 0 ? '−' : '+') + Math.abs(sn).toFixed(2) + ' sn';

// --- kalıcı kayıt: bozuk ya da kapalı depolama sessizce boş sayılır
export function oku(anahtar, depo) {
  try { const v = JSON.parse((depo ?? globalThis.localStorage).getItem('sehir-kanatlari.' + anahtar)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
export function yaz(anahtar, deger, depo) { try { (depo ?? globalThis.localStorage).setItem('sehir-kanatlari.' + anahtar, JSON.stringify(deger)); } catch { /* özel pencere ya da dolu depo */ } }
/** Haritanın desteklemediği modlar (önceki yüklemelerden). */
export const eksikModlar = (harita, depo) => { const liste = oku('eksik', depo)[harita]; return Array.isArray(liste) ? liste : []; };
export const skorAnahtari = s => [s.harita, s.mod, s.ucak].join('|');
export function enIyiSkor(secim, depo) { const k = oku('skor', depo)[skorAnahtari(secim)]; return k && Number.isFinite(k.deger) && k.deger >= 0 ? k : null; }
/** kucukIyi: süre gibi küçüğü iyi olan skorlar. Yeni rekorsa kaydeder ve true döner. */
export function skorKaydet(secim, kayit, { kucukIyi = false, depo } = {}) {
  const eski = enIyiSkor(secim, depo);
  if (eski && (kucukIyi ? kayit.deger >= eski.deger : kayit.deger <= eski.deger)) return false;
  yaz('skor', { ...oku('skor', depo), [skorAnahtari(secim)]: kayit }, depo); return true;
}
