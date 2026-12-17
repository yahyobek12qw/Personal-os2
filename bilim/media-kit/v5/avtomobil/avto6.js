// Avtomobil — «SIZ NIMA QILASIZ? · №2»: sizni quvib o'tishyapti — gaz bosasizmi? (YHQ 84-band, MJtK 128-10 (1)). ssenariy-v4 isboti, ~30 s.
// Dunyo: ikki qatorli shahar tashqarisi yo'li (qarshi bo'lak bor). Mini-set: salon (pedallar, spidometr) — «ichini ko'rsat».
// Vaqt: ovoz-rejissyor.py → window.VT (har qatorda belgi): hook, savol, kopchilik, band, savol2, bezori, jarima, prava, sabab, xavf, togri, final.
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';
import { THREE, scene, cam, renderer, M, car, tree, W, H } from './avto-kit.js';
import { qolla } from './zona.js';

scene.children.slice().forEach((o) => { o.visible = false; });
const VT = window.VT, END = window.DUR; const B = {}; VT.forEach((v) => { if (v.belgi) B[v.belgi] = v; });
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const ramp = (t, a, b) => sm((t - a) / (b - a)), win = (t, a, b, fi = 0.2, fo = 0.2) => cl((t - a) / fi) * cl((b - t) / fo);
const lerp = (a, b, k) => a + (b - a) * k, D2R = Math.PI / 180;

// ---------------- dunyo: 2 qatorli yo'l, dala ----------------
scene.background = new THREE.Color('#C6DCEB'); scene.fog = new THREE.Fog('#C6DCEB', 60, 230);
const X0 = -100, X1 = 900, LEN = X1 - X0, XM = (X0 + X1) / 2;
const mesh = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
const asf = mesh(new THREE.BoxGeometry(LEN, 0.1, 8.4), M.asphalt, XM, -0.05, 0); asf.material.map.repeat.set(LEN / 6, 2);
const dala = new THREE.MeshStandardMaterial({ color: '#9DBF5E', roughness: 1 }), yoqa = new THREE.MeshStandardMaterial({ color: '#B9A98A', roughness: 1 });
for (const s of [1, -1]) { mesh(new THREE.BoxGeometry(LEN, 0.06, 1.6), yoqa, XM, 0.0, s * 5.0); mesh(new THREE.BoxGeometry(LEN, 0.05, 80), dala, XM, -0.02, s * 45.8); }
const chiz = (x, z, l, w = 0.15) => mesh(new THREE.BoxGeometry(l, 0.02, w), M.line, x, 0.012, z);
for (let x = X0; x < X1; x += 9) chiz(x, 0, 4.0); chiz(XM, 4.0, LEN); chiz(XM, -4.0, LEN);
for (let x = X0; x < X1; x += 17) { tree(x, 9 + ((x * 7) % 5), 1.0 + ((x * 3) % 4) / 10); if ((x / 17 | 0) % 2) tree(x + 6, -10 - ((x * 5) % 6), 0.9); }
const ustun = new THREE.MeshStandardMaterial({ color: '#8B7A66', roughness: 0.9 });
for (let x = X0; x < X1; x += 40) mesh(new THREE.CylinderGeometry(0.12, 0.15, 8, 8), ustun, x, 4, -7.2);
for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(30 + i * 6, 16, 10), new THREE.MeshStandardMaterial({ color: '#8FA9B8', roughness: 1 }), 120 + i * 140, -18, (i % 2 ? 1 : -1) * (150 + i * 10));

// ---------------- mashinalar ----------------
const flow = new THREE.Group(); scene.add(flow); const V = 18;
const add2 = (o, x, z) => { scene.remove(o); flow.add(o); o.position.set(x, 0.02, z); return o; };
const ZB = 1.9, ZQ = -1.9;
const siz = add2(car('sedan', '#E0352B'), 0, ZB);
const quv = add2(car('suv', '#4A4F57'), -16, ZB);
const fara = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#FFF4D0', emissiveIntensity: 6 });
for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.45), fara); f.position.set(2.27, 0.75, s * 0.62); quv.add(f); }
// yuk mashinasi (qarshi bo'lak)
const yuk = new THREE.Group(); scene.add(yuk);
const ym = { kab: new THREE.MeshStandardMaterial({ color: '#2F6FD6', roughness: 0.5 }), quti: new THREE.MeshStandardMaterial({ color: '#EDEDE8', roughness: 0.8 }) };
const yb = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; yuk.add(o); return o; };
yb(2.2, 2.6, 2.5, ym.kab, -3.4, 1.7, 0); yb(7.2, 3.2, 2.6, ym.quti, 1.6, 2.0, 0); yb(2.0, 0.9, 1.9, M.glass, -4.45, 2.2, 0);
for (const x of [-3.4, 0.5, 3.6]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 18), M.dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, s * 1.15); yuk.add(w); }
for (const s of [-1, 1]) yb(0.08, 0.25, 0.5, fara, -4.55, 1.0, s * 0.85);
yuk.position.set(400, 0, ZQ);

// ---------------- salon mini-seti (pedallar, spidometr) — yo'ldan uzoqda ----------------
const SAL = new THREE.Vector3(300, 0, 300); const salon = new THREE.Group(); salon.position.copy(SAL); scene.add(salon);
const sm_ = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; salon.add(o); return o; };
const qorongi = new THREE.MeshStandardMaterial({ color: '#2A2D33', roughness: 0.9, side: THREE.BackSide });
sm_(new THREE.BoxGeometry(3, 2.2, 3), qorongi, 0, 1.1, 0);
sm_(new THREE.BoxGeometry(1.4, 0.04, 1.2), new THREE.MeshStandardMaterial({ color: '#1A1B1F', roughness: 1 }), 0, 0.02, 0);
const pedM = new THREE.MeshStandardMaterial({ color: '#E0352B', roughness: 0.4, emissive: '#FF2D20', emissiveIntensity: 0.25 }), pedK = new THREE.MeshStandardMaterial({ color: '#6B7079', roughness: 0.4, metalness: 0.6 });
const gaz = new THREE.Group(); gaz.position.set(0.18, 0.08, 0.1); salon.add(gaz); const gp = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.03), pedM); gp.position.y = 0.13; gp.castShadow = true; gaz.add(gp); gaz.rotation.x = -0.5;
const tor = sm_(new THREE.BoxGeometry(0.16, 0.13, 0.03), pedK, -0.12, 0.2, 0.12); tor.rotation.x = -0.4;
const oyoq = new THREE.Group(); salon.add(oyoq);
const tufli = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 12), new THREE.MeshStandardMaterial({ color: '#3B2A22', roughness: 0.6 })); tufli.rotation.x = Math.PI / 2 - 0.5; oyoq.add(tufli);
const shim = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 12), new THREE.MeshStandardMaterial({ color: '#2C3E66', roughness: 0.8 })); shim.position.set(0, 0.25, 0.22); shim.rotation.x = 0.7; oyoq.add(shim);
// spidometr
const spT = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#0E1014'; g.beginPath(); g.arc(256, 256, 250, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#E8EAEE'; g.fillStyle = '#E8EAEE'; g.font = '700 34px Inter'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let v = 0; v <= 200; v += 10) { const a = (-225 + (v / 200) * 270) * D2R; const r0 = v % 20 ? 205 : 190; g.lineWidth = v % 20 ? 3 : 6; if (v >= 120) g.strokeStyle = '#FF4A3D'; g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232); g.stroke(); if (!(v % 20)) g.fillText(String(v), 256 + Math.cos(a) * 158, 256 + Math.sin(a) * 158); }
  g.font = '700 26px Inter'; g.fillText('km/soat', 256, 360); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const sp = sm_(new THREE.CircleGeometry(0.3, 64), new THREE.MeshStandardMaterial({ map: spT, roughness: 0.4, emissive: '#ffffff', emissiveMap: spT, emissiveIntensity: 0.35 }), 0, 1.25, -0.9);
const igna = new THREE.Group(); igna.position.set(0, 1.25, -0.885); salon.add(igna);
const ig = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.01), new THREE.MeshStandardMaterial({ color: '#FF2D20', emissive: '#FF2D20', emissiveIntensity: 1.2 })); ig.position.y = 0.1; igna.add(ig);
sm_(new THREE.TorusGeometry(0.3, 0.02, 10, 64), pedK, 0, 1.25, -0.9);

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#fff1dc', 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 160 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; scene.add(sun); scene.add(sun.target);
scene.add(new THREE.HemisphereLight('#fff6e6', '#c2b594', 0.9));
const salonL = new THREE.PointLight('#FFE7C4', 6, 4, 1.5); salonL.position.set(SAL.x + 0.4, 1.4, SAL.z + 0.8); scene.add(salonL);
renderer.shadowMap.type = THREE.PCFShadowMap; cam.near = 0.05; cam.far = 600; cam.updateProjectionMatrix();

// ---------------- harakat ----------------
const tb = (k, d = 0) => (B[k] ? B[k].s : 0) + d;
function holat(t) {
  flow.position.x = V * t;
  const blok = eio((t - tb('savol2') + 0.2) / 1.5), qoy = eio((t - tb('togri')) / 2.2);
  siz.position.x = 3.0 * blok - 9.5 * qoy;
  // quvib o'tuvchi: orqada → qarshi bo'lakka → yonma-yon (siz to'sasiz) → siz sekinlaysiz → oldinga o'tib, qaytadi
  const ch = eio((t - 0.4) / 1.6), yon = eio((t - 1.6) / 3.0), kir = eio((t - tb('togri') - 0.5) / 2.0), qayt = eio((t - tb('togri') - 1.6) / 1.4);
  quv.position.x = lerp(lerp(-16, -9, ch), siz.position.x - 0.8, yon) + kir * 14;
  quv.position.z = lerp(lerp(ZB, ZQ, ch), ZB, qayt); quv.rotation.y = (lerp(0, 1, eio((t - 0.4) / 0.8)) - eio((t - 1.2) / 0.8)) * 0.18 + (eio((t - tb('togri') - 1.6) / 0.7) - eio((t - tb('togri') - 2.3) / 0.7)) * -0.18;
  // yuk mashinasi: sababda paydo bo'ladi, togri dan keyin o'tib ketadi (quvuvchi o'z bo'lagiga qaytgach)
  const wy = V * t; const tS = tb('sabab') - 0.4; yuk.visible = t > tS - 0.1;
  yuk.position.set(wy + lerp(150, 46, eo((t - tS) / 3.2)) - Math.max(0, t - tb('togri') - 1.8) * 26, 0, ZQ);
  // salon: oyoq gaz ustida; «ko'pchilik bosadi» — bosadi; spidometr
  const bos = ramp(t, tb('kopchilik') - 0.1, tb('kopchilik') + 0.6) * (1 - ramp(t, tb('togri'), tb('togri') + 0.5));
  gaz.rotation.x = -0.5 + 0.28 * bos; oyoq.position.set(0.18, 0.36 - 0.07 * bos + 0.015 * Math.sin(t * 3), 0.28);
  igna.rotation.z = (225 - (lerp(78, 112, bos) / 200) * 270 - 90) * D2R;
  pedM.emissiveIntensity = 0.25 + 0.5 * win(t, tb('savol'), tb('band'), 0.2, 0.3);
  scene.updateMatrixWorld(true);
}
const spv = (o, ox, oy, oz) => new THREE.Vector3(o.position.x + flow.position.x + ox, oy, o.position.z + oz);
const sph = (q, d, az, el) => new THREE.Vector3(q.x + Math.sin(az * D2R) * Math.cos(el * D2R) * d, q.y + Math.sin(el * D2R) * d, q.z + Math.cos(az * D2R) * Math.cos(el * D2R) * d);
const S = (x, y, z) => new THREE.Vector3(SAL.x + x, y, SAL.z + z);
const SHOT = [
  ['hook', -9, (t, u) => ({ p: spv(siz, 1.0 - u * 0.15, 1.55, -1.45), q: spv(quv, 0, 0.9, 0), dy: 120 })],                       // chap ko'zgu: orqadan faralar
  ['savol', 0, (t, u) => ({ p: S(0.95 - u * 0.06, 0.62, 1.05 - u * 0.08), q: S(0.06, 0.2, 0.08), dy: 80 })],                    // pedal makro (qizil)
  ['kopchilik', 0, (t, u) => ({ p: S(0.08, 1.36, 0.05 - u * 0.05), q: S(0, 1.22, -0.9), dy: 60 })],                          // spidometr
  ['band', 0, (t, u) => { const q = spv(siz, -1.5, 0, -1.0); return { p: sph(q, 24 - u * 0.6, -70, 58), q, dy: 170 }; }],      // tepadan: yonma-yon
  ['savol2', 0, (t, u) => { const q = spv(siz, 0.5, 0.9, -1.9); return { p: spv(siz, 15 - u * 1.4, 1.3, -1.9), q, dy: 150 }; }],   // ikki mashina orasidan, past
  ['bezori', 0, (t, u) => { const q = spv(siz, 0, 0.6, -1.0); return { p: sph(q, 15 + u * 0.4, -125 + u * 3, 22), q, dy: 210 }; }], // orbit, raqam kartasi
  ['sabab', -0.4, (t, u) => ({ p: spv(quv, -11 + u * 0.8, 3.4, -1.6), q: spv(quv, 14, 1.0, 1.0), dy: 160 })], // old tomondan: quvuvchi va ro'paradagi yuk
  ['togri', 0.2, (t, u) => { const q = spv(siz, 4, 0, 0); return { p: sph(q, 30 + u * 1.5, -60, 34), q, dy: 170 }; }],        // keng, tinch
  ['final', 0, (t, u) => ({ p: spv(siz, -8.5 + u * 0.6, 2.6, 0.9), q: spv(siz, 14, 1.0, -0.4), dy: 140 })],                  // tinch: ortdan, oldinda bo'sh yo'l
];
function kamera(t) {
  let i = 0; while (i < SHOT.length - 1 && t >= tb(SHOT[i + 1][0], SHOT[i + 1][1])) i++;
  const a0 = i === 0 ? 0 : tb(SHOT[i][0], SHOT[i][1]); const cut = (n) => SHOT[n][0] === 'savol' || SHOT[n][0] === 'kopchilik' || SHOT[n][0] === 'band'; // salonga/salondan — kesish
  const Bc = SHOT[i][2](t, t - a0); let w = i === 0 ? 1 : (cut(i) || cut(i - 1) ? 1 : ramp(t, a0, a0 + 0.4));
  let p = Bc.p, q = Bc.q, dy = Bc.dy;
  if (w < 1) { const A = SHOT[i - 1][2](t, t - (i - 1 === 0 ? 0 : tb(SHOT[i - 1][0], SHOT[i - 1][1]))); p = A.p.clone().lerp(Bc.p, w); q = A.q.clone().lerp(Bc.q, w); dy = lerp(A.dy, Bc.dy, w); }
  cam.position.copy(p); cam.lookAt(q); cam.updateMatrixWorld(); qolla(cam, W, H, { s: 1, dx: 0, dy });
  const c = spv(siz, 0, 0, 0); sun.position.set(c.x + 30, 60, c.z + 36); sun.target.position.set(c.x, 0, c.z); sun.target.updateMatrixWorld();
}

// ---------------- matn ----------------
const ov = document.getElementById('ov'); const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
const chip = el('chip', 'SIZ NIMA QILASIZ? · №2');
const HD = [['hook', 'savol', 'Sizni <b>quvib o‘tishyapti</b>'], ['savol', 'band', 'Gazni <b>bosasizmi?</b>'], ['savol2', 'bezori', 'Qasddan <b>qilsangiz-chi?</b>'], ['bezori', 'jarima', 'Bu — <b>yo‘l bezoriligi</b>'], ['sabab', 'togri', 'U <b>qarshi bo‘lakda</b>'], ['togri', 'final', 'To‘g‘risi — <b class="g">gazni qo‘yib yuboring</b>'], ['final', null, 'Siz-chi, gaz <b>bosganmisiz?</b>']]
  .map(([a, b, h]) => ({ a: tb(a), b: b ? tb(b) : END + 1, e: el('h1', h.split('<br>').map((x) => `<span>${x}</span>`).join('')) }));
const kop = el('pill', 'Ko‘pchilik shunday qiladi'); kop.style.top = '600px';
const card1 = el('card', '<small>YHQ · 84-BAND</small>Sizni quvib o‘tayotganda — <b>tezlikni oshirish taqiqlanadi</b>.');
const card2 = el('card r big', '<small>YO‘L BEZORILIGI · MJtK 128-10</small><b>11 000 000 so‘m</b><i>+ 1–2 yil pravasiz</i><em>25 BHM · 2026-yil noyabr holatiga</em>');
const ok = el('okb', '✓'), foot = el('foot', 'Yuridik maslahat emas · Manba: lex.uz (YHQ 172-son 84-band, MJtK 128-10) · 2026-yil noyabr');
const bSiz = el('bdg', 'SIZ');
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, z: v3.z }; };

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
let vig, hue;
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; r(t); })); scene.environment = env; scene.environmentIntensity = 1.0;
  const PR = +(new URLSearchParams(location.search).get('pr') || 0.72); renderer.setPixelRatio(PR); renderer.setSize(W, H);
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 1.2, distanceFalloff: 1, intensity: 2.0, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#2b2620'); composer.addPass(ao);
  vig = new VignetteEffect({ darkness: 0.34, offset: 0.34 }); hue = new HueSaturationEffect({ saturation: 0.14 });
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.6, luminanceThreshold: 0.85, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), hue, new BrightnessContrastEffect({ contrast: 0.08 }), vig, new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['900 40px "Inter Tight"', '700 30px Inter', '800 30px Inter', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HD.forEach((h) => { h.e.style.opacity = 1; let fs = 112; const s2 = [...h.e.querySelectorAll('span')]; while (fs > 64 && Math.max(...s2.map((x) => x.scrollWidth)) > 960) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
function setT(t) {
  holat(t); kamera(t);
  const qor = win(t, tb('bezori') - 0.1, tb('sabab') - 0.3, 0.25, 0.3); vig.darkness = 0.34 + 0.4 * qor; hue.saturation = 0.14 - 0.35 * qor;
  composer.render();
  chip.style.opacity = cl(t / 0.2);
  HD.forEach((h, k) => { const o = k === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - h.a - j * 0.1) / 0.3)) * (k === 0 ? 0 : 40)}px)`; }); });
  kop.style.opacity = win(t, tb('kopchilik'), tb('band'), 0.15, 0.15);
  card1.style.opacity = win(t, tb('band'), tb('savol2'), 0.2, 0.15); card1.style.transform = `translateY(${(1 - eo((t - tb('band')) / 0.3)) * 30}px)`;
  const c2 = win(t, tb('jarima') - 0.05, tb('sabab') - 0.2, 0.15, 0.2); card2.style.opacity = c2;
  card2.querySelector('b').style.transform = `scale(${t < tb('jarima') ? 0.001 : 0.7 + 0.3 * back((t - tb('jarima')) / 0.35)})`; card2.querySelector('i').style.opacity = cl((t - tb('prava')) / 0.2);
  ok.style.opacity = win(t, tb('togri') + 0.6, tb('final'), 0.2, 0.2); ok.style.transform = `translate(-50%,-50%) scale(${0.6 + 0.4 * back((t - tb('togri') - 0.6) / 0.3)})`;
  foot.style.opacity = win(t, tb('bezori'), END + 1, 0.3);
  const ps = P(spv(siz, 0, 3.3, 0)); const bs = win(t, tb('band'), tb('bezori'), 0.2, 0.2) * (ps.z < 1 && ps.y > 700 && ps.y < 1420 && ps.x > 80 && ps.x < 1000 ? 1 : 0);
  bSiz.style.opacity = bs; bSiz.style.left = ps.x + 'px'; bSiz.style.top = ps.y + 'px';
}
function back(x) { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
