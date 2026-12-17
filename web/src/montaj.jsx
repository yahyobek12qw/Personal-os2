// Montaj v2: brauzerdagi video muharrir (CapCut darajasidagi asosiy oqim).
// Yo'llar: video (ketma-ket), musiqa/ovoz (erkin joy), matn/subtitr. Ko'rish — canvas'da jonli; eksport — ffmpeg.wasm (qurilmada).
import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { api, xato, toast, vaqtF, nisbiy, ot, mb, b64, store } from './lib.js';
import { Ic, Skel, Empty, Modal } from './ui.jsx';

const OLCHAM = { '1080x1920': [1080, 1920, 'Reels / Shorts 9:16'], '1920x1080': [1920, 1080, 'YouTube 16:9'], '1080x1080': [1080, 1080, 'Kvadrat 1:1'], '1080x1350': [1080, 1350, 'Post 4:5'] };
const uid = () => Math.random().toString(36).slice(2, 9);
const b64Blob = (b, mime) => { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: mime }); };
const LOKAL = new Map(); // lokal id → objectURL (qurilmadan qo'shilgan fayllar, faqat shu sessiyada)
const KADRLAR = new Map(); // src → {url, dur} filmstrip
const TOLQIN = new Map(); // src → Float32 peaks
const AI_OVOZ = { Kore: 'Ayol · xotirjam', Aoede: 'Ayol · yengil', Leda: 'Ayol · yosh', Puck: 'Erkak · quvnoq', Charon: 'Erkak · jiddiy', Fenrir: 'Erkak · jo‘shqin', Orus: 'Erkak · ishonchli' };
const USLUBLAR = {
  subtitr: { olcham: 58, rang: '#ffffff', fon: false, qalin: true, joy: 'past' },
  sariq: { olcham: 64, rang: '#FFD84D', fon: false, qalin: true, joy: 'past' },
  fonli: { olcham: 60, rang: '#ffffff', fon: true, qalin: true, joy: 'past' },
  sarlavha: { olcham: 96, rang: '#ffffff', fon: false, qalin: true, joy: 'yuqori' },
  hook: { olcham: 84, rang: '#141413', fon: '#FFD84D', qalin: true, joy: 'orta' },
};

export function Montaj({ id }) {
  return id ? <Muharrir id={id} /> : <Royxat />;
}

function Royxat() {
  const [d, setD] = useState(null);
  const yukla = () => api('montajlar').then(setD).catch(xato);
  useEffect(() => { yukla(); }, []);
  const yangi = async (olcham) => { const r = await api('montajSaqla', { x: { nom: 'Yangi montaj', olcham } }); ot('montaj/' + r.id); };
  return (
    <div class="page">
      <div class="ph"><div><h1>Montaj</h1><div class="sub">Studiyadagi va qurilmadagi videolarni shu yerda kesing, ulang, ovozini to‘g‘rilang, subtitr va matn qo‘shing, eksport qiling.</div></div></div>
      <div class="grid4" style="margin-bottom:20px">{Object.entries(OLCHAM).map(([k, [w, h, n]]) => (
        <button class="card p col" style="align-items:center;gap:8px" onClick={() => yangi(k)}>
          <span style={`width:${w > h ? 64 : (64 * w) / h}px;height:${h > w ? 64 : (64 * h) / w}px;border:2px solid var(--clay);border-radius:6px`} />
          <b style="font-weight:600">{n}</b><span class="tiny mut">{w}×{h}</span>
        </button>))}</div>
      <h2 style="margin-bottom:10px">Loyihalar</h2>
      {!d ? <Skel h={160} /> : !d.items.length ? <Empty>Hali montaj yo‘q. Yuqoridan o‘lchamni tanlab boshlang yoki Studiya/Fayllar’dagi «Montaj» tugmasini bosing.</Empty> : (
        <div class="grid3">{d.items.map((m) => (
          <div class="card p col gap8" style="gap:8px">
            <a href={'#/montaj/' + m.id} class="row" style="color:inherit"><span style="width:38px;height:38px;border-radius:10px;background:var(--panel);display:flex;align-items:center;justify-content:center"><Ic n="cut" c="var(--clayD)" /></span><div class="grow col"><b style="font-weight:600" class="ell">{m.nom}</b><span class="tiny mut">{OLCHAM[m.olcham]?.[2] || m.olcham} · {m.klip || 0} klip</span></div></a>
            <div class="between"><span class="tiny mut">{nisbiy(m.updated_at)}</span><span class="row">{m.natija_url && <span class="pill ok">Eksport</span>}<button class="ib" title="O‘chirish" onClick={async () => { if (!confirm('Montaj o‘chirilsinmi?')) return; await api('montajOchir', { id: m.id }); yukla(); }}><Ic n="trash" s={15} /></button></span></div>
          </div>))}</div>
      )}
    </div>
  );
}

// ---------- matn qatlami (ko'rish va eksport uchun bir xil) ----------
export function matnChiz(ctx, t, W, H) {
  const s = (t.olcham || 64) * (W / 1080);
  ctx.save();
  ctx.font = `${t.qalin === false ? 500 : 800} ${s}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const maxW = W * 0.86;
  const sozlar = String(t.matn || '').split(/\s+/); const qator = []; let q = '';
  for (const w of sozlar) { const x = q ? q + ' ' + w : w; if (ctx.measureText(x).width > maxW && q) { qator.push(q); q = w; } else q = x; }
  if (q) qator.push(q);
  const lh = s * 1.2;
  const yc = t.y != null ? H * t.y : t.joy === 'yuqori' ? H * 0.16 : t.joy === 'orta' ? H * 0.5 : H * 0.76;
  const y0 = yc - ((qator.length - 1) * lh) / 2;
  qator.forEach((l, i) => {
    const y = y0 + i * lh;
    if (t.fon) {
      const w = ctx.measureText(l).width + s * 0.6;
      ctx.fillStyle = t.fon === true ? 'rgba(20,20,19,.8)' : t.fon;
      const r = s * 0.22, x = W / 2 - w / 2, h = lh * 0.98, yy = y - h / 2;
      ctx.beginPath(); ctx.moveTo(x + r, yy); ctx.arcTo(x + w, yy, x + w, yy + h, r); ctx.arcTo(x + w, yy + h, x, yy + h, r); ctx.arcTo(x, yy + h, x, yy, r); ctx.arcTo(x, yy, x + w, yy, r); ctx.fill();
    } else { ctx.lineWidth = s * 0.16; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(l, W / 2, y); }
    ctx.fillStyle = t.rang || '#ffffff';
    ctx.fillText(l, W / 2, y);
  });
  ctx.restore();
}

// Proksi orqali (≤3.5 MB bo'laklar) to'liq faylni yuklab olish
async function toliqYukla(url, progress) {
  if (url.startsWith('blob:')) return new Uint8Array(await (await fetch(url)).arrayBuffer());
  const qismlar = []; let bosh = 0; let jami = null;
  for (let i = 0; i < 400; i++) {
    const r = await fetch(url, { headers: { Range: `bytes=${bosh}-` } });
    if (!r.ok && r.status !== 206) throw new Error('Fayl yuklanmadi: ' + r.status);
    const b = new Uint8Array(await r.arrayBuffer());
    qismlar.push(b);
    const cr = r.headers.get('Content-Range');
    if (r.status === 200 || !cr) break;
    jami = Number(cr.split('/')[1]) || null;
    bosh += b.length;
    progress && progress(jami ? bosh / jami : 0);
    if (!jami || bosh >= jami || !b.length) break;
  }
  const n = qismlar.reduce((a, b) => a + b.length, 0); const out = new Uint8Array(n); let o = 0;
  for (const q of qismlar) { out.set(q, o); o += q.length; }
  return out;
}
const MANBA = (k) => (k.lokal ? LOKAL.get(k.lokal) : k.src);
const davomiylik = (k) => Math.max(0.1, (k.oxiri - k.boshi) / (k.tezlik || 1));
const fadeAlpha = (k, ichi) => { const d = davomiylik(k); let a = 1; if (k.kirish > 0) a = Math.min(a, ichi / k.kirish); if (k.chiqish > 0) a = Math.min(a, (d - ichi) / k.chiqish); return Math.max(0, Math.min(1, a)); };

// filmstrip: manbadan N ta kadr
async function kadrlarYasa(src, dur) {
  if (KADRLAR.has(src)) return KADRLAR.get(src);
  const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.preload = 'auto'; v.src = src;
  await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; setTimeout(r, 8000); });
  const n = Math.max(4, Math.min(16, Math.round(dur / 2)));
  const th = 48, tw = Math.round((th * (v.videoWidth || 9)) / (v.videoHeight || 16));
  const c = document.createElement('canvas'); c.width = tw * n; c.height = th; const ctx = c.getContext('2d');
  for (let i = 0; i < n; i++) {
    await new Promise((r) => { v.onseeked = r; v.currentTime = Math.min(dur - 0.05, (dur * (i + 0.5)) / n); setTimeout(r, 1500); });
    try { ctx.drawImage(v, i * tw, 0, tw, th); } catch {}
  }
  const res = { url: c.toDataURL('image/jpeg', 0.6), dur };
  KADRLAR.set(src, res);
  return res;
}
// to'lqin: audio cho'qqilari
async function tolqinYasa(src) {
  if (TOLQIN.has(src)) return TOLQIN.get(src);
  const data = await toliqYukla(src);
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ac.decodeAudioData(data.buffer.slice(0));
  const ch = buf.getChannelData(0); const n = 600; const qadam = Math.floor(ch.length / n); const p = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * qadam; j < (i + 1) * qadam; j += 32) m = Math.max(m, Math.abs(ch[j] || 0)); p[i] = m; }
  ac.close();
  const res = { p, dur: buf.duration };
  TOLQIN.set(src, res);
  return res;
}
function tolqinSvg(t, boshi, oxiri) {
  if (!t) return '';
  const a = Math.floor((boshi / t.dur) * t.p.length), b = Math.ceil((oxiri / t.dur) * t.p.length);
  const s = Array.from(t.p.slice(a, b)); if (!s.length) return '';
  const max = Math.max(0.05, ...s);
  const path = s.map((v, i) => `M${i} ${20 - (v / max) * 18}V${20 + (v / max) * 18}`).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${s.length} 40' preserveAspectRatio='none'><path d='${path}' stroke='%235E7046' stroke-width='.8' opacity='.55'/></svg>`).replace(/%25/g, '%')}")`;
}

// WAV (16 kHz mono) — subtitr uchun
function wav(buf) {
  const sr = buf.sampleRate, n = buf.length, out = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
  const d = buf.getChannelData(0); for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 0x7fff, true);
  return new Blob([out.buffer], { type: 'audio/wav' });
}
async function klipOvozi(k, sr = 16000) {
  const data = await toliqYukla(MANBA(k));
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ac.decodeAudioData(data.buffer.slice(0)); ac.close();
  const bosh = k.boshi, uz = Math.min(k.oxiri, buf.duration) - bosh;
  if (uz <= 0.2) return null;
  const off = new OfflineAudioContext(1, Math.ceil(uz * sr), sr);
  const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(0, bosh, uz);
  return wav(await off.startRendering());
}

function Muharrir({ id }) {
  const [m, setM] = useState(null);
  const [tl, setTlRaw] = useState({ klipler: [], musiqa: [], matnlar: [] });
  const [tanlov, setTanlov] = useState(null); // {yol:'v'|'a'|'t', id}
  const [t, setT] = useState(0);
  const [oyna, setOyna] = useState(false);
  const [px, setPx] = useState(60);
  const [lib, setLib] = useState('studiya');
  const [pan, setPan] = useState('media'); // mobil: pastki panel — media yoki tahrir
  const [aiO, setAiO] = useState({ matn: '', ovoz: 'Kore', uslub: '', band: false });
  const [libD, setLibD] = useState({});
  const [eks, setEks] = useState(false);
  const [sub, setSub] = useState(false);
  const [holat, setHolat] = useState('');
  const [xavfsiz, setXavfsiz] = useState(false);
  const [vizual, setVizual] = useState(0);
  const [tutish, setTutish] = useState(null); // drag reorder indikatori
  const canvas = useRef(); const mediaEl = useRef(new Map()); const raf = useRef(); const tRef = useRef(0); const tlRef = useRef(tl); tlRef.current = tl;
  const saqlaT = useRef(); const tarix = useRef({ orqa: [], old: [] }); const yuklandi = useRef(false);

  // tarix (Ctrl+Z / Ctrl+Shift+Z)
  const setTl = (fn, opt = {}) => setTlRaw((o) => { const n = typeof fn === 'function' ? fn(o) : fn; if (n !== o && opt.tarix !== false && yuklandi.current) { tarix.current.orqa.push(o); if (tarix.current.orqa.length > 100) tarix.current.orqa.shift(); tarix.current.old = []; } return n; });
  const ortga = () => { const h = tarix.current; if (!h.orqa.length) return toast('Ortga qaytadigan amal yo‘q'); h.old.push(tlRef.current); setTlRaw(h.orqa.pop()); };
  const oldinga = () => { const h = tarix.current; if (!h.old.length) return; h.orqa.push(tlRef.current); setTlRaw(h.old.pop()); };

  // ----- yuklash -----
  useEffect(() => {
    api('montaj', { id }).then((r) => {
      setM(r);
      const x = r.timeline || {};
      const yangi = (l) => (l || []).map((k) => (k.url || k.fid ? { ...k, src: null, xato: undefined } : k));
      const t0 = { klipler: yangi(x.klipler), musiqa: yangi(x.musiqa), matnlar: x.matnlar || [] };
      const qs = new URLSearchParams(location.hash.split('?')[1] || '');
      if (qs.get('src')) { t0.klipler.push({ id: uid(), nom: 'Studiya videosi', tur: 'video', url: qs.get('src'), src: null, boshi: 0, oxiri: 0, ovoz: 1 }); history.replaceState(null, '', '#/montaj/' + id); }
      if (qs.get('f')) { try { const f = JSON.parse(qs.get('f')); t0[f.tur === 'ovoz' ? 'musiqa' : 'klipler'].push({ id: uid(), nom: f.nom || 'Fayl', tur: f.tur === 'ovoz' ? 'audio' : f.tur === 'rasm' ? 'rasm' : 'video', src: f.src, fid: f.fid || null, url: f.url || null, boshi: 0, oxiri: f.tur === 'rasm' ? 3 : 0, ovoz: 1, joy: 0 }); } catch {} history.replaceState(null, '', '#/montaj/' + id); }
      setTlRaw(t0);
      setTimeout(() => { yuklandi.current = true; }, 500);
    }).catch((e) => { xato(e); ot('montaj'); });
  }, [id]);

  // eskirgan havolalarni yangilash
  useEffect(() => {
    const kerak = [...tl.klipler, ...tl.musiqa].filter((k) => (k.url || k.fid) && !k.src && !k.xato);
    if (!kerak.length) return;
    api('proksilar', { urllar: kerak.filter((k) => k.url).map((k) => k.url), fidlar: kerak.filter((k) => k.fid).map((k) => k.fid) }).then((r) => {
      const f = (l) => l.map((k) => { if (k.src || !(k.url || k.fid)) return k; const s = k.url ? r.url[k.url] : r.fid[k.fid]; return s ? { ...k, src: s } : { ...k, xato: 'Manba topilmadi' }; });
      setTlRaw((o) => ({ ...o, klipler: f(o.klipler), musiqa: f(o.musiqa) }));
    }).catch(() => {});
  }, [tl.klipler.length, tl.musiqa.length]);

  // media elementlari, o'lcham, davomiylik, filmstrip va to'lqin
  useEffect(() => {
    const el = mediaEl.current;
    for (const k of [...tl.klipler, ...tl.musiqa]) {
      const src = MANBA(k);
      if (!src || el.has(k.id)) continue;
      let e;
      if (k.tur === 'rasm') { e = new Image(); e.crossOrigin = 'anonymous'; e.onload = () => setTlRaw((o) => ({ ...o, klipler: o.klipler.map((x) => (x.id === k.id ? { ...x, w: e.naturalWidth, h: e.naturalHeight } : x)) })); e.src = src; }
      else {
        e = document.createElement(k.tur === 'audio' ? 'audio' : 'video');
        e.crossOrigin = 'anonymous'; e.preload = 'auto'; e.playsInline = true; e.src = src;
        e.onloadedmetadata = () => {
          const d = e.duration;
          if (!isFinite(d)) return;
          setTlRaw((o) => { const f = (l) => l.map((x) => (x.id === k.id ? { ...x, manbaUz: d, w: e.videoWidth || x.w, h: e.videoHeight || x.h, oxiri: x.oxiri > 0 ? Math.min(x.oxiri, d) : d } : x)); return { ...o, klipler: f(o.klipler), musiqa: f(o.musiqa) }; });
          if (k.tur === 'video') kadrlarYasa(src, d).then(() => setVizual((v) => v + 1)).catch(() => {});
          if (k.tur === 'audio') tolqinYasa(src).then(() => setVizual((v) => v + 1)).catch(() => {});
        };
      }
      el.set(k.id, e);
    }
  }, [tl]);

  // avtomatik saqlash
  useEffect(() => {
    if (!m || !yuklandi.current) return;
    clearTimeout(saqlaT.current); setHolat('…');
    saqlaT.current = setTimeout(async () => {
      const toza = (l) => l.map(({ manbaUz, xato: _x, ...k }) => (k.lokal ? { ...k, src: null } : k));
      try { await api('montajSaqla', { id, x: { timeline: { klipler: toza(tl.klipler), musiqa: toza(tl.musiqa), matnlar: tl.matnlar } } }); setHolat('Saqlandi'); } catch { setHolat('Saqlanmadi'); }
    }, 1200);
  }, [tl]);

  const jami = tl.klipler.reduce((a, k) => a + davomiylik(k), 0);
  const [W, H] = OLCHAM[m?.olcham || '1080x1920'] || [1080, 1920];

  // ----- kadr chizish -----
  const joriyKlip = (tt) => { let a = 0; for (const k of tlRef.current.klipler) { const d = davomiylik(k); if (tt < a + d) return { k, ichi: tt - a, bosh: a }; a += d; } return null; };
  const chiz = useCallback((tt) => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d');
    ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const j = joriyKlip(tt);
    if (j) {
      const k = j.k; const e = mediaEl.current.get(k.id);
      if (e && (e.readyState >= 2 || e.complete)) {
        const iw = e.videoWidth || e.naturalWidth, ih = e.videoHeight || e.naturalHeight;
        if (iw && ih) {
          const base = k.toldir ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
          const s = base * (k.zum || 1), dw = iw * s, dh = ih * s;
          ctx.globalAlpha = fadeAlpha(k, j.ichi);
          ctx.filter = `brightness(${k.yorug ?? 1}) contrast(${k.kontrast ?? 1}) saturate(${k.toyinish ?? 1})`;
          ctx.drawImage(e, (W - dw) / 2 + (k.x || 0) * W, (H - dh) / 2 + (k.y || 0) * H, dw, dh);
          ctx.globalAlpha = 1; ctx.filter = 'none';
        }
      }
    }
    for (const x of tlRef.current.matnlar) if (tt >= x.bosh && tt < x.oxir) matnChiz(ctx, x, W, H);
  }, [W, H]);

  const qidir = (tt) => {
    tt = Math.max(0, Math.min(tt, Math.max(0, jami - 0.001)));
    tRef.current = tt; setT(tt);
    const j = joriyKlip(tt);
    mediaEl.current.forEach((e) => { if (e.pause) e.pause(); });
    if (j) { const e = mediaEl.current.get(j.k.id); if (e && e.tagName === 'VIDEO') { try { e.currentTime = j.k.boshi + j.ichi * (j.k.tezlik || 1); } catch {} e.onseeked = () => chiz(tRef.current); } }
    chiz(tt);
  };

  // ----- ijro -----
  useEffect(() => {
    if (!oyna) { mediaEl.current.forEach((e) => e.pause && e.pause()); cancelAnimationFrame(raf.current); return; }
    let oxirgi = performance.now(); let aktiv = null;
    const sikl = (now) => {
      const dt = (now - oxirgi) / 1000; oxirgi = now;
      const tt = tRef.current + dt;
      if (tt >= jami) { setOyna(false); qidir(0); return; }
      tRef.current = tt; setT(tt);
      const j = joriyKlip(tt);
      if (j) {
        const k = j.k; const e = mediaEl.current.get(k.id);
        const pos = k.boshi + j.ichi * (k.tezlik || 1);
        if (aktiv !== k.id) {
          if (aktiv) { const p = mediaEl.current.get(aktiv); p && p.pause && p.pause(); }
          aktiv = k.id;
          if (e && e.tagName === 'VIDEO') { e.currentTime = pos; e.playbackRate = k.tezlik || 1; e.play().catch(() => {}); }
        } else if (e && e.tagName === 'VIDEO' && Math.abs(e.currentTime - pos) > 0.35) e.currentTime = pos;
        if (e && e.tagName === 'VIDEO') { const v = (k.ovozsiz ? 0 : k.ovoz ?? 1) * fadeAlpha(k, j.ichi); e.volume = Math.min(1, v); e.muted = v === 0; }
      }
      for (const a of tlRef.current.musiqa) {
        const e = mediaEl.current.get(a.id); if (!e) continue;
        const ichida = tt >= a.joy && tt < a.joy + davomiylik(a);
        if (ichida) { const pos = a.boshi + (tt - a.joy); const v = Math.min(1, (a.ovoz ?? 1) * fadeAlpha(a, tt - a.joy)); e.volume = v; if (e.paused) { e.currentTime = pos; e.play().catch(() => {}); } else if (Math.abs(e.currentTime - pos) > 0.4) e.currentTime = pos; }
        else if (!e.paused) e.pause();
      }
      chiz(tt);
      raf.current = requestAnimationFrame(sikl);
    };
    raf.current = requestAnimationFrame(sikl);
    return () => cancelAnimationFrame(raf.current);
  }, [oyna]);
  useEffect(() => { if (!oyna) chiz(tRef.current); }, [tl, W, H]);
  useEffect(() => { const i = setInterval(() => { if (!oyna) chiz(tRef.current); }, 600); return () => clearInterval(i); }, [oyna, chiz]);

  // ----- kutubxona -----
  useEffect(() => {
    if (libD[lib]) return;
    if (lib === 'studiya') api('studiyaMedia').then((r) => setLibD((o) => ({ ...o, studiya: r.items.map((x) => ({ nom: `${x.loyiha} · ${x.nom}`, tur: x.tur === 'ovoz' ? 'audio' : 'video', src: x.src, url: x.url, thumb: x.thumb })) }))).catch(xato);
    if (lib === 'fayllar') api('fayllar').then((r) => setLibD((o) => ({ ...o, fayllar: r.items.filter((x) => x.manba === 'telegram' && ['video', 'ovoz', 'rasm'].includes(x.tur) && x.src && !x.katta).map((x) => ({ nom: x.element?.nom || x.nom, tur: x.tur === 'ovoz' ? 'audio' : x.tur === 'rasm' ? 'rasm' : 'video', src: x.src, fid: x.fid, thumb: x.thumb, hajm: x.hajm })) }))).catch(xato);
  }, [lib]);

  useEffect(() => { if (tanlov) setPan('tahrir'); }, [tanlov?.id]);

  // AI ovoz kliplari: manba sessiyada saqlanadi — sahifa qayta ochilsa matndan qayta yaratiladi
  const aiTiklandi = useRef(new Set());
  useEffect(() => {
    if (!yuklandi.current && !tl.musiqa.length) return;
    for (const k of tl.musiqa) {
      if (!k.ai || !k.lokal || LOKAL.get(k.lokal) || aiTiklandi.current.has(k.lokal)) continue;
      aiTiklandi.current.add(k.lokal);
      api('ovozYasa', k.ai).then((r) => { LOKAL.set(k.lokal, URL.createObjectURL(b64Blob(r.audio, r.mime))); setTl((o) => ({ ...o }), { tarix: false }); }).catch(() => {});
    }
  }, [tl.musiqa]);
  const aiOvoz = async () => {
    const matn = aiO.matn.trim(); if (matn.length < 2) return toast('Matn yozing');
    setAiO((o) => ({ ...o, band: true }));
    try {
      const sor = { matn, ovoz: aiO.ovoz, uslub: aiO.uslub };
      const r = await api('ovozYasa', sor);
      const lid = uid(); LOKAL.set(lid, URL.createObjectURL(b64Blob(r.audio, r.mime)));
      aiTiklandi.current.add(lid);
      const k = { id: uid(), nom: '🎙 ' + matn.slice(0, 28), tur: 'audio', src: null, url: null, fid: null, lokal: lid, ai: sor, boshi: 0, oxiri: 0, ovoz: 1, joy: tRef.current };
      setTl((o) => ({ ...o, musiqa: [...o.musiqa, k] })); setTanlov({ yol: 'a', id: k.id });
      toast(`AI ovoz qo‘shildi · ${r.soniya} s`);
    } catch (e) { xato(e); }
    setAiO((o) => ({ ...o, band: false }));
  };

  const qosh = (x) => {
    const k = { id: uid(), nom: x.nom, tur: x.tur, src: x.src || null, url: x.url || null, fid: x.fid || null, lokal: x.lokal || null, boshi: 0, oxiri: x.tur === 'rasm' ? 3 : 0, ovoz: 1, joy: 0 };
    if (x.tur === 'audio') { k.joy = tRef.current; setTl((o) => ({ ...o, musiqa: [...o.musiqa, k] })); }
    else setTl((o) => ({ ...o, klipler: [...o.klipler, k] }));
    setTanlov({ yol: x.tur === 'audio' ? 'a' : 'v', id: k.id });
  };
  const lokalQosh = (fs) => { for (const f of fs) { const lid = uid(); LOKAL.set(lid, URL.createObjectURL(f)); qosh({ nom: f.name, tur: f.type.startsWith('audio/') ? 'audio' : f.type.startsWith('image/') ? 'rasm' : 'video', lokal: lid }); } };
  const matnQosh = (uslub = 'fonli', matn = 'Matn') => { const x = { id: uid(), matn, bosh: tRef.current, oxir: Math.min(tRef.current + 3, Math.max(jami, 3)), uslub, ...USLUBLAR[uslub] }; setTl((o) => ({ ...o, matnlar: [...o.matnlar, x] })); setTanlov({ yol: 't', id: x.id }); };

  // ----- tahrirlash -----
  const kalit = (yol) => (yol === 'v' ? 'klipler' : yol === 'a' ? 'musiqa' : 'matnlar');
  const tanlangan = tanlov && tl[kalit(tanlov.yol)].find((x) => x.id === tanlov.id);
  const ozg = (x, opt) => setTl((o) => ({ ...o, [kalit(tanlov.yol)]: o[kalit(tanlov.yol)].map((k) => (k.id === tanlov.id ? { ...k, ...x } : k)) }), opt);
  function och() { if (!tanlov) return; setTl((o) => ({ ...o, [kalit(tanlov.yol)]: o[kalit(tanlov.yol)].filter((k) => k.id !== tanlov.id) })); setTanlov(null); }
  function nusxa() {
    if (!tanlangan) return;
    const y = { ...tanlangan, id: uid() };
    if (tanlov.yol === 't') { const d = y.oxir - y.bosh; y.bosh = tanlangan.oxir; y.oxir = y.bosh + d; }
    if (tanlov.yol === 'a') y.joy = tanlangan.joy + davomiylik(tanlangan);
    const e = mediaEl.current.get(tanlangan.id); if (e && e.cloneNode) { const e2 = e.cloneNode(); e2.crossOrigin = 'anonymous'; mediaEl.current.set(y.id, e2); }
    setTl((o) => { const l = [...o[kalit(tanlov.yol)]]; l.splice(l.findIndex((x) => x.id === tanlangan.id) + 1, 0, y); return { ...o, [kalit(tanlov.yol)]: l }; });
    setTanlov({ yol: tanlov.yol, id: y.id });
  }
  function bol() {
    const tt = tRef.current;
    if (tanlov?.yol === 'a' && tanlangan) {
      const k = tanlangan; const n = k.boshi + (tt - k.joy);
      if (n - k.boshi < 0.1 || k.oxiri - n < 0.1) return;
      const a = { ...k, oxiri: n, chiqish: 0 }, b = { ...k, id: uid(), boshi: n, joy: tt, kirish: 0 };
      const e = mediaEl.current.get(k.id); if (e) { const e2 = e.cloneNode(); e2.crossOrigin = 'anonymous'; mediaEl.current.set(b.id, e2); }
      setTl((o) => ({ ...o, musiqa: o.musiqa.flatMap((x) => (x.id === k.id ? [a, b] : [x])) })); return toast('Bo‘lindi');
    }
    const j = joriyKlip(tt); if (!j) return;
    const k = j.k, nuqta = k.boshi + j.ichi * (k.tezlik || 1);
    if (nuqta - k.boshi < 0.1 || k.oxiri - nuqta < 0.1) return;
    const a = { ...k, oxiri: nuqta, chiqish: 0 }, b = { ...k, id: uid(), boshi: nuqta, kirish: 0 };
    const e = mediaEl.current.get(k.id); if (e) { const e2 = e.cloneNode(); e2.crossOrigin = 'anonymous'; mediaEl.current.set(b.id, e2); }
    setTl((o) => ({ ...o, klipler: o.klipler.flatMap((x) => (x.id === k.id ? [a, b] : [x])) }));
    toast('Bo‘lindi');
  }
  function ovozAjrat() {
    if (!tanlangan || tanlov.yol !== 'v' || tanlangan.tur !== 'video') return;
    let bosh = 0; for (const k of tl.klipler) { if (k.id === tanlangan.id) break; bosh += davomiylik(k); }
    const a = { id: uid(), nom: '♪ ' + tanlangan.nom, tur: 'audio', src: tanlangan.src, url: tanlangan.url, fid: tanlangan.fid, lokal: tanlangan.lokal, boshi: tanlangan.boshi, oxiri: tanlangan.oxiri, ovoz: tanlangan.ovoz ?? 1, joy: bosh };
    setTl((o) => ({ ...o, klipler: o.klipler.map((x) => (x.id === tanlangan.id ? { ...x, ovozsiz: true } : x)), musiqa: [...o.musiqa, a] }));
    toast('Ovoz alohida yo‘lga ajratildi');
  }

  // ----- klaviatura -----
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? oldinga() : ortga(); }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); oldinga(); }
      else if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); nusxa(); }
      else if (e.code === 'Space') { e.preventDefault(); setOyna((o) => !o); }
      else if (e.key === 's' || e.key === 'S') bol();
      else if ((e.key === 'Delete' || e.key === 'Backspace') && tanlov) och();
      else if (e.key === 'ArrowLeft') qidir(tRef.current - (e.shiftKey ? 1 : 1 / 30));
      else if (e.key === 'ArrowRight') qidir(tRef.current + (e.shiftKey ? 1 : 1 / 30));
      else if (e.key === '=' || e.key === '+') setPx((p) => Math.min(260, p * 1.25));
      else if (e.key === '-') setPx((p) => Math.max(12, p / 1.25));
      else if (e.key === 'Home') qidir(0);
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  // ----- timeline sudrash (kesish, ko'chirish, yopishish) -----
  const yopishNuqtalar = () => { const l = [0, tRef.current]; let a = 0; for (const k of tlRef.current.klipler) { a += davomiylik(k); l.push(a); } for (const k of tlRef.current.musiqa) l.push(k.joy, k.joy + davomiylik(k)); for (const k of tlRef.current.matnlar) l.push(k.bosh, k.oxir); return l; };
  const yopish = (v, l) => { const chegara = 8 / px; let best = v, bd = chegara; for (const p of l) { const d = Math.abs(p - v); if (d < bd) { bd = d; best = p; } } return best; };
  const sudra = (e, k, yol, tur) => {
    e.stopPropagation(); e.preventDefault();
    setTanlov({ yol, id: k.id });
    const x0 = e.clientX, k0 = { ...k };
    const key = kalit(yol);
    const nuqta = yopishNuqtalar().filter((p) => ![k0.joy, k0.bosh, k0.oxir].includes(p));
    let birinchi = true;
    const harakat = (ev) => {
      const ds = (ev.clientX - x0) / px;
      if (Math.abs(ev.clientX - x0) < 2) return;
      setTl((o) => ({ ...o, [key]: o[key].map((x) => {
        if (x.id !== k.id) return x;
        if (yol === 't') {
          if (tur === 'l') return { ...x, bosh: Math.max(0, Math.min(k0.oxir - 0.2, yopish(k0.bosh + ds, nuqta))) };
          if (tur === 'r') return { ...x, oxir: Math.max(k0.bosh + 0.2, yopish(k0.oxir + ds, nuqta)) };
          const d = k0.oxir - k0.bosh; const b = Math.max(0, yopish(k0.bosh + ds, nuqta)); return { ...x, bosh: b, oxir: b + d };
        }
        const max = x.manbaUz || (x.tur === 'rasm' ? 600 : k0.oxiri);
        if (tur === 'l') return { ...x, boshi: Math.max(0, Math.min(k0.oxiri - 0.2, k0.boshi + ds * (x.tezlik || 1))) };
        if (tur === 'r') return { ...x, oxiri: Math.min(max, Math.max(k0.boshi + 0.2, k0.oxiri + ds * (x.tezlik || 1))) };
        if (yol === 'a') return { ...x, joy: Math.max(0, yopish(k0.joy + ds, nuqta)) };
        return x;
      }) }), { tarix: birinchi });
      birinchi = false;
    };
    const tug = () => { removeEventListener('pointermove', harakat); removeEventListener('pointerup', tug); };
    addEventListener('pointermove', harakat); addEventListener('pointerup', tug);
  };
  // video kliplarini sudrab tartibini o'zgartirish
  const tartibla = (e, k, bosh) => {
    if (e.target.classList.contains('h')) return;
    e.preventDefault();
    setTanlov({ yol: 'v', id: k.id });
    const x0 = e.clientX; const tr = e.currentTarget.parentElement.getBoundingClientRect();
    let kochdi = false; let joy = null;
    const harakat = (ev) => {
      if (Math.abs(ev.clientX - x0) > 6) kochdi = true;
      if (!kochdi) return;
      const tt = (ev.clientX - tr.left) / px; let a = 0; joy = tlRef.current.klipler.length;
      for (const [i, x] of tlRef.current.klipler.entries()) { const d = davomiylik(x); if (tt < a + d / 2) { joy = i; break; } a += d; }
      let pos = 0; for (let i = 0; i < joy; i++) pos += davomiylik(tlRef.current.klipler[i]);
      setTutish(pos);
    };
    const tug = () => {
      removeEventListener('pointermove', harakat); removeEventListener('pointerup', tug); setTutish(null);
      if (!kochdi) { qidir(bosh + 0.001); return; }
      setTl((o) => { const l = [...o.klipler]; const i = l.findIndex((x) => x.id === k.id); const [el] = l.splice(i, 1); let j2 = joy > i ? joy - 1 : joy; l.splice(j2, 0, el); return { ...o, klipler: l }; });
    };
    addEventListener('pointermove', harakat); addEventListener('pointerup', tug);
  };

  if (!m) return <div class="page"><Skel h={400} /></div>;
  const kenglik = Math.max(jami, ...tl.musiqa.map((a) => a.joy + davomiylik(a)), ...tl.matnlar.map((x) => x.oxir), 10) * px + 120;
  const ekranH = Math.min(innerHeight * (innerWidth < 900 ? 0.36 : 0.48), 520), ekranW = Math.min((ekranH * W) / H, innerWidth - 40);
  const ekranH2 = (ekranW * H) / W;
  const S = (l, k, min, max, qadam, v, f) => <label class="field"><span>{l} · {typeof v === 'number' ? (Math.abs(v) < 10 ? v.toFixed(2).replace(/\.?0+$/, '') : Math.round(v)) : v}</span><input type="range" min={min} max={max} step={qadam} value={v} onPointerDown={() => setTl((o) => ({ ...o }))} onInput={(e) => f(Number(e.target.value))} /></label>;

  let a = 0;
  return (
    <div class="ed" data-pan={pan}>
      <div class="edpan seg"><button class={pan === 'media' ? 'on' : ''} onClick={() => setPan('media')}><Ic n="plus" s={14} /> Media</button><button class={pan === 'tahrir' ? 'on' : ''} onClick={() => setPan('tahrir')}><Ic n="pen" s={14} /> Tahrir{tanlangan ? ' · ' + (tanlov.yol === 't' ? 'matn' : tanlov.yol === 'a' ? 'ovoz' : 'klip') : ''}</button></div>
      <div class="lib">
        <div class="between" style="margin-bottom:10px"><a href="#/montaj" class="row small mut"><Ic n="back" s={14} />Montajlar</a><span class="saved">{holat}</span></div>
        <input class="inp" style="font-weight:600;margin-bottom:10px" value={m.nom} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== m.nom) { setM({ ...m, nom: v }); api('montajSaqla', { id, x: { nom: v } }); } }} />
        <div class="seg" style="width:100%;margin-bottom:10px">{[['studiya', 'Studiya'], ['fayllar', 'Fayllar'], ['qurilma', 'Qurilma'], ['matn', 'Matn'], ['ovoz', 'AI ovoz']].map(([v, n]) => <button style="flex:1;padding:5px 4px;font-size:12.5px" class={lib === v ? 'on' : ''} onClick={() => setLib(v)}>{n}</button>)}</div>
        {lib === 'ovoz' ? <div class="col gap8">
          <textarea class="inp" rows={5} placeholder="Ovozga aylantiriladigan matn (o‘zbekcha ham bo‘ladi)…" value={aiO.matn} onInput={(e) => setAiO({ ...aiO, matn: e.target.value })} />
          <label class="field"><span>Ovoz</span><select class="inp" value={aiO.ovoz} onChange={(e) => setAiO({ ...aiO, ovoz: e.target.value })}>{Object.entries(AI_OVOZ).map(([k, v]) => <option value={k}>{v}</option>)}</select></label>
          <label class="field"><span>Ohang (ixtiyoriy)</span><input class="inp" placeholder="masalan: quvnoq va tez" value={aiO.uslub} onInput={(e) => setAiO({ ...aiO, uslub: e.target.value })} /></label>
          <div class="chips">{['Quvnoq', 'Xotirjam', 'Jiddiy reklama', 'Hikoya qilib'].map((u) => <button class={'chip' + (aiO.uslub === u ? ' on' : '')} style="padding:3px 9px;font-size:12px" onClick={() => setAiO({ ...aiO, uslub: aiO.uslub === u ? '' : u })}>{u}</button>)}</div>
          <button class="btn clay" disabled={aiO.band || aiO.matn.trim().length < 2} onClick={aiOvoz}>{aiO.band ? <><span class="spin" /> Yaratilmoqda…</> : <><Ic n="spark" s={15} />Ovoz yaratish</>}</button>
          <span class="tiny mut">Ovoz o‘ynatgich turgan joyga, musiqa/ovoz yo‘liga qo‘shiladi. Gemini TTS (bepul, kunlik limit bor).</span>
        </div> : lib === 'matn' ? <div class="col gap8">
          {Object.entries({ fonli: 'Fonli sarlavha', subtitr: 'Subtitr (oq)', sariq: 'Sariq subtitr', sarlavha: 'Katta sarlavha', hook: 'Hook (sariq fon)' }).map(([u, n]) => <button class="libit" onClick={() => matnQosh(u, n)}><span class="th" style={`background:#222;color:${USLUBLAR[u].rang};font-weight:800;font-size:11px`}>{u === 'hook' ? <span style="background:#FFD84D;color:#141413;padding:0 3px">Aa</span> : 'Aa'}</span><span class="small">{n}</span></button>)}
          <button class="btn clay sm" onClick={() => setSub(true)} disabled={!tl.klipler.length}><Ic n="text" s={14} />Avto subtitr (AI)</button>
        </div> : lib === 'qurilma' ? <label class="empty" style="display:block;cursor:pointer"><Ic n="upload" /><div>Video, rasm yoki musiqa tanlang</div><div class="tiny">Fayl qurilmangizda qoladi. Sahifa yopilsa, qayta qo‘shish kerak bo‘ladi.</div><input type="file" multiple hidden accept="video/*,audio/*,image/*" onChange={(e) => { lokalQosh([...e.target.files]); e.target.value = ''; }} /></label>
          : !libD[lib] ? <Skel h={160} /> : !libD[lib].length ? <div class="mut small">Bu yerda media yo‘q.</div> : libD[lib].map((x) => (
            <button class="libit" onClick={() => qosh(x)} title="Qo‘shish" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', JSON.stringify(x))}><span class="th" style={x.thumb ? `background-image:url('${x.thumb}')` : ''}>{!x.thumb && <Ic n={x.tur === 'audio' ? 'audio' : x.tur === 'rasm' ? 'image' : 'video'} s={18} />}</span><span class="grow col" style="min-width:0"><span class="small ell">{x.nom}</span><span class="tiny mut">{x.tur === 'audio' ? 'Ovoz' : x.tur === 'rasm' ? 'Rasm' : 'Video'}{x.hajm ? ' · ' + mb(x.hajm) : ''}</span></span><Ic n="plus" s={16} c="var(--mut)" /></button>))}
      </div>

      <div class="stage" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) return lokalQosh([...e.dataTransfer.files]); try { qosh(JSON.parse(e.dataTransfer.getData('text/plain'))); } catch {} }}>
        <div class="viewer" style={`width:${ekranW}px;height:${ekranH2}px`}><canvas ref={canvas} width={W} height={H} />
          {xavfsiz && <div class="safe"><span style="top:0;height:12%" /><span style="bottom:0;height:22%" /><span style="right:0;top:12%;bottom:22%;width:14%" /></div>}
        </div>
        <div class="row wrap" style="justify-content:center">
          <button class="ib" onClick={() => qidir(0)} title="Boshiga (Home)"><Ic n="back" /></button>
          <button class="send" style="width:42px;height:42px;border-radius:21px" onClick={() => setOyna(!oyna)} title="Ijro (Space)"><Ic n={oyna ? 'pause' : 'play'} c="#fff" s={18} /></button>
          <span class="small" style="font-variant-numeric:tabular-nums;min-width:120px;text-align:center">{vaqtF(t)} / {vaqtF(jami)}</span>
          <select class="inp" style="width:auto;min-height:32px" value={m.olcham} onChange={(e) => { setM({ ...m, olcham: e.target.value }); api('montajSaqla', { id, x: { olcham: e.target.value } }); }}>{Object.entries(OLCHAM).map(([k, v]) => <option value={k}>{v[2]}</option>)}</select>
          <button class={'ib' + (xavfsiz ? ' on' : '')} title="Xavfsiz zona (Reels interfeysi)" onClick={() => setXavfsiz(!xavfsiz)} style={xavfsiz ? 'color:var(--clayD)' : ''}><Ic n="target" s={17} /></button>
          <button class="btn clay sm" disabled={!tl.klipler.length} onClick={() => { setOyna(false); setEks(true); }}><Ic n="download" s={15} />Eksport</button>
        </div>
      </div>

      <div class="insp">
        {!tanlangan ? <><div class="mut small faqat-mobil">Timeline’da klipni bosing — uni shu yerda tahrirlaysiz (kesish, ovoz, tezlik, rang, matn).</div><div class="mut small col gap8 faqat-kb"><b style="color:var(--ink)">Tezkor tugmalar</b>
          {[['Space', 'Ijro / pauza'], ['S', 'O‘ynatgich joyida bo‘lish'], ['Del', 'Tanlanganni o‘chirish'], ['Ctrl+Z / Ctrl+Shift+Z', 'Ortga / oldinga'], ['Ctrl+D', 'Nusxa'], ['← →', 'Bir kadr (Shift — 1 s)'], ['+ / −', 'Timeline masshtabi']].map(([k, v]) => <div class="between"><span class="kbd">{k}</span><span>{v}</span></div>)}
          <hr class="sep" /><span>Klipni sudrab tartibini o‘zgartiring, chetlarini sudrab kesing. Musiqa va matn boshqa kliplar chetiga «yopishadi».</span></div></>
          : tanlov.yol === 't' ? (
          <>
            <div class="between"><b>Matn</b><span class="row"><button class="ib" onClick={nusxa} title="Nusxa (Ctrl+D)"><Ic n="copy" s={15} /></button><button class="ib" onClick={och}><Ic n="trash" s={16} /></button></span></div>
            <textarea class="inp" rows={3} value={tanlangan.matn} onFocus={() => setTl((o) => ({ ...o }))} onInput={(e) => ozg({ matn: e.target.value }, { tarix: false })} />
            <div class="chips">{Object.keys(USLUBLAR).map((u) => <button class={'chip' + (tanlangan.uslub === u ? ' on' : '')} style="padding:3px 9px;font-size:12px" onClick={() => ozg({ uslub: u, ...USLUBLAR[u] })}>{u}</button>)}</div>
            <label class="field"><span>Joyi</span><div class="seg">{[['yuqori', 'Yuqori'], ['orta', 'O‘rta'], ['past', 'Past']].map(([v, n]) => <button class={tanlangan.joy === v && tanlangan.y == null ? 'on' : ''} onClick={() => ozg({ joy: v, y: null })}>{n}</button>)}</div></label>
            {S('Balandlik', 'y', 0.05, 0.95, 0.01, tanlangan.y ?? (tanlangan.joy === 'yuqori' ? 0.16 : tanlangan.joy === 'orta' ? 0.5 : 0.76), (v) => ozg({ y: v }, { tarix: false }))}
            {S('O‘lcham', 'olcham', 28, 160, 1, tanlangan.olcham, (v) => ozg({ olcham: v }, { tarix: false }))}
            <div class="row"><label class="field grow"><span>Rang</span><input type="color" value={tanlangan.rang} onInput={(e) => ozg({ rang: e.target.value }, { tarix: false })} style="width:100%;height:34px;border:0;background:none" /></label><label class="row small" style="margin-top:18px"><input type="checkbox" checked={!!tanlangan.fon} onChange={(e) => ozg({ fon: e.target.checked })} />Fon</label></div>
            <div class="row"><label class="field grow"><span>Boshlanish (s)</span><input class="inp" type="number" step="0.1" value={tanlangan.bosh.toFixed(1)} onChange={(e) => ozg({ bosh: Math.max(0, Number(e.target.value)) })} /></label><label class="field grow"><span>Tugash (s)</span><input class="inp" type="number" step="0.1" value={tanlangan.oxir.toFixed(1)} onChange={(e) => ozg({ oxir: Math.max(tanlangan.bosh + 0.2, Number(e.target.value)) })} /></label></div>
          </>
        ) : (
          <>
            <div class="between"><b class="ell">{tanlangan.nom}</b><span class="row"><button class="ib" onClick={nusxa} title="Nusxa (Ctrl+D)"><Ic n="copy" s={15} /></button><button class="ib" onClick={och} title="O‘chirish (Del)"><Ic n="trash" s={16} /></button></span></div>
            {tanlangan.xato && <div class="small" style="color:var(--bad)">{tanlangan.xato}</div>}
            {!MANBA(tanlangan) && !tanlangan.url && !tanlangan.fid && <div class="small" style="color:var(--bad)">Manba yo‘q: qurilmadan qo‘shilgan fayl qayta qo‘shilishi kerak.</div>}
            <div class="seg" style="width:100%">{['Asosiy', ...(tanlov.yol === 'v' ? ['Kadr', 'Rang'] : [])].map((n) => <button style="flex:1" class={(tanlangan._tab || 'Asosiy') === n ? 'on' : ''} onClick={() => ozg({ _tab: n }, { tarix: false })}>{n}</button>)}</div>
            {(tanlangan._tab || 'Asosiy') === 'Asosiy' && <>
              <div class="row"><label class="field grow"><span>Boshi (s)</span><input class="inp" type="number" step="0.1" value={tanlangan.boshi.toFixed(1)} onChange={(e) => ozg({ boshi: Math.max(0, Math.min(tanlangan.oxiri - 0.1, Number(e.target.value))) })} /></label><label class="field grow"><span>Oxiri (s)</span><input class="inp" type="number" step="0.1" value={tanlangan.oxiri.toFixed(1)} onChange={(e) => ozg({ oxiri: Math.max(tanlangan.boshi + 0.1, Math.min(tanlangan.manbaUz || 9999, Number(e.target.value))) })} /></label></div>
              {tanlangan.tur !== 'rasm' && <div class="row" style="align-items:flex-end"><div class="grow">{S('Ovoz', 'ovoz', 0, 2, 0.05, tanlangan.ovoz ?? 1, (v) => ozg({ ovoz: v }, { tarix: false }))}</div>{tanlov.yol === 'v' && <button class={'btn sm' + (tanlangan.ovozsiz ? ' pri' : '')} onClick={() => ozg({ ovozsiz: !tanlangan.ovozsiz })} title="Ovozsiz"><Ic n="vol" s={14} />{tanlangan.ovozsiz ? 'O‘chiq' : 'Yoniq'}</button>}</div>}
              {tanlov.yol === 'v' && tanlangan.tur === 'video' && <label class="field"><span>Tezlik · {tanlangan.tezlik || 1}×</span><div class="seg">{[0.5, 0.75, 1, 1.25, 1.5, 2].map((v) => <button class={(tanlangan.tezlik || 1) === v ? 'on' : ''} onClick={() => ozg({ tezlik: v })}>{v}×</button>)}</div></label>}
              <div class="row">{S('Kirish (fade)', 'kirish', 0, 2, 0.1, tanlangan.kirish || 0, (v) => ozg({ kirish: v }, { tarix: false }))}{S('Chiqish (fade)', 'chiqish', 0, 2, 0.1, tanlangan.chiqish || 0, (v) => ozg({ chiqish: v }, { tarix: false }))}</div>
              {tanlov.yol === 'a' && <label class="field"><span>Boshlanish joyi (s)</span><input class="inp" type="number" step="0.1" value={tanlangan.joy.toFixed(1)} onChange={(e) => ozg({ joy: Math.max(0, Number(e.target.value)) })} /></label>}
              <div class="row wrap"><button class="btn sm" onClick={bol}><Ic n="split" s={14} />Bo‘lish</button>{tanlov.yol === 'v' && tanlangan.tur === 'video' && !tanlangan.ovozsiz && <button class="btn sm" onClick={ovozAjrat}><Ic n="audio" s={14} />Ovozni ajratish</button>}</div>
            </>}
            {tanlangan._tab === 'Kadr' && <>
              <label class="row small"><input type="checkbox" checked={!!tanlangan.toldir} onChange={(e) => ozg({ toldir: e.target.checked })} />Kadrni to‘ldirish (chetlari kesiladi)</label>
              {S('Kattalashtirish', 'zum', 0.5, 3, 0.01, tanlangan.zum || 1, (v) => ozg({ zum: v }, { tarix: false }))}
              {S('Gorizontal', 'x', -0.5, 0.5, 0.01, tanlangan.x || 0, (v) => ozg({ x: v }, { tarix: false }))}
              {S('Vertikal', 'y', -0.5, 0.5, 0.01, tanlangan.y || 0, (v) => ozg({ y: v }, { tarix: false }))}
              <button class="btn sm ghost" onClick={() => ozg({ zum: 1, x: 0, y: 0 })}>Asl holat</button>
            </>}
            {tanlangan._tab === 'Rang' && <>
              {S('Yorug‘lik', 'yorug', 0.5, 1.5, 0.01, tanlangan.yorug ?? 1, (v) => ozg({ yorug: v }, { tarix: false }))}
              {S('Kontrast', 'kontrast', 0.5, 1.6, 0.01, tanlangan.kontrast ?? 1, (v) => ozg({ kontrast: v }, { tarix: false }))}
              {S('To‘yinganlik', 'toyinish', 0, 2, 0.01, tanlangan.toyinish ?? 1, (v) => ozg({ toyinish: v }, { tarix: false }))}
              <div class="chips">{[['Asl', 1, 1, 1], ['Yorqin', 1.08, 1.1, 1.25], ['Kino', 0.96, 1.18, 0.85], ['Iliq', 1.04, 1.05, 1.15], ['Oq-qora', 1, 1.1, 0]].map(([n, y, k, s]) => <button class="chip" style="padding:3px 9px;font-size:12px" onClick={() => ozg({ yorug: y, kontrast: k, toyinish: s })}>{n}</button>)}</div>
              <button class="btn sm ghost" onClick={() => { const r = { yorug: tanlangan.yorug, kontrast: tanlangan.kontrast, toyinish: tanlangan.toyinish }; setTl((o) => ({ ...o, klipler: o.klipler.map((x) => ({ ...x, ...r })) })); toast('Hamma kliplarga qo‘llandi'); }}>Hamma kliplarga qo‘llash</button>
            </>}
          </>
        )}
      </div>

      <div class="tl">
        <div class="between wrap" style="margin-bottom:4px;gap:6px">
          <div class="row wrap">
            <button class="ib" title="Ortga (Ctrl+Z)" onClick={ortga}><Ic n="back" s={16} /></button>
            <button class="ib" title="Oldinga (Ctrl+Shift+Z)" onClick={oldinga}><Ic n="chev" s={16} /></button>
            <button class="btn sm" onClick={bol} disabled={!tl.klipler.length}><Ic n="split" s={14} />Bo‘lish</button>
            <button class="btn sm" onClick={() => matnQosh('fonli')}><Ic n="text" s={14} />Matn</button>
            <button class="btn sm" onClick={() => setSub(true)} disabled={!tl.klipler.length}><Ic n="spark" s={14} />Avto subtitr</button>
            <button class="btn sm" disabled={!tanlov} onClick={och}><Ic n="trash" s={14} /></button>
          </div>
          <div class="row"><button class="ib" onClick={() => setPx((p) => Math.max(12, p / 1.25))}><span style="font-weight:700">−</span></button><input type="range" min="12" max="260" value={px} onInput={(e) => setPx(Number(e.target.value))} style="width:110px" /><button class="ib" onClick={() => setPx((p) => Math.min(260, p * 1.25))}><span style="font-weight:700">+</span></button></div>
        </div>
        <div class="tracks" onWheel={(e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setPx((p) => Math.max(12, Math.min(260, p * (e.deltaY < 0 ? 1.12 : 0.89)))); } }}>
          <div style={`width:${kenglik}px;position:relative`}>
            <div class="ruler" onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); qidir((e.clientX - r.left) / px); const mv = (ev) => qidir((ev.clientX - r.left) / px); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); }}>{Array.from({ length: Math.ceil(kenglik / px) }, (_, i) => i).filter((i) => i % (px < 25 ? 10 : px < 45 ? 5 : px < 90 ? 2 : 1) === 0).map((i) => <span style={`left:${i * px}px`}>{Math.floor(i / 60)}:{String(i % 60).padStart(2, '0')}</span>)}</div>
            <div class="track" onPointerDown={(e) => { if (e.target === e.currentTarget) { setTanlov(null); const r = e.currentTarget.getBoundingClientRect(); qidir((e.clientX - r.left) / px); } }}>
              {tl.klipler.map((k) => { const d = davomiylik(k); const x = a; a += d; const kd = KADRLAR.get(MANBA(k)); const bgW = kd ? (d * px * (kd.dur / Math.max(0.1, k.oxiri - k.boshi))) : 0; return (
                <div class={'clip' + (tanlov?.id === k.id ? ' sel' : '')} style={`left:${x * px}px;width:${Math.max(6, d * px)}px;${kd ? `background-image:url('${kd.url}');background-size:${bgW}px 100%;background-position:${-(k.boshi / kd.dur) * bgW}px 0;background-repeat:no-repeat` : ''}`} onPointerDown={(e) => tartibla(e, k, x)}>
                  {k.kirish > 0 && <span class="fade l" style={`width:${k.kirish * px}px`} />}{k.chiqish > 0 && <span class="fade r" style={`width:${k.chiqish * px}px`} />}
                  <span class="h l" onPointerDown={(e) => sudra(e, k, 'v', 'l')} /><span class="lbl">{k.tur === 'rasm' ? '🖼 ' : ''}{k.ovozsiz ? '🔇 ' : ''}{(k.tezlik || 1) !== 1 ? k.tezlik + '× ' : ''}{k.nom}</span><span class="h r" onPointerDown={(e) => sudra(e, k, 'v', 'r')} />
                </div>); })}
              {tutish != null && <span class="tutish" style={`left:${tutish * px - 1}px`} />}
              {!tl.klipler.length && <span class="tiny mut" style="position:absolute;left:10px;top:18px">Video yo‘li — chapdan klip qo‘shing yoki shu yerga fayl tashlang</span>}
            </div>
            <div class="track t2">
              {tl.musiqa.map((k) => <div class={'clip audio' + (tanlov?.id === k.id ? ' sel' : '')} style={`left:${k.joy * px}px;width:${Math.max(6, davomiylik(k) * px)}px;cursor:grab;background-image:${tolqinSvg(TOLQIN.get(MANBA(k)), k.boshi, k.oxiri)};background-size:100% 100%`} onPointerDown={(e) => sudra(e, k, 'a', 'm')}><span class="h l" onPointerDown={(e) => sudra(e, k, 'a', 'l')} /><span class="lbl">♪ {k.nom}</span><span class="h r" onPointerDown={(e) => sudra(e, k, 'a', 'r')} /></div>)}
              {!tl.musiqa.length && <span class="tiny mut" style="position:absolute;left:10px;top:7px">Musiqa / ovoz yo‘li</span>}
            </div>
            <div class="track t2">
              {tl.matnlar.map((k) => <div class={'clip text' + (tanlov?.id === k.id ? ' sel' : '')} style={`left:${k.bosh * px}px;width:${Math.max(6, (k.oxir - k.bosh) * px)}px`} onPointerDown={(e) => sudra(e, k, 't', 'm')}><span class="h l" onPointerDown={(e) => sudra(e, k, 't', 'l')} /><span class="lbl">T {k.matn}</span><span class="h r" onPointerDown={(e) => sudra(e, k, 't', 'r')} /></div>)}
              {!tl.matnlar.length && <span class="tiny mut" style="position:absolute;left:10px;top:7px">Matn / subtitr yo‘li</span>}
            </div>
            <div class="playhead" style={`left:${t * px}px`} />
          </div>
        </div>
      </div>
      {eks && <Eksport m={m} tl={tl} W={W} H={H} jami={jami} yop={() => setEks(false)} ok={(url) => { setM({ ...m, natija_url: url }); }} />}
      {sub && <Subtitr tl={tl} yop={() => setSub(false)} qosh={(l) => { setTl((o) => ({ ...o, matnlar: [...o.matnlar.filter((x) => x.uslub !== 'avto'), ...l] })); setSub(false); toast(`${l.length} ta subtitr qo‘shildi`); }} />}
    </div>
  );
}

// ======================= AVTO SUBTITR =======================
function Subtitr({ tl, yop, qosh }) {
  const [uslub, setUslub] = useState('subtitr');
  const [band, setBand] = useState('');
  const [xat, setXat] = useState(null);
  const boshla = async () => {
    setXat(null);
    try {
      const out = []; let bosh = 0;
      for (const [i, k] of tl.klipler.entries()) {
        const d = davomiylik(k);
        if (k.tur === 'video' && !k.ovozsiz) {
          setBand(`Ovoz ajratilmoqda: ${i + 1}/${tl.klipler.length}`);
          const w = await klipOvozi(k);
          if (w) {
            if (w.size > 3.3 * 1048576) throw new Error('Klip juda uzun (subtitr uchun ~100 s gacha). Klipni bo‘ling.');
            setBand(`Matnga aylantirilmoqda: ${i + 1}/${tl.klipler.length}`);
            const r = await api('subtitr', { audio: await b64(w) });
            for (const s of r.segmentlar) {
              const b = bosh + s.b / (k.tezlik || 1), o = bosh + Math.min(s.o, k.oxiri - k.boshi) / (k.tezlik || 1);
              if (o - b > 0.1) out.push({ id: uid(), matn: s.m, bosh: b, oxir: o, uslub: 'avto', ...USLUBLAR[uslub] });
            }
          }
        }
        bosh += d;
      }
      if (!out.length) throw new Error('Nutq topilmadi');
      qosh(out);
    } catch (e) { setXat(e.message); setBand(''); }
  };
  return (
    <Modal title="Avto subtitr" onClose={yop}>
      <p class="mut small" style="margin:0">Video kliplardagi nutq AI bilan matnga aylanadi va har ibora vaqtiga mos subtitr qo‘yiladi. Keyin har birini tahrirlay olasiz. O‘zbek va boshqa tillar.</p>
      <div class="field"><span>Uslub</span><div class="chips">{[['subtitr', 'Oq, konturli'], ['sariq', 'Sariq'], ['fonli', 'Qora fonli']].map(([v, n]) => <button class={'chip' + (uslub === v ? ' on' : '')} onClick={() => setUslub(v)}>{n}</button>)}</div></div>
      {xat && <div class="card p small" style="background:var(--badSoft);color:var(--bad);border:0">{xat}</div>}
      {band ? <div class="row"><span class="spin" />{band}</div> : <button class="btn clay" style="min-height:44px" onClick={boshla}><Ic n="spark" s={16} />Subtitr yaratish</button>}
      <p class="tiny mut" style="margin:0">Oldingi avto subtitrlar almashtiriladi; qo‘lda qo‘shilgan matnlar qoladi.</p>
    </Modal>
  );
}

// ======================= EKSPORT (ffmpeg.wasm) =======================
let FF = null;
async function ffmpegOl(log) {
  if (FF) { FF._log = log; return FF; }
  const yol = '/ffmpeg/index.js';
  const mod = await import(/* @vite-ignore */ yol);
  const ff = new mod.FFmpeg();
  ff._log = log;
  ff.on('log', ({ message }) => ff._log && ff._log(message));
  await ff.load({ coreURL: '/ffmpeg/ffmpeg-core.js', wasmURL: '/ffmpeg/ffmpeg-core.wasm' });
  FF = ff;
  return ff;
}
const juft = (n) => Math.max(2, Math.round(n / 2) * 2);

function Eksport({ m, tl, W, H, jami, yop, ok }) {
  const [sifat, setSifat] = useState(W * H > 1080 * 1400 ? '720' : 'asl');
  const [bosq, setBosq] = useState('');
  const [foiz, setFoiz] = useState(0);
  const [natija, setNatija] = useState(null);
  const [kontent, setKontent] = useState(null);
  const [xat, setXat] = useState(null);
  const loglar = useRef([]);
  const t0 = useRef(0);
  useEffect(() => { api('kontentlar').then((r) => setKontent(r.items)).catch(() => {}); }, []);

  const boshla = async () => {
    setXat(null); setNatija(null);
    try {
      const k0 = sifat === '720' ? 720 / Math.min(W, H) : 1;
      const w = juft(W * k0), h = juft(H * k0);
      setBosq('Muharrir yuklanmoqda (bir martalik ~30 MB)…'); setFoiz(0);
      let joriyLog = [];
      const ff = await ffmpegOl((s) => { joriyLog.push(s); loglar.current.push(s); const t = s.match(/time=(\d+):(\d+):([\d.]+)/); if (t) setFoiz(Math.min(0.99, (Number(t[1]) * 3600 + Number(t[2]) * 60 + Number(t[3])) / Math.max(0.1, jami))); });
      const args = []; const mavjud = new Map();
      const yozF = async (k, i) => {
        const src = MANBA(k);
        if (!src) throw new Error(`«${k.nom}» manbasi yo‘q`);
        if (mavjud.has(src)) return mavjud.get(src);
        setBosq(`Fayl yuklanmoqda: ${k.nom}`);
        const data = await toliqYukla(src, (p) => setFoiz(p));
        const nom = `in${i}.${k.tur === 'rasm' ? 'img' : k.tur === 'audio' ? 'aud' : 'vid'}`;
        await ff.writeFile(nom, data); mavjud.set(src, nom); return nom;
      };
      const vk = []; for (const [i, k] of tl.klipler.entries()) vk.push({ k, f: await yozF(k, 'v' + i) });
      const ak = []; for (const [i, k] of tl.musiqa.entries()) ak.push({ k, f: await yozF(k, 'a' + i) });
      setBosq('Fayllar tekshirilmoqda…');
      const ovozBor = new Map(); const olcham = new Map();
      for (const f of new Set([...vk.map((x) => x.f), ...ak.map((x) => x.f)])) {
        joriyLog = []; await ff.exec(['-hide_banner', '-i', f]).catch(() => {});
        ovozBor.set(f, !f.endsWith('.img') && joriyLog.some((l) => /Stream #.*Audio:/.test(l)));
        const v = joriyLog.map((l) => l.match(/Stream #.*Video:.*?(\d{2,5})x(\d{2,5})/)).find(Boolean);
        if (v) olcham.set(f, [Number(v[1]), Number(v[2])]);
      }
      // matn qatlamlari → PNG
      const matnF = [];
      for (const [i, x] of tl.matnlar.entries()) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        matnChiz(c.getContext('2d'), x, w, h);
        const b = await new Promise((r) => c.toBlob(r, 'image/png'));
        const nom = `t${i}.png`; await ff.writeFile(nom, new Uint8Array(await b.arrayBuffer())); matnF.push({ x, nom });
      }
      // filtr grafi
      const fg = []; let n = 0;
      const inp = (f, opts = []) => { args.push(...opts, '-i', f); return n++; };
      vk.forEach(({ k, f }, i) => {
        const d = davomiylik(k); const tz = k.tezlik || 1;
        const [iw, ih] = olcham.get(f) || [k.w || w, k.h || h];
        const base = k.toldir ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
        const s = base * (k.zum || 1); const dw = juft(iw * s), dh = juft(ih * s);
        const X = Math.round((w - dw) / 2 + (k.x || 0) * w), Y = Math.round((h - dh) / 2 + (k.y || 0) * h);
        const eq = `eq=brightness=${(((k.yorug ?? 1) - 1) * 0.5).toFixed(3)}:contrast=${(k.kontrast ?? 1).toFixed(3)}:saturation=${(k.toyinish ?? 1).toFixed(3)}`;
        const fade = `${k.kirish > 0 ? `,fade=t=in:st=0:d=${k.kirish}` : ''}${k.chiqish > 0 ? `,fade=t=out:st=${Math.max(0, d - k.chiqish).toFixed(3)}:d=${k.chiqish}` : ''}`;
        let ix;
        if (k.tur === 'rasm') { ix = inp(f, ['-loop', '1', '-t', d.toFixed(3), '-framerate', '30']); fg.push(`[${ix}:v]scale=${dw}:${dh},setsar=1,${eq},trim=duration=${d.toFixed(3)},setpts=PTS-STARTPTS[s${i}]`); }
        else { ix = inp(f); fg.push(`[${ix}:v]trim=start=${k.boshi.toFixed(3)}:end=${k.oxiri.toFixed(3)},setpts=(PTS-STARTPTS)/${tz},scale=${dw}:${dh},setsar=1,${eq}[s${i}]`); }
        fg.push(`color=c=black:s=${w}x${h}:r=30:d=${d.toFixed(3)}[bg${i}]`);
        fg.push(`[bg${i}][s${i}]overlay=${X}:${Y}:shortest=1:eof_action=pass,fps=30,format=yuv420p,trim=duration=${d.toFixed(3)}${fade}[v${i}]`);
        const afade = `${k.kirish > 0 ? `,afade=t=in:st=0:d=${k.kirish}` : ''}${k.chiqish > 0 ? `,afade=t=out:st=${Math.max(0, d - k.chiqish).toFixed(3)}:d=${k.chiqish}` : ''}`;
        if (k.tur !== 'rasm' && ovozBor.get(f) && !k.ovozsiz) {
          const atempo = tz === 1 ? '' : tz < 0.5 ? ',atempo=0.5' : `,atempo=${tz}`;
          fg.push(`[${ix}:a]atrim=start=${k.boshi.toFixed(3)}:end=${k.oxiri.toFixed(3)},asetpts=PTS-STARTPTS${atempo},aresample=44100,aformat=channel_layouts=stereo,volume=${(k.ovoz ?? 1).toFixed(2)},apad,atrim=duration=${d.toFixed(3)}${afade}[a${i}]`);
        } else fg.push(`anullsrc=r=44100:cl=stereo,atrim=duration=${d.toFixed(3)}[a${i}]`);
      });
      fg.push(`${vk.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${vk.length}:v=1:a=1[vc][ac]`);
      let vOut = 'vc';
      matnF.forEach(({ x, nom }, i) => { const ix = inp(nom); fg.push(`[${vOut}][${ix}:v]overlay=0:0:enable='between(t,${x.bosh.toFixed(2)},${x.oxir.toFixed(2)})'[o${i}]`); vOut = `o${i}`; });
      const mix = [];
      ak.forEach(({ k, f }, i) => {
        if (!ovozBor.get(f)) return;
        const ix = inp(f); const ms = Math.round(k.joy * 1000); const d = davomiylik(k);
        const afade = `${k.kirish > 0 ? `,afade=t=in:st=0:d=${k.kirish}` : ''}${k.chiqish > 0 ? `,afade=t=out:st=${Math.max(0, d - k.chiqish).toFixed(3)}:d=${k.chiqish}` : ''}`;
        fg.push(`[${ix}:a]atrim=start=${k.boshi.toFixed(3)}:end=${k.oxiri.toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=stereo,volume=${(k.ovoz ?? 1).toFixed(2)}${afade},adelay=${ms}|${ms}[m${i}]`);
        mix.push(`[m${i}]`);
      });
      let aOut = 'ac';
      if (mix.length) { fg.push(`[ac]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0[aout]`); aOut = 'aout'; }
      setBosq('Video tayyorlanmoqda…'); setFoiz(0); t0.current = Date.now();
      const kod = await ff.exec([...args, '-filter_complex', fg.join(';'), '-map', `[${vOut}]`, '-map', `[${aOut}]`, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '22', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-t', jami.toFixed(3), 'out.mp4']);
      if (kod !== 0) throw new Error('Render xatosi: ' + (loglar.current.slice(-5).join(' ').slice(0, 400)));
      const data = await ff.readFile('out.mp4');
      const blob = new Blob([data.buffer], { type: 'video/mp4' });
      for (const f of [...mavjud.values(), ...matnF.map((x) => x.nom), 'out.mp4']) await ff.deleteFile(f).catch(() => {});
      setNatija({ url: URL.createObjectURL(blob), blob, hajm: blob.size, soniya: Math.round((Date.now() - t0.current) / 1000) });
      setBosq(''); setFoiz(1);
    } catch (e) { setXat(e.message || String(e)); setBosq(''); }
  };

  const zernioga = async (kontentId) => {
    try {
      setBosq('Zernio’ga yuklanmoqda…');
      const nom = (m.nom || 'montaj').replace(/[^\w\-]+/g, '_').slice(0, 40) + '.mp4';
      const p = await api('zernioPresign', { nom, turi: 'video/mp4', hajm: natija.hajm, kontent_id: kontentId || undefined, brend_id: kontentId ? undefined : store.brend || undefined, istalgan: true });
      const r = await fetch(p.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: natija.blob });
      if (!r.ok) throw new Error('Yuklash xatosi ' + r.status);
      await api('montajSaqla', { id: m.id, x: { natija_url: p.publicUrl } });
      if (kontentId) await api('kontentSaqla', { id: kontentId, x: { media_url: p.publicUrl, holat: 'tayyor' } });
      ok(p.publicUrl); setBosq('');
      toast(kontentId ? 'Yuklandi va kontent rejasiga biriktirildi (7 kun ichida joylang)' : 'Yuklandi: havola saqlandi');
    } catch (e) { setBosq(''); xato(e); }
  };

  return (
    <Modal title="Eksport (MP4)" onClose={yop}>
      {!natija && !bosq && <>
        <p class="mut small" style="margin:0">Video qurilmangizda tayyorlanadi — serverga yuklanmaydi va bepul. Kompyuterda tezroq. Uzunligi: {vaqtF(jami)}.</p>
        <div class="field"><span>Sifat</span><div class="seg"><button class={sifat === '720' ? 'on' : ''} onClick={() => setSifat('720')}>720p (tez)</button><button class={sifat === 'asl' ? 'on' : ''} onClick={() => setSifat('asl')}>{W}×{H} (sekinroq)</button></div></div>
        {xat && <div class="card p small" style="background:var(--badSoft);color:var(--bad);border:0;word-break:break-word">{xat}</div>}
        <button class="btn clay" style="min-height:44px" onClick={boshla}><Ic n="play" s={16} />Boshlash</button>
      </>}
      {bosq && <div class="col gap8"><div class="row"><span class="spin" />{bosq}</div><div class="bar"><i style={`width:${Math.round(foiz * 100)}%`} /></div><span class="tiny mut">{Math.round(foiz * 100)}% · sahifani yopmang</span></div>}
      {natija && !bosq && <>
        <video src={natija.url} controls playsInline style="width:100%;max-height:50vh;background:#000;border-radius:12px" />
        <div class="tiny mut">Tayyorlandi: {natija.soniya} s · {mb(natija.hajm)}</div>
        <div class="row wrap"><a class="btn pri" href={natija.url} download={(m.nom || 'montaj') + '.mp4'}><Ic n="download" s={15} />Yuklab olish</a><button class="btn" onClick={() => zernioga(null)}><Ic n="upload" s={15} />Zernio’ga yuklash</button></div>
        {kontent && kontent.length > 0 && <label class="field"><span>Kontent rejasiga biriktirish (Zernio’ga yuklab)</span><select class="inp" onChange={(e) => e.target.value && zernioga(e.target.value)}><option value="">— Tanlang</option>{kontent.filter((k) => k.holat !== 'chiqdi').map((k) => <option value={k.id}>{k.nom}{k.sana ? ' · ' + k.sana : ''}</option>)}</select></label>}
        <p class="tiny mut" style="margin:0">Zernio’ga yuklangan fayl 7 kun saqlanadi — shu vaqt ichida kontent rejasidan «Joylash» qiling. Joylash faqat sizning tasdig‘ingiz bilan.</p>
      </>}
    </Modal>
  );
}
