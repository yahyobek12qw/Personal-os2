// Avtomobil — «SIZ NIMA QILASIZ? · №1»: orqada tez yordam, siz chap qatordasiz (YHQ 25–26-band, MJtK 128-5 (1)).
// Kamera v5 (ssenariy-v3 §6): har gap — yangi kadr; mayoqcha makrosi → orqaga qarash → tepadan → A/B/C → past burchak →
// haydovchi ko'zi → tez yordam ortidan → mayoqcha makrosi → yakuniy kadr. Kit: avto-kit.js (mashinalar); dunyo — shu faylda (to'g'ri ko'cha).
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';
import { THREE, scene, cam, renderer, M, car, building, tree, lamp, W, H } from './avto-kit.js';
import { qolla } from './zona.js';

// kit chorrahasini yashiramiz — bu videoda to'g'ri ko'cha
scene.children.slice().forEach((o) => { o.visible = false; });
const VT = window.VT, END = window.DUR, [C0, C1] = window.CNT;
const T = VT.map((v) => v.s); // gaplar boshi
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const ramp = (t, a, b) => sm((t - a) / (b - a)), win = (t, a, b, fi = 0.2, fo = 0.2) => cl((t - a) / fi) * cl((b - t) / fo);
const lerp = (a, b, k) => a + (b - a) * k, D2R = Math.PI / 180;
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// ---------------- dunyo: ikki tomonlama 4 qatorli ko'cha, o'rtada beton to'siq ----------------
scene.background = new THREE.Color('#BFD7EA'); scene.fog = new THREE.Fog('#BFD7EA', 70, 190);
const X0 = -80, X1 = 360, LEN = X1 - X0, XM = (X0 + X1) / 2;
const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
const asf = mesh(new THREE.BoxGeometry(LEN, 0.1, 15.2), M.asphalt, XM, -0.05, 0); asf.material.map.repeat.set(LEN / 6, 3);
const beton = new THREE.MeshStandardMaterial({ color: '#C9C6BF', roughness: 0.9 });
mesh(new THREE.BoxGeometry(LEN, 0.8, 0.5), beton, XM, 0.4, 0);
const chiz = (x, z, l, w = 0.15) => mesh(new THREE.BoxGeometry(l, 0.02, w), M.line, x, 0.012, z);
for (let x = X0; x < X1; x += 9) { chiz(x, 3.75, 4.5); chiz(x, -3.75, 4.5); }
chiz(XM, 7.3, LEN); chiz(XM, -7.3, LEN); chiz(XM, 0.55, LEN, 0.12); chiz(XM, -0.55, LEN, 0.12);
const trot = new THREE.MeshStandardMaterial({ color: '#D8D0C2', roughness: 0.92 }), maysa = new THREE.MeshStandardMaterial({ color: '#7FB24F', roughness: 1 });
for (const s of [1, -1]) {
  mesh(new THREE.BoxGeometry(LEN, 0.18, 3.6), trot, XM, 0.09, s * 9.4);
  mesh(new THREE.BoxGeometry(LEN, 0.1, 30), maysa, XM, 0.05, s * 26.2);
  for (let x = X0 + 6; x < X1; x += 13) { const t = tree(x, s * 12.2, 0.9 + ((x * 7) % 5) / 12); }
  for (let x = X0 + 10; x < X1; x += 32) lamp(x, s * 8.2, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  for (let x = X0; x < X1; x += 26) { const h = 9 + ((x * 13) % 17); building(x, s * (26 + ((x * 3) % 6)), 18, 12, h, ['#e3d3b4', '#cfd6dd', '#d9c2a3', '#b9d2d6', '#e6dccb'][Math.abs(x / 26 | 0) % 5], '#3a4a5e', Math.max(3, Math.round(h / 3.3))); }
}

// ---------------- mashinalar ----------------
const flow = new THREE.Group(); scene.add(flow); const V = 5; // oqim tezligi, m/s
const add2 = (o, x, z) => { scene.remove(o); flow.add(o); o.position.set(x, 0.02, z); return o; };
const ZL = 1.9, ZR = 5.6;
const siz = add2(car('sedan', '#E0352B'), 0, ZL);
const tez = add2(car('damas', '#F7F7F5'), -20, ZL);
// tez yordam bezagi: qizil chiziq, «103», mayoqchalar
const TM = { qizil: new THREE.MeshStandardMaterial({ color: '#D7261E', roughness: 0.5 }), kok: new THREE.MeshStandardMaterial({ color: '#1E5BFF', emissive: '#2A6BFF', emissiveIntensity: 0 }), qiz: new THREE.MeshStandardMaterial({ color: '#E01515', emissive: '#FF2A1A', emissiveIntensity: 0 }) };
const tadd = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; tez.add(o); return o; };
for (const s of [1, -1]) tadd(new THREE.BoxGeometry(3.3, 0.22, 0.02), TM.qizil, -0.1, 0.95, s * 0.76);
const yoz = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#D7261E'; g.font = '900 96px Inter'; g.textAlign = 'center'; g.fillText('103', 256, 100); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); })();
for (const s of [1, -1]) { const p = tadd(new THREE.PlaneGeometry(1.2, 0.3), yoz, -0.6, 1.3, s * 0.765); p.rotation.y = s > 0 ? 0 : Math.PI; }
tadd(new THREE.BoxGeometry(0.34, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: '#222', roughness: 0.5 }), 0.75, 1.93, 0);
const mayoq = [[TM.kok, -0.36], [TM.qiz, 0], [TM.kok, 0.36]].map(([m, z]) => tadd(new THREE.BoxGeometry(0.3, 0.14, 0.3), m, 0.75, 2.03, z));
const ong = [[-17, 'suv', '#3b3f46'], [-9.5, 'sedan', '#d9dde2'], [-1.0, 'sedan', '#f3f4f6'], [11, 'suv', '#9aa3ad'], [18.5, 'sedan', '#2f7de1'], [26, 'damas', '#f3f4f6']].map(([x, t, c]) => ({ x0: x, o: add2(car(t, c), x, ZR) }));
const old = [[34, 'sedan', '#f3f4f6'], [42, 'suv', '#2f5d3a'], [-24.5, 'sedan', '#d9dde2']].map(([x, t, c]) => ({ x0: x, o: add2(car(t, c), x, ZR) }));
const qarshi = [0, 1, 2, 3, 4, 5].map((i) => { const o = car(['sedan', 'suv', 'damas'][i % 3], ['#f3f4f6', '#3b3f46', '#d9dde2'][i % 3]); o.rotation.y = Math.PI; return { o, x0: 90 + i * 34, z: i % 2 ? -ZL - 0.1 : -ZR }; });

// ---------------- strelkalar (A/B/C) ----------------
function lenta(pts, w, color) { // egri strelka: o'q bo'ylab lenta + uchi
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); const N = 40, P = c.getSpacedPoints(N); const pos = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = P[i], b = P[Math.min(N, i + 1)], p0 = P[Math.max(0, i - 1)]; const d = new THREE.Vector3().subVectors(i < N ? b : a, i < N ? a : p0).normalize(); const n = new THREE.Vector3(-d.z, 0, d.x); const ww = i > N - 8 ? w * 2.2 * (N - i) / 8 : w; pos.push(a.x + n.x * ww, 0, a.z + n.z * ww, a.x - n.x * ww, 0, a.z - n.z * ww); if (i < N) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.position.y = 0.05; flow.add(m); return m;
}
const arA = (() => { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#E53935', transparent: true, opacity: 0, depthWrite: false }); for (const r of [Math.PI / 4, -Math.PI / 4]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), m); b.rotation.x = -Math.PI / 2; b.rotation.z = r; g.add(b); } g.position.set(4.6, 0.06, ZL); flow.add(g); g.userData.m = m; return g; })();
const arB = lenta([[3.4, ZL], [9, ZL], [16, ZL]], 0.42, '#FFC400'), arC = lenta([[2.6, ZL + 0.4], [4.2, 3.4], [5.6, ZR - 0.6], [7.4, ZR]], 0.42, '#22C55E');

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#fff1dc', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 5, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun); scene.add(sun.target);
scene.add(new THREE.HemisphereLight('#fff6e6', '#c2b594', 0.9));
renderer.shadowMap.type = THREE.PCFShadowMap; cam.near = 0.1; cam.far = 400; cam.updateProjectionMatrix();

// ---------------- harakat ----------------
const tJ = T[7]; // «Javob, Se»
function holat(t) {
  flow.position.x = V * t;
  const k = eio((t - tJ - 0.15) / 1.7);
  siz.position.set(lerp(0, 5.0, k), 0.02, lerp(ZL, ZR, k)); siz.rotation.y = -Math.sin(Math.PI * k) * 0.24;
  ong[2].o.position.x = ong[2].x0 - eo((t - tJ) / 1.6) * 1.2; // yondagi mashina ozgina sekinlaydi
  const app = lerp(-20, -11, eo(t / T[6])), pas = Math.pow(cl((t - tJ - 1.1) / 9.5), 1.6);
  tez.position.set(app + pas * 95, 0.02, ZL);

  qarshi.forEach((c) => { c.o.position.set(c.x0 - t * 13, 0.02, c.z); });
  const f = (Math.floor(t * 8) % 2); mayoq[0].material.emissiveIntensity = f ? 5 : 0.2; mayoq[1].material.emissiveIntensity = f ? 0.2 : 5;
  arA.userData.m.opacity = 0.9 * win(t, T[4] + 0.1, tJ, 0.25, 0.3) * (1 - 0.7 * ramp(t, T[5], T[5] + 0.3));
  arB.material.opacity = 0.9 * win(t, T[5] + 0.1, tJ, 0.25, 0.3) * (1 - 0.7 * ramp(t, T[6], T[6] + 0.3));
  arC.material.opacity = 0.9 * win(t, T[6] + 0.1, tJ + 2.2, 0.25, 0.4);
  scene.updateMatrixWorld(true);
}
const wp = (o, x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld);
const sph = (tg, d, az, el) => new THREE.Vector3(tg.x + Math.sin(az * D2R) * Math.cos(el * D2R) * d, tg.y + Math.sin(el * D2R) * d, tg.z + Math.cos(az * D2R) * Math.cos(el * D2R) * d);
const sp = (o, ox, oy, oz) => new THREE.Vector3(o.position.x + flow.position.x + ox, oy, o.position.z + oz);
// kadrlar: [boshlanish, (t,u)=>{p,q}] — u: kadr ichidagi soniya
const SHOT = [
  [0, (t, u) => { const a = sp(tez, 0, 0, 0); return { p: new THREE.Vector3(a.x - 0.35 + u * 0.35, 2.95, a.z + 0.32), q: sp(siz, 0, 0.35, 0), dy: 150 }; }],   // mayoqcha makro → oldinda siz
  [T[1], (t, u) => { const s = sp(siz, 0, 0, 0); return { p: new THREE.Vector3(s.x - 1.6, 2.55 + u * 0.05, s.z - 0.35), q: sp(tez, 0, 1.3, 0), dy: 160 }; }], // haydovchi orqaga qaraydi
  [T[2], (t, u) => { const q = sp(siz, -4, 0, 1.9); return { p: sph(q, 30 - u * 1.2, -78, 64), q, dy: 160 }; }],                                          // tepadan
  [T[3], (t, u) => { const q = sp(siz, 4, 0, 2.6); return { p: sph(q, 22 - u * 0.3, -104 + u * 1.2, 31), q, dy: 150 }; }],                                // A/B/C — 3/4 yuqoridan
  [C0, (t, u) => { const q = sp(siz, 4.5, 0, 2.8); return { p: sph(q, 19 - u * 0.9, -96 + u * 3, 28), q, dy: 150 }; }],                                // sanoq — itarib kirish
  [tJ, (t, u) => { const q = sp(siz, 1.5, 0.9, 0); return { p: sph(q, 11.5 - u * 0.6, 42 - u * 4, 6), q, dy: 150 }; }],                                  // javob — past burchak
  [T[8], (t, u) => { const s = sp(siz, 0, 0, 0); return { p: new THREE.Vector3(s.x + 14 + u * 1.2, 5.0, -1.7), q: sp(tez, 1.0, 1.0, 0).lerp(sp(siz, 0, 1.0, 0), 0.3), dy: 170 }; }],   // haydovchi ko'zi: o'tib ketayotgan tez yordam
  [T[9], (t, u) => { const q = sp(tez, 0, 1.1, 0); return { p: sph(q, 11 + u * 0.5, -112, 9), q, dy: 160 }; }],                                          // tez yordam ortidan
  [T[10], (t, u) => { const q = sp(tez, 0.98, 2.62, 0); return { p: sph(q, 2.6 - u * 0.1, 30 + u * 8, 24), q, dy: 130 }; }],                             // mayoqcha makro
  [T[11], (t, u) => { const q = sp(siz, 0.5, 0.9, 0); return { p: sph(q, 12.5 + u * 0.6, 62 + u * 2, 8), q, dy: 170 }; }],                             // yakuniy kadr
];
function kamera(t) {
  let i = 0; while (i < SHOT.length - 1 && t >= SHOT[i + 1][0]) i++;
  const B = SHOT[i][1](t, t - SHOT[i][0]); const w = i === 0 ? 1 : ramp(t, SHOT[i][0], SHOT[i][0] + 0.42);
  let p = B.p, q = B.q, dy = B.dy;
  if (w < 1) { const A = SHOT[i - 1][1](t, t - SHOT[i - 1][0]); p = A.p.clone().lerp(B.p, w); q = A.q.clone().lerp(B.q, w); dy = lerp(A.dy, B.dy, w); }
  cam.position.copy(p); cam.lookAt(q); cam.updateMatrixWorld(); qolla(cam, W, H, { s: 1, dx: 0, dy });
  const c = sp(siz, 0, 0, 0); sun.position.set(c.x + 30, 60, c.z + 36); sun.target.position.set(c.x, 0, c.z); sun.target.updateMatrixWorld();
}

// ---------------- matn qatlami ----------------
const ov = document.getElementById('ov'); const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
const chip = el('chip', 'SIZ NIMA QILASIZ? · №1');
const HD = [[0, T[3], 'Orqada — <b>tez yordam</b>'], [T[3], tJ, 'Siz <b>nima qilasiz?</b>'], [tJ, T[8], 'Javob — <b class="g">C</b>'], [T[10], T[11], 'Imtiyoz — faqat<br><b>ikkalasi birga</b>'], [T[11], END + 1, 'Siz shunday <b>holatda</b><br>qolganmisiz?']]
  .map(([a, b, h]) => ({ a, b, e: el('h1', h.split('<br>').map((x) => `<span>${x}</span>`).join('')) }));
const opts = [['A', 'Joyimda qolaman', T[4]], ['B', 'Tezlashaman', T[5]], ['C', 'O‘ngga siqilib, yo‘l beraman', T[6]]].map(([l, m, a], j) => { const e = el('opt', `<i>${l}</i><span>${m}</span>`); e.style.top = 512 + j * 82 + 'px'; return { l, a, e }; });
const cnt = el('cnt', '<svg width="150" height="150"><circle cx="75" cy="75" r="62" fill="rgba(12,14,18,.86)" stroke="rgba(255,255,255,.25)" stroke-width="10"/><circle id="arc" cx="75" cy="75" r="62" fill="none" stroke="#FFC400" stroke-width="10" stroke-linecap="round" stroke-dasharray="390" transform="rotate(-90 75 75)"/></svg><b></b>');
const card1 = el('card', '<small>YHQ · 26-BAND</small>Mayoqcha va sirena yoqilgan mashinaga — <b>yo‘l berish shart</b>.');
const card2 = el('card r', '<small>MJtK · 128-5 (1)</small><b>2 200 000 so‘m</b> jarima + 0,5 ball<em>5 BHM · 2026-yil noyabr holatiga</em>');
const pills = el('pills', '<i>MAYOQCHA ✓</i><u>+</u><i>SIRENA ✓</i><u>=</u><i class="g">IMTIYOZ</i>');
const bSiz = el('bdg', 'SIZ'), bTez = el('tag2', 'TEZ YORDAM'), foot = el('foot', 'Yuridik maslahat emas · Manba: lex.uz (YHQ 172-son, MJtK) · 2026-yil noyabr');
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, z: v3.z }; };

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; r(t); })); scene.environment = env; scene.environmentIntensity = 1.0;
  const PR = +(new URLSearchParams(location.search).get('pr') || 0.72); renderer.setPixelRatio(PR); renderer.setSize(W, H);
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 1.6, distanceFalloff: 1, intensity: 2.0, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#2b2620'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.55, luminanceThreshold: 0.85, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.14 }), new BrightnessContrastEffect({ contrast: 0.08 }), new VignetteEffect({ darkness: 0.34, offset: 0.34 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['900 40px "Inter Tight"', '700 30px Inter', '800 30px Inter', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HD.forEach((h) => { h.e.style.opacity = 1; let fs = 112; const sp2 = [...h.e.querySelectorAll('span')]; while (fs > 64 && Math.max(...sp2.map((x) => x.scrollWidth)) > 960) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
function setT(t) {
  holat(t); kamera(t); composer.render();
  chip.style.opacity = cl(t / 0.2);
  HD.forEach((h, k) => { const o = k === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - h.a - j * 0.1) / 0.35)) * (k === 0 ? 0 : 40)}px)`; }); });
  opts.forEach((o) => { const v = win(t, o.a, T[8], 0.2, 0.2); o.e.style.opacity = v * (t > tJ && o.l !== 'C' ? 0.45 : 1); o.e.style.transform = `translateX(${(1 - eo((t - o.a) / 0.3)) * -60}px)`; o.e.className = 'opt' + (t > tJ + 0.1 ? (o.l === 'C' ? ' g' : ' x') : ''); });
  const cv = win(t, C0 - 0.1, C1 + 0.1, 0.15, 0.15); cnt.style.opacity = cv;
  if (cv > 0) { const r = cl((t - C0) / (C1 - C0)); cnt.querySelector('#arc').setAttribute('stroke-dashoffset', String(390 * r)); cnt.querySelector('b').textContent = String(Math.max(1, Math.ceil(2 * (1 - r) + 0.001))); }
  card1.style.opacity = win(t, T[8], T[9], 0.2, 0.15); card2.style.opacity = win(t, T[9], T[10], 0.2, 0.15);
  [card1, card2].forEach((c, j) => { const a = j ? T[9] : T[8]; c.style.transform = `translateY(${(1 - eo((t - a) / 0.35)) * 30}px)`; });
  pills.style.opacity = win(t, T[10] + 0.6, T[11], 0.25, 0.15);
  const ps = P(sp(siz, 0, 3.3, 0)); const bs = (win(t, 0.6, T[8], 0.25, 0.2) + win(t, T[11] + 0.3, END + 1, 0.25, 0.2)) * (ps.z < 1 && ps.y > 700 && ps.y < 1420 && ps.x > 80 && ps.x < 1000 ? 1 : 0);
  bSiz.style.opacity = bs; bSiz.style.left = ps.x + 'px'; bSiz.style.top = ps.y + 'px';
  const pt = P(sp(tez, 0, 3.2, 0)); const bt = win(t, T[1] + 0.2, T[3], 0.25, 0.2) * (pt.z < 1 && pt.y > 700 && pt.y < 1420 && pt.x > 120 && pt.x < 960 ? 1 : 0);
  bTez.style.opacity = bt; bTez.style.left = pt.x + 'px'; bTez.style.top = pt.y + 'px';
  foot.style.opacity = win(t, T[11] + 0.3, END + 1, 0.3);
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
