// İniş görevi hiçbir haritada sınır uyarısıyla başlamaz; dışarı uçan yine uyarılır ve geri çevrilir
import assert from 'node:assert/strict';
export default async function (t, { secenek }) {
  await t.js('window.sinirOlay = []; oyun.dinle("sinir", o => o.disari && sinirOlay.push("uyarı")); oyun.dinle("geriDonduruldu", () => sinirOlay.push("çevrildi"))');
  for (const harita of (secenek.harita ?? 'paris,istanbul,londra,newyork,kapadokya,alpler').split(',')) {
    for (const ucak of await t.js('oyun.ucaklar.map(u => u.id)')) { await t.baslat({ harita, ucak, mod: 'inis' }); await t.js('sinirOlay.length = 0'); await t.ilerlet(3); assert.deepEqual(await t.js('sinirOlay'), [], `${harita} ${ucak}`); assert.equal((await t.durum()).durum, 'ucus'); }
    await t.baslat({ harita, ucak: 'simsek', x: await t.js('oyun.dunya.sinir - 100'), y: 3500, z: 0, bas: 90 }); await t.js('sinirOlay.length = 0'); await t.ilerlet(9);
    assert.deepEqual(await t.js('sinirOlay'), ['uyarı', 'çevrildi'], harita + ' dışarı'); const d = await t.durum(); assert(d.v[0] < 0, harita + ' içeri dönmeli'); console.log('tamam', harita);
  }
}
