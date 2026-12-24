import { JET } from '../cekirdek/ucak-parametreleri.js';
import { yerTutucu } from './_yer-tutucu.js';
export default { id: 'deneme-jet', ad: 'Deneme Jet', sira: 91, aciklama: 'Yer tutucu', param: JET, kokpit: { x: 0, y: .8, z: 2.2 }, takipMesafe: 17, kur: () => yerTutucu(JET, { jet: true, renk: 0x28527a }) };
