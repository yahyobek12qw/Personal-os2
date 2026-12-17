// Texnika — «Buyum vitrina 3D» (v2, 2026-11-26). Yo'nalish (egasi): uy jihozlari va ro'zg'or buyumlarini TANLASH.
// Bosh qahramon — buyumning o'zi: 1–3 variant podiumda yonma-yon, nom chipi, narx yorlig'i, baho (✓ aynan / ✕ kichik / ! ortiqcha),
// sm o'lcham chiziqlari, eshigi ochiladigan muzlatgich (ichi ko'rinadi), pastki xulosa paneli. Yorug' studiya, uzluksiz kamera.
// Matn zonasi (zona.js): sarlavha 288–620, buyum + yorliqlar 650–1330, panel 1352–1432, pastki 480 px bo'sh.
// YANGI VIDEODA FAQAT «SSENARIY QISMI» o'zgaradi: KICK, MAHSULOT, SAHNA, MANBA (+ vo/vitrina-vaqt.js: window.VT, window.DUR).
// TAQIQ (egasi 2026-11-26): buyum o'z xonasidan tashqarida, tepadan qiyshiq reja, zigzag yo'l chiziqlari, ekranda formula, bir kadrda > 3 raqam.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdr from '../node_modules/@pmndrs/assets/hdri/apartment.exr.js';
import { kadrlaHisob, qolla, aralash } from './zona.js';

// ============================ SSENARIY QISMI (yangi videoda faqat shu blok) ============================
// NAMUNA: «4 kishilik oilaga necha litrli muzlatgich?» — raqamlar faqat namuna; har videoda o'z manbasidan (bozor-2026-11.md) olinadi.
const KICK = 'MUZLATGICH · TANLOV';
// tur: muzlatgich | kir | konditsioner | televizor | plita | quti ;  olcham: [eni, bo'yi, chuqurligi] sm (televizor: [dyuym]);
// baho: ok (✓, yashil) | kam (✕, qizil) | ortiq (!, to'q sariq) | null ; bahoMatn — chip ostidagi 1 so'z
const MAHSULOT = [
  { tur: 'muzlatgich', olcham: [55, 150, 60], nom: '200 L', narx: '~4,0 mln', baho: 'kam', bahoMatn: 'kichik' },
  { tur: 'muzlatgich', olcham: [60, 185, 65], nom: '300 L', narx: '~6,0 mln', baho: 'ok', bahoMatn: 'aynan' },
  { tur: 'muzlatgich', olcham: [70, 200, 72], nom: '450 L', narx: '~8,0 mln', baho: 'ortiq', bahoMatn: 'ortiqcha' },
];
// SAHNA: har bo'lak VT[gap] boshlanishida kiradi. kamera: f — fokus (indeks yoki 'hammasi'), az — burchak ° (0 = old, + o'ngdan),
// el — balandlik °. Ko'rinadi: nom/narx/baho — indekslar; ketma — baho chiplari bo'lak davomida birin-ketin; olcham — indeks
// (sm chiziqlari); och — eshigi ochiladigan indekslar (muzlatgich ichi); xira — xiralashtiriladigan indekslar;
// panel — [kichik yorliq, matn] pastki xulosa; manba — oxirgi bo'lakda manba qatori. Bir kadrda ≤ 3 raqam!
const SAHNA = [
  { gap: 0, hl: ['Eng kattasini olsangiz —', '<b class="r">ortiqcha 2 mln?</b>'], faza: ['SAVOL', 'k'], kamera: { f: 'hammasi', az: -16, el: 8 }, nom: [0, 1, 2] },
  { gap: 1, hl: ['Ko‘pchilik', '<b class="y">eng kattasini oladi</b>'], faza: ['ODAT', 'y'], kamera: { f: 2, az: -26, el: 7 }, nom: [2], narx: [2] },
  { gap: 2, hl: ['4 kishilik oilaga', '<b class="g">250–300 litr</b>'], faza: ['QO‘LLANMA', 'g'], kamera: { f: 'hammasi', az: 12, el: 9 }, nom: [0, 1, 2], panel: ['QO‘LLANMA', '1 kishi ~100 L, har biri +50 L'] },
  { gap: 3, hl: ['450 litr —', '<b class="r">yarim bo‘sh turadi</b>'], faza: ['ORTIQCHA', 'r'], kamera: { f: 2, az: -24, el: 9 }, nom: [2], narx: [2], och: [2], xira: [0, 1] },
  { gap: 4, hl: ['Uch variant:', '<b class="g">qaysi biri sizniki?</b>'], faza: ['TANLOV', 'g'], kamera: { f: 'hammasi', az: -6, el: 9 }, nom: [0, 1, 2], baho: [0, 1, 2], ketma: true },
  { gap: 5, hl: ['300 litr —', '<b class="g">~6 mln so‘m</b>'], faza: ['NARX', 'g'], kamera: { f: 1, az: -20, el: 8 }, nom: [1], narx: [1], baho: [1], olcham: 1, xira: [0, 2], panel: ['4 KISHIGA', '300 L · ~6 mln so‘m'] },
  { gap: 6, hl: ['Oilangiz', '<b class="y">necha kishi?</b>'], faza: ['SAVOL', 'k'], kamera: { f: 'hammasi', az: 4, el: 9 }, nom: [0, 1, 2], baho: [0, 1, 2], manba: true },
];
const MANBA = 'Qo‘llanma: IKEA, Liebherr · Narx: texnomart.uz, noyabr 2026 · boshlang‘ich narx';
// =========================================================================================================

const W = 1080, H = 1920, PR = +(new URLSearchParams(location.search).get('pr') || 0.72);
const VT = window.VT, END = window.DUR;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); }, back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
const ramp = (t, a, b) => sm((t - a) / (b - a));
const D2R = Math.PI / 180;

// ---------------- sahna ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // r182+: PCFSoftShadowMap olib tashlangan, three baribir PCF'ga o'tkazardi (ko'rinish o'zgarmaydi)
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('stage').prepend(renderer.domElement);
const FON = new THREE.Color('#E9E1D6');
const scene = new THREE.Scene(); scene.background = FON;
const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
const std = (o) => new THREE.MeshStandardMaterial(o);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: '#5a4632', opacity: 0.16 })); // ufq chizig'i yo'q — faqat soya floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const box = (w, h, d, m, x, y, z, parent, r = 0) => { const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const cyl = (r, h, m, x, y, z, parent, seg = 40) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

// ---------------- buyumlar (har biri: Group, old tomoni +z, markazi x=0,z=0, pol y=0; o'lcham — metr) ----------------
// Har buyum o'z materiallarini oladi (xiralashtirish uchun). Yangi tur kerak bo'lsa — shu ro'yxatga oddiy geometriyadan qo'shiladi.
function mat() {
  return {
    white: std({ color: '#F5F6F7', roughness: 0.32 }), inox: std({ color: '#C9CDD1', roughness: 0.28, metalness: 0.85 }), black: std({ color: '#17191C', roughness: 0.45 }),
    glass: std({ color: '#20262E', roughness: 0.08, metalness: 0.4 }), inner: std({ color: '#EEF3F6', roughness: 0.6, emissive: '#DDE9F2', emissiveIntensity: 0.35 }),
    shelf: std({ color: '#FFFFFF', roughness: 0.15, transparent: true, opacity: 0.55 }), oak: std({ color: '#B98A5A', roughness: 0.6 }),
    a: std({ color: '#E0352B', roughness: 0.5 }), b: std({ color: '#0E9F5E', roughness: 0.5 }), c: std({ color: '#F2C14E', roughness: 0.5 }), d: std({ color: '#F7F3EA', roughness: 0.5 }),
  };
}
const QURUVCHI = {
  muzlatgich(w, h, d, M) { // pastki muzlatkichli 2 kamerali; yuqori eshik ochiladi (g.userData.eshik), ichida javonlar va oz mahsulot
    const g = new THREE.Group(); const t = 0.035, ft = 0.05, ust = h * 0.6, ost = h - ust; // ust — sovutgich bo'limi balandligi
    box(w, t, d - ft, M.white, 0, t / 2, -ft / 2, g); box(w, t, d - ft, M.white, 0, h - t / 2, -ft / 2, g); // pol, tom
    box(t, h, d - ft, M.white, -w / 2 + t / 2, h / 2, -ft / 2, g); box(t, h, d - ft, M.white, w / 2 - t / 2, h / 2, -ft / 2, g); box(w, h, t, M.white, 0, h / 2, -d / 2 + t / 2, g);
    box(w - 2 * t, h - 2 * t, 0.01, M.inner, 0, h / 2, -d / 2 + t + 0.006, g); box(w - 2 * t, t, d - ft - t, M.white, 0, ost, -ft / 2 + t / 2, g); // ichki orqa, ajratgich
    for (const s of [0.27, 0.52, 0.76]) box(w - 2 * t - 0.01, 0.012, d - ft - t - 0.04, M.shelf, 0, ost + ust * s, -ft / 2 + t / 2 - 0.01, g);
    // oz mahsulot (yarim bo'sh): pastki javonda 3 ta, o'rtada 1 ta
    const iw = w - 2 * t; const y1 = ost + 0.012, y2 = ost + ust * 0.27 + 0.006;
    box(iw * 0.22, 0.12, 0.16, M.a, -iw * 0.28, y1 + 0.06, -0.02, g, 0.01); box(iw * 0.18, 0.18, 0.14, M.c, -iw * 0.02, y1 + 0.09, -0.04, g, 0.01); cyl(0.04, 0.24, M.b, iw * 0.25, y1 + 0.12, -0.05, g, 16);
    box(iw * 0.3, 0.09, 0.2, M.d, iw * 0.12, y2 + 0.045, -0.03, g, 0.01);
    // muzlatkich (pastki) old paneli + tutqich
    box(w, ost - 0.012, ft, M.white, 0, (ost - 0.012) / 2, d / 2 - ft / 2, g, 0.012); box(0.02, Math.min(0.3, ost * 0.5), 0.03, M.inox, w / 2 - 0.06, ost * 0.62, d / 2 + 0.015, g);
    // yuqori eshik — o'ng ilmoq (pivot) atrofida ochiladi
    const e = new THREE.Group(); e.position.set(w / 2, 0, d / 2 - ft); g.add(e);
    box(w, ust - 0.006, ft, M.white, -w / 2, ost + ust / 2, ft / 2, e, 0.012); box(0.02, Math.min(0.45, ust * 0.4), 0.03, M.inox, -w + 0.06, ost + 0.2 + Math.min(0.45, ust * 0.4) / 2, ft + 0.015, e);
    for (const s of [0.25, 0.55]) box(w - 0.12, 0.07, 0.08, M.shelf, -w / 2, ost + ust * s, -0.04, e); // eshik javonlari
    g.userData.eshik = e; return g;
  },
  kir(w, h, d, M) { // old yuklanadigan kir mashina: baraban eshigi (halqa + shisha), boshqaruv paneli
    const g = new THREE.Group(); box(w, h, d, M.white, 0, h / 2, 0, g, 0.02);
    const r = Math.min(w, h) * 0.33; const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 16, 48), M.inox); ring.position.set(0, h * 0.44, d / 2 + 0.01); ring.castShadow = true; g.add(ring);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 48), M.glass); gl.position.set(0, h * 0.44, d / 2 + 0.012); g.add(gl);
    box(w - 0.04, h * 0.13, 0.012, M.inox, 0, h - h * 0.085, d / 2 + 0.002, g); const k = cyl(0.035, 0.03, M.inox, w * 0.28, h - h * 0.085, d / 2 + 0.02, g, 24); k.rotation.x = Math.PI / 2;
    box(w * 0.22, h * 0.05, 0.01, M.black, -w * 0.05, h - h * 0.085, d / 2 + 0.01, g); box(w * 0.2, h * 0.09, 0.01, M.inox, -w * 0.32, h - h * 0.085, d / 2 + 0.01, g);
    return g;
  },
  konditsioner(w, h, d, M) { // devordagi ichki blok: ko'rgazma devori bo'lagi + blok (1,9 m balandlikda)
    const g = new THREE.Group(); const dw = Math.max(1.2, w + 0.5), dh = 2.3; box(dw, dh, 0.1, std({ color: '#F1ECE4', roughness: 0.9 }), 0, dh / 2, -0.05, g);
    const y = 1.85; box(w, h, d, M.white, 0, y, d / 2, g, 0.04); box(w - 0.08, 0.02, 0.02, M.inox, 0, y - h / 2 + 0.06, d + 0.005, g); box(0.06, 0.015, 0.005, M.black, w * 0.3, y + h * 0.15, d + 0.002, g);
    g.userData.ustki = y + h / 2; return g;
  },
  televizor(dy, _h, _d, M) { // dy — diagonal (dyuym); tumba ustida
    const g = new THREE.Group(); const dm = dy * 0.0254, tw = dm * 0.8716, th = dm * 0.4903; const tb = Math.max(1.2, tw * 0.9);
    box(tb, 0.42, 0.4, M.oak, 0, 0.21, 0, g, 0.01); box(0.24, 0.06, 0.16, M.black, 0, 0.45, 0, g); box(0.05, 0.12, 0.04, M.black, 0, 0.5, -0.02, g);
    box(tw, th, 0.03, M.black, 0, 0.56 + th / 2, 0, g, 0.006); box(tw - 0.02, th - 0.02, 0.005, M.glass, 0, 0.56 + th / 2, 0.016, g);
    g.userData.ustki = 0.56 + th; g.userData.en = Math.max(tw, tb); return g;
  },
  plita(w, h, d, M) { // erkin turuvchi gaz plita, duxovka bilan
    const g = new THREE.Group(); box(w, h, d, M.white, 0, h / 2, 0, g, 0.015); box(w * 0.82, h * 0.47, 0.015, M.glass, 0, h * 0.49, d / 2 + 0.002, g); box(w * 0.72, 0.02, 0.02, M.inox, 0, h * 0.79, d / 2 + 0.015, g);
    box(w - 0.02, 0.012, d - 0.02, M.black, 0, h + 0.006, 0, g);
    for (const [x, z, r] of [[-0.14, -0.13, 0.05], [0.14, -0.13, 0.04], [-0.14, 0.13, 0.04], [0.14, 0.13, 0.055]]) cyl(r * (w / 0.6), 0.025, M.inox, x * (w / 0.6), h + 0.018, z * (d / 0.6), g, 20);
    for (let i = 0; i < 4; i++) box(0.03, 0.03, 0.02, M.black, -w * 0.3 + i * w * 0.2, h * 0.93, d / 2 + 0.01, g);
    return g;
  },
  quti(w, h, d, M) { const g = new THREE.Group(); box(w, h, d, M.white, 0, h / 2, 0, g, 0.02); return g; },
};

// ---------------- vitrina: podiumlar va buyumlar ----------------
const POD_H = 0.06;
const P_ = MAHSULOT.map((m) => {
  const M = mat(); const [a, b, c] = m.olcham; const tv = m.tur === 'televizor';
  const w = tv ? 0 : a / 100, h = tv ? 0 : b / 100, d = tv ? 0 : c / 100;
  const g = (QURUVCHI[m.tur] || QURUVCHI.quti)(tv ? a : w, h, d, M);
  const en = g.userData.en || (m.tur === 'konditsioner' ? Math.max(1.2, w + 0.5) : w), chuq = tv ? 0.4 : m.tur === 'konditsioner' ? 0.4 : d;
  const ustki = (g.userData.ustki || h) + POD_H;
  const base = Object.values(M).map((x) => ({ m: x, c: x.color.clone() }));
  return { ...m, M, base, g, w, h, d, en, chuq, ustki };
});
const GAP = 0.45; let X = 0; const jami = P_.reduce((s, p) => s + p.en, 0) + GAP * (P_.length - 1);
P_.forEach((p) => {
  p.x = -jami / 2 + X + p.en / 2; X += p.en + GAP;
  const root = new THREE.Group(); root.position.set(p.x, 0, 0); scene.add(root); p.root = root;
  const r = Math.max(p.en, p.chuq) * 0.62 + 0.12; p.r = r;
  const pod = cyl(r, POD_H, std({ color: '#F6F1EA', roughness: 0.7 }), 0, POD_H / 2, 0, root, 64); pod.castShadow = false;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.018, 12, 96), new THREE.MeshBasicMaterial({ color: '#12B76A', transparent: true, opacity: 0 })); ring.rotation.x = Math.PI / 2; ring.position.y = POD_H + 0.004; root.add(ring); p.ring = ring;
  p.g.position.y = POD_H; root.add(p.g);
});
// o'lcham chiziqlari (bitta to'plam, kerakli buyumga ko'chiriladi): eni (old-past) va bo'yi (o'ng-old qirra)
const dimM = new THREE.MeshBasicMaterial({ color: '#F79009', transparent: true, depthTest: false });
const dimEn = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.012), dimM), dimBoy = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1, 0.012), dimM);
const tick = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.012), dimM));
[dimEn, dimBoy, ...tick].forEach((m) => { m.renderOrder = 9; m.visible = false; scene.add(m); });

// ---------------- yorug'lik ----------------
const sun = new THREE.DirectionalLight('#FFF1DE', 2.4); sun.position.set(-3.5, 7.5, 5.5); sun.target.position.set(0, 0.8, 0); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 25 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun);
const fill = new THREE.DirectionalLight('#E6EEFF', 0.8); fill.position.set(6, 4, 7); scene.add(fill);
scene.add(new THREE.HemisphereLight('#FFF8EE', '#B8A894', 0.6));

// ---------------- vaqt jadvali ----------------
const SB = SAHNA.map((s, i) => ({ ...s, a: i === 0 ? 0 : Math.max(0, (VT[s.gap]?.s ?? 0) - 0.2) }));
SB.forEach((s, i) => { s.b = i < SB.length - 1 ? SB[i + 1].a : END + 1; });
const bolak = (t) => { let i = 0; while (i < SB.length - 1 && t >= SB[i + 1].a) i++; return i; };
const ichida = (arr, i) => Array.isArray(arr) && arr.includes(i);

// ---------------- kamera ----------------
const TANV = Math.tan(cam.fov / 2 * D2R), TANH = TANV * W / H;
const ZT = { top: 650, bottom: 1330 };
function fokusQuti(f) { // [x0,x1,y0,y1,z0,z1] — yorliqlar joyi bilan (tepada nom chipi, pastda narx)
  const L = f === 'hammasi' ? P_ : [P_[f]];
  const x0 = Math.min(...L.map((p) => p.x - Math.max(p.en / 2, p.r))) - 0.05, x1 = Math.max(...L.map((p) => p.x + Math.max(p.en / 2, p.r))) + 0.05;
  const y1 = Math.max(...L.map((p) => p.ustki)) + 0.42, z0 = -Math.max(...L.map((p) => p.r)), z1 = Math.max(...L.map((p) => p.r));
  return [x0, x1, -0.32, y1, z0, z1];
}
function kameraPar(s) {
  const q = fokusQuti(s.kamera.f); const [x0, x1, y0, y1, z0, z1] = q;
  const tx = (x0 + x1) / 2, ty = (y0 + y1) / 2, tz = (z0 + z1) / 2;
  const dV = ((y1 - y0) / 2) / (TANV * (ZT.bottom - ZT.top) / H), dH = ((x1 - x0) / 2) / (TANH * 0.92);
  return { t: [tx, ty, tz], dist: Math.max(dV, dH) * 1.02 + (z1 - z0) / 2, az: s.kamera.az ?? 0, el: s.kamera.el ?? 9, q };
}
SB.forEach((s, i) => { s.kp = kameraPar(s); s.sp = (i % 2 ? -1 : 1) * 0.7; });
const qPts = (q) => { const p = []; for (const x of [q[0], q[1]]) for (const y of [q[2], q[3]]) for (const z of [q[4], q[5]]) p.push(new THREE.Vector3(x, y, z)); return p; };
SB.forEach((s) => { s.pts = qPts(s.kp.q); });
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------- matn qatlami ----------------
const ov = document.getElementById('ov');
const el = (cls, html, p = ov) => { const e = document.createElement('div'); e.className = cls; if (html != null) e.innerHTML = html; p.appendChild(e); return e; };
const kick = el('kick', `<span></span>${KICK}`), faza = el('faza', '');
const HL = SB.map((s) => ({ a: s.a, b: s.b, e: el('h', `<span class="ln"><span>${s.hl[0]}</span></span><span class="ln"><span>${s.hl[1]}</span></span>`) }));
const BH = { ok: ['✓', 'g'], kam: ['✕', 'r'], ortiq: ['!', 'y'] };
P_.forEach((p) => {
  p.chip = el('chip', `<b>${p.nom}</b><i></i>`); p.tag = el('tag', `<small>NARX</small><b>${p.narx}</b>`);
  p.bm = el('bm', p.bahoMatn || '');
});
const dl = [el('dl', ''), el('dl', '')];
const panel = el('panel', '<small></small><b></b>'), manba = el('manba', MANBA);
const v3 = new THREE.Vector3(); const P = (p) => { v3.copy(p).project(cam); return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H }; };

// ---------------- render ----------------
const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 });
async function main() {
  const env = await new Promise((r) => new EXRLoader().load(hdr, (tx) => { tx.mapping = THREE.EquirectangularReflectionMapping; r(tx); })); scene.environment = env; scene.environmentIntensity = 0.55;
  composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.4, distanceFalloff: 1.0, intensity: 1.8, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#3a2c20'); composer.addPass(ao);
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.2, luminanceThreshold: 1.0, mipmapBlur: true }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.06 }), new BrightnessContrastEffect({ contrast: 0.06 }), new VignetteEffect({ darkness: 0.22, offset: 0.4 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  await Promise.all(['800 40px Manrope', '700 40px Manrope', '700 30px "JetBrains Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  HL.forEach((h) => { h.e.style.opacity = 1; let fs = 104; const sp = [...h.e.querySelectorAll('.ln>span')]; while (fs > 64 && Math.max(...sp.map((x) => x.offsetWidth)) > 950) { fs -= 4; h.e.style.fontSize = fs + 'px'; } h.e.style.opacity = 0; });
  window.setT = setT; setT(0); setT(0); window.READY = true;
}

function setT(t) {
  const i = bolak(t), S = SB[i], O = SB[Math.max(0, i - 1)];
  const w = i === 0 ? 1 : ramp(t, S.a, S.a + 0.9); // oldingi bo'lakdan o'tish
  // --- buyumlar holati ---
  P_.forEach((p, k) => {
    const xNow = ichida(S.xira, k) ? 1 : 0, xOld = ichida(O.xira, k) ? 1 : 0, xi = lerp(xOld, xNow, w);
    p.base.forEach(({ m, c }) => m.color.copy(c).lerp(FON, 0.7 * xi)); p.xi = xi;
    const e = p.g.userData.eshik; if (e) { const oN = ichida(S.och, k) ? 1 : 0, oO = ichida(O.och, k) ? 1 : 0; e.rotation.y = 1.95 * sm(lerp(oO, oN, ramp(t, S.a + 0.2, S.a + 1.4))); }
    const okR = p.baho === 'ok' ? bahoK(t, i, k) : 0; p.ring.material.opacity = 0.95 * okR;
  });
  // --- kamera: bo'laklar orasida parametrlar silliq aralashadi + bo'lak ichida sekin aylanish ---
  const A = O.kp, B = S.kp; const da = (t - S.a) * S.sp, dOld = (t - O.a) * O.sp;
  const tg = [0, 1, 2].map((j) => lerp(A.t[j], B.t[j], w)), dist = lerp(A.dist, B.dist, w), az = lerp(A.az + dOld, B.az + da, w) * D2R, elv = lerp(A.el, B.el, w) * D2R;
  const br = 1 + Math.sin(t * 0.9) * 0.004;
  cam.position.set(tg[0] + Math.sin(az) * Math.cos(elv) * dist * br, tg[1] + Math.sin(elv) * dist * br, tg[2] + Math.cos(az) * Math.cos(elv) * dist * br);
  cam.lookAt(tg[0], tg[1], tg[2]); cam.updateMatrixWorld();
  const KA = kadrlaHisob(cam, W, H, [{ pts: O.pts }], { zona: ZT, markaz: true, maxS: 3 }), KB = kadrlaHisob(cam, W, H, [{ pts: S.pts }], { zona: ZT, markaz: true, maxS: 3 });
  qolla(cam, W, H, aralash(KA, KB, w)); scene.updateMatrixWorld(true);
  // --- o'lcham chiziqlari ---
  const oi = S.olcham, dO = oi != null ? win(t, S.a + 0.5, S.b, 0.3, 0.2) : 0; const op = oi != null ? P_[oi] : null;
  [dimEn, dimBoy, ...tick].forEach((m) => { m.visible = dO > 0.01; }); dimM.opacity = dO;
  if (op && dO > 0.01) {
    const ux = op.x, zf = op.chuq / 2 + 0.14, gw = eo((t - S.a - 0.5) / 0.6), gh = eo((t - S.a - 0.8) / 0.6), hh = op.ustki - POD_H, xr = ux + op.en / 2 + 0.12;
    dimEn.scale.x = Math.max(0.001, op.en * gw); dimEn.position.set(ux, POD_H + 0.02, zf);
    dimBoy.scale.y = Math.max(0.001, hh * gh); dimBoy.position.set(xr, POD_H + hh * gh / 2, op.chuq / 2);
    tick[0].position.set(ux - op.en / 2, POD_H + 0.02, zf); tick[1].position.set(ux + op.en / 2, POD_H + 0.02, zf);
    tick[2].position.set(xr, POD_H, op.chuq / 2); tick[3].position.set(xr, POD_H + hh, op.chuq / 2); tick[2].rotation.z = tick[3].rotation.z = Math.PI / 2;
    const a1 = P(new THREE.Vector3(ux, POD_H + 0.02, zf)), a2 = P(new THREE.Vector3(xr, POD_H + hh / 2, op.chuq / 2));
    dl[0].textContent = `${op.olcham[0]} sm`; dl[1].textContent = `${op.olcham[1]} sm`;
    [[dl[0], a1, gw, 0, 34], [dl[1], a2, gh, 26, 0]].forEach(([e, q, g, ox, oy]) => { e.style.opacity = dO * cl(g * 1.5); e.style.left = Math.min(1000, q.x + ox) + 'px'; e.style.top = Math.min(1320, Math.max(660, q.y + oy)) + 'px'; });
  } else dl.forEach((e) => { e.style.opacity = 0; });
  composer.render();
  // --- matn ---
  kick.style.opacity = win(t, 0.02, END + 1, 0.2);
  HL.forEach((h, k) => { const o = k === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.12, 0.1); h.e.style.opacity = o; if (o > 0) [...h.e.querySelectorAll('.ln>span')].forEach((s, j) => { s.style.transform = `translateY(${(1 - eo((t - h.a - j * 0.12) / 0.4)) * (k === 0 ? 0 : 110)}%)`; }); });
  if (faza.dataset.k !== String(i)) { faza.dataset.k = String(i); faza.textContent = S.faza[0]; faza.className = 'faza ' + S.faza[1]; }
  faza.style.opacity = 1; faza.style.left = 64 + kick.offsetWidth + 14 + 'px';
  // nom chipi (+ baho), baho so'zi, narx yorlig'i — buyum ustida / ostida, zona ichida
  P_.forEach((p, k) => {
    const top = P(new THREE.Vector3(p.x, p.ustki + 0.12, 0)), bot = P(new THREE.Vector3(p.x, 0, p.r));
    const nO = korin(t, i, 'nom', k), bk = bahoK(t, i, k);
    p.chip.style.opacity = nO; p.chip.style.left = top.x + 'px'; p.chip.style.top = Math.max(668, top.y - 30) + 'px';
    const [ic, cc] = BH[p.baho] || ['', '']; p.chip.className = 'chip' + (bk > 0.5 && cc ? ' ' + cc : ''); p.chip.querySelector('i').textContent = bk > 0.5 ? ic : '';
    p.chip.style.transform = `translate(-50%,-50%) scale(${1 + 0.12 * Math.sin(Math.PI * cl((t - bahoT(i, k)) / 0.35)) * (bk > 0 ? 1 : 0)})`;
    p.bm.style.opacity = bk * nO; p.bm.className = 'bm ' + cc; p.bm.style.left = top.x + 'px'; p.bm.style.top = Math.max(668, top.y - 30) + 44 + 'px';
    const tO = korin(t, i, 'narx', k, 0.25); p.tag.style.opacity = tO; p.tag.style.left = bot.x + 'px'; p.tag.style.top = Math.min(1240, bot.y + 18 + (S.olcham === k ? 84 : 0)) + 'px';
    p.tag.style.transform = `translate(-50%,0) scale(${i > 0 && ichida(SB[i - 1].narx, k) ? 1 : 0.6 + 0.4 * back((t - S.a - 0.25) / 0.35)})`;
  });
  const pO = S.panel ? win(t, S.a + 0.3, S.b, 0.25, 0.15) : 0; panel.style.opacity = pO;
  if (S.panel && panel.dataset.k !== String(i)) { panel.dataset.k = String(i); panel.querySelector('small').textContent = S.panel[0]; panel.querySelector('b').textContent = S.panel[1]; }
  manba.style.opacity = S.manba ? win(t, S.a + 0.4, END + 1, 0.3) : 0;
}
// Ko'rinish: qo'shni bo'lakda ham bor bo'lsa — o'chib-yonmaydi (miltillash yo'q)
function korin(t, i, key, k, d = 0) {
  const S = SB[i]; if (!ichida(S[key], k)) return 0;
  const oldin = i > 0 && ichida(SB[i - 1][key], k), keyin = i < SB.length - 1 && ichida(SB[i + 1][key], k);
  return (oldin ? 1 : cl((t - S.a - d) / 0.2)) * (keyin || i === SB.length - 1 ? 1 : cl((S.b - t) / 0.15));
}
// baho chipi qachon ochiladi: ketma bo'lsa — bo'lak davomida birin-ketin (ovozdagi tartib), aks holda bo'lak boshida
function bahoT(i, k) { const S = SB[i]; if (!ichida(S.baho, k)) return 1e9; if (i > 0 && ichida(SB[i - 1].baho, k)) return -1e9; if (!S.ketma) return S.a + 0.3; const n = S.baho.indexOf(k), L = S.baho.length; return S.a + 0.4 + (S.b - S.a - 0.8) * n / L; }
function bahoK(t, i, k) { const T0 = bahoT(i, k); if (T0 > 1e8) return 0; const keyin = i < SB.length - 1 && ichida(SB[i + 1].baho, k); return cl((t - T0) / 0.25) * (keyin || i === SB.length - 1 ? 1 : cl((SB[i].b - t) / 0.15)); }
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
