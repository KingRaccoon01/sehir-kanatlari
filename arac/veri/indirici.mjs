// Bütçeli, önbellekli indirici. İnen her bayt (hatalar dahil) kalıcı deftere yazılır.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const KLASOR = path.dirname(fileURLToPath(import.meta.url));
const DEFTER = path.join(KLASOR, 'indirme-defteri.json');
const ONBELLEK = path.join(KLASOR, 'onbellek');
export const SINIR = 95e6;
const EL_SIKISMA = 8000; // TLS el sıkışması + HTTP başlıkları için istek başına pay

export const defter = fs.existsSync(DEFTER) ? JSON.parse(fs.readFileSync(DEFTER)) : { toplam: 0, kayitlar: [] };
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function yaz(ad, bayt, durum) {
  defter.toplam += bayt;
  defter.kayitlar.push({ ad, bayt, durum, zaman: new Date().toISOString() });
  fs.writeFileSync(DEFTER, JSON.stringify(defter, null, 1));
}

function istek(url, govde, ad) {
  return new Promise((coz, red) => {
    if (defter.toplam + EL_SIKISMA >= SINIR) return red(new Error('BUTCE'));
    const basliklar = { 'User-Agent': 'city-data-script/1.0', 'Accept-Encoding': 'gzip', Accept: '*/*' };
    if (govde) {
      basliklar['Content-Type'] = 'application/x-www-form-urlencoded';
      basliklar['Content-Length'] = Buffer.byteLength(govde);
    }
    let bayt = EL_SIKISMA, bitti = false;
    const kapat = (durum, hata, veri) => {
      if (bitti) return;
      bitti = true;
      yaz(ad, bayt, durum);
      hata ? red(hata) : coz({ durum, veri });
    };
    const r = https.request(url, { method: govde ? 'POST' : 'GET', headers: basliklar, agent: false }, (y) => {
      const parcalar = [];
      y.on('data', (p) => {
        parcalar.push(p);
        bayt += p.length;
        if (defter.toplam + bayt >= SINIR) { kapat('butce', new Error('BUTCE')); r.destroy(); }
      });
      y.on('end', () => {
        let veri = Buffer.concat(parcalar);
        try { if (y.headers['content-encoding'] === 'gzip') veri = zlib.gunzipSync(veri); }
        catch (e) { return kapat(y.statusCode, e); }
        kapat(y.statusCode, null, veri);
      });
      y.on('error', (e) => kapat('kopuk', e));
    });
    r.setTimeout(240000, () => r.destroy(new Error('zaman asimi')));
    r.on('error', (e) => kapat('hata', e));
    r.end(govde);
  });
}

// gzip uygulayan tek genel ayna; overpass-api.de sıkıştırmadan gönderiyor (5-7 kat pahalı).
const OVERPASS = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter';

export async function overpass(ad, sorgu, denemeSayisi = 6) {
  const dosya = path.join(ONBELLEK, ad + '.json.gz');
  if (fs.existsSync(dosya)) return JSON.parse(zlib.gunzipSync(fs.readFileSync(dosya)));
  for (let deneme = 0; deneme < denemeSayisi; deneme++) {
    await bekle(deneme ? 20000 * deneme : 3000);
    try {
      const { durum, veri } = await istek(OVERPASS, 'data=' + encodeURIComponent(sorgu), ad);
      if (durum === 200) {
        const json = JSON.parse(veri);
        if (!json.remark) {
          fs.writeFileSync(dosya, zlib.gzipSync(veri));
          console.log(ad, json.elements.length, 'öğe, toplam', (defter.toplam / 1e6).toFixed(2), 'MB');
          return json;
        }
        console.log(ad, 'remark:', json.remark);
      } else console.log(ad, 'HTTP', durum, String(veri).slice(0, 300).replace(/\s+/g, ' '));
    } catch (e) {
      if (e.message === 'BUTCE') throw e;
      console.log(ad, e.message);
    }
  }
  throw new Error('indirilemedi: ' + ad);
}

export async function yukseklikKaro(z, x, y) {
  const dosya = path.join(ONBELLEK, `yuk-${z}-${x}-${y}.png`);
  if (fs.existsSync(dosya)) return fs.readFileSync(dosya);
  for (let deneme = 0; deneme < 3; deneme++) {
    const { durum, veri } = await istek(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`, null, `yuk-${z}-${x}-${y}`);
    if (durum === 200) { fs.writeFileSync(dosya, veri); return veri; }
    await bekle(3000);
  }
  throw new Error(`yükseklik karosu inmedi ${z}/${x}/${y}`);
}

/** Büyük bina karosu sunucuda zaman aşımına uğrarsa dörde bölüp birleştirir. */
export async function overpassBolerek(ad, p, sorguYap, derinlik = 0) {
  try { return await overpass(ad, sorguYap(p), derinlik < 2 ? 2 : 6); }
  catch (e) {
    if (e.message === 'BUTCE' || derinlik >= 2) throw e;
    const [g, b, k, d] = p.map(Number), oy = (g + k) / 2, ox = (b + d) / 2, ogeler = [];
    let i = 0;
    for (const alt of [[g, b, oy, ox], [g, ox, oy, d], [oy, b, k, ox], [oy, ox, k, d]])
      ogeler.push(...(await overpassBolerek(`${ad}-${i++}`, alt.map((v) => v.toFixed(5)), sorguYap, derinlik + 1)).elements);
    const json = { elements: ogeler };
    fs.writeFileSync(path.join(ONBELLEK, ad + '.json.gz'), zlib.gzipSync(JSON.stringify(json)));
    return json;
  }
}
