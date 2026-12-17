// Multik (taklif: «Tana sirlari 3D · Nega shunday?») — M-4 «Boshingiz urilsa nega g'urra chiqadi». ~33 s.
// Manbalar: Cleveland Clinic (goose egg — tomirlar yoriladi, qon teri ostida qoladi), UPMC (bosh suyagi va teri orasida qon; muz matoda ≤ 20 daq, 1 soatdan keyin takror; xavfli belgilar).
// Kamera v5: makro bosh → kesim (qatlamlar) → tomirlar qizil → yorilish → suyak va bo'rtish → muz → xavfli belgilar → yakuniy kadr.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/apartment.exr.js';
import { qolla } from './zona.js';

const W = 1080, H = 1920, PR = +(new URLSearchParams(location.search).get('pr') || 0.72);
const VT = window.VT, END = window.DUR, T = VT.map((v) => v.s);
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, eio = (x) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const ramp = (t, a, b) => sm((t - a) / (b - a)), win = (t, a, b, fi = 0.2, fo = 0.2) => cl((t - a) / fi) * cl((b - t) / fo);
const lerp = (a, b, k) => a + (b - a) * k, D2R = Math.PI / 180;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); renderer.setPixelRatio(PR); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.localClippingEnabled = true;
document.getElementById('stage').prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#EAE3F2');
const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 100);
const std = (o) => new THREE.MeshStandardMaterial(o);
const sh = (o) => { o.castShadow = o.receiveShadow = true; return o; };
const at = (o, x, y, z, p = scene) => { o.position.set(x, y, z); p.add(o); return sh(o); };

// ---------------- sahna: pol, oshxona shkafi, qahramon boshi ----------------
const pol = at(new THREE.Mesh(new THREE.CircleGeometry(9, 64), std({ color: '#DCD3E6', roughness: 0.9 })), 0, 0, 0); pol.rotation.x = -Math.PI / 2;
const TERI = '#F0B08A';
const MB = { teri: std({ color: TERI, roughness: 0.55 }), soch: std({ color: '#3A2A22', roughness: 0.7 }), qora: std({ color: '#1C1C22', roughness: 0.4 }), oq: std({ color: '#FFFFFF', roughness: 0.3 }), kiyim: std({ color: '#3E7BE0', roughness: 0.7 }), yogoch: std({ color: '#C88E5A', roughness: 0.6 }), shkaf: std({ color: '#F4EFE8', roughness: 0.5 }) };
const odam = new THREE.Group(); scene.add(odam);
at(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 8, 24), MB.kiyim), 0, 0.85, 0, odam);
const bosh = new THREE.Group(); bosh.position.set(0, 1.78, 0); odam.add(bosh);
const R = 0.5;
at(new THREE.Mesh(new THREE.SphereGeometry(R, 48, 36), MB.teri), 0, 0, 0, bosh);
const soch = at(new THREE.Mesh(new THREE.SphereGeometry(R * 1.04, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), MB.soch), 0, 0.02, -0.06, bosh); soch.rotation.x = -0.35;
for (const s of [-1, 1]) { at(new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 16), MB.oq), s * 0.17, 0.02, 0.44, bosh); at(new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), MB.qora), s * 0.17, 0.02, 0.505, bosh); at(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), MB.teri), s * 0.5, -0.02, 0, bosh); }
at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), MB.teri), 0, -0.08, 0.5, bosh);
const ogiz = at(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20, Math.PI), MB.qora), 0, -0.2, 0.46, bosh); ogiz.rotation.z = Math.PI;
// g'urra: peshona tepasida, sirtdan chiqadi
const gM = std({ color: TERI, roughness: 0.5, emissive: '#FF2D20', emissiveIntensity: 0 });
const gurra = at(new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), gM), 0.12, 0.36, 0.3, bosh); gurra.scale.setScalar(0.01);
// ochiq shkaf eshigi (uning burchagiga bosh uriladi)
const shkaf = new THREE.Group(); shkaf.position.set(0.05, 2.62, 0.35); scene.add(shkaf);
at(new RoundedBoxGeometry ? new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.9, 0.7, 3, 0.03), MB.shkaf) : null, 0, 0.45, -0.45, shkaf);
const eshik = new THREE.Group(); eshik.position.set(0.9, 0, 0); shkaf.add(eshik);
at(new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.9, 0.85, 3, 0.02), MB.yogoch), 0, 0.45, 0.42, eshik); eshik.rotation.y = -1.1;

// ---------------- kesim (teri bo'lagi) — boshdan o'ngda ----------------
const KX = 3.4, KY = 0.6;
const kes = new THREE.Group(); kes.position.set(KX, KY, 0); scene.add(kes);
const kesTekis = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0); // z > 0 kesiladi (kesim yuzi z = 0)
const KM = { suyak: std({ color: '#EFE6D2', roughness: 0.8 }), parda: std({ color: '#F7F4EE', roughness: 0.6 }), yog: std({ color: '#F3D27E', roughness: 0.7, transparent: true, opacity: 0.55, depthWrite: false }), teri: std({ color: '#E7A07C', roughness: 0.55 }), tomir: std({ color: '#C2272D', roughness: 0.4, emissive: '#FF2D20', emissiveIntensity: 0 }), qon: std({ color: '#8E1216', roughness: 0.35, side: THREE.DoubleSide, clippingPlanes: [kesTekis], clipShadows: true }), dome: std({ color: '#E7A07C', roughness: 0.55, side: THREE.DoubleSide, clippingPlanes: [kesTekis], clipShadows: true }) };
const KW = 1.6, KD = 1.0;
const qatlam = (h, y, m) => at(new THREE.Mesh(new THREE.BoxGeometry(KW, h, KD), m), 0, y, -KD / 2, kes);
const suyak = qatlam(0.34, 0.17, KM.suyak); qatlam(0.025, 0.352, KM.parda); qatlam(0.16, 0.445, KM.yog); qatlam(0.08, 0.565, KM.teri);
for (let i = 0; i < 14; i++) { const s = at(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.12, 5), MB.soch), -KW / 2 + 0.05 + (i * 0.37) % (KW - 0.1), 0.66, -0.05 - (i * 0.23) % (KD - 0.1), kes); s.rotation.z = 0.25; s.rotation.x = -0.2; }
// tomirlar (yog' qatlamida, x bo'ylab to'lqin)
const tomirlar = [0.06, 0.32, 0.6].map((z, j) => { const pts = []; for (let i = 0; i <= 16; i++) { const x = -KW / 2 + (i / 16) * KW; pts.push(new THREE.Vector3(x, 0.43 + Math.sin(i * 0.9 + j) * 0.035, -z + Math.cos(i * 0.7 + j * 2) * 0.05)); } return at(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.022, 10, false), KM.tomir), 0, 0, 0, kes); });
// qon cho'ntagi (suyak ustida) va bo'rtma (teri gumbazi)
const qon = at(new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 24), KM.qon), 0, 0.37, 0, kes); qon.scale.set(0.001, 0.001, 0.001);
const dome = at(new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), KM.dome), 0, 0.6, 0, kes); dome.scale.set(1, 0.001, 0.8);
// zarb buyumi (shkaf burchagi) va qon tomchilari
const zarb = at(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.5, 4, 0.08), MB.yogoch), 0, 1.6, -0.2, kes); zarb.rotation.set(0.6, 0.3, 0.78);
const tomchi = Array.from({ length: 36 }, (_, i) => { const m = at(new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), KM.tomir), 0, 0.43, 0, kes); m.userData = { a: (i / 36) * Math.PI * 2, r: 0.08 + (i % 5) * 0.05, z: -0.06 - (i % 4) * 0.08, d: (i % 7) * 0.05 }; return m; });
// muz xaltasi (mato ichida)
const muz = new THREE.Group(); muz.position.set(0, 2.4, -0.3); kes.add(muz);
at(new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.16, 0.55, 4, 0.07), std({ color: '#F2F2EE', roughness: 0.95 })), 0, 0, 0, muz);
for (let i = 0; i < 6; i++) at(new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.1, 0.13, 2, 0.02), std({ color: '#BFE6FF', roughness: 0.1, transparent: true, opacity: 0.85, emissive: '#7CC8FF', emissiveIntensity: 0.2 })), -0.22 + (i % 3) * 0.22, 0.11, -0.1 + Math.floor(i / 3) * 0.2, muz);

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#FFF3E6', 2.6); sun.position.set(-3, 7, 6); sun.target.position.set(1.6, 0.8, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
const fill = new THREE.DirectionalLight('#E6EEFF', 0.8); fill.position.set(6, 3, 6); scene.add(fill); scene.add(new THREE.HemisphereLight('#FFF8F0', '#B8A8C4', 0.6));

// ---------------- vaqt ----------------
const tZ = 0.55; // bosh shkafga uriladi
function holat(t) {
  // qahramon: turadi va boshini uradi (0.2–0.6), keyin ushlaydi
  const tur = eo((t - 0.05) / 0.5) - 0.35 * sm((t - tZ) / 0.25) * (1 - sm((t - 1.2) / 0.6));
  odam.position.y = lerp(-0.25, 0, cl(tur)); bosh.rotation.x = -0.25 * win(t, tZ, 1.6, 0.08, 0.5);
  const gk = back((t - tZ - 0.05) / 0.45) * (T[5] ? 1 : 1); gurra.scale.setScalar(Math.max(0.01, gk));
  gM.emissiveIntensity = 0.45 * (win(t, tZ + 0.2, T[1], 0.2, 0.3) + win(t, T[5], END + 1, 0.3, 0.3));
  // kesim: tomirlar qizil (1-gap), zarb (2), qon cho'ntagi va gumbaz (2–3), muz (4)
  KM.tomir.emissiveIntensity = 0.5 * win(t, T[1] + 0.2, T[3], 0.3, 0.3);
  const zk = t < T[2] + 0.5 ? eio((t - T[2]) / 0.5) : 1 - eo((t - T[2] - 0.5) / 0.6);
  zarb.position.y = lerp(1.6, 0.86, zk); zarb.visible = t > T[2] - 0.6 && t < T[2] + 1.6;
  const ok = eo((t - T[2] - 0.45) / 2.6) * 0.75 + 0.25 * eo((t - T[3]) / 1.8); const pk = ok * (1 - 0.18 * ramp(t, T[4] + 1.0, T[5]));
  qon.scale.set(Math.max(0.001, pk * 0.85), Math.max(0.001, pk * 0.3), Math.max(0.001, pk * 0.75));
  dome.scale.set(0.85 + 0.15 * pk, Math.max(0.001, pk * 0.34), 0.8); dome.position.y = 0.6 - 0.002;
  tomchi.forEach((m) => { const u = cl((t - T[2] - 0.45 - m.userData.d) / 1.4); m.visible = u > 0 && u < 1; const r = m.userData.r * eo(u); m.position.set(Math.cos(m.userData.a) * r, 0.43 - 0.05 * u, m.userData.z + Math.sin(m.userData.a) * r * 0.4); m.scale.setScalar(1 - u * 0.6); });
  KM.suyak.emissive = new THREE.Color('#FF2D20'); KM.suyak.emissiveIntensity = 0.28 * win(t, T[3] + 0.1, T[4], 0.3, 0.3);
  muz.position.y = lerp(2.4, 0.86, eio((t - T[4] - 0.2) / 0.8)); muz.visible = t > T[4] - 0.2 && t < T[6];
}
// ---------------- kamera ----------------
const KEY = [ // t, nishon x y z, masofa, az, el
  [0, 0.2, 2.25, 0.2, 4.6, 20, 6], [1.3, 0.15, 2.15, 0.25, 3.3, 30, 10], [T[1] - 0.3, 1.3, 1.6, 0.0, 5.5, 32, 12],
  [T[1] + 0.6, KX, KY + 0.4, -0.25, 4.9, 20, 16], [T[2] + 0.2, KX, KY + 0.45, -0.3, 4.4, 8, 20], [T[3] + 0.2, KX, KY + 0.35, -0.25, 3.9, -6, 6],
  [T[4] + 0.3, KX, KY + 0.6, -0.3, 4.8, 24, 30], [T[5] - 0.7, KX, KY + 0.55, -0.3, 4.5, 32, 28], [T[5] - 0.1, 0.3, 1.78, 0.2, 4.2, -24, 8], [T[6], 0.15, 1.82, 0.2, 3.7, 22, 10], [END + 0.5, 0.15, 1.82, 0.2, 4.0, 34, 12],
];
function kamera(t) {
  let i = 0; while (i < KEY.length - 2 && t >= KEY[i + 1][0]) i++;
  const k0 = KEY[Math.max(0, i - 1)], k1 = KEY[i], k2 = KEY[i + 1], k3 = KEY[Math.min(KEY.length - 1, i + 2)];
  const h = k2[0] - k1[0], u = cl((t - k1[0]) / h), u2 = u * u, u3 = u2 * u; const o = [];
  for (let j = 1; j < 7; j++) { const m1 = (k2[j] - k0[j]) / Math.max(0.01, k2[0] - k0[0]) * h, m2 = (k3[j] - k1[j]) / Math.max(0.01, k3[0] - k1[0]) * h; o.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2); }
  const [tx, ty, tz, d, az, el] = o, a = az * D2R, e = el * D2R;
  const sx = t < 1.0 ? Math.sin(t * 60) * 0.012 * win(t, tZ, 1.0, 0.02, 0.3) : 0; // zarb silkinishi
  cam.position.set(tx + Math.sin(a) * Math.cos(e) * d + sx, ty + Math.sin(e) * d, tz + Math.cos(a) * Math.cos(e) * d); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld();
  qolla(cam, W, H, { s: 1, dx: 0, dy: 130 });
}
// ---------------- matn ----------------
const ov = document.getElementById('ov'); const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; ov.appendChild(e); return e; };
const kick = el('kick', 'TANA SIRLARI · №1');
const HD = [[0, T[1], 'Bosh urilsa —', 'nega <b class="r">g‘urra?</b>'], [T[1], T[2], 'Teri ostida —', '<b class="r">qon tomirlari</b>'], [T[2], T[3], 'Zarb — tomirlar', '<b class="r">yoriladi</b>'], [T[3], T[4], 'Pastda suyak —', 'qon <b class="r">tashqariga</b>'], [T[4], T[5], 'Muz matoda —', '<b class="g">≤ 20 daqiqa</b>'], [T[5], T[6], 'Shunda —', '<b class="r">darhol shifokorga</b>'], [T[6], END + 1, 'Sizda eng katta', 'g‘urra <b class="g">qachon?</b>']]
  .map(([a, b, l1, l2]) => ({ a, b, e: el('h', `<span class="ln"><span>${l1}</span></span><span class="ln"><span>${l2}</span></span>`) }));
const yor = [['teri', 0.0, 0.565], ['yog‘ qatlami', 0.0, 0.445], ['bosh suyagi', 0.0, 0.17]].map(([m, x, y]) => ({ e: el('bm', m), p: new THREE.Vector3(KX + KW / 2 + 0.06, KY + y, 0) }));
const chips = [['hushdan ketsa', 0], ['og‘riq to‘xtamasa', 1], ['burun, quloqdan suyuqlik', 2]].map(([m, j]) => { const e = el('step2', `<b>!</b><span>${m}</span>`); e.style.top = 1180 + j * 96 + 'px'; return { e, j }; });
const muzc = el('step2 g', '<b>↻</b><span>1 soatdan keyin takrorlang</span>'); muzc.style.top = 1300 + 'px';
const manba = el('manba', 'Manba: Cleveland Clinic, UPMC (2025) · Tibbiy maslahat emas — xavfli belgida shifokorga murojaat qiling');
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H }; };

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; r(tx); })); scene.environment = env; scene.environmentIntensity = 0.5;
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.3, distanceFalloff: 1, intensity: 1.8, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#3a2c40'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.35, luminanceThreshold: 0.9, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.08 }), new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.25, offset: 0.4 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await document.fonts.ready;
  HD.forEach((h) => { let fs = 108; const sp = [...h.e.querySelectorAll('.ln>span')]; while (fs > 64 && Math.max(...sp.map((x) => x.offsetWidth)) > 950) { fs -= 4; h.e.style.fontSize = fs + 'px'; } });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
function setT(t) {
  holat(t); kamera(t); composer.render();
  kick.style.opacity = cl(t / 0.2);
  HD.forEach((h, k) => { const o = k === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('.ln>span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - h.a - j * 0.12) / 0.4)) * (k === 0 ? 0 : 110)}%)`; }); });
  yor.forEach((y, j) => { const o = win(t, T[1] + 0.4 + j * 0.25, T[3] + 1.5, 0.25, 0.25); y.e.style.opacity = o; if (o > 0) { const q = P(y.p); y.e.style.left = Math.min(900, q.x + 80) + 'px'; y.e.style.top = Math.max(680, Math.min(1400, q.y - 20)) + 'px'; } y.e.className = 'bm katta' + (j === 2 && t > T[3] ? ' r' : ''); });
  chips.forEach((c) => { c.e.style.opacity = win(t, T[5] + 0.9 + c.j * 0.7, T[6], 0.2, 0.2); c.e.style.transform = `translateX(${(1 - eo((t - T[5] - 0.9 - c.j * 0.7) / 0.3)) * -40}px)`; });
  muzc.style.opacity = win(t, T[4] + 1.6, T[5], 0.2, 0.2);
  manba.style.opacity = win(t, T[6] + 0.3, END + 1, 0.3);
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
