// Laboratoriya (Sinov maydoni) va loyiha «Uslublar» bo'limi: 5 tur — ovoz, vizual, matn, ssenariy, montaj.
// Uslublar kutubxonasi umumiy: sinovdan o'tgan uslub istalgan loyihaga biriktiriladi (har turdan 1–2 ta, montaj texnikalari — 6 tagacha).
import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, nisbiy } from './lib.js';
import { Ic, Skel, Empty, useStore, md } from './ui.jsx';

export const LAB_TUR = { ovoz: ['Ovoz', 'mic'], vizual: ['Vizual', 'image'], matn: ['Matn', 'text'], ssenariy: ['Ssenariy', 'page'], montaj: ['Montaj', 'film'] };
const TURLAR = ['ovoz', 'vizual', 'matn', 'ssenariy', 'montaj'];
const MAX = { ovoz: 2, vizual: 2, matn: 2, ssenariy: 2, montaj: 6 };
// Sinov maydonidagi bo'lim nomi (montaj tahrirlagichi bilan to'qnashmasin)
export const labTab = (t) => (t === 'montaj' ? 'montajlab' : t);
// Videoda sinaladigan uslub: vizual, montaj yoki montaj retseptli matn texnikasi (masalan, text behind subject)
const videoUslub = (u) => u.tur === 'vizual' || u.tur === 'montaj' || /media-kit\/montaj\//.test(String(u.parametr?.kod || ''));
const videoli = (u) => videoUslub(u) || (u.namunalar || []).some((n) => n.tur === 'video');
const HOLAT = { taklif: ['Taklif', 'clay'], sinov: ['Sinovda', 'blue'], tayyor: ['Tayyor', 'ok'] };
const TAVSIF = {
  ovoz: 'Ovoz uslubi — dvigatel, gapirish ohangi, tezlik, pauzalar va miks. Bir xil matnni turli dvigatellarda eshiting, har namunaga izoh va baho qoldiring.',
  vizual: 'Vizual uslub — kadr qanday chiziladi: texnika, shrift, ranglar, harakat. Namunalar 8–10 soniyali video yoki kadr.',
  matn: 'Matn uslubi — ekrandagi yozuv, subtitr, post matni. Mavzu berib tez sinang (Gemini) yoki Opus’ga yozdiring.',
  ssenariy: 'Ssenariy uslubi — hikoya tuzilmasi, hook, zarbalar, yakun. Bir mavzuni turli uslubda yozdirib solishtiring.',
  montaj: 'Montaj texnikasi — kamera harakati, o‘tish, effekt (speed ramp, crash zoom, match cut, parallaks…). Har biri tayyor retsept (bilim/media-kit/montaj); loyihaga 6 tagacha qo‘shiladi, agent har videoda mavzuga mos 1–3 tasini ishlatadi.',
};
const NAMUNA_MATN = {
  ovoz: 'Sariq chiroq yondi… Siz esa chorrahaga yetib qoldingiz. Xo‘sh — to‘xtaysizmi, o‘tib ketasizmi? Ko‘pchilik aynan shu yerda xato qiladi.',
  vizual: 'Sariq chiroq yondi… Siz esa chorrahaga yetib qoldingiz. Xo‘sh — to‘xtaysizmi, o‘tib ketasizmi?',
  matn: 'Sariq chiroqda nima qilish kerak',
  ssenariy: 'Sariq chiroqda to‘xtash kerakmi yoki o‘tish mumkinmi',
  montaj: 'Sariq chiroq yondi… Siz esa chorrahaga yetib qoldingiz. Xo‘sh — to‘xtaysizmi, o‘tib ketasizmi?',
};
const parQator = (p) => Object.entries(p || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : v}`).join('\n');
const qatorPar = (s) => Object.fromEntries(String(s || '').split('\n').map((l) => l.split(/:(.*)/s)).filter((x) => x[0]?.trim() && x[1]?.trim()).map(([k, v]) => [k.trim(), v.trim()]));
const blob64 = (bl) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(bl); });

function Yulduz({ v, set, s = 15 }) {
  return <span class="row" style="gap:1px">{[1, 2, 3, 4, 5].map((i) => (
    <button class="ib" style="padding:1px;min-width:0" title={`${i}/5`} onClick={(e) => { e.stopPropagation(); set(v === i ? 0 : i); }}>
      <span style={`font-size:${s}px;line-height:1;color:${i <= (v || 0) ? 'var(--clay)' : 'var(--line2)'}`}>★</span>
    </button>))}</span>;
}

// ---------- Bitta namuna (audio / video / rasm / matn) + egasining izohi ----------
function Namuna({ u, n, yangila, tahrir = true }) {
  const [iz, setIz] = useState(n.izoh || '');
  const [och, setOch] = useState(false);
  const saqla = (x) => api('uslubNamunaIzoh', { id: u.id, nid: n.id, ...x }).then(yangila).catch(xato);
  return (
    <div class="lab-nm">
      <div class="between wrap" style="gap:6px">
        <span class="tiny mut ell" style="max-width:70%">{n.dvigatel || (n.tur === 'matn' ? 'Matn' : 'Namuna')}{n.sana ? ` · ${nisbiy(n.sana)}` : ''}</span>
        <div class="row" style="gap:4px">{tahrir && <Yulduz v={n.baho} set={(baho) => saqla({ baho })} s={13} />}
          {tahrir && <button class="ib" title="Namunani o‘chirish" onClick={() => confirm('Namuna o‘chirilsinmi?') && saqla({ ochir: true })}><Ic n="x" s={13} /></button>}</div>
      </div>
      {n.tur === 'audio' && n.url && <audio controls preload="none" src={n.url} style="width:100%" />}
      {n.tur === 'video' && n.url && <video controls playsinline preload="none" poster={n.poster || undefined} src={n.url} class="lab-vid" />}
      {n.tur === 'rasm' && n.url && <a href={n.url} target="_blank" rel="noopener"><img src={n.url} class="lab-img" loading="lazy" /></a>}
      {n.tur === 'matn' && n.matn && <div class={'lab-matn' + (och ? ' och' : '')} onClick={() => setOch(true)} dangerouslySetInnerHTML={{ __html: md(n.matn) }} />}
      {n.izoh_agent && <div class="tiny mut">🤖 {n.izoh_agent}</div>}
      {tahrir && <div class="row" style="gap:6px"><input class="inp" style="min-height:30px;font-size:13px" placeholder="Sizning izohingiz: nima yoqdi, nima sun’iy…" value={iz} onInput={(e) => setIz(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saqla({ izoh: iz })} />
        {iz !== (n.izoh || '') && <button class="btn sm" onClick={() => saqla({ izoh: iz })}>Saqlash</button>}</div>}
      {!tahrir && n.izoh && <div class="tiny">💬 {n.izoh}</div>}
    </div>
  );
}

// ---------- Uslub kartasi ----------
export function UslubKarta({ u, yangila, rejim = 'lab', bid = null, ochiq = false }) {
  const st = useStore();
  const [och, setOch] = useState(ochiq);
  const [tah, setTah] = useState(null);
  const [sin, setSin] = useState(false);
  const loyihalar = st.brendlar.filter((x) => !x.toifasiz);
  const nm = u.namunalar || [];
  const saqla = (x) => api('uslubSaqla', { id: u.id, x }).then(() => { setTah(null); yangila(); toast('Saqlandi'); }).catch(xato);
  const biriktir = (b, olib = false) => api('uslubBiriktir', { brend_id: b, uslub_id: u.id, olib }).then((r) => { if (r.xato) return toast(r.xato); toast(olib ? 'Loyihadan olindi' : `«${u.nom}» loyihaga qo‘shildi`); yangila(); }).catch(xato);
  const nusxa = async () => {
    try {
      const y = await api('uslubSaqla', { x: { tur: u.tur, nom: `${u.nom} · ${(loyihalar.find((l) => l.id === bid) || {}).nom || 'nusxa'}`, tavsif: u.tavsif, parametr: u.parametr, manba: `#${u.id} nusxasi` } });
      await api('uslubBiriktir', { brend_id: bid, uslub_id: u.id, olib: true });
      const r = await api('uslubBiriktir', { brend_id: bid, uslub_id: y.id });
      if (r.xato) return toast(r.xato);
      toast('Shu loyiha uchun alohida nusxa yaratildi — endi bemalol o‘zgartiring'); yangila();
    } catch (e) { xato(e); }
  };
  const [h, hr] = HOLAT[u.holat] || ['', ''];
  return (
    <section class={'card lab-u' + (och ? ' och' : '')}>
      <div class="lab-uh" onClick={() => setOch(!och)}>
        <div class="col" style="gap:3px;min-width:0">
          <div class="row wrap" style="gap:6px"><b>{u.nom}</b>{h && <span class={'pill ' + hr}>{h}</span>}<span class="tiny mut">{nm.length} namuna</span></div>
          {!och && u.tavsif && <span class="small mut ell2">{u.tavsif}</span>}
        </div>
        <div class="row" style="gap:6px">{rejim === 'lab' && <Yulduz v={u.baho} set={(baho) => saqla({ baho })} />}<Ic n={och ? 'up' : 'down'} s={15} /></div>
      </div>
      {och && <div class="col gap12" style="padding:0 16px 16px">
        {tah ? <UslubForma u={u} x={tah} set={setTah} saqla={() => saqla({ nom: tah.nom, tavsif: tah.tavsif, parametr: qatorPar(tah.par), izoh: tah.izoh })} bekor={() => setTah(null)} umumiy={rejim === 'loyiha'} /> : <>
          {u.tavsif && <div class="small" style="line-height:1.55">{u.tavsif}</div>}
          {Object.keys(u.parametr || {}).length > 0 && <div class="chips">{Object.entries(u.parametr).map(([k, v]) => <span class="pill"><b>{k}</b>&nbsp;{Array.isArray(v) ? v.join(' · ') : typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>)}</div>}
          {u.izoh && <div class="small"><span class="mut">Sizning izohingiz:</span> {u.izoh}</div>}
        </>}
        {nm.length > 0 && <div class={'lab-nml' + (videoli(u) ? ' v' : '')}>{nm.slice().reverse().map((n) => <Namuna u={u} n={n} yangila={yangila} key={n.id} />)}</div>}
        {!nm.length && <div class="tiny mut">Hali namuna yo‘q — pastdan yasating.</div>}
        {sin && <Sinov u={u} yangila={yangila} yop={() => setSin(false)} />}
        {!tah && <div class="row wrap" style="gap:6px">
          {!sin && <button class="btn sm clay" onClick={() => setSin(true)}><Ic n="spark" s={14} />Namuna yasash</button>}
          <button class="btn sm ghost" onClick={() => setTah({ nom: u.nom, tavsif: u.tavsif || '', par: parQator(u.parametr), izoh: u.izoh || '' })}><Ic n="pen" s={14} />{rejim === 'loyiha' ? 'Takomillashtirish' : 'Tahrirlash'}</button>
          {rejim === 'lab' && loyihalar.length > 0 && <select class="inp" style="width:auto;min-height:30px;font-size:13px" onChange={(e) => { if (e.target.value) biriktir(Number(e.target.value)); e.target.value = ''; }}>
            <option value="">Loyihaga qo‘shish…</option>{loyihalar.map((l) => <option value={l.id}>{l.nom}</option>)}
          </select>}
          {rejim === 'loyiha' && bid && <button class="btn sm ghost" title="Boshqa loyihalarga ta’sir qilmasin" onClick={nusxa}><Ic n="copy" s={14} />Shu loyiha uchun nusxa</button>}
          {rejim === 'loyiha' && bid && <button class="btn sm ghost" onClick={() => biriktir(bid, true)}><Ic n="x" s={14} />Olib tashlash</button>}
          {rejim === 'lab' && <button class="btn sm ghost" onClick={() => confirm(`«${u.nom}» arxivga olinsinmi? (Loyihalardan ham olinadi)`) && api('uslubArxiv', { id: u.id }).then(yangila).catch(xato)}><Ic n="trash" s={14} />Arxiv</button>}
        </div>}
      </div>}
    </section>
  );
}

function UslubForma({ u, x, set, saqla, bekor, umumiy }) {
  const f = (k) => (e) => set({ ...x, [k]: e.target.value });
  return (
    <div class="col gap8">
      {umumiy && <div class="tiny warn-t">Bu uslub kutubxonada umumiy — o‘zgarish uni ishlatadigan barcha loyihalarga o‘tadi. Faqat shu loyiha uchun bo‘lsa — «Shu loyiha uchun nusxa».</div>}
      <label class="field"><span>Nomi</span><input class="inp" value={x.nom} onInput={f('nom')} /></label>
      <label class="field"><span>Tavsif — agent shunga qarab ishlaydi</span><textarea class="inp" rows={4} value={x.tavsif} onInput={f('tavsif')} /></label>
      <label class="field"><span>Parametrlar (har qatorda «kalit: qiymat»)</span><textarea class="inp mono" rows={4} value={x.par} onInput={f('par')} placeholder={u.tur === 'ovoz' ? 'dvigatel: navoiy\ntezlik: 0.97–1.03\npauza: 0.2–0.65 s' : 'shrift: Unbounded 900\nranglar: #111, #ffb000'} /></label>
      <label class="field"><span>Sizning izohingiz (agentga ham boradi)</span><textarea class="inp" rows={2} value={x.izoh} onInput={f('izoh')} placeholder="Masalan: musiqa yana pastroq, pauzalar uzunroq" /></label>
      <div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm ghost" onClick={bekor}>Bekor</button><button class="btn sm clay" onClick={saqla}>Saqlash</button></div>
    </div>
  );
}

// ---------- Namuna yasash paneli (turga qarab) ----------
function Sinov({ u, yangila, yop }) {
  const [matn, setMatn] = useState(NAMUNA_MATN[u.tur]);
  const [izoh, setIzoh] = useState('');
  const [dv, setDv] = useState(null);
  const [tan, setTan] = useState(['navoiy', 'chatterbox-uz', 'chatterbox-mtl-uz']);
  const [band, setBand] = useState('');
  useEffect(() => { if (u.tur === 'ovoz') api('labDvigatellar').then((r) => setDv(r.items)).catch(() => setDv([])); }, []);
  const agent = async () => {
    if (!matn.trim()) return toast('Matn yozing');
    setBand('agent');
    try { const r = await api('labBuyurtma', { uslub_id: u.id, tur: u.tur, matn, dvigatellar: u.tur === 'ovoz' ? tan : undefined, izoh }); if (r.xato) toast(r.xato); else { toast(`Agentga yuborildi (#${r.agent_id}). ${r.matn}`); yangila(); yop(); } } catch (e) { xato(e); }
    setBand('');
  };
  const gemini = async () => {
    if (!matn.trim()) return toast('Mavzu yozing');
    setBand('gemini');
    try { const r = await api('labMatn', { uslub_id: u.id, mavzu: matn, soni: 2, izoh }); if (r.xato) toast(r.xato); else { toast('2 ta variant qo‘shildi'); yangila(); yop(); } } catch (e) { xato(e); }
    setBand('');
  };
  const vid = videoUslub(u);
  const tez = (u.tur === 'matn' || u.tur === 'ssenariy') && !vid;
  return (
    <div class="lab-sin col gap8">
      <label class="field"><span>{tez ? 'Mavzu' : 'Matn (ovozlashtiriladi)'}</span><textarea class="inp" rows={tez ? 2 : 3} value={matn} onInput={(e) => setMatn(e.target.value)} /></label>
      {u.tur === 'ovoz' && <div class="field"><span>Dvigatellar — agent o‘rnatib sinaydi (bepul, ochiq)</span>
        {!dv ? <Skel h={40} /> : <div class="col" style="gap:4px">{dv.map((d) => (
          <label class="row lab-dv" style="gap:8px"><input type="checkbox" checked={tan.includes(d.id)} onChange={() => setTan(tan.includes(d.id) ? tan.filter((x) => x !== d.id) : [...tan, d.id])} />
            <span class="small"><b>{d.nom}</b> <span class="tiny mut">· {d.til} · {d.litsenziya} · {d.izoh}</span></span></label>))}</div>}
      </div>}
      <label class="field"><span>Istak (ixtiyoriy)</span><input class="inp" value={izoh} onInput={(e) => setIzoh(e.target.value)} placeholder={vid ? 'Masalan: sariqroq, sekinroq o‘tishlar' : 'Masalan: hazilroq, qisqaroq'} /></label>
      <div class="row wrap" style="gap:6px;justify-content:flex-end">
        <button class="btn sm ghost" onClick={yop}>Yopish</button>
        {tez && <button class="btn sm" disabled={!!band} onClick={gemini}>{band === 'gemini' ? <span class="spin" /> : <Ic n="zap" s={14} />}Tez sinash (Gemini)</button>}
        <button class="btn sm clay" disabled={!!band || (u.tur === 'ovoz' && !tan.length)} onClick={agent}>{band === 'agent' ? <span class="spin" /> : <Ic n="spark" s={14} />}{tez ? 'Opus bilan (agent)' : 'Agentda yasash'}</button>
      </div>
      <div class="tiny mut">{u.tur === 'ovoz' ? 'Har dvigatel alohida namuna bo‘lib shu kartaga qo‘shiladi (tabiiy B ishlovi bilan). 10–30 daqiqa.' : vid ? '1 kadr + 8–10 s video, ovozi «Tabiiy B». 20–40 daqiqa. Hech qayerga joylanmaydi.' : 'Gemini — 10–30 soniya, bepul. Opus — chuqurroq, 5–15 daqiqa.'}</div>
    </div>
  );
}

// ---------- 1–2 so'z bilan yangi uslub qidirish ----------
function Qidiruv({ tur, yangila }) {
  const [soz, setSoz] = useState('');
  const [band, setBand] = useState(false);
  const [r, setR] = useState(null);
  const [yangi, setYangi] = useState(null);
  const izla = async () => {
    if (soz.trim().length < 2) return toast('1–2 so‘z yozing');
    setBand(true); setR(null);
    try { const x = await api('uslubQidir', { soz, tur }); if (x.xato) toast(x.xato); else setR(x); } catch (e) { xato(e); }
    setBand(false);
  };
  const qosh = (n) => api('uslubSaqla', { x: { tur, nom: n.nom, tavsif: n.tavsif, parametr: { ...n.parametr, ...(n.qanday ? { qanday: n.qanday } : {}), ...(n.manba ? { manba: n.manba } : {}) }, holat: 'taklif', manba: `qidiruv: ${soz}` } })
    .then(() => { toast(`«${n.nom}» kutubxonaga qo‘shildi`); setR({ ...r, nomzodlar: r.nomzodlar.filter((x) => x !== n) }); yangila(); }).catch(xato);
  return (
    <section class="card p col gap8">
      <div class="row wrap" style="gap:8px">
        <input class="inp" style="flex:1;min-width:180px" placeholder={tur === 'montaj' ? 'Masalan: speed ramp, zoom o‘tish, rotoskop' : tur === 'vizual' ? 'Masalan: glitch, neon chiziq, gazeta kollaj' : tur === 'ovoz' ? 'Masalan: ASMR, radio diktor, podkast' : tur === 'matn' ? 'Masalan: minimal, savol-javob' : 'Masalan: teskari hikoya, POV'} value={soz} onInput={(e) => setSoz(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && izla()} />
        <button class="btn" disabled={band} onClick={izla}>{band ? <span class="spin" /> : <Ic n="search" s={15} />}Uslub qidirish</button>
        <button class="btn ghost" onClick={() => setYangi(yangi ? null : { nom: '', tavsif: '', par: '', izoh: '' })}><Ic n="plus" s={15} />O‘zim yozaman</button>
      </div>
      {band && <div class="tiny mut">Internetdan izlanmoqda va 3 ta uslubga aylantirilmoqda… (20–60 s)</div>}
      {yangi && <UslubForma u={{ tur }} x={yangi} set={setYangi} bekor={() => setYangi(null)} saqla={() => api('uslubSaqla', { x: { tur, nom: yangi.nom || 'Yangi uslub', tavsif: yangi.tavsif, parametr: qatorPar(yangi.par) } }).then(() => { setYangi(null); yangila(); toast('Qo‘shildi'); }).catch(xato)} />}
      {r && <div class="col gap8">
        {!r.nomzodlar.length && <div class="tiny mut">Mos uslub topilmadi — boshqa so‘z bilan urining.</div>}
        {r.nomzodlar.map((n) => (
          <div class="lab-nz">
            <div class="between wrap" style="gap:6px"><b>{n.nom}</b><button class="btn sm clay" onClick={() => qosh(n)}><Ic n="plus" s={14} />Kutubxonaga</button></div>
            <div class="small">{n.tavsif}</div>
            {Object.keys(n.parametr || {}).length > 0 && <div class="chips">{Object.entries(n.parametr).map(([k, v]) => <span class="pill"><b>{k}</b>&nbsp;{String(v)}</span>)}</div>}
            {n.qanday && <div class="tiny mut">Qanday yasaladi: {n.qanday}</div>}
            {n.manba && /^https?:/.test(n.manba) && <a class="tiny" href={n.manba} target="_blank" rel="noopener">Manba ↗</a>}
          </div>))}
      </div>}
    </section>
  );
}

// ---------- Laboratoriya sahifasi (Sinov maydonida, har tur alohida) ----------
export function Laboratoriya({ tur, children }) {
  const [l, setL] = useState(null);
  const [fil, setFil] = useState('hammasi');
  const yukla = () => api('uslublar', { tur }).then((r) => setL(r.items)).catch((e) => { xato(e); setL([]); });
  useEffect(() => { setL(null); yukla(); }, [tur]);
  const [nom, ic] = LAB_TUR[tur];
  const ko = (l || []).filter((u) => fil === 'hammasi' || u.holat === fil);
  return (
    <div class="page">
      <div class="small mut" style="margin-bottom:12px;max-width:760px">{TAVSIF[tur]} Yoqqan uslubni <b>«Loyihaga qo‘shish»</b> orqali istalgan loyihaga biriktiring — o‘sha loyihaning videolari shu uslubda yasaladi (har turdan 1–2 ta, montaj texnikalari — 6 tagacha).</div>
      <Qidiruv tur={tur} yangila={yukla} />
      {children}
      <div class="between wrap" style="gap:8px;margin:18px 0 10px">
        <h3 class="row" style="gap:8px;margin:0"><Ic n={ic} s={17} />{nom} uslublari {l && <span class="tiny mut">{l.length}</span>}</h3>
        <div class="row" style="gap:6px"><div class="chips">{[['hammasi', 'Hammasi'], ['taklif', 'Taklif'], ['sinov', 'Sinovda'], ['tayyor', 'Tayyor']].map(([k, n]) => <button class={'chip' + (fil === k ? ' on' : '')} onClick={() => setFil(k)}>{n}</button>)}</div>
          <button class="ib" title="Yangilash" onClick={yukla}><Ic n="refresh" s={16} /></button></div>
      </div>
      {!l ? <Skel h={120} /> : !ko.length ? <Empty>Bu bo‘limda uslub yo‘q — yuqorida qidiring yoki o‘zingiz yozing.</Empty>
        : <div class="col gap8">{ko.map((u) => <UslubKarta u={u} yangila={yukla} key={u.id + ':' + u.updated_at} ochiq={ko.length <= 2} />)}</div>}
    </div>
  );
}

// ---------- Loyiha ichidagi «Uslublar» bo'limi ----------
export function LoyihaUslublari({ b }) {
  const st = useStore();
  const [u, setU] = useState(null);
  const [kut, setKut] = useState([]);
  const yukla = () => Promise.all([api('loyihaUslublari', { brend_id: b.id }), api('uslublar')]).then(([a, k]) => { setU(a); setKut(k.items); }).catch((e) => { xato(e); setU({}); });
  useEffect(() => { setU(null); yukla(); }, [b.id]);
  const sinov = st.brendlar.find((x) => x.toifasiz);
  const qosh = (id) => api('uslubBiriktir', { brend_id: b.id, uslub_id: Number(id) }).then((r) => { if (r.xato) return toast(r.xato); toast('Qo‘shildi'); yukla(); }).catch(xato);
  if (!u) return <div class="page"><Skel h={160} /></div>;
  return (
    <div class="page">
      <div class="small mut" style="margin-bottom:14px;max-width:760px">Shu loyihaning videolari qaysi ovoz, vizual, matn, ssenariy uslubida va qaysi montaj texnikalari bilan yasalishi. Har turdan 1–2 ta (ikkitasi bo‘lsa — agent mavzuga mosini tanlaydi); montaj texnikalari 6 tagacha — har videoda mosi 1–3 tasi ishlatiladi. Bu yerdagi uslublar har ssenariy, kadr va video buyrug‘iga qo‘shiladi.{sinov && <> Yangi uslublarni <a href={`#/l/${sinov.id}/ovoz`}>Sinov maydoni → Laboratoriya</a>da sinang.</>}</div>
      {TURLAR.map((t) => {
        const [nom, ic] = LAB_TUR[t];
        const bor = u[t] || [];
        const boshqa = kut.filter((x) => x.tur === t && !bor.some((y) => y.id === x.id));
        return (
          <div style="margin-bottom:22px">
            <div class="between wrap" style="gap:8px;margin-bottom:8px">
              <h3 class="row" style="gap:8px;margin:0"><Ic n={ic} s={17} />{nom} <span class="tiny mut">{bor.length}/{MAX[t]}</span></h3>
              <div class="row" style="gap:6px">
                {bor.length < MAX[t] && boshqa.length > 0 && <select class="inp" style="width:auto;min-height:30px;font-size:13px" onChange={(e) => { if (e.target.value) qosh(e.target.value); e.target.value = ''; }}>
                  <option value="">Kutubxonadan qo‘shish…</option>{boshqa.map((x) => <option value={x.id}>{x.nom}{x.holat !== 'tayyor' ? ` (${(HOLAT[x.holat] || [''])[0].toLowerCase()})` : ''}</option>)}
                </select>}
                {sinov && <a class="btn sm ghost" href={`#/l/${sinov.id}/${labTab(t)}`}><Ic n="spark" s={14} />Laboratoriya</a>}
              </div>
            </div>
            {!bor.length ? <div class="card p small mut">{t === 'ovoz' ? 'Tanlanmagan — standart: «Tabiiy hikoyachi (B)».' : t === 'vizual' ? 'Tanlanmagan — videoda «Real yoki 2D?» so‘raladi, loyiha brendbuki bo‘yicha.' : t === 'montaj' ? 'Tanlanmagan — agent oddiy kesim va loyiha brendbuki bo‘yicha montaj qiladi.' : 'Tanlanmagan — agent loyiha profili va qoidalariga qarab yozadi.'}</div>
              : <div class="col gap8">{bor.map((x) => <UslubKarta u={x} yangila={yukla} rejim="loyiha" bid={b.id} key={x.id + ':' + x.updated_at} />)}</div>}
          </div>
        );
      })}
    </div>
  );
}

// Gemini ovoz namunasini (brauzerda yasalgan) ovoz uslubiga saqlash
export async function namunaSaqla(uslubId, blob, dvigatel, izoh_agent) {
  if (blob.size > 2.9 * 1024 * 1024) throw new Error('Namuna 3 MB dan katta');
  return api('uslubNamuna', { id: uslubId, x: { tur: 'audio', base64: await blob64(blob), mime: blob.type || 'audio/wav', dvigatel, izoh_agent } });
}
export const ovozUslublari = () => api('uslublar', { tur: 'ovoz' }).then((r) => r.items);
