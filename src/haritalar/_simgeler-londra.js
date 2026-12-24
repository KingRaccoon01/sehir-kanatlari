// Londra'nın özel simge yapı modelleri. Arayüz: SOZLESME.md "Şehir simgeleri"; araç: _simge-pl-arac.js, modeller: _simge-pl-londra-{a,b}.js.
import { Matrix4 } from 'three';
import { simgeleriKur, kopruEkseni } from './_simge-pl-arac.js';
import { bigBen, westminster, HUB, eyeAyak, eyeCark, stPauls, towerBridge } from './_simge-pl-londra-a.js';
import { shard, gherkin, canary, buckingham, beyazKule, nelson, westminsterKoprusu } from './_simge-pl-londra-b.js';

export default {
  gizle: ['big_ben', 'westminster', 'london_eye', 'st_pauls', 'tower_bridge', 'shard', 'buckingham', 'tower_of_london', 'gherkin', 'canary_wharf'],
  gizleBina: [31378, 31381, 31383, 24643, 24644, 24645, 24646, 24647, 24648, 24649, 24650], // Victoria Anıtı ve Nelson Sütunu (simge kayıtları yok)
  kopruler: [{ ad: /Tower Bridge/, gizle: true }, { ad: /^Westminster Bridge/, gizle: true }],
  kur(s) {
    const L = [], ekle = (ad, simge, kur, gecis, o = {}) => { const k = s.simge(simge); L.push({ ad, x: k.x, y: k.taban, z: k.z, yon: k.yon, kur, gecis, ...o }); };
    ekle('Elizabeth Kulesi', 'big_ben', bigBen, 900); ekle('Westminster Sarayı', 'westminster', westminster, 1200, { yon: 0 });
    ekle('London Eye', 'london_eye', eyeAyak, 1000, { y: 0 }); ekle('London Eye çarkı', 'london_eye', eyeCark, 1000, { y: HUB });
    { const k = s.simge('st_pauls'); L.push({ ad: 'St Paul\'s', x: k.x + 9.5 * Math.cos(k.yon), y: k.taban, z: k.z - 9.5 * Math.sin(k.yon), yon: k.yon + .191, kur: stPauls, gecis: 1200 }); } // kutu ekseni yapının ekseninden 11 derece sapık
    { const k = s.simge('tower_bridge'), c = Math.cos(k.yon), n = Math.sin(k.yon), x = k.x - 3 * c, z = k.z + 3 * n, pts = s.kopru(/Tower Bridge/).flatMap(q => q.nokta).map(([a, y, b]) => [(a - x) * c - (b - z) * n, y]).sort((a, b) => a[0] - b[0]); L.push({ ad: 'Tower Bridge', x, y: 0, z, yon: k.yon, kur: m => towerBridge(m, pts), gecis: 1200 }); }
    ekle('The Shard', 'shard', shard, 2500, { yon: 0 }); ekle('Gherkin', 'gherkin', gherkin, 1200); ekle('One Canada Square', 'canary_wharf', canary, 1300); ekle('Buckingham Sarayı', 'buckingham', buckingham, 1000, { yon: 0 }); ekle('Londra Kulesi', 'tower_of_london', beyazKule, 800); L.push({ ad: 'Nelson Sütunu', x: -3189, y: s.zemin(-3189, -139.75), z: -139.75, yon: .26, kur: nelson, gecis: 700 });
    const e = kopruEkseni(s.kopru(/^Westminster Bridge/).flatMap(k => k.nokta).sort((a, b) => a[0] - b[0])); e.su = 0; L.push({ ad: 'Westminster Köprüsü', x: e.x, y: 0, z: e.z, yon: e.yon, kur: m => westminsterKoprusu(m, e), gecis: 900 });
    const g = simgeleriKur(s, L, this.gizle, this.gizleBina), cark = g.liste.find(l => l.ad === 'London Eye çarkı'), D = new Matrix4(); let aci = 0;
    return { kare(dt, oyun) { g.kare(oyun); aci += dt * 2 * Math.PI / 300; for (const a of [cark.yakin, cark.uzak]) { a.matrix.multiplyMatrices(cark.konum, D.makeRotationZ(aci)); a.matrixWorldNeedsUpdate = true; } }, birak: g.birak }; // gerçekte tur 30 dk; dönüş görülsün diye 5 dk
  },
};
