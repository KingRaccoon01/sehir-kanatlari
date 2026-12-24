import { PerspectiveCamera, Vector3, Quaternion, Matrix4, MathUtils } from 'three';
export const KAMERALAR = ['takip', 'kokpit', 'yorunge', 'gecis'];
const YUKARI = new Vector3(0, 1, 0), a = new Vector3(), b = new Vector3(), c = new Vector3(), q = new Quaternion(), m = new Matrix4();
const CEVIR = new Quaternion().setFromAxisAngle(YUKARI, Math.PI); // kamera -Z'ye, uçak +Z'ye bakar

export class KameraYonetici {
  nesne = new PerspectiveCamera(60, 16 / 9, .3, 80000); mod = 'takip'; #yon = new Vector3(0, 0, 1); #uzak = 1; #bak = { x: 0, y: 0, sure: 9 }; #yakin = 1; #gecisYer = null; #engelli = 0; #t = 0; #fov = 60; #sabit = null;
  constructor(oyun) { this.oyun = oyun; }
  sec(mod) { if (mod !== 'sabit' && !KAMERALAR.includes(mod)) throw new Error('Bilinmeyen kamera: ' + mod); this.mod = mod; this.#gecisYer = null; this.#bak = { x: 0, y: 0, sure: 9 }; this.oyun.yay('kamera', { mod }); }
  sonraki() { this.sec(KAMERALAR[(KAMERALAR.indexOf(this.mod) + 1) % KAMERALAR.length]); }
  /** Kamerayı dünyada bir noktaya sabitler (tanıtım, test, menü). */
  sabitle(konum, hedef, fov = 60) { this.#sabit = { konum: new Vector3(...konum), hedef: new Vector3(...hedef), fov }; this.sec('sabit'); }
  sifirla() { this.#yon.set(0, 0, 1).applyQuaternion(this.oyun.poz.donus); this.#yakin = 1; this.#gecisYer = null; this.#fov = 60; }

  #bos(p, r) { const d = this.oyun.dunya; return p.y > d.zemin(p.x, p.z) + r && !this.oyun.ortam.engel(p.x, p.y, p.z, r); }
  #gorusOrani(kimden, kime, r) { const n = Math.max(4, Math.ceil(kimden.distanceTo(kime) / 1.5)); for (let i = 1; i <= n; i++) if (!this.#bos(c.lerpVectors(kimden, kime, i / n), r)) return (i - 1) / n; return 1; }

  guncelle(dt) {
    const o = this.oyun, k = this.nesne, bakis = o.girdi.bakis; this.#t += dt;
    if (this.mod === 'sabit') { k.position.copy(this.#sabit.konum); k.up.copy(YUKARI); k.lookAt(this.#sabit.hedef); return this.#bitir(this.#sabit.fov, dt, 0); }
    const { konum, donus } = o.poz, d = o.ucus, bak = this.#bak, boy = o.ucakTanimi.takipMesafe ?? 13;
    if (bakis.x || bakis.y) { bak.x -= bakis.x * .005; bak.y = MathUtils.clamp(bak.y + bakis.y * .005, -1.3, 1.3); bak.sure = 0; } else bak.sure += dt;
    this.#uzak = MathUtils.clamp(this.#uzak * 1.12 ** bakis.teker, .5, 6); bakis.x = bakis.y = bakis.teker = 0;
    if (bak.sure > 2 && !o.girdi.fare.surukle && this.mod !== 'yorunge') { const f = Math.exp(-dt * 3); bak.x = Math.atan2(Math.sin(bak.x), Math.cos(bak.x)) * f; bak.y *= f; }
    let fov = 60;
    if (this.mod === 'kokpit') {
      const g = o.ucakTanimi.kokpit; k.position.set(g.x, g.y, g.z).applyQuaternion(donus).add(konum);
      k.quaternion.copy(donus).multiply(CEVIR).multiply(q.setFromAxisAngle(YUKARI, bak.x)).multiply(q.setFromAxisAngle(a.set(1, 0, 0), -bak.y)); fov = 68;
    } else if (this.mod === 'gecis') {
      const g = this.#gecisYer; if (!g || g.distanceTo(konum) > Math.max(420, d.hiz * 7) || this.#engelli > .8) this.#gecisYeriBul(konum, d);
      this.#engelli = this.#gorusOrani(konum, this.#gecisYer, .3) < 1 ? this.#engelli + dt : 0; k.position.copy(this.#gecisYer); k.up.copy(YUKARI); k.lookAt(konum); fov = MathUtils.clamp(2.6 * Math.atan(boy / 2 / Math.max(k.position.distanceTo(konum), 8)) * 57.3 * 1.6, 9, 58);
    } else {
      // takip: gövde yönü ile hız yönü arası, yumuşatılmış; yorunge: dünya eksenli serbest dönüş
      const h = a.set(0, 0, 1).applyQuaternion(donus); if (d.hiz > 12) h.lerp(b.set(...d.v).normalize(), .45).normalize();
      if (this.mod === 'takip') this.#yon.lerp(h, 1 - Math.exp(-dt * 4.5)).normalize();
      const y0 = Math.atan2(this.#yon.x, this.#yon.z) + bak.x, e0 = this.mod === 'takip' ? Math.asin(MathUtils.clamp(this.#yon.y, -1, 1)) * .8 - .2 - bak.y : -.22 - bak.y, e = MathUtils.clamp(e0, -1.45, 1.45), uzak = boy * this.#uzak * (this.mod === 'yorunge' ? 1.35 : 1);
      const odak = b.copy(konum); odak.y += boy * .07;
      const yer = a.set(-Math.sin(y0) * Math.cos(e), -Math.sin(e), -Math.cos(y0) * Math.cos(e)).multiplyScalar(uzak).add(odak);
      const enAz = o.dunya.zemin(yer.x, yer.z) + 1.2; if (yer.y < enAz) yer.y = enAz; // zemine değerse yaklaşma, yüksel
      const oran = Math.max(.22, this.#gorusOrani(odak, yer, .7)); this.#yakin = oran < this.#yakin ? oran : this.#yakin + (oran - this.#yakin) * (1 - Math.exp(-dt * 1.8));
      k.position.lerpVectors(odak, yer, this.#yakin); k.up.copy(YUKARI);
      if (this.mod === 'takip') { c.set(0, 1, 0).applyQuaternion(donus); k.up.lerp(c, .22).normalize(); }
      k.quaternion.setFromRotationMatrix(m.lookAt(k.position, c.copy(odak).addScaledVector(this.#yon, this.mod === 'takip' && !bak.x ? boy * .5 : 0), k.up)); fov = 58 + MathUtils.clamp(d.hiz / o.ucakTanimi.param.seyirHizi, 0, 1.6) * 7;
    }
    this.#bitir(fov, dt, o.durum === 'ucus' ? d.sarsinti * (this.mod === 'gecis' ? 0 : 1) : 0);
  }
  #bitir(fov, dt, sars) {
    const k = this.nesne, t = this.#t; if (sars) k.quaternion.multiply(q.set(Math.sin(t * 47) * .0022 * sars, Math.sin(t * 39 + 1) * .0018 * sars, Math.sin(t * 31 + 2) * .002 * sars, 1).normalize());
    this.#fov = this.mod === 'gecis' || this.mod === 'sabit' ? fov : this.#fov + (fov - this.#fov) * Math.min(1, dt * 3); if (Math.abs(k.fov - this.#fov) > .01) { k.fov = this.#fov; k.updateProjectionMatrix(); }
    k.updateMatrixWorld();
  }
  #gecisYeriBul(konum, d) {
    this.#engelli = 0; const ileri = a.set(d.v[0], 0, d.v[2]); if (ileri.lengthSq() < 25) ileri.set(0, 0, 1).applyQuaternion(this.oyun.poz.donus).setY(0); ileri.normalize();
    const yol = MathUtils.clamp(d.hiz * 3.2, 25, 380), gelecek = new Vector3(), aday = new Vector3(); let enIyi = null, enPuan = -1;
    for (let i = 0; i < 24; i++) { // hem şimdi hem uçak yanından geçerken görüşü açık bir yer ara
      const f = 1 - .5 * Math.floor(i / 8) / 3, yan = (i % 2 ? 1 : -1) * (14 + (i % 8) * 6); gelecek.set(d.v[0], d.v[1], d.v[2]).normalize().multiplyScalar(d.hiz > 5 ? yol * f : 0).add(konum);
      aday.copy(konum).addScaledVector(ileri, yol * f); aday.x += ileri.z * yan; aday.z -= ileri.x * yan; aday.y = Math.max(gelecek.y - 5 + (i % 5) * 4, this.oyun.dunya.zemin(aday.x, aday.z) + 2.2);
      if (!this.#bos(aday, 1.5)) continue; const puan = this.#gorusOrani(konum, aday, .5) + this.#gorusOrani(gelecek, aday, .5) - i * .01; if (puan > enPuan) { enPuan = puan; enIyi = aday.clone(); } if (puan > 1.99 - i * .01) break;
    }
    this.#gecisYer = enIyi ?? konum.clone().add(new Vector3(0, 25, 0));
  }
}
