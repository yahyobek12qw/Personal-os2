// Studiya OS — Montaj: o'zimizning tez muharrir (CapCut uslubida). Telefonga birinchi navbatda moslangan.
// Yo'llar: Matn/Stiker · Qatlam (rasm ustida rasm) · Asosiy video · Audio. Ko'rish — canvas; eksport — WebCodecs (MP4).
import { useEffect, useRef, useState } from 'preact/hooks';
import { api, xato, toast, ot, LS, b64, nisbiy, mb } from '../lib.js';
import { Ic, Modal, Skel, Empty } from '../ui.jsx';
import { Joylash } from '../kalendar.jsx';
import { OLCHAM, uid, kl, vaqtF, FILTRLAR, OTISHLAR, KIRISH_ANIM, MATN_ANIM, SHRIFTLAR, MATN_USLUB, STIKERLAR, yangiLoyiha, dav, asosiyJoy, jamiVaqt, Dvigatel, chizKadr, idbQoy } from './dvigatel.js';
import { eksport, subtitrOvoz, imkoniyat } from './eksport.js';

// ---------- yordamchilar ----------
const kichikRasm = (src, w, h, max = 160) => { try { const c = document.createElement('canvas'); const s = max / Math.max(w, h); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6); } catch { return null; } };
const turAniqla = (nom = '', mime = '') => /^image\//.test(mime) || /\.(jpe?g|png|webp|gif|heic)$/i.test(nom) ? 'rasm' : /^audio\//.test(mime) || /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac)$/i.test(nom) ? 'audio' : 'video';

// URL → media yozuvi (proksi havolalari keyin yangidan imzolanadi)
export function mediaUrldan(src, nom = 'Video', tur) {
  const m = { id: uid(), tur: tur || turAniqla(src.split('?')[0]), nom };
  const u = src.replace(/^https:\/\/[^/]*studiya-os\.vercel\.app/, '');
  if (u.startsWith('/api/media?')) {
    const q = new URLSearchParams(u.split('?')[1]);
    if (q.get('u')) m.asl = q.get('u');
    else if (q.get('f') && q.get('e') === '4102444800') m.src = u;
    else if (q.get('f')) m.fid = q.get('f');
    else m.src = u;
  } else if (/^https:\/\//.test(src)) m.asl = src;
  else m.src = src;
  return m;
}

async function tekshir(dv, m) {
  const src = dv.manba(m);
  if (!src) throw new Error('Fayl topilmadi');
  if (m.tur === 'rasm') {
    const im = await new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('Rasm ochilmadi')); i.src = src; });
    Object.assign(m, { w: im.naturalWidth, h: im.naturalHeight, dav: 3, thumb: kichikRasm(im, im.naturalWidth, im.naturalHeight) });
    return m;
  }
  const e = document.createElement(m.tur === 'audio' ? 'audio' : 'video');
  e.crossOrigin = 'anonymous'; e.muted = true; e.preload = 'auto'; e.playsInline = true; e.src = src;
  await new Promise((ok, no) => { e.onloadedmetadata = ok; e.onerror = () => no(new Error('Fayl ochilmadi')); setTimeout(() => no(new Error('Fayl ochilmadi (vaqt tugadi)')), 30000); });
  if (!isFinite(e.duration)) { e.currentTime = 1e7; await new Promise((r) => { e.ondurationchange = r; setTimeout(r, 3000); }); }
  m.dav = isFinite(e.duration) && e.duration > 0 ? e.duration : 10;
  if (m.tur === 'video') {
    m.w = e.videoWidth; m.h = e.videoHeight;
    if (!m.w) m.tur = 'audio';
    else { e.currentTime = Math.min(0.6, m.dav / 3); await new Promise((r) => { e.onseeked = r; setTimeout(r, 6000); }); m.thumb = kichikRasm(e, m.w, m.h); }
  }
  e.removeAttribute('src'); e.load();
  return m;
}

// Surish (pointer): har harakatda dx (px) beradi
function suril(e, harakat, tugash) {
  e.stopPropagation();
  const x0 = e.clientX, y0 = e.clientY, el = e.currentTarget;
  try { el.setPointerCapture(e.pointerId); } catch {}
  const mv = (ev) => harakat(ev.clientX - x0, ev.clientY - y0, ev);
  const up = (ev) => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); tugash && tugash(ev.clientX - x0, ev.clientY - y0); };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

// ======================= RO'YXAT =======================
// brend — loyiha bo'limi ichida: faqat shu loyiha montajlari; baza — havola boshi (#/montaj yoki #/l/<id>/montaj)
export function Montaj2({ id, brend = null, baza = 'montaj' }) {
  if (id) return <Muharrir id={id} key={id} baza={baza} />;
  return <Royxat brend={brend} baza={baza} />;
}

function Royxat({ brend = null, baza = 'montaj' }) {
  const [l, setL] = useState(null);
  const [yangi, setYangi] = useState(false);
  const [band, setBand] = useState(false);
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const yarat = async ({ nisbat = '9:16', src, nom, kontent }) => {
    setBand(true);
    try {
      const p = yangiLoyiha(nom || 'Yangi montaj', nisbat);
      if (kontent) p.kontent = kontent;
      if (src) { const m = mediaUrldan(src, nom || 'Video'); p.media[m.id] = m; p.kutish = [m.id]; }
      const r = await api('montajSaqla', { x: { nom: p.nom, olcham: OLCHAM[nisbat].join('x'), timeline: p, brend_id: brend } });
      history.replaceState(null, '', '#/' + baza + '/' + r.id); dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (e) { xato(e); setBand(false); }
  };
  useEffect(() => {
    if (q.get('src') || q.get('kontent')) { yarat({ src: q.get('src'), nom: q.get('nom'), kontent: q.get('kontent') }); return; }
    api('montajlar', brend ? { brend_id: brend } : {}).then((r) => setL(r.items)).catch((e) => { xato(e); setL([]); });
  }, []);
  const ochir = async (x) => { if (!confirm(`«${x.nom}» o‘chirilsinmi?`)) return; try { await api('montajOchir', { id: x.id }); setL(l.filter((y) => y.id !== x.id)); } catch (e) { xato(e); } };
  if (band) return <div class="page"><div class="row"><span class="spin" /> Montaj ochilmoqda…</div></div>;
  return (
    <div class="page wide">
      <div class="ph"><div><h1>Montaj</h1><div class="sub">Tez muharrir: kesish, matn, subtitr, musiqa, filtr, o‘tishlar, tezlik — hammasi shu yerda, telefonda ham.</div></div>
        <button class="btn clay" onClick={() => setYangi(true)}><Ic n="plus" s={16} />Yangi montaj</button></div>
      {!l ? <div class="cgrid"><Skel h={120} /><Skel h={120} /></div> : !l.length ? <Empty>Hali montaj yo‘q. «Yangi montaj» → video qo‘shing.</Empty> : (
        <div class="kmlist">{l.map((x) => (
          <div class="kmcard">
            <a class="kmthumb" href={'#/' + baza + '/' + x.id} style={x.muqova ? `background-image:url('${x.muqova}')` : ''}>{!x.muqova && <Ic n="film" s={26} c="var(--mut2)" />}</a>
            <div class="col" style="min-width:0;flex:1;gap:2px"><a class="kunnom ell" href={'#/' + baza + '/' + x.id}>{x.nom}</a><span class="tiny mut">{x.v === '2' ? (x.olcham || '').replace('x', '×') : 'Eski muharrir'} · {nisbiy(x.updated_at)}</span>
              <div class="row" style="gap:4px;margin-top:4px">{x.natija_url && <a class="btn sm ghost" href={x.natija_url} target="_blank" rel="noopener"><Ic n="play" s={13} />Natija</a>}<button class="btn sm ghost" onClick={() => ochir(x)}><Ic n="trash" s={13} /></button></div></div>
          </div>))}</div>
      )}
      {!brend && <div class="row small mut" style="margin-top:20px;gap:12px"><a href="#/montaj/opencut">OpenCut muharriri (eski)</a></div>}
      {yangi && <Modal title="Yangi montaj — o‘lcham" onClose={() => setYangi(false)}>
        <div class="kmnisbat">{Object.keys(OLCHAM).map((n) => <button class="sug" onClick={() => yarat({ nisbat: n })}><span class={'kmn n' + n.replace(':', '')} /><b>{n}</b><span class="tiny mut">{n === '9:16' ? 'Reels, Shorts, TikTok' : n === '16:9' ? 'YouTube' : n === '1:1' ? 'Kvadrat post' : 'Instagram post'}</span></button>)}</div>
      </Modal>}
    </div>
  );
}

// ======================= MUHARRIR =======================
function Muharrir({ id, baza = 'montaj' }) {
  const [p, setP0] = useState(null);
  const [eski, setEski] = useState(null);
  const [t, setT] = useState(0);
  const [ijro, setIjro] = useState(false);
  const [tan, setTan] = useState(null); // {tur:'asosiy'|'qatlam'|'matn'|'audio', id}
  const [panel, setPanel] = useState(null);
  const [pps, setPps] = useState(Number(LS.g('sos-km-pps', '48')) || 48);
  const [saq, setSaq] = useState('');
  const [eks, setEks] = useState(false);
  const [yuk, setYuk] = useState(null); // media yuklanish holati
  const dv = useRef(null); if (!dv.current) dv.current = new Dvigatel();
  const pR = useRef(null), tR = useRef(0), ijroR = useRef(false), undo = useRef([]), redo = useRef([]), birlash = useRef({ k: null, t: 0 });
  const cv = useRef(), stage = useRef(), tl = useRef(), tlDastur = useRef(false), soniyaUI = useRef(0);
  const [pad, setPad] = useState(180);
  const almInput = useRef();
  const yoqMedia = (x) => x && x.m && dv.current.src.has(x.m) && !dv.current.src.get(x.m);
  pR.current = p;

  const setP = (n) => { pR.current = n; setP0(n); };
  // O'zgarish (undo bilan). kalit berilsa — ketma-ket bir xil o'zgarishlar bitta qadam
  const ozgar = (fn, kalit) => {
    const old = pR.current; const n = JSON.parse(JSON.stringify(old)); fn(n);
    const hozir = Date.now();
    if (!(kalit && birlash.current.k === kalit && hozir - birlash.current.t < 900)) { undo.current.push(old); if (undo.current.length > 60) undo.current.shift(); redo.current = []; }
    birlash.current = { k: kalit, t: hozir };
    setP(n);
  };
  const ortga = () => { const o = undo.current.pop(); if (!o) return; redo.current.push(pR.current); setP(o); };
  const oldinga = () => { const o = redo.current.pop(); if (!o) return; undo.current.push(pR.current); setP(o); };

  // ---------- yuklash ----------
  useEffect(() => {
    let tirik = true;
    api('montaj', { id }).then(async (r) => {
      if (!tirik) return;
      const tl0 = r.timeline || {};
      if (tl0.v !== 2) { const m = await import('../montaj.jsx'); setEski(() => m.Montaj); return; }
      const pp = { ...yangiLoyiha(), ...tl0, nom: r.nom || tl0.nom };
      await dv.current.tayyorla(pp, api);
      setP(pp);
      if (pp.kutish?.length) { const kut = pp.kutish; for (const mid of kut) await mediaQosh(pp.media[mid], null, 'asosiy', true); ozgar((n) => { delete n.kutish; }); }
    }).catch((e) => { xato(e); ot(baza); });
    return () => { tirik = false; ijroR.current = false; dv.current.toxta(); };
  }, [id]);

  // Avto-saqlash
  useEffect(() => {
    if (!p) return;
    setSaq('…');
    const h = setTimeout(async () => {
      try {
        const mq = p.asosiy[0] && p.media[p.asosiy[0].m]?.thumb || Object.values(p.media).find((m) => m.thumb)?.thumb || null;
        await api('montajSaqla', { id, x: { nom: p.nom, olcham: OLCHAM[p.nisbat].join('x'), timeline: { ...p, muqova: mq } } });
        setSaq('Saqlandi');
      } catch (e) { setSaq('Saqlanmadi'); }
    }, 1200);
    return () => clearTimeout(h);
  }, [p]);

  // ---------- chizish ----------
  const [W, H] = p ? OLCHAM[p.nisbat] : [1080, 1920];
  const [cvO, setCvO] = useState([216, 384]);
  useEffect(() => {
    const f = () => { const s = stage.current; if (!s) return; const mw = s.clientWidth - 16, mh = s.clientHeight - 12; const k = Math.min(mw / W, mh / H); setCvO([Math.max(60, Math.floor(W * k)), Math.max(60, Math.floor(H * k))]); };
    f(); const ro = new ResizeObserver(f); stage.current && ro.observe(stage.current); return () => ro.disconnect();
  }, [W, H, !!p]);
  const chiz = () => { const c = cv.current, pp = pR.current; if (!c || !pp) return; const ctx = c.getContext('2d', { alpha: false }); chizKadr(ctx, c.width, c.height, pp, tR.current, dv.current); };
  useEffect(() => { dv.current.onKadr = () => { if (!ijroR.current) requestAnimationFrame(chiz); }; }, []);
  useEffect(() => { if (!p) return; dv.current.tozala(p); dv.current.tayyorla(p, api).then(() => { if (!ijroR.current) { dv.current.sinxron(p, tR.current, false); requestAnimationFrame(chiz); } }); }, [p, cvO]);

  const T = p ? jamiVaqt(p) : 0;
  const tlGa = (tt) => { const e = tl.current; if (!e) return; const v = tt * pps; if (Math.abs(e.scrollLeft - v) < 0.5) return; tlDastur.current = true; e.scrollLeft = v; requestAnimationFrame(() => requestAnimationFrame(() => { tlDastur.current = false; })); };
  const izla = (tt) => { tt = kl(tt, 0, Math.max(0, T - 0.001)); tR.current = tt; setT(tt); if (pR.current) dv.current.sinxron(pR.current, tt, false); requestAnimationFrame(chiz); };
  useEffect(() => { if (!ijroR.current) tlGa(tR.current); }, [pps, !!p, pad, T]);
  useEffect(() => { const e = tl.current; if (!e) return; const f = () => setPad(Math.round(e.clientWidth / 2)); f(); const ro = new ResizeObserver(f); ro.observe(e); return () => ro.disconnect(); }, [!!p]);
  // Klaviatura (kompyuter): Probel — ijro, S — bo'lish, Delete — o'chirish, Ctrl+Z / Ctrl+Shift+Z
  useEffect(() => {
    const f = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
      if (e.code === 'Space') { e.preventDefault(); ijroR.current ? toxtat() : ijroBosh(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? oldinga() : ortga(); }
      else if (e.key === 's' || e.key === 'S') bol();
      else if (e.key === 'Delete' || e.key === 'Backspace') ochirEl();
      else if (e.key === 'ArrowLeft') izla(tR.current - (e.shiftKey ? 1 : 1 / 30)), tlGa(tR.current);
      else if (e.key === 'ArrowRight') izla(tR.current + (e.shiftKey ? 1 : 1 / 30)), tlGa(tR.current);
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  });

  const toxtat = () => { ijroR.current = false; setIjro(false); dv.current.toxta(); izla(tR.current); };
  const ijroBosh = () => {
    if (!pR.current || T <= 0) return;
    if (tR.current >= T - 0.05) { tR.current = 0; tlGa(0); }
    setPanel(null);
    dv.current.ochibQoy();
    ijroR.current = true; setIjro(true);
    let o = performance.now();
    const tick = () => {
      if (!ijroR.current) return;
      const n = performance.now(); let tt = tR.current + Math.min(0.1, (n - o) / 1000); o = n;
      const TT = jamiVaqt(pR.current);
      if (tt >= TT) { tt = TT; tR.current = tt; toxtat(); return; }
      tR.current = tt; dv.current.sinxron(pR.current, tt, true); chiz(); tlGa(tt);
      if (n - soniyaUI.current > 120) { soniyaUI.current = n; setT(tt); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // ---------- media ----------
  async function mediaQosh(m, fayl, joy, ichki) {
    try {
      setYuk(`«${m.nom}» tayyorlanmoqda…`);
      if (fayl) { await idbQoy(m.id, fayl); m.idb = true; m.hajm = fayl.size; dv.current.src.set(m.id, URL.createObjectURL(fayl)); }
      else if (!dv.current.src.has(m.id)) { const pp = { media: { [m.id]: m } }; await dv.current.tayyorla(pp, api); }
      await tekshir(dv.current, m);
      const tt = tR.current;
      ozgar((n) => {
        n.media[m.id] = m;
        if (m.tur === 'audio' || joy === 'audio') n.audio.push({ id: uid(), m: m.id, bosh: joy === 'audio' ? tt : 0, kir: 0, chiq: m.dav, tezlik: 1, ovoz: 1, fadeIn: 0, fadeOut: 0.5 });
        else if (joy === 'qatlam') n.qatlam.push({ id: uid(), m: m.id, bosh: tt, kir: 0, chiq: Math.min(m.dav, m.tur === 'rasm' ? 4 : m.dav), tezlik: 1, ovoz: m.tur === 'video' ? 1 : 0, x: 0.5, y: 0.38, w: 0.5, filtr: 'asl', sozla: {} });
        else {
          const k = { id: uid(), m: m.id, kir: 0, chiq: m.tur === 'rasm' ? 3 : m.dav, tezlik: 1, ovoz: 1, filtr: 'asl', sozla: {}, masshtab: 1, x: 0, y: 0, otish: { tur: 'yoq', dav: 0.5 }, anim: 'yoq' };
          // Joriy klipdan keyin qo'shiladi
          const aj = asosiyJoy(n); const i = ichki ? aj.length : aj.findIndex((x) => tt < x.oxir);
          n.asosiy.splice(i < 0 ? n.asosiy.length : i + 1, 0, k);
        }
      });
      toast('Qo‘shildi');
    } catch (e) { xato(e); }
    setYuk(null);
  }
  const fayllarQosh = async (fs, joy) => {
    setPanel(null);
    for (const f of fs) {
      const tur = turAniqla(f.name, f.type);
      if (f.size > 500 * 1048576) { toast(`${f.name}: 500 MB dan katta`); continue; }
      await mediaQosh({ id: uid(), tur, nom: f.name.replace(/\.[^.]+$/, '').slice(0, 60) }, f, joy || (tur === 'audio' ? 'audio' : 'asosiy'));
    }
  };

  // ---------- tanlangan element ----------
  const el = tan && p ? (tan.tur === 'asosiy' ? p.asosiy : tan.tur === 'qatlam' ? p.qatlam : tan.tur === 'matn' ? p.matnlar : p.audio).find((x) => x.id === tan.id) : null;
  useEffect(() => { if (tan && !el) { setTan(null); setPanel(null); } }, [el, tan]);
  const royxatOl = (n, tur) => (tur === 'asosiy' ? n.asosiy : tur === 'qatlam' ? n.qatlam : tur === 'matn' ? n.matnlar : n.audio);
  const elOzgar = (fn, kalit) => tan && ozgar((n) => { const x = royxatOl(n, tan.tur).find((y) => y.id === tan.id); if (x) fn(x, n); }, kalit && tan.id + kalit);

  const bol = () => {
    const tt = tR.current;
    if (!p) return;
    let tur = tan?.tur, x = el;
    if (!x) { const a = asosiyJoy(p).find((z) => tt > z.bosh && tt < z.oxir); if (!a) return toast('Bo‘lish uchun klipni tanlang'); tur = 'asosiy'; x = a.k; }
    ozgar((n) => {
      const l = royxatOl(n, tur); const i = l.findIndex((y) => y.id === x.id); if (i < 0) return;
      const a = l[i];
      if (tur === 'matn') { const lt = tt - a.bosh; if (lt <= 0.1 || lt >= a.dav - 0.1) return; const b = { ...a, id: uid(), bosh: tt, dav: a.dav - lt }; a.dav = lt; l.splice(i + 1, 0, b); return; }
      const bosh = tur === 'asosiy' ? asosiyJoy(n).find((z) => z.k.id === a.id).bosh : a.bosh;
      const lt = tt - bosh; if (lt <= 0.08 || lt >= dav(a) - 0.08) return;
      const s = a.kir + lt * (a.tezlik || 1);
      const b = { ...JSON.parse(JSON.stringify(a)), id: uid(), kir: s };
      if (tur === 'asosiy') b.otish = { tur: 'yoq', dav: 0.5 }, b.anim = 'yoq'; else b.bosh = tt;
      a.chiq = s; l.splice(i + 1, 0, b);
    });
  };
  const ochirEl = () => { if (!tan) return; const tr = tan.tur, i = tan.id; setTan(null); setPanel(null); ozgar((n) => { const l = royxatOl(n, tr); const k = l.findIndex((y) => y.id === i); if (k >= 0) l.splice(k, 1); }); };
  const nusxa = () => { if (!tan) return; const tr = tan.tur, i = tan.id; ozgar((n) => { const l = royxatOl(n, tr); const k = l.findIndex((y) => y.id === i); if (k < 0) return; const b = { ...JSON.parse(JSON.stringify(l[k])), id: uid() }; if (tr !== 'asosiy') b.bosh = (b.bosh || 0) + (tr === 'matn' ? b.dav : dav(b)); l.splice(k + 1, 0, b); }); };
  const surilKlip = (yon) => { if (tan?.tur !== 'asosiy') return; ozgar((n) => { const i = n.asosiy.findIndex((y) => y.id === tan.id); const j = i + yon; if (i < 0 || j < 0 || j >= n.asosiy.length) return; const [a] = n.asosiy.splice(i, 1); n.asosiy.splice(j, 0, a); }); };
  // Klip faylini almashtirish (CapCut «Replace»): vaqtlar saqlanadi
  const almashtir = async (f) => {
    if (!tan || !el || !el.m) return;
    const tr = tan.tur, kid = tan.id;
    const m = { id: uid(), tur: turAniqla(f.name, f.type), nom: f.name.replace(/\.[^.]+$/, '').slice(0, 60) };
    try {
      setYuk('Fayl almashtirilmoqda…');
      await idbQoy(m.id, f); m.idb = true; m.hajm = f.size; dv.current.src.set(m.id, URL.createObjectURL(f));
      await tekshir(dv.current, m);
      ozgar((n) => { n.media[m.id] = m; const x = royxatOl(n, tr).find((y) => y.id === kid); if (!x) return; const d = x.chiq - x.kir; x.m = m.id; x.kir = 0; x.chiq = m.tur === 'rasm' ? d : Math.min(m.dav, d); });
      dv.current.el.delete(kid);
    } catch (e) { xato(e); }
    setYuk(null);
  };
  const matnQosh = (matn = 'Matn yozing', ext = {}) => { const nid = uid(); ozgar((n) => { n.matnlar.push({ id: nid, matn, bosh: tR.current, dav: Math.min(3, Math.max(1, (jamiVaqt(n) || 3) - tR.current)), x: 0.5, y: 0.45, olcham: 72, uslub: 'subtitr', anim: 'pop', ...ext }); }); setTan({ tur: 'matn', id: nid }); setPanel(ext.stiker ? null : 'matn'); };

  // ---------- avto subtitr ----------
  const subtitr = async (uslub) => {
    if (!p || !T) return toast('Avval video qo‘shing');
    setYuk('Ovoz ajratilmoqda…');
    try {
      const w = await subtitrOvoz(p, dv.current);
      setYuk('Nutq matnga aylantirilmoqda (AI)…');
      const r = await api('subtitr', { audio: await b64(w) });
      if (!r.segmentlar?.length) toast('Nutq topilmadi');
      else ozgar((n) => { n.matnlar = n.matnlar.filter((m) => !m.subtitr); for (const s of r.segmentlar) n.matnlar.push({ id: uid(), matn: s.m, bosh: s.b, dav: Math.max(0.4, s.o - s.b), x: 0.5, y: 0.74, olcham: 66, uslub, anim: 'pop', chiqish: 'yoq', subtitr: true }); });
      setPanel(null); if (r.segmentlar?.length) toast(`${r.segmentlar.length} ta subtitr qo‘shildi`);
    } catch (e) { xato(e); }
    setYuk(null);
  };

  // ---------- ovoz yozish ----------
  const [rec, setRec] = useState(null);
  const ovozYoz = async () => {
    if (rec) { rec.stop(); return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((x) => MediaRecorder.isTypeSupported(x)) || '';
      const r = new MediaRecorder(st, mime ? { mimeType: mime } : undefined); const ch = []; const bosh = tR.current;
      r.ondataavailable = (e) => e.data.size && ch.push(e.data);
      r.onstop = async () => { st.getTracks().forEach((x) => x.stop()); setRec(null); toxtat(); const blob = new Blob(ch, { type: (r.mimeType || 'audio/webm').split(';')[0] }); if (blob.size < 2000) return toast('Juda qisqa'); tR.current = bosh; await mediaQosh({ id: uid(), tur: 'audio', nom: 'Ovoz yozuvi' }, new File([blob], 'ovoz.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'), { type: blob.type }), 'audio'); };
      r.start(250); setRec(r); setPanel(null); if (T > 0) ijroBosh();
    } catch { toast('Mikrofonga ruxsat bering'); }
  };

  if (eski) { const M = eski; return <M id={id} />; }
  if (!p) return <div class="page"><div class="row"><span class="spin" /> Montaj ochilmoqda…</div></div>;

  const aj = asosiyJoy(p);
  const tanlash = (tur, x) => { setTan({ tur, id: x.id }); if (panel && !PANEL_TUR[panel]?.includes(tur)) setPanel(null); };
  const blok = (tur, x, bosh, d, ich, sinf = '') => {
    const on = tan?.id === x.id;
    const trim = (tomon) => (e) => {
      const b0 = JSON.parse(JSON.stringify(x)); const m = p.media[x.m];
      suril(e, (dx) => {
        const ds = dx / pps;
        elOzgar((y) => {
          if (tur === 'matn') { if (tomon < 0) { const nb = kl(b0.bosh + ds, 0, b0.bosh + b0.dav - 0.2); y.bosh = nb; y.dav = b0.dav - (nb - b0.bosh); } else y.dav = Math.max(0.2, b0.dav + ds); return; }
          const tz = b0.tezlik || 1, maks = m?.tur === 'rasm' ? 3600 : (m?.dav || b0.chiq);
          if (tomon < 0) { const nk = kl(b0.kir + ds * tz, 0, b0.chiq - 0.1); y.kir = nk; if (tur !== 'asosiy') y.bosh = Math.max(0, b0.bosh + (nk - b0.kir) / tz); }
          else y.chiq = kl(b0.chiq + ds * tz, b0.kir + 0.1, maks);
        }, 'trim');
      });
    };
    const kochir = (e) => {
      if (!on || tur === 'asosiy') return;
      const b0 = x.bosh;
      suril(e, (dx) => elOzgar((y) => { y.bosh = Math.max(0, b0 + dx / pps); }, 'kochir'));
    };
    return (
      <div class={`km-it ${tur} ${sinf}${on ? ' on' : ''}${yoqMedia(x) ? ' yoq' : ''}`} style={`left:${pad + bosh * pps}px;width:${Math.max(6, d * pps)}px`} onClick={(e) => { e.stopPropagation(); tanlash(tur, x); }} onPointerDown={kochir}>
        {ich}
        {on && <><span class="km-h l" onPointerDown={trim(-1)} /><span class="km-h r" onPointerDown={trim(1)} /></>}
      </div>
    );
  };
  // Ko'rish oynasida tanlangan matn/qatlamni surish
  const oynaSuril = (e) => {
    if (!tan || (tan.tur !== 'matn' && tan.tur !== 'qatlam') || !el) return;
    const x0 = el.x ?? 0.5, y0 = el.y ?? 0.5, [cw, ch] = cvO;
    suril(e, (dx, dy) => elOzgar((y) => { y.x = kl(x0 + dx / cw, 0, 1); y.y = kl(y0 + dy / ch, 0, 1); }, 'joy'));
  };
  const oynaBos = (e) => {
    const r = cv.current.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; const tt = tR.current;
    const m = [...p.matnlar].reverse().find((z) => tt >= z.bosh && tt < z.bosh + z.dav && Math.abs((z.x ?? 0.5) - px) < 0.3 && Math.abs((z.y ?? 0.5) - py) < 0.07);
    if (m) return setTan({ tur: 'matn', id: m.id });
    const q = [...p.qatlam].reverse().find((z) => tt >= z.bosh && tt < z.bosh + dav(z) && Math.abs((z.x ?? 0.5) - px) < (z.w ?? 0.5) / 2 && Math.abs((z.y ?? 0.5) - py) < 0.15);
    if (q) return setTan({ tur: 'qatlam', id: q.id });
    const a = aj.find((z) => tt >= z.bosh && tt < z.oxir); if (a) setTan({ tur: 'asosiy', id: a.k.id });
  };
  const belgi = el && (tan.tur === 'matn' || tan.tur === 'qatlam') && tR.current >= (el.bosh ?? 0) && tR.current < (el.bosh ?? 0) + (tan.tur === 'matn' ? el.dav : dav(el));
  const qadam = pps >= 90 ? 1 : pps >= 30 ? 2 : pps >= 14 ? 5 : 10;

  // Asboblar paneli (pastda)
  const asboblar = !tan ? [
    ['media', 'film', 'Video/rasm', () => setPanel('media')], ['audio', 'audio', 'Audio', () => setPanel('audio')], ['matnq', 'type', 'Matn', () => matnQosh()], ['stiker', 'smile', 'Stiker', () => setPanel('stiker')],
    ['subtitr', 'cc', 'Subtitr', () => setPanel('subtitr')], ['qatlamq', 'layers', 'Qatlam', () => setPanel('qatlam')], ['format', 'crop', 'Format', () => setPanel('format')],
  ] : tan.tur === 'matn' ? [
    ['matn', 'type', 'Tahrir', () => setPanel('matn')], ['uslub', 'palette', 'Uslub', () => setPanel('uslub')], ['anim', 'spark', 'Animatsiya', () => setPanel('anim')], ['bol', 'cut', 'Bo‘lish', bol], ['nusxa', 'copy', 'Nusxa', nusxa], ['ochir', 'trash', 'O‘chirish', ochirEl],
  ] : tan.tur === 'audio' ? [
    ['bol', 'cut', 'Bo‘lish', bol], ['ovoz', 'volume', 'Ovoz', () => setPanel('ovoz')], ['tezlik', 'gauge', 'Tezlik', () => setPanel('tezlik')], ['alm2', 'swap', 'Almashtirish', () => almInput.current?.click()], ['nusxa', 'copy', 'Nusxa', nusxa], ['ochir', 'trash', 'O‘chirish', ochirEl],
  ] : [
    ...(el && yoqMedia(el) ? [['alm', 'upload', 'Faylni tanlash', () => almInput.current?.click()]] : []), ['bol', 'cut', 'Bo‘lish', bol], ['tezlik', 'gauge', 'Tezlik', () => setPanel('tezlik')], ['ovoz', 'volume', 'Ovoz', () => setPanel('ovoz')], ['filtr', 'palette', 'Filtr', () => setPanel('filtr')], ['sozla', 'sliders', 'Sozlash', () => setPanel('sozla')], ['alm2', 'swap', 'Almashtirish', () => almInput.current?.click()],
    ['joy', 'move', 'Joylashuv', () => setPanel('joy')], ['anim', 'spark', 'Animatsiya', () => setPanel('kanim')], ...(tan.tur === 'asosiy' && p.asosiy.findIndex((y) => y.id === tan.id) > 0 ? [['otish', 'swap', 'O‘tish', () => setPanel('otish')]] : []),
    ...(tan.tur === 'asosiy' ? [['chap', 'back', 'Oldinga', () => surilKlip(-1)], ['ong', 'chev', 'Orqaga', () => surilKlip(1)]] : []), ['nusxa', 'copy', 'Nusxa', nusxa], ['ochir', 'trash', 'O‘chirish', ochirEl],
  ];

  return (
    <div class="km">
      <div class="km-top">
        <button class="ib" onClick={() => { toxtat(); ot(baza); }} aria-label="Orqaga"><Ic n="back" /></button>
        <input class="km-nom" value={p.nom} onInput={(e) => ozgar((n) => { n.nom = e.target.value.slice(0, 80); }, 'nom')} />
        <span class="tiny mut km-saq">{saq}</span>
        <button class="ib" disabled={!undo.current.length} onClick={ortga} title="Ortga (Ctrl+Z)"><Ic n="undo" /></button>
        <button class="ib" disabled={!redo.current.length} onClick={oldinga} title="Qaytarish"><Ic n="redo" /></button>
        <button class="btn sm clay" onClick={() => { toxtat(); setEks(true); }} disabled={!T}><Ic n="upload" s={14} />Eksport</button>
      </div>
      <div class="km-stage" ref={stage} onClick={() => setPanel(null)}>
        <div class="km-cvw" style={`width:${cvO[0]}px;height:${cvO[1]}px`}>
          <canvas ref={cv} width={Math.min(W, Math.round(cvO[0] * Math.min(2, devicePixelRatio || 1)))} height={Math.min(H, Math.round(cvO[1] * Math.min(2, devicePixelRatio || 1)))} style={`width:${cvO[0]}px;height:${cvO[1]}px`} onClick={(e) => { e.stopPropagation(); oynaBos(e); }} />
          {belgi && <div class="km-sel" style={tan.tur === 'qatlam' ? `left:${(el.x ?? .5) * cvO[0]}px;top:${(el.y ?? .5) * cvO[1]}px;width:${(el.w ?? .5) * cvO[0]}px;height:${(el.w ?? .5) * cvO[0] * ((p.media[el.m]?.h || 9) / (p.media[el.m]?.w || 16))}px` : `left:${(el.x ?? .5) * cvO[0]}px;top:${(el.y ?? .5) * cvO[1]}px;width:${Math.min(cvO[0] * 0.9, Math.max(60, String(el.matn).length * (el.olcham || 72) * cvO[0] / 1080 * 0.55))}px;height:${(el.olcham || 72) * cvO[0] / 1080 * 1.5 * Math.max(1, String(el.matn).split('\n').length)}px`} onPointerDown={oynaSuril} onClick={(e) => e.stopPropagation()} />}
          {!p.asosiy.length && !p.qatlam.length && <button class="km-bosh" onClick={(e) => { e.stopPropagation(); setPanel('media'); }}><Ic n="plus" s={28} /><b>Video yoki rasm qo‘shing</b><span class="tiny">Qurilmadan yoki Studiya OS fayllaridan</span></button>}
        </div>
        {yuk && <div class="km-yuk"><span class="spin" />{yuk}</div>}
        {!yuk && [...p.asosiy, ...p.qatlam, ...p.audio].some(yoqMedia) && <div class="km-yuk" style="background:rgba(178,59,59,.92)"><Ic n="x" s={14} />Ba’zi fayllar bu qurilmada yo‘q — qizil klipni tanlab «Faylni tanlash»</div>}
      </div>
      <div class="km-ctl">
        <span class="km-vaqt">{vaqtF(t)} <span class="mut">/ {vaqtF(T)}</span></span>
        <button class="km-play" onClick={() => (ijro ? toxtat() : ijroBosh())} aria-label={ijro ? 'Pauza' : 'Ijro'}><Ic n={ijro ? 'pause' : 'play'} s={20} /></button>
        <div class="row" style="gap:2px;justify-content:flex-end">
          <button class="ib" onClick={bol} title="Bo‘lish (S)"><Ic n="cut" s={17} /></button>
          <button class="ib" onClick={() => { const v = Math.max(8, pps / 1.5); setPps(v); LS.s('sos-km-pps', String(v)); }} title="Kichraytirish"><Ic n="minus" s={17} /></button>
          <button class="ib" onClick={() => { const v = Math.min(240, pps * 1.5); setPps(v); LS.s('sos-km-pps', String(v)); }} title="Kattalashtirish"><Ic n="plus" s={17} /></button>
        </div>
      </div>
      <div class="km-tlw">
        <div class="km-tl" ref={tl} onScroll={(e) => { if (tlDastur.current) { tlDastur.current = false; return; } if (ijroR.current) toxtat(); izla(e.currentTarget.scrollLeft / pps); }} onClick={() => { setTan(null); setPanel(null); }}>
          <div class="km-tlin" style={`width:${pad * 2 + T * pps + 80}px`}>
            <div class="km-ruler">{Array.from({ length: Math.ceil(T / qadam) + 2 }, (_, i) => <span style={`left:${pad + i * qadam * pps}px`}>{vaqtF(i * qadam).replace(/\.0$/, '')}</span>)}</div>
            <div class="km-row matn">{p.matnlar.map((m) => blok('matn', m, m.bosh, m.dav, <span class="ell">{m.stiker ? m.matn : '𝐓 ' + m.matn}</span>, m.subtitr ? 'sub' : ''))}</div>
            <div class="km-row qatlam">{p.qatlam.map((x) => blok('qatlam', x, x.bosh, dav(x), <span class="ell">{p.media[x.m]?.nom}</span>))}</div>
            <div class="km-row asosiy">
              {aj.map((x, i) => blok('asosiy', x.k, x.bosh, x.oxir - x.bosh, <>
                <span class="km-kadr" style={p.media[x.k.m]?.thumb ? `background-image:url('${p.media[x.k.m].thumb}')` : ''} />
                <span class="km-lab">{(x.k.tezlik || 1) !== 1 ? `${x.k.tezlik}× · ` : ''}{vaqtF(x.oxir - x.bosh)}</span>
              </>))}
              {aj.slice(1).map((x, i) => tan?.tur === 'asosiy' && (tan.id === x.k.id || tan.id === aj[i].k.id) ? null : <button onMouseDown={(e) => e.preventDefault()} class={'km-ot' + (x.k.otish?.tur && x.k.otish.tur !== 'yoq' ? ' bor' : '')} style={`left:${pad + (x.bosh + x.o / 2) * pps - 11}px`} onClick={(e) => { e.stopPropagation(); setTan({ tur: 'asosiy', id: x.k.id }); setPanel('otish'); }} title="O‘tish"><Ic n="swap" s={11} /></button>)}
              <button class="km-qosh" onMouseDown={(e) => e.preventDefault()} style={`left:${pad + T * pps + 8}px`} onClick={(e) => { e.stopPropagation(); setPanel('media'); }} aria-label="Qo‘shish"><Ic n="plus" s={18} /></button>
            </div>
            <div class="km-row audio">{p.audio.map((x) => blok('audio', x, x.bosh, Math.min(dav(x), Math.max(0.1, (aj.length ? T : 1e9) - x.bosh)), <span class="ell">♪ {p.media[x.m]?.nom}</span>))}</div>
          </div>
        </div>
        <div class="km-ph" />
      </div>
      <div class="km-bar">{asboblar.map(([k, ic, n, f]) => <button class={panel === k ? 'on' : ''} onClick={(e) => { e.stopPropagation(); f(); }}><Ic n={ic} s={20} /><span>{n}</span></button>)}{tan && <button onClick={() => { setTan(null); setPanel(null); }}><Ic n="x" s={20} /><span>Yopish</span></button>}</div>
      {panel && <div class="km-sheet" onClick={(e) => e.stopPropagation()}>
        <div class="between km-sheet-h"><b>{PANEL_NOM[panel] || ''}</b><button class="ib" onClick={() => setPanel(null)}><Ic n="check" s={18} /></button></div>
        <div class="km-sheet-b"><Panel tur={panel} p={p} el={el} tan={tan} elOzgar={elOzgar} ozgar={ozgar} fayllarQosh={fayllarQosh} mediaQosh={mediaQosh} matnQosh={matnQosh} subtitr={subtitr} ovozYoz={ovozYoz} rec={rec} setPanel={setPanel} dv={dv.current} /></div>
      </div>}
      <input type="file" hidden ref={almInput} accept={tan?.tur === 'audio' ? 'audio/*,video/*' : 'video/*,image/*'} onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; f && almashtir(f); }} />
      {eks && <Eksport p={p} dv={dv.current} montajId={id} yop={() => setEks(false)} />}
    </div>
  );
}

const PANEL_TUR = { matn: ['matn'], uslub: ['matn'], anim: ['matn'], ovoz: ['asosiy', 'qatlam', 'audio'], tezlik: ['asosiy', 'qatlam', 'audio'], filtr: ['asosiy', 'qatlam'], sozla: ['asosiy', 'qatlam'], joy: ['asosiy', 'qatlam'], kanim: ['asosiy', 'qatlam'], otish: ['asosiy'] };
const PANEL_NOM = { media: 'Video yoki rasm qo‘shish', qatlam: 'Qatlam (video ustida)', audio: 'Audio', stiker: 'Stiker', subtitr: 'Avto subtitr', format: 'Format va fon', matn: 'Matn', uslub: 'Matn uslubi', anim: 'Animatsiya', ovoz: 'Ovoz', tezlik: 'Tezlik', filtr: 'Filtr', sozla: 'Sozlash', joy: 'Joylashuv va o‘lcham', kanim: 'Kirish animatsiyasi', otish: 'O‘tish' };

function Surgich({ nom, v, min, max, step = 1, fmt = (x) => x, on }) {
  return <label class="km-sl"><span>{nom}</span><input type="range" min={min} max={max} step={step} value={v} onInput={(e) => on(Number(e.target.value))} /><b>{fmt(v)}</b></label>;
}

function StudiyaFayllari({ qosh }) {
  const [d, setD] = useState(null);
  useEffect(() => { api('fayllar', {}).then((r) => setD(r.items.filter((f) => !f.katta && f.src && ['video', 'rasm', 'ovoz'].includes(f.tur)))).catch((e) => { xato(e); setD([]); }); }, []);
  if (!d) return <div class="row mut small"><span class="spin" /> Fayllar…</div>;
  if (!d.length) return <div class="mut small">Studiya OS’da fayl yo‘q.</div>;
  return <div class="km-fl">{d.slice(0, 60).map((f) => <button class="km-fi" style={f.thumb || f.muqova ? `background-image:url('${f.thumb || f.muqova}')` : ''} onClick={() => qosh(f)}>{!(f.thumb || f.muqova) && <Ic n={f.tur === 'ovoz' ? 'audio' : f.tur === 'rasm' ? 'image' : 'video'} s={20} />}<span class="ell">{f.element?.nom || f.nom}</span></button>)}</div>;
}

function Panel({ tur, p, el, tan, elOzgar, ozgar, fayllarQosh, mediaQosh, matnQosh, subtitr, ovozYoz, rec, setPanel }) {
  const [ttsM, setTtsM] = useState('');
  const [ttsO, setTtsO] = useState('Kore');
  const [band, setBand] = useState(false);
  const studiyadan = (joy) => (f) => { setPanel(null); const m = f.fid ? { id: uid(), tur: f.tur === 'ovoz' ? 'audio' : f.tur, nom: f.element?.nom || f.nom, fid: f.fid } : mediaUrldan(f.url || f.src, f.element?.nom || f.nom, f.tur === 'ovoz' ? 'audio' : f.tur); mediaQosh(m, null, joy || (m.tur === 'audio' ? 'audio' : 'asosiy')); };
  const faylTanla = (accept, joy) => <label class="btn clay" style="justify-content:center"><Ic n="upload" s={16} />Qurilmadan tanlash<input type="file" hidden multiple accept={accept} onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; f.length && fayllarQosh(f, joy); }} /></label>;
  if (tur === 'media' || tur === 'qatlam') return <div class="col gap12">{faylTanla('video/*,image/*', tur === 'qatlam' ? 'qatlam' : 'asosiy')}<div class="lab">Studiya OS fayllari</div><StudiyaFayllari qosh={studiyadan(tur === 'qatlam' ? 'qatlam' : null)} /></div>;
  if (tur === 'audio') return <div class="col gap12">
    <div class="row wrap" style="gap:8px">{faylTanla('audio/*,video/*', 'audio')}<button class={'btn' + (rec ? ' clay' : '')} onClick={ovozYoz}><Ic n="mic" s={16} />{rec ? 'To‘xtatish' : 'Ovoz yozish'}</button></div>
    <div class="lab">AI ovoz (matndan)</div>
    <textarea class="inp" rows={2} placeholder="Hikoyachi matni…" value={ttsM} onInput={(e) => setTtsM(e.target.value)} />
    <div class="row" style="gap:8px"><select class="inp" style="flex:1" value={ttsO} onChange={(e) => setTtsO(e.target.value)}>{[['Kore', 'Ayol · xotirjam'], ['Aoede', 'Ayol · yengil'], ['Leda', 'Ayol · yosh'], ['Puck', 'Erkak · quvnoq'], ['Charon', 'Erkak · jiddiy'], ['Fenrir', 'Erkak · jo‘shqin'], ['Orus', 'Erkak · ishonchli']].map(([v, n]) => <option value={v}>{n}</option>)}</select>
      <button class="btn pri" disabled={band || ttsM.trim().length < 2} onClick={async () => { setBand(true); try { const r = await api('ovozYasa', { matn: ttsM, ovoz: ttsO }); const b = await (await fetch('data:audio/wav;base64,' + r.audio)).blob(); setPanel(null); await mediaQosh({ id: uid(), tur: 'audio', nom: 'AI ovoz: ' + ttsM.slice(0, 24) }, new File([b], 'ovoz.wav', { type: 'audio/wav' }), 'audio'); } catch (e) { xato(e); } setBand(false); }}>{band ? <span class="spin" /> : 'Yaratish'}</button></div>
    <div class="lab">Studiya OS fayllari</div><StudiyaFayllari qosh={studiyadan('audio')} />
  </div>;
  if (tur === 'stiker') return <div class="km-stk">{STIKERLAR.map((s) => <button onClick={() => { setPanel(null); matnQosh(s, { stiker: true, olcham: 180, uslub: 'oddiy', anim: 'pop', y: 0.3 }); }}>{s}</button>)}</div>;
  if (tur === 'subtitr') return <div class="col gap12"><p class="small mut" style="margin:0">Videodagi nutq AI bilan matnga aylanadi va vaqti bo‘yicha subtitr qo‘yiladi (2 daqiqagacha). Eski avto-subtitrlar almashtiriladi.</p>
    <div class="km-uslub">{['subtitr', 'sariq', 'fon', 'qorafon'].map((u) => <button style={uslubKorinish(u)} onClick={() => subtitr(u)}>Aa</button>)}</div><span class="tiny mut">Uslubni bosing — subtitr yaratiladi.</span></div>;
  if (tur === 'format') return <div class="col gap12">
    <div class="lab">O‘lcham</div><div class="chips">{Object.keys(OLCHAM).map((n) => <button class={'chip' + (p.nisbat === n ? ' on' : '')} onClick={() => ozgar((x) => { x.nisbat = n; })}>{n}</button>)}</div>
    <div class="lab">Fon (video ekranni to‘ldirmasa)</div><div class="chips"><button class={'chip' + (p.fon === 'blur' ? ' on' : '')} onClick={() => ozgar((x) => { x.fon = 'blur'; })}>Xira fon</button>{['#000000', '#ffffff', '#1f2937', '#f5e6d3', '#d97757', '#365f78'].map((c) => <button class={'chip' + (p.fon !== 'blur' && p.fonRang === c ? ' on' : '')} onClick={() => ozgar((x) => { x.fon = 'rang'; x.fonRang = c; })}><i class="bdot" style={`background:${c};border:1px solid var(--line2)`} /></button>)}</div>
  </div>;
  if (!el) return <div class="mut small">Element tanlang.</div>;
  if (tur === 'matn') return <div class="col gap12">
    <textarea class="inp" rows={2} value={el.matn} onInput={(e) => elOzgar((x) => { x.matn = e.target.value; }, 'matn')} autoFocus={!el.stiker} />
    <Surgich nom="O‘lcham" v={el.olcham || 72} min={24} max={240} on={(v) => elOzgar((x) => { x.olcham = v; }, 'ol')} />
    <div class="lab">Shrift</div><div class="chips hscroll">{SHRIFTLAR.map(([f, n]) => <button class={'chip' + ((el.shrift || SHRIFTLAR[0][0]) === f ? ' on' : '')} style={`font-family:${f}`} onClick={() => elOzgar((x) => { x.shrift = f; })}>{n}</button>)}</div>
    <div class="lab">Tekislash</div><div class="seg">{[['left', 'Chap'], ['center', 'Markaz'], ['right', 'O‘ng']].map(([v, n]) => <button class={(el.tekis || 'center') === v ? 'on' : ''} onClick={() => elOzgar((x) => { x.tekis = v; })}>{n}</button>)}</div>
    <Surgich nom="Davomiylik" v={Math.round(el.dav * 10) / 10} min={0.3} max={30} step={0.1} fmt={(v) => v + ' s'} on={(v) => elOzgar((x) => { x.dav = v; }, 'dav')} />
  </div>;
  if (tur === 'uslub') return <div class="col gap12">
    <div class="km-uslub">{Object.keys(MATN_USLUB).map((u) => <button class={(el.uslub || 'oddiy') === u ? 'on' : ''} style={uslubKorinish(u)} onClick={() => elOzgar((x) => { x.uslub = u; delete x.rang; })}>Aa</button>)}</div>
    <div class="lab">Rang</div><div class="chips">{['#ffffff', '#ffd400', '#ff4d4d', '#4ade80', '#60a5fa', '#c084fc', '#111111'].map((c) => <button class={'chip' + (el.rang === c ? ' on' : '')} onClick={() => elOzgar((x) => { x.rang = c; })}><i class="bdot" style={`background:${c};border:1px solid var(--line2)`} /></button>)}<label class="chip">Boshqa<input type="color" style="width:22px;height:18px;border:0;padding:0;background:none" value={el.rang || '#ffffff'} onInput={(e) => elOzgar((x) => { x.rang = e.target.value; }, 'rang')} /></label></div>
  </div>;
  if (tur === 'anim') return <div class="col gap12"><div class="lab">Kirish</div><div class="chips">{MATN_ANIM.map(([v, n]) => <button class={'chip' + ((el.anim || 'yoq') === v ? ' on' : '')} onClick={() => elOzgar((x) => { x.anim = v; })}>{n}</button>)}</div>
    <div class="lab">Chiqish</div><div class="chips">{[['fade', 'So‘nish'], ['yoq', 'Yo‘q']].map(([v, n]) => <button class={'chip' + ((el.chiqish || 'fade') === v ? ' on' : '')} onClick={() => elOzgar((x) => { x.chiqish = v; })}>{n}</button>)}</div></div>;
  if (tur === 'ovoz') return <div class="col gap12">
    <Surgich nom="Ovoz" v={Math.round((el.ovoz ?? 1) * 100)} min={0} max={200} fmt={(v) => v + '%'} on={(v) => elOzgar((x) => { x.ovoz = v / 100; x.ovozsiz = false; }, 'ovoz')} />
    <Surgich nom="Paydo bo‘lish" v={el.fadeIn || 0} min={0} max={5} step={0.1} fmt={(v) => v + ' s'} on={(v) => elOzgar((x) => { x.fadeIn = v; }, 'fi')} />
    <Surgich nom="So‘nish" v={el.fadeOut || 0} min={0} max={5} step={0.1} fmt={(v) => v + ' s'} on={(v) => elOzgar((x) => { x.fadeOut = v; }, 'fo')} />
    <button class={'btn' + (el.ovozsiz ? ' clay' : '')} onClick={() => elOzgar((x) => { x.ovozsiz = !x.ovozsiz; })}><Ic n="volume" s={15} />{el.ovozsiz ? 'Ovozni yoqish' : 'Ovozsiz qilish'}</button>
    <span class="tiny mut">100% dan baland ovoz eksportda qo‘llanadi.</span>
  </div>;
  if (tur === 'tezlik') return <div class="col gap12"><div class="chips">{[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((v) => <button class={'chip' + ((el.tezlik || 1) === v ? ' on' : '')} onClick={() => elOzgar((x) => { x.tezlik = v; })}>{v}×</button>)}</div>
    <Surgich nom="Aniq" v={el.tezlik || 1} min={0.1} max={4} step={0.05} fmt={(v) => v + '×'} on={(v) => elOzgar((x) => { x.tezlik = v; }, 'tz')} /></div>;
  if (tur === 'filtr') return <div class="col gap12"><div class="km-filtr">{FILTRLAR.map(([v, n, f]) => <button class={(el.filtr || 'asl') === v ? 'on' : ''} onClick={() => elOzgar((x) => { x.filtr = v; })}><span style={`filter:${f || 'none'};background-image:url('${p.media[el.m]?.thumb || ''}')`} /><b>{n}</b></button>)}</div>
    {tan.tur === 'asosiy' && p.asosiy.length > 1 && <button class="btn sm ghost" onClick={() => ozgar((n) => { for (const k of n.asosiy) k.filtr = el.filtr; })}>Hamma kliplarga qo‘llash</button>}</div>;
  if (tur === 'sozla') { const s = el.sozla || {}; const f = (k) => (v) => elOzgar((x) => { x.sozla = { ...(x.sozla || {}), [k]: v }; }, 'sz' + k); return <div class="col gap8">
    <Surgich nom="Yorug‘lik" v={s.yorug || 0} min={-50} max={50} on={f('yorug')} /><Surgich nom="Kontrast" v={s.kontrast || 0} min={-50} max={50} on={f('kontrast')} /><Surgich nom="To‘yinganlik" v={s.toyin || 0} min={-100} max={100} on={f('toyin')} />
    <Surgich nom="Iliqlik" v={s.issiq || 0} min={-50} max={50} on={f('issiq')} /><Surgich nom="Xiralik" v={s.xira || 0} min={0} max={50} on={f('xira')} />{tan.tur === 'asosiy' && <Surgich nom="Vinyetka" v={s.vinyetka || 0} min={0} max={90} on={f('vinyetka')} />}
    <button class="btn sm ghost" onClick={() => elOzgar((x) => { x.sozla = {}; })}>Tiklash</button></div>; }
  if (tur === 'joy') return <div class="col gap8">
    {tan.tur === 'asosiy' ? <><div class="chips"><button class={'chip' + (!el.toldir ? ' on' : '')} onClick={() => elOzgar((x) => { x.toldir = false; })}>Sig‘dirish</button><button class={'chip' + (el.toldir ? ' on' : '')} onClick={() => elOzgar((x) => { x.toldir = true; })}>To‘ldirish (kesib)</button></div>
      <Surgich nom="Masshtab" v={Math.round((el.masshtab ?? 1) * 100)} min={20} max={400} fmt={(v) => v + '%'} on={(v) => elOzgar((x) => { x.masshtab = v / 100; }, 'ms')} />
      <Surgich nom="Gorizontal" v={Math.round((el.x || 0) * 100)} min={-100} max={100} on={(v) => elOzgar((x) => { x.x = v / 100; }, 'x')} /><Surgich nom="Vertikal" v={Math.round((el.y || 0) * 100)} min={-100} max={100} on={(v) => elOzgar((x) => { x.y = v / 100; }, 'y')} /></>
      : <><Surgich nom="O‘lcham" v={Math.round((el.w ?? 0.5) * 100)} min={10} max={100} fmt={(v) => v + '%'} on={(v) => elOzgar((x) => { x.w = v / 100; }, 'w')} /><div class="chips"><button class={'chip' + (el.dumaloq ? ' on' : '')} onClick={() => elOzgar((x) => { x.dumaloq = !x.dumaloq; })}>Doira</button><button class={'chip' + (el.ramka ? ' on' : '')} onClick={() => elOzgar((x) => { x.ramka = !x.ramka; })}>Oq ramka</button></div><span class="tiny mut">Ko‘rish oynasida barmoq bilan suring.</span></>}
    <Surgich nom="Aylantirish" v={el.aylan || 0} min={-180} max={180} fmt={(v) => v + '°'} on={(v) => elOzgar((x) => { x.aylan = v; }, 'ay')} />
    <Surgich nom="Shaffoflik" v={Math.round((el.shaffof ?? 1) * 100)} min={0} max={100} fmt={(v) => v + '%'} on={(v) => elOzgar((x) => { x.shaffof = v / 100; }, 'sh')} />
    <button class="btn sm ghost" onClick={() => elOzgar((x) => { x.flip = !x.flip; })}><Ic n="swap" s={14} />Ko‘zgu</button>
  </div>;
  if (tur === 'kanim') return <div class="col gap12"><div class="chips">{KIRISH_ANIM.map(([v, n]) => <button class={'chip' + ((el.anim || 'yoq') === v ? ' on' : '')} onClick={() => elOzgar((x) => { x.anim = v; })}>{n}</button>)}</div>
    {p.media[el.m]?.tur === 'rasm' && <button class={'chip' + (el.harakat !== 'yoq' ? ' on' : '')} onClick={() => elOzgar((x) => { x.harakat = x.harakat === 'yoq' ? 'zoom' : 'yoq'; })}>Rasmda sekin zoom</button>}</div>;
  if (tur === 'otish') return <div class="col gap12"><div class="chips">{OTISHLAR.map(([v, n]) => <button class={'chip' + ((el.otish?.tur || 'yoq') === v ? ' on' : '')} onClick={() => elOzgar((x) => { x.otish = { ...(x.otish || { dav: 0.5 }), tur: v }; })}>{n}</button>)}</div>
    <Surgich nom="Davomiylik" v={el.otish?.dav || 0.5} min={0.2} max={2} step={0.1} fmt={(v) => v + ' s'} on={(v) => elOzgar((x) => { x.otish = { ...(x.otish || { tur: 'aralash' }), dav: v }; }, 'od')} />
    <button class="btn sm ghost" onClick={() => ozgar((n) => { n.asosiy.forEach((k, i) => { if (i > 0) k.otish = { ...(el.otish || { tur: 'aralash', dav: 0.5 }) }; }); })}>Hamma kliplarga qo‘llash</button></div>;
  return null;
}

function uslubKorinish(u) { const s = MATN_USLUB[u]; return `color:${s.rang};background:${s.fon || '#555'};font-weight:${s.qalin};${s.chiziq ? `-webkit-text-stroke:1.5px ${s.chiziqRang};paint-order:stroke fill;` : ''}${s.soyaRang ? `text-shadow:0 0 8px ${s.soyaRang};` : ''}`; }

// ======================= EKSPORT =======================
function Eksport({ p, dv, montajId, yop }) {
  const [sifat, setSifat] = useState(LS.g('sos-km-sifat', '1080'));
  const [holat, setHolat] = useState('');
  const [foiz, setFoiz] = useState(0);
  const [natija, setNatija] = useState(null);
  const [band, setBand] = useState(false);
  const [im, setIm] = useState(null);
  const [joyla, setJoyla] = useState(false);
  const [saqlandi, setSaqlandi] = useState(false);
  const bekor = useRef(false);
  useEffect(() => { imkoniyat().then(setIm); return () => { bekor.current = true; }; }, []);
  const [W0, H0] = OLCHAM[p.nisbat];
  const k = sifat === '720' ? 720 / Math.min(W0, H0) : 1;
  const olcham = [Math.round(W0 * k / 2) * 2, Math.round(H0 * k / 2) * 2];
  const T = jamiVaqt(p);
  const boshla = async () => {
    bekor.current = false; setBand(true); setNatija(null); setFoiz(0); const t0 = Date.now();
    try { const r = await eksport(p, dv, { olcham, fps: 30, onFoiz: setFoiz, onHolat: setHolat, bekor: () => bekor.current }); setNatija({ ...r, url: URL.createObjectURL(r.blob), soniya: Math.round((Date.now() - t0) / 1000) }); setHolat(''); }
    catch (e) { if (!bekor.current) xato(e); setHolat(''); }
    setBand(false);
  };
  const nomi = (p.nom || 'montaj').replace(/[^\wЀ-ӿ\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 40) || 'montaj';
  const saqla = async () => {
    try {
      setHolat('Studiya OS’ga yuklanmoqda…'); setBand(true);
      const b = natija.blob;
      const r0 = await api('yuklashBosh', { nom: `${nomi}.${natija.kengaytma}`, mime: natija.mime, hajm: b.size, n: Math.ceil(b.size / (3 * 1048576)) });
      const bk = r0.bolak || 3 * 1048576; const n = Math.ceil(b.size / bk);
      for (let i = 0; i < n; i++) { await api('yuklashBolak', { id: r0.id, i, data: await b64(b.slice(i * bk, (i + 1) * bk)) }); setFoiz((i + 1) / n); }
      await api('yuklashTugat', { id: r0.id, kontent_id: p.kontent || null });
      setSaqlandi(true); toast(p.kontent ? 'Saqlandi va kontent rejasiga biriktirildi' : 'Fayllarga saqlandi');
    } catch (e) { xato(e); }
    setHolat(''); setBand(false);
  };
  return (
    <Modal title="Eksport (MP4)" onClose={() => { bekor.current = true; yop(); }}>
      {!natija && !band && <>
        <div class="field"><span>Sifat</span><div class="seg">{[['720', '720p — tez, kichik'], ['1080', '1080p — eng yaxshi']].map(([v, n]) => <button class={sifat === v ? 'on' : ''} onClick={() => { setSifat(v); LS.s('sos-km-sifat', v); }}>{n}</button>)}</div></div>
        <p class="small mut" style="margin:0">{olcham[0]}×{olcham[1]}, 30 fps, {vaqtF(T)}. Video qurilmangizda tayyorlanadi (taxminan video uzunligicha vaqt), serverga yuborilmaydi. Shu oynani yopmang.
          {im && !im.video ? ' Bu brauzerda tezkor kodlovchi yo‘q — real vaqtda yoziladi.' : im && !im.aac ? ' Ovoz ffmpeg bilan qo‘shiladi (birinchi marta ~30 MB yuklanadi).' : ''}</p>
        <button class="btn clay" style="min-height:46px;justify-content:center" onClick={boshla}><Ic n="play" s={16} />Boshlash</button>
      </>}
      {band && <div class="col gap8"><div class="row"><span class="spin" />{holat || 'Ishlanmoqda…'}</div><div class="bar"><i style={`width:${Math.round(foiz * 100)}%`} /></div><span class="tiny mut">{Math.round(foiz * 100)}% · ekranni o‘chirmang</span>{!saqlandi && !natija && <button class="btn sm ghost" onClick={() => { bekor.current = true; }}>Bekor qilish</button>}</div>}
      {natija && !band && <div class="col gap12">
        <video src={natija.url} controls playsInline style="width:100%;max-height:52vh;border-radius:12px;background:#000" />
        <span class="tiny mut">{mb(natija.blob.size)} · {natija.mime} · {natija.soniya} s da tayyor</span>
        <div class="row wrap" style="gap:8px">
          <a class="btn pri" href={natija.url} download={`${nomi}.${natija.kengaytma}`}><Ic n="down" s={15} />Yuklab olish</a>
          <button class="btn clay" onClick={() => setJoyla(true)}><Ic n="send" s={15} />Joylash</button>
          <button class="btn" disabled={saqlandi || natija.blob.size > 49 * 1048576} onClick={saqla}><Ic n="upload" s={15} />{saqlandi ? 'Saqlandi' : p.kontent ? 'Kontentga biriktirish' : 'Studiya OS’ga saqlash'}</button>
          <button class="btn ghost" onClick={() => setNatija(null)}>Qayta</button>
        </div>
      </div>}
      {joyla && natija && <Joylash k={{ id: null, nom: p.nom, turi: 'video', media_url: '', blob: natija.blob, caption: '', brend_id: null, platformalar: ['instagram'] }} yop={() => setJoyla(false)} ok={() => { setJoyla(false); toast('Tayyor'); }}
        saqla={async (br) => { try { const r = await api('kontentSaqla', { id: p.kontent || null, x: { nom: p.nom, turi: 'video', holat: 'tayyor', platformalar: ['instagram'], brend_id: br || null } }); return r.id || p.kontent; } catch (e) { xato(e); return null; } }} />}
    </Modal>
  );
}
