// Menü ve ekranların görünümü: havacılık haritası paftası. Lacivert mürekkep, macenta rota.
const PAFTA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='900' fill='none'%3E%3Cg stroke='%23a9a27c' stroke-opacity='.35' stroke-width='1.2'%3E%3Cpath d='M1180 90c130-30 260 50 250 160s-150 90-190 190-190 100-240 10 10-130 0-220 80-115 180-140z'/%3E%3Cpath d='M1190 130c100-20 190 40 185 115s-110 70-145 150-135 75-170 8 8-100 0-165 50-92 130-108z'/%3E%3Cpath d='M1200 170c65-12 125 28 120 78s-75 48-98 105-85 45-105 5 5-68 2-110 32-68 81-78z'/%3E%3Cpath d='M-40 640c140-80 250 10 370 20s190 80 150 180-200 60-300 110-240-10-220-120-70-140 0-190z'/%3E%3Cpath d='M10 685c100-55 180 5 270 18s135 52 108 122-140 45-215 80-170-8-155-80-52-105-8-140z'/%3E%3C/g%3E%3Cg stroke='%232a6fa8' stroke-opacity='.22'%3E%3Cpath d='M0 225h1600M0 450h1600M0 675h1600M320 0v900M640 0v900M960 0v900M1280 0v900' stroke-dasharray='2 6'/%3E%3Ccircle cx='1420' cy='760' r='150' stroke-width='14' stroke-opacity='.1'/%3E%3C/g%3E%3Cpath d='M40 860L520 560 980 700 1560 210' stroke='%23b5176b' stroke-opacity='.28' stroke-width='3' stroke-dasharray='14 9'/%3E%3C/svg%3E\")";

export default `
#ekran,#gosterge{--kagit:#e9eee8;--murekkep:#13233f;--macenta:#b5176b;--mavi:#2a6fa8;--amber:#ffb000;--soluk:#52607a;font-family:Bahnschrift,"DIN Alternate","Segoe UI",system-ui,sans-serif}
[hidden]{display:none!important}
#ekran{position:fixed;inset:0;display:flex;overflow:auto;color:var(--murekkep);font-size:clamp(14px,min(1.25vw,2.2vh),21px);z-index:2}
#ekran>*{margin:auto}
#ekran[data-durum=menu],#ekran[data-sayfa=yukleme]{background:var(--kagit) ${PAFTA} center/cover!important}
#ekran[data-sayfa=duraklat],#ekran[data-sayfa=kaza],#ekran[data-sayfa=sonuc],#ekran[data-sayfa=ayarlar],#ekran[data-sayfa=kontroller],#ekran[data-sayfa=kunye]{background:#0a1224a8}
#ekran h1,#ekran h2,#ekran h3,#ekran p{margin:0}
#ekran button{font:inherit;color:inherit;cursor:pointer;background:var(--kagit);border:2px solid var(--murekkep);border-radius:2px;padding:.55em 1.1em}
#ekran button:hover:not(:disabled){background:#d5ddd8}
#ekran :focus-visible{outline:4px solid var(--macenta);outline-offset:3px}
#ekran button.ana{background:var(--macenta);border-color:var(--macenta);color:#fff;font-weight:700;font-size:1.25em;padding:.6em 2em}
#ekran button.ana:hover{background:#93105a}
#ekran button.ana:focus-visible{outline-color:var(--murekkep)}
#ekran button.ince{border-color:transparent;background:none;text-decoration:underline;text-underline-offset:.3em}
#ekran button:disabled{opacity:.45;cursor:default;border-style:dashed}
.pafta{width:min(94vw,78em);display:flex;flex-direction:column;gap:1.3em;padding:1.4em 0}
.pafta header{display:flex;align-items:end;justify-content:space-between;border-bottom:3px double var(--murekkep);padding-bottom:.5em}
.pafta h1{font-size:3.3em;line-height:1;font-stretch:condensed;font-weight:700;letter-spacing:-.01em}
#ekran h2{font-size:1.15em;margin-bottom:.45em}
#ekran .sira~h2{margin-top:1.1em}
#ekran h3{font-size:1em;margin:.2em 0 .4em}
.sira{display:flex;flex-wrap:wrap;gap:.6em}
.haritalar{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.4em,1fr))}
#ekran .secenek{display:flex;flex-direction:column;align-items:center;gap:.15em;min-width:6.5em}
#ekran .secenek svg{width:5em;height:3.1em;--kagit:#e9eee8}
#ekran .secenek small{font-size:.78em;color:var(--soluk)}
#ekran .secenek[aria-pressed=true]{background:var(--murekkep);color:#fff;box-shadow:0 .35em 0 var(--macenta)}
#ekran .secenek[aria-pressed=true] small{color:#c4cee0}
#ekran .secenek[aria-pressed=true] svg{--kagit:#13233f}
#ekran .aciklama{color:var(--soluk);margin-top:.7em;min-height:1.4em;max-width:62ch}
.ikili{display:grid;grid-template-columns:1fr 1fr;gap:2.5em}
.pafta footer{display:flex;align-items:center;justify-content:space-between;gap:1em;border-top:2px solid var(--murekkep);padding-top:.9em}
.pafta footer p{display:flex;flex-direction:column;font-size:1.15em}
.pafta footer span{color:var(--macenta)}
.hata{background:#7a1420;color:#fff;padding:.7em 1em}
.kart{background:var(--kagit);border:2px solid var(--murekkep);box-shadow:.6em .6em 0 #0a122488;padding:1.6em 2em;display:flex;flex-direction:column;gap:.7em;min-width:19em;max-width:min(92vw,34em)}
.kart.genis{width:min(92vw,46em);max-width:none;max-height:94vh;overflow:auto;margin:auto}
.kart>h2{font-size:2em!important;border-bottom:3px double var(--murekkep);padding-bottom:.25em;margin:0!important}
.kart footer{display:flex;justify-content:flex-end}
.kart dl{display:grid;grid-template-columns:auto auto;gap:.3em 1.5em;margin:.2em 0 .5em}
.kart dt{color:var(--soluk)}.kart dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}
.kart .neden{font-size:1.2em}
#ekran .anahtar{display:grid;grid-template-columns:1fr auto;text-align:left;column-gap:1em;padding:.35em .9em}
.anahtar small{grid-column:1;color:var(--soluk)}.anahtar i{grid-column:2;grid-row:1/3;align-self:center;font-style:normal;min-width:4em;text-align:center;border:2px solid;padding:.1em .4em}
.anahtar[aria-checked=true] i{background:var(--murekkep);color:#fff;border-color:var(--murekkep)}
.kaydirac{display:grid;grid-template-columns:8em 1fr 3.5em;align-items:center;gap:1em}
.kaydirac input{accent-color:var(--macenta);width:100%}
.kart table{border-collapse:collapse;font-size:.95em}
.kart th{text-align:left;border-bottom:2px solid var(--murekkep);padding:.2em .6em}
.kart td{border-bottom:1px solid #13233f30;padding:.22em .6em}
.yildizlar{font-size:3em;line-height:1;color:#b9c2bd;letter-spacing:.15em}.yildizlar .dolu{color:var(--macenta)}
.puan{font-size:2.6em;line-height:1}.puan small{font-size:.4em}
.rekor{color:var(--macenta);font-weight:700}
.madalya{width:4em;height:4em;border-radius:50%;align-self:center;border:.35em double #fff8;box-shadow:0 0 0 3px var(--murekkep)}
.madalya.altin{background:#d9a514}.madalya.gumus{background:#a9b4c2}.madalya.bronz{background:#a8662f}
.sonuc h2,.sonuc .yildizlar,.sonuc .puan,.sonuc .rekor{text-align:center}
.yukleme{width:min(80vw,34em);text-align:center}
.yukleme h2{font-size:3em!important;font-stretch:condensed}
.rota{--oran:0;position:relative;height:3.5em;margin:1em 0}
.rota::before,.rota i{content:"";position:absolute;left:0;top:50%;height:3px;width:100%;background:repeating-linear-gradient(90deg,#13233f55 0 12px,transparent 12px 20px)}
.rota i{width:calc(var(--oran)*100%);background:var(--macenta)}
.rota svg{position:absolute;width:4em;height:2.5em;top:.5em;left:calc(var(--oran)*100% - 2em);color:var(--murekkep);transition:left .25s linear;will-change:transform;animation:suzul 1s ease-in-out infinite alternate}
@keyframes suzul{from{transform:translateY(-.25em) rotate(-2deg)}to{transform:translateY(.25em) rotate(2deg)}} /* yalnız transform: ana iş parçacığı geometri kurarken de akar */
.yukleme .ipucu{margin-top:1.6em;color:var(--soluk)}
@media(max-width:800px){.ikili{grid-template-columns:1fr}.pafta h1{font-size:2.4em}}
@media(prefers-reduced-motion:reduce){.rota svg{transition:none;animation:none}}
`;
