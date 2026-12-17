// Montaj dvigateli: loyiha modeli, vaqt hisoblari, canvas'da chizish, media elementlarini sinxronlash.
// Hammasi brauzerda; ko'rish (preview) va eksport bitta chizish funksiyasidan foydalanadi.

export const OLCHAM = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080], '4:5': [1080, 1350] };
export const uid = () => Math.random().toString(36).slice(2, 10);
export const kl = (v, a, b) => Math.max(a, Math.min(b, v));
export const vaqtF = (s) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60); const x = s - m * 60; return `${m}:${x.toFixed(1).padStart(4, '0')}`; };

export const FILTRLAR = [
  ['asl', 'Asl', ''],
  ['yorqin', 'Yorqin', 'brightness(1.1) saturate(1.2) contrast(1.04)'],
  ['iliq', 'Iliq', 'sepia(.22) saturate(1.25) hue-rotate(-8deg)'],
  ['sovuq', 'Sovuq', 'saturate(1.05) hue-rotate(14deg) brightness(1.03)'],
  ['kino', 'Kino', 'contrast(1.2) saturate(.85) brightness(.94)'],
  ['retro', 'Retro', 'sepia(.45) contrast(1.08) saturate(.9)'],
  ['oqqora', 'Oq-qora', 'grayscale(1) contrast(1.15)'],
  ['rangdor', 'Rangdor', 'saturate(1.7) contrast(1.06)'],
  ['xira', 'Yumshoq', 'brightness(1.06) contrast(.9) saturate(.9)'],
  ['tun', 'Tun', 'brightness(.82) contrast(1.15) hue-rotate(196deg) saturate(.6)'],
];
export const OTISHLAR = [['yoq', 'Yo‘q'], ['aralash', 'Aralash'], ['qora', 'Qora orqali'], ['oq', 'Oq chaqnash'], ['chap', 'Chapga'], ['tepaga', 'Tepaga'], ['zoom', 'Zoom'], ['parda', 'Parda'], ['xira', 'Xiralash']];
export const KIRISH_ANIM = [['yoq', 'Yo‘q'], ['fade', 'Paydo'], ['zoom', 'Zoom'], ['chap', 'Chapdan'], ['past', 'Pastdan'], ['pop', 'Pop']];
export const MATN_ANIM = [['yoq', 'Yo‘q'], ['fade', 'Paydo'], ['pop', 'Pop'], ['past', 'Pastdan'], ['yozuv', 'Yozuv mashinkasi'], ['sakra', 'Sakrash']];
export const SHRIFTLAR = [['Inter, system-ui, sans-serif', 'Oddiy'], ['"Arial Black", Impact, sans-serif', 'Qalin'], ['Georgia, "Times New Roman", serif', 'Klassik'], ['"Comic Sans MS", "Chalkboard SE", cursive', 'Kulgili'], ['"Courier New", monospace', 'Mashinka']];
export const MATN_USLUB = {
  oddiy: { rang: '#ffffff', chiziq: 0, fon: '', soya: 0.5, qalin: 700 },
  subtitr: { rang: '#ffffff', chiziq: 7, chiziqRang: '#000000', fon: '', soya: 0, qalin: 800 },
  sariq: { rang: '#ffd400', chiziq: 7, chiziqRang: '#000000', fon: '', soya: 0, qalin: 900 },
  fon: { rang: '#111111', chiziq: 0, fon: '#ffffff', soya: 0, qalin: 800 },
  qorafon: { rang: '#ffffff', chiziq: 0, fon: 'rgba(0,0,0,.72)', soya: 0, qalin: 700 },
  neon: { rang: '#7df9ff', chiziq: 0, fon: '', soya: 1, soyaRang: '#00e5ff', qalin: 800 },
  qizil: { rang: '#ffffff', chiziq: 0, fon: '#e5322d', soya: 0, qalin: 900 },
};
export const STIKERLAR = '😂🤣😅😍🥹😎🤔😱😡👍👏🙏🔥💯✨🎉❤️💔⭐️⚡️👀💡📌✅❌⏰📚🎓💼💰📈🛒📱💻🎬🎵🗣️👉👇🤝🫡🙌'.match(/\p{Extended_Pictographic}️?/gu);

// ---------- loyiha modeli ----------
export function yangiLoyiha(nom = 'Yangi montaj', nisbat = '9:16') {
  return { v: 2, nom, nisbat, fon: 'blur', fonRang: '#000000', media: {}, asosiy: [], qatlam: [], matnlar: [], audio: [] };
}
export const dav = (k) => Math.max(0.05, (k.chiq - k.kir) / (k.tezlik || 1));
export function asosiyJoy(p) {
  let t = 0;
  return p.asosiy.map((k, i) => {
    const d = dav(k);
    const o = i > 0 && k.otish && k.otish.tur !== 'yoq' ? Math.min(k.otish.dav || 0.5, d / 2, dav(p.asosiy[i - 1]) / 2) : 0;
    const bosh = Math.max(0, t - o);
    t = bosh + d;
    return { k, bosh, oxir: t, o };
  });
}
export function jamiVaqt(p) {
  const a = asosiyJoy(p);
  if (a.length) return a[a.length - 1].oxir;
  let j = 0;
  for (const x of p.qatlam) j = Math.max(j, x.bosh + dav(x));
  for (const x of p.matnlar) j = Math.max(j, x.bosh + x.dav);
  for (const x of p.audio) j = Math.max(j, x.bosh + dav(x));
  return j;
}
// Ovoz kuchi (fade in/out bilan), lt — elementning ichki vaqti
export const ovozKuchi = (x, lt, d) => {
  let g = x.ovozsiz ? 0 : (x.ovoz ?? 1);
  if (x.fadeIn > 0 && lt < x.fadeIn) g *= lt / x.fadeIn;
  if (x.fadeOut > 0 && lt > d - x.fadeOut) g *= Math.max(0, (d - lt) / x.fadeOut);
  return g;
};
export function filtrMatn(k) {
  const f = (FILTRLAR.find((x) => x[0] === k.filtr) || FILTRLAR[0])[2];
  const s = k.sozla || {};
  const q = [f];
  if (s.yorug) q.push(`brightness(${1 + s.yorug / 100})`);
  if (s.kontrast) q.push(`contrast(${1 + s.kontrast / 100})`);
  if (s.toyin) q.push(`saturate(${1 + s.toyin / 100})`);
  if (s.issiq) q.push(`hue-rotate(${-s.issiq * 0.3}deg)`, s.issiq > 0 ? `sepia(${s.issiq / 250})` : '');
  if (s.xira) q.push(`blur(${s.xira / 10}px)`);
  return q.filter(Boolean).join(' ') || 'none';
}

// ---------- media manbalari ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('sos-montaj', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function idbQoy(k, v) { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); }); }
export async function idbOl(k) { const d = await idb(); return new Promise((ok) => { const r = d.transaction('m').objectStore('m').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); }

// Bir xil origin'dagi /api/media proksisi javobni ≤3.5 MB bo'laklarda beradi — to'liq faylni yig'amiz
export async function toliqOl(url) {
  if (!/^\/api\/media\?|^https:\/\/[^/]*studiya-os\.vercel\.app\/api\/media/.test(url)) { const r = await fetch(url); if (!r.ok) throw new Error('Fayl ochilmadi (' + r.status + ')'); return r.blob(); }
  const qism = []; let bosh = 0, turi = '';
  for (let i = 0; i < 60; i++) {
    const r = await fetch(url, { headers: { Range: `bytes=${bosh}-` } });
    if (!r.ok) throw new Error('Fayl ochilmadi (' + r.status + ')');
    turi = turi || r.headers.get('Content-Type') || '';
    qism.push(await r.arrayBuffer());
    const m = (r.headers.get('Content-Range') || '').match(/bytes (\d+)-(\d+)\/(\d+)/);
    if (r.status === 200 || !m) break;
    bosh = Number(m[2]) + 1; if (bosh >= Number(m[3])) break;
  }
  return new Blob(qism, { type: turi });
}

// ---------- dvigatel ----------
export class Dvigatel {
  constructor() { this.el = new Map(); this.rasm = new Map(); this.src = new Map(); this.onKadr = null; this.ovozlar = new Map(); }
  // Media manzillarini tayyorlash: IndexedDB'dagi fayl → blob URL; Telegram/tashqi → yangi imzoli proksi
  async tayyorla(p, api) {
    const yangi = Object.values(p.media).filter((m) => !this.src.has(m.id));
    if (!yangi.length) return;
    const urllar = yangi.filter((m) => m.asl).map((m) => m.asl), fidlar = yangi.filter((m) => m.fid).map((m) => m.fid);
    let pr = { url: {}, fid: {} };
    if (urllar.length || fidlar.length) { try { pr = await api('proksilar', { urllar, fidlar }); } catch {} }
    for (const m of yangi) {
      if (m.idb) { const b = await idbOl(m.id); if (b) this.src.set(m.id, URL.createObjectURL(b)); else this.src.set(m.id, null); }
      else if (m.fid && pr.fid[m.fid]) this.src.set(m.id, pr.fid[m.fid]);
      else if (m.asl && pr.url[m.asl]) this.src.set(m.id, pr.url[m.asl]);
      else this.src.set(m.id, m.src || null);
    }
  }
  manba(m) { return m ? this.src.get(m.id) : null; }
  elOl(id, m) {
    const src = this.manba(m);
    let e = this.el.get(id);
    if (!e) {
      e = document.createElement(m.tur === 'audio' ? 'audio' : 'video');
      e.crossOrigin = 'anonymous'; e.preload = 'auto'; e.playsInline = true; e.setAttribute('playsinline', ''); e.setAttribute('webkit-playsinline', '');
      e.addEventListener('seeked', () => this.onKadr && this.onKadr());
      e.addEventListener('loadeddata', () => this.onKadr && this.onKadr());
      this.el.set(id, e);
    }
    if (src && e._src !== src) { e._src = src; e.src = src; }
    return e;
  }
  rasmOl(m) {
    let r = this.rasm.get(m.id);
    const src = this.manba(m);
    if (!r && src) { r = new Image(); r.crossOrigin = 'anonymous'; r.onload = () => this.onKadr && this.onKadr(); r.src = src; this.rasm.set(m.id, r); }
    return r;
  }
  // Telefonlarda bitta bosish bilan hamma elementlarni ochib qo'yamiz (iOS: ovozli play faqat foydalanuvchi harakatida)
  ochibQoy() { for (const e of this.el.values()) { const m = e.muted; e.muted = true; const pr = e.play(); if (pr) pr.then(() => { e.pause(); e.muted = m; }).catch(() => { e.muted = m; }); } }
  toxta() { for (const e of this.el.values()) if (!e.paused) e.pause(); }
  tozala(p) {
    const bor = new Set([...p.asosiy, ...p.qatlam, ...p.audio].map((x) => x.id));
    for (const [id, e] of this.el) if (!bor.has(id)) { e.pause(); e.removeAttribute('src'); e.load(); this.el.delete(id); }
  }
  // Vaqt t uchun hamma video/audio elementlarni to'g'ri joyga qo'yadi
  sinxron(p, t, play, ovozYoq = false) {
    const ishla = (x, bosh, oxir) => {
      const m = p.media[x.m];
      if (!m || (m.tur !== 'video' && m.tur !== 'audio')) return;
      const e = this.elOl(x.id, m);
      if (t >= oxir) { if (!e.paused) e.pause(); return; }
      if (t < bosh - 0.02) {
        if (!e.paused) e.pause();
        // Oldindan tayyorlash: yaqin orada boshlanadigan klip boshiga o'tib turadi (o'tishda qora kadr bo'lmasin)
        if (bosh - t < 0.8 && !e.seeking && Math.abs(e.currentTime - x.kir) > 0.05) { try { e.currentTime = x.kir; } catch {} }
        return;
      }
      const lt = Math.max(0, t - bosh), d = oxir - bosh;
      const want = x.kir + lt * (x.tezlik || 1);
      const g = ovozYoq ? 0 : kl(ovozKuchi(x, lt, d), 0, 1);
      e.muted = g <= 0.001; e.volume = kl(g, 0, 1);
      if (Math.abs(e.playbackRate - (x.tezlik || 1)) > 0.001) e.playbackRate = x.tezlik || 1;
      if (play) {
        if (Math.abs(e.currentTime - want) > 0.3 || e.paused && Math.abs(e.currentTime - want) > 0.06) { try { e.currentTime = want; } catch {} }
        if (e.paused) e.play().catch(() => {});
      } else {
        if (!e.paused) e.pause();
        if (Math.abs(e.currentTime - want) > 0.035) { try { e.currentTime = want; } catch {} }
      }
    };
    for (const x of asosiyJoy(p)) ishla(x.k, x.bosh, x.oxir);
    for (const x of p.qatlam) ishla(x, x.bosh, x.bosh + dav(x));
    for (const x of p.audio) ishla(x, x.bosh, x.bosh + dav(x));
  }
  // Hamma kerakli videolar kadrga tayyormi (eksportda kutish uchun)
  tayyormi(p, t) {
    const l = [];
    for (const x of asosiyJoy(p)) if (t >= x.bosh && t < x.oxir) l.push([x.k, x.bosh]);
    for (const x of p.qatlam) if (t >= x.bosh && t < x.bosh + dav(x)) l.push([x, x.bosh]);
    return l.every(([x]) => { const m = p.media[x.m]; if (!m || m.tur !== 'video') return true; const e = this.el.get(x.id); return e && e.readyState >= 2 && !e.seeking; });
  }
}

// ---------- chizish ----------
function manbaOlcham(src) { return src instanceof HTMLVideoElement ? [src.videoWidth, src.videoHeight] : [src.naturalWidth || src.width, src.naturalHeight || src.height]; }

function chizManba(ctx, src, cx, cy, w, h, rot, flip) {
  ctx.save(); ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot * Math.PI / 180);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(src, -w / 2, -h / 2, w, h);
  ctx.restore();
}

// Bitta vizual element (asosiy klip yoki qatlam). fx: o'tish/animatsiya ta'siri {alfa, dx, dy, s, xira, kesX}
function chizKlip(ctx, W, H, p, k, lt, d, dv, fx, asosiy) {
  const m = p.media[k.m]; if (!m) return;
  let src = null;
  if (m.tur === 'video') { const e = dv.el.get(k.id); if (e && e.readyState >= 2) src = e; }
  else if (m.tur === 'rasm') { const r = dv.rasmOl(m); if (r && r.complete && r.naturalWidth) src = r; }
  if (!src) return;
  const [sw, sh] = manbaOlcham(src); if (!sw || !sh) return;
  let alfa = fx.alfa ?? 1, s = fx.s ?? 1, dx = fx.dx || 0, dy = fx.dy || 0;
  // Kirish animatsiyasi
  const a = k.anim || 'yoq', ad = Math.min(0.6, d / 2), ap = ad > 0 ? kl(lt / ad, 0, 1) : 1, ae = 1 - Math.pow(1 - ap, 3);
  if (a === 'fade') alfa *= ae; else if (a === 'zoom') s *= 1.25 - 0.25 * ae; else if (a === 'chap') dx += -(1 - ae) * W; else if (a === 'past') dy += (1 - ae) * H * 0.4, alfa *= ae; else if (a === 'pop') s *= ap < 1 ? 0.7 + 0.3 * ae + Math.sin(ap * Math.PI) * 0.1 : 1;
  // Rasm: yumshoq zoom (Ken Burns)
  if (m.tur === 'rasm' && k.harakat !== 'yoq') s *= 1 + 0.1 * kl(lt / d, 0, 1);
  ctx.save();
  if (fx.kesX != null) { ctx.beginPath(); ctx.rect(0, 0, fx.kesX, H); ctx.clip(); }
  ctx.globalAlpha = kl(alfa * (k.shaffof ?? 1), 0, 1);
  if (asosiy) {
    const qopla = Math.max(W / sw, H / sh), sigdir = Math.min(W / sw, H / sh);
    const base = k.toldir ? qopla : sigdir;
    // Fon: xiralangan nusxa yoki rang (rasm to'liq qoplamasa)
    if (!k.toldir && (Math.abs(sw / sh - W / H) > 0.02 || (k.masshtab ?? 1) < 1)) {
      if (p.fon === 'blur') { ctx.save(); ctx.filter = `blur(${Math.round(W / 24)}px) brightness(.7)`; chizManba(ctx, src, W / 2 + dx, H / 2 + dy, sw * qopla * 1.1 * s, sh * qopla * 1.1 * s, 0, false); ctx.restore(); }
      else { ctx.fillStyle = p.fonRang || '#000'; ctx.fillRect(0, 0, W, H); }
    }
    const sc = base * (k.masshtab ?? 1) * s;
    ctx.filter = filtrMatn(k) + (fx.xira ? ` blur(${fx.xira}px)` : '');
    chizManba(ctx, src, W / 2 + (k.x || 0) * W + dx, H / 2 + (k.y || 0) * H + dy, sw * sc, sh * sc, k.aylan || 0, k.flip);
  } else {
    const w = W * (k.w ?? 0.5) * s, h = w * sh / sw;
    ctx.filter = filtrMatn(k);
    const cx = (k.x ?? 0.5) * W + dx, cy = (k.y ?? 0.5) * H + dy;
    if (k.dumaloq) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2); ctx.clip(); chizManba(ctx, src, cx, cy, w, h, k.aylan || 0, k.flip); ctx.restore(); }
    else {
      if (k.ramka) { ctx.save(); ctx.filter = 'none'; ctx.fillStyle = '#fff'; const b = W * 0.008; ctx.translate(cx, cy); ctx.rotate((k.aylan || 0) * Math.PI / 180); ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); ctx.restore(); }
      chizManba(ctx, src, cx, cy, w, h, k.aylan || 0, k.flip);
    }
  }
  ctx.restore();
  const vin = k.sozla?.vinyetka;
  if (asosiy && vin > 0) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vin / 100})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
}

// Matnni qatorlarga bo'lish
function qatorlar(ctx, matn, maxW) {
  const out = [];
  for (const par of String(matn || '').split('\n')) {
    const so = par.split(' '); let q = '';
    for (const s of so) { const y = q ? q + ' ' + s : s; if (ctx.measureText(y).width > maxW && q) { out.push(q); q = s; } else q = y; }
    out.push(q);
  }
  return out;
}

export function chizMatn(ctx, W, H, m, lt) {
  const u = { ...MATN_USLUB[m.uslub || 'oddiy'], ...(m.rang ? { rang: m.rang } : {}), ...(m.fon != null && m.fonQol ? { fon: m.fon } : {}) };
  const size = (m.olcham || 64) * W / 1080;
  let alfa = 1, s = 1, dy = 0, matn = m.matn || '';
  const ad = Math.min(0.5, m.dav / 3), ap = ad > 0 ? kl(lt / ad, 0, 1) : 1, ae = 1 - Math.pow(1 - ap, 3);
  const a = m.anim || 'yoq';
  if (a === 'fade') alfa = ae; else if (a === 'pop') s = ap < 1 ? 0.5 + 0.5 * ae + Math.sin(ap * Math.PI) * 0.15 : 1; else if (a === 'past') { dy = (1 - ae) * size * 1.5; alfa = ae; }
  else if (a === 'yozuv') { const n = Math.ceil(matn.length * kl(lt / Math.max(0.3, Math.min(m.dav * 0.6, matn.length * 0.06)), 0, 1)); matn = matn.slice(0, n); }
  else if (a === 'sakra') { dy = -Math.abs(Math.sin(lt * 6)) * size * 0.15 * Math.max(0, 1 - lt / 1.5); }
  const od = Math.min(0.3, m.dav / 4);
  if (m.chiqish !== 'yoq' && lt > m.dav - od) alfa *= kl((m.dav - lt) / od, 0, 1);
  if (!matn.trim()) return;
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.font = `${u.qalin || 700} ${size}px ${m.shrift || SHRIFTLAR[0][0]}`;
  ctx.textAlign = m.tekis || 'center'; ctx.textBaseline = 'middle';
  const maxW = W * (m.kenglik || 0.86);
  const qq = qatorlar(ctx, matn, maxW);
  const lh = size * 1.22;
  const cx = (m.x ?? 0.5) * W, cy = (m.y ?? 0.5) * H + dy;
  ctx.translate(cx, cy); if (s !== 1) ctx.scale(s, s); if (m.aylan) ctx.rotate(m.aylan * Math.PI / 180);
  const top = -((qq.length - 1) * lh) / 2;
  const ax = m.tekis === 'left' ? -maxW / 2 : m.tekis === 'right' ? maxW / 2 : 0;
  if (u.fon) {
    ctx.fillStyle = u.fon;
    for (let i = 0; i < qq.length; i++) {
      const w = ctx.measureText(qq[i]).width + size * 0.6, h = lh * 1.02, y = top + i * lh;
      const x0 = m.tekis === 'left' ? ax - size * 0.3 : m.tekis === 'right' ? ax - w + size * 0.3 : -w / 2;
      const r = size * 0.22; ctx.beginPath(); ctx.moveTo(x0 + r, y - h / 2); ctx.arcTo(x0 + w, y - h / 2, x0 + w, y + h / 2, r); ctx.arcTo(x0 + w, y + h / 2, x0, y + h / 2, r); ctx.arcTo(x0, y + h / 2, x0, y - h / 2, r); ctx.arcTo(x0, y - h / 2, x0 + w, y - h / 2, r); ctx.fill();
    }
  }
  if (u.soya) { ctx.shadowColor = u.soyaRang || 'rgba(0,0,0,.6)'; ctx.shadowBlur = size * (u.soyaRang ? 0.5 : 0.18) * u.soya; ctx.shadowOffsetY = u.soyaRang ? 0 : size * 0.05; }
  for (let i = 0; i < qq.length; i++) {
    const y = top + i * lh;
    if (u.chiziq) { ctx.lineJoin = 'round'; ctx.lineWidth = u.chiziq * W / 1080 * (size / 64); ctx.strokeStyle = u.chiziqRang || '#000'; ctx.strokeText(qq[i], ax, y); }
    ctx.fillStyle = u.rang; ctx.fillText(qq[i], ax, y);
  }
  ctx.restore();
}

// Butun kadr: asosiy yo'l (o'tishlar bilan) → qatlamlar → matn va stikerlar
export function chizKadr(ctx, W, H, p, t, dv) {
  ctx.save();
  ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.fillStyle = p.fonRang || '#000'; ctx.fillRect(0, 0, W, H);
  const aj = asosiyJoy(p);
  for (let i = 0; i < aj.length; i++) {
    const x = aj[i];
    if (t < x.bosh || t >= x.oxir) continue;
    const kel = aj[i + 1];
    let fx = {};
    // Shu klip chiqib ketyapti (keyingisining o'tishi ichida)
    if (kel && kel.o > 0 && t >= kel.bosh) {
      const pr = kl((t - kel.bosh) / kel.o, 0, 1), tur = kel.k.otish.tur;
      if (tur === 'chap') fx = { dx: -pr * W }; else if (tur === 'tepaga') fx = { dy: -pr * H }; else if (tur === 'zoom') fx = { s: 1 + pr * 0.3, alfa: 1 - pr }; else if (tur === 'xira') fx = { xira: pr * W / 40, alfa: 1 - pr * 0.5 };
      else if (tur === 'qora' || tur === 'oq') fx = {};
    }
    // Shu klip kirib kelyapti
    if (x.o > 0 && t < x.bosh + x.o) {
      const pr = kl((t - x.bosh) / x.o, 0, 1), tur = x.k.otish.tur;
      if (tur === 'aralash') fx = { alfa: pr }; else if (tur === 'chap') fx = { dx: (1 - pr) * W }; else if (tur === 'tepaga') fx = { dy: (1 - pr) * H }; else if (tur === 'zoom') fx = { s: 0.8 + 0.2 * pr, alfa: pr }; else if (tur === 'parda') fx = { kesX: pr * W }; else if (tur === 'xira') fx = { xira: (1 - pr) * W / 40, alfa: pr };
      else if (tur === 'qora' || tur === 'oq') fx = { alfa: pr < 0.5 ? 0 : 1 };
    }
    chizKlip(ctx, W, H, p, x.k, t - x.bosh, x.oxir - x.bosh, dv, fx, true);
    if (x.o > 0 && t < x.bosh + x.o && (x.k.otish.tur === 'qora' || x.k.otish.tur === 'oq')) {
      const pr = kl((t - x.bosh) / x.o, 0, 1);
      ctx.save(); ctx.globalAlpha = 1 - Math.abs(pr - 0.5) * 2; ctx.fillStyle = x.k.otish.tur === 'oq' ? '#fff' : '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  for (const x of p.qatlam) { const d = dav(x); if (t >= x.bosh && t < x.bosh + d) chizKlip(ctx, W, H, p, x, t - x.bosh, d, dv, {}, false); }
  for (const m of p.matnlar) if (t >= m.bosh && t < m.bosh + m.dav) chizMatn(ctx, W, H, m, t - m.bosh);
  ctx.restore();
}
