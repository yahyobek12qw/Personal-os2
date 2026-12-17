// Texnika — T-1 «Avtomat yoki yarim avtomat» (ssenariy-v3, 2026-11-30). Asos: vitrina.js (Buyum vitrina 3D).
// v3 qo'shimchalari: shaffof korpus (ichi ko'rinadi), suv sathi, aylanuvchi baraban, isitgich (TEN), qo'lda tashish, kran bosimi.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/apartment.exr.js';
import { kadrlaHisob, qolla, aralash } from './zona.js';

// ============================ SSENARIY QISMI ============================
const KICK = 'QAYSI BIRI? · №1';
const MAHSULOT = [
  { tur: 'yarim', olcham: [78, 90, 46], nom: 'Yarim avtomat', narx: '~2–2,3 mln' },
  { tur: 'avtomat', olcham: [60, 85, 50], nom: 'Avtomat', narx: '~5,4–8 mln' },
];
// Holat kalitlari (bo'lak boshida silliq o'tadi): ichi [k] — korpus shaffof; suv0/suv1 — suv sathi 0..1; aylan — baraban; isit — TEN;
// quy — yarim avtomatga suv quyish; tashi — ho'l kirni 2-bakka o'tkazish (bo'lak ichida); oqim — kran suvi (1 kuchli, 0.1 kuchsiz); xato — displey.
// yorliq {k: [matn, rang]} — chip ostida; belgi {k: 'ok'|'kam'} — chip rangi ✓/✕.
// KAMERA v5 (ssenariy-v3 §6): kamera.q — qism (yaqin plan), kamera.f — buyum/hammasi; plan: y(aqin) | o(rta) | u(mumiy);
// qizil — gapirilayotgan qism qizil bilan ajratiladi; dt — bitta gap ichida yangi kadr (gap boshidan soniya).
const SAHNA = [
  { gap: 0, hl: ['Avtomat —', '<b class="r">3 mln qimmat</b>'], faza: ['NARX', 'k'], kamera: { q: 'eshik', plan: 'y', az: -24, el: 3 }, suv0: 0.0, suv1: 0.0 },
  { gap: 0, dt: 1.6, kamera: { f: 1, plan: 'o', az: -16, el: 4 }, nom: [1], narx: [1] },
  { gap: 1, hl: ['Suv va tokda', '<b class="y">qaytadimi?</b>'], faza: ['SAVOL', 'k'], kamera: { f: 'hammasi', plan: 'u', az: 8, el: 10 }, nom: [0, 1], narx: [0, 1] },
  { gap: 2, hl: ['Yarim avtomat:', '<b class="r">~120 litr</b>'], faza: ['SUV', 'y'], kamera: { q: 'bak0', plan: 'y', az: -14, el: 40 }, ichi: [0, 1], suv0: 0.88, qizil: ['bak0'], yorliq: { 0: ['bir yuvishga', 'r'] }, xira: [1] },
  { gap: 3, hl: ['Avtomat:', '<b class="g">50–60 litr</b>'], faza: ['SUV', 'g'], kamera: { q: 'baraban', plan: 'y', az: 16, el: 6 }, ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 1, qizil: ['baraban'], yorliq: { 1: ['bir yuvishga', 'g'] }, xira: [0] },
  { gap: 4, hl: ['Issiq yuvishda', '<b class="r">tok ×3–4</b>'], faza: ['TOK', 'r'], kamera: { q: 'ten', plan: 'y', az: 28, el: -5 }, ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 0.6, isit: 1, yorliq: { 1: ['isitgich (TEN)', 'r'] }, xira: [0] },
  { gap: 4, dt: 3.6, kamera: { q: 'ten', plan: 'y', az: -30, el: 22 }, ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 0.6, isit: 1, yorliq: { 1: ['tok ×3–4', 'r'] }, xira: [0] },
  { gap: 5, hl: ['Suvda — avtomat,', '<b class="g">tokda — yarim</b>'], faza: ['HISOB', 'k'], kamera: { q: 'ichlar', plan: 'o', az: -6, el: 14 }, nom: [0, 1], ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 0.5, yorliq: { 0: ['✓ TOK', 'g'], 1: ['✓ SUV', 'g'] } },
  { gap: 6, hl: ['Oyiga farq —', '<b class="y">bir necha ming</b>'], faza: ['HISOB', 'k'], kamera: { f: 'hammasi', plan: 'u', az: 10, el: 10 }, nom: [0, 1], ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 0.5, panel: ['OYIGA · HAFTASIGA 4 MARTA', 'farq ≤ 6 ming so‘m'] },
  { gap: 7, hl: ['3 mln —', '<b class="g">mehnat uchun</b>'], faza: ['MEHNAT', 'g'], kamera: { f: 0, plan: 'o', az: -22, el: 8 }, nom: [0], narx: [0], ichi: [0, 1], suv0: 0.88, suv1: 1, aylan: 0.5, xira: [1] },
  { gap: 8, hl: ['Yarim avtomatda', '<b class="y">hammasi qo‘lda</b>'], faza: ['MEHNAT', 'y'], kamera: { q: 'bak0', plan: 'y', az: 18, el: 34 }, ichi: [0, 1], suv0: 0.88, suv1: 1, quy: 1, qizil: ['bak0'], yorliq: { 0: ['suvni o‘zingiz quyasiz', 'y'] }, xira: [1] },
  { gap: 8, dt: 2.7, kamera: { q: 'bak01', plan: 'y', az: -8, el: 46 }, ichi: [0, 1], suv0: 0.88, suv1: 1, tashi: true, qizil: ['bak1'], yorliq: { 0: ['ho‘l kirni tashiysiz', 'y'] }, xira: [1] },
  { gap: 9, hl: ['Yana bir', '<b class="r">muhim narsa</b>'], faza: ['SHART', 'r'], kamera: { q: 'kran', plan: 'y', az: -34, el: 6 }, ichi: [0, 1], suv0: 0.88, suv1: 1, oqim: 1, bosim: true, xira: [0] },
  { gap: 10, hl: ['Bosim kuchsiz —', '<b class="r">to‘lmaydi</b>'], faza: ['SHART', 'r'], kamera: { q: 'disp', plan: 'y', az: -12, el: 14 }, ichi: [0, 1], suv0: 0.88, suv1: 0.15, oqim: 0.12, xato: 1, bosim: true, yorliq: { 1: ['✕ xato beradi', 'r'] }, xira: [0] },
  { gap: 11, hl: ['Sizning uyingizda', '<b class="g">qaysi biri?</b>'], faza: ['SAVOL', 'k'], kamera: { f: 'hammasi', plan: 'u', az: -14, el: 9 }, nom: [0, 1], narx: [0, 1], manba: true },
];
const MANBA = 'Suv: Samsung, LG · Tok: Bosch, Vijay Sales · Bosim: qo‘llanmalar (0,05 MPa) · Narx: texnomart.uz, noyabr 2026 · Tarif: tok 650 so‘m/kVt·s, suv Toshkent vil.';
// =========================================================================================================

const W = 1080, H = 1920, PR = +(new URLSearchParams(location.search).get('pr') || 0.72);
const VT = window.VT, END = window.DUR;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
const ramp = (t, a, b) => sm((t - a) / (b - a));
const D2R = Math.PI / 180;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').prepend(renderer.domElement);
const FON = new THREE.Color('#E9E1D6');
const scene = new THREE.Scene(); scene.background = FON;
const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
const std = (o) => new THREE.MeshStandardMaterial(o);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: '#5a4632', opacity: 0.16 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const box = (w, h, d, m, x, y, z, parent, r = 0) => { const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const cyl = (r, h, m, x, y, z, parent, seg = 40, open = false, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg, 1, open), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

function mat() {
  return {
    shell: std({ color: '#F5F6F7', roughness: 0.32, transparent: true }), shell2: std({ color: '#DCE7F2', roughness: 0.25, transparent: true }),
    inox: std({ color: '#C9CDD1', roughness: 0.28, metalness: 0.85, side: THREE.DoubleSide }), black: std({ color: '#17191C', roughness: 0.45 }),
    glass: std({ color: '#20262E', roughness: 0.08, metalness: 0.4, transparent: true }), tub: std({ color: '#AEB8C2', roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.32, depthWrite: false }),
    disp: std({ color: '#17191C', roughness: 0.4, emissive: '#FF2D20', emissiveIntensity: 0, transparent: true }),
    suv: std({ color: '#3F9BFF', roughness: 0.1, transparent: true, opacity: 0.6, emissive: '#1E6FD9', emissiveIntensity: 0.25, depthWrite: false }),
    ten: std({ color: '#7A3B22', roughness: 0.5, emissive: '#FF6A1A', emissiveIntensity: 0 }),
    a: std({ color: '#E0352B', roughness: 0.6 }), b: std({ color: '#0E9F5E', roughness: 0.6 }), c: std({ color: '#F2C14E', roughness: 0.6 }), d: std({ color: '#3D63D9', roughness: 0.6 }),
  };
}
const kiyim = (M, parent, n, R, y0, z = 0, sx = 1) => { // kichik kiyim bo'laklari (yumaloq qutilar)
  const L = [M.a, M.b, M.c, M.d], arr = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const o = box(0.1 * sx, 0.045, 0.08, L[i % 4], Math.cos(a) * R, y0 + (i % 2) * 0.03, z + Math.sin(a) * R * 0.6, parent, 0.02); o.rotation.y = a; arr.push(o); }
  return arr;
};
const QURUVCHI = {
  avtomat(w, h, d, M) { // old yuklanadigan: shaffof korpus ichida baraban (z o'qi), suv, kiyim, isitgich (TEN)
    const g = new THREE.Group(); const qobiq = [];
    qobiq.push(box(w, h, d, M.shell, 0, h / 2, 0, g, 0.02));
    const yc = h * 0.44, r = Math.min(w, h) * 0.33;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 16, 48), M.inox); ring.position.set(0, yc, d / 2 + 0.01); ring.castShadow = true; g.add(ring);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 48), M.glass); gl.position.set(0, yc, d / 2 + 0.012); g.add(gl); qobiq.push(gl);
    qobiq.push(box(w - 0.04, h * 0.13, 0.012, M.shell2, 0, h - h * 0.085, d / 2 + 0.002, g)); const k = cyl(0.035, 0.03, M.shell2, w * 0.28, h - h * 0.085, d / 2 + 0.02, g, 24); k.rotation.x = Math.PI / 2;
    const disp = box(w * 0.22, h * 0.05, 0.01, M.disp, -w * 0.05, h - h * 0.085, d / 2 + 0.012, g);
    // ichki: baraban (aylanadi), suv, TEN
    const br = r * 0.95, bd = d * 0.7;
    const drum = new THREE.Group(); drum.position.set(0, yc, -0.02); g.add(drum);
    M.drum = M.inox.clone(); const dm = cyl(br, bd, M.drum, 0, 0, 0, drum, 40, true); dm.rotation.x = Math.PI / 2;
    const orqa = new THREE.Mesh(new THREE.CircleGeometry(br, 40), M.drum); orqa.position.z = -bd / 2; drum.add(orqa);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const l = box(0.04, 0.035, bd * 0.9, M.tub, Math.cos(a) * (br - 0.02), Math.sin(a) * (br - 0.02), 0, drum); l.rotation.z = a + Math.PI / 2; }
    const kiy = new THREE.Group(); drum.add(kiy); kiyim(M, kiy, 5, br * 0.45, -br * 0.62, 0, 1.1);
    const suvH = 0.09; const suv = box(br * 1.55, suvH, bd * 0.95, M.suv, 0, yc - br + suvH / 2 + 0.01, -0.02, g); suv.castShadow = false;
    const yo = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 0, 0.12), new THREE.Vector3(-0.16, 0, -0.14), new THREE.Vector3(0, 0, -0.18), new THREE.Vector3(0.16, 0, -0.14), new THREE.Vector3(0.16, 0, 0.12)]);
    const ten = new THREE.Mesh(new THREE.TubeGeometry(yo, 40, 0.012, 10, false), M.ten); ten.position.set(0, yc - br - 0.035, -0.02); g.add(ten);
    Object.assign(g.userData, { qobiq, drum, suv, suvH, ten, disp, ich: [dm, orqa], yc, br, ring, dm });
    return g;
  },
  yarim(w, h, d, M) { // ikki bakli yarim avtomat: chapda yuvish baki (suv + kiyim), o'ngda siqish (sentrifuga) baki
    const g = new THREE.Group(); const qobiq = [];
    qobiq.push(box(w, h, d, M.shell, 0, h / 2, 0, g, 0.03));
    qobiq.push(box(w, 0.1, 0.1, M.shell, 0, h + 0.05, -d / 2 + 0.05, g, 0.02)); // orqa boshqaruv tasmasi
    for (const x of [-w * 0.32, -w * 0.12, w * 0.3]) { const k = cyl(0.03, 0.03, M.inox, x, h + 0.06, -d / 2 + 0.101, g, 20); k.rotation.x = Math.PI / 2; }
    const L1 = box(w * 0.56, 0.018, d * 0.72, M.shell2, -w * 0.2, h + 0.009, 0.04, g, 0.008), L2 = box(w * 0.34, 0.018, d * 0.72, M.shell2, w * 0.28, h + 0.009, 0.04, g, 0.008);
    qobiq.push(L1, L2);
    const x0 = -w * 0.2, x1 = w * 0.28, r0 = Math.min(w * 0.25, d * 0.4), r1 = Math.min(w * 0.15, d * 0.3);
    const t0b = 0.18, t0h = h - 0.24; // yuvish baki: pastdan t0b, balandligi t0h
    const bak0 = cyl(r0, t0h, M.tub, x0, t0b + t0h / 2, 0.02, g, 40, true); cyl(r0, 0.01, M.tub, x0, t0b, 0.02, g, 40);
    cyl(r0 * 0.55, 0.03, M.inox, x0, t0b + 0.02, 0.02, g, 24); // pulsator
    M.bak1 = M.inox.clone(); const bak1 = cyl(r1, t0h * 0.85, M.bak1, x1, t0b + t0h * 0.85 / 2, 0.02, g, 32, true); cyl(r1, 0.01, M.bak1, x1, t0b, 0.02, g, 32);
    const suv = cyl(r0 * 0.97, 1, M.suv, x0, t0b, 0.02, g, 40); suv.castShadow = false; suv.scale.y = 0.001;
    const kiy = new THREE.Group(); kiy.position.set(x0, 0, 0.02); g.add(kiy); kiyim(M, kiy, 5, r0 * 0.5, t0b + 0.06);
    const toda = new THREE.Group(); g.add(toda); // ho'l kir to'dasi (tashiladi)
    [[0, 0, 0, M.a], [0.05, 0.03, 0.02, M.d], [-0.04, 0.02, -0.03, M.c]].forEach(([x, y, z, m]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), m); s.position.set(x, y, z); s.castShadow = true; toda.add(s); });
    toda.visible = false;
    const oqim = cyl(0.018, 1, M.suv, x0, 0, 0.02, g, 12); oqim.castShadow = false; oqim.visible = false; // tepadan quyilayotgan suv
    Object.assign(g.userData, { qobiq, suv, t0b, t0h, x0, x1, kiy, toda, oqim, r0, bak0, bak1 });
    return g;
  },
};

// ---------------- vitrina ----------------
const POD_H = 0.06;
const P_ = MAHSULOT.map((m) => {
  const M = mat(); const [a, b, c] = m.olcham; const w = a / 100, h = b / 100, d = c / 100;
  const g = QURUVCHI[m.tur](w, h, d, M);
  const base = Object.values(M).map((x) => ({ m: x, c: x.color.clone() }));
  return { ...m, M, base, g, w, h, d, en: w, chuq: d, ustki: h + (m.tur === 'yarim' ? 0.1 : 0) + POD_H };
});
const GAP = 0.55; let X = 0; const jami = P_.reduce((s, p) => s + p.en, 0) + GAP * (P_.length - 1);
P_.forEach((p) => {
  p.x = -jami / 2 + X + p.en / 2; X += p.en + GAP;
  const root = new THREE.Group(); root.position.set(p.x, 0, 0); scene.add(root); p.root = root;
  const r = Math.max(p.en, p.chuq) * 0.62 + 0.12; p.r = r;
  const pod = cyl(r, POD_H, std({ color: '#F6F1EA', roughness: 0.7 }), 0, POD_H / 2, 0, root, 64); pod.castShadow = false;
  p.g.position.y = POD_H; root.add(p.g);
});
// kran va shlang (avtomat orqasida): devor quvuri, jo'mrak, manometr, shlang ichida suv tomchilari
const AV = P_[1];
const kran = new THREE.Group(); kran.position.set(AV.x + AV.w / 2 + 0.14, 0, -AV.d / 2 - 0.08); scene.add(kran);
const MK = { quvur: std({ color: '#B8BEC4', roughness: 0.3, metalness: 0.8 }), qizil: std({ color: '#D9342B', roughness: 0.5 }), oq: std({ color: '#FFFFFF', roughness: 0.4 }), suv: std({ color: '#3F9BFF', transparent: true, opacity: 0.85, emissive: '#1E6FD9', emissiveIntensity: 0.4 }), shlang: std({ color: '#E8ECEF', roughness: 0.5, transparent: true, opacity: 0.55 }) };
cyl(0.022, 1.3, MK.quvur, 0, 0.65, 0, kran, 16);
const jom = cyl(0.03, 0.08, MK.quvur, -0.04, 1.02, 0, kran, 16); jom.rotation.z = Math.PI / 2;
box(0.09, 0.02, 0.025, MK.qizil, -0.04, 1.07, 0, kran, 0.005);
const man = cyl(0.055, 0.02, MK.oq, 0, 1.22, 0.03, kran, 32); man.rotation.x = Math.PI / 2; const gard = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.009, 12, 40), std({ color: '#E0352B', roughness: 0.4, emissive: '#FF2D20', emissiveIntensity: 0.35 })); gard.position.set(0, 1.22, 0.042); kran.add(gard); const strel = box(0.004, 0.045, 0.004, MK.qizil, 0, 1.235, 0.045, kran);
const sY = AV.h + POD_H - 0.08;
const shlangYol = new THREE.CatmullRomCurve3([new THREE.Vector3(kran.position.x - 0.09, 1.02, kran.position.z), new THREE.Vector3(kran.position.x - 0.16, 1.04, kran.position.z + 0.02), new THREE.Vector3(AV.x + 0.12, sY + 0.12, -AV.d / 2 - 0.04), new THREE.Vector3(AV.x - 0.02, sY, -AV.d / 2 - 0.005)]);
const shlang = new THREE.Mesh(new THREE.TubeGeometry(shlangYol, 60, 0.016, 10, false), MK.shlang); scene.add(shlang);
const tomchi = Array.from({ length: 10 }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), MK.suv); scene.add(s); return s; });

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#FFF1DE', 2.4); sun.position.set(-3.5, 7.5, 5.5); sun.target.position.set(0, 0.8, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 25 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
const fill = new THREE.DirectionalLight('#E6EEFF', 0.8); fill.position.set(6, 4, 7); scene.add(fill);
scene.add(new THREE.HemisphereLight('#FFF8EE', '#B8A894', 0.6));

// ---------------- vaqt jadvali ----------------
const SB = SAHNA.map((s, i) => ({ ...s, a: i === 0 ? 0 : Math.max(0, (VT[s.gap]?.s ?? 0) - (s.dt ? -s.dt : 0.2)) }));
SB.forEach((s, i) => { s.b = i < SB.length - 1 ? SB[i + 1].a : END + 1; });
const bolak = (t) => { let i = 0; while (i < SB.length - 1 && t >= SB[i + 1].a) i++; return i; };
const ichida = (arr, i) => Array.isArray(arr) && arr.includes(i);
const qiy = (s, key, def = 0) => (s[key] ?? def); // bo'lakdagi son holat

// ---------------- kamera ----------------
const TANV = Math.tan(cam.fov / 2 * D2R), TANH = TANV * W / H;
const ZT = { top: 650, bottom: 1330 };
function fokusQuti(f) {
  const L = f === 'hammasi' ? P_ : [P_[f]];
  const x0 = Math.min(...L.map((p) => p.x - Math.max(p.en / 2, p.r))) - 0.05, x1 = Math.max(...L.map((p) => p.x + Math.max(p.en / 2, p.r))) + 0.05;
  const y1 = Math.max(...L.map((p) => p.ustki)) + 0.42, z0 = -Math.max(...L.map((p) => p.r)), z1 = Math.max(...L.map((p) => p.r));
  return [x0, x1, -0.32, y1, z0, z1];
}
// v5: yaqin planda qism kadrning eni ~85 % i; matn (sarlavha + yorliq) 740 dan yuqorida
const ZY = { top: 740, bottom: 1440 };
scene.updateMatrixWorld(true);
const AQ = P_[1].g.userData, YQ = P_[0].g.userData;
function qQuti(meshlar, pad) { const b = new THREE.Box3(); meshlar.forEach((m) => b.union(new THREE.Box3().setFromObject(m))); b.expandByScalar(pad); return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; }
const QB = {
  eshik: qQuti([AQ.ring], 0.05), baraban: qQuti([AQ.dm], 0.05), ten: qQuti([AQ.ten, AQ.suv], 0.07),
  bak0: qQuti([YQ.bak0], 0.05), bak01: qQuti([YQ.bak0, YQ.bak1], 0.05), ichlar: qQuti([YQ.bak0, AQ.dm], 0.08),
  kran: qQuti([man, jom, gard], 0.16), disp: qQuti([AQ.disp, man], 0.08),
};
const QIZIL = { baraban: [P_[1].M.drum], bak0: [P_[0].M.tub], bak1: [P_[0].M.bak1] };
const RED = new THREE.Color('#E0352B'), REDE = new THREE.Color('#FF2D20');
function kameraPar(s) {
  const q = s.kamera.q ? QB[s.kamera.q] : fokusQuti(s.kamera.f); const [x0, x1, y0, y1, z0, z1] = q;
  const Z = s.kamera.plan === 'y' ? ZY : ZT, kx = s.kamera.plan === 'y' ? 0.86 : 0.92;
  const tx = (x0 + x1) / 2, ty = (y0 + y1) / 2, tz = (z0 + z1) / 2;
  const dV = ((y1 - y0) / 2) / (TANV * (Z.bottom - Z.top) / H), dH = ((x1 - x0) / 2) / (TANH * kx);
  return { t: [tx, ty, tz], dist: Math.max(dV, dH) * 1.02 + (z1 - z0) / 2, az: s.kamera.az ?? 0, el: s.kamera.el ?? 9, q, Z };
}
// orbit (°/s): yaqin 7, o'rta 4, umumiy 2,5 — yo'nalish navbatma-navbat; har bo'lakda sekin itarib kirish
SB.forEach((s, i) => { s.kp = kameraPar(s); s.sp = (i % 2 ? -1 : 1) * ({ y: 7, o: 4, u: 2.5 }[s.kamera.plan] ?? 3); s.push = s.kamera.plan === 'y' ? 0.12 : 0.05; });
const qPts = (q) => { const p = []; for (const x of [q[0], q[1]]) for (const y of [q[2], q[3]]) for (const z of [q[4], q[5]]) p.push(new THREE.Vector3(x, y, z)); return p; };
SB.forEach((s) => { s.pts = qPts(s.kp.q); });
const HLB = SB.filter((s) => s.hl); HLB.forEach((s, k) => { s.hb = k < HLB.length - 1 ? HLB[k + 1].a : END + 1; });
const fazaOl = (i) => { for (let j = i; j >= 0; j--) if (SB[j].faza) return SB[j].faza; return ['', 'k']; };
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------- matn qatlami ----------------
const ov = document.getElementById('ov');
const el = (cls, html, p = ov) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; p.appendChild(e); return e; };
const kick = el('kick', `<span></span>${KICK}`), faza = el('faza', '');
const HL = HLB.map((s) => ({ a: s.a, b: s.hb, e: el('h', `<span class="ln"><span>${s.hl[0]}</span></span><span class="ln"><span>${s.hl[1]}</span></span>`) }));
P_.forEach((p) => { p.chip = el('chip', `<b>${p.nom}</b><i></i>`); p.tag = el('tag', `<small>NARX</small><b>${p.narx}</b>`); p.bm = el('bm', ''); });
const dl = el('dl', '≥ 0,5 bar');
const panel = el('panel', '<small></small><b></b>'), manba = el('manba', MANBA);
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H }; };

const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; r(tx); })); scene.environment = env; scene.environmentIntensity = 0.55;
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.4, distanceFalloff: 1.0, intensity: 1.8, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#3a2c20'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.35, luminanceThreshold: 0.9, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.06 }), new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.22, offset: 0.4 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['800 40px Manrope', '700 40px Manrope', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HL.forEach((h) => { h.e.style.opacity = 1; let fs = 104; const sp = [...h.e.querySelectorAll('.ln>span')]; while (fs > 64 && Math.max(...sp.map((x) => x.offsetWidth)) > 950) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}

function setT(t) {
  const i = bolak(t), S = SB[i], O = SB[Math.max(0, i - 1)];
  const w = i === 0 ? 1 : ramp(t, S.a, S.a + 0.9);
  const hol = (key, def = 0) => lerp(qiy(O, key, def), qiy(S, key, def), w);
  // --- buyumlar: xira, shaffoflik ---
  P_.forEach((p, k) => {
    const xi = lerp(ichida(O.xira, k) ? 1 : 0, ichida(S.xira, k) ? 1 : 0, w);
    p.base.forEach(({ m, c }) => m.color.copy(c).lerp(FON, 0.7 * xi)); p.xi = xi;
    const ic = lerp(ichida(O.ichi, k) ? 1 : 0, ichida(S.ichi, k) ? 1 : 0, w);
    const op = 1 - 0.84 * ic; [p.M.shell, p.M.shell2].forEach((m) => { m.opacity = op; m.depthWrite = op > 0.97; });
    p.M.glass.opacity = 1 - 0.9 * ic; p.M.glass.depthWrite = ic < 0.03;
    p.g.userData.qobiq.forEach((o) => { o.castShadow = ic < 0.3; }); p.ic = ic;
  });
  // --- v5: gapirilayotgan qism qizil ---
  Object.entries(QIZIL).forEach(([k, ms]) => { const h = lerp(ichida(O.qizil, k) ? 1 : 0, ichida(S.qizil, k) ? 1 : 0, w);
    ms.forEach((m) => { m.color.lerp(RED, 0.75 * h); m.emissive.copy(REDE); m.emissiveIntensity = 0.3 * h; if (m.transparent && m.userData.op0 == null) m.userData.op0 = m.opacity; if (m.userData.op0 != null) m.opacity = m.userData.op0 + 0.35 * h; }); });
  // --- yarim avtomat: suv sathi, quyish, tashish ---
  const Y = P_[0].g.userData; const s0 = hol('suv0');
  Y.suv.visible = s0 > 0.01; Y.suv.scale.y = Math.max(0.001, s0 * Y.t0h); Y.suv.position.y = Y.t0b + s0 * Y.t0h / 2;
  Y.kiy.children.forEach((o, j) => { o.position.y = Y.t0b + 0.05 + s0 * Y.t0h * (0.55 + 0.15 * Math.sin(t * 1.6 + j)); o.rotation.y = t * 0.6 + j; });
  const quy = S.quy ? win(t, S.a + 0.3, S.a + 2.4, 0.25, 0.3) : 0; Y.oqim.visible = quy > 0.02;
  if (Y.oqim.visible) { const top = P_[0].h + 0.45, bot = Y.t0b + s0 * Y.t0h; Y.oqim.scale.set(quy, top - bot, quy); Y.oqim.position.set(Y.x0 + 0.04, (top + bot) / 2, 0.02); }
  const tp = S.tashi ? ramp(t, S.a + 2.0, S.b - 0.4) : 0; Y.toda.visible = Boolean(S.tashi) && t > S.a + 1.9 && tp < 0.999;
  if (Y.toda.visible) { const x = lerp(Y.x0, Y.x1, tp), y = lerp(Y.t0b + s0 * Y.t0h + 0.03, Y.t0b + 0.12, tp) + Math.sin(Math.PI * tp) * 0.42; Y.toda.position.set(x, y, 0.02); Y.toda.rotation.z = tp * 2.5; }
  // --- avtomat: suv, baraban, TEN, displey ---
  const A = P_[1].g.userData; const s1 = hol('suv1');
  A.suv.visible = s1 > 0.01; A.suv.scale.y = Math.max(0.001, s1); A.suv.position.y = A.yc - A.br + A.suvH * s1 / 2 + 0.01;
  // baraban burchagi: aylanish tezligi integrali (bo'laklar bo'yicha) — sakrashsiz
  let ang = 0; for (let j = 0; j <= i; j++) { const B0 = SB[j], a0 = B0.a, b0 = j === i ? t : B0.b; ang += qiy(B0, 'aylan') * Math.max(0, b0 - a0) * 2.2; }
  A.drum.rotation.z = -ang;
  const isit = hol('isit'); P_[1].M.ten.emissiveIntensity = isit * (2.2 + 0.4 * Math.sin(t * 6));
  const xt = hol('xato'); P_[1].M.disp.emissiveIntensity = xt * (Math.sin(t * 9) > 0 ? 2.6 : 0.6); P_[1].M.disp.opacity = Math.max(xt, 1 - 0.85 * P_[1].ic);
  // --- kran: tomchilar shlang bo'ylab (oqim kuchi), manometr strelkasi ---
  const kv = lerp(O.bosim ? 1 : 0, S.bosim ? 1 : 0, w); kran.visible = shlang.visible = kv > 0.02; kran.scale.setScalar(Math.max(0.001, kv)); 
  const oq = hol('oqim');
  let fz = 0; for (let j = 0; j <= i; j++) { const B0 = SB[j], b0 = j === i ? t : B0.b; fz += qiy(B0, 'oqim') * Math.max(0, b0 - B0.a) * 0.45; }
  tomchi.forEach((s, j) => { const u = (fz + j / tomchi.length) % 1; s.visible = kv > 0.5 && oq > 0.05 && (oq > 0.5 || j % 4 === 0); s.position.copy(shlangYol.getPointAt(u)); });
  strel.rotation.z = lerp(-1.1, 0.9, cl(oq)); strel.position.set(Math.sin(-strel.rotation.z) * 0.02, 1.22 + Math.cos(strel.rotation.z) * 0.02, 0.045);
  // --- kamera ---
  const KAa = O.kp, KBb = S.kp; const da = (t - (S.a + S.b) / 2) * S.sp, dOld = (t - (O.a + O.b) / 2) * O.sp;
  const pr = (B) => 1 + B.push / 2 - B.push * sm((t - B.a) / Math.max(0.5, B.b - B.a));
  const tg = [0, 1, 2].map((j) => lerp(KAa.t[j], KBb.t[j], w)), dist = lerp(KAa.dist * pr(O), KBb.dist * pr(S), w), az = lerp(KAa.az + dOld, KBb.az + da, w) * D2R, elv = lerp(KAa.el, KBb.el, w) * D2R;
  const br = 1 + Math.sin(t * 0.9) * 0.004;
  cam.position.set(tg[0] + Math.sin(az) * Math.cos(elv) * dist * br, tg[1] + Math.sin(elv) * dist * br, tg[2] + Math.cos(az) * Math.cos(elv) * dist * br);
  cam.lookAt(tg[0], tg[1], tg[2]); cam.updateMatrixWorld();
  const KA = kadrlaHisob(cam, W, H, [{ pts: O.pts }], { zona: O.kp.Z, markaz: true, maxS: 3 }), KB = kadrlaHisob(cam, W, H, [{ pts: S.pts }], { zona: S.kp.Z, markaz: true, maxS: 3 });
  qolla(cam, W, H, aralash(KA, KB, w)); scene.updateMatrixWorld(true);
  composer.render();
  // --- matn ---
  kick.style.opacity = win(t, 0.02, END + 1, 0.2);
  HL.forEach((h, k) => { const o = k === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('.ln>span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - h.a - j * 0.12) / 0.4)) * (k === 0 ? 0 : 110)}%)`; }); });
  const FZ = fazaOl(i); if (faza.dataset.k !== FZ[0]) { faza.dataset.k = FZ[0]; faza.textContent = FZ[0]; faza.className = 'faza ' + FZ[1]; }
  faza.style.opacity = 1; faza.style.left = 64 + kick.offsetWidth + 14 + 'px';
  P_.forEach((p, k) => {
    const top = P(new THREE.Vector3(p.x, p.ustki + 0.12, 0)), bot = P(new THREE.Vector3(p.x, 0, p.r));
    const nO = korin(t, i, 'nom', k);
    p.chip.style.opacity = nO; p.chip.style.left = top.x + 'px'; p.chip.style.top = Math.max(668, top.y - 30) + 'px';
    const bg = S.belgi?.[k]; const bk = bg ? cl((t - S.a - 0.4) / 0.25) : 0;
    p.chip.className = 'chip' + (bk > 0.5 ? (bg === 'ok' ? ' g' : ' r') : ''); p.chip.querySelector('i').textContent = bk > 0.5 ? (bg === 'ok' ? '✓' : '✕') : '';
    p.chip.style.transform = `translate(-50%,-50%) scale(${1 + 0.12 * Math.sin(Math.PI * cl((t - S.a - 0.4) / 0.35)) * (bg ? 1 : 0)})`;
    const yq = S.yorliq?.[k]; const yO = yq ? win(t, S.a + 0.35, S.b, 0.25, 0.15) * (S.kamera.plan === 'y' ? 1 : nO) : 0;
    if (yq && p.bm.dataset.k !== `${i}`) { p.bm.dataset.k = `${i}`; p.bm.textContent = yq[0]; p.bm.className = 'bm ' + yq[1]; }
    if (S.kamera.plan === 'y') { const q = S.kp.q; let my = Infinity, sx = 0; for (const pt of S.pts) { const e = P(pt); my = Math.min(my, e.y); sx += e.x; } p.bm.style.left = Math.min(860, Math.max(220, sx / S.pts.length)) + 'px'; p.bm.style.top = Math.max(676, Math.min(1380, my - 58)) + 'px'; p.bm.classList.add('katta'); }
    else { p.bm.style.left = top.x + 'px'; p.bm.style.top = Math.max(668, top.y - 30) + 44 + 'px'; p.bm.classList.remove('katta'); }
    p.bm.style.opacity = yO;
    const tO = korin(t, i, 'narx', k, 0.25); p.tag.style.opacity = tO; p.tag.style.left = bot.x + 'px'; p.tag.style.top = Math.min(1240, bot.y + 18) + 'px';
    p.tag.style.transform = `translate(-50%,0) scale(${i > 0 && ichida(SB[i - 1].narx, k) ? 1 : 0.6 + 0.4 * back((t - S.a - 0.25) / 0.35)})`;
  });
  const dO = S.bosim ? win(t, S.a + 0.5, S.b, 0.3, 0.2) : 0; dl.style.opacity = dO;
  if (dO > 0) { const q = P(new THREE.Vector3(kran.position.x, 1.22, kran.position.z + 0.05)); dl.style.left = Math.max(140, q.x - 190) + 'px'; dl.style.top = Math.min(1320, Math.max(680, q.y - 70)) + 'px'; dl.textContent = (S.oqim ?? 0) < 0.5 ? '< 0,5 bar' : '≥ 0,5 bar'; dl.style.background = (S.oqim ?? 0) < 0.5 ? '#F04438' : '#F79009'; }
  const pO = S.panel ? win(t, S.a + 0.3, S.b, 0.25, 0.15) : 0; panel.style.opacity = pO;
  if (S.panel && panel.dataset.k !== String(i)) { panel.dataset.k = String(i); panel.querySelector('small').textContent = S.panel[0]; panel.querySelector('b').textContent = S.panel[1]; }
  manba.style.opacity = S.manba ? win(t, S.a + 0.4, END + 1, 0.3) : 0;
}
function korin(t, i, key, k, d = 0) {
  const S = SB[i]; if (!ichida(S[key], k)) return 0;
  const oldin = i > 0 && ichida(SB[i - 1][key], k), keyin = i < SB.length - 1 && ichida(SB[i + 1][key], k);
  return (oldin ? 1 : cl((t - S.a - d) / 0.2)) * (keyin || i === SB.length - 1 ? 1 : cl((S.b - t) / 0.15));
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
