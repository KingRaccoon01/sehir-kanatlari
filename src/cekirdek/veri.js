// index.html'e gzip+base64 gömülü ikili dosyayı açar. Kimlik: import yol from 'gomulu:veri/paris.bin'
export async function veriAc(yol) {
  const e = document.getElementById('veri:' + yol); if (!e) throw new Error('Gömülü veri yok: ' + yol);
  const sikisik = await fetch('data:application/octet-stream;base64,' + e.textContent);
  return new Response(sikisik.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
