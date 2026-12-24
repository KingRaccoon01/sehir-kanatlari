// Giriş: derleyicinin topladığı harita/uçak/mod/eklentilerle oyunu açar.
import { haritalar, ucaklar, modlar, eklentiler } from 'sanal:moduller';
import { Oyun } from './cekirdek/oyun.js';
const hataGoster = e => { const p = document.getElementById('hata'); p.hidden = false; p.textContent = 'Oyun açılamadı: ' + e.message + ' (Tarayıcıda donanım hızlandırma ve WebGL 2 açık olmalı.)'; };
try {
  const oyun = window.oyun = new Oyun({ tuval: document.getElementById('tuval'), haritalar, ucaklar, modlar, eklentiler });
  if (!location.hash.startsWith('#test')) { // #test: saati arac/test.mjs yürütür
    let son = performance.now(); const dongu = t => { requestAnimationFrame(dongu); const dt = Math.max(0, (t - son) / 1000); son = t; oyun.kare(dt); if (oyun.durum === 'ucus') oyun.cizer.olcekle(dt); }; requestAnimationFrame(dongu);
    document.addEventListener('visibilitychange', () => { if (document.hidden) oyun.duraklat(); });
  }
} catch (e) { hataGoster(e); throw e; }
