import { useEffect, useRef, useState } from 'preact/hooks';
import { api, xato, toast, nisbiy, ot, sahifalarYukla, store } from './lib.js';
import { Ic, Skel, Empty, Xato, Modal, Menu, useStore } from './ui.jsx';
import { Baza, BAZA_SHABLON } from './baza.jsx';

const MUQOVALAR = ['linear-gradient(120deg,#F6E1D7,#E6E2F2)', 'linear-gradient(120deg,#E4EBDA,#DCE7EF)', 'linear-gradient(120deg,#141413,#3D3D3A)', 'linear-gradient(120deg,#D97757,#F3EACC)', 'linear-gradient(120deg,#365F78,#9EC3DB)', 'linear-gradient(120deg,#F3EACC,#F5DDDD)'];

// TipTap JSON → Markdown (eksport)
function md(n, d = 0) {
  if (!n) return '';
  const ichi = (x) => (x.content || []).map((c) => md(c, d)).join('');
  const matn = (x) => (x.content || []).map((t) => { let s = t.text || (t.type === 'hardBreak' ? '\n' : ''); for (const m of t.marks || []) { if (m.type === 'bold') s = `**${s}**`; else if (m.type === 'italic') s = `*${s}*`; else if (m.type === 'code') s = '`' + s + '`'; else if (m.type === 'link') s = `[${s}](${m.attrs.href})`; else if (m.type === 'strike') s = `~~${s}~~`; } return s; }).join('');
  switch (n.type) {
    case 'doc': return (n.content || []).map((c) => md(c)).join('\n\n');
    case 'paragraph': return matn(n);
    case 'heading': return '#'.repeat(n.attrs.level) + ' ' + matn(n);
    case 'bulletList': return n.content.map((li) => '  '.repeat(d) + '- ' + (li.content || []).map((c) => md(c, d + 1)).join('\n')).join('\n');
    case 'orderedList': return n.content.map((li, i) => '  '.repeat(d) + (i + 1) + '. ' + (li.content || []).map((c) => md(c, d + 1)).join('\n')).join('\n');
    case 'taskList': return n.content.map((li) => '  '.repeat(d) + `- [${li.attrs.checked ? 'x' : ' '}] ` + (li.content || []).map((c) => md(c, d + 1)).join('\n')).join('\n');
    case 'blockquote': return ichi(n).split('\n').map((l) => '> ' + l).join('\n');
    case 'callout': return '> ' + (n.attrs.emoji || '💡') + ' ' + (n.content || []).map((c) => md(c)).join('\n> ');
    case 'codeBlock': return '```' + (n.attrs.language || '') + '\n' + matn(n) + '\n```';
    case 'horizontalRule': return '---';
    case 'image': return `![${n.attrs.alt || ''}](${n.attrs.src})`;
    case 'table': return n.content.map((r, i) => '| ' + r.content.map((c) => (c.content || []).map((p) => matn(p)).join(' ')).join(' | ') + ' |' + (i === 0 ? '\n|' + r.content.map(() => ' --- |').join('') : '')).join('\n');
    default: return ichi(n);
  }
}
const yuklab = (nom, matn) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([matn], { type: 'text/markdown' })); a.download = nom.replace(/[^\p{L}\d\s_-]/gu, '').trim().slice(0, 60) + '.md'; a.click(); };

const IKONLAR = ['📄', '📝', '📌', '💡', '🎬', '🎯', '📚', '🗂', '✅', '📊', '🧠', '🚀', '💰', '🎓', '🏠', '❤️', '🌱', '🔎', '📅', '⭐', '🎨', '🛠', '📣', '🧾'];

export function Sahifalar({ id }) {
  return id ? <Sahifa id={id} /> : <Royxat />;
}

function Royxat() {
  const st = useStore();
  const [s, setS] = useState('');
  const [imp, setImp] = useState(false);
  const [savat, setSavat] = useState(null);
  useEffect(() => { sahifalarYukla().catch(xato); }, []);
  const yangi = async (x = {}) => { try { const r = await api('sahifaSaqla', { x: { nom: 'Nomsiz', ikon: '📄', ...x } }); await sahifalarYukla(); ot('sahifa/' + r.id); } catch (e) { xato(e); } };
  const l = st.sahifalar.filter((p) => !s || p.nom.toLowerCase().includes(s.toLowerCase()));
  const yol = (p) => { const a = []; let o = st.sahifalar.find((x) => x.id === p.ota_id); while (o && a.length < 4) { a.unshift(o.nom); o = st.sahifalar.find((x) => x.id === o.ota_id); } return a.join(' / '); };
  const SHABLON = [
    ['🎬 Video ssenariy', { nom: 'Yangi ssenariy', ikon: '🎬', kontent: { type: 'doc', content: [['G‘oya va nega ishlaydi'], ['Hook (0–2 s)'], ['Ssenariy (satrlar)'], ['Kadrlar va kamera'], ['Caption va CTA']].flatMap(([h]) => [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: h }] }, { type: 'paragraph' }]) } }],
    ['📅 Haftalik reja', { nom: 'Hafta rejasi', ikon: '📅', kontent: { type: 'doc', content: ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'].flatMap((k) => [{ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: k }] }, { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] }]) } }],
    ['🧠 Uchrashuv qaydi', { nom: 'Uchrashuv', ikon: '🧠', kontent: { type: 'doc', content: [['Ishtirokchilar'], ['Muhokama'], ['Qarorlar'], ['Keyingi qadamlar']].flatMap(([h]) => [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: h }] }, h === 'Keyingi qadamlar' ? { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] } : { type: 'paragraph' }]) } }],
    ['📚 Konspekt', { nom: 'Konspekt', ikon: '📚', kontent: { type: 'doc', content: [['Mavzu'], ['Asosiy fikrlar'], ['Misollar'], ['Savollar']].flatMap(([h]) => [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: h }] }, { type: 'paragraph' }]) } }],
  ];
  return (
    <div class="page">
      <div class="ph"><div><h1>Sahifalar</h1><div class="sub">Notion kabi hujjatlar: ssenariylar, rejalar, konspektlar, research. Ichma-ich joylashadi.</div></div>
        <div class="row wrap"><button class="btn" onClick={() => setImp(true)}><Ic n="download" s={16} />Notion’dan import</button><Menu items={[{ t: 'Kontent bazasi (doska)', ic: 'film', f: () => yangi({ nom: 'Kontent bazasi', ikon: '🗂', baza: BAZA_SHABLON.kontent }) }, { t: 'Oddiy baza (jadval)', ic: 'list', f: () => yangi({ nom: 'Yangi baza', ikon: '📊', baza: BAZA_SHABLON.oddiy }) }]}><button class="btn"><Ic n="list" s={16} />Yangi baza</button></Menu><button class="btn pri" onClick={() => yangi()}><Ic n="plus" s={16} />Yangi sahifa</button></div></div>
      <div class="chips" style="margin-bottom:16px">{SHABLON.map(([n, x]) => <button class="chip" onClick={() => yangi(x)}>{n}</button>)}</div>
      <div class="card p">
        <div class="row" style="margin-bottom:8px"><Ic n="search" s={16} c="var(--mut)" /><input class="grow" style="border:0;outline:none;background:transparent" placeholder="Sahifa nomi bo‘yicha…" value={s} onInput={(e) => setS(e.target.value)} /><button class="btn sm ghost" onClick={async () => setSavat((await api('savat')).sahifalar)}><Ic n="trash" s={14} />Savat</button></div>
        {!l.length ? <Empty>{s ? 'Topilmadi' : 'Hali sahifa yo‘q — yuqoridagi shablonlardan boshlang.'}</Empty> : <div class="list">{[...l].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map((p) => (
          <a class="li" href={'#/sahifa/' + p.id} style="color:inherit"><span style="width:22px;text-align:center;font-size:17px">{p.ikon || '📄'}</span><span class="grow col" style="min-width:0"><span class="ell">{p.nom}{p.baza && <span class="pill" style="margin-left:6px">baza</span>}</span>{p.ota_id && <span class="tiny mut ell">{yol(p)}</span>}</span>{p.sevimli && <Ic n="star2" s={14} c="var(--clay)" />}<span class="tiny mut">{nisbiy(p.updated_at)}</span></a>))}</div>}
      </div>
      {imp && <NotionImport yop={() => setImp(false)} />}
      {savat && <Modal title="Savat" onClose={() => setSavat(null)}>{!savat.length ? <div class="mut">Savat bo‘sh.</div> : <div class="list">{savat.map((p) => <div class="li"><span>{p.ikon || '📄'}</span><span class="grow ell">{p.nom}</span><button class="btn sm" onClick={async () => { await api('sahifaQaytar', { id: p.id }); setSavat(savat.filter((x) => x.id !== p.id)); sahifalarYukla(); toast('Qaytarildi'); }}>Qaytarish</button></div>)}</div>}</Modal>}
    </div>
  );
}

function NotionImport({ yop, ota }) {
  const [q, setQ] = useState('');
  const [l, setL] = useState(null);
  const [band, setBand] = useState('');
  const izla = async () => { setL(null); try { setL((await api('notionQidir', { q })).items); } catch (e) { xato(e); setL([]); } };
  useEffect(() => { izla(); }, []);
  const ol = async (id) => { setBand(id); try { const r = await api('notionImport', { id, ota_id: ota || null }); toast(r.yangilandi ? 'Yangilandi' : 'Import qilindi'); await sahifalarYukla(); yop(); ot('sahifa/' + r.id); } catch (e) { xato(e); } setBand(''); };
  return (
    <Modal title="Notion’dan import" onClose={yop} lg>
      <p class="mut small" style="margin:0">Sahifa matni, sarlavhalar, ro‘yxatlar, vazifalar, kod va rasmlar ko‘chiriladi. Asl Notion sahifasi o‘zgarmaydi. Qayta import qilsangiz — yangilanadi.</p>
      <form class="row" onSubmit={(e) => { e.preventDefault(); /notion\.(so|site|com)\//.test(q) || /^[0-9a-f-]{32,36}$/i.test(q.trim()) ? ol(q.trim()) : izla(); }}>
        <input class="inp" placeholder="Qidirish yoki Notion havolasini qo‘ying" value={q} onInput={(e) => setQ(e.target.value)} /><button class="btn pri">Izlash</button></form>
      {l === null ? <Skel h={200} /> : !l.length ? <div class="mut">Topilmadi.</div> : <div class="list">{l.map((p) => <div class="li"><span>{p.ikon || '📄'}</span><span class="grow ell">{p.nom}</span><span class="tiny mut">{nisbiy(p.vaqt)}</span><button class="btn sm" disabled={!!band} onClick={() => ol(p.id)}>{band === p.id ? <span class="spin" /> : 'Import'}</button></div>)}</div>}
    </Modal>
  );
}

function Sahifa({ id }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [M, setM] = useState(null);
  const [holat, setHolat] = useState('');
  const [ikonOch, setIkonOch] = useState(false);
  const [kochir, setKochir] = useState(false);
  const [imp, setImp] = useState(false);
  const st = useStore();
  const kut = useRef(null);
  const nomRef = useRef();
  const yukla = async () => { try { setErr(null); setD(await api('sahifa', { id })); } catch (e) { setErr(e.message); } };
  useEffect(() => { yukla(); import('./editor.jsx').then((m) => setM(() => m.Muharrir)).catch(xato); return () => { if (kut.current) { clearTimeout(kut.current.t); kut.current.f(); } }; }, [id]);
  useEffect(() => { const t = nomRef.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }, [d]);
  const saqla = async (x, yangilaDaraxt) => {
    setHolat('Saqlanmoqda…');
    try { await api('sahifaSaqla', { id, x }); setHolat('Saqlandi'); if (yangilaDaraxt) sahifalarYukla(); } catch (e) { setHolat('Saqlanmadi'); xato(e); }
  };
  const kontentOzgardi = (doc) => {
    setHolat('…');
    if (kut.current) clearTimeout(kut.current.t);
    const f = () => { kut.current = null; saqla({ kontent: doc }); };
    kut.current = { t: setTimeout(f, 900), f };
  };
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="doc col gap12"><Skel h={50} w="50%" /><Skel h={300} /></div>;
  const p = d.sahifa;
  const ichki = async () => { const r = await api('sahifaSaqla', { x: { nom: 'Nomsiz', ikon: '📄', ota_id: id } }); await sahifalarYukla(); ot('sahifa/' + r.id); };
  const ai = (matn) => { sessionStorage.setItem('sos-chat-pre', `«${p.nom}» sahifasidan parcha:\n\n${matn}\n\nShuni yaxshila / davom ettir:`); ot('chat'); };
  return (
    <div>
      <div class="between" style="padding:10px 18px;position:sticky;top:0;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);z-index:5">
        <div class="crumbs"><a href="#/sahifalar">Sahifalar</a>{d.yol.map((y) => <><span>/</span><a href={'#/sahifa/' + y.id}>{y.ikon} {y.nom}</a></>)}</div>
        <div class="row"><span class="saved">{holat}</span>
          <button class="ib" title={p.sevimli ? 'Sevimlilardan olish' : 'Sevimli'} onClick={async () => { p.sevimli = !p.sevimli; setD({ ...d }); await saqla({ sevimli: p.sevimli }, true); }}><Ic n={p.sevimli ? 'star2' : 'star'} s={17} c={p.sevimli ? 'var(--clay)' : undefined} /></button>
          <Menu items={[
            { t: 'Ichki sahifa qo‘shish', ic: 'plus', f: ichki },
            { t: 'Muqova qo‘shish', ic: 'image', f: () => { p.muqova = MUQOVALAR[0]; setD({ ...d }); saqla({ muqova: p.muqova }); } },
            { t: 'Nusxa olish', ic: 'copy', f: async () => { const r = await api('sahifaNusxa', { id }); await sahifalarYukla(); toast('Nusxa yaratildi'); ot('sahifa/' + r.id); } },
            !p.baza && { t: 'Markdown qilib yuklab olish', ic: 'download', f: () => yuklab(p.nom, `# ${p.nom}\n\n` + md(p.kontent)) },
            { t: 'Boshqa joyga ko‘chirish', ic: 'folder', f: () => setKochir(true) },
            { t: 'Notion’dan ichiga import', ic: 'download', f: () => setImp(true) },
            { t: 'Chatda AI bilan ishlash', ic: 'chat', f: () => { sessionStorage.setItem('sos-chat-pre', `«${p.nom}» sahifasini o‘qi (ID ${p.id}) va qisqa xulosa ber, keyin nimani yaxshilash mumkinligini ayt.`); ot('chat'); } },
            { t: 'O‘chirish (savatga)', ic: 'trash', danger: true, f: async () => { await api('sahifaOchir', { id }); await sahifalarYukla(); toast('Savatga o‘tkazildi'); ot(p.ota_id ? 'sahifa/' + p.ota_id : 'sahifalar'); } },
          ]}><button class="ib"><Ic n="dots" /></button></Menu></div>
      </div>
 <div class={"doc" + (p.baza ? " docw" : "")}>
        {p.muqova && <div class="muqova" style={p.muqova.startsWith('linear') ? `background:${p.muqova}` : `background-image:url('${p.muqova}')`}><div class="row">{MUQOVALAR.map((g) => <button style={`width:22px;height:22px;border-radius:6px;background:${g};border:1.5px solid #fff`} onClick={() => { p.muqova = g; setD({ ...d }); saqla({ muqova: g }); }} />)}<button class="btn sm" onClick={() => { p.muqova = null; setD({ ...d }); saqla({ muqova: null }); }}>Olib tashlash</button></div></div>}
        <div class="ikon" onClick={() => setIkonOch(!ikonOch)} title="Belgini almashtirish">{p.ikon || '📄'}</div>
        {ikonOch && <div class="card p chips" style="margin-bottom:12px">{IKONLAR.map((i) => <button class="chip" style="font-size:18px;padding:3px 8px" onClick={() => { p.ikon = i; setIkonOch(false); setD({ ...d }); saqla({ ikon: i }, true); }}>{i}</button>)}</div>}
        <textarea ref={nomRef} class="title" rows={1} placeholder="Nomsiz" value={p.nom === 'Nomsiz' ? '' : p.nom}
          onInput={(e) => { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); document.querySelector('.ProseMirror')?.focus(); } }}
          onBlur={(e) => { const v = e.target.value.trim() || 'Nomsiz'; if (v !== p.nom) { p.nom = v; saqla({ nom: v }, true); } }} />
        {d.kontent.length > 0 && <div class="row wrap gap4" style="margin:8px 0 4px">{d.kontent.map((k) => <a class="pill clay" href={'#/kontent/' + k.id}>📅 {k.nom} · {k.holat}</a>)}</div>}
        {p.baza ? <Baza sahifa={p} baza={p.baza} saqla={(b) => { p.baza = b; return saqla({ baza: b }); }} />
          : <div style="margin-top:16px">{M ? <M doc={p.kontent} onChange={(doc) => { p.kontent = doc; kontentOzgardi(doc); }} onAi={ai} sahifaId={id} /> : <Skel h={200} />}</div>}
        {!p.baza && <div class="tiny mut" style="margin-top:18px">{(String(p.matn || '').trim().split(/\s+/).filter(Boolean).length)} so‘z</div>}
        <div class="subpages">
          {d.bolalar.map((b) => <a class="li" href={'#/sahifa/' + b.id} style="color:inherit;padding:6px 4px"><span>{b.ikon || '📄'}</span><span style="text-decoration:underline;text-decoration-color:var(--line2);text-underline-offset:3px">{b.nom}</span></a>)}
          <button class="li mut small" style="padding:6px 4px" onClick={ichki}><Ic n="plus" s={15} />Ichki sahifa</button>
        </div>
      </div>
      {kochir && <Modal title="Qayerga ko‘chiramiz?" onClose={() => setKochir(false)}>
        <div class="list">
          <button class="li" onClick={async () => { await saqla({ ota_id: null }, true); setKochir(false); yukla(); }}><Ic n="page" s={16} />Eng yuqori daraja</button>
          {st.sahifalar.filter((x) => x.id !== id).map((x) => <button class="li" onClick={async () => { await saqla({ ota_id: x.id }, true); setKochir(false); yukla(); }}><span>{x.ikon || '📄'}</span><span class="ell">{x.nom}</span></button>)}
        </div>
      </Modal>}
      {imp && <NotionImport yop={() => setImp(false)} ota={id} />}
    </div>
  );
}
