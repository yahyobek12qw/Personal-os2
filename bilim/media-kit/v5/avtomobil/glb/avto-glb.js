// NAMUNA (egasi 2026-12-01): «PRAVA SAVOLI · №1 — 1.11-chiziq» (18 s). GLB modellar: v4/models/ (ornat.sh avtomobil yuklaydi), ro'yxat — bilim/media-kit/avto-modellar/README.md.
// Yangi video = shu faylning nusxasi; faqat 4 blok o'zgaradi: T (vaqtlar), «harakat» (z/x(t)), «kamera» (SH, BND), «matn qatlami» (H1, pills, karta). Dunyo, SPEC, loadCar — o'zgarmaydi.
// Harakat qoidasi (egasi: «mashinalar bir-biriga kirib ketyapti»): render oldidan `node render5.js avto-glb.html kadr tekshir` → TOQNASHUV 0. Bir yo'ldagi (halqa ham) mashinalar orasida ≥ 1,5 mashina uzunligi; bir yo'l bo'ylab yuradiganlar bir xil tezlikda yoki navbat bilan.
// Kamera qoidasi (egasi: «kamera juda tez»): kadrlar orasida uchish yo'q — toza kesish (oq chaqnash), kadr ichida sekin harakat, matnli kartaga ≥ 3,5 s.
// Ishga tushirish (v4 papkasida): server 8766 → node render5.js avto-glb.html kadr stills 1.4,4.2,6.8,9,12.5,16.5 → frames 30 18 0 2 va 1 2.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const Q = new URLSearchParams(location.search);
const W = 1080, H = 1920, END = 18.0, PR = +(Q.get('pr') || 0.75);
const T = { look: 2.8, cnt: 5.6, ans: 8.0, twist: 11.0, rule: 14.2, ask: 15.8 };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
const eo = (x) => { x = cl(x); return 1 - Math.pow(1 - x, 3); };
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
let seed = 7; const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// ---------- renderer, scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(PR); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const SKY = new THREE.Color('#c7d5e2'); scene.background = SKY; scene.fog = new THREE.Fog(SKY, 75, 320);
const cam = new THREE.PerspectiveCamera(46, W / H, 0.1, 700);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
scene.add(new THREE.HemisphereLight('#e9f1f8', '#7b8466', 0.95));
const sun = new THREE.DirectionalLight('#fff1db', 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target); const SUN_OFF = new THREE.Vector3(16, 34, 10);

// ---------- textures ----------
function ctex(w, h, draw, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const speck = (g, w, h, n, cols, r0, r1) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(rnd() * cols.length) | 0]; const r = r0 + rnd() * (r1 - r0); g.fillRect(rnd() * w, rnd() * h, r, r); } };
const ROAD_L = 620, ROAD_Z = -170;
const asph = ctex(512, 512, (g, w, h) => { g.fillStyle = '#4a4d52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '30,32,36' : '95,98,102'},${0.05 + rnd() * 0.06})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 30 + rnd() * 90, 20 + rnd() * 70, rnd() * 3, 0, 7); g.fill(); } speck(g, w, h, 9000, ['#3b3e43', '#5a5d62', '#66696e', '#33363a'], 1, 2.4); }, 1, ROAD_L / 8);
const grass = ctex(256, 256, (g, w, h) => { g.fillStyle = '#6f8a4c'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, ['#62803f', '#7d9856', '#58733a', '#89a35f'], 1, 3); }, 60, 160);
const walk = ctex(256, 256, (g, w, h) => { g.fillStyle = '#c4bcae'; g.fillRect(0, 0, w, h); speck(g, w, h, 2500, ['#b8b0a2', '#cfc8bb', '#aaa294'], 1, 2); g.strokeStyle = 'rgba(80,72,60,.35)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); } }, 1, ROAD_L / 3.2);

// ---------- world ----------
const flat = (w, l, mat, x, y, z) => { const g = new THREE.PlaneGeometry(w, l); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
flat(900, 900, new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }), 0, -0.02, ROAD_Z);
flat(8, ROAD_L, new THREE.MeshStandardMaterial({ map: asph, roughness: 0.92 }), 0, 0, ROAD_Z);
for (const s of [-1, 1]) {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, ROAD_L), new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.8 })); curb.position.set(s * 4.15, 0.08, ROAD_Z); curb.receiveShadow = true; curb.castShadow = true; scene.add(curb);
  flat(3.2, ROAD_L, new THREE.MeshStandardMaterial({ map: walk, roughness: 0.9 }), s * 5.9, 0.15, ROAD_Z);
}
const lineMat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.12, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const edgeMat = lineMat('#f4f4f0'), solidMat = lineMat('#f4f4f0'), dashMat = lineMat('#f4f4f0');
flat(0.15, ROAD_L, edgeMat, 3.72, 0.012, ROAD_Z); flat(0.15, ROAD_L, edgeMat, -3.72, 0.012, ROAD_Z);
const LX = 0.13; // 1.11: yaxlit (+X, bizning tomon) va uzuq (-X, qarshi tomon)
flat(0.14, ROAD_L, solidMat, LX, 0.013, ROAD_Z);
{ const g = new THREE.PlaneGeometry(0.14, 3); g.rotateX(-Math.PI / 2); const n = Math.floor(ROAD_L / 6); const im = new THREE.InstancedMesh(g, dashMat, n); const m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m4.makeTranslation(-LX, 0.013, ROAD_Z + ROAD_L / 2 - 2 - i * 6); im.setMatrixAt(i, m4); } im.receiveShadow = true; scene.add(im); }
// daraxtlar, chiroqlar, binolar
{ const trunkG = new THREE.CylinderGeometry(0.14, 0.2, 2.4, 7); trunkG.translate(0, 1.2, 0); const crownG = new THREE.IcosahedronGeometry(1.7, 1); crownG.translate(0, 3.4, 0);
  const pts = []; for (let z = 120; z > -460; z -= 11) for (const s of [-1, 1]) if (rnd() > 0.12) pts.push([s * (9.6 + rnd() * 2.6), z + rnd() * 4, 0.8 + rnd() * 0.5]);
  const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#6b5440', roughness: 1 }), pts.length); const cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), pts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), cols = ['#4f7a35', '#5d8a3c', '#6b9443', '#46702f', '#7a9c48'];
  pts.forEach(([x, z, s], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6); sc.set(s, s * (0.9 + rnd() * 0.3), s); m4.compose(new THREE.Vector3(x, 0, z), q, sc); tr.setMatrixAt(i, m4); cr.setMatrixAt(i, m4); cr.setColorAt(i, new THREE.Color(cols[(rnd() * cols.length) | 0])); });
  tr.castShadow = cr.castShadow = true; scene.add(tr, cr);
  const poleM = new THREE.MeshStandardMaterial({ color: '#5d6268', roughness: 0.5, metalness: 0.6 });
  for (let z = 110; z > -460; z -= 34) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 7.6, 8), poleM); p.position.set(s * 4.7, 3.8, z); const a = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.08), poleM); a.position.set(s * 3.9, 7.5, z); const h = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: '#e9edf0', emissive: '#fff6dc', emissiveIntensity: 0.2 })); h.position.set(s * 3.1, 7.42, z); p.castShadow = true; scene.add(p, a, h); }
  const bcol = ['#e9dcc8', '#d9c3a5', '#c9d3db', '#efe6d6', '#cbb79c', '#d6d0c4', '#b9c6c9'];
  for (let z = 90; z > -480; z -= 20 + rnd() * 10) for (const s of [-1, 1]) { const w = 10 + rnd() * 8, h = 8 + rnd() * 22, d = 10 + rnd() * 8; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: bcol[(rnd() * bcol.length) | 0], roughness: 0.95 })); b.position.set(s * (22 + rnd() * 10 + w / 2), h / 2, z); scene.add(b); }
}

// ---------- mashinalar ----------
const SPEC = {
  nexia: { len: 4.48, front: 1, paint: '#c4161c', names: ['carpaint'] },
  trax: { len: 4.26, front: 1, paint: '#22304a', names: ['Paint_Color'], patch: [[0, 1.149, 0.27, 0.11], [-0.44, 0.851, 0.18, 0.065], [0.476, 0.851, 0.09, 0.065]] },
  cobalt: { len: 4.48, front: -1, paint: '#eef0f3', names: ['primary'] },
  onix: { len: 4.47, front: -1, paint: '#8e99a6', names: ['primary'] },
  spark: { len: 3.64, front: 1, paint: '#f2c230', names: ['Chevrolet_Beat_2010_carpaint'] }, // Sketchfab Standard
  malibu: { len: 4.86, rot: Math.PI / 2, paint: '#1f1f22', names: ['carpaint'] }, // Sketchfab Standard; uzunligi X o'qida
  politsiya: { len: 5.16, rot: Math.PI / 2, paint: '#eceef0', names: [] }, // Caprice, belgilari olib tashlangan (oq); old +X
  tezyordam: { len: 5.4, front: -1, paint: '#f4f6f8', names: ['paintWhite'] }, // Kenney Car Kit (CC0), low-poly: o'rta/uzoq plan; qizil chiziq va ko'k chiroq modelda
  yongin: { len: 6.2, front: 1, paint: '#c8191d', names: ['paintRed'] }, // o't o'chirish, Kenney Car Kit (CC0)
};
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
async function loadCar(name) {
  const S = SPEC[name]; const g = await loader.loadAsync('models/' + name + '.glb'); const m = g.scene;
  const drop = []; m.traverse((o) => { if (o.isLight || o.isCamera) drop.push(o); if (o.isMesh && /gravel|shadow|ground/i.test(o.material?.name || '')) drop.push(o); });
  drop.forEach((o) => o.parent.remove(o));
  m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((mt) => { if (S.names.includes(mt.name)) { mt.color.set(S.paint); mt.metalness = 0.45; mt.roughness = 0.3; if ('clearcoat' in mt) { mt.clearcoat = 1; mt.clearcoatRoughness = 0.08; } }
      else if (mt.color && mt.color.r > 0.85 && mt.color.g > 0.55 && mt.color.b < 0.35 && !/glass|light|lamp/i.test(mt.name)) mt.color.set(S.paint); }); });
  m.rotation.y = S.rot ?? (S.front > 0 ? Math.PI : 0); m.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(m); const sz = b.getSize(new THREE.Vector3()); m.scale.setScalar(S.len / sz.z); m.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(m); const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b.min.y, -c.z);
  const o = new THREE.Group(); o.add(m); scene.add(o); o.updateMatrixWorld(true); const s2 = b.getSize(new THREE.Vector3()); console.log('CAR', name, s2.toArray().map((v) => v.toFixed(2)).join(' '));
  // brend belgilarini kuzov rangidagi yamoq bilan yopish (orqa tomon = +Z)
  if (S.patch) { let pm = null; m.traverse((q) => { if (q.isMesh && !pm) { const mt = Array.isArray(q.material) ? q.material : [q.material]; const f = mt.find((x) => S.names.includes(x.name)); if (f) pm = f; } }); const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(S.paint).multiplyScalar(0.42), metalness: 0.4, roughness: 0.38, polygonOffset: true, polygonOffsetFactor: -1 }); 
    const rc = new THREE.Raycaster(); S.patch.forEach(([x, y, w, h]) => { rc.set(new THREE.Vector3(x, y, 6), new THREE.Vector3(0, 0, -1)); const hit = rc.intersectObject(m, true).find((q) => !/glass/i.test(q.object.material?.name || '')); if (!hit) { console.log('PATCH miss', name, x, y); return; }
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.copy(hit.point).addScaledVector(n, 0.009); p.lookAt(p.position.clone().add(n)); o.add(p); console.log('PATCH ok', name, hit.point.toArray().map((v) => v.toFixed(3)).join(' ')); }); }
  o.userData.len = S.len; o.userData.wid = Math.min(s2.x, 2.1); o.userData.nom = name; // to'qnashuv tekshiruvi uchun
  return o;
}

// ---------- harakat ----------
const V = 6.5, LANE = 1.85;
const zT = (t) => -V * t - 12;
const zN = (t) => zT(t) + 12 + 10 * (1 - sm(t / 2.8));
const drift = (t) => 0.62 * (sm((t - 8.15) / 0.7) - sm((t - 9.1) / 0.8));
const xN = (t) => LANE - drift(t);
const zO = (t) => -147.25 + 9 * t;
const passE = (t) => 26 * sm((t - 11.3) / 3.0);
const zC = (t) => zO(t) - 11 + passE(t);
const xC = (t) => -LANE + 2 * LANE * (sm((t - 11.3) / 1.0) - sm((t - 13.3) / 1.0));

// yo'l ustidagi strelkalar (lenta)
function ribbon(pts, w, color) { const n = pts.length, pos = new Float32Array(n * 2 * 3), idx = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; const nx = -dz / L * w / 2, nz = dx / L * w / 2; pos.set([pts[i][0] + nx, 0.03, pts[i][1] + nz, pts[i][0] - nx, 0.03, pts[i][1] - nz], i * 6); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 2; m.userData.n = idx.length; scene.add(m); return m; }
const ghostPts = []; for (let i = 0; i <= 40; i++) { const s = i / 40 * 15; ghostPts.push([LANE - 2 * LANE * sm((s - 1.5) / 8), -2.8 - s]); }
const ghost = ribbon(ghostPts, 0.55, '#ff3b30'); const ghostG = new THREE.Group(); scene.remove(ghost); ghostG.add(ghost); scene.add(ghostG);
const passPts = []; for (let i = 0; i <= 70; i++) { const t = 11.25 + i / 70 * 3.35; passPts.push([xC(t), zC(t) + 3.2]); }
const pass = ribbon(passPts, 0.6, '#1fd16a');

// ---------- kamera ----------
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const uu = (t, a, d) => cl((t - a) / d, -0.25, 1.25);
const SH = [
  (t) => { const z = zN(t), p = sm(t / 2.8); return [v3(2.5, 2.75 - 0.25 * p, z + 9.2 - 1.2 * p), v3(1.05, 0.7, z - 9), 46]; },
  (t) => { const z = zN(t), u = uu(t, 2.8, 2.8); return [v3(0.95 - 0.08 * u, 0.8 - 0.05 * u, z - 3.0 - 0.5 * u), v3(-0.25, 0.05, z - 20), 52]; },
  (t) => { const z = zN(t), u = uu(t, 5.6, 2.4); return [v3(0.6, 15.5 - 1.2 * u, z - 1.8 + 0.01), v3(0.6, 0, z - 1.8), 44]; },
  (t) => { const z = zN(t), u = uu(t, 8.0, 3.0); return [v3(3.5 - 0.4 * u, 10.5, z + 10.5 - 0.6 * u), v3(0.3, 0.4, z - 5.5), 44]; },
  (t) => { const zm = (zO(t) + zC(t)) / 2, u = cl((t - 11.0) / 7.0); return [v3(-2.0 + 0.6 * u, 13 + 2.5 * u, zm - 18.5 - 2 * u), v3(0.5, 0, zm + 4.5), 46]; },
];
// kadrlar orasida tez «uchish» yo'q: toza kesish (oq chaqnash bilan), oxirgi kadr qoida kartasigacha davom etadi
const BND = [T.look, T.cnt, T.ans, T.twist];
function camAt(t) { let i = 0; while (i < BND.length && t >= BND[i]) i++; return SH[i](t); }

// ---------- matn qatlami ----------
const ov = document.getElementById('ov');
const el = (cls, html) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.opacity = 0; ov.appendChild(e); return e; };
const flash = el('flash', ''); const shade = el('shade', '');
const chip = el('chip', 'PRAVA SAVOLI · №1');
const H1 = [
  [0, T.look, 'QUVIB O‘TA<br><span class="y">OLASIZMI?</span>'],
  [T.look, T.cnt, 'CHIZIQQA<br><span class="y">QARANG</span>'],
  [T.cnt, T.ans, 'HA YOKI <span class="y">YO‘Q?</span>'],
  [T.ans, T.twist, 'JAVOB: <span class="r">YO‘Q</span>'],
  [T.twist, T.rule, 'LEKIN U<br><span class="g">O‘TA OLADI</span>'],
].map(([a, b, h]) => ({ a, b, e: el('h1', h) }));
const pills = [
  [0.45, T.look, 'Oldingizda sekin mashina', '', 588],
  [T.ans + 0.25, T.twist, 'Yaxlit chiziq — sizning tomonda', 'r', 452],
  [T.twist + 0.25, T.rule, 'Uzuq chiziq — uning tomonida', 'g', 588],
].map(([a, b, h, c, y]) => { const e = el('pill ' + c, h); e.style.top = y + 'px'; return { a, b, e }; });
const opts = el('opts', '<i>HA</i><span style="width:170px"></span><i>YO‘Q</i>');
const cnt = el('cnt', '<svg width="150" height="150"><circle cx="75" cy="75" r="62" fill="rgba(12,14,18,.88)" stroke="rgba(255,255,255,.25)" stroke-width="10"/><circle id="arc" cx="75" cy="75" r="62" fill="none" stroke="#FFC400" stroke-width="10" stroke-linecap="round" stroke-dasharray="390" transform="rotate(-90 75 75)"/></svg><b></b>');
const bSiz = el('bdg red', 'SIZ'), bSek = el('bdg gry', 'SEKIN'), bOk = el('bdg grn', '✓ MUMKIN');
const tagY = el('tag r', 'YAXLIT'), tagU = el('tag y', 'UZUQ'), dotY = el('dot r', ''), dotU = el('dot y', ''), leadY = el('lead', ''), leadU = el('lead', '');
const xm = el('xmark', '✕'), xr = el('xmark', '✕'), vr = el('xmark g', '✓');
const card = el('card', '<small>YHQ · 2-ILOVA · 1.11-CHIZIQ</small><div class="row g"><em>✓</em><span>UZUQ TOMONDAN — <b>MUMKIN</b></span></div><div class="row r"><em>✕</em><span>YAXLIT TOMONDAN — <b>MUMKIN EMAS</b></span></div><p>Yaxlit tomondan faqat quvib o‘tishni tugatib, o‘z tasmangizga qaytish mumkin. Manba: lex.uz · yuridik maslahat emas.</p>');
const ask = el('ask', 'SIZ BILARMIDINGIZ?');
const pv = new THREE.Vector3();
const P = (x, y, z) => { pv.set(x, y, z).project(cam); return { x: (pv.x * 0.5 + 0.5) * W, y: (-pv.y * 0.5 + 0.5) * H, ok: pv.z < 1 && pv.z > -1 }; };
const place = (e, p, o, extra = '', ax = '-50%', ay = '-100%') => { e.style.opacity = p.ok ? o : 0; e.style.transform = `translate(${p.x}px,${p.y}px) translate(${ax},${ay}) ${extra}`; };
function leader(lead, dot, tag, a, dx, dy, o, side) { const bx = a.x + dx, by = a.y + dy; place(dot, a, o, '', '0px', '0px'); const L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx); lead.style.width = L + 'px'; lead.style.opacity = a.ok ? o : 0; lead.style.transform = `translate(${a.x}px,${a.y - 2.5}px) rotate(${ang}rad)`; place(tag, { x: bx, y: by, ok: a.ok }, o, `scale(${0.6 + 0.4 * o})`, side < 0 ? '-100%' : '0%', '-50%'); }

const WHITE = new THREE.Color('#f4f4f0'), RED = new THREE.Color('#ff3b30'), YEL = new THREE.Color('#ffc400'), GRN = new THREE.Color('#22d36a'), tc = new THREE.Color();

let cars;
function harakat(t) {
  const { nexia, trax, cobalt, onix } = cars;
  const dxN = (xN(t + 0.02) - xN(t - 0.02)) / 0.04;
  nexia.position.set(xN(t), 0, zN(t)); nexia.rotation.y = Math.asin(cl(-dxN / V, -0.5, 0.5));
  trax.position.set(LANE, 0, zT(t));
  onix.position.set(-LANE, 0, zO(t)); onix.rotation.y = Math.PI;
  const dxC = (xC(t + 0.02) - xC(t - 0.02)) / 0.04, vC = 9 + (passE(t + 0.02) - passE(t - 0.02)) / 0.04;
  cobalt.position.set(xC(t), 0, zC(t)); cobalt.rotation.y = Math.PI + Math.asin(cl(dxC / vC, -0.5, 0.5));
}
// HARAKAT TEKSHIRUVI (egasi 2026-12-01: «mashinalar bir-birining ustiga chiqib ketyapti»): mashinalar hech bir kadrda bir-biriga kirmasligi shart.
// Har kadr (1/15 s) da har juft mashinaning yerdagi to'rtburchagi (uzunlik × kenglik + 0,25 m zaxira) SAT bilan tekshiriladi.
// Ishlatish: node render5.js avto-glb.html kadr tekshir  →  «TOQNASHUV 0» bo'lishi shart; aks holda yo'llar/vaqtlar tuzatiladi (render qilinmaydi).
function toqnashuv(qadam = 1 / 15, zaxira = 0.25) {
  const list = Object.values(cars), out = [];
  const rect = (o) => { const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), hl = o.userData.len / 2 + zaxira, hw = o.userData.wid / 2 + zaxira; const ax = [[s, c], [c, -s]]; return { x: o.position.x, z: o.position.z, ax, h: [hl, hw] }; };
  const proj = (r, a) => Math.abs(r.ax[0][0] * a[0] + r.ax[0][1] * a[1]) * r.h[0] + Math.abs(r.ax[1][0] * a[0] + r.ax[1][1] * a[1]) * r.h[1];
  const kesadi = (A, B) => [...A.ax, ...B.ax].every((a) => Math.abs((B.x - A.x) * a[0] + (B.z - A.z) * a[1]) < proj(A, a) + proj(B, a));
  for (let t = 0; t <= END + 1e-6; t += qadam) { harakat(t); const R = list.map(rect); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (kesadi(R[i], R[j])) out.push({ t: +t.toFixed(2), a: list[i].userData.nom, b: list[j].userData.nom }); }
  const juft = {}; out.forEach((x) => { const k = x.a + '×' + x.b; (juft[k] ||= []).push(x.t); });
  return { soni: out.length, juftlar: Object.entries(juft).map(([k, ts]) => `${k}: ${ts[0]}–${ts[ts.length - 1]} s`) };
}
function setT(t) {
  harakat(t);
  const { nexia, trax, cobalt, onix } = cars;
  // chiziq ranglari
  const kr = win(t, T.look, END + 1, 0.4), ky = win(t, T.look, T.twist, 0.4, 0.4), kg = win(t, T.twist, END + 1, 0.4);
  tc.copy(WHITE).lerp(RED, 0.92 * kr); solidMat.color.copy(tc); solidMat.emissive.copy(tc); solidMat.emissiveIntensity = 0.12 + 0.35 * kr;
  tc.copy(WHITE).lerp(YEL, 0.9 * ky).lerp(GRN, 0.92 * kg); dashMat.color.copy(tc); dashMat.emissive.copy(tc); dashMat.emissiveIntensity = 0.12 + 0.35 * Math.max(ky, kg);
  // strelkalar
  ghostG.position.set(0, 0, zN(t)); const gk = eo((t - 8.1) / 0.5); ghost.visible = gk > 0.01 && t < T.twist; ghost.geometry.setDrawRange(0, Math.floor(ghost.userData.n * gk / 6) * 6); ghost.material.opacity = 0.85 * cl((10.8 - t) / 0.3);
  const pk = eo((t - 11.05) / 0.9); pass.visible = pk > 0.01; pass.geometry.setDrawRange(0, Math.floor(pass.userData.n * pk / 6) * 6); pass.material.opacity = 0.85 * (1 - 0.45 * sm((t - T.rule) / 0.6));
  // kamera va quyosh
  const [cp, cla, fov] = camAt(t); cam.position.copy(cp); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(cla); cam.updateMatrixWorld();
  sun.target.position.copy(cla).setY(0); sun.position.copy(sun.target.position).add(SUN_OFF); sun.target.updateMatrixWorld();
  scene.updateMatrixWorld(true); renderer.render(scene, cam);
  // --- matn ---
  shade.style.opacity = 1; flash.style.opacity = Math.max(0, ...BND.map((c) => (t >= c ? 0.32 * (1 - cl((t - c) / 0.2)) : 0)));
  chip.style.opacity = win(t, 0.05, T.rule - 0.1, 0.2, 0.15);
  chip.textContent = t < T.ans ? 'PRAVA SAVOLI · №1' : 'JAVOB'; chip.style.background = t < T.ans ? '#FFC400' : '#2EE06E';
  H1.forEach((h) => { const o = h.a === 0 ? cl((h.b - t) / 0.12) : win(t, h.a, h.b, 0.16, 0.12); h.e.style.opacity = o; h.e.style.transform = `translateY(${(1 - eo((t - h.a) / 0.35)) * (h.a === 0 ? 0 : 28)}px)`; });
  pills.forEach((p) => { const o = win(t, p.a, p.b, 0.2, 0.12); p.e.style.opacity = o; p.e.style.transform = `translateX(${(1 - eo((t - p.a) / 0.35)) * -40}px)`; });
  const oo = win(t, T.cnt + 0.05, T.ans + 0.9, 0.2, 0.25); opts.style.opacity = oo; opts.style.transform = `translateY(${(1 - eo((t - T.cnt) / 0.35)) * 40}px)`;
  [...opts.querySelectorAll('i')].forEach((b, i) => { const hit = t >= T.ans; b.style.background = hit && i === 1 ? '#E53935' : 'rgba(12,14,18,.88)'; b.style.borderColor = hit && i === 1 ? '#fff' : 'rgba(255,255,255,.85)'; b.style.opacity = hit && i === 0 ? 0.3 : 1; b.style.transform = hit && i === 1 ? `scale(${1 + 0.12 * back((t - T.ans) / 0.3)})` : 'none'; });
  const cu = (t - T.cnt - 0.15) / (T.ans - T.cnt - 0.25); cnt.style.opacity = win(t, T.cnt + 0.1, T.ans, 0.15, 0.1); cnt.style.left = '465px'; cnt.style.top = '462px';
  if (cu >= -0.1 && cu <= 1.1) { const n = Math.max(1, 3 - Math.floor(cl(cu, 0, 0.999) * 3)); cnt.querySelector('b').textContent = n; cnt.querySelector('#arc').setAttribute('stroke-dashoffset', 390 * cl(cu)); const f = (cl(cu, 0, 0.999) * 3) % 1; cnt.style.transform = `scale(${1 + 0.12 * (1 - eo(f / 0.3))})`; }
  if (t >= T.ans) { H1[2].e.style.opacity = 0; }
  // proyeksiya yorliqlari
  const pop = (a) => back((t - a) / 0.3);
  place(bSiz, P(nexia.position.x, 1.6, nexia.position.z + 0.8), win(t, 0.35, T.twist - 0.05, 0.15, 0.1), `scale(${pop(0.35)})`);
  place(bSek, P(LANE, 1.85, zT(t) + 0.8), win(t, 0.75, T.look - 0.05, 0.15, 0.12), `scale(${pop(0.75)})`);
  place(bOk, P(cobalt.position.x, 1.75, cobalt.position.z - 0.6), win(t, 11.4, T.rule + 0.3, 0.15, 0.2), `scale(${pop(11.4)})`);
  const oY = win(t, 3.1, T.cnt, 0.2, 0.1), oU = win(t, 3.5, T.cnt, 0.2, 0.1);
  leader(leadY, dotY, tagY, P(LX, 0.02, zN(t) - 6.5), 150, -120, oY, 1);
  leader(leadU, dotU, tagU, P(-LX, 0.02, zN(t) - 12.5), -150, -110, oU, -1);
  const xo = win(t, 8.55, 10.9, 0.15, 0.1); place(xm, P(0, 0.05, zN(t) - 8.5), xo, `scale(${pop(8.55)})`, '0px', '0px');
  const ro = win(t, T.rule + 0.45, END + 1, 0.2); const zmR = (zO(t) + zC(t)) / 2 + 1; place(xr, P(LX + 0.55, 0.05, zmR), ro, `scale(${0.72 * pop(T.rule + 0.45)})`, '0px', '0px');
  const go = win(t, T.rule + 0.75, END + 1, 0.2); place(vr, P(-LX - 0.55, 0.05, zmR), go, `scale(${0.72 * pop(T.rule + 0.75)})`, '0px', '0px');
  card.style.opacity = win(t, T.rule, END + 1, 0.22); card.style.transform = `translateY(${(1 - eo((t - T.rule) / 0.4)) * -40}px)`;
  ask.style.opacity = win(t, T.ask, END + 1, 0.2); ask.style.transform = `translate(${540}px, 700px) translate(-50%,0) scale(${pop(T.ask)})`;
}

async function main() {
  await Promise.all(['46px Anton', '30px InterX', '30px InterB', '30px InterS'].map((f) => document.fonts.load(f))); await document.fonts.ready;
  const [nexia, trax, cobalt, onix] = await Promise.all(['nexia', 'trax', 'cobalt', 'onix'].map(loadCar)); cars = { nexia, trax, cobalt, onix };
  window.setT = setT; window.END = END; window.TOQNASHUV = toqnashuv; setT(0); setT(0); window.READY = true;
}
main().catch((e) => { console.log('ERR ' + e.message + ' ' + e.stack); window.READY = 'error'; });
