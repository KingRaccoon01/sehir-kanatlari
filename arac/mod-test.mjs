// node arac/mod-test.mjs -> halka geçişi, puanlama ve skor kaydı (tarayıcısız)
import assert from 'node:assert/strict';
import { halkaGecisi, madalyaSinirlari, madalya, inisPuani, sureYaz, farkYaz, oku, yaz, eksikModlar, enIyiSkor, skorKaydet } from '../src/modlar/_puan.js';
import { VARSAYILAN_AYAR, ayarSuz } from '../src/cekirdek/ayar.js';

const halka = { x: 0, y: 100, z: 0, bas: 90, r: 28 }; // doğuya geçilir
assert.equal(halkaGecisi([-1, 100, 0], [1, 100, 0], halka), 'gecti');
assert.equal(halkaGecisi([-200, 100, 0], [200, 100, 0], halka), 'gecti', 'büyük adımda da kaçırmaz');
assert.equal(halkaGecisi([-1, 125, 0], [1, 125, 0], halka), 'gecti');
assert.equal(halkaGecisi([-1, 127.5, 0], [1, 127.5, 0], halka), 'kacti', 'kenardan geçiş sayılmaz');
assert.equal(halkaGecisi([-1, 100, 60], [1, 100, 60], halka), 'kacti');
assert.equal(halkaGecisi([-1, 100, 900], [1, 100, 900], halka), null, 'uzaktaki kesişim yok sayılır');
assert.equal(halkaGecisi([1, 100, 0], [-1, 100, 0], halka), null, 'ters yön sayılmaz');
assert.equal(halkaGecisi([-9, 100, 0], [-8, 100, 0], halka), null);
assert.equal(halkaGecisi([0, 100, 1], [0, 100, -1], { ...halka, bas: 0 }), 'gecti', 'kuzey -z');

const sinir = madalyaSinirlari([{ x: 0, y: 0, z: 0 }, { x: 600, y: 0, z: 0 }], 60);
assert.ok(sinir.altin < sinir.gumus && sinir.gumus < sinir.bronz);
assert.equal(madalya(11, sinir, 0, 5), 'altin'); assert.equal(madalya(11, sinir, 1, 5), 'gumus'); assert.equal(madalya(17, sinir, 0, 5), 'bronz'); assert.equal(madalya(99, sinir, 0, 5), null); assert.equal(madalya(1, sinir, 3, 5), null);

const tam = { dikeyHiz: .5, merkez: 0, nokta: 0, pistGenisligi: 42, durdu: true };
assert.deepEqual([inisPuani(tam).puan, inisPuani(tam).yildiz], [100, 3]);
assert.equal(inisPuani({ ...tam, dikeyHiz: 9, merkez: -30, nokta: 900 }).puan, 10);
assert.equal(inisPuani({ ...tam, durdu: false }).yildiz, 0);
assert.ok(inisPuani({ ...tam, dikeyHiz: 2.5 }).puan < 100);

assert.equal(sureYaz(83.456), '1:23.46'); assert.equal(sureYaz(59.999), '1:00.00'); assert.equal(farkYaz(-1.5), '−1.50 sn');

const bellek = new Map(), depo = { getItem: k => bellek.get(k) ?? null, setItem: (k, v) => bellek.set(k, v) }, secim = { harita: 'a', mod: 'yaris', ucak: 'u' };
assert.equal(enIyiSkor(secim, depo), null);
assert.equal(skorKaydet(secim, { deger: 50 }, { kucukIyi: true, depo }), true);
assert.equal(skorKaydet(secim, { deger: 60 }, { kucukIyi: true, depo }), false);
assert.equal(skorKaydet(secim, { deger: 40 }, { kucukIyi: true, depo }), true);
assert.equal(enIyiSkor(secim, depo).deger, 40);
assert.equal(enIyiSkor({ ...secim, ucak: 'v' }, depo), null);
for (const bozuk of ['{', '"x"', 'null', '[1]']) { bellek.set('sehir-kanatlari.skor', bozuk); assert.deepEqual(oku('skor', depo), {}); assert.equal(skorKaydet(secim, { deger: 1 }, { depo }), true); }
const kapali = { getItem() { throw new Error('kapalı'); }, setItem() { throw new Error('kapalı'); } };
assert.deepEqual(oku('skor', kapali), {}); yaz('skor', {}, kapali); assert.equal(skorKaydet(secim, { deger: 1 }, { depo: kapali }), true);
assert.deepEqual(oku('skor'), {}, 'localStorage hiç yoksa da çökmez');
// yanlış türde kayıtlar
for (const [kayit, beklenen] of [[{ deneme: 5 }, []], [{ deneme: 'yaris' }, []], [{ deneme: ['yaris'] }, ['yaris']], [{}, []]]) { bellek.set('sehir-kanatlari.eksik', JSON.stringify(kayit)); assert.deepEqual(eksikModlar('deneme', depo), beklenen); }
for (const deger of ['50', null, -5, {}]) { bellek.set('sehir-kanatlari.skor', JSON.stringify({ 'a|yaris|u': { deger } })); assert.equal(enIyiSkor(secim, depo), null); }
const kaliteler = { yuksek: {}, dusuk: {} };
for (const bozuk of [null, 5, 'x', [1], { ses: 'abc', turbulans: null, kalite: 7 }, { ses: 1e999, turbulans: -1, kalite: 'toString', yardim: 1 }]) assert.deepEqual(ayarSuz(bozuk, kaliteler), VARSAYILAN_AYAR);
assert.deepEqual(ayarSuz({ ses: 0, kalite: 'dusuk', tersYunus: true, yabanci: 1 }, kaliteler), { ...VARSAYILAN_AYAR, ses: 0, kalite: 'dusuk', tersYunus: true });
console.log('MOD TESTLERİ GEÇTİ');
