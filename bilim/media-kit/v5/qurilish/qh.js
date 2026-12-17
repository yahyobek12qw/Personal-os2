// Qurilish — Q-H «Usta hiylasi · №1»: plitkani quvur atrofiga bir urinishda kesish. So'zsiz, 18 s.
// Tuzilma (perfectfittricks qolipi): muammo ✕ → ◀◀ → hiyla (1 ↔ belgi, 2 ↕ belgi, 3 koronka, 4 kesish) → ▶▶ → natija ✓.
// Kamera v5: makro boshlanish, har qadam — yangi burchak, gapirilayotgan narsa (belgi, kesim) qizil, oxirida past burchak.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/apartment.exr.js';
import { qolla } from './zona.js';

const W = 1080, H = 1920, PR = +(new URLSearchParams(location.search).get('pr') || 0.72), END = 18.0;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const ramp = (t, a, b) => sm((t - a) / (b - a)), win = (t, a, b, fi = 0.2, fo = 0.2) => cl((t - a) / fi) * cl((b - t) / fo);
const lerp = (a, b, k) => a + (b - a) * k, D2R = Math.PI / 180;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#E9E1D6');
const cam = new THREE.PerspectiveCamera(30, W / H, 0.02, 50);
const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (o) => { o.castShadow = o.receiveShadow = true; return o; };

// ---------------- o'lchamlar (m) ----------------
const L = 0.30, T = 0.014, G = 0.004, S = L + G;          // plitka, qalinlik, chok
const PX = 0.06, PZ = -0.07, PR_ = 0.014, HR = 0.019;      // quvur markazi (nishon katak ichida), radiusi, teshik
const VH = -PZ;                                            // shakl koordinatasida (u = x, v = -z)
const M = {
  pol: std({ color: '#A9A39A', roughness: 0.95 }), plit: std({ color: '#ECE6DC', roughness: 0.32 }), yangi: std({ color: '#F4F0E9', roughness: 0.3 }),
  devor: std({ color: '#EFE8DE', roughness: 0.9 }), quvur: std({ color: '#D8382C', roughness: 0.45 }), qizil: std({ color: '#E0352B', roughness: 0.5, emissive: '#FF2D20', emissiveIntensity: 0.5 }),
  pol2: std({ color: '#C9CDD1', roughness: 0.28, metalness: 0.85 }), qora: std({ color: '#2B2E33', roughness: 0.5, metalness: 0.3 }), xato: std({ color: '#F4F0E9', roughness: 0.3, transparent: true }),
};
// pol, devor, yotqizilgan plitkalar (nishon katak bo'sh)
const pol = sh(new THREE.Mesh(new THREE.BoxGeometry(4, 0.04, 4), M.pol)); pol.position.y = -0.02; scene.add(pol);
const devor = sh(new THREE.Mesh(new THREE.BoxGeometry(4, 1.6, 0.06), M.devor)); devor.position.set(0, 0.8, -L / 2 - S - 0.04); scene.add(devor);
for (let c = -3; c <= 3; c++) for (let r = -1; r <= 4; r++) {
  if (c === 0 && r === 0) continue;
  const b = sh(new THREE.Mesh(new THREE.BoxGeometry(L, T, L), M.plit)); b.position.set(c * S, T / 2, r * S); scene.add(b);
}
const quvur = sh(new THREE.Mesh(new THREE.CylinderGeometry(PR_, PR_, 0.2, 32), M.quvur)); quvur.position.set(PX, 0.06, PZ); scene.add(quvur);
const qopqoq = sh(new THREE.Mesh(new THREE.CylinderGeometry(PR_ * 1.08, PR_ * 1.08, 0.012, 32), M.quvur)); qopqoq.position.set(PX, 0.166, PZ); scene.add(qopqoq);

// ---------------- plitka shakllari ----------------
const ext = (shape, m) => { const g = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelSegments: 2, curveSegments: 48 }); g.rotateX(-Math.PI / 2); return sh(new THREE.Mesh(g, m)); };
const kv = () => { const s = new THREE.Shape(); s.moveTo(-L / 2, -L / 2); s.lineTo(L / 2, -L / 2); s.lineTo(L / 2, L / 2); s.lineTo(-L / 2, L / 2); s.closePath(); return s; };
const teshikli = (u, v) => { const s = kv(); const h = new THREE.Path(); h.absarc(u, v, HR, 0, Math.PI * 2, false); s.holes.push(h); return s; };
const K = 0.0012;
const chap = () => { const s = new THREE.Shape(); s.moveTo(-L / 2, -L / 2); s.lineTo(PX - K, -L / 2); s.lineTo(PX - K, VH - HR); s.absarc(PX, VH, HR, -Math.PI / 2, Math.PI / 2, true); s.lineTo(PX - K, L / 2); s.lineTo(-L / 2, L / 2); s.closePath(); return s; };
const ong = () => { const s = new THREE.Shape(); s.moveTo(PX + K, -L / 2); s.lineTo(L / 2, -L / 2); s.lineTo(L / 2, L / 2); s.lineTo(PX + K, L / 2); s.lineTo(PX + K, VH + HR); s.absarc(PX, VH, HR, Math.PI / 2, -Math.PI / 2, true); s.closePath(); return s; };

// noto'g'ri urinish: teshik 4 sm chetda
const xato = ext(teshikli(PX + 0.045, VH - 0.04), M.xato); scene.add(xato);
// hiyla plitkasi (guruh): A butun → B teshikli → C ikki bo'lak
const tile = new THREE.Group(); scene.add(tile);
const A = ext(kv(), M.yangi), B = ext(teshikli(PX, VH), M.yangi), CL = ext(chap(), M.yangi), CR = ext(ong(), M.yangi);
tile.add(A, B, CL, CR);
// belgilar (qalam chiziqlari — qizil): 1-qadam z bo'ylab x = PX ± r, 2-qadam x bo'ylab z = PZ ± r
const chiziq = (len, alongZ) => { const m = new THREE.Mesh(new THREE.BoxGeometry(alongZ ? 0.0035 : len, 0.0012, alongZ ? len : 0.0035), M.qizil); tile.add(m); return m; };
const L1 = [PX - PR_, PX + PR_].map((x) => { const m = chiziq(L, true); m.position.set(x, T + 0.0018, 0); return m; });
const L2 = [PZ - PR_, PZ + PR_].map((z) => { const m = chiziq(L, false); m.position.set(0, T + 0.0018, z); return m; });
const nuqta = new THREE.Mesh(new THREE.TorusGeometry(HR, 0.0022, 8, 48), M.qizil); nuqta.rotation.x = -Math.PI / 2; nuqta.position.set(PX, T + 0.002, PZ); tile.add(nuqta);
const kesim = chiziq(L, true); kesim.position.set(PX, T + 0.0018, 0);
// koronka (teshik arra) va silliqlash diski
const koronka = new THREE.Group(); scene.add(koronka);
const kor = sh(new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 0.05, 40, 1, true), std({ color: '#C9CDD1', roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide }))); kor.position.y = 0.025; koronka.add(kor);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
koronka.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 0.006, 40), M.pol2)), 0, 0.05, 0));
const tish = new THREE.Mesh(new THREE.TorusGeometry(HR, 0.0025, 6, 40), M.qizil); tish.rotation.x = Math.PI / 2; koronka.add(tish);
koronka.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 12), M.pol2)), 0, 0.12, 0));
koronka.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 20), M.qora)), 0, 0.2, 0));
const disk = new THREE.Group(); scene.add(disk);
const dk = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.003, 48), M.qora)); dk.rotation.z = Math.PI / 2; disk.add(dk);
const hub = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 20), M.qizil)); hub.rotation.z = Math.PI / 2; disk.add(hub);
const qobiq = sh(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.1), M.qora)); qobiq.position.set(0.025, 0.05, 0.02); disk.add(qobiq);

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#FFF1DE', 2.3); sun.position.set(-2.2, 4.5, 3.2); sun.target.position.set(0, 0, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 0.5, far: 12 }); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.01; scene.add(sun);
const fill = new THREE.DirectionalLight('#E6EEFF', 0.7); fill.position.set(3, 2.5, 4); scene.add(fill);
scene.add(new THREE.HemisphereLight('#FFF8EE', '#B8A894', 0.55));

// ---------------- kamera yo'li (Hermite, uzluksiz) ----------------
const KEY = [ // t, nishon x y z, masofa, az, el
  [0.0, 0.06, 0.08, -0.07, 0.46, 30, 9], [0.9, 0.06, 0.13, -0.05, 1.45, 18, 22], [2.5, 0.06, 0.12, -0.06, 1.25, 8, 26],
  [3.7, 0.0, 0.0, 0.1, 2.0, 0, 58], [5.4, 0.03, 0.0, 0.05, 1.55, -10, 62], [7.6, -0.05, 0.0, -0.03, 1.55, 8, 62],
  [9.7, 0.04, 0.02, 0.38, 1.0, 16, 48], [11.5, 0.05, 0.02, 0.42, 1.15, 30, 40], [13.4, 0.0, 0.03, 0.05, 1.7, 4, 48],
  [15.3, 0.06, 0.04, -0.06, 0.78, 32, 17], [18.2, 0.04, 0.04, -0.04, 0.98, 64, 24],
];
function kamera(t) {
  let i = 0; while (i < KEY.length - 2 && t >= KEY[i + 1][0]) i++;
  const k0 = KEY[Math.max(0, i - 1)], k1 = KEY[i], k2 = KEY[i + 1], k3 = KEY[Math.min(KEY.length - 1, i + 2)];
  const h = k2[0] - k1[0], u = cl((t - k1[0]) / h), u2 = u * u, u3 = u2 * u;
  const out = [];
  for (let j = 1; j < 7; j++) {
    const m1 = (k2[j] - k0[j]) / Math.max(0.01, k2[0] - k0[0]) * h, m2 = (k3[j] - k1[j]) / Math.max(0.01, k3[0] - k1[0]) * h;
    out.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2);
  }
  return out;
}

// ---------------- matn qatlami ----------------
const ov = document.getElementById('ov');
const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; ov.appendChild(e); return e; };
const kick = el('kick', 'USTA HIYLASI · №1');
const hl = el('h', '<span class="ln"><span>Quvur atrofiga plitka</span></span><span class="ln"><span><b class="g">1 urinishda</b></span></span>');
const bx = el('badge r', '✕'), bc = el('badge g', '✓'), rw = el('rw', '◀◀'), ff = el('rw', '▶▶');
const QD = [['1', '↔', 3.9, 6.2], ['2', '↕', 6.2, 8.6], ['3', '◎', 8.6, 10.8], ['4', '✂', 10.8, 12.6]].map(([n, s, a, b]) => ({ a, b, e: el('step', `<b>${n}</b><span>${s}</span>`) }));

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
let flt;
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; r(tx); })); scene.environment = env; scene.environmentIntensity = 0.5;
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.06, distanceFalloff: 0.4, intensity: 2.0, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#3a2c20'); composer.addPass(ao);
  flt = new HueSaturationEffect({ saturation: 0.06 });
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.3, luminanceThreshold: 0.9, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), flt, new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.25, offset: 0.4 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await document.fonts.ready;
  let fs = 108; const sp = [...hl.querySelectorAll('.ln>span')]; while (fs > 60 && Math.max(...sp.map((x) => x.offsetWidth)) > 950) { fs -= 4; hl.style.fontSize = fs + 'px'; }
  window.setT = setT; setT(0); setT(0); window.READY = true;
}

const vis = (o, v) => { o.visible = v; };
function setT(t) {
  // --- ✕ urinish: tushadi → quvur ustida qiyshayadi → ◀◀ ortga ---
  const tush = eio((t - 0.7) / 0.85), qay = ramp(t, 2.75, 3.6);
  const yX = t < 2.75 ? lerp(0.42, 0.166 + 0.006, tush) : lerp(0.172, 0.6, qay);
  xato.position.set(0, yX, 0); xato.rotation.z = t < 2.75 ? -0.13 * sm((t - 1.55) / 0.25) * (1 + 0.15 * Math.sin((t - 1.55) * 18) * Math.exp(-(t - 1.55) * 4)) : -0.13 * (1 - qay);
  xato.position.x = Math.sin(-xato.rotation.z) * 0.02 * sm((t - 1.55) / 0.25);
  M.xato.opacity = cl((t - 0.55) / 0.2) * (1 - qay); xato.visible = t > 0.5 && t < 3.6;
  // --- hiyla plitkasi yo'li ---
  const p = new THREE.Vector3(); let rotY = 0;
  const z1 = PZ + PR_ + L / 2 + 0.002, x2 = PX - PR_ - L / 2 - 0.002, yU = T + 0.001; // 1-qadam, 2-qadam, plitkalar ustida
  const WS = new THREE.Vector3(0, yU, 0.42);
  if (t < 4.6) p.set(0, yU, lerp(0.9, z1, eo((t - 3.75) / 0.8)));
  else if (t < 6.3) p.set(0, yU, z1);
  else if (t < 7.0) { const k = eio((t - 6.3) / 0.7); p.set(lerp(0, x2, k), yU + Math.sin(Math.PI * k) * 0.03, lerp(z1, 0, k)); }
  else if (t < 8.7) p.set(x2, yU, 0);
  else if (t < 9.3) { const k = eio((t - 8.7) / 0.6); p.set(lerp(x2, WS.x, k), yU + Math.sin(Math.PI * k) * 0.05, lerp(0, WS.z, k)); }
  else p.copy(WS);
  tile.position.copy(p); tile.rotation.y = rotY; tile.visible = t > 3.72;
  const tesh = t > 10.0, bol = t > 12.1;
  vis(A, !tesh); vis(B, tesh && !bol); vis(CL, bol); vis(CR, bol);
  // ajralish va ▶▶ joyiga
  if (bol) {
    const aj = eo((t - 12.1) / 0.35) * 0.014;
    const f1 = eio((t - 12.65) / 0.8), f2 = eio((t - 13.5) / 0.45), f3 = eio((t - 14.0) / 0.35);
    [[CL, -1], [CR, 1]].forEach(([m, sgn]) => { // quvur ustiga uchib keladi → tik tushadi (o'yiq quvurni o'rab oladi) → chok yopiladi
      const x = lerp(sgn * aj, sgn * 0.03, f1) * (1 - f3);
      const yy = lerp(lerp(0, 0.2, cl(f1 * 1.5)), -yU, f2);
      m.position.set(x, yy, lerp(0, -WS.z, f1));
    });
  } else { CL.position.set(0, 0, 0); CR.position.set(0, 0, 0); }
  // belgilar: chiziq uzunligi chizilganda o'sadi
  const chiz = (m, a, b, alongZ) => { const k = eo((t - a) / (b - a)); m.visible = k > 0.01 && t < 10.4; m.scale.set(alongZ ? 1 : Math.max(0.01, k), 1, alongZ ? Math.max(0.01, k) : 1); };
  L1.forEach((m, j) => chiz(m, 4.8 + j * 0.25, 5.4 + j * 0.25, true)); L2.forEach((m, j) => chiz(m, 7.1 + j * 0.25, 7.7 + j * 0.25, false));
  nuqta.visible = t > 8.0 && t < 10.1; nuqta.scale.setScalar(0.4 + 0.6 * back((t - 8.0) / 0.35));
  kesim.visible = t > 10.5 && t < 12.15; kesim.scale.set(1, 1, Math.max(0.01, eo((t - 10.5) / 0.35)));
  // koronka: tushadi, aylanadi, plitkani teshadi
  const kIn = eo((t - 9.25) / 0.35), kOut = ramp(t, 10.15, 10.55), kCut = ramp(t, 9.6, 10.05);
  koronka.visible = t > 9.2 && t < 10.6;
  koronka.position.set(WS.x + PX, lerp(0.3, yU + T + 0.004, kIn) - kCut * 0.02 + kOut * 0.3, WS.z + PZ);
  koronka.rotation.y = t * 40 * (t > 9.5 && t < 10.2 ? 1 : 0.2);
  // disk: kesim chizig'i bo'ylab orqadan oldinga
  const dI = cl((t - 10.85) / 0.25), dO = ramp(t, 12.05, 12.4), dm = eio((t - 11.0) / 1.05);
  disk.visible = t > 10.8 && t < 12.4;
  disk.position.set(WS.x + PX, lerp(0.25, yU + T * 0.4 + 0.03, dI) + dO * 0.25, WS.z + lerp(-L / 2 - 0.04, L / 2 + 0.04, dm));
  dk.rotation.x = t * 60; hub.rotation.x = t * 60;
  // ◀◀ effekti: rang xira
  flt.saturation = t > 2.75 && t < 3.7 ? -0.55 * win(t, 2.75, 3.7, 0.15, 0.2) + 0.06 : (t > 12.6 && t < 14.5 ? -0.25 * win(t, 12.6, 14.5, 0.15, 0.2) + 0.06 : 0.06);
  // --- kamera ---
  const [tx, ty, tz, d, az, elv] = kamera(t);
  const a = az * D2R, e = elv * D2R;
  cam.position.set(tx + Math.sin(a) * Math.cos(e) * d, ty + Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld();
  qolla(cam, W, H, { s: 1, dx: 0, dy: 120 });
  composer.render();
  // --- matn ---
  kick.style.opacity = cl(t / 0.2); hl.style.opacity = 1;
  [...hl.querySelectorAll('.ln>span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - 0.05 - j * 0.15) / 0.4)) * 110}%)`; });
  const sx = win(t, 1.75, 3.0, 0.12, 0.2), sc = win(t, 14.75, END + 1, 0.15, 0.2);
  bx.style.opacity = sx; bx.style.transform = `translate(-50%,-50%) scale(${0.6 + 0.4 * back((t - 1.75) / 0.3)})`;
  bc.style.opacity = sc; bc.style.transform = `translate(-50%,-50%) scale(${0.6 + 0.4 * back((t - 14.75) / 0.3)})`;
  rw.style.opacity = win(t, 2.8, 3.7, 0.1, 0.15); ff.style.opacity = win(t, 12.6, 14.5, 0.1, 0.2);
  QD.forEach((q) => { q.e.style.opacity = win(t, q.a, q.b, 0.15, 0.15); q.e.style.transform = `translateX(${(1 - eo((t - q.a) / 0.3)) * -40}px)`; });
}
function back(x) { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
