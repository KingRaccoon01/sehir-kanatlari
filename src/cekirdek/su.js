// Ortak su yüzeyi malzemesi: dalgalı, göğü yansıtan, uzakta matlaşan. Geometri yatay (normal +Y) olmalı.
import { MeshStandardMaterial, DataTexture, RGBAFormat, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, MathUtils } from 'three';
let dalga = null;
function dalgaDokusu(n = 256) {
  if (dalga) return dalga; const v = new Uint8Array(n * n * 4), R = i => MathUtils.seededRandom(i + 11), D = Array.from({ length: 46 }, (_, i) => { const f = 1 + R(i) * 15, a = R(i + 99) * Math.PI * 2, kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f); return [kx, ky, R(i + 300) * 6.28, .6 / (1 + Math.hypot(kx, ky))]; });
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { let a = 0, b = 0; for (const [kx, ky, f, g] of D) { const c = Math.cos((kx * x + ky * y) / n * Math.PI * 2 + f) * g; a += c * kx; b += c * ky; } v[i] = MathUtils.clamp(128 + a * 28, 0, 255); v[i + 1] = MathUtils.clamp(128 + b * 28, 0, 255); v[i + 2] = v[i + 3] = 255; }
  dalga = new DataTexture(v, n, n, RGBAFormat); dalga.wrapS = dalga.wrapT = RepeatWrapping; dalga.minFilter = LinearMipmapLinearFilter; dalga.magFilter = LinearFilter; dalga.generateMipmaps = true; dalga.anisotropy = 8; dalga.needsUpdate = true; return dalga;
}
/** dalgaBoyu: nehir ~.4, boğaz 1, açık deniz ~1.6 */
export function suMalzemesi({ renk = 0x0b2a33, dalgaBoyu = 1 } = {}) {
  const m = new MeshStandardMaterial({ color: renk, roughness: .1, metalness: 0 }); m.userData.ortakDoku = true;
  m.onBeforeCompile = s => {
    s.uniforms.uDalga = { value: dalgaDokusu() }; s.uniforms.uBoyD = { value: dalgaBoyu };
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D uDalga; uniform float uBoyD; vec2 egimD = vec2(0.); float uzakD = 0.;\nvoid main() { { vec3 g = vGor*mat3(viewMatrix); vec2 p = (cameraPosition.xz + g.xz)/uBoyD; float t = ZAMAN; uzakD = length(g); egimD = (texture2D(uDalga, p/23. + t*vec2(.021,.013)).xy + texture2D(uDalga, p.yx/61. - t*vec2(.011,.008)).xy + texture2D(uDalga, p/240. + t*vec2(.004,-.003)).xy*1.2 + texture2D(uDalga, p.yx/900.).xy*.8 - 2.008)*.16; }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .3, smoothstep(150., 5000., uzakD));')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix)*vec3(egimD.x, 1., egimD.y));');
  };
  return m;
}
