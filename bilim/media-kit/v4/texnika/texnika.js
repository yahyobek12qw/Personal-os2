// ⚠ ARXIV HIKOYA (egasi 2026-11-26: «tushunarsiz, muzlatgichni bunday joylashtirib bo'lmaydi»). Asosiy Texnika namunasi — vitrina.js (buyum TANLASH).
// Bu fayldan faqat XONA/OSHXONA dunyo kodi olinadi («buyum o'z joyida» sahnasi uchun). Ish uchburchagi, yurish masofasi, «muzlatgich yo'lakda» — TAQIQ.
// Texnika — «Xona maket 3D» (2026-11-26, birinchi namuna): 9 m² oshxona — ish uchburchagi va narxlar.
// Bitta 3D dunyo (kesilgan «qo'g'irchoq uyi» xonasi + yo'lak), uzluksiz kamera, buyumlar joyiga uchib keladi,
// narx yorliqlari va JAMI hisoblagich. Matn zonasi: sarlavha 288–620, xona 640–1330, hisoblagich 1352–1432, pastki 480 px bo'sh.
// Yangi videoda o'zgaradi: XONA (o'lcham), JOY (buyumlar joyi: xato/to'g'ri), NARX, K (kamera), HL (sarlavhalar) va VT (ovoz vaqtlari).
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/apartment.exr.js';
import { kadrlaHisob, markazlaHisob, qolla, aralash } from './zona.js';

const W = 1080, H = 1920, PR = +(new URLSearchParams(location.search).get('pr') || 0.72);
const VT = window.VT, END = window.DUR, T = VT.map((v) => v.s);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
const ramp = (t, a, b) => sm((t - a) / (b - a));
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------- sahna ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // r182+: PCFSoftShadowMap olib tashlangan, three baribir PCF'ga o'tkazardi (ko'rinish o'zgarmaydi)
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#E9E1D6');
const cam = new THREE.PerspectiveCamera(32, W / H, 0.05, 120);

const std = (o) => new THREE.MeshStandardMaterial(o);
const M = {
  wall: std({ color: '#F1ECE4', roughness: 0.92 }), cap: std({ color: '#2B2724', roughness: 0.8 }),
  slab: std({ color: '#D8CFC3', roughness: 0.95 }), tile: std({ color: '#CFC9C1', roughness: 0.7 }),
  front: std({ color: '#8EA697', roughness: 0.55 }), carcass: std({ color: '#ECE6DC', roughness: 0.7 }),
  top: std({ color: '#3A3634', roughness: 0.35, metalness: 0.05 }), brass: std({ color: '#C9A15A', roughness: 0.3, metalness: 0.9 }),
  white: std({ color: '#F6F7F8', roughness: 0.35 }), inox: std({ color: '#C9CDD1', roughness: 0.28, metalness: 0.85 }),
  black: std({ color: '#151515', roughness: 0.5 }), glassDark: std({ color: '#1F2328', roughness: 0.15, metalness: 0.3 }),
  sky: new THREE.MeshBasicMaterial({ color: '#CFE6F5' }), frame: std({ color: '#FBFBFA', roughness: 0.5 }),
  oak: std({ color: '#B98A5A', roughness: 0.6 }), chair: std({ color: '#3B4A44', roughness: 0.6 }),
};
// pol: kodda chizilgan yog'och taxtalar (tashqi fayl yo'q)
(function polTextura() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) { let y = 0; while (y < 1024) { const h = 180 + rnd() * 260; const l = 62 + rnd() * 10; g.fillStyle = `hsl(32,38%,${l}%)`; g.fillRect(i * 64, y, 64, h); g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect(i * 64, y, 64, 2); for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(90,60,30,${0.04 + rnd() * 0.05})`; g.fillRect(i * 64 + rnd() * 60, y + rnd() * h, 2 + rnd() * 3, 20 + rnd() * 80); } y += h; } g.fillStyle = 'rgba(60,40,20,.3)'; g.fillRect(i * 64, 0, 2, 1024); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; M.floor = std({ map: t, roughness: 0.55 });
})();
const box = (w, h, d, m, x, y, z, parent = scene, r = 0) => { const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

// XONA: 3 × 3 m, balandlik 2,7 m; orqa devor z=0, chap devor x=0; old va o'ng tomon ochiq (maket)
const XONA = { w: 3, d: 3, h: 2.7, t: 0.12 };
const DEV = { eshik: [1.95, 2.85, 2.1], deraza: [0.95, 1.95, 0.95, 2.3] };
box(XONA.w + XONA.t, 0.14, XONA.d + XONA.t, M.slab, XONA.w / 2 - XONA.t / 2, -0.07, XONA.d / 2 - XONA.t / 2);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(XONA.w, XONA.d), M.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(XONA.w / 2, 0.002, XONA.d / 2); floor.receiveShadow = true; scene.add(floor);
// yo'lak (chap devor ortida)
box(1.5, 0.14, 1.35, M.slab, -0.75 - XONA.t, -0.07, 2.38); const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), M.tile); hall.rotation.x = -Math.PI / 2; hall.position.set(-0.75 - XONA.t, 0.003, 2.38); hall.receiveShadow = true; scene.add(hall);
// devor bo'lagi + qora kesim qopqog'i
function devor(x0, x1, y0, y1, z0, z1) { const w = x1 - x0, h = y1 - y0, d = z1 - z0; box(w, h, d, M.wall, x0 + w / 2, y0 + h / 2, z0 + d / 2); }
const t = XONA.t, [dx0, dx1, dy0, dy1] = DEV.deraza;
devor(-t, dx0, 0, XONA.h, -t, 0); devor(dx1, XONA.w, 0, XONA.h, -t, 0); devor(dx0, dx1, 0, dy0, -t, 0); devor(dx0, dx1, dy1, XONA.h, -t, 0);
const [ez0, ez1, eh] = DEV.eshik;
devor(-t, 0, 0, XONA.h, 0, ez0); devor(-t, 0, 0, XONA.h, ez1, XONA.d); devor(-t, 0, eh, XONA.h, ez0, ez1);
box(XONA.w + t, 0.012, t, M.cap, XONA.w / 2 - t / 2, XONA.h + 0.006, -t / 2); box(t, 0.012, XONA.d, M.cap, -t / 2, XONA.h + 0.006, XONA.d / 2);
// deraza: rom + osmon
box(dx1 - dx0, dy1 - dy0, 0.02, M.sky, (dx0 + dx1) / 2, (dy0 + dy1) / 2, -t + 0.01).castShadow = false;
for (const [w, h, x, y] of [[dx1 - dx0, 0.05, (dx0 + dx1) / 2, dy0], [dx1 - dx0, 0.05, (dx0 + dx1) / 2, dy1], [0.05, dy1 - dy0, dx0, (dy0 + dy1) / 2], [0.05, dy1 - dy0, dx1, (dy0 + dy1) / 2], [0.04, dy1 - dy0, (dx0 + dx1) / 2, (dy0 + dy1) / 2]]) box(w, h, 0.07, M.frame, x, y, -0.04);
box(dx1 - dx0 + 0.1, 0.03, 0.22, M.frame, (dx0 + dx1) / 2, dy0 - 0.02, 0.05);

// ---------------- mebel va texnika ----------------
const BAZA_H = 0.86, CHUQ = 0.6;
function shkaf(len, parent) { // pastki modul: korpus + fasadlar + tutqich + stoleshnitsa (x bo'ylab len)
  const g = new THREE.Group(); parent.add(g);
  box(len, 0.1, CHUQ - 0.06, M.black, len / 2, 0.05, CHUQ / 2 - 0.03, g); box(len, BAZA_H - 0.1, CHUQ - 0.02, M.carcass, len / 2, 0.1 + (BAZA_H - 0.1) / 2, CHUQ / 2 - 0.01, g);
  const n = Math.max(1, Math.round(len / 0.6)); const fw = len / n;
  for (let i = 0; i < n; i++) { box(fw - 0.01, BAZA_H - 0.14, 0.02, M.front, fw * i + fw / 2, 0.1 + (BAZA_H - 0.12) / 2, CHUQ - 0.005, g, 0.004); box(0.18, 0.015, 0.02, M.brass, fw * i + fw / 2, BAZA_H - 0.1, CHUQ + 0.015, g); }
  box(len, 0.04, CHUQ + 0.02, M.top, len / 2, BAZA_H + 0.02, CHUQ / 2 + 0.01, g); return g;
}
function osma(len, parent) { const g = new THREE.Group(); parent.add(g); box(len, 0.7, 0.34, M.carcass, len / 2, 1.5 + 0.35, 0.17, g); const n = Math.max(1, Math.round(len / 0.6)), fw = len / n; for (let i = 0; i < n; i++) { box(fw - 0.01, 0.68, 0.02, M.front, fw * i + fw / 2, 1.85, 0.345, g, 0.004); box(0.015, 0.14, 0.02, M.brass, fw * i + fw - 0.06, 1.6, 0.365, g); } return g; }
// orqa devor qatori: x 0 → 2.37 (sink oynaga qarshi)
const orqa = new THREE.Group(); scene.add(orqa); shkaf(2.37, orqa);
const sinkG = new THREE.Group(); orqa.add(sinkG); sinkG.position.set(1.45, 0, 0); // rakovina
box(0.56, 0.02, 0.42, M.inox, 0, BAZA_H + 0.045, 0.3, sinkG); box(0.5, 0.02, 0.36, M.black, 0, BAZA_H + 0.05, 0.3, sinkG).material = std({ color: '#7d8389', roughness: 0.25, metalness: 0.9 });
const kran = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 10, 24, Math.PI), M.inox); kran.position.set(0, BAZA_H + 0.18, 0.1); kran.rotation.y = Math.PI / 2; sinkG.add(kran); box(0.03, 0.2, 0.03, M.inox, 0, BAZA_H + 0.12, 0.08, sinkG);
osma(0.95, orqa); const osma2 = osma(0.42, orqa); osma2.position.x = 1.95;
// chap devor qatori: z 0.6 → 1.25 (burchakdan keyin), stol modul — z 1.25 → 1.85 (xato holatda shkaf, to'g'risida plita)
const chap = new THREE.Group(); scene.add(chap); chap.rotation.y = Math.PI / 2; chap.position.set(0, 0, 1.25); // lokal x → dunyo −z, old tomoni → +x
shkaf(0.65, chap); const ch2 = osma(0.65, chap);
const modul = new THREE.Group(); scene.add(modul); const mi = shkaf(0.6, modul); mi.position.set(-0.3, 0, -0.3); modul.rotation.y = Math.PI / 2;
// muzlatgich
const fridge = new THREE.Group(); scene.add(fridge);
box(0.6, 1.85, 0.64, M.white, 0, 0.925, 0, fridge, 0.03); box(0.6, 0.012, 0.01, M.black, 0, 1.22, 0.325, fridge); box(0.02, 0.34, 0.03, M.inox, -0.24, 1.42, 0.335, fridge); box(0.02, 0.34, 0.03, M.inox, -0.24, 0.95, 0.335, fridge);
// gaz plita (erkin turuvchi, 60 sm)
const stove = new THREE.Group(); scene.add(stove);
box(0.6, 0.85, 0.6, M.white, 0, 0.425, 0, stove, 0.015); box(0.5, 0.4, 0.015, M.glassDark, 0, 0.42, 0.302, stove); box(0.44, 0.02, 0.02, M.inox, 0, 0.67, 0.315, stove);
box(0.58, 0.012, 0.58, M.black, 0, 0.856, 0, stove);
for (const [x, z, r] of [[-0.14, -0.13, 0.05], [0.14, -0.13, 0.04], [-0.14, 0.13, 0.04], [0.14, 0.13, 0.055]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.025, 20), M.inox); b.position.set(x, 0.87, z); stove.add(b); }
for (let i = 0; i < 4; i++) box(0.03, 0.03, 0.02, M.black, -0.18 + i * 0.12, 0.79, 0.31, stove);
// tutun tortgich (eng'gil-shisha qiya)
const hood = new THREE.Group(); scene.add(hood);
box(0.6, 0.08, 0.5, M.inox, 0, 1.68, 0, hood); box(0.24, 0.6, 0.24, M.inox, 0, 2.05, -0.12, hood);
// stol + 2 stul (o'ng old burchak)
const stol = new THREE.Group(); scene.add(stol); stol.position.set(2.15, 0, 2.15);
const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 40), M.oak); top.position.y = 0.74; top.castShadow = top.receiveShadow = true; stol.add(top); box(0.06, 0.72, 0.06, M.black, 0, 0.36, 0, stol); box(0.4, 0.02, 0.4, M.black, 0, 0.01, 0, stol);
for (const a of [0.6, 2.4]) { const c = new THREE.Group(); stol.add(c); c.rotation.y = a; box(0.4, 0.04, 0.4, M.chair, 0, 0.45, 0.48, c, 0.01); box(0.4, 0.42, 0.04, M.chair, 0, 0.68, 0.68, c, 0.01); for (const [x, z] of [[-0.17, 0.31], [0.17, 0.31], [-0.17, 0.65], [0.17, 0.65]]) box(0.03, 0.45, 0.03, M.black, x, 0.225, z, c); }

// ---------------- joylar: XATO va TO'G'RI ----------------
// [x, z, burilish] — buyum markazi; "old nuqta" — uchburchak cho'qqisi (buyum old o'rtasi, polda)
const JOY = {
  // ⚠ ARXIV: xato.fridge — xonadan tashqarida, yo'lakda. Hayotda bunday bo'lmaydi — yangi videoda ISHLATILMAYDI; faqat JOY.togri (xona ichida).
  xato: { fridge: [-1.06, 2.75, Math.PI / 2], stove: [2.7, 0.3, 0], modul: [0.3, 1.55, Math.PI / 2] },
  togri: { fridge: [2.69, 0.33, 0], stove: [0.3, 1.55, Math.PI / 2], modul: [0.3, 1.55, Math.PI / 2] },
};
const OLD = (k, j) => { const [x, z, r] = j; const d = k === 'fridge' ? 0.33 : 0.31; return new THREE.Vector3(x + Math.sin(r) * d, 0.02, z + Math.cos(r) * d); };
const SINK = new THREE.Vector3(1.45, 0.02, 0.62);
function joyla(o, a, b, u, uch = 0) { // a → b, u ∈ [0,1], tepaga ko'tarilib o'tadi
  const k = eo(u), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; o.position.set(x, uch * Math.sin(Math.PI * cl(u)), z); o.rotation.y = a[2] + (b[2] - a[2]) * k;
}

// ---------------- uchburchak (polda) ----------------
const triM = new THREE.MeshBasicMaterial({ color: '#F04438', transparent: true, opacity: 0.95, depthWrite: false });
const legs = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.045), triM); m.renderOrder = 4; scene.add(m); return m; });
const nodes = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 24), triM); m.renderOrder = 4; scene.add(m); return m; });
function uchburchak(P, k) { // P: 3 nuqta, k: chizilish ulushi
  const L = []; for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 3]; const d = b.clone().sub(a); const len = d.length(); L.push(len); const kk = cl(k * 3 - i); const m = legs[i]; m.visible = kk > 0.001; m.scale.set(Math.max(0.001, len * kk), 1, 1); m.position.copy(a).addScaledVector(d, kk / 2); m.position.y = 0.03; m.rotation.y = -Math.atan2(d.z, d.x); nodes[i].position.set(a.x, 0.03, a.z); nodes[i].visible = k > 0.01; }
  return L;
}

// ---------------- o'lcham chiziqlari (reja ko'rinishi) ----------------
const dimM = new THREE.MeshBasicMaterial({ color: '#F79009' });
const dims = [box(XONA.w, 0.01, 0.025, dimM, XONA.w / 2, 0.02, XONA.d + 0.28), box(0.025, 0.01, XONA.d, dimM, XONA.w + 0.28, 0.02, XONA.d / 2)];
dims.forEach((d) => { d.castShadow = d.receiveShadow = false; d.renderOrder = 3; });

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#FFF1DE', 2.6); sun.position.set(2.0, 6.5, -4.5); sun.target.position.set(1.4, 0, 1.6); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
const fill = new THREE.DirectionalLight('#E6EEFF', 0.7); fill.position.set(6, 5, 7); scene.add(fill);
scene.add(new THREE.HemisphereLight('#FFF8EE', '#B8A894', 0.55));

// ---------------- vaqt jadvali ----------------
const tXato = T[1] - 0.1, tFix = T[2] + 0.6, tMetr = T[3], tNarx = T[4], tJami = T[6], tOxir = T[7];
const tMeb = T[4] + 1.2, tFr = T[5] + 0.1, tSt = T[5] + 1.55, tHd = T[5] + 2.9;
window.EV = { tXato, tFix, tMetr, tNarx, tMeb, tFr, tSt, tHd, tJami, tOxir };
// Kamera: [t, pozitsiya, nishon, yaqin-plan og'irligi (0 — butun xona kadrda, 1 — nishon markazda)]
const K = [
  [0, [0.85, 9.6, 2.6], [0.85, 0, 1.45], 0],
  [T[1] - 0.3, [0.6, 9.0, 4.4], [0.7, 0, 1.55], 0],
  [T[1] + 1.6, [5.6, 5.6, 8.2], [0.55, 0.5, 1.45], 0],
  [T[2] + 0.4, [4.4, 5.0, 8.4], [0.6, 0.6, 1.4], 0],
  [T[2] + 3.0, [7.0, 5.4, 6.4], [1.0, 0.5, 1.25], 0],
  [T[3] + 0.6, [2.0, 8.6, 5.6], [1.15, 0, 1.4], 0],
  [T[4] - 0.2, [3.6, 5.2, 6.6], [1.2, 0.6, 1.0], 0.3],
  [tMeb - 0.2, [2.8, 2.4, 4.0], [1.1, 0.95, 0.35], 1],
  [tFr - 0.05, [4.3, 2.4, 3.4], [2.6, 1.05, 0.45], 1],
  [tSt - 0.25, [3.0, 2.2, 3.2], [0.4, 0.8, 1.55], 1],
  [tHd - 0.2, [3.0, 2.5, 3.0], [0.3, 1.55, 1.55], 1],
  [tJami - 0.1, [6.2, 5.6, 8.0], [0.9, 0.6, 1.4], 0],
  [tOxir + 0.5, [2.6, 8.6, 5.2], [0.85, 0, 1.5], 0],
  [END - 0.1, [0.95, 9.6, 2.7], [0.85, 0, 1.45], 0],
  [END + 0.5, [0.95, 9.6, 2.6], [0.85, 0, 1.45], 0],
];
function herm(t, idx) { const n = K.length; if (t <= K[0][0]) return K[0][idx]; if (t >= K[n - 1][0]) return K[n - 1][idx]; let i = 0; while (K[i + 1][0] < t) i++; const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, s = (t - t0) / h; const v = (j) => (Array.isArray(K[j][idx]) ? K[j][idx] : [K[j][idx]]); const tan = (j) => { if (j <= 0 || j >= n - 1) return v(j).map(() => 0); const a = v(j - 1), b = v(j + 1); return a.map((_, c) => (b[c] - a[c]) / (K[j + 1][0] - K[j - 1][0]) * 0.8); }; const m0 = tan(i), m1 = tan(i + 1), p0 = v(i), p1 = v(i + 1); const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2; const r = p0.map((_, c) => h00 * p0[c] + h10 * h * m0[c] + h01 * p1[c] + h11 * h * m1[c]); return Array.isArray(K[0][idx]) ? r : r[0]; }
const yaqinW = (t) => { const n = K.length; let i = 0; while (i < n - 2 && K[i + 1][0] < t) i++; const s = sm((t - K[i][0]) / (K[i + 1][0] - K[i][0])); return K[i][3] + (K[i + 1][3] - K[i][3]) * s; };
// kadrlash nuqtalari: xona + yo'lak (balandlik 0…2,7)
const XP = [], XR = []; for (const x of [-1.45, XONA.w + 0.3]) for (const z of [-0.12, XONA.d + 0.35]) for (const y of [0, XONA.h]) XP.push(new THREE.Vector3(x, y, z));
for (const x of [-0.15, XONA.w + 0.3]) for (const z of [-0.12, XONA.d + 0.35]) for (const y of [0, XONA.h]) XR.push(new THREE.Vector3(x, y, z)); // yo'laksiz
const ZT = { top: 640, bottom: 1330 };

// ---------------- matn qatlami ----------------
const ov = document.getElementById('ov');
const el = (cls, html, p = ov) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; p.appendChild(e); return e; };
const kick = el('kick', '<span></span>OSHXONA · 9 M²'), faza = el('faza', '');
const HL = [
  [0, T[1] - 0.1, '9 m² oshxona', '<b class="g">necha pulga?</b>'],
  [T[1] - 0.1, T[2] - 0.1, 'Xato:', '<b class="r">muzlatgich yo‘lakda</b>'],
  [T[2] - 0.1, T[3] - 0.1, 'Qoida:', '<b class="g">ish uchburchagi</b>'],
  [T[3] - 0.1, T[4] - 0.1, 'Uch tomoni jami', '<b class="g">≤ 8 metr</b>'],
  [T[4] - 0.1, T[6] - 0.1, 'Endi —', '<b class="y">narxi</b>'],
  [T[6] - 0.1, T[7] - 0.1, 'Jami', '<b class="g">≈ 14 mln so‘m</b>'],
  [T[7] - 0.1, END + 1, 'Oshxonangiz', '<b class="y">necha m²?</b>'],
].map(([a, b, l1, l2]) => ({ a, b, e: el('h', `<span class="ln"><span>${l1}</span></span><span class="ln"><span>${l2}</span></span>`) }));
const FAZA = [[T[1] - 0.1, T[2] - 0.1, 'XATO', 'r'], [T[2] - 0.1, T[4] - 0.1, 'QOIDA', 'g'], [T[4] - 0.1, T[7] - 0.1, 'NARX', 'y'], [T[7] - 0.1, 99, 'SAVOL', 'k']];
const manba = el('manba', 'Boshlang‘ich narxlar: texnomart.uz, glotr.uz, olx.uz · noyabr 2026');
const jami = el('jami', '<small>JAMI</small><b>0</b><i>so‘m</i>');
const dimL = [el('dl', '3 m'), el('dl', '3 m')]; const m2 = el('m2', '9 m²'), yolak = el('yolak', 'YO‘LAK');
const legL = [0, 1, 2].map(() => el('leg', ''));
const sumL = el('sum', '');
const icon = [el('ico', 'MUZLATGICH'), el('ico', 'RAKOVINA'), el('ico', 'PLITA')];
const NARX = [ // [nom, narx (mln), vaqt, langar]
  ['Mebel · 3 m', 5, tMeb, () => new THREE.Vector3(0.75, 1.0, 0.6)],
  ['Muzlatgich', 4, tFr, () => fridge.position.clone().add(new THREE.Vector3(0, 1.9, 0))],
  ['Gaz plita', 3, tSt, () => stove.position.clone().add(new THREE.Vector3(0, 0.95, 0))],
  ['Tortgich', 2, tHd, () => hood.position.clone().add(new THREE.Vector3(0, 1.75, 0))],
].map(([n, p, t0, a]) => ({ n, p, t0, a, e: el('tag', `<small>${n}</small><b>~${p} mln</b>`) }));
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H }; };
const fmt = (n) => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');

// ---------------- render ----------------
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; r(tx); })); scene.environment = env; scene.environmentIntensity = 0.55;
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.5, distanceFalloff: 1.0, intensity: 2.2, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#3a2c20'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.25, luminanceThreshold: 1.0, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.06 }), new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.25, offset: 0.4 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['800 40px Manrope', '700 40px Manrope', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HL.forEach((h) => { h.e.style.opacity = 1; let fs = 104; const sp = [...h.e.querySelectorAll('.ln>span')]; while (fs > 66 && Math.max(...sp.map((x) => x.offsetWidth)) > 950) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
function setT(t) {
  // --- buyumlar ---
  const fixU = (t - tFix) / 1.6, kirish = (k) => back((t - 0.6 - k * 0.18 - (T[1] - 0.6)) / 0.55); // xato joylar «tushadi»
  const appear = cl((t - (T[1] - 0.7)) / 0.01);
  [[fridge, 'fridge', 0], [stove, 'stove', 1], [modul, 'modul', 2]].forEach(([o, k, i]) => {
    const a = JOY.xato[k], b = JOY.togri[k]; joyla(o, a, b, fixU, k === 'fridge' ? 0.25 : 0.35);
    const s = t < T[1] - 0.7 ? 0 : Math.max(0.001, kirish(i)); o.scale.setScalar(k === 'modul' ? s * (1 - sm((t - tFix) / 0.6)) + 0.001 : s); o.visible = s > 0.002;
  });
  modul.position.y += 1.2 * sm((t - tFix) / 0.6); // xato holatdagi modul ko'tarilib ketadi
  orqa.scale.setScalar(Math.max(0.001, back((t - (T[1] - 0.9)) / 0.5))); chap.scale.setScalar(Math.max(0.001, back((t - (T[1] - 0.8)) / 0.5)));
  hood.visible = stove.visible; hood.position.set(stove.position.x, stove.position.y * 0.5, stove.position.z); hood.rotation.y = stove.rotation.y; hood.scale.copy(stove.scale);
  stol.scale.setScalar(Math.max(0.001, back((t - (T[1] - 0.5)) / 0.5)));
  // --- uchburchak ---
  const j = t < tFix ? 'xato' : 'togri'; const mix = ramp(t, tFix, tFix + 1.6);
  const Pf = OLD('fridge', JOY.xato.fridge).lerp(OLD('fridge', JOY.togri.fridge), mix), Ps = OLD('stove', JOY.xato.stove).lerp(OLD('stove', JOY.togri.stove), mix);
  const triOn = win(t, T[1] + 0.9, tNarx + 0.2, 0.4, 0.4); const L = uchburchak([Pf, SINK, Ps], triOn * cl((t - T[1] - 0.9) / 0.9));
  triM.color.set(mix > 0.5 ? '#12B76A' : '#F04438'); triM.opacity = 0.92 * triOn;
  // --- o'lcham chiziqlari (reja) ---
  const dO = win(t, 0.05, T[1] + 0.3, 0.2, 0.4); dims.forEach((d, i) => { d.visible = dO > 0.01; d.scale.set(i === 0 ? Math.max(0.001, eo((t - 0.05) / 0.6)) : 1, 1, i === 1 ? Math.max(0.001, eo((t - 0.2) / 0.6)) : 1); });
  // --- kamera ---
  const p = herm(t, 1), l = herm(t, 2); cam.position.set(p[0] + Math.sin(t * 1.3) * 0.01, p[1] + Math.cos(t * 1.1) * 0.008, p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const w = yaqinW(t); const wy = ramp(t, T[1] - 1.2, T[1] - 0.2) * (1 - ramp(t, tFix + 1.4, tFix + 2.4)); // yo'lak kadrda faqat xato bo'limida
  const A = aralash(kadrlaHisob(cam, W, H, [{ pts: XR }], { zona: ZT, markaz: true, maxS: 4 }), kadrlaHisob(cam, W, H, [{ pts: XP }], { zona: ZT, markaz: true, maxS: 4 }), wy), B = markazlaHisob(cam, W, H, new THREE.Vector3(l[0], l[1], l[2]), { s: 1.6, y: 990, zona: ZT });
  const KP = aralash(A, B, w); qolla(cam, W, H, KP); window.KADR = KP;
  composer.render();
  // --- matn ---
  kick.style.opacity = win(t, 0.05, END + 1, 0.25);
  HL.forEach((h) => { const o = h.a === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('.ln>span')].forEach((s, i) => { s.style.transform = `translateY(${(1 - eo((t - h.a - i * 0.12) / 0.4)) * (h.a === 0 ? 0 : 110)}%)`; }); });
  const f = FAZA.find((x) => t >= x[0] && t < x[1]); faza.style.opacity = f ? 1 : 0; if (f && faza.dataset.k !== f[2]) { faza.dataset.k = f[2]; faza.textContent = f[2]; faza.className = 'faza ' + f[3]; }
  faza.style.left = 64 + kick.offsetWidth + 14 + 'px';
  // o'lcham yorliqlari
  const d1 = P(new THREE.Vector3(XONA.w / 2, 0.02, XONA.d + 0.28)), d2 = P(new THREE.Vector3(XONA.w + 0.28, 0.02, XONA.d / 2));
  [[dimL[0], d1, 0.45], [dimL[1], d2, 0.6]].forEach(([e, q, a]) => { e.style.opacity = dO * cl((t - a) / 0.3); e.style.left = q.x + 'px'; e.style.top = q.y + 'px'; });
  { const c = P(new THREE.Vector3(XONA.w / 2, 0.02, XONA.d / 2)); m2.style.opacity = win(t, 0.3, T[1] - 0.3, 0.25, 0.3); m2.style.left = c.x + 'px'; m2.style.top = c.y + 'px'; m2.style.transform = `translate(-50%,-50%) scale(${back((t - 0.3) / 0.35)})`;
    const yv = P(new THREE.Vector3(-0.85, 0.02, 2.0)); yolak.style.opacity = win(t, T[1], tFix + 0.4, 0.3, 0.3); yolak.style.left = yv.x + 'px'; yolak.style.top = Math.min(1320, Math.max(660, yv.y)) + 'px'; }
  // uchburchak yorliqlari
  const lbOn = triOn * cl((t - T[1] - 1.8) / 0.3) * (t < tFix ? 1 : win(t, T[3] - 0.1, tNarx + 0.2, 0.3, 0.3)); const PP = [Pf, SINK, Ps];
  legL.forEach((e, i) => { const a = PP[i], b = PP[(i + 1) % 3]; const m = P(a.clone().add(b).multiplyScalar(0.5)); const bad = L[i] > 2.7 || L[i] < 1.2; e.style.opacity = lbOn; e.textContent = L[i].toFixed(1).replace('.', ',') + ' m'; e.className = 'leg ' + (bad ? 'r' : 'g'); e.style.left = m.x + 'px'; e.style.top = Math.min(1320, Math.max(660, m.y)) + 'px'; });
  const S = L[0] + L[1] + L[2]; sumL.style.opacity = triOn * cl((t - T[1] - 2.2) / 0.3); sumL.innerHTML = `<small>UCHBURCHAK</small>${S.toFixed(1).replace('.', ',')} m <i>${S > 8 ? '&gt; 8 ✕' : '≤ 8 ✓'}</i>`; sumL.className = 'sum ' + (S > 8 ? 'r' : 'g');
  icon.forEach((e, i) => { const q = P(PP[i].clone().add(new THREE.Vector3(0, 0.02, 0))); e.style.opacity = win(t, T[2] + 0.5, T[4] - 0.2, 0.3, 0.3); e.style.left = q.x + 'px'; e.style.top = Math.min(1320, Math.max(660, q.y + 40)) + 'px'; });
  // narx yorliqlari va JAMI
  let sum = 0; NARX.forEach((n, i) => { const nx = i < NARX.length - 1 ? NARX[i + 1].t0 - 0.05 : tJami - 0.1; const o = win(t, n.t0, nx, 0.15, 0.2); const q = P(n.a()); n.e.style.opacity = o; n.e.style.left = Math.min(1040 - 230, Math.max(40, q.x - 115)) + 'px'; n.e.style.top = Math.min(1320 - 110, Math.max(650, q.y - 120)) + 'px'; n.e.style.transform = `scale(${back((t - n.t0) / 0.3)})`; sum += n.p * 1e6 * eo((t - n.t0 - 0.15) / 0.6); });
  jami.style.opacity = win(t, tNarx - 0.2, END + 1, 0.3); jami.querySelector('b').textContent = fmt(sum); jami.classList.toggle('on', t > tJami);
  manba.style.opacity = win(t, tJami + 0.2, END + 1, 0.3);
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
