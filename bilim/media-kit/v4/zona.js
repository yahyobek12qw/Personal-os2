// zona.js — «matn vizualni to'smaydi» qoidasi (egasi talabi, 2026-11-26).
// Kadr 3 zonaga bo'linadi (1080×1920): MATN (y 288–ZT) · OBYEKT (y ZT–ZB) · BO'SH (y > 1440, platforma tugmalari).
// Har kadrda asosiy obyektning ekrandagi qutisi o'lchanadi; obyekt OBYEKT zonasidan chiqsa — kamera tasviri
// setViewOffset bilan surildi / kichraytiriladi (rejissyor kamera yo'li o'zgarmaydi, faqat kadrlash).
// Funksiya holatsiz va uzluksiz (max/clamp) — kadrlar parallel render qilinsa ham sakrash bo'lmaydi.
import * as THREE from 'three';

export const ZONA = { matnTop: 288, top: 620, bottom: 1560, left: 40, right: 1040, xavfsizPast: 1440 };
// Obyekt pastki 1440–1560 oralig'iga kira oladi (u yerda faqat platforma matni) — lekin MATN (yorliq, subtitr) 1440 dan pastga tushmaydi.

// obj — asosiy obyekt (Group/Mesh). Mahalliy qutining 8 burchagi bir marta olinadi.
export function burchaklar(obj, pad = 0.04, filtr = null) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const b = new THREE.Box3();
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry || (filtr ? !filtr(m) : !m.visible)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const bb = m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    b.union(bb);
  });
  b.expandByScalar(pad);
  const p = []; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) p.push(new THREE.Vector3(x, y, z));
  return p;
}

const v = new THREE.Vector3();
// cam: PerspectiveCamera; W,H: kadr o'lchami; nuqtalar: [{pts (mahalliy), obj}] yoki dunyo nuqtalari
// opt.zona — boshqa zona; opt.markaz — true bo'lsa obyekt zonaning o'rtasiga tortiladi (aks holda minimal surish)
export function kadrla(cam, W, H, guruhlar, opt = {}) {
  const Z = { ...ZONA, ...(opt.zona || {}) };
  cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, n = 0;
  for (const g of guruhlar) {
    for (const p of g.pts) {
      v.copy(p); if (g.obj) v.applyMatrix4(g.obj.matrixWorld);
      v.project(cam); if (v.z > 1) continue; n++;
      const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
  }
  if (!n) return { s: 1, dx: 0, dy: 0 };
  const zw = Z.right - Z.left, zh = Z.bottom - Z.top;
  // kichraytirish (zoom-out) — faqat kerak bo'lsa; makro kadrlarda ham obyekt butunligicha ko'rinadi (1-kadrda tanilishi)
  const maxS = opt.maxS ?? 2.6;
  const s = Math.min(maxS, Math.max(1, (y1 - y0) / zh, (x1 - x0) / zw));
  const map = (a, c) => c + (a - c) / s;
  let X0 = map(x0, W / 2), X1 = map(x1, W / 2), Y0 = map(y0, H / 2), Y1 = map(y1, H / 2);
  let dy = 0, dx = 0;
  if (opt.markaz) dy = (Z.top + Z.bottom) / 2 - (Y0 + Y1) / 2;
  else { if (Y0 < Z.top) dy = Z.top - Y0; if (Y1 + dy > Z.bottom) dy = Z.bottom - Y1; }
  if (X0 < Z.left) dx = Z.left - X0; if (X1 + dx > Z.right) dx = Z.right - X1;
  cam.setViewOffset(W, H, (W - W * s) / 2 - dx * s, (H - H * s) / 2 - dy * s, W * s, H * s);
  cam.updateProjectionMatrix();
  return { s, dx, dy, box: [map(x0, W / 2) + dx, map(y0, H / 2) + dy, map(x1, W / 2) + dx, map(y1, H / 2) + dy] };
}

// Yorliq (pill) markazini matn zonasidan va pastki xavfsiz zonadan tashqarida ushlash
export const yorliqY = (y, h = 70) => Math.min(ZONA.xavfsizPast - h / 2 - 10, Math.max(ZONA.top + h / 2 + 6, y));
export const yorliqX = (x, w = 0, chap = false) => chap ? Math.max(ZONA.left + w, x) : Math.min(ZONA.right - w, x);

// Yorliqni obyekt qutisidan TASHQARIGA (yon chetga) joylash. p — langar (ekran), w/h — yorliq o'lchami, box — kadrla().box.
// Qaytaradi: { x, y, chap } — chap=true bo'lsa x yorliqning o'ng cheti (translate -100%).
export function yorliqJoy(p, w, h, box, gap = 22) {
  const y = yorliqY(p.y, h);
  if (!box) return { x: p.x + 120, y, chap: false };
  const ong = ZONA.right - (box[2] + gap), chp = (box[0] - gap) - ZONA.left;
  const ongBirinchi = p.x >= (box[0] + box[2]) / 2;
  const tartib = ongBirinchi ? ['o', 'c'] : ['c', 'o'];
  for (const k of tartib) {
    if (k === 'o' && ong >= w) return { x: box[2] + gap, y, chap: false };
    if (k === 'c' && chp >= w) return { x: box[0] - gap, y, chap: true };
  }
  // ikkala chetga ham sig'masa — kattaroq chetga, ekran chetiga taqab (obyekt qutisining bo'sh burchagiga ozgina kiradi)
  return ong >= chp ? { x: ZONA.right - w, y, chap: false } : { x: ZONA.left + w, y, chap: true };
}

// Dunyo-sahnalar (Qurilish diorama, Texnika xonasi) uchun: kamera nishoni (lookAt) har doim OBYEKT zonasining
// markaziga tushadi (ekran markazi 960 emas, ~1090) va kadr biroz kengayadi (s). Doimiy o'zgarish — sakrash yo'q.
export function markazla(cam, W, H, nishon, opt = {}) {
  const Z = { ...ZONA, ...(opt.zona || {}) }; const s = opt.s ?? 1.1; const Y = opt.y ?? (Z.top + Z.bottom) / 2;
  cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  v.copy(nishon).project(cam); const ty = (-v.y * 0.5 + 0.5) * H, tx = (v.x * 0.5 + 0.5) * W;
  const ny = H / 2 + (ty - H / 2) / s, dy = Y - ny, dx = 0;
  cam.setViewOffset(W, H, (W - W * s) / 2 - dx * s, (H - H * s) / 2 - dy * s, W * s, H * s); cam.updateProjectionMatrix();
  return { s, dx, dy, nishon: [tx, Y] };
}

// ---- Hisob va qo'llash alohida (Texnika: umumiy kadr ↔ yaqin plan silliq aralashadi) ----
export function kadrlaHisob(cam, W, H, guruhlar, opt = {}) {
  const r = kadrla(cam, W, H, guruhlar, opt); cam.clearViewOffset(); cam.updateProjectionMatrix(); return r;
}
export function markazlaHisob(cam, W, H, nishon, opt = {}) {
  const r = markazla(cam, W, H, nishon, opt); cam.clearViewOffset(); cam.updateProjectionMatrix(); return r;
}
export function qolla(cam, W, H, p) {
  const s = p.s, dx = p.dx || 0, dy = p.dy || 0;
  cam.setViewOffset(W, H, (W - W * s) / 2 - dx * s, (H - H * s) / 2 - dy * s, W * s, H * s); cam.updateProjectionMatrix();
}
export const aralash = (a, b, w) => ({ s: a.s + (b.s - a.s) * w, dx: (a.dx || 0) + ((b.dx || 0) - (a.dx || 0)) * w, dy: a.dy + (b.dy - a.dy) * w });
