// Qurilish Global — «Downspout» to'liq film (34 s): bitta dunyo, kesishsiz kamera, uy «eshikdek» ochiladi. 2026-11-25
import * as THREE from 'three';
import { markazla } from './zona.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';

const W = 1080, H = 1920, PR = 0.72;
// ovoz gaplari (boshlanish, tugash) — qg4/gen.py natijasi
const S = [[0.3, 2.65], [2.95, 6.02], [6.32, 8.92], [9.32, 12.4], [12.7, 15.67], [16.07, 19.79], [20.24, 23.86], [24.21, 27.69], [28.04, 30.07], [30.47, 33.01]];
const END = 34.2;
window.TV = { S, END };
const T_OPEN = 9.05, T_CLOSE = 30.25, T_EXT = 21.9, T_SLOPE = 25.0, T_CRACK = 13.0;

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); };
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
const ramp = (t, a, b) => sm((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(PR); renderer.setSize(W, H); renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('stage').prepend(renderer.domElement); renderer.domElement.style.position = 'absolute';
const scene = new THREE.Scene();
const BG_STORM = new THREE.Color('#9ba6b0'), BG_CLEAR = new THREE.Color('#bfe2f5');
scene.background = BG_STORM.clone(); scene.fog = new THREE.Fog(BG_STORM.clone(), 70, 200);
const cam = new THREE.PerspectiveCamera(36, W / H, 0.15, 400);

// ---------- teksturalar ----------
const cv = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return t; };
const speck = (g, w, h, n, a, s = 3) => { for (let i = 0; i < n; i++) { const v = rnd() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * s, 1 + rnd() * s); } };
const soilT = cv(1024, 720, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3f2a1a'); gr.addColorStop(0.055, '#553823'); gr.addColorStop(0.08, '#7a4f2e'); gr.addColorStop(0.36, '#8f5f38'); gr.addColorStop(0.5, '#a06f42'); gr.addColorStop(0.53, '#b08256'); gr.addColorStop(0.76, '#b98e62'); gr.addColorStop(0.79, '#8d8a84'); gr.addColorStop(1, '#77756f');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); speck(g, w, h, 16000, 0.09);
  for (let i = 0; i < 150; i++) { const x = rnd() * w, y = 60 + rnd() * (h - 70), r = 2 + rnd() * 7 * (y / h + 0.3); g.fillStyle = `rgba(${150 + rnd() * 50},${130 + rnd() * 40},${105 + rnd() * 30},.9)`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rnd() * 3, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 1, y + r * 0.6, r * 0.9, r * 0.25, 0, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,38,34,.55)'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { let x = rnd() * w, y = h * 0.79 + rnd() * h * 0.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 90; y += (rnd() - 0.4) * 30; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(60,40,22,.5)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = rnd() * w, y = 0; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y += 8 + rnd() * 14; g.lineTo(x, y); } g.stroke(); }
});
soilT.wrapT = THREE.ClampToEdgeWrapping;
const tint = (hex, n, a) => (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); speck(g, w, h, n, a); };

const std = (o, wuv) => { const m = new THREE.MeshStandardMaterial(o); if (wuv) m.userData.wuv = wuv; return m; };
const M = {
  soil: std({ map: soilT, roughness: 1 }, [7, 5.4, -5.4]),
  grass: std({ map: cv(512, 512, (g, w, h) => { g.fillStyle = '#62a046'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,190,.10)'; g.fillRect(0, 0, w / 2, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,70,20' : '190,220,110'},${0.05 + rnd() * 0.07})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 50, 12 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, 16000, 0.1, 2); for (let i = 0; i < 2600; i++) { g.strokeStyle = `rgba(${40 + rnd() * 110},${120 + rnd() * 90},${30 + rnd() * 50},.55)`; g.lineWidth = 1.5; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 5 - rnd() * 8); g.stroke(); } }), roughness: 1 }, [3.2, 3.2, 0]),
  
  mulch: std({ map: cv(256, 256, (g, w, h) => { g.fillStyle = '#5b3a24'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${70 + rnd() * 60},${40 + rnd() * 35},${20 + rnd() * 20},.9)`; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.fillRect(0, 0, 5 + rnd() * 10, 2 + rnd() * 3); g.restore(); } }), roughness: 1 }, [1.3, 1.3, 0]),
  conc: std({ map: cv(256, 256, tint('#d9d2c4', 5000, 0.07)), roughness: 0.95 }, [2, 2, 0]),
  concIn: std({ map: cv(256, 256, tint('#cfc8ba', 5000, 0.07)), roughness: 0.95, emissive: '#6a655c', emissiveIntensity: 0.55 }, [2, 2, 0]),
  siding: std({ map: cv(64, 256, (g, w, h) => { g.fillStyle = '#f8ead0'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(110,90,60,.45)'; g.fillRect(0, y, w, 5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y + 5, w, 3); } }), roughness: 0.85 }, [1, 0.8, 0]),
  roof: std({ map: cv(256, 256, (g, w, h) => { g.fillStyle = '#46505c'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, 0.08); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 4, 0, 3, h); for (let y = (x / 64 % 2) * 32; y < h; y += 64) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 64, 2); } } }), roughness: 0.9 }, [1, 1, 0]),
  trim: std({ color: '#ffffff', roughness: 0.6 }),
  metal: new THREE.MeshPhysicalMaterial({ color: '#f1f3f5', metalness: 0.35, roughness: 0.35, clearcoat: 0.4 }),
  ext: new THREE.MeshPhysicalMaterial({ color: '#27d877', metalness: 0.1, roughness: 0.4, clearcoat: 0.6, emissive: '#0e8a48', emissiveIntensity: 0.3 }),
  paint: std({ color: '#f0dfc0', roughness: 0.9, emissive: '#b89a6a', emissiveIntensity: 0.5 }),
  wood: std({ color: '#b98a5a', roughness: 0.8, emissive: '#5a3f24', emissiveIntensity: 0.35 }),
  woodDark: std({ color: '#7a5636', roughness: 0.85 }),
  pink: std({ color: '#f2a6b6', roughness: 1, emissive: '#7a3f4c', emissiveIntensity: 0.3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#3d5266', roughness: 0.08, metalness: 0.4, emissive: '#ffcc74', emissiveIntensity: 0.85 }),
  door: std({ color: '#d2523b', roughness: 0.6 }),
  sofa: std({ color: '#3f7f8f', roughness: 0.9, emissive: '#1d3c44', emissiveIntensity: 0.5 }),
  rug: std({ color: '#d98a4a', roughness: 1, emissive: '#6a3f1e', emissiveIntensity: 0.4 }),
  card: std({ color: '#c59a66', roughness: 1, emissive: '#5c4526', emissiveIntensity: 0.5 }),
  tank: new THREE.MeshPhysicalMaterial({ color: '#e9ecef', metalness: 0.4, roughness: 0.4, emissive: '#555a60', emissiveIntensity: 0.4 }),
  water: std({ color: '#3a9cf5', roughness: 0.12, emissive: '#1470d0', emissiveIntensity: 0.45, transparent: true, opacity: 0.86 }),
  waterS: std({ color: '#49a9ff', roughness: 0.2, emissive: '#1378e0', emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }),
  crack: new THREE.MeshBasicMaterial({ color: '#1e140d' }),
  hole: std({ color: '#2e1d12', roughness: 1 }),
  bush: std({ color: '#3f9150', roughness: 1, flatShading: true }),
  bush2: std({ color: '#5aa84a', roughness: 1, flatShading: true }),
  trunk: std({ color: '#6b4a30', roughness: 1 }),
  stone: std({ color: '#b9b4aa', roughness: 0.9, flatShading: true }),
  gravel: std({ color: '#8c877e', roughness: 1 }),
  red: new THREE.MeshBasicMaterial({ color: '#ff4a3d', transparent: true }),
  white: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }),
  yellow: new THREE.MeshBasicMaterial({ color: '#ffc400', transparent: true }),
  floor: std({ color: '#8094a6', roughness: 1 }),
};

// ---------- ikki bo'lak: old (gF, sharnirda ochiladi) va orqa (gB) ----------
const HX = -10; // sharnir: orolning chap chekkasi, kesim tekisligi z = 0
const gB = new THREE.Group(), gF = new THREE.Group(), pivot = new THREE.Group();
pivot.position.set(HX, 0, 0); gF.position.set(-HX, 0, 0); pivot.add(gF); scene.add(gB, pivot);
function wuv(g, [su, sv, v0]) { const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / su, z / su); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / su, (y - v0) / sv); else uv.setXY(i, x / su, (y - v0) / sv); } }
function fin(g, mat, o, front) { if (mat.userData.wuv) wuv(g, mat.userData.wuv); const m = new THREE.Mesh(g, mat); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; (o.g || (front ? gF : gB)).add(m); return m; }
// quti chegaralari bo'yicha; z = 0 ni kesib o'tsa ikkiga bo'linadi (pr — kesim yuzida ustunlik)
function bx(x0, x1, y0, y1, z0, z1, mat, o = {}) {
  const pr = o.pr || 0;
  if (!o.g && z0 < 0 && z1 > 0) { bx(x0, x1, y0, y1, 0 - pr, z1, mat, { ...o, g: gF }); return bx(x0, x1, y0, y1, z0, 0 + pr, mat, { ...o, g: gB }); }
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return fin(g, mat, o, z0 >= -0.02 && z1 > 0.05);
}
function ex(pts, z0, z1, mat, o = {}) {
  const pr = o.pr || 0;
  if (!o.g && z0 < 0 && z1 > 0) { ex(pts, 0 - pr, z1, mat, { ...o, g: gF }); return ex(pts, z0, 0 + pr, mat, { ...o, g: gB }); }
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0);
  return fin(g, mat, o, z0 >= -0.02 && z1 > 0.05);
}
const put = (m, x, y, z, g, sh = true) => { m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; (g || (z >= 0 ? gF : gB)).add(m); return m; };
const seg = (p0, p1, th, dz, mat, z, g) => { const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; const m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx, dy), th, dz), mat); m.rotation.z = Math.atan2(dy, dx); return put(m, (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, z, g); };

// ---------- orol ----------
const X0 = -10, X1 = 9, Z0 = -10, Z1 = 7, YB = -5.4;
const HXL = -6, HXR = 0, HZB = -6.5, HZF = 2.2; // uy tashqi o'lchami
const floorM = new THREE.Mesh(new THREE.CircleGeometry(260, 48), M.floor); floorM.rotation.x = -Math.PI / 2; floorM.position.y = YB - 0.02; floorM.receiveShadow = true; scene.add(floorM);
// tuproq (yerto'la atrofida)
bx(HXR, X1, YB, 0, Z0, Z1, M.soil); bx(X0, HXL, YB, 0, Z0, Z1, M.soil); bx(HXL, HXR, YB, 0, Z0, HZB, M.soil); bx(HXL, HXR, YB, 0, HZF, Z1, M.soil); bx(HXL, HXR, YB, -2.9, HZB, HZF, M.soil);
// maysa
bx(1.3, X1, 0, 0.12, Z0, Z1, M.grass); bx(X0, HXL, 0, 0.12, Z0, Z1, M.grass); bx(HXL, 1.3, 0, 0.12, Z0, HZB, M.grass); bx(HXL, 1.3, 0, 0.12, HZF, Z1, M.grass);
bx(HXR, 1.3, 0, 0.13, HZB, HZF, M.mulch); // devor yonidagi gulzor (mulcha)
// poydevor: devorlar, tovonlar, yerto'la pol
const PR6 = { pr: 0.006 };
bx(-0.3, 0, -2.6, 0.35, HZB, HZF, M.conc, PR6); bx(HXL, -5.7, -2.6, 0.35, HZB, HZF, M.conc, PR6); bx(-5.7, -0.3, -2.6, 0.35, HZB, HZB + 0.3, M.conc); bx(-5.7, -0.3, -2.6, 0.35, HZF - 0.3, HZF, M.conc);
bx(-0.55, 0.25, -2.9, -2.6, HZB - 0.2, HZF + 0.2, M.conc, PR6); bx(-6.25, -5.45, -2.9, -2.6, HZB - 0.2, HZF + 0.2, M.conc, PR6); bx(-5.45, -0.55, -2.9, -2.6, HZB - 0.2, HZB + 0.55, M.conc); bx(-5.45, -0.55, -2.9, -2.6, HZF - 0.55, HZF + 0.2, M.conc);
bx(-5.7, -0.3, -2.6, -2.45, HZB + 0.3, HZF - 0.3, M.concIn, { pr: 0.004 });
// yerto'la ichki yuzalari (yorug'roq)
bx(-0.32, -0.3, -2.45, 0.3, HZB + 0.3, HZF - 0.3, M.concIn, { cast: false, pr: 0.004 }); bx(-5.7, -5.68, -2.45, 0.3, HZB + 0.3, HZF - 0.3, M.concIn, { cast: false, pr: 0.004 }); bx(-5.68, -0.32, -2.45, 0.3, HZB + 0.3, HZB + 0.32, M.concIn, { cast: false });
// birinchi qavat poli, devorlar, shift
bx(-5.78, -0.22, 0.3, 0.55, HZB + 0.22, HZF - 0.22, M.wood, PR6);
bx(-0.22, 0.03, 0.35, 3.3, HZB, HZF, M.siding, PR6); bx(HXL - 0.03, -5.78, 0.35, 3.3, HZB, HZF, M.siding, PR6); bx(-5.78, -0.22, 0.35, 3.3, HZB, HZB + 0.22, M.siding); bx(-5.78, -0.22, 0.35, 3.3, HZF - 0.22, HZF, M.siding);
bx(-0.24, -0.22, 0.55, 3.3, HZB + 0.22, HZF - 0.22, M.paint, { cast: false, pr: 0.004 }); bx(-5.78, -5.76, 0.55, 3.3, HZB + 0.22, HZF - 0.22, M.paint, { cast: false, pr: 0.004 }); bx(-5.76, -0.24, 0.55, 3.3, HZB + 0.22, HZB + 0.24, M.paint, { cast: false }); bx(-5.76, -0.24, 0.55, 3.3, HZF - 0.24, HZF - 0.22, M.paint, { cast: false });
bx(-5.78, -0.22, 3.3, 3.4, HZB + 0.22, HZF - 0.22, M.paint, PR6); bx(-5.6, -0.4, 3.4, 3.58, HZB + 0.3, HZF - 0.3, M.pink, { pr: 0.003 });
const gab = [[HXL - 0.03, 3.3], [0.03, 3.3], [-3, 5.5]]; ex(gab, HZF - 0.22, HZF, M.siding); ex(gab, HZB, HZB + 0.22, M.siding);
// tom
const RS = 2.2 / 3.03; // qiyalik
ex([[-3, 5.5], [0.5, 5.5 - RS * 3.5], [0.5, 5.5 - RS * 3.5 + 0.14], [-3, 5.66]], HZB - 0.4, HZF + 0.4, M.roof, PR6);
ex([[-3, 5.5], [-6.5, 5.5 - RS * 3.5], [-6.5, 5.5 - RS * 3.5 + 0.14], [-3, 5.66]], HZB - 0.4, HZF + 0.4, M.roof, PR6);
bx(-3.12, -2.88, 5.6, 5.74, HZB - 0.42, HZF + 0.42, M.roof, { pr: 0.008 });
const EY = 5.5 - RS * 3.5; // karniz pastki balandligi ≈ 2.96
// tarnovlar
for (const s of [1, -1]) { const a = s > 0 ? 0.5 : -6.72, b = a + 0.22; bx(a, b, EY - 0.1, EY - 0.07, HZB - 0.4, HZF + 0.4, M.metal); bx(s > 0 ? b - 0.02 : a, s > 0 ? b : a + 0.02, EY - 0.1, EY + 0.06, HZB - 0.4, HZF + 0.4, M.metal); bx(a + 0.02, b - 0.02, EY - 0.07, EY - 0.01, HZB - 0.38, HZF + 0.38, M.waterS, { cast: false }); }
bx(0.03, 0.5, EY - 0.12, EY + 0.02, HZB - 0.4, HZF + 0.4, M.trim); bx(-6.5, -6.03, EY - 0.12, EY + 0.02, HZB - 0.4, HZF + 0.4, M.trim);
// mo'ri
bx(-4.6, -3.9, 4.2, 6.3, -4.6, -3.9, std({ color: '#b5654a', roughness: 0.9 })); bx(-4.68, -3.82, 6.3, 6.42, -4.68, -3.82, M.conc);
// suv quvuri (downspout) — z = DZ
const DZ = -0.75, PS = 0.15;
seg([0.61, EY - 0.08], [0.61, EY - 0.3], PS, PS, M.metal, DZ, gB).rotation.z = 0; gB.children[gB.children.length - 1].scale.set(1, 1, 1);
{ const m = new THREE.Mesh(new THREE.BoxGeometry(PS, 0.24, PS), M.metal); put(m, 0.61, EY - 0.2, DZ, gB); }
seg([0.61, EY - 0.28], [0.13, 2.3], PS, PS, M.metal, DZ, gB);
{ const m = new THREE.Mesh(new THREE.BoxGeometry(PS, 1.56, PS), M.metal); put(m, 0.13, 1.54, DZ, gB); }
seg([0.13, 0.8], [0.64, 0.5], PS, PS, M.metal, DZ, gB);
for (const y of [2.1, 1.1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), M.trim); put(m, 0.12, y, DZ, gB); }
const OUT = [0.66, 0.47]; // quvur og'zi
// derazalar, eshik
const winX = (x, zc, w, y0, y1, g) => { bx(x - 0.03, x + 0.03, y0 - 0.08, y1 + 0.08, zc - w / 2 - 0.08, zc + w / 2 + 0.08, M.trim, { g }); bx(x - 0.045, x + 0.045, y0, y1, zc - w / 2, zc + w / 2, M.glass, { g, cast: false }); bx(x - 0.05, x + 0.05, y0, y1, zc - 0.025, zc + 0.025, M.trim, { g, cast: false }); bx(x - 0.05, x + 0.05, (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.025, zc - w / 2, zc + w / 2, M.trim, { g, cast: false }); };
const winZ = (z, xc, w, y0, y1, g) => { bx(xc - w / 2 - 0.08, xc + w / 2 + 0.08, y0 - 0.08, y1 + 0.08, z - 0.03, z + 0.03, M.trim, { g }); bx(xc - w / 2, xc + w / 2, y0, y1, z - 0.045, z + 0.045, M.glass, { g, cast: false }); bx(xc - 0.025, xc + 0.025, y0, y1, z - 0.05, z + 0.05, M.trim, { g, cast: false }); bx(xc - w / 2, xc + w / 2, (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.025, z - 0.05, z + 0.05, M.trim, { g, cast: false }); };
winX(0.03, -3.9, 1.5, 1.35, 2.65, gB); winX(-0.24, -3.9, 1.5, 1.35, 2.65, gB); winX(HXL - 0.03, -3.9, 1.5, 1.35, 2.65, gB); winX(HXL - 0.03, 0.9, 1.1, 1.35, 2.65, gF); winX(0.03, 1.1, 0.9, 1.35, 2.65, gF);
winZ(HZF, -4.6, 1.2, 1.35, 2.65, gF); winZ(HZF, -1.4, 1.2, 1.35, 2.65, gF); winZ(HZB, -3, 1.6, 1.35, 2.65, gB); winZ(HZB + 0.24, -3, 1.6, 1.35, 2.65, gB);
bx(-3.62, -2.38, 0.5, 2.78, HZF - 0.02, HZF + 0.04, M.trim, { g: gF }); bx(-3.5, -2.5, 0.55, 2.7, HZF, HZF + 0.07, M.door, { g: gF }); { const k = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M.metal); put(k, -2.62, 1.55, HZF + 0.1, gF); }
{ const v = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20), M.trim); v.rotation.x = Math.PI / 2; put(v, -3, 4.35, HZF + 0.02, gF); const v2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 20), M.glass); v2.rotation.x = Math.PI / 2; put(v2, -3, 4.35, HZF + 0.03, gF, false); }
// ayvon, yo'lak, pochta qutisi
bx(-4.0, -2.0, 0, 0.5, HZF, HZF + 1.0, M.conc, { g: gF }); bx(-3.8, -2.2, 0, 0.26, HZF + 1.0, HZF + 1.4, M.conc, { g: gF }); bx(-3.7, -2.3, 0, 0.145, HZF + 1.4, Z1 + 0.004, M.conc, { g: gF });
ex([[-4.2, 2.95], [-1.8, 2.95], [-1.8, 3.05], [-4.2, 3.05]], HZF, HZF + 1.1, M.roof, { g: gF }); for (const x of [-4.05, -1.95]) bx(x - 0.05, x + 0.05, 0.5, 2.95, HZF + 0.95, HZF + 1.05, M.trim, { g: gF });
bx(-1.35, -1.25, 0.12, 1.1, 6.1, 6.2, M.woodDark, { g: gF }); bx(-1.48, -1.12, 1.1, 1.36, 5.95, 6.4, M.door, { g: gF });
// uy ichi (kesimda ko'rinadi)
bx(-4.6, -1.4, 0.55, 0.57, -2.6, -0.5, M.rug, { cast: false });
bx(-5.6, -4.8, 0.55, 0.95, -2.9, -0.6, M.sofa); bx(-5.72, -5.5, 0.55, 1.5, -2.9, -0.6, M.sofa); bx(-5.6, -4.8, 0.95, 1.12, -2.85, -1.8, M.rug); bx(-5.6, -4.8, 0.95, 1.12, -1.7, -0.65, M.rug);
bx(-3.5, -2.5, 0.55, 0.95, -1.9, -1.2, M.woodDark); bx(-3.6, -2.4, 0.95, 1.0, -2.0, -1.1, M.wood);
bx(-1.0, -0.9, 0.55, 2.3, -0.75, -0.65, M.woodDark); { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 0.4, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe3a0', side: THREE.DoubleSide })); put(s, -0.95, 2.4, -0.7, gB, false); }
bx(-4.0, -2.0, 1.5, 2.6, HZB + 0.24, HZB + 0.3, M.woodDark); bx(-3.9, -2.1, 1.6, 2.5, HZB + 0.28, HZB + 0.32, new THREE.MeshBasicMaterial({ color: '#7fb6c9' }));
bx(-1.3, -0.3, 0.55, 2.2, -6.2, -5.7, M.woodDark); for (let i = 0; i < 3; i++) bx(-1.25, -0.35, 0.75 + i * 0.5, 1.1 + i * 0.5, -6.15, -5.68, [M.sofa, M.rug, M.door][i]);
// yerto'la jihozlari
{ const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.6, 24), M.tank); put(tk, -4.9, -1.65, -4.9, gB); const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), M.metal); put(tp, -4.9, -0.4, -4.9, gB); }
bx(-5.62, -5.2, -2.45, -0.6, -3.4, -0.5, M.woodDark); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bx(-5.58, -5.22, -2.3 + i * 0.6, -1.95 + i * 0.6 - (j % 2) * 0.08, -3.3 + j * 0.95, -2.55 + j * 0.95, [M.card, M.sofa, M.rug][(i + j) % 3]);
bx(-1.7, -0.75, -2.45, -1.85, -1.75, -0.85, M.card); bx(-1.55, -0.9, -1.85, -1.4, -1.6, -1.0, M.card); bx(-2.9, -2.1, -2.45, -1.95, -1.3, -0.5, M.card);
bx(-3.3, -2.7, -2.45, -1.6, -4.6, -4.0, M.tank); // kir mashina
// hovli: daraxtlar, butalar, to'siq, konditsioner
const tree = (x, z, s, g) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.2 * s, 10), M.trunk); put(t, x, 0.12 + 1.1 * s, z, g); for (const [dx, dy, dz, r, m] of [[0, 3.0, 0, 1.35, M.bush], [0.7, 2.5, 0.3, 0.95, M.bush2], [-0.6, 2.6, -0.4, 1.0, M.bush2], [0.1, 3.9, -0.1, 0.9, M.bush2]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), m); put(c, x + dx * s, 0.12 + dy * s, z + dz * s, g); } };
const bush = (x, z, s, g, m = M.bush) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 * s, 1), m); b.scale.y = 0.8; put(b, x, 0.12 + 0.4 * s, z, g); };
tree(-8.2, 4.4, 1.0, gF); tree(-8.3, -7.6, 1.15, gB); tree(6.4, -8.1, 0.9, gB);
for (const [x, z, s, m] of [[-5.0, 2.75, 0.9, M.bush], [-4.4, 2.8, 0.7, M.bush2], [-1.6, 2.75, 0.9, M.bush], [-0.9, 2.8, 0.7, M.bush2], [-7.4, 6.0, 0.8, M.bush2]]) bush(x, z, s, gF, m);
for (const [x, z, s, m] of [[0.7, -3.2, 0.85, M.bush], [0.65, -5.3, 1.0, M.bush2], [0.7, -4.3, 0.6, M.bush2], [-2, -8.9, 1.1, M.bush], [1.5, -9.0, 0.9, M.bush2], [3.8, -8.8, 1.2, M.bush], [-6.9, -3.2, 0.9, M.bush2], [-7.2, -1.2, 0.7, M.bush]]) bush(x, z, s, gB, m);
const FM = std({ color: '#f7f2e8', roughness: 0.8 });
bx(X0 + 0.35, X1 - 0.35, 0.45, 0.53, Z0 + 0.36, Z0 + 0.42, FM); bx(X0 + 0.35, X1 - 0.35, 0.8, 0.88, Z0 + 0.36, Z0 + 0.42, FM); for (let x = X0 + 0.4; x <= X1 - 0.3; x += 0.365) bx(x - 0.05, x + 0.05, 0.12, 1.0, Z0 + 0.42, Z0 + 0.46, FM);
bx(X0 + 0.36, X0 + 0.42, 0.45, 0.53, Z0 + 0.35, Z1 - 0.4, FM); bx(X0 + 0.36, X0 + 0.42, 0.8, 0.88, Z0 + 0.35, Z1 - 0.4, FM); for (let z = Z0 + 0.4; z <= Z1 - 0.4; z += 0.365) if (Math.abs(z) > 0.07) bx(X0 + 0.42, X0 + 0.46, 0.12, 1.0, z - 0.05, z + 0.05, FM);
bx(0.75, 1.6, 0.13, 0.95, -6.3, -5.5, M.tank); bx(0.72, 1.63, 0.95, 1.0, -6.33, -5.47, M.woodDark); // konditsioner
// gullar va qadam toshlar
{ const fg = new THREE.IcosahedronGeometry(0.07, 0), sg = new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5); const cols = ['#ffd23f', '#ff6b6b', '#ffffff', '#c084fc']; for (let i = 0; i < 46; i++) { const fz = i < 34 ? -6.2 + rnd() * 3.6 : 0.5 + rnd() * 1.5, x = 0.25 + rnd() * 0.95, g = fz < 0 ? gB : gF; if (fz > -1.9 && fz < 0.4) continue; const st = new THREE.Mesh(sg, M.bush); put(st, x, 0.24, fz, g, false); const f = new THREE.Mesh(fg, std({ color: cols[i % 4], roughness: 0.8 })); put(f, x, 0.37, fz, g); } for (const [x, z] of [[2.6, 3.3], [3.5, 3.9], [4.5, 4.3], [5.5, 4.9], [6.4, 5.6]]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 9), M.stone); d.rotation.y = rnd() * 3; put(d, x, 0.13, z, gF); } }
// maysa tutamlari
const tuftG = new THREE.ConeGeometry(0.024, 0.11, 4); tuftG.translate(0, 0.055, 0);
for (const [g, n] of [[gB, 2200], [gF, 1500]]) { const im = new THREE.InstancedMesh(tuftG, std({ color: '#ffffff', roughness: 1 }), n); const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0, guard = 0; while (k < n && guard++ < 20000) { const x = X0 + 0.6 + rnd() * (X1 - X0 - 1.2), z = g === gB ? Z0 + 0.6 + rnd() * (-Z0 - 0.7) : 0.1 + rnd() * (Z1 - 0.5); if (x > -6.7 && x < 3.5 && z > -7.1 && z < 3.7) continue; if (x > -4 && x < -2 && z > 2) continue; if (Math.hypot(x - 7.3, z + 1.3) < 1.5) continue;  o.position.set(x, 0.12, z); o.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5); o.scale.setScalar(0.7 + rnd() * 0.9); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k, c.setHSL(0.27 + rnd() * 0.06, 0.55, 0.3 + rnd() * 0.16)); k++; } im.count = k; im.receiveShadow = true; g.add(im); }
// tosh to'shama (suv ketadigan joy)
{ const d = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.03, 28), M.gravel); put(d, 7.3, 0.125, -1.3, gB, false); const pg = new THREE.IcosahedronGeometry(0.13, 0); const im = new THREE.InstancedMesh(pg, M.stone, 70); const o = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 1.15; o.position.set(7.3 + Math.cos(a) * r, 0.16, -1.3 + Math.sin(a) * r); o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); o.scale.set(0.7 + rnd() * 0.9, 0.5 + rnd() * 0.4, 0.7 + rnd() * 0.9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHSL(0.09, 0.06, 0.55 + rnd() * 0.3)); } im.castShadow = im.receiveShadow = true; gB.add(im); }

// ---------- animatsiya obyektlari ----------
const A = {};
// yuvilgan chuqur (belgi)
{ const h = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 24), M.hole); h.scale.z = 0.8; put(h, 1.0, 0.132, DZ, gB, false); A.hole = h; const pg = new THREE.IcosahedronGeometry(0.06, 0); A.pebs = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + rnd(), p = new THREE.Mesh(pg, M.stone); p.scale.set(0.7 + rnd(), 0.6, 0.7 + rnd()); put(p, 1.0 + Math.cos(a) * (0.5 + rnd() * 0.12), 0.15, DZ + Math.sin(a) * 0.8 * (0.5 + rnd() * 0.12), gB); A.pebs.push(p); } }
A.puddle = put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 28), M.water), 1.0, 0.145, DZ, gB, false);
A.puddle2 = put(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.02, 28), M.water), 2.55, 0.14, DZ, gB, false);
const ringM = () => new THREE.MeshBasicMaterial({ color: '#bfe2ff', transparent: true, opacity: 0.8, depthWrite: false });
A.rip = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 32), ringM()); r.rotation.x = Math.PI / 2; gB.add(r); return r; });
A.sign = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 40), M.yellow.clone()); A.sign.rotation.x = Math.PI / 2; A.sign.position.set(1.0, 0.2, DZ); gB.add(A.sign);
const dropG = new THREE.SphereGeometry(0.045, 10, 8);
A.drops = []; for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(dropG, new THREE.MeshBasicMaterial({ color: '#bfe2ff' })); gB.add(d); A.drops.push(d); } A.tube = new THREE.Mesh(new THREE.BufferGeometry(), M.water); A.tube.castShadow = true; gB.add(A.tube);
A.spl = []; for (let i = 0; i < 12; i++) { const d = new THREE.Mesh(dropG, M.water); gB.add(d); A.spl.push(d); }
A.run = []; for (let i = 0; i < 46; i++) { const d = new THREE.Mesh(dropG, M.water); gB.add(d); A.run.push(d); }
A.pulse = [0, 1, 2].map(() => put(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.07, 0.21), new THREE.MeshBasicMaterial({ color: '#58b4ff' })), 0.13, 1.5, DZ, gB, false));
// uzaytirgich (5 ft = 1.65 birlik)
const FT = 0.33, EL = 5 * FT;
{ const g = new THREE.BoxGeometry(1, 0.2, 0.22); g.translate(0.5, 0, 0); A.ext = put(new THREE.Mesh(g, M.ext), 0.56, 0.5, DZ, gB); A.ext.rotation.z = -0.085; }
// tuproq qiyaligi (6 dyuym / 10 fut; ko'rinishi uchun balandligi 1,45 marta oshirilgan)
const SL = 10 * FT, SH = 0.24; M.regrade = std({ map: M.grass.map, color: '#dcffb8', roughness: 1 }, [3.2, 3.2, 0]);
A.wedge = [ex([[0, 0], [SL, 0], [0, SH]], HZB, 0.008, M.regrade, { g: gB }), ex([[0, 0], [SL, 0], [0, SH]], -0.008, HZF, M.regrade, { g: gF })]; A.wedge.forEach((m) => { m.position.y = 0.125; });
const groundY = (x, k) => 0.13 + SH * k * Math.max(0, 1 - x / SL);
// tom ustidagi suv oqimi va maydon belgisi
const strG = new THREE.BoxGeometry(0.34, 0.012, 0.035);
A.streak = new THREE.InstancedMesh(strG, new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.85, depthWrite: false }), 150); gB.add(A.streak); A.streakF = new THREE.InstancedMesh(strG, A.streak.material, 50); gF.add(A.streakF);
const ST = []; for (let i = 0; i < 200; i++) ST.push([rnd(), rnd(), 0.5 + rnd() * 0.5, rnd() < 0.5 ? 1 : -1]);
A.area = [1, -1].map((s) => { const m = ex(s > 0 ? [[-3, 5.68], [0.5, 5.68 - RS * 3.5], [0.5, 5.7 - RS * 3.5], [-3, 5.7]] : [[-3, 5.68], [-6.5, 5.68 - RS * 3.5], [-6.5, 5.7 - RS * 3.5], [-3, 5.7]], HZB - 0.4, HZF + 0.4, new THREE.MeshBasicMaterial({ color: '#38a6ff', transparent: true, opacity: 0, depthWrite: false }), { g: scene, cast: false, recv: false }); return m; });
// kesimdagi «ho'l tuproq» (har kadrda chiziladi)
const wetC = document.createElement('canvas'); wetC.width = 480; wetC.height = 380; const wetX = wetC.getContext('2d'); const wetT = new THREE.CanvasTexture(wetC); wetT.colorSpace = THREE.SRGBColorSpace;
A.wet = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.8), new THREE.MeshBasicMaterial({ map: wetT, transparent: true, depthWrite: false })); A.wet.position.set(2.2, -1.7, 0.012); A.wet.renderOrder = 3; gB.add(A.wet);
const WB = []; for (let i = 0; i < 26; i++) { const d = i / 25; WB.push({ d: d * 3.1, x: 0.5 + 0.55 * (1 - d) * (0.6 + rnd() * 0.8) + (rnd() - 0.5) * 0.25, r: 0.36 + 0.5 * (1 - d) * (0.7 + rnd() * 0.5) + rnd() * 0.12 }); } for (let i = 0; i < 9; i++) WB.push({ d: 0.12 + rnd() * 0.35, x: 0.4 + i * 0.26 + rnd() * 0.1, r: 0.3 + rnd() * 0.2, top: 1 });
let tNow = 0; function drawWet(k, alpha) { wetX.clearRect(0, 0, 480, 380); A.wet.material.opacity = 0.52 * alpha; if (k <= 0 || alpha <= 0) { wetT.needsUpdate = true; return; } wetX.globalAlpha = 1; for (const b of WB) { const a = cl((k * 3.4 - b.d) / 0.5) * (b.top ? cl(k * 3 - (b.x - 0.4) * 0.9) : 1); if (a <= 0) continue; const px = (b.x + 0.2) * 100, py = (0.2 + b.d) * 100, r = b.r * 100 * (0.5 + 0.5 * a); const gr = wetX.createRadialGradient(px, py, r * 0.15, px, py, r); gr.addColorStop(0, `rgba(24,92,200,${0.9 * a})`); gr.addColorStop(0.6, `rgba(30,104,214,${0.6 * a})`); gr.addColorStop(1, 'rgba(30,104,214,0)'); wetX.fillStyle = gr; wetX.fillRect(px - r, py - r, r * 2, r * 2); } wetX.globalCompositeOperation = 'source-atop'; wetX.lineCap = 'round'; wetX.lineWidth = 3; for (let i = 0; i < 34; i++) { const u = (tNow * (0.35 + (i % 5) * 0.06) + i * 0.137) % 1, x = 30 + ((i * 53) % 150) + Math.sin(i) * 8, y = 22 + u * 330; wetX.strokeStyle = `rgba(170,215,255,${0.75 * Math.sin(u * Math.PI)})`; wetX.beginPath(); wetX.moveTo(x, y); wetX.lineTo(x - 1, y + 16); wetX.stroke(); } wetX.globalCompositeOperation = 'source-over'; wetX.globalAlpha = 1; wetX.clearRect(0, 0, 20, 380); wetX.clearRect(0, 0, 480, 20); wetT.needsUpdate = true; }
// bosim o'qlari
const arS = new THREE.Shape(); arS.moveTo(0, 0); arS.lineTo(0.3, 0.2); arS.lineTo(0.3, 0.08); arS.lineTo(0.95, 0.08); arS.lineTo(0.95, -0.08); arS.lineTo(0.3, -0.08); arS.lineTo(0.3, -0.2); arS.closePath();
A.arrows = [-0.75, -1.45, -2.15].map((y) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(arS), M.red.clone()); m.position.set(0.1, y, 0.024); m.renderOrder = 5; gB.add(m); return m; });
// yoriq (kesimda) + ichki devordagi yoriq va oqish
const CR = [[0, -1.52], [-0.07, -1.6], [-0.13, -1.55], [-0.2, -1.65], [-0.3, -1.61]];
A.crack = CR.slice(1).map((p, i) => { const a = CR[i], dx = p[0] - a[0], dy = p[1] - a[1], L = Math.hypot(dx, dy); const g = new THREE.BoxGeometry(L, 0.013, 0.004); g.translate(L / 2, 0, 0); const m = new THREE.Mesh(g, M.crack); m.position.set(a[0], a[1], 0.012); m.rotation.z = Math.atan2(dy, dx); gB.add(m); return m; });
const CI = [[-1.61, 0], [-1.66, -0.5], [-1.5, -0.55], [-1.56, -1.15], [-1.72, -1.2], [-1.68, -1.9], [-1.55, -1.95], [-1.6, -2.6]]; // (y, z) ichki yuzada
A.crackIn = CI.slice(1).map((p, i) => { const a = CI[i], dy = p[0] - a[0], dz = p[1] - a[1], L = Math.hypot(dy, dz); const g = new THREE.BoxGeometry(0.004, 0.025, L); g.translate(0, 0, -L / 2); const m = new THREE.Mesh(g, M.crack); m.position.set(-0.325, a[0], a[1]); m.rotation.x = Math.atan2(dy, -dz); gB.add(m); return m; });
{ const g = new THREE.PlaneGeometry(2.7, 0.95); g.translate(-1.35, -0.475, 0); A.stain = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: cv(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 30; i++) { const x = rnd() * w, L = h * (0.35 + rnd() * 0.65), gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(60,150,255,.95)'); gr.addColorStop(1, 'rgba(60,150,255,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + rnd() * 9, L); } }), transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide })); A.stain.rotation.y = Math.PI / 2; A.stain.position.set(-0.328, -1.5, 0.0); A.stain.scale.x = -1; gB.add(A.stain); }
{ const g = new THREE.BoxGeometry(1, 0.025, 3.0); g.translate(-0.5, 0, -1.5); A.bpud = new THREE.Mesh(g, M.water); A.bpud.position.set(-0.32, -2.437, 0.006); gB.add(A.bpud); }
A.drip = []; for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(dropG, M.water); d.scale.setScalar(0.6); gB.add(d); A.drip.push(d); }
// o'lcham chiziqlari
const dim = (len, vert) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(vert ? 0.022 : len, vert ? len : 0.022, 0.006), M.white); a.position.set(vert ? 0 : len / 2, vert ? len / 2 : 0, 0); g.add(a); for (const e of [0, len]) { const t = new THREE.Mesh(new THREE.BoxGeometry(vert ? 0.14 : 0.022, vert ? 0.022 : 0.14, 0.006), M.white); t.position.set(vert ? 0 : e, vert ? e : 0, 0); g.add(t); } gB.add(g); return g; };
A.d5 = dim(EL, false); A.d5.position.set(0.56, 0.86, DZ);
A.d10 = dim(SL, false); A.d10.position.set(0, -0.22, 0.03); A.d6 = dim(SH, true); A.d6.position.set(-0.14, 0.125, 0.03); A.d6.scale.set(1.6, 1, 1);
{ const L = Math.hypot(SL, SH), g = new THREE.BoxGeometry(L, 0.03, 0.006); g.translate(L / 2, 0, 0); A.sline = new THREE.Mesh(g, M.yellow); A.sline.position.set(0, 0.125 + SH + 0.02, 0.035); A.sline.rotation.z = -Math.atan2(SH, SL); gB.add(A.sline); }
// yomg'ir
const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.5, 0.014), new THREE.MeshBasicMaterial({ color: '#e8f2ff', transparent: true, opacity: 0.4, depthWrite: false }), 420); rain.frustumCulled = false; scene.add(rain);
const R0 = []; for (let i = 0; i < 420; i++) R0.push([-12 + rnd() * 24, rnd() * 15, -12 + rnd() * 22, 10 + rnd() * 6]); const dm = new THREE.Object3D();
A.streak.frustumCulled = A.streakF.frustumCulled = false;

// ---------- yorug'lik ----------
const sun = new THREE.DirectionalLight('#fff0d6', 3.0); sun.position.set(11, 21, 12.5); sun.target.position.set(-1, 0, -1.5); scene.add(sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.5; scene.add(sun);
const hemi = new THREE.HemisphereLight('#fbf8f0', '#b9a78c', 1.0); scene.add(hemi);
const lampL = new THREE.PointLight('#ffd9a0', 16, 10, 2); lampL.position.set(-2.9, 2.8, -1.6); scene.add(lampL);
const lampB = new THREE.PointLight('#eaf2ff', 13, 9, 2); lampB.position.set(-2.9, -0.2, -1.4); scene.add(lampB);
const SUN_S = new THREE.Color('#ece9e2'), SUN_C = new THREE.Color('#fff0d6'), FL_S = new THREE.Color('#8b949c'), FL_C = new THREE.Color('#a9cfe4');

// ---------- kamera: bitta uzluksiz yo'l [vaqt, pozitsiya, nishon, fov] ----------
const K = [
  [0.0, [1.75, 0.72, 0.75], [0.86, 0.44, -0.75], 36], [1.3, [2.6, 1.0, 1.5], [0.8, 0.5, -0.75], 36], [2.7, [3.4, 1.5, 1.5], [0.75, 0.6, -0.75], 36],
  [4.0, [3.8, 8.5, 4.2], [0.1, 3.4, -1.0], 38], [5.2, [-1.3, 26, 5.4], [-3, 4, -3.6], 38], [6.3, [-1.5, 27, 5.2], [-3, 4, -3.6], 38],
  [7.4, [5.6, 6.5, 2.4], [0.3, 2.5, -0.8], 36], [8.3, [5.0, 1.5, 1.0], [0.4, 0.85, -0.75], 36], [9.0, [5.3, 1.5, 1.2], [0.4, 0.85, -0.75], 36],
  [9.9, [12, 3.2, 8.5], [0, 1.8, -0.5], 38], [10.9, [6, 2.5, 21], [0.4, 0.6, 0], 36], [11.9, [2.7, -0.9, 12.6], [0.75, -0.6, 0], 36], [12.6, [2.5, -1.0, 11.8], [0.65, -0.7, 0], 36],
  [13.5, [0.3, -1.5, 3.5], [-0.12, -1.38, 0], 36], [14.2, [0.22, -1.52, 3.15], [-0.14, -1.42, 0], 36],
  [15.1, [-1.4, -1.25, 7.8], [-1.45, -1.35, -1.0], 40], [15.9, [-1.6, -1.3, 7.3], [-1.5, -1.4, -1.0], 40],
  [17.2, [3.2, 2.5, 2.4], [0.98, 0.42, -0.75], 36], [19.7, [1.5, 3.0, 2.7], [0.98, 0.36, -0.75], 36],
  [21.2, [1.2, 2.3, 4.8], [1.25, 0.7, -0.75], 36], [23.7, [1.9, 2.2, 5.2], [1.6, 0.68, -0.75], 36],
  [25.2, [1.7, 0.75, 9.8], [1.65, 0.85, 0], 40], [27.5, [1.75, 0.8, 9.4], [1.65, 0.85, 0], 40],
  [29.0, [9.5, 8, 5.5], [3.7, 0.75, -1.1], 38], [30.2, [10, 8.5, 6.2], [3.7, 0.75, -1.1], 38],
  [31.9, [15.5, 11, 27], [-1.5, 2.6, -1.5], 40], [END + 0.3, [10.5, 10.3, 29.5], [-1.5, 2.6, -1.5], 40],
];
function herm(t, idx) {
  const n = K.length, sc = typeof K[0][idx] === 'number', get = (j) => (sc ? [K[j][idx]] : K[j][idx]);
  if (t <= K[0][0]) return get(0); if (t >= K[n - 1][0]) return get(n - 1);
  let i = 0; while (K[i + 1][0] < t) i++;
  const h = K[i + 1][0] - K[i][0], s = (t - K[i][0]) / h, a = get(i), b = get(i + 1);
  const slope = (j, c) => (get(j + 1)[c] - get(j)[c]) / (K[j + 1][0] - K[j][0]);
  const tan = (j, c) => { if (j <= 0 || j >= n - 1) return 0; const d0 = slope(j - 1, c), d1 = slope(j, c); if (d0 * d1 <= 0) return 0; const h0 = K[j][0] - K[j - 1][0], h1 = K[j + 1][0] - K[j][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / d0 + w2 / d1); };
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
  return a.map((_, c) => h00 * a[c] + h10 * h * tan(i, c) + h01 * b[c] + h11 * h * tan(i + 1, c));
}

async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; r(t); })); scene.environment = env; scene.environmentIntensity = 0.3;
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.7, distanceFalloff: 1, intensity: 2.2, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#2b2218'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.5, luminanceThreshold: 0.92, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.14 }), new BrightnessContrastEffect({ contrast: 0.08 }), new VignetteEffect({ darkness: 0.34, offset: 0.36 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['700 30px Oswald', '800 30px Inter', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;

  // ---------- matn qatlami ----------
  const ov = document.getElementById('ov'); const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
  el('grad', '').style.opacity = 1; const chip = el('chip', 'HOME CHECK · 01');
  const chipW = (chip.style.opacity = 1, chip.offsetWidth); const phases = [[0, S[5][0] - 0.1, 'THE PROBLEM', 'r'], [S[5][0] - 0.1, S[6][0] - 0.1, 'THE SIGN', 'y'], [S[6][0] - 0.1, 99, 'THE FIX', 'g']].map(([a, b, t, c]) => ({ a, b, e: el('chip2 ' + c, t) })); phases.forEach((ph) => { ph.e.style.left = 64 + chipW + 14 + 'px'; });
  const HL = [
    [['This downspout is', 0], ['<b class="r">wrecking</b> the house', 0.9]],
    [['1 inch of rain =', 0], ['<b><span id="gal">0</span> gallons</b>', 1.2]],
    [['All of it lands', 0], ['<b class="r">at the foundation</b>', 1.1]],
    [['Soil soaks. Swells.', 0], ['<b class="r">Pushes the wall.</b>', 1.9]],
    [['First a crack.', 0], ['<b class="r">Then a wet basement.</b>', 1.75]],
    [['Check yours:', 0], ['<b>washed-out soil</b>', 0.75]],
    [['Fix 1: extension', 1.3], ['<b class="g">5 ft out</b>', 2.6]],
    [['Fix 2: slope the soil', 0.3], ['<b class="g">6 in per 10 ft</b>', 1.5]],
    [['Water runs', 0], ['<b class="g">away from the house</b>', 0.7]],
    [['5 ft. 6 in.', 0], ['<b class="g">Dry basement.</b>', 1.5]],
  ];
  const heads = HL.map((L, i) => ({ a: S[i][0] - (i ? 0.08 : 0.3), b: i < 9 ? S[i + 1][0] - 0.1 : 99, L, e: el('h1', L.map((l) => `<span class="ln"><span>${l[0]}</span></span>`).join('')) }));
  heads.forEach((h) => { h.e.style.opacity = 1; let fs = 112; h.sp = [...h.e.querySelectorAll('.ln>span')]; while (fs > 70 && Math.max(...h.sp.map((s) => s.offsetWidth)) > 950) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  const gal = document.getElementById('gal');
  const labs = [
    { a: 3.9, b: 6.15, p: [-1.3, 4.6, -2.2], t: '1,000 SQ FT ROOF', c: 'y', dx: -260, dy: 240 },
    { a: 7.7, b: 9.1, p: [0.0, 0.25, -0.2], t: 'FOUNDATION', c: 'r', dx: -330, dy: -230 },
    { a: 10.9, b: 12.55, p: [1.15, -1.0, 0.03], t: 'SOAKED SOIL', c: 'b', dx: 70, dy: -170 },
    { a: 11.4, b: 12.55, p: [0.1, -2.15, 0.03], t: 'PRESSURE', c: 'r', dx: 110, dy: 150 },
    { a: 13.25, b: 14.6, p: [-0.15, -1.6, 0.03], t: 'HAIRLINE CRACK', c: 'r', dx: -170, dy: 230 },
    { a: 14.9, b: 16.0, p: [-1.3, -2.43, -1.2], t: 'WATER INSIDE', c: 'r', dx: -260, dy: 170 },
    { a: 17.3, b: 19.95, p: [1.0, 0.16, -0.75], t: 'FIRST SIGN', c: 'y', dx: -330, dy: 260 },
    { a: 22.5, b: 24.0, p: [0.56 + EL / 2, 0.86, DZ], t: '5 FT MIN', c: 'w', dx: -110, dy: -150, nodot: 1 },
    { a: 25.9, b: 27.95, p: [SL / 2, -0.22, 0.03], t: '10 FT', c: 'w', dx: -80, dy: 70, nodot: 1 },
    { a: 25.5, b: 27.95, p: [-0.14, 0.25, 0.03], t: '6 IN', c: 'w', dx: -200, dy: -150, nodot: 1 },
    { a: 28.9, b: 30.3, p: [6.6, 0.2, -1.2], t: 'DRAINS AWAY', c: 'g', dx: -380, dy: -230 },
  ].map((L) => ({ ...L, e: el('lab ' + L.c, L.t), d: L.nodot ? null : el('dot ' + L.c, ''), ln: el('lead', '') }));
  labs.forEach((L) => { L.e.style.opacity = 1; L.w = L.e.offsetWidth; L.h = L.e.offsetHeight; L.e.style.opacity = 0; });
  const v = new THREE.Vector3(), P = (p) => { v.set(p[0], p[1], p[2]).project(cam); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, z: v.z }; };
  const col = new THREE.Color();

  function setT(t) {
    // kamera
    const p = herm(t, 1), l = herm(t, 2), f = herm(t, 3)[0];
    cam.fov = f; cam.updateProjectionMatrix(); cam.position.set(p[0] + Math.sin(t * 1.3) * 0.012, p[1] + Math.cos(t * 1.1) * 0.01, p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld(); window.KADR = markazla(cam, W, H, new THREE.Vector3(l[0], l[1], l[2])); // nishon — obyekt zonasida, sarlavha ostida faqat fon
    // uy ochilishi / yopilishi
    const open = sm((t - T_OPEN) / 1.35) * (1 - sm((t - T_CLOSE) / 1.4)); pivot.rotation.y = -open * 1.83;
    // ob-havo
    const rainK = 1 - ramp(t, S[8][0] + 0.3, S[9][0] - 0.1), clearK = ramp(t, S[8][0], S[9][0] + 0.6);
    scene.background.copy(BG_STORM).lerp(BG_CLEAR, clearK); scene.fog.color.copy(scene.background); M.floor.color.copy(FL_S).lerp(FL_C, clearK);
    sun.color.copy(SUN_S).lerp(SUN_C, clearK); sun.intensity = lerp(1.9, 3.3, clearK); hemi.intensity = lerp(1.25, 0.9, clearK); M.glass.emissiveIntensity = lerp(0.85, 0.25, clearK);
    rain.material.opacity = 0.42 * rainK; rain.visible = rainK > 0.01;
    if (rain.visible) { for (let i = 0; i < 420; i++) { const r = R0[i]; const y = (((r[1] - r[3] * t) % 15) + 15) % 15 - 1; dm.position.set(r[0] + y * 0.06, y, r[2]); dm.rotation.set(0, 0, 0.06); dm.scale.setScalar(dm.position.distanceTo(cam.position) < 5.5 ? 0.0001 : 1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); } rain.instanceMatrix.needsUpdate = true; }
    // tom ustidagi oqim
    const flow = rainK; A.streak.visible = A.streakF.visible = flow > 0.02; A.streak.material.opacity = 0.8 * flow;
    let nb = 0, nf = 0; for (let i = 0; i < 200; i++) { const s = ST[i]; const u = (s[0] + t * 0.55 * s[2]) % 1, z = HZB - 0.3 + s[1] * (HZF - HZB + 0.6), x = -3 + s[3] * 3.5 * u, y = 5.675 - RS * 3.5 * u; dm.position.set(x, y, z); dm.rotation.set(0, 0, -s[3] * Math.atan(RS)); dm.scale.set(1, 1, 1); dm.updateMatrix(); if (z < -0.05 && nb < 150) A.streak.setMatrixAt(nb++, dm.matrix); else if (z > 0.05 && nf < 50) A.streakF.setMatrixAt(nf++, dm.matrix); } A.streak.count = nb; A.streakF.count = nf; A.streak.instanceMatrix.needsUpdate = A.streakF.instanceMatrix.needsUpdate = true;
    const ar = win(t, 3.7, 6.2, 0.4, 0.4); A.area.forEach((m) => { m.material.opacity = ar * (0.2 + 0.06 * Math.sin(t * 6)); m.visible = ar > 0.01; });
    A.pulse.forEach((m, i) => { const u = (t * 1.1 + i / 3) % 1; m.position.y = 2.25 - u * 1.4; m.visible = flow > 0.3; m.scale.setScalar(1 - 0.3 * Math.abs(u - 0.5)); });
    // tuzatish bosqichlari
    const fix = eo((t - T_EXT) / 0.9), slope = eo((t - T_SLOPE) / 1.3);
    A.ext.scale.x = Math.max(0.001, EL * (fix < 0.25 ? 0.18 * back(fix / 0.25) : 0.18 + 0.82 * sm((fix - 0.25) / 0.75))); A.ext.visible = fix > 0.005;
    A.wedge.forEach((m) => { m.scale.y = Math.max(0.001, slope); m.visible = slope > 0.005; });
    const extLen = A.ext.visible ? A.ext.scale.x : 0, tipX = fix > 0.005 ? 0.56 + extLen * Math.cos(0.085) : OUT[0], tipY = fix > 0.005 ? 0.47 - extLen * Math.sin(0.085) : OUT[1];
    const landX = tipX + 0.3, landY = groundY(landX, slope) + 0.02, wflow = lerp(0.55, 1, flow);
    { const pts = []; for (let j = 0; j <= 6; j++) { const u = j / 6; pts.push(new THREE.Vector3(tipX - 0.06 + (landX - tipX + 0.06) * u, tipY + 0.02 + (landY - tipY - 0.05) * u * u, DZ + Math.sin(t * 9 + j) * 0.006)); } A.tube.geometry.dispose(); A.tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.062 * wflow, 10, false); }
    A.drops.forEach((d, i) => { const u = (t * 2.3 + i / 12) % 1, a = i * 2.1; d.position.set(tipX + (landX - tipX) * u + Math.cos(a) * 0.05, tipY + (landY - tipY) * u * u + 0.01, DZ + Math.sin(a) * 0.055); d.scale.set(0.3, 0.9, 0.3); });
    A.spl.forEach((d, i) => { const u = (t * 2.4 + i / 12) % 1, a = i * 2.4; d.position.set(landX + Math.cos(a) * 0.32 * u, landY + 0.22 * 4 * u * (1 - u), DZ + Math.sin(a) * 0.32 * u); d.scale.setScalar(0.55 * (1 - u * 0.5) * wflow); });
    const pu = ramp(t, 0, 2.2) * (1 - sm(fix * 2.2)); A.puddle.scale.set(0.2 + 0.15 * pu + 0.01 * Math.sin(t * 5), 1, 0.17 + 0.11 * pu); A.puddle.visible = pu > 0.02 && slope < 0.3;
    const pu2 = sm((fix - 0.8) / 0.2) * (1 - sm(slope * 1.6)); A.puddle2.scale.set(0.05 + 0.42 * pu2, 1, 0.05 + 0.34 * pu2); A.puddle2.position.set(landX + 0.05, 0.142, DZ); A.puddle2.visible = pu2 > 0.03;
    A.hole.visible = slope < 0.3; A.pebs.forEach((q) => { q.visible = slope < 0.3; });
    A.rip.forEach((r, i) => { const u = (t * 0.9 + i * 0.5) % 1, on = (pu > 0.3 || pu2 > 0.3) ? 1 : 0; r.position.set(landX, landY + 0.012, DZ); r.scale.setScalar(0.08 + 0.26 * u); r.material.opacity = 0.7 * (1 - u) * on; r.visible = on > 0; });
    const sg = win(t, S[5][0] + 0.9, S[6][0] - 0.2, 0.25, 0.25); A.sign.visible = sg > 0.01; A.sign.material.opacity = sg; A.sign.scale.setScalar(back((t - S[5][0] - 0.9) / 0.4) * (1 + 0.06 * Math.sin(t * 7)));
    // qiyalikdan keyin suv uydan uzoqqa oqadi
    const head = lerp(landX, 6.5, sm((t - T_SLOPE - 0.9) / 2.0));
    A.run.forEach((d, i) => { const u = (t * 0.5 + i / 46) % 1, x = lerp(landX, 6.5, u), on = slope > 0.6 && x < head; d.visible = on; if (!on) return; const k = sm((x - 2.4) / 3.6); d.position.set(x, groundY(x, slope) + 0.015, DZ - 0.55 * k + Math.sin(i * 7.3) * 0.07); d.scale.set(2.2, 0.35, 1.3).multiplyScalar(wflow); });
    // yer osti: namlanish, bosim, yoriq, yerto'la
    const wet = ramp(t, 1.5, S[3][0] + 2.2), dry = 0.5 * ramp(t, 22.2, 24.2) + 0.5 * ramp(t, 25.4, 27.8); tNow = t; drawWet(wet, 1 - 0.92 * dry);
    A.arrows.forEach((m, i) => { const k = back((t - S[3][0] - 1.9 - i * 0.12) / 0.3) * (1 - sm((t - S[4][0] + 0.15 - i * 0.05) / 0.3)); m.scale.setScalar(Math.max(0.001, k)); m.visible = k > 0.01; m.position.x = 0.1 + 0.07 * (0.5 + 0.5 * Math.sin(t * 9 + i)); });
    A.crack.forEach((m, i) => { const k = eo((t - T_CRACK - i * 0.2) / 0.25); m.scale.x = Math.max(0.001, k); m.visible = k > 0.01; });
    A.crackIn.forEach((m, i) => { const k = eo((t - T_CRACK - 0.8 - i * 0.1) / 0.2); m.scale.z = Math.max(0.001, k); m.visible = k > 0.01; });
    const leak = ramp(t, T_CRACK + 1.3, S[5][0] + 0.2), bdry = 1 - 0.75 * dry; A.stain.scale.y = Math.max(0.001, leak); A.stain.material.opacity = 0.75 * bdry; A.stain.visible = leak > 0.01;
    const bp = ramp(t, T_CRACK + 1.7, S[5][0] + 1.5) * bdry; A.bpud.scale.x = Math.max(0.001, 2.3 * bp); A.bpud.visible = bp > 0.01;
    A.drip.forEach((d, i) => { const u = (t * 1.3 + i / 8) % 1; d.position.set(-0.335, -1.62 - u * 0.8, -0.2 - i * 0.3); d.visible = leak > 0.2 && dry < 0.3; });
    // o'lcham chiziqlari
    const k5 = win(t, 22.4, 24.1, 0.3, 0.2); A.d5.scale.x = Math.max(0.001, eo((t - 22.4) / 0.4)); A.d5.visible = k5 > 0.01; M.white.opacity = 1;
    A.sline.scale.x = Math.max(0.001, eo((t - T_SLOPE - 0.9) / 0.6)); A.sline.visible = slope > 0.9 && t < 28.0; const k10 = eo((t - 25.8) / 0.4) * cl((28.0 - t) / 0.2); A.d10.scale.x = Math.max(0.001, k10); A.d10.visible = k10 > 0.01; const k6 = eo((t - 25.4) / 0.4) * cl((28.0 - t) / 0.2); A.d6.scale.y = Math.max(0.001, k6 * Math.max(slope, 0.05)); A.d6.visible = k6 > 0.01;
    lampL.intensity = 16; lampB.intensity = 13;
    scene.updateMatrixWorld(true); composer.render();

    // ---------- matn ----------
    chip.style.opacity = win(t, 0.05, 99, 0.2);
    phases.forEach((ph) => { ph.e.style.opacity = win(t, ph.a, ph.b, 0.15, 0.12); ph.e.style.transform = `translateY(${(1 - eo((t - ph.a) / 0.3)) * 24}px)`; });
    heads.forEach((h, i) => { h.e.style.opacity = i === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.1, 0.12); h.sp.forEach((s, j) => { const k = i === 0 && j === 0 ? 1 : eo((t - h.a - h.L[j][1]) / 0.38); s.style.transform = `translateY(${(1 - k) * 115}%)`; }); });
    gal.textContent = String(Math.round(600 * eo((t - S[1][0] - 1.35) / 1.3)));
    labs.forEach((L) => { const o = win(t, L.a, L.b, 0.1, 0.15), q = P(L.p); const x = cl(q.x + L.dx, 40, W - 40 - L.w), y = cl(q.y + L.dy, 640, 1400 - L.h); L.e.style.opacity = o; L.e.style.left = x + 'px'; L.e.style.top = y + 'px'; L.e.style.transform = `scale(${back((t - L.a) / 0.3)})`; if (L.d) { L.d.style.opacity = o; L.d.style.left = q.x + 'px'; L.d.style.top = q.y + 'px'; const cx = x + L.w / 2, cy = y + L.h / 2, dx = q.x - cx, dy = q.y - cy, len = Math.hypot(dx, dy); L.ln.style.opacity = o * 0.9; L.ln.style.left = cx + 'px'; L.ln.style.top = cy + 'px'; L.ln.style.width = len * eo((t - L.a) / 0.3) + 'px'; L.ln.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; } });
  }
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
