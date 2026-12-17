// Avtomobil — «Imtihon mavzusi 3D» filmi №1: teng yo'llar chorrahasi (B → A → C). Kutubxona: avto-kit.js
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, DepthOfFieldEffect, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/park.exr.js';
import { THREE, scene, cam, renderer, M, car, W, H } from './avto-kit.js';
import { kadrla } from './zona.js';
// Matn zonasi (2026-11-26): chorraha + mashinalar faqat y 740–1560 da; matn faqat tepada (288–730). Pastki 480 px — bo'sh.
const ZA = { top: 740, bottom: 1560 }; const CHP = []; for (const x of [-13, 13]) for (const z of [-13, 13]) for (const y of [0, 1.6]) CHP.push(new THREE.Vector3(x, y, z));
const TV = window.TV; const END = TV.dur; const { tCount, tAns, tA2, tC, tRule } = TV;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }; const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); };
const back = (x) => { x = cl(x); const c = 1.8; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }; const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
const A = car('sedan', '#f3f4f6'), B = car('suv', '#e2362c'), C = car('damas', '#2f7de1');
[['sedan', '#d9dde2', 34, -6.9, Math.PI], ['suv', '#3b3f46', -30, -6.9, 0], ['sedan', '#f3f4f6', 6.9, 38, Math.PI / 2], ['damas', '#f3f4f6', -6.9, -30, -Math.PI / 2]].forEach(([t, c, x, z, r]) => { const k = car(t, c); k.position.set(x, 0.02, z); k.rotation.y = r; });
A.rotation.y = Math.PI / 2; B.rotation.y = Math.PI; C.rotation.y = 0;
const go = (t, t0) => { const u = t - t0; return u <= 0 ? 0 : u < 1 ? 9 * u * u : 9 + 18 * (u - 1); };
function arrow(L, color, x, z, ry) { const s = new THREE.Shape(); [[0, -0.7], [L - 2.4, -0.7], [L - 2.4, -1.5], [L, 0], [L - 2.4, 1.5], [L - 2.4, 0.7], [0, 0.7]].forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 })); m.position.set(x, 0.035, z); m.rotation.y = ry; scene.add(m); return m; }
const arB = arrow(21, '#22c55e', 8.2, -2, Math.PI), arA = arrow(21, '#ffa51f', 2, 8.2, Math.PI / 2), arC = arrow(20, '#e53935', -7.6, 2, 0);
const sun = new THREE.DirectionalLight('#fff1dc', 3.1); sun.position.set(34, 60, 44); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 5, far: 180 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08; sun.shadow.radius = 4; sun.shadow.blurSamples = 8; scene.add(sun);
scene.add(new THREE.HemisphereLight('#fff6e6', '#c2b594', 0.95));
const K = [[0, [17, 45, 108, -1]], [2.3, [13, 52, 90, -3.5]], [tCount + 0.6, [9, 57, 87, 0.5]], [tAns + 0.5, [5, 62, 85, 3.5]], [tA2 + 1.2, [12, 58, 86, 3.8]], [END, [16, 55, 88, 4]], [END + 0.3, [16, 55, 88, 4]]];
function herm(t) { const n = K.length; if (t <= 0) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (K[i + 1][0] < t) i++; const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, s = (t - t0) / h; const tan = (j) => (j <= 0 || j >= n - 1 ? [0, 0, 0, 0] : K[j][1].map((_, c) => (K[j + 1][1][c] - K[j - 1][1][c]) / (K[j + 1][0] - K[j - 1][0]) * 0.8)); const m0 = tan(i), m1 = tan(i + 1); const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2; return K[i][1].map((p0, c) => h00 * p0 + h10 * h * m0[c] + h01 * K[i + 1][1][c] + h11 * h * m1[c]); }
renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.radius = 2;
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; r(t); })); scene.environment = env; scene.environmentIntensity = 1.0;
  const PR = 0.72; renderer.setPixelRatio(PR); renderer.setSize(W, H);
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 2.2, distanceFalloff: 1, intensity: 2.2, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#2b2620'); composer.addPass(ao);
  const dof = null; // tezlik uchun o'chirilgan (CPU render); muqova kadrida yoqiladi
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.3, luminanceThreshold: 1.0, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.14 }), new BrightnessContrastEffect({ contrast: 0.08 }), new VignetteEffect({ darkness: 0.36, offset: 0.34 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['700 30px Oswald', '700 30px Inter', '800 30px Inter', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  const ov = document.getElementById('ov'); const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
  const chip1 = el('chip', 'IMTIHON MAVZUSI · 01'), chip2 = el('chip grn', 'JAVOB');
  const heads = [[0, tCount - 0.05, '<span>KIM BIRINCHI</span><span><b>O‘TADI?</b></span>'], [tCount, tAns - 0.05, '<span>JAVOBINGIZ?</span>'], [tAns, tA2 - 0.05, '<span>JAVOB — <b class="g">B</b></span>'], [tA2, tRule - 0.05, '<span><b class="g">B</b> → A → C</span>']].map(([a, b, h]) => ({ a, b, e: el('h1', h) }));
  const pill = el('pill', 'Svetofor yo‘q · belgi yo‘q · yo‘llar teng'); const pill2 = el('pill', '<b style="color:#3BE07A">B</b> ning o‘ng tomoni bo‘sh'); pill2.style.top = '510px'; const opts = el('opts', '<i>A</i><i>B</i><i>C</i>'); const cnt = el('cnt', '<svg width="150" height="150"><circle cx="75" cy="75" r="62" fill="rgba(12,14,18,.86)" stroke="rgba(255,255,255,.25)" stroke-width="10"/><circle id="arc" cx="75" cy="75" r="62" fill="none" stroke="#FFC400" stroke-width="10" stroke-linecap="round" stroke-dasharray="390" transform="rotate(-90 75 75)"/></svg><b></b>');
  const card = el('card', '<small>YHQ · 105-BAND</small>Teng yo‘llar chorrahasida <b>o‘ngdan kelayotganga</b> yo‘l beriladi.');
  const bd = [[A, 'A', '2', 'y', tA2 + 0.15], [B, 'B', '1', 'g', tAns + 0.55], [C, 'C', '3', 'r', tC]].map(([o, l, n, c, t0]) => ({ o, l, n, c, t0, e: el('bdg', l) }));
  const v = new THREE.Vector3(); const P = (o) => { v.copy(o.position); v.y += 3.3; v.project(cam); return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H }; };
  function setT(t) {
    const k = herm(t); const a = k[0] * Math.PI / 180, e = k[1] * Math.PI / 180; cam.position.set(k[2] * Math.sin(a) * Math.cos(e), k[2] * Math.sin(e), k[3] + k[2] * Math.cos(a) * Math.cos(e)); cam.lookAt(0, 0, k[3]); cam.updateMatrixWorld(); window.KADR = kadrla(cam, W, H, [{ pts: CHP }], { zona: ZA }); try { dof.cocMaterial.worldFocusDistance = k[2]; } catch (err) {}
    const arr = (t0, d) => 26 * Math.pow(1 - cl((t - t0) / d), 3);
    B.position.set(11.5 + arr(0, 1.8) - go(t, tAns + 0.55), 0.02, -2); A.position.set(2, 0.02, 11.5 + arr(0.15, 2.0) - go(t, tA2 + 0.15)); C.position.set(-10.9 - arr(0.3, 2.0) + go(t, Math.max(tC, tA2 + 1.3)), 0.02, 2);
    [[arB, tAns + 0.2], [arA, tA2 - 0.1], [arC, Math.max(tC, tA2 + 1.3) - 0.2]].forEach(([m, t0], i) => { const g = eo((t - t0) / 0.5); m.visible = g > 0.001; m.scale.x = Math.max(0.001, g); m.material.opacity = 0.85 * (1 - 0.55 * sm((t - t0 - 1.6) / 0.8)); });
    scene.updateMatrixWorld(true); composer.render();
    chip1.style.opacity = win(t, 0.05, tAns - 0.05, 0.2, 0.1); chip2.style.opacity = win(t, tAns, END + 1);
    heads.forEach((h) => { const o = win(t, h.a, h.b, 0.16, 0.1); h.e.style.opacity = h.a === 0 ? cl((h.b - t) / 0.1) : o; h.e.style.transform = `translateY(${(1 - eo((t - h.a) / 0.35)) * (h.a === 0 ? 0 : 26)}px)`; });
    pill.style.opacity = win(t, 0.7, tCount - 0.1, 0.25, 0.15);
    pill2.style.opacity = win(t, tAns + 0.75, tA2 - 0.1, 0.25, 0.15); const oo = win(t, tCount - 0.1, tAns + 0.6, 0.2, 0.15); opts.style.opacity = oo; opts.style.transform = `translateY(${(1 - eo((t - tCount + 0.1) / 0.35)) * 40}px)`; [...opts.children].forEach((b, i) => { const hit = t >= tAns; b.style.background = hit && i === 1 ? '#22C55E' : 'rgba(12,14,18,.88)'; b.style.opacity = hit && i !== 1 ? 0.35 : 1; b.style.transform = hit && i === 1 ? `scale(${1 + 0.12 * back((t - tAns) / 0.3)})` : 'none'; });
    const cu = (t - tCount) / (tAns - tCount - 0.1); cnt.style.opacity = win(t, tCount - 0.05, tAns, 0.15, 0.1); if (cu >= 0 && cu <= 1.05) { const n = Math.max(1, 3 - Math.floor(cl(cu, 0, 0.999) * 3)); cnt.querySelector('b').textContent = n; cnt.querySelector('#arc').setAttribute('stroke-dashoffset', 390 * cl(cu)); const f = (cl(cu, 0, 0.999) * 3) % 1; cnt.style.transform = `scale(${1 + 0.1 * (1 - eo(f / 0.3))})`; }
    card.style.opacity = win(t, tRule, END + 1, 0.25); card.style.transform = `translateY(${(1 - eo((t - tRule) / 0.4)) * 60}px)`;
    bd.forEach((b) => { const p = P(b.o); const turn = t >= b.t0 - 0.1; b.e.textContent = turn ? b.n : b.l; b.e.className = 'bdg' + (turn ? ' ' + b.c : ''); const on = p.x > 40 && p.x < W - 40 && p.y > 760 && p.y < 1440; const pop = back((t - 1.9) / 0.3) * (turn ? 1 + 0.15 * (1 - eo((t - b.t0 + 0.1) / 0.3)) : 1); b.e.style.opacity = on && t > 1.9 ? 1 : 0; b.e.style.left = p.x + 'px'; b.e.style.top = p.y + 'px'; b.e.style.transform = `translate(-50%,-100%) scale(${pop})`; });
  }
  window.setT = setT; setT(0); setT(0); window.READY = true;
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
