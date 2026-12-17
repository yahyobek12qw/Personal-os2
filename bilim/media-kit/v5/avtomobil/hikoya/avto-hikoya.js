// NAMUNA v6 «HAYOTIY HIKOYA» (egasi 2026-12-13): «Ulguraman» — sizni quvib o'tishyapti, qarshidan mashina (YHQ 84-band). Namuna 48 s; YANGI VIDEO 30–40 s (2026-12-14 natija) — VT va SUB ni qisqartir.
// Brendbuk: bilim/loyihalar/avtomobil/brendbuk.md boshidagi «HAYOTIY HIKOYA» bloki. Quiz-qolip (A/B/C, sanoq, «PRAVA SAVOLI №») YO'Q.
// Yangi video = shu faylning nusxasi; o'zgaradigan bloklar: VT (vaqtlar), SUB (subtitr), «HARAKAT» (tezliklar, tarmoq x — «agar…», c — to'g'ri),
//   SH (kadrlar), ZONA (qizil/yashil), CARS (qaysi GLB, rang). Dunyo, osmon, loadCar, avariya effekti, orqaga o'rash — o'zgarmaydi.
// Video vaqti v → sahna vaqti s (simT): sekinlashuv (qaror lahzasi), «agar…» tarmog'i, orqaga o'rash, to'g'ri tarmoq — vMap() da.
// Kamera: 6–7 kadr, har biri ≥ 4 s, «siz» mashinasi orqasidan-tepadan (6–9 m baland, 11–14 m orqada); kadrlar orasida toza kesish + 0,3 s zoom-zarba (oq chaqnash YO'Q).
// 0-kadrdanoq harakat: mashinalar 0 s da yurib turadi. Matn: subtitr ≥ 64 px, pastki 480 px va yuqori 288 px bo'sh.
// Tekshiruv: node render5.js avto-hikoya.html kadr tekshir → «TOQNASHUV 0» (ataylab avariya — KUTILGAN oraliq hisobga olinmaydi).
// Osmon: three Sky.js (yuklab olinmaydi); yorug'lik: @pmndrs/assets HDRI (CC0, Poly Haven). Mashinalar: v4/models/*.glb (CC BY 4.0 — caption'da kredit).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, END = 48.0, PR = +(Q.get('pr') || 0.75);
// ---------- VT: video vaqtlari (ovoz kelgach — ovoz-rejissyor.py belgilaridan) ----------
const VT = { hook: 0, stake: 2.7, xavf: 6.3, qaror: 12.0, agar: 18.0, zarba: 21.6, orqa: 25.2, togri: 27.6, qoida: 38.2, cta: 41.2 };
const SLOW = 0.4;                    // qaror lahzasida sahna sekinlashadi
const S_QAROR = VT.qaror + (VT.agar - VT.qaror) * SLOW; // 14.4 — tarmoqlanish nuqtasi (sahna vaqti)
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); };
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
let seed = 11; const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// v → { s, br, orqa }  br: 'a' umumiy, 'x' agar (xato), 'c' to'g'ri
const S_X_END = S_QAROR + (VT.orqa - VT.agar);
function vMap(v) {
  if (v < VT.qaror) return { s: v, br: 'a' };
  if (v < VT.agar) return { s: VT.qaror + (v - VT.qaror) * SLOW, br: 'a' };
  if (v < VT.orqa) return { s: S_QAROR + (v - VT.agar), br: 'x' };
  if (v < VT.togri) { const u = sm((v - VT.orqa) / (VT.togri - VT.orqa)); return { s: S_X_END - (S_X_END - S_QAROR) * u, br: 'x', orqa: u }; }
  return { s: S_QAROR + (v - VT.togri), br: 'c' };
}

// ---------- renderer, sahna ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const HAZE = new THREE.Color('#c9d6e0'); scene.fog = new THREE.Fog(HAZE, 120, 620);
const cam = new THREE.PerspectiveCamera(44, W / H, 0.1, 2500);
// osmon (fizik, yuklab olinmaydi) — quyosh 32° balandda, kunduzgi yorug'
const sky = new Sky(); sky.scale.setScalar(4000); scene.add(sky);
const SUN_DIR = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 32), THREE.MathUtils.degToRad(150));
Object.assign(sky.material.uniforms, {}); sky.material.uniforms.turbidity.value = 6; sky.material.uniforms.rayleigh.value = 1.4; sky.material.uniforms.mieCoefficient.value = 0.004; sky.material.uniforms.mieDirectionalG.value = 0.8; sky.material.uniforms.sunPosition.value.copy(SUN_DIR);
scene.add(new THREE.HemisphereLight('#e8f0f8', '#7d7a5c', 0.55));
const sun = new THREE.DirectionalLight('#fff0d8', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target); const SUN_OFF = SUN_DIR.clone().multiplyScalar(110);

// ---------- teksturalar ----------
function ctex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const speck = (g, w, h, n, cols, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; const r = r0 + rnd() * (r1 - r0); g.fillRect(rnd() * w, rnd() * h, r, r); } };
const ROAD_L = 1600, ROAD_Z = -560, RW = 7.6, LANE = 1.9;
const asph = ctex(512, 512, (g, w, h) => { g.fillStyle = '#55585c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '35,37,40' : '105,108,112'},${0.05 + rnd() * 0.07})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 90, 20 + rnd() * 70, rnd() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(30,30,32,.18)'; g.fillRect(w * 0.18, 0, w * 0.1, h); g.fillRect(w * 0.72, 0, w * 0.1, h); speck(g, w, h, 9000, ['#46494d', '#64676b', '#707377', '#3d4044'], 1, 2.4); }, 1, ROAD_L / 9);
const field = ctex(512, 512, (g, w, h) => { g.fillStyle = '#8a8f4e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = rnd() < 0.5 ? '#6f7c3c' : '#7d8a45'; g.fillRect(x, 0, 9, h); } speck(g, w, h, 6000, ['#9aa25c', '#6a7438', '#a7a067', '#c8c1a0'], 1, 3); }, 40, 120);
const dirt = ctex(256, 256, (g, w, h) => { g.fillStyle = '#a89878'; g.fillRect(0, 0, w, h); speck(g, w, h, 4000, ['#9a8a6a', '#b8a888', '#8d7f62', '#c4b597'], 1, 3); }, 2, ROAD_L / 4);

// ---------- dunyo: to'g'ri ikki tasmali trassa, dala, daraxtlar, ustunlar, uzoqda adirlar ----------
const flat = (w, l, mat, x, y, z) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
flat(2400, 2400, new THREE.MeshStandardMaterial({ map: field, roughness: 1 }), 0, -0.04, ROAD_Z);
flat(RW, ROAD_L, new THREE.MeshStandardMaterial({ map: asph, roughness: 0.9 }), 0, 0, ROAD_Z);
for (const s of [-1, 1]) flat(2.4, ROAD_L, new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 }), s * (RW / 2 + 1.2), -0.02, ROAD_Z);
const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const white = lineMat('#eeeeea');
for (const s of [-1, 1]) flat(0.15, ROAD_L, white, s * (RW / 2 - 0.25), 0.012, ROAD_Z);
{ const g = new THREE.PlaneGeometry(0.14, 3); g.rotateX(-Math.PI / 2); const n = Math.floor(ROAD_L / 9); const im = new THREE.InstancedMesh(g, white, n); const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(0, 0.013, ROAD_Z + ROAD_L / 2 - 2 - i * 9); im.setMatrixAt(i, m4); } scene.add(im); }
{ // daraxtlar (terak qatorlari + tol), elektr ustunlari, adirlar
  const trunkG = new THREE.CylinderGeometry(0.12, 0.2, 3, 6); trunkG.translate(0, 1.5, 0);
  const crownG = new THREE.IcosahedronGeometry(1.5, 1); crownG.scale(0.8, 2.6, 0.8); crownG.translate(0, 5.6, 0);
  const pts = []; for (let z = 140; z > -1340; z -= 7) for (const s of [-1, 1]) if (rnd() > 0.2) pts.push([s * (9.5 + rnd() * 1.5), z + rnd() * 3, 0.85 + rnd() * 0.45]);
  for (let i = 0; i < 160; i++) pts.push([(rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 260), 120 - rnd() * 1460, 1 + rnd() * 0.8]);
  const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#6b5a46', roughness: 1 }), pts.length);
  const cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), cols = ['#4f7a35', '#5d8a3c', '#6b9443', '#46702f', '#7f9e4a', '#8a9a46'];
  pts.forEach(([x, z, s], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6); sc.set(s, s * (0.9 + rnd() * 0.3), s); m4.compose(new THREE.Vector3(x, 0, z), q, sc); tr.setMatrixAt(i, m4); cr.setMatrixAt(i, m4); cr.setColorAt(i, new THREE.Color(cols[(rnd() * cols.length) | 0])); });
  tr.castShadow = cr.castShadow = true; scene.add(tr, cr);
  const poleM = new THREE.MeshStandardMaterial({ color: '#8b8478', roughness: 0.9 }), wireM = new THREE.LineBasicMaterial({ color: '#2a2a2a' });
  const wp = []; for (let z = 130; z > -1340; z -= 45) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 9, 6), poleM); p.position.set(-13, 4.5, z); p.castShadow = true; const a = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), poleM); a.position.set(-13, 8.6, z); scene.add(p, a); wp.push(z); }
  for (const dx of [-0.9, 0.9]) { const g = new THREE.BufferGeometry().setFromPoints(wp.flatMap((z, i) => i ? [new THREE.Vector3(-13 + dx, 8.65, wp[i - 1]), new THREE.Vector3(-13 + dx, 8.2, (z + wp[i - 1]) / 2), new THREE.Vector3(-13 + dx, 8.2, (z + wp[i - 1]) / 2), new THREE.Vector3(-13 + dx, 8.65, z)] : [])); scene.add(new THREE.LineSegments(g, wireM)); }
  const hillM = new THREE.MeshStandardMaterial({ color: '#8f9a7a', roughness: 1, flatShading: true });
  for (let i = 0; i < 14; i++) { const g = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2); const h = new THREE.Mesh(g, hillM); const s = 90 + rnd() * 140; h.scale.set(s * 1.6, 25 + rnd() * 55, s); h.position.set((rnd() - 0.5) * 1500, -2, -1250 - rnd() * 500); scene.add(h); }
}

// ---------- mashinalar (GLB) ----------
const SPEC = {
  nexia: { len: 4.48, front: 1, paint: '#b8141a', names: ['carpaint'] },
  cobalt: { len: 4.48, front: -1, paint: '#f1f3f5', names: ['primary'] },
  onix: { len: 4.47, front: -1, paint: '#8e99a6', names: ['primary'] },
  malibu: { len: 4.86, rot: Math.PI / 2, paint: '#17171a', names: ['carpaint'] },
  spark: { len: 3.64, front: 1, paint: '#f2c230', names: ['Chevrolet_Beat_2010_carpaint'] },
  politsiya: { len: 5.16, rot: Math.PI / 2, paint: '#eceef0', names: [] }, // faqat politsiya/YPX vaziyatida
  tezyordam: { len: 5.4, front: -1, paint: '#f4f6f8', names: ['paintWhite'] }, // Kenney Car Kit (CC0), low-poly: o'rta/uzoq plan; tez yordam vaziyatida FAQAT shu
  yongin: { len: 6.2, front: 1, paint: '#c8191d', names: ['paintRed'] }, // o't o'chirish, Kenney Car Kit (CC0)
};
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
async function loadCar(name, paint) {
  const S = SPEC[name]; const g = await loader.loadAsync('models/' + name + '.glb'); const m = g.scene;
  const drop = []; m.traverse((o) => { if (o.isLight || o.isCamera) drop.push(o); if (o.isMesh && /gravel|shadow|ground/i.test(o.material?.name || '')) drop.push(o); }); drop.forEach((o) => o.parent.remove(o));
  const P = paint || S.paint;
  m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((mt) => { if (S.names.includes(mt.name)) { mt.color.set(P); mt.metalness = 0.5; mt.roughness = 0.28; if ('clearcoat' in mt) { mt.clearcoat = 1; mt.clearcoatRoughness = 0.06; } }
      else if (mt.color && mt.color.r > 0.85 && mt.color.g > 0.55 && mt.color.b < 0.35 && !/glass|light|lamp/i.test(mt.name)) mt.color.set(P); }); });
  m.rotation.y = S.rot ?? (S.front > 0 ? Math.PI : 0); m.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(m); const sz = b.getSize(new THREE.Vector3()); m.scale.setScalar(S.len / sz.z); m.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(m); const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b.min.y, -c.z);
  const o = new THREE.Group(); o.add(m); scene.add(o); const s2 = b.getSize(new THREE.Vector3());
  o.userData = { len: S.len, wid: Math.min(s2.x, 2.1), hgt: s2.y, nom: name };
  // stop-chiroqlar (orqa = +Z): tormoz paytida yonadi
  const bl = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: 0 }); o.userData.stop = bl;
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.12), bl); p.position.set(sx * Math.min(0.66, s2.x / 2 - 0.12), s2.y * 0.62, S.len / 2 + 0.03); o.add(p); }
  // yumshoq soya dog'i (asfaltga yopishadi)
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(s2.x * 1.15, S.len * 1.08), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.32, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; o.add(sh);
  return o;
}

// ---------- HARAKAT (sahna vaqti s, tarmoq br) ----------
// siz — oq Cobalt (o'ng tasma), u — qora Malibu (orqadan quvib o'tadi), qarshi — qizil Nexia.
const VS = 16, VM = 16.8, VN = 16;                 // m/s — u sekin quvib o'tyapti (asosiy xavf shu)
function numInt(f, a, b, n = 160) { if (b <= a) return 0; const h = (b - a) / n; let r = 0; for (let i = 0; i < n; i++) r += f(a + (i + 0.5) * h); return r * h; }
const ramp = (s, a, b, v0, v1) => v0 + (v1 - v0) * sm((s - a) / (b - a));
// tezliklar: c — siz gazdan oyoq olasiz (14,6–16,6 → 11 m/s), u o'tib olgach yana 16; x — siz gaz bosasiz (→ 19,5), u ham tormoz bosadi
const vS = (s, br) => br === 'c' ? (s < 18.6 ? ramp(s, 14.6, 16.6, VS, 11) : ramp(s, 18.6, 21.5, 11, VS)) : br === 'x' ? ramp(s, 14.6, 16.0, VS, 19.5) : VS;
const vM = (s, br) => br === 'x' ? ramp(s, 16.0, 17.4, VM, 13.5) : VM;
const zS = (s, br) => -numInt((x) => vS(x, br), 0, s);
const zM0 = 10; // u boshlanishda sizdan 10 m orqada
const zM = (s, br) => zM0 - numInt((x) => vM(x, br), 0, s);
const xM = (s, br) => { const out = sm((s - 2.6) / 2.4); if (br !== 'c') return LANE - 2 * LANE * out; const back = sm((s - 16.0) / 1.4); return LANE - 2 * LANE * out * (1 - back); };
const S_ZARBA = S_QAROR + (VT.zarba - VT.agar);   // «agar…» tarmog'ida to'qnashuv (sahna vaqti)
// qarshi mashina +Z tomonga (bizga) keladi va «agar…» tarmog'ida S_ZARBA da u bilan old-oldga (4,6 m) uchrashadi
const ZZ = { m: null }; const zZarba = () => (ZZ.m ??= zM(S_ZARBA, 'x'));
const zNex = (s) => (zZarba() - 4.6) + VN * (s - S_ZARBA);
const crashU = (s) => eo((s - S_ZARBA) / 1.4);

let cars;
const CRASH = { on: false };
function harakat(s, br) {
  const { siz, u, qarshi } = cars;
  const x = br === 'x' && s > S_ZARBA;
  siz.position.set(LANE, 0, zS(s, br)); siz.rotation.y = 0;
  if (!x) {
    const dx = (xM(s + 0.02, br) - xM(s - 0.02, br)) / 0.04;
    u.position.set(xM(s, br), 0, zM(s, br)); u.rotation.y = Math.asin(cl(-dx / vM(s, br), -0.4, 0.4));
    qarshi.position.set(-LANE, 0, zNex(s)); qarshi.rotation.y = Math.PI;
  } else {
    const k = crashU(s), zc = zZarba();
    u.position.set(-LANE + 0.9 * k, 0, zc - 1.6 * k); u.rotation.y = -0.62 * k;
    qarshi.position.set(-LANE - 1.0 * k, 0, zc - 4.6 + 0.9 * k); qarshi.rotation.y = Math.PI + 0.75 * k;
  }
  // stop-chiroqlar
  siz.userData.stop.opacity = br === 'c' ? win(s, 14.6, 17.6, 0.15, 0.4) : 0;
  u.userData.stop.opacity = br === 'x' ? win(s, 16.0, 30, 0.1, 0.1) : 0;
}
// HARAKAT TEKSHIRUVI: kutilgan to'qnashuv (agar… tarmog'i, s ≥ S_ZARBA − 0,15) hisobga olinmaydi.
function toqnashuv(qadam = 1 / 15, zaxira = 0.25) {
  const list = Object.values(cars), out = [];
  const rect = (o) => { const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), hl = o.userData.len / 2 + zaxira, hw = o.userData.wid / 2 + zaxira; return { x: o.position.x, z: o.position.z, ax: [[s, c], [c, -s]], h: [hl, hw] }; };
  const proj = (r, a) => Math.abs(r.ax[0][0] * a[0] + r.ax[0][1] * a[1]) * r.h[0] + Math.abs(r.ax[1][0] * a[0] + r.ax[1][1] * a[1]) * r.h[1];
  const kesadi = (A, B) => [...A.ax, ...B.ax].every((a) => Math.abs((B.x - A.x) * a[0] + (B.z - A.z) * a[1]) < proj(A, a) + proj(B, a));
  for (let v = 0; v <= END + 1e-6; v += qadam) { const m = vMap(v); if (m.br === 'x' && m.s >= S_ZARBA - 0.15) continue; harakat(m.s, m.br); const R = list.map(rect);
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (kesadi(R[i], R[j])) out.push({ t: +v.toFixed(2), a: list[i].userData.nom, b: list[j].userData.nom }); }
  const juft = {}; out.forEach((x) => { const k = x.a + '×' + x.b; (juft[k] ||= []).push(x.t); });
  return { soni: out.length, juftlar: Object.entries(juft).map(([k, ts]) => `${k}: ${ts[0]}–${ts[ts.length - 1]} s`) };
}

// ---------- ZONA: yo'l ustidagi qizil xavf / yashil to'g'ri joy (perspektivada, yumshoq chetli) ----------
const zoneTex = ctex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.18, 'rgba(255,255,255,1)'); gr.addColorStop(0.82, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.12, 'rgba(0,0,0,0)'); g2.addColorStop(0.88, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g2; g.fillRect(0, 0, w, h); }, 1, 1);
function zone(color) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, map: zoneTex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = 0.03; m.renderOrder = 3; scene.add(m); return m; }
const ZQ = zone('#E53935'), ZY = zone('#22C55E');
function setZone(m, x, z0, z1, w, o) { m.position.set(x, 0.03, (z0 + z1) / 2); m.scale.set(w, 1, Math.abs(z1 - z0)); m.material.opacity = 0.55 * o; m.visible = o > 0.01; }

// ---------- avariya effekti: uchqun, tutun, shisha (qon va jarohat YO'Q) ----------
const FX = new THREE.Group(); scene.add(FX);
const spark = []; { const g = new THREE.BoxGeometry(0.05, 0.05, 0.35); const m = new THREE.MeshBasicMaterial({ color: '#ffd36a' }); for (let i = 0; i < 60; i++) { const p = new THREE.Mesh(g, m); p.userData.v = new THREE.Vector3((rnd() - 0.5) * 9, 2 + rnd() * 6, (rnd() - 0.5) * 9); FX.add(p); spark.push(p); } }
const glass = []; { const g = new THREE.PlaneGeometry(0.09, 0.07); const m = new THREE.MeshStandardMaterial({ color: '#cfe6ee', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.85, side: THREE.DoubleSide }); for (let i = 0; i < 70; i++) { const p = new THREE.Mesh(g, m); p.userData.v = new THREE.Vector3((rnd() - 0.5) * 6, 1 + rnd() * 3.5, (rnd() - 0.5) * 6); p.userData.r = new THREE.Vector3(rnd() * 9, rnd() * 9, rnd() * 9); FX.add(p); glass.push(p); } }
const smokeT = ctex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(235,235,235,.9)'); gr.addColorStop(0.5, 'rgba(200,200,200,.45)'); gr.addColorStop(1, 'rgba(200,200,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 1, 1);
const smoke = []; for (let i = 0; i < 16; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.o = new THREE.Vector3((rnd() - 0.5) * 3, 0.6 + rnd(), (rnd() - 0.5) * 3); sp.userData.d = rnd() * 0.6; FX.add(sp); smoke.push(sp); }
function setFX(s, br) {
  const on = br === 'x' && s >= S_ZARBA; FX.visible = on; if (!on) return;
  const dt = s - S_ZARBA, c = new THREE.Vector3(-LANE, 0.9, zZarba() - 2.3); const G = 9.8;
  spark.forEach((p) => { const v = p.userData.v; p.position.set(c.x + v.x * dt, Math.max(0.05, c.y + v.y * dt - 0.5 * G * dt * dt), c.z + v.z * dt); p.lookAt(p.position.clone().add(v)); p.visible = dt < 0.9; });
  glass.forEach((p) => { const v = p.userData.v; p.position.set(c.x + v.x * Math.min(dt, 0.8), Math.max(0.02, c.y + v.y * dt - 0.5 * G * dt * dt), c.z + v.z * Math.min(dt, 0.8)); p.rotation.set(p.userData.r.x * Math.min(dt, 0.8), p.userData.r.y * dt, 0); });
  smoke.forEach((sp) => { const k = cl((dt - sp.userData.d) / 2.2); sp.position.copy(c).add(sp.userData.o).add(new THREE.Vector3(0, 1.8 * k, 0)); sp.scale.setScalar(1.0 + 3 * k); sp.material.opacity = 0.5 * Math.sin(Math.PI * cl(k * 1.1)); });
}

// ---------- KAMERA: 7 kadr, orqadan-tepadan; kadr ichida sekin harakat ----------
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const P0 = () => cars.siz.position, PU = () => cars.u.position;
const SH = [
  // 1) 0–6: «siz» orqasidan-tepadan (chase), sekin yaqinlashadi; orqada qora Malibu ko'rinadi
  [0, (v, m) => { const p = P0(), k = sm(v / 6); return [v3(p.x + 2.0, 9.5 - 1.2 * k, p.z + 27 - 4 * k), v3(p.x - 0.8, 0.4, p.z - 12), 46]; }],
  // 2) 6–12: past yon kadr — Malibu chiqib kelyapti, yuzi «shoshyapti»
  [VT.xavf - 0.3, (v, m) => { const p = PU(), k = sm((v - 6) / 6); return [v3(p.x - 3.6 + 0.4 * k, 1.5, p.z - 5.5 + 1.5 * k), v3(p.x + 0.8, 0.9, p.z + 2), 42]; }],
  // 3) 12–18: QAROR — baland, keng: qarshidan mashina, qizil zona, yashil joy (sahna sekin)
  [VT.qaror, (v, m) => { const p = P0(), k = sm((v - 12) / 6); return [v3(p.x + 2.6 - 0.8 * k, 18 + 2 * k, p.z + 33 - 2 * k), v3(p.x - 1.6, 0, p.z - 34), 44]; }],
  // 4) 18–25.2: «AGAR…» — orqadan-chapdan, zarba oldidan sekin yaqinlashadi; zarbada silkinish
  [VT.agar, (v, m) => { const p = PU(), k = sm((v - 18) / 5); return [v3(p.x + 3.2, 7.2 - 1.2 * k, p.z + 15 - 4 * k), v3(p.x - 0.6, 0.8, p.z - 9), 44]; }],
  // 5) 25.2–27.6: ORQAGA O'RASH — 3-kadr bilan bir xil keng ko'rinish
  [VT.orqa, (v, m) => { const p = PU(); return [v3(p.x + 5.0, 18, p.z + 30), v3(p.x + 0.6, 0, p.z - 30), 44]; }],
  // 6) 27.6–41.2: TO'G'RI — «siz» orqasidan-tepadan, siz sekinlaysiz, u oldingizga kiradi
  [VT.togri, (v, m) => { const p = P0(), k = sm((v - 27.6) / 13); return [v3(p.x + 1.8 - 0.6 * k, 8.2 - 1.6 * k, p.z + 17 - 3 * k), v3(p.x - 0.6, 0.7, p.z - 14), 46]; }],
  // 7) 41.2–48: yakun — kran tepaga, yo'l uzoqqa ketadi (loop: 1-kadrga qaytadi)
  [VT.cta, (v, m) => { const p = P0(), k = sm((v - 41.2) / 6.8); return [v3(p.x + 1.2, 9 + 14 * k, p.z + 18 + 8 * k), v3(p.x - 0.5, 0.5, p.z - 30 - 20 * k), 46]; }],
];
function camAt(v, m) { let i = 0; while (i + 1 < SH.length && v >= SH[i + 1][0]) i++; const [a, f] = SH[i]; const r = f(v, m); r.push(v - a); r.push(i); return r; }

// ---------- matn qatlami ----------
const ov = document.getElementById('ov');
const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
const shadeT = el('shadeT', ''), shadeB = el('shadeB', ''), scan = el('scan', ''), tint = el('tint', '');
// SUB: [boshi, oxiri, matn] — *so'z* = sariq kalit so'z. Ovoz kelgach vaqtlar ovoz-rejissyor.py dan olinadi.
const SUB = [
  [0.0, 2.6, 'Orqangizdagi qora mashina *«ulguraman»* dedi.'],
  [2.7, 6.2, 'Shoshyapti: kasalxonada *qizi* kutyapti.'],
  [6.3, 11.6, 'U sizni quvib o\'tyapti. Qarshidan esa *mashina* kelyapti.'],
  [12.0, 17.8, 'Bir necha soniya. Siz hozir *nima qilasiz?*'],
  [18.1, 21.4, '*Agar* gazni bossangiz, u orqaga qayta olmaydi…'],
  [23.6, 25.1, 'Ikki mashina. Ikki *oila.*'],
  [27.7, 32.9, 'To\'g\'risi: gazdan oyog\'ingizni oling, *sekinlang.*'],
  [33.1, 38.0, 'Unga joy bering. Bor-yo\'g\'i *3 soniya.*'],
  [38.2, 41.0, 'Quvib o\'tilayotganda *tezlik oshirilmaydi.*'],
  [41.3, 47.6, 'Buni rulga o\'tiradigan *yaqinlaringizga* yuboring.'],
].map(([a, b, txt]) => { const words = txt.split(' ').map((w) => { const k = /\*/.test(w); return { w: w.replace(/\*/g, ''), k }; }); let kk = false; words.forEach((x, i) => { if (txt.split(' ')[i].startsWith('*')) kk = true; x.k = kk || x.k; if (txt.split(' ')[i].endsWith('*') || /\*[.?!…»]*$/.test(txt.split(' ')[i])) kk = false; });
  const e = el('sub', words.map((x) => `<span class="${x.k ? 'k' : ''}">${x.w}</span>`).join(' ')); return { a, b, e, sp: [...e.querySelectorAll('span')] }; });
const tagAgar = el('tag red', 'AGAR…'), tagOrqa = el('tag gry', '⏪ ORTGA'), tagTogri = el('tag grn', '✓ TO‘G‘RISI');
const warn = el('warn', '<svg viewBox="0 0 100 90" width="132" height="119"><path d="M50 4 L96 86 L4 86 Z" fill="#E53935" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><rect x="45" y="30" width="10" height="32" rx="4" fill="#fff"/><circle cx="50" cy="73" r="6" fill="#fff"/></svg>');
const bSiz = el('bdg wht', 'SIZ'), bU = el('bdg blk', 'U SHOSHYAPTI'), bQ = el('bdg red', 'QARSHIDAN');
const src = el('src', 'YHQ, 84-band · lex.uz');
const cta = el('cta', '<svg viewBox="0 0 24 24" width="64" height="64"><path d="M3 11.5 21 3l-6.8 18-3.4-7.4z" fill="#FFC400"/><path d="M10.8 13.6 21 3" stroke="#111" stroke-width="1.6"/></svg><span>Yaqinlaringizga<br>yuboring</span>');
const pv = new THREE.Vector3();
const PJ = (x, y, z) => { pv.set(x, y, z).project(cam); return { x: (pv.x * 0.5 + 0.5) * W, y: (-pv.y * 0.5 + 0.5) * H, ok: pv.z < 1 && pv.z > -1 }; };
const place = (e, p, o, extra = '', ax = '-50%', ay = '-100%') => { const inside = p.ok && p.x > 70 && p.x < W - 70 && p.y > 300 && p.y < H - 500; e.style.opacity = inside ? o : 0; e.style.transform = `translate(${p.x}px,${p.y}px) translate(${ax},${ay}) ${extra}`; };

function setT(v) {
  const m = vMap(v); const s = m.s, br = m.br;
  harakat(s, br); setFX(s, br);
  const { siz, u, qarshi } = cars;
  // zonalar: qaror lahzasida (12–18) va to'g'ri tarmoqda (yashil — siz bo'shatgan joy)
  const zq = win(v, VT.qaror + 0.6, VT.agar + 1.5, 0.5, 0.4), zy = Math.max(win(v, VT.qaror + 1.4, VT.agar, 0.5, 0.3), win(v, VT.togri + 1.0, VT.togri + 7.5, 0.5, 0.6));
  const zu = u.position.z, zq0 = zu - 3, zq1 = Math.max(qarshi.position.z + 3, zu - 70);
  setZone(ZQ, -LANE, zq0, Math.min(zq0 - 6, zq1 < zq0 ? zq1 : zq0 - 40), 3.0, zq * (br === 'x' && s > S_ZARBA ? 0 : 1));
  setZone(ZY, LANE, siz.position.z - 3.2, siz.position.z - 3.2 - (br === 'c' ? 9 + 6 * sm((s - 14.6) / 2.5) : 8), 3.0, zy * (br === 'x' ? 0 : 1));
  // kamera (+ zarba silkinishi, kesishda 0,3 s zoom-zarba)
  let [cp, la, fov, dv, idx] = camAt(v, m);
  const punch = 1 - eo(dv / 0.3); fov -= 4 * punch * (idx ? 1 : 0);
  if (br === 'x' && s > S_ZARBA) { const k = Math.exp(-(s - S_ZARBA) * 3.2) * 0.45; cp = cp.clone().add(v3(Math.sin(v * 63) * k, Math.sin(v * 71 + 1) * k, 0)); }
  cam.position.copy(cp); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(la); cam.updateMatrixWorld();
  sun.target.position.copy(siz.position).setY(0); sun.position.copy(sun.target.position).add(SUN_OFF); sun.target.updateMatrixWorld();
  // rang: «agar…» — sovuqroq; orqaga o'rash — oq-qora + skan chiziqlar
  const sat = br === 'x' ? (m.orqa != null ? 0.1 : 0.55) : 1; renderer.domElement.style.filter = `saturate(${sat}) contrast(${br === 'x' ? 1.08 : 1})`;
  scene.updateMatrixWorld(true); renderer.render(scene, cam);
  // --- matn ---
  shadeT.style.opacity = 0.8; shadeB.style.opacity = 1;
  scan.style.opacity = m.orqa != null ? 0.9 : 0; scan.style.backgroundPositionY = `${(v * 900) % 8}px`;
  tint.style.opacity = br === 'x' && s > S_ZARBA ? 0.28 * Math.exp(-(s - S_ZARBA) * 1.5) + 0.08 : 0;
  SUB.forEach((L) => { const o = win(v, L.a, L.b, 0.12, 0.15); L.e.style.opacity = o; if (o <= 0) return; const n = L.sp.length, per = Math.max(0.12, (L.b - L.a - 0.4) / n);
    L.sp.forEach((sp, i) => { const t0 = L.a + i * per; const k = cl((v - t0) / 0.14); sp.style.opacity = k > 0 ? 1 : 0; sp.style.transform = `translateY(${(1 - eo(k)) * 14}px) scale(${0.9 + 0.1 * back(k)})`; }); });
  const pop = (a) => back((v - a) / 0.3);
  tagAgar.style.opacity = win(v, VT.agar + 0.05, VT.orqa, 0.15, 0.1); tagAgar.style.transform = `scale(${pop(VT.agar)})`;
  tagOrqa.style.opacity = win(v, VT.orqa + 0.05, VT.togri, 0.1, 0.1);
  tagTogri.style.opacity = win(v, VT.togri + 0.1, VT.qoida, 0.15, 0.2); tagTogri.style.transform = `scale(${pop(VT.togri + 0.1)})`;
  place(bSiz, PJ(siz.position.x, siz.userData.hgt + 0.55, siz.position.z), win(v, 0.1, 5.6, 0.12, 0.2), `scale(${pop(0.1)})`);
  place(bU, PJ(u.position.x, u.userData.hgt + 0.55, u.position.z), win(v, VT.xavf, 11.6, 0.2, 0.2), `scale(${pop(VT.xavf)})`);
  place(bQ, PJ(qarshi.position.x, qarshi.userData.hgt + 0.55, qarshi.position.z), win(v, VT.qaror + 0.8, VT.agar - 0.2, 0.2, 0.2), `scale(${pop(VT.qaror + 0.8)})`);
  const zw = (u.position.z + qarshi.position.z) / 2; place(warn, PJ(-LANE, 0.4, zw), Math.max(win(v, VT.qaror + 1.0, VT.agar + 4.6, 0.2, 0.2) * (br === 'x' && s > S_ZARBA ? 0 : 1)), `scale(${0.85 + 0.15 * Math.sin(v * 9)})`, '-50%', '-50%');
  src.style.opacity = win(v, VT.qoida - 0.2, VT.cta + 0.3, 0.2, 0.25);
  cta.style.opacity = win(v, VT.cta + 0.4, END + 1, 0.25); cta.style.transform = `translate(-50%,0) scale(${pop(VT.cta + 0.4)})`;
}

async function main() {
  await Promise.all(['46px Anton', '30px InterX', '30px InterB'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  const env = await new Promise((r) => new EXRLoader().load(hdr, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; r(t); })); scene.environment = env; scene.environmentIntensity = 0.7;
  const [siz, u, qarshi] = await Promise.all([loadCar('cobalt'), loadCar('malibu'), loadCar('nexia')]); cars = { siz, u, qarshi };
  window.setT = setT; window.END = END; window.TOQNASHUV = toqnashuv; setT(0); setT(0); window.READY = true;
}
main().catch((e) => { console.log('ERR ' + e.message + ' ' + e.stack); window.READY = 'error'; });
