// Klavye (event.code: Türkçe Q/F dizilişinden bağımsız), fare ve oyun kolu -> kumanda
const KOMUTLAR = { KeyC: 'kamera', Digit1: 'kamera:takip', Digit2: 'kamera:kokpit', Digit3: 'kamera:yorunge', Digit4: 'kamera:gecis', KeyF: 'flapArt', KeyR: 'flapAzalt', KeyG: 'takim', KeyY: 'yardim', KeyN: 'fareUcus', KeyP: 'duraklat', Escape: 'duraklat', Backspace: 'yeniden', KeyH: 'gosterge' };
const KOL_KOMUT = { 1: 'flapArt', 2: 'kamera', 3: 'yardim', 4: 'flapAzalt', 5: 'takim', 8: 'yeniden', 9: 'duraklat', 13: 'gosterge' };
const sinirla = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));
const olu = x => Math.abs(x) < .12 ? 0 : (x - Math.sign(x) * .12) / .88;

export class Girdi {
  tuslar = new Set(); cubuk = { yunus: 0, yatis: 0, sapma: 0 }; fare = { x: 0, y: 0, surukle: false }; bakis = { x: 0, y: 0, teker: 0 }; #kolOnce = [];
  kumanda = { yunus: 0, yatis: 0, sapma: 0, gaz: 0, fren: 0, flap: 0, takim: true, yardim: true };
  constructor(tuval, komutVer) {
    this.komutVer = komutVer;
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (/^(Arrow|Space|Backspace|Tab)/.test(e.code) && this.etkin) e.preventDefault();
      if (!e.repeat) { this.tuslar.add(e.code); if (KOMUTLAR[e.code]) komutVer(KOMUTLAR[e.code]); }
    });
    addEventListener('keyup', e => this.tuslar.delete(e.code));
    addEventListener('blur', () => this.birak());
    tuval.addEventListener('pointerdown', e => { this.fare.surukle = true; try { tuval.setPointerCapture(e.pointerId); } catch { /* yapay olay */ } });
    addEventListener('pointerup', () => { this.fare.surukle = false; });
    addEventListener('pointermove', e => { if (this.fare.surukle) { this.bakis.x += e.movementX; this.bakis.y += e.movementY; } const k = Math.min(innerWidth, innerHeight) * .38; this.fare.x = sinirla((e.clientX - innerWidth / 2) / k); this.fare.y = sinirla((e.clientY - innerHeight / 2) / k); });
    tuval.addEventListener('wheel', e => { this.bakis.teker += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    tuval.addEventListener('contextmenu', e => e.preventDefault());
  }
  birak() { this.tuslar.clear(); this.fare.surukle = false; }
  guncelle(dt, ayar) {
    const b = (...k) => k.some(x => this.tuslar.has(x)) ? 1 : 0, ham = { yunus: b('ArrowDown', 'Numpad2') - b('ArrowUp', 'Numpad8'), yatis: b('ArrowRight', 'Numpad6') - b('ArrowLeft', 'Numpad4'), sapma: b('KeyD') - b('KeyA') };
    for (const e in ham) { const c = this.cubuk[e], hedef = ham[e], hiz = hedef === 0 || Math.sign(hedef) !== Math.sign(c) ? 6 : 2.8; this.cubuk[e] = c + sinirla(hedef - c, -hiz * dt, hiz * dt); }
    let { yunus, yatis, sapma } = this.cubuk, gaz = b('KeyW', 'PageUp') - b('KeyS', 'PageDown'), fren = b('Space', 'KeyB');
    if (ayar.fareUcus && !this.fare.surukle) { yatis += olu(this.fare.x); yunus += olu(this.fare.y); }
    const kol = [...(navigator.getGamepads?.() ?? [])].find(k => k?.connected);
    if (kol) {
      const kare = x => x * Math.abs(x); yatis += kare(olu(kol.axes[0] ?? 0)); yunus += kare(olu(kol.axes[1] ?? 0)); sapma += olu(kol.axes[2] ?? 0);
      gaz += (kol.buttons[7]?.value ?? 0) - (kol.buttons[6]?.value ?? 0); fren = Math.max(fren, kol.buttons[0]?.value ?? 0);
      for (const n in KOL_KOMUT) { const basili = !!kol.buttons[n]?.pressed; if (basili && !this.#kolOnce[n]) this.komutVer(KOL_KOMUT[n]); this.#kolOnce[n] = basili; }
    }
    const k = this.kumanda; k.yunus = sinirla(yunus) * (ayar.tersYunus ? -1 : 1); k.yatis = sinirla(yatis); k.sapma = sinirla(sapma); k.gaz = sinirla(k.gaz + gaz * dt * .6, 0, 1); k.fren = fren; k.yardim = ayar.yardim;
  }
}
