// Oyun: durum makinesi, sabit adımlı döngü, olaylar, harita/uçak/mod/eklenti bağlama. Arayüz: SOZLESME.md
import { Scene, Group, Vector3, Quaternion } from 'three';
import { adim, ADIM, yeniDurum, stallHizi } from './fizik.js';
import { Cizer, KALITELER } from './cizer.js';
import { Hava, SAATLER } from './hava.js';
import { Girdi } from './girdi.js';
import { KameraYonetici } from './kamera.js';
import { CarpismaIzgarasi } from './carpisma.js';
import { veriAc } from './veri.js';
import { ayarSuz } from './ayar.js';

const ANAHTAR = 'sehir-kanatlari.ayar';

function birak(kok) { // grup altındaki bütün GPU kaynaklarını bırakır
  kok.removeFromParent();
  kok.traverse(n => { n.geometry?.dispose(); n.dispose?.(); for (const m of [n.material].flat()) if (m) { if (!m.userData.ortakDoku) for (const d of Object.values(m)) if (d?.isTexture) d.dispose(); m.dispose(); } });
}

export class Oyun {
  durum = 'menu'; dunya = null; secim = null; ucus = null; gorev = null; poz = { konum: new Vector3(), donus: new Quaternion() };
  #dinleyen = new Map(); #birikim = 0; #once = { p: [0, 0, 0], q: [0, 0, 0, 1] }; #gunluk = null; #disari = false; #yukleniyor = false;
  constructor({ tuval, haritalar, ucaklar, modlar, eklentiler }) {
    this.haritalar = haritalar; this.ucaklar = ucaklar; this.modlar = modlar; this.saatler = SAATLER; this.kaliteler = KALITELER;
    let kayitli = null; try { kayitli = JSON.parse(localStorage.getItem(ANAHTAR)); } catch { /* özel pencere ya da bozuk kayıt */ } this.ayar = ayarSuz(kayitli, KALITELER);
    this.sahne = new Scene(); this.cizer = new Cizer(tuval); this.hava = new Hava(this.cizer.r, this.sahne); this.cizer.havaBagla(this.hava);
    this.girdi = new Girdi(tuval, k => this.komut(k)); this.kamera = new KameraYonetici(this); if (!this.cizer.tersDerinlik) this.kamera.nesne.near = .8; this.#ayarUygula(); this.hava.ayarla('gunduz'); this.#menuKamerasi();
    this.eklentiler = eklentiler.map(e => ({ ad: e.ad, ...e.kur(this) }));
  }
  // --- olaylar
  dinle(tur, is) { if (!this.#dinleyen.has(tur)) this.#dinleyen.set(tur, new Set()); this.#dinleyen.get(tur).add(is); return () => this.#dinleyen.get(tur).delete(is); }
  yay(tur, veri = {}) { for (const is of [...this.#dinleyen.get(tur) ?? []]) is(veri); }
  #gec(durum) { if (this.durum === durum) return; const onceki = this.durum; this.durum = durum; if (durum !== 'ucus') this.girdi.birak(); this.yay('durum', { durum, onceki }); }
  // --- ayar
  ayarla(degisen) { Object.assign(this.ayar, degisen); try { localStorage.setItem(ANAHTAR, JSON.stringify(this.ayar)); } catch { /* özel pencere */ } this.#ayarUygula(); this.yay('ayar', { degisen }); }
  #ayarUygula() { if (this.cizer.kaliteAdi !== this.ayar.kalite) this.cizer.kaliteAyarla(this.ayar.kalite); this.cizer.otomatikOlcek = this.ayar.otomatikCozunurluk; if (!this.ayar.otomatikCozunurluk) this.cizer.olcek = 1; }

  // --- akış
  /** secim: { harita, ucak, mod='serbest', saat='gunduz', baslangic? (kimlik ya da {x,y?,z,bas,hiz}) } */
  async baslat(secim) {
    if (this.#yukleniyor) return false; this.#yukleniyor = true;
    const bul = (liste, id, ne) => { const b = liste.find(o => o.id === id); if (!b) throw new Error(`Bilinmeyen ${ne}: ${id}`); return b; };
    try {
      const s = { mod: 'serbest', saat: 'gunduz', ...secim }, harita = bul(this.haritalar, s.harita, 'harita'), ucak = bul(this.ucaklar, s.ucak, 'uçak'), mod = bul(this.modlar, s.mod, 'mod'); if (!SAATLER[s.saat]) throw new Error('Bilinmeyen saat: ' + s.saat);
      this.#gec('yukleniyor'); this.#modBirak(); const ilerle = async (oran, metin = '') => { this.yay('yukleme', { oran, metin }); await new Promise(r => setTimeout(r)); };
      const anahtar = [s.harita, s.saat, this.ayar.kalite].join();
      if (this.#gunluk !== anahtar) {
        this.#dunyaBirak(); await ilerle(0, harita.ad + ' hazırlanıyor'); const kok = new Group(), carpisma = new CarpismaIzgarasi();
        this.dunyaKok = kok;
        this.dunya = await harita.kur({ kok, carpisma, saat: s.saat, gece: SAATLER[s.saat].gece > .5, kalite: this.cizer.kalite, veri: veriAc, ilerle: (o, m) => ilerle(o * .9, m), cizer: this.cizer.r, anizotropi: this.cizer.enAnizotropi });
        carpisma.hazirla(); this.#ortamKur(carpisma); this.sahne.add(kok); this.hava.ayarla(s.saat, this.dunya.isik?.(s.saat), this.dunya.yerRengi); this.#gunluk = anahtar;
      }
      if (this.ucakTanimi !== ucak) { if (this.ucak) { this.ucak.birak?.(); birak(this.ucak.kok); } await ilerle(.92, ucak.ad + ' hazırlanıyor'); this.ucakTanimi = ucak; this.ucak = await ucak.kur({ kalite: this.cizer.kalite, cizer: this.cizer.r, anizotropi: this.cizer.enAnizotropi }); this.sahne.add(this.ucak.kok); }
      this.secim = s; this.modTanimi = mod; this.#hazirla(); if (this.kamera.mod === 'sabit') this.kamera.sec('takip');
      await ilerle(.96, 'Gölgelendiriciler derleniyor'); this.#kareSonu(0); await this.cizer.derle(this.sahne, this.kamera.nesne); await ilerle(1, 'Hazır');
      this.#gec('ucus'); this.yay('basladi', { secim: s }); return true;
    } catch (h) { this.#dunyaBirak(); this.#menuKamerasi(); this.#gec('menu'); this.yay('hata', { ileti: h.message }); throw h; } finally { this.#yukleniyor = false; }
  }
  #ortamKur(carpisma) {
    const D = this.dunya, yonlu = (D.pistler ?? []).map(p => ({ p, s: Math.sin(p.bas * Math.PI / 180), c: Math.cos(p.bas * Math.PI / 180) }));
    this.carpisma = carpisma;
    this.ortam = {
      zemin: D.zemin, su: D.su ?? (() => false), ruzgar: { x: 0, z: 0, ...D.ruzgar }, turbulans: 0,
      pistBul: (x, z) => yonlu.find(({ p, s, c }) => { const dx = x - p.x, dz = z - p.z; return Math.abs(dx * s - dz * c) < p.uzunluk / 2 && Math.abs(dx * c + dz * s) < p.genislik / 2; })?.p ?? null,
      pistte: (x, z) => !!this.ortam.pistBul(x, z),
      engel: D.engel ? (x, y, z, r) => carpisma.engel(x, y, z, r) ?? D.engel(x, y, z, r) : (x, y, z, r) => carpisma.engel(x, y, z, r),
    };
  }
  #hazirla() { // uçağı başlangıca koyar, modu yeniden kurar
    const { baslangic } = this.secim, B = this.dunya.baslangiclar, ozel = typeof baslangic === 'object' ? baslangic : null; this.#modBirak(); this.gorev = null;
    let b = ozel ?? B.find(x => x.id === baslangic); if (baslangic && !b) throw new Error('Bilinmeyen başlangıç: ' + baslangic);
    b ??= this.modTanimi.baslangicSec?.(this) ?? B[0]; const P = this.ucakTanimi.param; b = { ...b }; if (b.y !== undefined) b.hiz ??= P.seyirHizi;
    this.ortam.turbulans = this.ayar.turbulans; this.ucus = yeniDurum(P, b, this.ortam); Object.assign(this.girdi.kumanda, { gaz: this.ucus.gaz, flap: 0, takim: b.y === undefined }); this.girdi.cubuk = { yunus: 0, yatis: 0, sapma: 0 };
    this.#birikim = 0; this.#disari = false; this.#saklaOnceki(); this.#pozla(1); this.kamera.sifirla(); this.mod = this.modTanimi.kur(this) ?? {};
  }
  #modBirak() { this.mod?.birak?.(); this.mod = null; }
  #dunyaBirak() { this.#modBirak(); if (this.dunyaKok) { this.dunya?.birak?.(); birak(this.dunyaKok); } this.dunya = this.dunyaKok = this.ucus = null; this.#gunluk = null; if (this.ucak) this.ucak.kok.visible = false; }
  #menuKamerasi() { this.kamera.sabitle([0, 700, 0], [-600, 1130, -900], 60); }
  yenidenBasla() { if (!this.dunya || this.#yukleniyor) return; this.#hazirla(); this.#gec('ucus'); this.yay('basladi', { secim: this.secim }); }
  duraklat() { if (this.durum === 'ucus') this.#gec('duraklat'); }
  devam() { if (this.durum === 'duraklat') this.#gec('ucus'); }
  menuyeDon() { if (this.#yukleniyor) return; this.#modBirak(); this.gorev = null; this.#gec('menu'); }
  /** Modlar görevi bitirince çağırır. sonuc: { basarili, baslik, satirlar: [[ad, deger]], puan? } */
  bitir(sonuc) { if (this.durum !== 'ucus') return; this.sonuc = sonuc; this.#gec('sonuc'); this.yay('sonuc', sonuc); }

  komut(ad) {
    if (ad === 'duraklat') return this.durum === 'ucus' ? this.duraklat() : this.devam();
    if (ad === 'yeniden') return ['ucus', 'kaza', 'sonuc', 'duraklat'].includes(this.durum) ? this.yenidenBasla() : undefined;
    if (this.durum !== 'ucus') return; const k = this.girdi.kumanda;
    if (ad.startsWith('kamera')) return ad === 'kamera' ? this.kamera.sonraki() : this.kamera.sec(ad.split(':')[1]);
    if (ad === 'flapArt' || ad === 'flapAzalt') k.flap = Math.min(1, Math.max(0, k.flap + (ad === 'flapArt' ? .5 : -.5)));
    else if (ad === 'takim') { if (!this.ucakTanimi.param.takim.toplanir) return; k.takim = !k.takim; }
    else if (ad === 'yardim' || ad === 'fareUcus') this.ayarla({ [ad]: !this.ayar[ad] });
    this.yay('komut', { ad });
  }

  // --- döngü
  /** dt: gerçek geçen süre (sn). Test aracı da bunu çağırır. */
  kare(dt) {
    dt = Math.min(dt, .1); this.girdi.guncelle(dt, this.ayar); this.girdi.etkin = this.durum === 'ucus';
    if (this.durum === 'ucus') {
      this.#birikim += dt;
      while (this.#birikim >= ADIM && this.durum === 'ucus') {
        this.#birikim -= ADIM; this.#saklaOnceki(); adim(this.ucus, this.ucakTanimi.param, this.girdi.kumanda, this.ortam); this.mod.adim?.(ADIM);
        for (const o of this.ucus.olaylar.splice(0)) { if (o.tur === 'kaza') this.#gec('kaza'); this.yay(o.tur, o); }
        this.#sinir();
      }
      this.#pozla(this.#birikim / ADIM);
    }
    this.#kareSonu(dt); if (this.durum !== 'yukleniyor') this.cizer.ciz(this.sahne, this.kamera.nesne); // yarım sahneyi çizmek derlemeyi eşzamanlı yapıp yükleme çubuğunu dondurur
  }
  #kareSonu(dt) {
    const oynuyor = this.durum !== 'duraklat'; if (oynuyor) this.hava.guncelle(dt);
    if (this.ucus && this.dunya) {
      this.ucak.kok.visible = this.durum !== 'menu'; if (oynuyor) { this.ucak.guncelle(dt, this.ucus, { kokpitte: this.kamera.mod === 'kokpit', gece: this.hava.saat.gece }); this.dunya.kare?.(dt, this); }
      if (this.durum !== 'menu') this.kamera.guncelle(dt);
    } else if (this.kamera.mod === 'sabit') this.kamera.guncelle(dt);
    this.mod?.kare?.(dt); for (const e of this.eklentiler ?? []) e.kare?.(dt);
  }
  #saklaOnceki() { this.#once = { p: [...this.ucus.p], q: this.ucus.q }; }
  #pozla(t) { const a = this.#once, u = this.ucus; this.poz.konum.set(...a.p).lerp(new Vector3(...u.p), t); this.poz.donus.set(...a.q).slerp(new Quaternion(...u.q), t); this.ucak.kok.position.copy(this.poz.konum); this.ucak.kok.quaternion.copy(this.poz.donus); }
  #sinir() { // harita dışına uzaklaşanı uyar, 800 m sonra geri çevir; içeri dönene karışma (jetin iniş görevi sınırın dışında başlar)
    const u = this.ucus, s = this.dunya.sinir, kacis = pay => [0, 2].some(i => Math.abs(u.p[i]) > s + pay && u.p[i] * u.v[i] > 0), disari = kacis(0);
    if (disari !== this.#disari) { this.#disari = disari; this.yay('sinir', { disari }); }
    if (kacis(800)) { const [x, y, z, w] = u.q; u.q = [z, w, -x, -y]; u.v[0] *= -1; u.v[2] *= -1; for (const i of [0, 2]) u.p[i] = Math.min(s + 700, Math.max(-s - 700, u.p[i])); this.#saklaOnceki(); this.kamera.sifirla(); this.yay('geriDonduruldu'); this.#pozla(1); this.kamera.sifirla(); }
  }
  /** Gösterge ve görevler için: verilen flapla tutunma kaybı hızı (m/sn). */
  stallHizi() { return stallHizi(this.ucakTanimi.param, this.ucus.flap, this.ucus.irtifa); }
}
