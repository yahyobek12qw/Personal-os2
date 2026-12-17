// INGLIZ TILI — «Dialog 3D» (egasi qarori 2026-11-28: real foto o'rniga 3D sahna + 3D qahramonlar).
// Sahna: kafe (peshtaxta, kofe mashinasi, menyu taxtasi, deraza, lampalar) — kodda; qahramonlar — Kenney Mini Characters (CC0,
// 12 ta, 32 animatsiya: idle, walk, sit, interact-right, emote-yes, emote-no, drive …) — assets/kenney/*.glb (ornat.sh yuklaydi).
// Matn qatlami — core.js (o'zgarmaydi): bu modul window.BG / window.BGAT / window.BGREADY ni beradi — «yuz» = gapirayotgan
// qahramon boshining ekrandagi qutisi (pufakchalar boshni yopmaydi). Yangi video: core.js dagi T, matnlar + quyidagi ROL va KAM.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

const W = 1080, H = 1920;
let res; window.BGREADY = new Promise((r) => (res = r));
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
const stage = document.getElementById('stage') || document.body; stage.prepend(renderer.domElement); Object.assign(renderer.domElement.style, { position: 'absolute', left: 0, top: 0 });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#2b1e18');
const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 100);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;

// ---------- materiallar ----------
const cv = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const plank = cv(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8a5a3c', '#94603f', '#7f5236', '#9a6744'][i % 4]; g.fillRect(0, i * 64, w, 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, i * 64, w, 2); g.fillRect(((i * 197) % 400) + 40, i * 64, 2, 64); } }, [3, 3]);
const tile = cv(256, 256, (g, w, h) => { g.fillStyle = '#efe6d6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,80,.22)'; g.lineWidth = 3; for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 32 : 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }, [4, 3]);
const M = {
  floor: mat('#ffffff', { map: plank, roughness: 0.7 }), wall: mat('#ffffff', { map: tile, roughness: 0.9 }), wall2: mat('#2f5d50', { roughness: 0.95 }),
  wood: mat('#6b4330', { roughness: 0.6 }), top: mat('#e9e4dc', { roughness: 0.25, metalness: 0.05 }), steel: mat('#c9ced6', { metalness: 0.9, roughness: 0.25 }),
  black: mat('#1b1c1f', { roughness: 0.4 }), cup: mat('#f6f3ee', { roughness: 0.35 }), green: mat('#3f7d4e', { roughness: 0.9, flatShading: true }), pot: mat('#c96f4a'),
  lamp: new THREE.MeshStandardMaterial({ color: '#ffe2a8', emissive: '#ffcf7a', emissiveIntensity: 2.4 }), win: new THREE.MeshBasicMaterial({ color: '#bfe3ff' }),
};
const add = (m, x, y, z, p = scene) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
const box = (w, h, d, m, r = 0.03) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);

// ---------- xona ----------
add(new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M.floor), 0, 0, 0).rotation.x = -Math.PI / 2;
add(new THREE.Mesh(new THREE.PlaneGeometry(14, 6), M.wall), 0, 3, -4.6);
const sw = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 6), M.wall2), -4.5, 3, 1); sw.rotation.y = Math.PI / 2;
// deraza (yorug' osmon) + rama
add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), M.win), 2.6, 2.3, -4.59); for (const [w, h, x, y] of [[2.8, 0.08, 2.6, 3.19], [2.8, 0.08, 2.6, 1.41], [0.08, 1.8, 1.26, 2.3], [0.08, 1.8, 3.94, 2.3], [0.06, 1.7, 2.6, 2.3]]) add(box(w, h, 0.06, M.wood, 0.01), x, y, -4.56);
// old devor (+z) — mijoz plani foni bo'sh qolmasin: deraza + rama + o'simlik
const fw = add(new THREE.Mesh(new THREE.PlaneGeometry(14, 6), M.wall), 0, 3, 4.8); fw.rotation.y = Math.PI;
const fwin = add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), M.win), -1.0, 2.1, 4.79); fwin.rotation.y = Math.PI;
for (const [w, h, x, y] of [[2.6, 0.08, -1.0, 2.94], [2.6, 0.08, -1.0, 1.26], [0.08, 1.75, -2.26, 2.1], [0.08, 1.75, 0.26, 2.1], [0.06, 1.6, -1.0, 2.1]]) add(box(w, h, 0.06, M.wood, 0.01), x, y, 4.76);
// menyu taxtasi
const menu = cv(512, 384, (g, w, h) => { g.fillStyle = '#1e2421'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a36a'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f3ead8'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('MENU', w / 2, 82); g.font = '34px sans-serif'; g.textAlign = 'left'; [['Coffee', '$3'], ['Latte', '$4'], ['Tea', '$2'], ['Cake', '$5']].forEach(([a, b], i) => { g.fillText(a, 60, 150 + i * 56); g.textAlign = 'right'; g.fillText(b, w - 60, 150 + i * 56); g.textAlign = 'left'; }); });
add(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.28), new THREE.MeshStandardMaterial({ map: menu, roughness: 0.9 })), -1.2, 2.45, -4.58);
// peshtaxta
add(box(4.2, 0.75, 0.9, M.wood, 0.04), 0, 0.375, -0.9); add(box(4.4, 0.07, 1.05, M.top, 0.02), 0, 0.78, -0.88); // past peshtaxta: chibi qahramonning tanasi ko'rinsin
for (let i = 0; i < 7; i++) add(box(0.04, 0.62, 0.02, mat('#5a3826'), 0.005), -1.8 + i * 0.6, 0.38, -0.43);
// kofe mashinasi
const km = new THREE.Group(); add(box(0.7, 0.5, 0.45, M.steel, 0.04), 0, 0.25, 0, km); add(box(0.72, 0.08, 0.47, M.black, 0.02), 0, 0.52, 0, km); for (const x of [-0.16, 0.16]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), M.black), x, 0.12, 0.2, km); km.position.set(-1.35, 0.815, -1.05); scene.add(km);
// stakanlar
const cupG = new THREE.CylinderGeometry(0.06, 0.05, 0.12, 20); for (const [x, z] of [[0.95, -0.95], [1.12, -0.9], [-0.6, -0.8]]) add(new THREE.Mesh(cupG, M.cup), x, 0.875, z);
// o'simliklar va lampalar
for (const [x, z, s] of [[-3.6, -3.9, 1.2], [3.7, -3.8, 1], [-3.0, 4.2, 1.1], [1.4, 4.25, 0.9]]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.18 * s, 0.45 * s, 12), M.pot), x, 0.225 * s, z); for (let i = 0; i < 6; i++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 * s, 0), M.green), x + Math.sin(i * 2.1) * 0.18 * s, 0.6 * s + (i % 3) * 0.22 * s, z + Math.cos(i * 2.1) * 0.18 * s); }
for (const x of [-1.3, 0, 1.3]) { add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 6), M.black), x, 3.4, -0.9); add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true), M.black), x, 2.75, -0.9); add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), M.lamp), x, 2.68, -0.9); const pl = new THREE.PointLight('#ffcf7a', 2.2, 4.5, 1.6); pl.position.set(x, 2.6, -0.9); scene.add(pl); }
// yorug'lik
const sun = new THREE.DirectionalLight('#fff1dc', 2.2); sun.position.set(4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 }); sun.shadow.bias = -0.0005; scene.add(sun);
scene.add(new THREE.HemisphereLight('#fff3e0', '#5a4030', 0.7));

// ---------- qahramonlar (ROL — yangi videoda shu yerda: model, joy, burilish, animatsiya bo'laklari) ----------
// seg: [[boshi, oxiri, 'animatsiya'], …] — window.T vaqtlari bilan; bosh: ekrandagi «yuz» qutisi shu qahramondan olinadi
const T = window.T;
const ROL = {
  barista: { f: 'character-male-a', p: [0.1, 0.3, -1.45], ry: 0, s: 2.4, seg: () => [[0, T.b1, 'idle'], [T.b1, T.c1, 'interact-right'], [T.c1, T.b2, 'idle'], [T.b2, T.uz3, 'emote-yes'], [T.uz3, 99, 'idle']] },
  mijoz: { f: 'character-female-b', p: [0.35, 0, 0.5], ry: Math.PI - 0.12, s: 2.4, seg: () => [[0, T.x, 'idle'], [T.x, T.c2, 'emote-no'], [T.c2, T.ok, 'idle'], [T.ok, T.uz3, 'emote-yes'], [T.uz3, 99, 'idle']] },
};
// KAMERA kalitlari: [vaqt, kim (bosh qutisi), kamera joyi, qaraydigan nuqta] — oraliq silliq (smoothstep). Qahramon ~1,7 m (0,72 × 2,4).
const KAM = () => [
  // yaqin plan: bosh kadrning ~40% balandligida (sarlavha tepada, karta pastda bo'sh), tana peshtaxtadan ko'rinadi
  [0, 'barista', [3.0, 1.78, 2.3], [0.1, 1.35, -1.45]],
  [T.c1 - 0.25, 'barista', [2.8, 1.76, 2.05], [0.1, 1.35, -1.45]],
  [T.c1, 'mijoz', [1.95, 1.7, -3.75], [0.35, 1.15, 0.5]],
  [T.c2 - 0.3, 'mijoz', [1.85, 1.7, -3.6], [0.35, 1.15, 0.5]],
  [T.c2 + 0.4, 'mijoz', [2.05, 1.72, -3.9], [0.35, 1.15, 0.5]],
  [T.b2, 'barista', [3.35, 1.8, 1.95], [0.1, 1.35, -1.45]],
  // yakun (xulosa kartasi ostida): mijozning yaqin plani, sekin yaqinlashuv. Vertikal kadrda ikki kishilik umumiy plan
  // qahramonlarni mayda qilib yuboradi yoki birining ensasi to'sadi — shuning uchun ishlatilmaydi.
  [T.uz3, 'mijoz', [2.3, 1.75, -4.3], [0.35, 1.2, 0.5]],
  [T.dur, 'mijoz', [2.05, 1.72, -3.95], [0.35, 1.2, 0.5]],
];

const loader = new GLTFLoader(); const Q = {};
const yukla = (f) => new Promise((r, j) => loader.load(`/assets/kenney/${f}.glb`, r, undefined, j));
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const v3 = new THREE.Vector3();
function bosh(kim) { // boshning ekrandagi qutisi [x0,y0,x1,y1]
  const q = Q[kim]; if (!q) return { x0: 440, y0: 700, x1: 640, y1: 900 };
  q.o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(q.o); const hgt = bb.max.y - bb.min.y; const c = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y - hgt * 0.24, (bb.min.z + bb.max.z) / 2);
  const p = (dx, dy) => { v3.set(c.x + dx, c.y + dy, c.z).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; };
  const r = hgt * 0.25; const a = p(-r, r), b = p(r, -r * 1.1); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
}
let composer;
function kamera(t) {
  const K = KAM(); let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++;
  const [ta, kim, pa, la] = K[i], [tb, kim2, pb, lb] = K[i + 1];
  // boshqa qahramonga o'tish — KESISH (kamera peshtaxta/qahramon ichidan uchib o'tmaydi); bir qahramon ichida — silliq
  const k = kim2 !== kim ? 0 : sm((t - ta) / Math.max(0.01, Math.min(0.9, tb - ta)));
  const sway = 0.03 * Math.sin(t * 0.9); const p = lerp3(pa, pb, k), l = lerp3(la, lb, k);
  cam.position.set(p[0] + sway, p[1], p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld(true); return kim;
}
function animatsiya(t) {
  for (const [nom, q] of Object.entries(Q)) {
    const seg = ROL[nom].seg(); const s = seg.find((x) => t >= x[0] && t < x[1]) || seg[seg.length - 1];
    for (const a of Object.values(q.act)) a.enabled = false;
    const a = q.act[s[2]] || q.act.idle; a.enabled = true; a.setEffectiveWeight(1); a.play(); q.mx.setTime(Math.max(0, t - s[0]) % Math.max(0.01, a.getClip().duration));
  }
}
window.BGAT = (t) => { const kim = kamera(t); return { yuz: bosh(kim) }; };
window.BG = (t) => { const kim = kamera(t); animatsiya(t); window.YUZ = bosh(kim); scene.updateMatrixWorld(true); composer.render(); };

(async () => {
  for (const [nom, r] of Object.entries(ROL)) {
    const g = await yukla(r.f); const o = g.scene; o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    o.scale.setScalar(r.s); o.position.set(...r.p); o.rotation.y = r.ry; scene.add(o);
    const mx = new THREE.AnimationMixer(o); const act = {}; for (const c of g.animations) act[c.name] = mx.clipAction(c); Q[nom] = { o, mx, act };
  }
  composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W, H); Object.assign(ao.configuration, { aoRadius: 0.6, intensity: 2.2, aoSamples: 8, denoiseSamples: 4, halfRes: true }); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.35, luminanceThreshold: 0.95, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.1 }), new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.45, offset: 0.3 }), new SMAAEffect({ preset: SMAAPreset.HIGH })));
  res();
})().catch((e) => { console.error('ERR', e.message); window.READY = 'error'; });
