import { PERVANELI } from '../cekirdek/ucak-parametreleri.js';
import { yerTutucu } from './_yer-tutucu.js';
export default { id: 'deneme-pervaneli', ad: 'Deneme Pervaneli', sira: 90, aciklama: 'Yer tutucu', param: PERVANELI, kokpit: { x: 0, y: .75, z: 1.7 }, takipMesafe: 13, kur: () => yerTutucu(PERVANELI) };
