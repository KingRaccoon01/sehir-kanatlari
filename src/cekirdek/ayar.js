// Kalıcı ayarlar: kayıttan yalnız türü ve aralığı doğru olan değer alınır, gerisi varsayılan kalır.
export const VARSAYILAN_AYAR = { kalite: 'yuksek', otomatikCozunurluk: true, yardim: true, tersYunus: false, fareUcus: false, ses: .7, turbulans: .5 };

export function ayarSuz(kayitli, kaliteler) {
  const ayar = { ...VARSAYILAN_AYAR };
  for (const ad in ayar) {
    const deger = kayitli?.[ad]; if (typeof deger !== typeof ayar[ad]) continue;
    if (ad === 'kalite' ? Object.hasOwn(kaliteler, deger) : typeof deger !== 'number' || (deger >= 0 && deger <= 1)) ayar[ad] = deger;
  }
  return ayar;
}
