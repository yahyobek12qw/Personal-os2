import { useEffect, useRef, useState, useCallback } from 'preact/hooks';
import { api, xato, store, subscribe, rang, brendQoy, brendTop } from './lib.js';
import { TUR_MAP } from '../../lib/turlar.ts';
import { USLUB_MAP } from '../../lib/uslublar.ts';

const P = {
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cc: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
  gauge: '<path d="M4.5 16.5a8.5 8.5 0 1 1 15 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.2"/>',
  layers: '<path d="M12 3 2 8.5 12 14l10-5.5z"/><path d="m2 13.5 10 5.5 10-5.5"/>',
  minus: '<path d="M5 12h14"/>',
  move: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.7-1.4-.7-2.3 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/><circle cx="17" cy="10.5" r="1"/>',
  redo: '<path d="M15 5l4 4-4 4"/><path d="M19 9H9a5 5 0 0 0 0 10h3"/>',
  undo: '<path d="M9 5 5 9l4 4"/><path d="M5 9h10a5 5 0 0 1 0 10h-3"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><circle cx="9" cy="10" r=".8"/><circle cx="15" cy="10" r=".8"/>',
  swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
  type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  brain: '<path d="M9.5 4a3 3 0 0 0-3 3v.3A3 3 0 0 0 4 10.2a3 3 0 0 0 1 2.3A3.2 3.2 0 0 0 7.5 17a3 3 0 0 0 5 1V5.5A1.5 1.5 0 0 0 11 4z"/><path d="M14.5 4a3 3 0 0 1 3 3v.3a3 3 0 0 1 2.5 2.9 3 3 0 0 1-1 2.3 3.2 3.2 0 0 1-2.5 4.5 3 3 0 0 1-5 1"/>',
  page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.6 7.6 20 18M8.6 16.4 20 6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  areas: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  folder: '<path d="M3 6h6l2 2h10v11H3z"/>', inbox: '<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', chev: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', unfull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  up: '<path d="M7 17 17 7M9 7h8v8"/>', send: '<path d="M12 19V5M5 12l7-7 7 7"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', income: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  repeat: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>', pause: '<path d="M8 5v14M16 5v14"/>', debt: '<path d="M7 7h10M7 12h10M7 17h6"/><rect x="3" y="3" width="18" height="18" rx="3"/>', target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>', heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M10 21v-6h4v6"/>', star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M4 4h16"/>', split: '<path d="M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-4 3.5-5.5 4-10 2.5 1.5 4 4 4.3 6.3.7-.8 1-2 1-3 2 1.6 3.7 4 3.7 6.7 0 3.4-2.5 6-6.5 6z"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>', star2: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" fill="currentColor"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>', yt: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>', tgram: '<path d="M21 4 3 11l6 2 2 6 3-4 5 4z"/><path d="m9 13 8-6"/>',
};
export function Ic({ n, s = 18, c, w = 1.8, cls = '' }) {
  return <svg class={'ic ' + cls} width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c || 'currentColor'} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[n] || P.list }} />;
}

export function Modal({ title, onClose, children, lg, foot }) {
  const box = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    // Preact'da autoFocus faqat sahifa yuklanganda ishlaydi — modal ochilganda birinchi maydonga fokus
    const t = setTimeout(() => { const b = box.current; if (b && !b.contains(document.activeElement)) { const el = b.querySelector('[autofocus], textarea, input:not([type=hidden]):not([type=checkbox]):not([type=file])'); el && el.focus({ preventScroll: true }); } }, 30);
    return () => { removeEventListener('keydown', k); clearTimeout(t); };
  }, []);
  return (
    <div class="veil" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div class={'modal' + (lg ? ' lg' : '')} role="dialog" aria-modal="true" ref={box}>
        <div class="mh"><h2>{title}</h2><button class="ib" onClick={onClose} aria-label="Yopish"><Ic n="x" /></button></div>
        <div class="mb">{children}</div>
        {foot && <div class="mb mf">{foot}</div>}
      </div>
    </div>
  );
}

export const Skel = ({ h = 80, w = '100%' }) => <div class="skel" style={`height:${h}px;width:${w}`} />;
export const Empty = ({ children }) => <div class="empty">{children}</div>;

// Loyiha (brend) filtri: hamma joyda bir xil — tanlov eslab qolinadi (store.brend)
export function BrendFiltr() {
  const st = useStore();
  if (!st.brendlar.length) return null;
  return (
    <div class="chips brf">
      <button class={'chip' + (!st.brend ? ' on' : '')} onClick={() => brendQoy(null)}>Hamma loyihalar</button>
      {st.brendlar.map((b) => <button class={'chip' + (st.brend === b.id ? ' on' : '')} onClick={() => brendQoy(st.brend === b.id ? null : b.id)}><i class="bdot" style={`background:${rang(b.rang).fg}`} />{b.nom}</button>)}
    </div>
  );
}
export const BrendPill = ({ id }) => { const b = brendTop(id); if (!b) return null; const r = rang(b.rang); return <span class="pill" style={`background:${r.bg};color:${r.fg}`}>{b.nom}</span>; };
// Video turi belgisi: «💡 Faktlar»; qisqa=true — faqat emoji (kalendar katakchasi uchun)
export const UslubPill = ({ id, qisqa }) => { if (id === 'aralash') return qisqa ? <span title="Aralash uslub" style="flex:none">🎲</span> : <span class="pill blue" title="Bitta videoda bir nechta uslub">🎲 Aralash</span>; const u = USLUB_MAP[id]; if (!u) return null; return qisqa ? <span title={u.nom} style="flex:none">{u.emoji}</span> : <span class="pill blue" title={u.qisqa}>{u.emoji} {u.nom}</span>; };
export const TurPill = ({ id, qisqa }) => { const t = TUR_MAP[id]; if (!t) return null; return qisqa ? <span title={t.nom} style="flex:none">{t.emoji}</span> : <span class="pill vio" title={t.qisqa}>{t.emoji} {t.nom}</span>; };
export const BrendNuqta = ({ id }) => { const b = brendTop(id); return b ? <i class="bdot" title={b.nom} style={`background:${rang(b.rang).fg};margin-right:0`} /> : null; };

// Ma'lumot yuklash hook'i
export function useData(action, body, deps = []) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const yukla = useCallback(async (jim) => {
    try { setErr(null); const r = await api(action, body); setD(r); return r; } catch (e) { if (!jim) setErr(e.message); else xato(e); }
  }, [action, JSON.stringify(body || {})]);
  useEffect(() => { setD(null); yukla(); }, deps.concat([action, JSON.stringify(body || {})]));
  return [d, yukla, err, setD];
}

export function useStore() {
  const [, set] = useState(0);
  useEffect(() => subscribe(() => set((x) => x + 1)), []);
  return store;
}

export function SohaPill({ id }) {
  const st = useStore();
  const s = st.sohalar.find((x) => x.id === id);
  if (!s) return null;
  const c = rang(s.rang);
  return <span class="pill" style={`background:${c.bg};color:${c.fg}`}><Ic n={s.ikon} s={11} c={c.fg} w={2} />{s.nom.split(' ·')[0]}</span>;
}

export function Xato({ m, qayta }) {
  return <div class="empty" style="margin-top:20px">{m}<div style="margin-top:10px"><button class="btn sm" onClick={() => qayta()}>Qayta urinish</button></div></div>;
}

// Oddiy markdown → HTML (chat javoblari uchun, xavfsiz)
export function md(s) {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inl = (t) => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((#\/[^)\s]+|https?:\/\/[^)\s]+)\)/g, (m, a, h) => `<a href="${h}"${h.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`);
  const out = []; let ro = null; let kod = null;
  const yop = () => { if (ro) { out.push(`<${ro.t}>${ro.i.join('')}</${ro.t}>`); ro = null; } };
  const qatorlar = String(s || '').split('\n');
  for (let i = 0; i < qatorlar.length; i++) {
    const l = qatorlar[i];
    if (l.startsWith('```')) { if (kod) { out.push(`<pre><code>${esc(kod.join('\n'))}</code></pre>`); kod = null; } else { yop(); kod = []; } continue; }
    if (kod) { kod.push(l); continue; }
    let m;
    if (/^\|.+\|$/.test(l.trim()) && i + 1 < qatorlar.length && /^\|[\s:|-]+\|$/.test(qatorlar[i + 1].trim())) {
      yop();
      const hujayra = (x) => x.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const bosh = hujayra(l); i++;
      const rows = [];
      while (i + 1 < qatorlar.length && /^\|.+\|$/.test(qatorlar[i + 1].trim())) { rows.push(hujayra(qatorlar[++i])); }
      out.push('<table><tr>' + bosh.map((c) => `<th>${inl(c)}</th>`).join('') + '</tr>' + rows.map((r) => '<tr>' + r.map((c) => `<td>${inl(c)}</td>`).join('') + '</tr>').join('') + '</table>');
      continue;
    }
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) { yop(); out.push(`<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`); }
    else if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (!ro || ro.t !== 'ul') { yop(); ro = { t: 'ul', i: [] }; } ro.i.push(`<li>${inl(m[1])}</li>`); }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (!ro || ro.t !== 'ol') { yop(); ro = { t: 'ol', i: [] }; } ro.i.push(`<li>${inl(m[1])}</li>`); }
    else if (!l.trim()) { yop(); }
    else { yop(); out.push(`<p>${inl(l)}</p>`); }
  }
  if (kod) out.push(`<pre><code>${esc(kod.join('\n'))}</code></pre>`);
  yop();
  return out.join('');
}

export function useAutosize(ref, dep) {
  useEffect(() => { const t = ref.current; if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }, [dep]);
}

export function Ring({ p, size = 44, w = 4, c = 'var(--clay)', track = 'var(--panel)', children }) {
  const r = (size - w) / 2, L = 2 * Math.PI * r;
  return (
    <span style={`position:relative;width:${size}px;height:${size}px;display:inline-block;flex:none`}>
      <svg width={size} height={size} style="transform:rotate(-90deg)"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} stroke-width={w} /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-dasharray={`${(L * Math.max(0, Math.min(1, p))).toFixed(1)} ${L.toFixed(1)}`} /></svg>
      <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600">{children}</span>
    </span>
  );
}

export function Menu({ items, children }) {
  const [o, setO] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!o) return;
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setO(false); };
    setTimeout(() => addEventListener('mousedown', f)); return () => removeEventListener('mousedown', f);
  }, [o]);
  return (
    <span ref={ref} style="position:relative;display:inline-flex">
      <span onClick={(e) => { e.stopPropagation(); setO(!o); }}>{children}</span>
      {o && <div class="card" style="position:absolute;right:0;top:100%;margin-top:4px;z-index:40;min-width:200px;padding:5px;box-shadow:var(--sh2)">
        {items.filter(Boolean).map((it) => <button class="li" style="padding:7px 10px;gap:9px" onClick={(e) => { e.stopPropagation(); setO(false); it.f(); }}><Ic n={it.ic || 'chev'} s={15} c={it.danger ? 'var(--bad)' : undefined} /><span style={it.danger ? 'color:var(--bad)' : ''}>{it.t}</span></button>)}
      </div>}
    </span>
  );
}
