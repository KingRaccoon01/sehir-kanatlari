// Ağsız headless Brave ile sınama. Kullanım:
//   node arac/test.mjs kare CIKTI.png harita=deneme saat=gunbatimi x=0 y=300 z=0 bas=90 hiz=60 kamera=takip [sure=1] [kalite=yuksek] [en=1920 boy=1080]
//   node arac/test.mjs kare CIKTI.png harita=paris kamera=sabit yer=-800,250,900 hedef=0,100,0 [fov=60]
//   node arac/test.mjs senaryo arac/senaryolar/ucus.mjs CIKTI_KLASORU [harita=...]
//   node arac/test.mjs hiz harita=paris y=300 [sure=8]            -> konsol hatası, kare süresi, çizim çağrısı
//   node arac/test.mjs video CIKTI.mp4 harita=paris saat=gece sure=10 [senaryo=dosya.mjs]
// sayfa=DOSYA.html başka derlemeyi açar; harita yazılmazsa ya da 'deneme' ise sayfa, deneme adasıyla geçici olarak derlenir
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), BRAVE = process.env.BRAVE ?? 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe', uyu = ms => new Promise(r => setTimeout(r, ms));

// Yeniden kullanılan geçici profil yuvası: aynı anda çalışanlar ayrı yuva alır, klasör birikmez, silme gerekmez
function profilYuvasi() {
  for (let i = 0; ; i++) {
    const yuva = path.join(os.tmpdir(), 'sehir-kanatlari-profil-' + i), sahip = path.join(yuva, 'sahip.txt'); fs.mkdirSync(yuva, { recursive: true });
    let pid = 0; try { pid = +fs.readFileSync(sahip, 'utf8'); process.kill(pid, 0); } catch { pid = 0; } if (pid && pid !== process.pid) continue; if (fs.existsSync(path.join(yuva, 'lockfile'))) continue; // kapatılmış ama henüz ölmemiş Brave profili tutuyor
    if (pid === process.pid && acikYuvalar.has(yuva)) continue; fs.writeFileSync(sahip, String(process.pid)); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 120); if (+fs.readFileSync(sahip, 'utf8') !== process.pid) continue; // aynı anda kapan başkası varsa
    acikYuvalar.add(yuva); return yuva;
  }
}
const acikYuvalar = new Set();
export async function tarayiciAc({ bayraklar = [], sayfa, deneme = false, en = 1920, boy = 1080, canli = false, yeniProfil } = {}) { // yeniProfil: boş klasör yolu (ilk açılış, soğuk gölgelendirici önbelleği)
  if (yeniProfil) fs.mkdirSync(yeniProfil, { recursive: true }); const profil = yeniProfil ?? profilYuvasi(), acilis = Date.now();
  if (!sayfa) { sayfa = path.join(deneme ? profil : KOK, 'index.html'); if (deneme && spawnSync(process.execPath, [path.join(KOK, 'arac/derle.mjs'), sayfa], { env: { ...process.env, DENEME: '1' }, stdio: ['ignore', 'ignore', 'inherit'] }).status) throw new Error('deneme adalı sayfa derlenemedi'); }
  const url = pathToFileURL(sayfa).href + (canli ? '' : '#test');
  const surec = spawn(BRAVE, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--proxy-server=127.0.0.1:9', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-pings', '--no-first-run', '--disable-extensions', '--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required', `--window-size=${en},${boy}`, ...bayraklar, 'about:blank'], { stdio: 'ignore' });
  let kapandi = false; const kapat = () => { if (kapandi) return; kapandi = true; spawnSync('taskkill', ['/PID', String(surec.pid), '/T', '/F'], { stdio: 'ignore' }); acikYuvalar.delete(profil); process.off('exit', kapat); }; process.on('exit', kapat);
  const dosya = path.join(profil, 'DevToolsActivePort'); for (let i = 0; i < 120 && !((fs.statSync(dosya, { throwIfNoEntry: false })?.mtimeMs ?? 0) >= acilis - 50); i++) await uyu(100); await uyu(100); const kapi = fs.readFileSync(dosya, 'utf8').split('\n')[0];
  let hedef; for (let i = 0; i < 40 && !hedef; i++) { hedef = (await fetch(`http://127.0.0.1:${kapi}/json`).then(y => y.json()).catch(() => [])).find(t => t.type === 'page'); if (!hedef) await uyu(100); }
  const ws = new WebSocket(hedef.webSocketDebuggerUrl); await new Promise((r, h) => { ws.onopen = r; ws.onerror = h; }); let no = 0; const bekleyen = new Map(), hatalar = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { bekleyen.get(m.id)?.(m); bekleyen.delete(m.id); return; } const p = m.params; let ileti = null;
    if (m.method === 'Runtime.exceptionThrown') ileti = 'İSTİSNA ' + (p.exceptionDetails.exception?.description ?? p.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'assert'].includes(p.type)) ileti = p.type + ' ' + p.args.map(a => a.value ?? a.description).join(' '); else if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(p.entry.level)) ileti = p.entry.level + ' ' + p.entry.text;
    if (ileti && hatalar.length < 40) { hatalar.push(ileti.slice(0, 1500)); console.log('[konsol]', ileti.slice(0, 1500)); } };
  const cdp = (method, params = {}) => new Promise((r, h) => { bekleyen.set(++no, m => m.error ? h(new Error(method + ': ' + m.error.message)) : r(m.result)); ws.send(JSON.stringify({ id: no, method, params })); });
  const js = async ifade => { const r = await cdp('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: en, height: boy, deviceScaleFactor: 1, mobile: false }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'try { localStorage.clear(); } catch {}' }); await cdp('Page.navigate', { url });
  for (let i = 0; !await js('!!window.oyun').catch(() => false); i++) { if (i > 300) { kapat(); throw new Error('oyun açılmadı: ' + hatalar.join('\n')); } await uyu(100); }
  const KARE = 1 / 60, basili = new Set(); let kayit = null;
  const goruntu = async (bicim = 'png') => Buffer.from((await cdp('Page.captureScreenshot', { format: bicim, ...(bicim === 'jpeg' ? { quality: 93 } : {}) })).data, 'base64');
  const t = {
    cdp, js, hatalar, kapat,
    /** Oyunu başlatır; konum (x,y,z,bas,hiz) verilirse oradan. */
    async baslat({ harita = 'deneme', ucak, mod = 'serbest', saat = 'gunduz', baslangic, x, y, z, bas = 0, hiz, yunus, gaz, kamera, yer, hedef, fov, kalite = 'yuksek' } = {}) {
      if (harita === 'deneme' && !await js('oyun.haritalar.some(h => h.id === "deneme")')) throw new Error('Bu sayfada deneme adası yok: DENEME=1 ile derle ya da sayfa= verme');
      const b = x !== undefined || z !== undefined || y !== undefined ? { x: +(x ?? 0), z: +(z ?? 0), bas: +bas, ...(y !== undefined ? { y: +y } : {}), ...(hiz !== undefined ? { hiz: +hiz } : {}), ...(yunus !== undefined ? { yunus: +yunus } : {}), ...(gaz !== undefined ? { gaz: +gaz } : {}) } : baslangic, b0 = Date.now();
      const secim = { harita, mod, saat, baslangic: b, ucak: ucak ?? await js('oyun.ucaklar[0].id') };
      await js(`oyun.ayarla({ kalite: ${JSON.stringify(kalite)}, otomatikCozunurluk: false }); oyun.baslat(${JSON.stringify(secim)})`); t.yukleme = Date.now() - b0;
      if (kamera === 'sabit') await t.sabitKamera(yer.split(',').map(Number), hedef.split(',').map(Number), fov ? +fov : 60); else if (kamera) await js(`oyun.kamera.sec(${JSON.stringify(kamera)})`);
    },
    sabitKamera: (yer, hedef, fov = 60) => js(`oyun.kamera.sabitle(${JSON.stringify(yer)}, ${JSON.stringify(hedef)}, ${fov})`),
    /** Oyun saatini sn kadar ilerletir (her kare 1/60 sn; video kaydında her kare yazılır). */
    async ilerlet(sn) { const n = Math.max(1, Math.round(sn / KARE)); if (!kayit) { for (let i = 0; i < n; i += 30) await js(`for (let i = 0; i < ${Math.min(30, n - i)}; i++) oyun.kare(${KARE})`); return; } for (let i = 0; i < n; i++) { await js(`oyun.kare(${KARE}); new Promise(r => requestAnimationFrame(r))`); await new Promise(async r => kayit.stdin.write(await goruntu('jpeg'), r)); } },
    /** Gerçek tuş olayı; ad: event.code (KeyW, ArrowUp, Space...). */
    async bas(...kodlar) { for (const k of kodlar) { basili.add(k); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: k, key: k.replace(/^(Key|Digit)/, ''), windowsVirtualKeyCode: SANAL[k] ?? k.charCodeAt(k.length - 1) }); } },
    async birak(...kodlar) { for (const k of kodlar.length ? kodlar : [...basili]) { basili.delete(k); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', code: k, key: k.replace(/^(Key|Digit)/, ''), windowsVirtualKeyCode: SANAL[k] ?? k.charCodeAt(k.length - 1) }); } },
    /** Bir tuşu sn kadar basılı tutar. */
    async tut(kod, sn) { await t.bas(kod); await t.ilerlet(sn); await t.birak(kod); },
    durum: () => js('({ durum: oyun.durum, kamera: oyun.kamera.mod, ...oyun.ucus, olaylar: undefined })'),
    async kare(cikti) { fs.mkdirSync(path.dirname(path.resolve(cikti)), { recursive: true }); await js('new Promise(r => requestAnimationFrame(() => { oyun.kare(0); requestAnimationFrame(r); }))'); fs.writeFileSync(cikti, await goruntu(cikti.endsWith('.png') ? 'png' : 'jpeg')); console.log('kare', cikti); },
    kayitBasla(cikti) { fs.mkdirSync(path.dirname(path.resolve(cikti)), { recursive: true }); kayit = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', cikti], { stdio: ['pipe', 'inherit', 'inherit'] }); },
    async kayitBitir() { const k = kayit; kayit = null; k.stdin.end(); await new Promise(r => k.on('exit', r)); },
    /** GPU dahil gerçek kare süresi (ms): her karede okuma yaparak bitmesini bekler. */
    olc: (n = 60) => js(`(()=>{const g=oyun.cizer.r.getContext(),p=new Uint8Array(4),s=[];for(let i=0;i<${n};i++){const b=performance.now();oyun.kare(1/60);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);s.push(performance.now()-b)}s.sort((a,b)=>a-b);const e=g.getExtension('WEBGL_debug_renderer_info');return {ortancaMs:+s[${n}>>1].toFixed(2),p95Ms:+s[Math.floor(${n}*.95)].toFixed(2),...oyun.cizer.bilgi,boyut:oyun.cizer.boyut.toArray().join('x'),geometri:oyun.cizer.r.info.memory.geometries,doku:oyun.cizer.r.info.memory.textures,kart:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'}})()`),
  };
  return t;
}
const SANAL = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Space: 32, Escape: 27, Backspace: 8, Enter: 13, Tab: 9, PageUp: 33, PageDown: 34 };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [is, ...arg] = process.argv.slice(2), secenek = Object.fromEntries(arg.filter(a => a.includes('=')).map(a => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])), yerler = arg.filter(a => !a.includes('='));
  if (!['kare', 'senaryo', 'hiz', 'video'].includes(is)) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 7).join('\n')); process.exit(1); }
  const { en = 1920, boy = 1080, sure, senaryo, sayfa, ...oyunSec } = secenek, t = await tarayiciAc({ en: +en, boy: +boy, sayfa: sayfa && path.resolve(sayfa), deneme: (oyunSec.harita ?? 'deneme') === 'deneme' }); let kod = 0;
  try {
    if (is === 'kare') { await t.baslat(oyunSec); await t.ilerlet(+(sure ?? 1)); await t.kare(yerler[0]); console.log(JSON.stringify(await t.olc(20)), 'yükleme', t.yukleme, 'ms'); }
    else if (is === 'senaryo') await (await import(pathToFileURL(path.resolve(yerler[0])).href)).default(t, { klasor: path.resolve(yerler[1] ?? '.'), secenek: oyunSec });
    else if (is === 'hiz') { await t.baslat(oyunSec); await t.ilerlet(.5); console.log(JSON.stringify(await t.olc(Math.round(+(sure ?? 4) * 60)), null, 1), 'yükleme', t.yukleme, 'ms'); }
    else { t.kayitBasla(yerler[0]); if (senaryo) await (await import(pathToFileURL(path.resolve(senaryo)).href)).default(t, { klasor: path.dirname(path.resolve(yerler[0])), secenek: oyunSec }); else { await t.baslat(oyunSec); await t.ilerlet(+(sure ?? 8)); } await t.kayitBitir(); console.log('video', yerler[0]); }
    if (t.hatalar.some(h => !h.startsWith('warning'))) kod = 1; console.log(t.hatalar.length ? t.hatalar.length + ' konsol iletisi' : 'konsol temiz');
  } catch (e) { console.log('HATA', e.stack ?? e); kod = 1; }
  t.kapat(); process.exit(kod);
}
