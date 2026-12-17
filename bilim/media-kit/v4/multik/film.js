// Multik — yangi vizual sinov (2026-11-25). Bitta qulf modeli, ikki uslub (A: yorqin studiya, B: iliq x-ray), uch kadr.
import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Brush, Evaluator, SUBTRACTION, ADDITION, INTERSECTION } from 'three-bvh-csg';
const FONTS = ['700 30px Fredoka', '600 30px Fredoka', '700 30px Inter', '800 30px Inter', '900 30px Fraunces', 'italic 900 30px Fraunces'];
import { EffectComposer, RenderPass, EffectPass, BloomEffect, VignetteEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, DepthOfFieldEffect, BrightnessContrastEffect, HueSaturationEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import hdrStudio from '../node_modules/@pmndrs/assets/hdri/studio.exr.js';
import hdrSunset from '../node_modules/@pmndrs/assets/hdri/sunset.exr.js';
import hdrCity from '../node_modules/@pmndrs/assets/hdri/city.exr.js';
import { OVF } from './overlayFilm.js';
import { kadrla, burchaklar } from './zona.js';

const q = new URLSearchParams(location.search);
const STYLE = 'B';
const SHOT = +(q.get('shot') || 1);
const NOPOST = q.get('nopost') === '1';
const W = 1080, H = 1920;
const A = STYLE === 'A';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.localClippingEnabled = true;
document.getElementById('stage').prepend(renderer.domElement);
renderer.domElement.style.position = 'absolute';

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 80);

// ---------- yordamchilar ----------
const TL = new THREE.TextureLoader();
const loadTex = (url, srgb, rep = [1, 1], rot = 0) => new Promise((res) => TL.load(url, (t) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.rotation = rot; t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; res(t);
}));
const pbr = async (name, rep, rot = 0) => {
  const b = `tex/${name}/${name}_1K-JPG_`;
  const [map, normalMap, roughnessMap] = await Promise.all([loadTex(b + 'Color.jpg', true, rep, rot), loadTex(b + 'NormalGL.jpg', false, rep, rot), loadTex(b + 'Roughness.jpg', false, rep, rot)]);
  return { map, normalMap, roughnessMap };
};
function tinted(tex, tint, lo = 0.5, hi = 1.0) { // rang xaritasini kulrangga o'tkazib, bo'yoq rangiga bo'yaydi (bo'yalgan yog'och)
  const img = tex.image; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d');
  g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); const col = new THREE.Color(tint).convertLinearToSRGB();
  let mn = 255, mx = 0; for (let i = 0; i < d.data.length; i += 16) { const v = (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; if (v < mn) mn = v; if (v > mx) mx = v; }
  for (let i = 0; i < d.data.length; i += 4) { let v = ((d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3 - mn) / (mx - mn); v = lo + (hi - lo) * v; d.data[i] = col.r * 255 * v; d.data[i + 1] = col.g * 255 * v; d.data[i + 2] = col.b * 255 * v; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(tex.repeat); t.rotation = tex.rotation; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function boxUV(geo, s = 1) { // CSG dan keyin UV: normal bo'yicha quti proyeksiyasi
  const p = geo.attributes.position, n = geo.attributes.normal; const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v; if (az >= ax && az >= ay) { u = p.getX(i); v = p.getY(i); } else if (ax >= ay) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getZ(i); }
    uv[i * 2] = u * s; uv[i * 2 + 1] = v * s;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
const ev = new Evaluator(); ev.attributes = ['position', 'normal']; ev.useGroups = true;
const strip = (g) => { const o = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); return o; };
function brush(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) { const b = new Brush(strip(geo), mat); b.position.set(...pos); b.rotation.set(...rot); b.updateMatrixWorld(true); return b; }
const cylY = (r, h, seg = 40) => new THREE.CylinderGeometry(r, r, h, seg);
class Helix extends THREE.Curve { constructor(r, len, turns) { super(); this.r = r; this.len = len; this.turns = turns; } getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * Math.PI * 2; return o.set(t * this.len, Math.cos(a) * this.r, Math.sin(a) * this.r); } }

// ---------- o'lchamlar ----------
const BW = 2.0, BH = 1.7, BD = 0.9, TOPY = BH / 2, BY = -BH / 2;
const SX = 0.62, SR = 0.15, KX = -0.20, HX = 0.38;
const PINY = [0, 1, 2, 3].map((i) => BY + 0.34 + i * 0.19), CH0 = KX, CH1 = KX + 0.68;
const DOORZ = -0.52;

async function main() {
  // ---------- muhit yorug'ligi (HDRI: @pmndrs/assets) ----------
  const env = await new Promise((res) => new EXRLoader().load(A ? hdrStudio : hdrSunset, (t) => { t.mapping = THREE.EquirectangularReflectionMapping; res(t); }));
  scene.environment = env; scene.environmentIntensity = A ? 1.0 : 0.85;
  scene.environmentRotation = new THREE.Euler(0, A ? 1.2 : 2.4, 0);
  scene.background = new THREE.Color(A ? '#3f9be6' : '#12233a');

  const brass = await pbr('Metal007', [0.9, 0.9]);
  const chrome = await pbr('Metal012', [1.2, 1.2]);
  const brushed = await pbr('Metal032', [1, 1]);
  const rust = await pbr('Rust004', [2, 2]);
  const planks = await pbr('Planks012', [0.55, 0.42], Math.PI / 2);

  // ---------- materiallar ----------
  const M = {};
  if (A) {
    M.body = new THREE.MeshPhysicalMaterial({ color: '#f0ae22', metalness: 0.5, roughness: 0.42, normalMap: brass.normalMap, normalScale: new THREE.Vector2(0.1, 0.1), clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 1.25 });
    M.shackle = new THREE.MeshPhysicalMaterial({ color: '#cfd6de', metalness: 0.9, roughness: 0.3, normalMap: chrome.normalMap, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 1.0 });
    M.cut = new THREE.MeshStandardMaterial({ color: '#dea33a', roughness: 0.9, metalness: 0 });
    M.inner = new THREE.MeshStandardMaterial({ color: '#3a2810', roughness: 0.95, metalness: 0 });
    M.plug = new THREE.MeshPhysicalMaterial({ color: '#ffd166', metalness: 0.6, roughness: 0.3 });
    M.plugCut = new THREE.MeshStandardMaterial({ color: '#e0b04a', roughness: 0.8, metalness: 0.1 });
    M.keyPin = new THREE.MeshStandardMaterial({ color: '#f0b93c', metalness: 0.9, roughness: 0.3 });
    M.drvPin = new THREE.MeshStandardMaterial({ color: '#dfe5ec', metalness: 1, roughness: 0.28 });
    M.spring = new THREE.MeshStandardMaterial({ color: '#c9d1da', metalness: 1, roughness: 0.3 });
    M.steel = new THREE.MeshStandardMaterial({ ...brushed, color: '#e6ebf0', metalness: 1, roughness: 0.55 });
    M.water = new THREE.MeshPhysicalMaterial({ color: '#2aa6ff', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.86, emissive: '#1378e0', emissiveIntensity: 0.5, depthWrite: false });
    M.hasp = new THREE.MeshStandardMaterial({ color: '#8fa0b5', metalness: 0.35, roughness: 0.5 });
    M.door = new THREE.MeshStandardMaterial({ map: tinted(planks.map, '#4fb0f8', 0.86, 1.0), normalMap: planks.normalMap, roughness: 0.82, metalness: 0, normalScale: new THREE.Vector2(0.55, 0.55) });
  } else {
    M.body = new THREE.MeshPhysicalMaterial({ color: '#f2a93b', metalness: 0.15, roughness: 0.45, clearcoat: 0.45, clearcoatRoughness: 0.3 });
    M.glass = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0.05, transmission: 1, thickness: 0.05, ior: 1.12, attenuationColor: new THREE.Color('#ffe6b0'), attenuationDistance: 30, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.4 });
    M.cutB = new THREE.MeshStandardMaterial({ color: '#fff1d2', roughness: 0.9, emissive: '#ffe2ae', emissiveIntensity: 0.22 });
    M.shackle = new THREE.MeshPhysicalMaterial({ color: '#e9edf2', metalness: 0.85, roughness: 0.28, clearcoat: 0.4 });
    M.cut = M.cutB; M.inner = new THREE.MeshStandardMaterial({ color: '#b97a2a', roughness: 0.9 });
    M.plug = new THREE.MeshPhysicalMaterial({ color: '#ffcf6e', metalness: 0.1, roughness: 0.3, clearcoat: 0.5 });
    M.plugCut = M.plug;
    M.keyPin = new THREE.MeshPhysicalMaterial({ color: '#ff7a45', roughness: 0.35, clearcoat: 0.6, emissive: '#ff5a1f', emissiveIntensity: 0.18 });
    M.drvPin = new THREE.MeshPhysicalMaterial({ color: '#27c3b0', roughness: 0.35, clearcoat: 0.6, emissive: '#0f9d8c', emissiveIntensity: 0.18 });
    M.spring = new THREE.MeshPhysicalMaterial({ color: '#ff6fa5', roughness: 0.4, clearcoat: 0.5, emissive: '#e23b7c', emissiveIntensity: 0.18 });
    M.steel = new THREE.MeshPhysicalMaterial({ color: '#cfd6de', metalness: 0.8, roughness: 0.3 });
    M.water = new THREE.MeshStandardMaterial({ color: '#39b8ff', roughness: 0.2, metalness: 0, emissive: '#1487e6', emissiveIntensity: 0.55 });
    M.hasp = new THREE.MeshPhysicalMaterial({ color: '#59616d', metalness: 0.7, roughness: 0.4 });
    M.door = new THREE.MeshStandardMaterial({ map: tinted(planks.map, '#3a8c8f', 0.82, 1.0), normalMap: planks.normalMap, roughness: 0.85, metalness: 0, normalScale: new THREE.Vector2(0.6, 0.6) });
  }
  M.hole = new THREE.MeshBasicMaterial({ color: '#07090c' });
  M.rust = new THREE.MeshStandardMaterial({ map: rust.map, normalMap: rust.normalMap, color: '#ffb07a', metalness: 0, roughness: 1, emissive: '#a03a0c', emissiveIntensity: 0.6 });
  M.rubber = new THREE.MeshStandardMaterial({ color: '#e5352b', roughness: 0.55, metalness: 0 });
  M.oil = new THREE.MeshPhysicalMaterial({ color: '#ffb21e', roughness: 0.05, metalness: 0, emissive: '#ff9500', emissiveIntensity: 0.9, clearcoat: 1 });

  // ---------- yorug'lik ----------
  const key = new THREE.DirectionalLight(A ? '#fff4e2' : '#ffd29a', A ? 2.1 : 2.5);
  key.position.set(-3.5, 5.2, 6.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 0.5, far: 25 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 6; key.shadow.blurSamples = 8;
  scene.add(key);
  const fill = new THREE.DirectionalLight(A ? '#cfe6ff' : '#7fb0ff', A ? 0.45 : 0.6); fill.position.set(5, -1.5, 5); scene.add(fill);
  const under = new THREE.DirectionalLight(A ? '#ffffff' : '#ffe1b8', A ? 1.5 : 1.3); under.position.set(1.2, -7, 2.2); scene.add(under);

  // ---------- eshik, ilgak ----------
  const door = new THREE.Mesh(new THREE.PlaneGeometry(16, 22, 1, 1), M.door); door.position.set(0, 0.5, DOORZ); door.receiveShadow = true; scene.add(door);
  const haspPlate = new THREE.Mesh(new RoundedBoxGeometry(0.78, 1.4, 0.07, 3, 0.03), M.hasp); haspPlate.position.set(0, 1.5, DOORZ + 0.035); haspPlate.castShadow = haspPlate.receiveShadow = true; scene.add(haspPlate);
  for (const y of [0.98, 2.06]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.steel); s.rotation.x = Math.PI / 2; s.position.set(0, y, DOORZ + 0.07); scene.add(s); }
  class StapleC extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * Math.PI; return o.set(0, 1.40 + 0.23 * Math.cos(a), DOORZ - 0.02 + 0.74 * Math.sin(a)); } }
  const staple = new THREE.Mesh(new THREE.TubeGeometry(new StapleC(), 60, 0.07, 18, false), M.steel);
  staple.castShadow = true; scene.add(staple);

  // ---------- qulf tanasi (CSG: haqiqiy teshik va bo'shliqlar) ----------
  const lock = new THREE.Group(); scene.add(lock);
  const sh = new THREE.Shape(); const rr = 0.2, hw = BW / 2 - 0.05, hh = BH / 2 - 0.05;
  sh.moveTo(-hw + rr, -hh); sh.lineTo(hw - rr, -hh); sh.absarc(hw - rr, -hh + rr, rr, -Math.PI / 2, 0); sh.lineTo(hw, hh - rr); sh.absarc(hw - rr, hh - rr, rr, 0, Math.PI / 2); sh.lineTo(-hw + rr, hh); sh.absarc(-hw + rr, hh - rr, rr, Math.PI / 2, Math.PI); sh.lineTo(-hw, -hh + rr); sh.absarc(-hw + rr, -hh + rr, rr, Math.PI, Math.PI * 1.5);
  const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: BD - 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 5, curveSegments: 16 }); bodyGeo.translate(0, 0, -(BD - 0.1) / 2);
  const cavities = [ // [geometriya, joy, burilish]
    [cylY(0.175, 0.66), [-SX, TOPY - 0.32, 0]], // tovon teshigi
    [cylY(0.175, 0.52), [SX, TOPY - 0.25, 0]], // uch teshigi
    [cylY(0.27, 1.02), [KX, BY + 0.5, 0]], // silindr uyasi
    [new THREE.BoxGeometry(0.98, 0.24, 0.34), [0, 0.45, 0]], // qulflash sharchalari uyasi
    [cylY(0.1, 1.0, 24), [SX, -0.15, 0]], // suv yo'li
    [new THREE.BoxGeometry(0.72, 0.3, 0.42), [0.42, BY + 0.25, 0]], // pastki kamera
    [cylY(0.062, 0.16, 24), [HX, BY + 0.06, 0]], // DRENAJ TESHIGI
    [new THREE.CylinderGeometry(0.062, 0.1, 0.05, 24), [HX, BY + 0.012, 0]], // faska
    ...PINY.map((y) => [cylY(0.075, CH1 - CH0, 24), [(CH0 + CH1) / 2, y, 0], [0, 0, Math.PI / 2]]),
  ];
  let body = brush(bodyGeo, M.body);
  for (const [g, p, r] of cavities) body = ev.evaluate(body, brush(g, M.inner, p, r || [0, 0, 0]), SUBTRACTION);
  const bodyFull = body;
  const bodyCut = ev.evaluate(bodyFull, brush(new THREE.BoxGeometry(4, 4, 2), M.cut, [0, 0, 1.0]), SUBTRACTION);
  const bodyFront = ev.evaluate(bodyFull, brush(new THREE.BoxGeometry(4, 4, 2), M.cut, [0, 0, 1.0]), INTERSECTION); bodyFront.visible = false;
  for (const b of [bodyFull, bodyCut, bodyFront]) { boxUV(b.geometry, 0.5); b.castShadow = b.receiveShadow = true; lock.add(b); }
  // silindr (plug)
  let plug = brush(cylY(0.255, 1.0, 48), M.plug, [KX, BY + 0.5 - 0.012, 0]);
  plug = ev.evaluate(plug, brush(new THREE.BoxGeometry(0.07, 1.2, 0.36), M.hole, [KX, BY + 0.4, 0.02]), SUBTRACTION);
  plug = ev.evaluate(plug, brush(new THREE.BoxGeometry(0.15, 1.2, 0.06), M.hole, [KX + 0.04, BY + 0.4, -0.1]), SUBTRACTION);
  for (const y of PINY) plug = ev.evaluate(plug, brush(cylY(0.075, 0.3, 20), M.inner, [KX + 0.15, y, 0], [0, 0, Math.PI / 2]), SUBTRACTION);
  const plugFull = plug; const plugCut = ev.evaluate(plugFull, brush(new THREE.BoxGeometry(4, 4, 2), M.plugCut, [0, 0, 1.0]), SUBTRACTION);
  for (const b of [plugFull, plugCut]) { boxUV(b.geometry, 0.8); b.castShadow = true; lock.add(b); }
  // suv hajmi = bo'shliqlar birlashmasi
  let wat = null;
  for (const i of [4, 5, 8, 9, 10, 11]) { const [g, p, r] = cavities[i]; const sg = g.clone(); sg.scale(0.97, 0.99, 0.97); const b = brush(sg, M.water, p, r || [0, 0, 0]); wat = wat ? ev.evaluate(wat, b, ADDITION) : b; }
  const watHalf = ev.evaluate(wat, brush(new THREE.BoxGeometry(4, 4, 2), M.water, [0, 0, -1.0]), INTERSECTION);
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  M.water.clippingPlanes = [waterPlane];
  for (const b of [wat, watHalf]) { b.material = M.water; b.geometry.clearGroups(); b.renderOrder = 3; lock.add(b); }
  // pinlar, prujinalar
  const pins = new THREE.Group(); lock.add(pins);
  const kLen = [0.25, 0.19, 0.28, 0.22];
  const rusty = [];
  PINY.forEach((y, i) => {
    const x0 = KX + 0.04; const kp = new THREE.Mesh(cylY(0.066, kLen[i], 24), M.keyPin.clone()); kp.rotation.z = Math.PI / 2; kp.position.set(x0 + kLen[i] / 2, y, 0); pins.add(kp);
    const dl = 0.17; const dp = new THREE.Mesh(cylY(0.066, dl, 24), M.drvPin.clone()); dp.rotation.z = Math.PI / 2; dp.position.set(x0 + kLen[i] + 0.006 + dl / 2, y, 0); pins.add(dp);
    const s0 = x0 + kLen[i] + dl + 0.012; const sp = new THREE.Mesh(new THREE.TubeGeometry(new Helix(0.048, CH1 - s0 - 0.01, 4.5), 90, 0.014, 8), M.spring.clone()); sp.position.set(s0, y, 0); pins.add(sp);
    for (const m of [kp, dp, sp]) { m.castShadow = true; m.userData.row = i; rusty.push(m); }
  });
  // qulflash mexanizmi
  const mech = new THREE.Group(); lock.add(mech);
  for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 28, 20), M.steel); b.position.set(sx * 0.37, 0.45, 0); mech.add(b); }
  const camBar = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.15, 0.24, 3, 0.04), M.steel); camBar.position.set(0, 0.45, 0); mech.add(camBar);
  const camStem = new THREE.Mesh(cylY(0.1, 0.22, 24), M.steel); camStem.position.set(KX, 0.26, 0); mech.add(camStem);
  // kishan
  const EXP = 0.4, SH_TOP = TOPY + EXP;
  class UPath extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const L1 = EXP + 0.6, La = Math.PI * SX, L2 = EXP + 0.42, T = L1 + La + L2; let s = t * T; if (s < L1) return o.set(-SX, TOPY - 0.6 + s, 0); s -= L1; if (s < La) { const a = Math.PI - s / SX; return o.set(Math.cos(a) * SX, SH_TOP + Math.sin(a) * SX, 0); } s -= La; return o.set(SX, SH_TOP - s, 0); } }
  const shackle = new THREE.Mesh(new THREE.TubeGeometry(new UPath(), 160, SR, 28, false), M.shackle); boxUV(shackle.geometry, 0.9); shackle.castShadow = true; lock.add(shackle);
  // pastki yuz: teshik qorasi
  const holeDark = new THREE.Mesh(cylY(0.06, 0.02, 24), M.hole); holeDark.position.set(HX, BY + 0.13, 0); lock.add(holeDark);
  // gipotetik tiqin, moydon, tomchi
  const capPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.12, 0.2, 28), M.rubber); capPlug.position.set(HX, BY - 0.06, 0); capPlug.castShadow = true; lock.add(capPlug);
  const oiler = new THREE.Group(); scene.add(oiler);
  const tip = new THREE.Vector3(HX, BY - 0.035, 0.0), base = new THREE.Vector3(HX + 1.28, BY - 1.42, 0.62);
  const dir = base.clone().sub(tip); const len = dir.length();
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, len, 28), new THREE.MeshPhysicalMaterial({ color: A ? '#d9dfe6' : '#e6eaef', metalness: 0.7, roughness: 0.35 })); nozzle.position.copy(tip).addScaledVector(dir, 0.5); nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); nozzle.castShadow = true; oiler.add(nozzle);
  const canB = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.7, 40), new THREE.MeshPhysicalMaterial({ color: A ? '#e23b2e' : '#2e8f7a', roughness: 0.35, metalness: 0.3, clearcoat: 0.6 })); canB.position.copy(base).addScaledVector(dir.clone().normalize(), 0.33);
  const canCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.3, 0.16, 40), canB.material); canCap.position.copy(base).addScaledVector(dir.clone().normalize(), -0.1); canCap.quaternion.copy(nozzle.quaternion); oiler.add(canCap); canB.quaternion.copy(nozzle.quaternion); canB.castShadow = true; oiler.add(canB);
  const oilDrop = new THREE.Mesh(new THREE.SphereGeometry(0.062, 24, 18), M.oil); oilDrop.scale.set(1, 1.35, 1); oilDrop.position.set(HX, BY - 0.07, 0.0); oiler.add(oilDrop);

  // ---------- yomg'ir va tomchilar ----------
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: A ? 0.42 : 0.3, depthWrite: false }), 120); scene.add(rain);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 120; i++) { let x = -4 + rnd() * 8; const y = -5 + rnd() * 11, z = -0.2 + rnd() * 2.6; if (Math.abs(x) < 1.5 && z > 0.6) x += x < 0 ? -1.6 : 1.6; dm.position.set(x, y, z); dm.rotation.z = 0.06; dm.scale.set(1, 0.6 + rnd() * 0.9, 1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
  const beadMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.32, envMapIntensity: 2.2, clearcoat: 1 });
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), beadMat, 26); lock.add(beads);
  for (let i = 0; i < 26; i++) { const s = 0.014 + rnd() * rnd() * 0.03; const onFront = true; if (onFront) dm.position.set(-0.85 + rnd() * 1.7, -0.72 + rnd() * 1.45, BD / 2 + 0.002); else dm.position.set(-0.8 + rnd() * 1.6, BY - 0.004, -0.3 + rnd() * 0.6); dm.rotation.set(onFront ? 0 : Math.PI / 2, 0, 0); dm.scale.set(s, s * (1.1 + rnd() * 0.6), s * 0.45); dm.updateMatrix(); beads.setMatrixAt(i, dm.matrix); }


  // ================= FILM: vaqtga bog'langan sahna (setT) =================
  const VT = window.VT; const T = VT.map((p) => p.s + 0.3); const END = window.DUR;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  const eo = (x) => { x = cl(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }; const back = (x) => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const ramp = (t, a, b) => sm((t - a) / (b - a));
  const tJam = T[0] + (VT[0].e - VT[0].s) * 0.52; // «and your padlock jams»
  const tWipe = T[1] - 0.3, tRise0 = T[1] + 0.25, tRise1 = T[3] - 0.05, tRust = T[3] + 0.15, tPop = T[4] + 0.2, tBack = T[5] + 0.05;
  window.EV = { tJam, tWipe, tRise0, tRust, tPop, tBack, T };
  // old yarim: shaffof/qattiq — skaner chizig'i bilan almashadi
  const pOp = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), pGl = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  const mFrontOp = M.body.clone(); mFrontOp.clippingPlanes = [pOp]; const mGlass = M.glass.clone(); mGlass.clippingPlanes = [pGl];
  const frontOp = bodyFront; frontOp.material = mFrontOp; const frontGl = new THREE.Mesh(bodyFront.geometry, mGlass); frontGl.renderOrder = 5; lock.add(frontGl);
  M.water.clippingPlanes = [waterPlane]; wat.visible = false; oiler.visible = false; beads.visible = false;
  const rustT = rusty.filter((m) => m.userData.row <= 1).map((m) => ({ m: m.material, c0: m.material.color.clone(), e0: m.material.emissive.clone() }));
  const RUSTC = new THREE.Color('#a8501c'), RUSTE = new THREE.Color('#3a1404');
  // tomchilar
  const dropM = new THREE.MeshStandardMaterial({ color: '#6fd0ff', roughness: 0.15, emissive: '#1487e6', emissiveIntensity: 0.7 });
  const dropG = new THREE.SphereGeometry(0.034, 14, 10); const drops = []; for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(dropG, dropM); d.visible = false; scene.add(d); drops.push(d); }
  const R0 = []; for (let i = 0; i < 120; i++) { let x = -4 + rnd() * 8; const z = -0.2 + rnd() * 2.6; if (Math.abs(x) < 1.5 && z > 0.6) x += x < 0 ? -1.6 : 1.6; R0.push([x, rnd() * 11, z, 6 + rnd() * 4, 0.6 + rnd() * 0.9]); }
  const P0 = [1.45, -4.5, 5.5], L0 = [0.32, -0.42, 0];
  const K = [
    [0, P0, L0], [T[0] + 0.9, [1.6, -4.25, 5.9], [0.32, -0.4, 0]],
    [tJam + 0.55, [1.95, -1.0, 10.5], [0, 0.22, 0]], [tWipe + 0.2, [1.8, -0.9, 10.2], [0, 0.2, 0]],
    [T[2] + 0.3, [1.55, -0.8, 9.3], [0.08, 0.08, 0]], [tRust + 0.5, [1.2, -0.65, 7.9], [0.14, -0.12, 0]],
    [tPop + 0.5, [1.3, -1.7, 8.3], [0.2, -0.3, 0]], [tBack + 0.1, [1.5, -2.3, 8.2], [0.2, -0.3, 0]],
    [END - 0.25, P0, L0], [END + 0.2, P0, L0],
  ];
  function herm(t, idx) { const n = K.length; if (t <= K[0][0]) return K[0][idx]; if (t >= K[n - 1][0]) return K[n - 1][idx]; let i = 0; while (K[i + 1][0] < t) i++; const t0 = K[i][0], t1 = K[i + 1][0], h = t1 - t0, s = (t - t0) / h; const tan = (j) => { if (j <= 0 || j >= n - 1) return [0, 0, 0]; const a = K[j - 1], b = K[j + 1]; return [0, 1, 2].map((c) => (b[idx][c] - a[idx][c]) / (b[0] - a[0]) * 0.8); }; const m0 = tan(i), m1 = tan(i + 1), p0 = K[i][idx], p1 = K[i + 1][idx]; const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2; return [0, 1, 2].map((c) => h00 * p0[c] + h10 * h * m0[c] + h01 * p1[c] + h11 * h * m1[c]); }
  const anchors = { hole: new THREE.Vector3(HX, BY, 0.0), pins: new THREE.Vector3(KX + 0.16, PINY[1], 0.07), water: new THREE.Vector3(0.6, BY + 0.22, 0.0), top: new THREE.Vector3(SX, TOPY + 0.02, 0.1), scanA: new THREE.Vector3(0, TOPY + 0.12, BD / 2), scanB: new THREE.Vector3(0, BY - 0.12, BD / 2) };
  const tmp = new THREE.Vector3();
  const P = (name, ox = 0) => { tmp.copy(anchors[name]); tmp.x += ox; tmp.applyMatrix4(lock.matrixWorld).project(cam); return { x: (tmp.x * 0.5 + 0.5) * W, y: (-tmp.y * 0.5 + 0.5) * H }; };
  const PR = +(q.get('pr') || 0.72); renderer.setPixelRatio(PR); renderer.setSize(W, H);
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); composer.setSize(W, H); composer.addPass(new RenderPass(scene, cam));
  const ao = new N8AOPostPass(scene, cam, W * PR, H * PR); Object.assign(ao.configuration, { aoRadius: 0.6, distanceFalloff: 1.0, intensity: 2.6, aoSamples: 8, denoiseSamples: 4, denoiseRadius: 8, halfRes: true }); ao.configuration.color = new THREE.Color('#2a1608'); composer.addPass(ao);
  const dof = null;
  composer.addPass(new EffectPass(cam, new BloomEffect({ intensity: 0.6, luminanceThreshold: 0.95, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7 }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), new HueSaturationEffect({ saturation: 0.1 }), new BrightnessContrastEffect({ contrast: 0.08 }), new VignetteEffect({ darkness: 0.48, offset: 0.32 }), new SMAAEffect({ preset: SMAAPreset.MEDIUM })));
  const LVL0 = BY + 0.1, LVL1 = BY + 0.34 + 0.19 + 0.1;
  const LP = burchaklar(lock, 0.05, (m) => m === bodyFull || m === shackle); // asosiy obyekt: qulf tanasi + ilgak
  function setT(t) {
    const p = herm(t, 1), l = herm(t, 2); cam.position.set(p[0] + Math.sin(t * 1.7) * 0.012, p[1] + Math.cos(t * 1.3) * 0.01, p[2]); cam.lookAt(l[0], l[1], l[2]); cam.updateMatrixWorld();
    lock.updateMatrixWorld(true); window.KADR = kadrla(cam, W, H, [{ pts: LP, obj: lock }]); // matn zonasi bo'sh qoladi
    try { dof.cocMaterial.worldFocusDistance = cam.position.distanceTo(tmp.set(l[0], l[1], l[2])); } catch (e) {}
    // qulf: yengil tebranish + tiqilish silkinishi
    const j = t - tJam - 0.75; const jam = j > 0 && j < 0.9 ? Math.sin(j * 34) * Math.exp(-j * 5) : 0;
    lock.rotation.z = Math.sin(t * 1.1) * 0.008 + jam * 0.03; shackle.position.y = Math.max(0, jam) * 0.07;
    // x-ray skaneri
    const wOn = ramp(t, tWipe, tWipe + 0.55), wOff = ramp(t, tBack, tBack + 0.5); const xr = t >= tWipe && t < tBack + 0.5;
    const sweep = t < tBack ? -1.25 + 2.5 * wOn : 1.25 - 2.5 * wOff; // shisha x < sweep
    bodyFull.visible = plugFull.visible = !xr; bodyCut.visible = plugCut.visible = frontOp.visible = frontGl.visible = xr; frontOp.castShadow = true;
    pGl.constant = sweep; pOp.constant = -sweep;
    pins.visible = mech.visible = true;
    // tiqin
    const ci = back((t - T[0] - 0.42) / 0.3), co = cl((t - tPop) / 0.7); capPlug.visible = t > T[0] + 0.42 && co < 1;
    capPlug.position.set(HX + (1 - ci) * 0.5 + co * 0.35, BY - 0.06 - (1 - ci) * 0.9 - co * co * 2.6, (1 - ci) * 0.5 + co * 0.25); capPlug.rotation.z = co * 5; capPlug.scale.setScalar(0.5 + 0.5 * cl(ci));
    // suv
    const lvl = LVL0 + (LVL1 - LVL0) * (ramp(t, tRise0, tRise1) * (1 - ramp(t, tPop + 0.15, tPop + 1.1)));
    waterPlane.constant = lvl; watHalf.visible = xr && lvl > LVL0 + 0.01;
    // zang
    const rs = ramp(t, tRust, tRust + 0.8); rustT.forEach((o) => { o.m.color.copy(o.c0).lerp(RUSTC, rs); o.m.emissive.copy(o.e0).lerp(RUSTE, rs); o.m.roughness = 0.35 + 0.6 * rs; o.m.clearcoat = 0.6 * (1 - rs); });
    // tomchilar: tepadan kiradi, teshikdan chiqadi
    let di = 0; drops.forEach((d) => (d.visible = false));
    if (t > tWipe + 0.15 && t < tRise1 + 0.2) for (let i = 0; i < 14; i++) { const st = tWipe + 0.15 + i * 0.16; const u = (t - st) / 0.5; if (u < 0 || u > 1) continue; const d = drops[di++]; d.visible = true; d.position.set(SX + 0.19 + (i % 2) * 0.03, TOPY + 1.1 * (1 - u) * (1 - u) - 0.25 * u, 0.02); d.scale.set(1, 1.5, 1); }
    if (t > tPop + 0.2 && t < tPop + 1.5) for (let i = 0; i < 12; i++) { const st = tPop + 0.2 + i * 0.09; const u = t - st; if (u < 0 || u > 0.7) continue; const d = drops[di++]; d.visible = true; d.position.set(HX + Math.sin(i * 2.1) * 0.012, BY - 0.05 - 4.9 * u * u, 0); d.scale.set(1, 1 + 3.2 * u, 1); }
    // yomg'ir
    for (let i = 0; i < 120; i++) { const r = R0[i]; const y = (((r[1] - r[3] * t) % 11) + 11) % 11 - 5; dm.position.set(r[0] + y * 0.06, y, r[2]); dm.rotation.set(0, 0, 0.06); dm.scale.set(1, r[4], 1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); } rain.instanceMatrix.needsUpdate = true;
    scene.updateMatrixWorld(true); composer.render();
    OVF.update(t, P, { sweep, scan: (t >= tWipe && t < tWipe + 0.55) || (t >= tBack && t < tBack + 0.5), xr, lvl: (lvl - LVL0) / (LVL1 - LVL0), rs });
  }
  window.setT = setT;
  await Promise.all(FONTS.map((f) => document.fonts.load(f))); await document.fonts.ready;
  OVF.init(window.EV, VT, END); setT(0); setT(0); window.READY = true;
}
main().catch((e) => { console.error('ERR', e.message, e.stack); window.READY = 'error'; });
