// Notion uslubidagi baza: ustun turlari (matn, son, sana, tanlov, belgi, havola), Jadval va Doska ko'rinishlari.
import { useEffect, useRef, useState } from 'preact/hooks';
import { api, xato, toast, ot, sahifalarYukla } from './lib.js';
import { Ic, Menu } from './ui.jsx';

const uid = () => Math.random().toString(36).slice(2, 9);
const TURLAR = [['matn', 'Matn', 'text'], ['son', 'Son', 'coins'], ['sana', 'Sana', 'cal'], ['tanlov', 'Tanlov', 'list'], ['belgi', 'Belgi', 'check'], ['havola', 'Havola', 'link']];
const RANGLAR = ['#ECEAE3', '#F6E1D7', '#E4EBDA', '#DCE7EF', '#E6E2F2', '#F3EACC', '#F5DDDD', '#D9ECE6'];

export const BAZA_SHABLON = {
  kontent: {
    ustunlar: [{ id: 'nom', nom: 'Nomi', tur: 'matn' }, { id: 'holat', nom: 'Holat', tur: 'tanlov', variantlar: ['G‘oya', 'Ssenariy', 'Tayyor', 'Chiqdi'] }, { id: 'sana', nom: 'Sana', tur: 'sana' }, { id: 'plat', nom: 'Platforma', tur: 'tanlov', variantlar: ['Instagram', 'YouTube', 'Telegram'] }, { id: 'hav', nom: 'Havola', tur: 'havola' }],
    qatorlar: [], korinish: 'doska', guruh: 'holat',
  },
  oddiy: { ustunlar: [{ id: 'nom', nom: 'Nomi', tur: 'matn' }, { id: 'holat', nom: 'Holat', tur: 'tanlov', variantlar: ['Boshlanmagan', 'Jarayonda', 'Tayyor'] }, { id: 'sana', nom: 'Sana', tur: 'sana' }], qatorlar: [], korinish: 'jadval' },
};

function Katak({ u, v, ozg, setUstun }) {
  if (u.tur === 'belgi') return <input type="checkbox" checked={!!v} onChange={(e) => ozg(e.target.checked)} style="width:16px;height:16px;accent-color:var(--clay)" />;
  if (u.tur === 'tanlov') {
    const vs = u.variantlar || [];
    return (
      <select class="bk" value={v || ''} onChange={(e) => { if (e.target.value === '__yangi') { const n = prompt('Yangi variant:'); if (n) { setUstun({ ...u, variantlar: [...vs, n] }); ozg(n); } } else ozg(e.target.value); }}
        style={v ? `background:${RANGLAR[vs.indexOf(v) % RANGLAR.length]};border-radius:6px;font-weight:500` : ''}>
        <option value="">—</option>{vs.map((x) => <option>{x}</option>)}<option value="__yangi">+ Yangi variant…</option>
      </select>
    );
  }
  if (u.tur === 'havola' && v) return <span class="row" style="gap:4px;min-width:0"><a href={v} target="_blank" rel="noopener" class="ell small" style="max-width:150px">{v.replace(/^https?:\/\/(www\.)?/, '')}</a><button class="ib" style="width:22px;height:22px" onClick={() => { const n = prompt('Havola:', v); if (n !== null) ozg(n); }}><Ic n="pen" s={11} /></button></span>;
  return <input class="bk" type={u.tur === 'son' ? 'number' : u.tur === 'sana' ? 'date' : 'text'} defaultValue={v ?? ''} key={v ?? ''} placeholder={u.tur === 'havola' ? 'https://…' : ''} onBlur={(e) => { const x = u.tur === 'son' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value; if (x !== (v ?? '')) ozg(x); }} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />;
}

export function Baza({ sahifa, baza, saqla }) {
  const [b, setB] = useState(baza);
  const [s, setS] = useState('');
  const [tartib, setTartib] = useState(null); // {id, yon}
  const t = useRef();
  useEffect(() => { setB(baza); }, [sahifa.id]);
  const ozgar = (n) => { setB(n); clearTimeout(t.current); t.current = setTimeout(() => saqla(n), 700); };
  const us = b.ustunlar || [];
  const setUstun = (u) => ozgar({ ...b, ustunlar: us.map((x) => (x.id === u.id ? u : x)) });
  const qatorOzg = (rid, uidx, v) => ozgar({ ...b, qatorlar: b.qatorlar.map((r) => (r.id === rid ? { ...r, q: { ...r.q, [uidx]: v } } : r)) });
  const yangiQator = (q = {}) => ozgar({ ...b, qatorlar: [...b.qatorlar, { id: uid(), q }] });
  const ustunQosh = (tur) => { const nom = prompt('Ustun nomi:', TURLAR.find((x) => x[0] === tur)[1]); if (!nom) return; ozgar({ ...b, ustunlar: [...us, { id: uid(), nom, tur, ...(tur === 'tanlov' ? { variantlar: [] } : {}) }] }); };
  const ochSahifa = async (r) => {
    if (r.sahifa_id) return ot('sahifa/' + r.sahifa_id);
    try { const x = await api('sahifaSaqla', { x: { nom: String(r.q[us[0]?.id] || 'Nomsiz'), ikon: '📄', ota_id: sahifa.id } }); const n = { ...b, qatorlar: b.qatorlar.map((y) => (y.id === r.id ? { ...y, sahifa_id: x.id } : y)) }; setB(n); await saqla(n); sahifalarYukla(); ot('sahifa/' + x.id); } catch (e) { xato(e); }
  };
  let l = b.qatorlar.filter((r) => !s || us.some((u) => String(r.q[u.id] ?? '').toLowerCase().includes(s.toLowerCase())));
  if (tartib) { const u = us.find((x) => x.id === tartib.id); l = [...l].sort((a, c) => { const x = a.q[tartib.id] ?? '', y = c.q[tartib.id] ?? ''; const r = u?.tur === 'son' ? (Number(x) || 0) - (Number(y) || 0) : String(x).localeCompare(String(y)); return tartib.yon * r; }); }
  const guruh = us.find((u) => u.id === b.guruh && u.tur === 'tanlov') || us.find((u) => u.tur === 'tanlov');

  return (
    <div class="baza">
      <div class="between wrap" style="gap:8px;margin-bottom:10px">
        <div class="seg">{[['jadval', 'Jadval', 'list'], ['doska', 'Doska', 'areas']].map(([v, n, ic]) => <button class={(b.korinish || 'jadval') === v ? 'on' : ''} onClick={() => ozgar({ ...b, korinish: v })}><Ic n={ic} s={13} /> {n}</button>)}</div>
        <div class="row"><input class="inp" style="min-height:32px;width:180px" placeholder="Qidirish…" value={s} onInput={(e) => setS(e.target.value)} />
          <Menu items={TURLAR.map(([v, n, ic]) => ({ t: n + ' ustun', ic, f: () => ustunQosh(v) }))}><button class="btn sm"><Ic n="plus" s={14} />Ustun</button></Menu>
          <button class="btn sm pri" onClick={() => yangiQator()}><Ic n="plus" s={14} />Qator</button></div>
      </div>
      {(b.korinish || 'jadval') === 'jadval' ? (
        <div style="overflow-x:auto;border:.5px solid var(--line2);border-radius:12px;background:var(--card)">
          <table class="btab">
            <thead><tr>{us.map((u) => <th>
              <Menu items={[{ t: 'Nomini o‘zgartirish', ic: 'pen', f: () => { const n = prompt('Ustun nomi:', u.nom); if (n) setUstun({ ...u, nom: n }); } }, { t: 'O‘sish bo‘yicha', ic: 'up', f: () => setTartib({ id: u.id, yon: 1 }) }, { t: 'Kamayish bo‘yicha', ic: 'down', f: () => setTartib({ id: u.id, yon: -1 }) }, ...(u.tur === 'tanlov' ? [{ t: 'Doskada guruhlash', ic: 'areas', f: () => ozgar({ ...b, guruh: u.id, korinish: 'doska' }) }] : []), ...(us.length > 1 ? [{ t: 'Ustunni o‘chirish', ic: 'trash', danger: true, f: () => confirm(`«${u.nom}» o‘chirilsinmi?`) && ozgar({ ...b, ustunlar: us.filter((x) => x.id !== u.id) }) }] : [])]}>
                <button class="row" style="gap:5px;font-weight:600;font-size:12.5px;color:var(--mut)"><Ic n={(TURLAR.find((x) => x[0] === u.tur) || [, , 'text'])[2]} s={12} />{u.nom}{tartib?.id === u.id && (tartib.yon > 0 ? ' ↑' : ' ↓')}</button>
              </Menu></th>)}<th style="width:60px" /></tr></thead>
            <tbody>{l.map((r) => <tr>{us.map((u, i) => <td>{i === 0 ? <div class="row" style="gap:4px"><Katak u={u} v={r.q[u.id]} ozg={(v) => qatorOzg(r.id, u.id, v)} setUstun={setUstun} /><button class="ib ochbtn" style="width:24px;height:24px" title="Sahifa sifatida ochish" onClick={() => ochSahifa(r)}><Ic n="up" s={13} /></button></div> : <Katak u={u} v={r.q[u.id]} ozg={(v) => qatorOzg(r.id, u.id, v)} setUstun={setUstun} />}</td>)}
              <td><button class="ib" style="width:26px;height:26px" title="O‘chirish" onClick={() => ozgar({ ...b, qatorlar: b.qatorlar.filter((x) => x.id !== r.id) })}><Ic n="trash" s={13} /></button></td></tr>)}
              <tr><td colSpan={us.length + 1}><button class="row small mut" style="padding:4px 2px" onClick={() => yangiQator()}><Ic n="plus" s={14} />Yangi qator</button></td></tr></tbody>
          </table>
        </div>
      ) : !guruh ? <div class="empty">Doska uchun «Tanlov» turidagi ustun kerak. <button class="btn sm" onClick={() => ustunQosh('tanlov')}>Qo‘shish</button></div> : (
        <div class="kanban" style={`grid-template-columns:repeat(${(guruh.variantlar || []).length + 1},minmax(220px,1fr))`}>
          {[...(guruh.variantlar || []), ''].map((v) => {
            const k = l.filter((r) => (r.q[guruh.id] || '') === v);
            return (
              <div class="kcol" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('qator'); if (id) qatorOzg(id, guruh.id, v || null); }}>
                <div class="between"><span class="pill" style={v ? `background:${RANGLAR[(guruh.variantlar || []).indexOf(v) % RANGLAR.length]}` : ''}>{v || 'Belgilanmagan'}</span><span class="tiny mut">{k.length}</span></div>
                {k.map((r) => <div class="kcard" draggable onDragStart={(e) => e.dataTransfer.setData('qator', r.id)}>
                  <div class="between"><b style="font-weight:500">{r.q[us[0]?.id] || 'Nomsiz'}</b><button class="ib" style="width:22px;height:22px" onClick={() => ochSahifa(r)}><Ic n="up" s={12} /></button></div>
                  <div class="row wrap gap4">{us.slice(1).filter((u) => u.id !== guruh.id && r.q[u.id] != null && r.q[u.id] !== '').map((u) => <span class="pill">{u.tur === 'belgi' ? (r.q[u.id] ? '✓ ' + u.nom : '') : u.tur === 'havola' ? '🔗' : String(r.q[u.id]).slice(0, 24)}</span>)}</div>
                </div>)}
                <button class="btn ghost sm" style="justify-content:flex-start;color:var(--mut)" onClick={() => { const n = prompt('Nomi:'); if (n) yangiQator({ [us[0].id]: n, [guruh.id]: v || null }); }}><Ic n="plus" s={14} />Qo‘shish</button>
              </div>
            );
          })}
        </div>
      )}
      <div class="tiny mut" style="margin-top:6px">{l.length} ta qator</div>
    </div>
  );
}
