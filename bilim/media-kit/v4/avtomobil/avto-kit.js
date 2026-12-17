// AVTO-KIT v1 (2026-11-25): Avtomobil loyihasining qayta ishlatiladigan 3D kutubxonasi.
// Dunyo «teng yo'llar chorrahasi» (yo'l, zebra, trotuar, binolar, do'konlar, daraxtlar, chiroqlar) import paytida quriladi.
// Eksport: car(type,color) — sedan | suv | damas; building(), tree(), lamp(), add(), box(), cv(), M (materiallar).
// Yangi video = yangi film fayli (mashinalar joyi + vaqt jadvali); bu faylga tegilmaydi.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, DepthOfFieldEffect, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';

const q = new URLSearchParams(location.search); const SHOT = +(q.get('shot') || 1); const W = 1080, H = 1920;
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
document.getElementById('stage').prepend(renderer.domElement); renderer.domElement.style.position = 'absolute';
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8fb86a');
const cam = new THREE.PerspectiveCamera(36, W / H, 1, 400);
const cv = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const noise = (base, amp, rep) => cv(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},${rnd() * amp})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }, rep);
const M = {
  asphalt: new THREE.MeshStandardMaterial({ map: noise('#5b5f66', 0.05, [30, 30]), roughness: 0.95 }),
  walk: new THREE.MeshStandardMaterial({ map: cv(128, 128, (g) => { g.fillStyle = '#ddd6c8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(120,112,100,.5)'; g.lineWidth = 2; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }, [28, 28]), roughness: 0.9 }),
  grass: new THREE.MeshStandardMaterial({ map: noise('#79b84c', 0.07, [14, 14]), roughness: 1 }),
  line: new THREE.MeshStandardMaterial({ color: '#f4f4ef', roughness: 0.8 }),
  dark: new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.6 }), hub: new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.8, roughness: 0.3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#10161f', roughness: 0.08, metalness: 0.4, clearcoat: 1, envMapIntensity: 1.6 }),
  head: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6d8', emissiveIntensity: 1.6 }), tail: new THREE.MeshStandardMaterial({ color: '#c81e1e', emissive: '#ff2a2a', emissiveIntensity: 1.2 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#6b4a32', roughness: 1 }), pole: new THREE.MeshStandardMaterial({ color: '#59606b', metalness: 0.6, roughness: 0.5 }), roof: new THREE.MeshStandardMaterial({ color: '#8d8f94', roughness: 0.9 }),
};
const add = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

// ---------- yo'l ----------
const RW = 4, EXT = 90;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(EXT * 2, EXT * 2), M.asphalt); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
function block(sx, sz) { // chorak: trotuar + ichki maydon, ichki burchagi yumaloq
  const mk = (a, r, depth, mat, y) => { const s = new THREE.Shape(); s.moveTo(a + r, a); s.lineTo(EXT, a); s.lineTo(EXT, EXT); s.lineTo(a, EXT); s.lineTo(a, a + r); s.absarc(a + r, a + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 }); g.rotateX(Math.PI / 2); g.translate(0, depth + y, 0); const m = new THREE.Mesh(g, mat); m.scale.set(sx, 1, sz); m.receiveShadow = true; scene.add(m); };
  mk(RW, 3.5, 0.16, M.walk, 0); return mk;
}
M.plaza = new THREE.MeshStandardMaterial({ map: noise('#b9ad98', 0.05, [20, 20]), roughness: 0.95 });
const quads = [[1, -1], [-1, -1], [1, 1], [-1, 1]]; quads.forEach(([sx, sz], i) => { const mk = block(sx, sz); mk(RW + 3, 2, 0.1, i < 2 ? M.plaza : M.grass, 0.16); });
// chiziqlar
for (const [ax, sg] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
  const P = (d, o, w, l) => { const m = box(ax === 'x' ? l : w, 0.02, ax === 'x' ? w : l, M.line); m.position.set(ax === 'x' ? sg * d : o, 0.012, ax === 'x' ? o : sg * d); m.receiveShadow = true; scene.add(m); };
  for (let i = 0; i < 7; i++) P(6.3, -RW + 0.6 + i * 1.13, 0.62, 2.6); // zebra
  for (let d = 11.5; d < EXT; d += 5) P(d, 0, 0.16, 2.2); // o'q chizig'i
  const lane = ax === 'x' ? -sg * 2 : sg * 2; P(8.35, lane, RW - 0.3, 0.32); // to'xtash chizig'i (kiruvchi bo'lak)
}
// ---------- binolar ----------
function facade(cols, floors, base, win, lit = 0.12, band = '#00000022') { return cv(cols * 48, floors * 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let f = 0; f < floors; f++) { g.fillStyle = band; g.fillRect(0, f * 64 + 58, w, 6); for (let c = 0; c < cols; c++) { const l = rnd() < lit; g.fillStyle = l ? '#ffe2a0' : win; g.fillRect(c * 48 + 9, f * 64 + 12, 30, 34); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(c * 48 + 9, f * 64 + 12, 30, 9); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(c * 48 + 23, f * 64 + 12, 2, 34); } } }); }
function building(x, z, w, d, h, base, win, floors) { const colsW = Math.round(w / 2.6), colsD = Math.round(d / 2.6); const mw = new THREE.MeshStandardMaterial({ map: facade(colsW, floors, base, win), roughness: 0.85 }), md = new THREE.MeshStandardMaterial({ map: facade(colsD, floors, base, win), roughness: 0.85 }); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [md, md, M.roof, M.roof, mw, mw]); add(b, x, h / 2 + 0.16, z); add(box(w + 0.5, 0.5, d + 0.5, new THREE.MeshStandardMaterial({ color: base, roughness: 0.9 })), x, h + 0.4, z); for (let i = 0; i < 3; i++) add(box(1.6, 1, 1.4, M.roof), x - w / 3 + i * w / 3, h + 1.1, z + (i % 2 ? 1.5 : -1.5)); }
building(-21, -17, 24, 12, 17, '#e3d3b4', '#3a4a5e', 5); building(-36, -40, 20, 14, 26, '#cfd6dd', '#33506e', 8);
building(34, -30, 18, 14, 23, '#d9c2a3', '#3b4656', 7); building(-24, 22, 16, 14, 12, '#b9d2d6', '#2d5566', 4); building(-44, 14, 14, 20, 20, '#e6dccb', '#3a4a5e', 6);
// do'konlar qatori (shimoli-sharq)
add(box(26, 5, 9, new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.9 })), 23, 2.66, -14); add(box(26.6, 0.4, 9.6, M.roof), 23, 5.3, -14);
['#e23b2e', '#1f8f6a', '#f2a23b', '#2f7de1'].forEach((c, i) => { const x = 13.5 + i * 6.3; const aw = box(5.4, 0.18, 2, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })); aw.rotation.x = 0.35; add(aw, x, 3.25, -8.7); add(box(4.6, 1, 0.12, new THREE.MeshStandardMaterial({ color: '#fff', emissive: c, emissiveIntensity: 0.35 })), x, 4.3, -9.44); add(box(4.6, 2.3, 0.1, M.glass), x, 1.5, -9.47); });
// park (janubi-sharq)

// daraxtlar, chiroqlar
const leafG = new THREE.IcosahedronGeometry(1, 1);
function tree(x, z, s = 1) { const g = new THREE.Group(); add(new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.4 * s, 8), M.trunk), 0, 1.2 * s, 0, g); const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.28 + rnd() * 0.06, 0.5, 0.3 + rnd() * 0.1), roughness: 1, flatShading: true }); for (const [dx, dy, dz, r] of [[0, 3.3, 0, 1.7], [0.9, 2.7, 0.3, 1.2], [-0.8, 2.9, -0.4, 1.3], [0.1, 4.3, 0.2, 1.1]]) { const l = new THREE.Mesh(leafG, mat); l.scale.setScalar(r * s); add(l, dx * s, dy * s, dz * s, g); } g.position.set(x, 0.16, z); g.rotation.y = rnd() * 6; scene.add(g); }
for (const [sx, sz] of quads) for (let d = 15; d < 70; d += 9) { if (!(sx > 0 && sz < 0 && d < 36)) tree(sx * d, sz * 5.5, 0.8 + rnd() * 0.3); tree(sx * 5.5, sz * (d + 3), 0.8 + rnd() * 0.3); }
for (let i = 0; i < 16; i++) tree(16 + rnd() * 40, 18 + rnd() * 40, 0.9 + rnd() * 0.6);
function lamp(x, z, ry) { const g = new THREE.Group(); add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 7, 8), M.pole), 0, 3.5, 0, g); add(box(1.8, 0.1, 0.12, M.pole), 0.85, 7, 0, g); add(box(0.6, 0.12, 0.3, M.head), 1.6, 6.92, 0, g); g.position.set(x, 0.16, z); g.rotation.y = ry; scene.add(g); }
lamp(6.2, -6.2, Math.PI * 0.75); lamp(-6.2, -6.2, Math.PI * 0.25);
// ---------- mashinalar (protsedura) ----------
const PROF = {
  sedan: { w: 1.78, pts: [[-2.2, 0.36], [-2.2, 0.88], [-1.55, 0.98], [-0.95, 1.44], [0.45, 1.44], [1.15, 0.98], [2.05, 0.84], [2.2, 0.62], [2.2, 0.36]], ws: [4, 5], rw: [3, 2], side: [[-0.88, 1.0], [-0.72, 1.36], [0.38, 1.36], [0.92, 1.0]], wx: [-1.4, 1.42] },
  suv: { w: 1.9, pts: [[-2.25, 0.46], [-2.25, 1.15], [-2.05, 1.72], [0.5, 1.72], [1.25, 1.14], [2.1, 1.02], [2.25, 0.78], [2.25, 0.46]], ws: [3, 4], rw: [2, 1], side: [[-1.95, 1.18], [-1.85, 1.62], [0.42, 1.62], [1.02, 1.18]], wx: [-1.45, 1.45] },
  damas: { w: 1.5, pts: [[-1.75, 0.36], [-1.75, 1.72], [-1.6, 1.9], [0.95, 1.9], [1.55, 1.18], [1.75, 0.92], [1.75, 0.36]], ws: [3, 4], rw: [1, 2], side: [[-1.55, 1.1], [-1.55, 1.72], [0.82, 1.72], [1.3, 1.1]], wx: [-1.15, 1.15] },
};
function car(type, color) {
  const p = PROF[type], g = new THREE.Group(); const bv = 0.1; const sh = new THREE.Shape(); p.pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.2 });
  const geo = new THREE.ExtrudeGeometry(sh, { depth: p.w - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv * 0.8, bevelSegments: 4 }); geo.translate(0, 0, -(p.w - 2 * bv) / 2); add(new THREE.Mesh(geo, paint), 0, 0, 0, g);
  const ss = new THREE.Shape(); p.side.forEach(([x, y], i) => (i ? ss.lineTo(x, y) : ss.moveTo(x, y))); ss.closePath(); const sg = new THREE.ExtrudeGeometry(ss, { depth: p.w + 0.03, bevelEnabled: false }); sg.translate(0, 0, -(p.w + 0.03) / 2); add(new THREE.Mesh(sg, M.glass), 0, 0, 0, g);
  const slab = ([a, b]) => { const A = p.pts[a], B = p.pts[b]; const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); const m = box(L * 0.8, 0.05, p.w * 0.8, M.glass); m.rotation.z = Math.atan2(dy, dx); add(m, (A[0] + B[0]) / 2 + (-dy / L) * -0.02, (A[1] + B[1]) / 2 + (dx / L) * -0.02 + 0.015, 0, g); }; slab(p.ws); slab(p.rw);
  for (const x of p.wx) for (const s of [-1, 1]) { const wgeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20); wgeo.rotateX(Math.PI / 2); add(new THREE.Mesh(wgeo, M.dark), x, 0.34, s * (p.w / 2 - 0.08), g); const hg = new THREE.CylinderGeometry(0.19, 0.19, 0.26, 16); hg.rotateX(Math.PI / 2); add(new THREE.Mesh(hg, M.hub), x, 0.34, s * (p.w / 2 - 0.08), g); }
  const fx = p.pts[p.pts.length - 2][0], rx = p.pts[0][0]; for (const s of [-1, 1]) { add(box(0.08, 0.16, 0.42, M.head), fx + 0.005, 0.72, s * (p.w / 2 - 0.34), g); add(box(0.08, 0.16, 0.4, M.tail), rx - 0.005, 0.86, s * (p.w / 2 - 0.34), g); }
  add(box(0.05, 0.14, 0.52, M.line), fx + 0.01, 0.48, 0, g); add(box(4.2, 0.12, p.w * 0.86, M.dark), 0, 0.3, 0, g); g.scale.setScalar(1.3); scene.add(g); return g;
}

export { THREE, scene, cam, renderer, M, car, building, tree, lamp, add, box, cv, W, H, RW, rnd };
