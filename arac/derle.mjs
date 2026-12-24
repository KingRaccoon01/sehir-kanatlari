// node arac/derle.mjs [çıktı=index.html]  -> çift tıklanınca internetsiz açılan tek dosya
// DENEME=1: yalnız testler için, src/haritalar/_deneme.js de kaydolur (oyuncuya giden derlemede kullanma)
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), NM = process.env.NODE_MODULES ?? 'C:/Dev/threejs/node_modules', cikti = path.resolve(process.argv[2] ?? path.join(KOK, 'index.html'));
const { rolldown } = await import('file:///' + NM + '/rolldown/dist/index.mjs'), veriler = new Set();
const topla = {
  name: 'sehir-kanatlari',
  resolveId: k => k === 'sanal:moduller' || k.startsWith('gomulu:') ? '\0' + k : null,
  load(k) {
    if (k.startsWith('\0gomulu:')) { const yol = k.slice(8); if (!fs.existsSync(path.join(KOK, yol))) throw new Error('Gömülecek veri yok: ' + yol); veriler.add(yol); return { code: `export default ${JSON.stringify(yol)};`, moduleType: "js" }; }
    if (k !== '\0sanal:moduller') return null; let no = 0, bas = '';
    const listeler = ['haritalar', 'ucaklar', 'modlar', 'eklentiler'].map(ad => { const adlar = fs.readdirSync(path.join(KOK, 'src', ad)).filter(d => d.endsWith('.js') && (!d.startsWith('_') || (process.env.DENEME && d === '_deneme.js'))).sort().map(d => { bas += `import m${no} from ${JSON.stringify(path.join(KOK, 'src', ad, d).replace(/\\/g, '/'))};\n`; return 'm' + no++; }); return `export const ${ad} = [${adlar}].sort((a, b) => (a.sira ?? 50) - (b.sira ?? 50));`; });
    return bas + listeler.join('\n');
  },
};
const paket = await rolldown({ input: path.join(KOK, 'src/ana.js'), plugins: [topla], moduleTypes: { '.md': 'text' }, resolve: { modules: [NM, 'node_modules'] } }), { output } = await paket.generate({ format: 'esm', minify: !process.env.OKUNUR });
if (output.length !== 1) throw new Error('Tek parça beklenirken ' + output.length + ' parça çıktı (dinamik import kullanma).');
const kod = output[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const gomulu = [...veriler].sort().map(yol => { const ham = fs.readFileSync(path.join(KOK, yol)), gz = ham[0] === 0x1f && ham[1] === 0x8b ? ham : zlib.gzipSync(ham, { level: 9 }); console.log('veri', yol, (ham.length / 1e6).toFixed(2), '->', (gz.length / 1e6).toFixed(2), 'MB'); return `<script type="application/octet-stream" id="veri:${yol}">${gz.toString('base64')}</script>\n`; }).join('');
const lisans = `<!--\nBu dosya three.js içerir.\n${fs.readFileSync(path.join(NM, 'three/LICENSE'), 'utf8')}-->\n`; // MIT: bildirim her kopyada kalmalı
fs.writeFileSync(cikti, fs.readFileSync(path.join(KOK, 'src/sayfa.html'), 'utf8').replace('<!--VERI-->', () => lisans + gomulu).replace('/*KOD*/', () => kod)); console.log(cikti, (fs.statSync(cikti).size / 1e6).toFixed(2), 'MB');
