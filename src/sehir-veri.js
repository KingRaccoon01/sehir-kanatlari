// Şehir verisi çözücüsü. Bağımlılıksız; tarayıcı ve Node 18+. Biçim: veri/BICIM.md
export const YOL_TURLERI = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'demiryolu'];
export const BINA_TURLERI = ['genel', 'konut', 'ev', 'ticari', 'ofis', 'sanayi', 'dini', 'cami', 'kamu', 'kule', 'depo', 'tarihi'];
export const CATI_TURLERI = ['duz', 'besik', 'kirma', 'piramit', 'kubbe', 'sogan', 'mansard', 'yuvarlak', 'tek_egim', 'koni'];

async function ac(girdi) {
  let b = typeof girdi === 'string' ? Uint8Array.from(atob(girdi), (c) => c.charCodeAt(0)) : new Uint8Array(girdi);
  if (b[0] === 0x1f && b[1] === 0x8b) {
    const akis = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
    b = new Uint8Array(await new Response(akis).arrayBuffer());
  }
  return b;
}

/** girdi: .bin.gz içeriği (Uint8Array / ArrayBuffer) ya da base64 dizgisi. */
export async function sehirCoz(girdi) {
  const b = await ac(girdi);
  if (String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'SKV1') throw new Error('SKV1 değil');
  let i = 4;
  const bayt = () => b[i++];
  const sayi = () => { // işaretsiz LEB128
    let v = 0, carpan = 1, c;
    do { c = b[i++]; v += (c & 127) * carpan; carpan *= 128; } while (c & 128);
    return v;
  };
  const isaretli = () => { const v = sayi(); return v % 2 ? -(v + 1) / 2 : v / 2; };

  const uzunluk = sayi();
  const baslik = JSON.parse(new TextDecoder().decode(b.subarray(i, (i += uzunluk))));
  const BIRIM = baslik.birim;

  const halka = (kalem) => { // kalem: [x, z] birim cinsinden, yerinde güncellenir
    const n = sayi(), p = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) {
      kalem[0] += isaretli(); kalem[1] += isaretli();
      p[2 * k] = kalem[0] * BIRIM; p[2 * k + 1] = kalem[1] * BIRIM;
    }
    return p;
  };
  const halkalar = () => {
    const kalem = [0, 0];
    return Array.from({ length: sayi() }, () => halka(kalem));
  };

  const { x0, z0, adim, nx, nz, birim: yBirim } = baslik.yukseklik;
  const ham = new Int32Array(nx * nz), veri = new Float32Array(nx * nz);
  for (let r = 0; r < nz; r++) for (let c = 0; c < nx; c++) {
    const k = r * nx + c;
    const tahmin = r && c ? ham[k - 1] + ham[k - nx] - ham[k - nx - 1] : c ? ham[k - 1] : r ? ham[k - nx] : 0;
    ham[k] = tahmin + isaretli();
    veri[k] = ham[k] * yBirim;
  }
  /** Zemin (suda: su yüzeyi) yüksekliği, metre. */
  const h = (x, z) => {
    const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / adim)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / adim));
    const c = u | 0, r = v | 0, fu = u - c, fv = v - r, k = r * nx + c;
    return (veri[k] * (1 - fu) + veri[k + 1] * fu) * (1 - fv) + (veri[k + nx] * (1 - fu) + veri[k + nx + 1] * fu) * fv;
  };

  const su = halkalar(), park = halkalar(), orman = halkalar();

  const kalem = [0, 0];
  const yollar = Array.from({ length: sayi() }, () => {
    const tur = YOL_TURLERI[bayt()], bayrak = bayt(), genislik = bayt() * BIRIM, adNo = sayi();
    return { tur, kopru: !!(bayrak & 1), genislik, ad: adNo ? baslik.adlar[adNo - 1] : null, nokta: halka(kalem) };
  });

  const binalar = [], karolar = [];
  for (let k = sayi(); k > 0; k--) {
    const ix = isaretli(), iz = isaretli(), adet = sayi();
    const karo = { ix, iz, x: ix * baslik.karo, z: iz * baslik.karo, bas: binalar.length, son: binalar.length + adet };
    const bk = [karo.x / BIRIM, karo.z / BIRIM];
    for (let n = 0; n < adet; n++) {
      const tur = BINA_TURLERI[bayt()], bayrak = bayt();
      const yukseklik = sayi() * BIRIM;
      const altYukseklik = bayrak & 32 ? sayi() * BIRIM : 0;
      const delikSayisi = bayrak & 64 ? sayi() : 0;
      const dis = halka(bk);
      const delikKalemi = [bk[0], bk[1]];
      const delikler = Array.from({ length: delikSayisi }, () => halka(delikKalemi));
      binalar.push({ tur, cati: CATI_TURLERI[bayrak & 15], parca: !!(bayrak & 16), yukseklik, altYukseklik, dis, delikler });
    }
    karolar.push(karo);
  }

  /** Nokta su poligonlarının içinde mi (çift-tek kuralı). */
  const suMu = (x, z) => icindeMi(su, x, z);

  return { ...baslik, yukseklik: { x0, z0, adim, nx, nz, veri }, h, su, park, orman, yollar, binalar, karolar, suMu };
}

export function icindeMi(halkaListesi, x, z) {
  let ic = false;
  for (const p of halkaListesi)
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      if (p[i + 1] > z !== p[j + 1] > z && x < p[i] + ((z - p[i + 1]) / (p[j + 1] - p[i + 1])) * (p[j] - p[i])) ic = !ic;
  return ic;
}
