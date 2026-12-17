// Loyiha bo'limi: har loyiha uchun alohida joy — Chat (faqat shu loyiha), Videolar, Tahlil, Reja, Xotira, Sozlamalar.
// Yo'l: #/l/<id>/<tab>/<ichki id> (chat → suhbat, videolar → video). Yangi loyiha qo'shilsa — menyuda o'zi paydo bo'ladi.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, ot, rang, brendlarYukla, nisbiy, set, store, bugun } from './lib.js';
import { Ic, Skel, Empty, useStore, md } from './ui.jsx';
import { Chat } from './chat.jsx';
import { Kalendar, JoylaVazifa } from './kalendar.jsx';
import { LoyihaStat, Fayllar } from './boshqa.jsx';
import { XotiraQism, Pasport, Turlar, Uslublar, Menejer, Rejalar } from './loyiha.jsx';
import { Laboratoriya, LoyihaUslublari, namunaSaqla, ovozUslublari } from './lab.jsx';
import { CHASTOTA_MATN } from './agent.jsx';

// Loyiha ichidagi bo'limlar (chap menyu shu ro'yxatdan chiziladi)
export const LOYIHA_NAV = [['bosh', 'Bosh sahifa', 'home'], ['chat', 'AI chat', 'chat'], ['videolar', 'Videolar', 'film'], ['kalendar', 'Kalendar va reja', 'cal'], ['uslublar', 'Uslublar', 'palette'], ['montaj', 'Montaj', 'cut'], ['tahlil', 'Tahlil', 'chart'], ['xotira', 'Xotira', 'brain'], ['fayllar', 'Fayllar', 'folder'], ['sozlamalar', 'Sozlamalar', 'gear']];
const SINOV_NAV = [['ovoz', 'Ovoz laboratoriyasi', 'mic'], ['vizual', 'Vizual laboratoriyasi', 'image'], ['matn', 'Matn laboratoriyasi', 'text'], ['ssenariy', 'Ssenariy laboratoriyasi', 'page'], ['montajlab', 'Montaj laboratoriyasi', 'film'], ['chat', 'AI chat', 'chat'], ['videolar', 'Sinov videolari', 'film'], ['montaj', 'Montaj', 'cut'], ['xotira', 'Xotira', 'brain'], ['fayllar', 'Fayllar', 'folder'], ['sozlamalar', 'Sozlamalar', 'gear']];
// Kam ishlatiladigan bo'limlar standart yashirin (egasi qarori, 2026-11-23); Sozlamalar → «Bo'limlar»dan qayta yoqiladi
export const YASHIRIN_STANDART = ['uslublar', 'montaj', 'xotira', 'fayllar'];
export const yashirin = (b) => (Array.isArray(b?.yashirin) ? b.yashirin : YASHIRIN_STANDART);
export const bolimNav = (b) => (b?.toifasiz ? SINOV_NAV : LOYIHA_NAV.filter(([k]) => !yashirin(b).includes(k)));
const GURUH = [['hammasi', 'Hammasi'], ['jarayonda', 'Jarayonda'], ['kutmoqda', 'Sizni kutmoqda'], ['tayyor', 'Tayyor'], ['rejada', 'Rejalashtirilgan'], ['joylangan', 'Joylangan'], ['xato', 'Xato']];
const GPILL = { jarayonda: ['Jarayonda', 'blue'], kutmoqda: ['Tanlovingiz kutilmoqda', 'clay'], tayyor: ['Tayyor', 'ok'], rejada: ['Rejalashtirilgan', 'blue'], joylangan: ['Joylangan', 'vio'], xato: ['Xato', 'bad'] };
// Zernio vaqti (UTC yoki zonasiz Toshkent vaqti) → «24-noy, 23:00»
const toshVaqt = (s) => { if (!s) return ''; const t = String(s); const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : `${t}+05:00`); if (isNaN(d)) return ''; const o = { timeZone: 'Asia/Tashkent' }; const oy = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'][Number(d.toLocaleString('en-US', { ...o, month: 'numeric' })) - 1]; return `${d.toLocaleString('en-US', { ...o, day: 'numeric' })}-${oy}, ${d.toLocaleString('en-GB', { ...o, hour: '2-digit', minute: '2-digit' })}`; };
// Pill matni: rejalashtirilgan bo'lsa — qachon chiqishi; chiqarilayotgan bo'lsa — shuni aytadi
const pillMatn = (x, gp) => (x.guruh !== 'rejada' ? gp[0] : ['publishing', 'processing'].includes(x.zernio?.holat) ? 'Chiqarilmoqda' : x.zernio?.vaqt ? `Rejalashtirilgan · ${toshVaqt(x.zernio.vaqt)}` : gp[0]);
const KUNLAR = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
const son = (n) => (n == null ? '—' : Number(n) >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Number(n) >= 1e4 ? Math.round(n / 1e3) + 'K' : Number(n).toLocaleString('ru-RU'));
const VZ = { real: '📷 Real', '2d': '🎨 2D' };
const PLAT = { instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok', telegram: 'Telegram' };

export function LoyihaBolim({ id, tab: tab0, sub, Montaj }) {
  const bid = Number(id);
  const st = useStore();
  const b = st.brendlar.find((x) => x.id === bid);
  const NAV = bolimNav(b);
  const tab = tab0 === 'reja' ? 'kalendar' : tab0 === 'joyla' || NAV.some(([t]) => t === tab0) ? tab0 : NAV[0][0];
  const [v, setV] = useState(null);
  const vYukla = () => api('loyihaVideolar', { brend_id: bid }).then((r) => { setV(r); set({ loyihaSon: { ...(store.loyihaSon || {}), [bid]: r.son } }); }).catch(() => setV({ items: [], son: {} }));
  useEffect(() => { setV(null); vYukla(); }, [bid]);
  useEffect(() => { if ((tab === 'videolar' && !sub) || tab === 'bosh') vYukla(); }, [tab, sub]);
  if (!b) return <div class="page">{st.brendlar.length ? <Empty>Loyiha topilmadi. <a href="#/chat">Bosh sahifa</a></Empty> : <Skel h={120} />}</div>;
  const nom = tab === 'joyla' ? 'Joylash' : (NAV.find(([t]) => t === tab) || [])[1];
  const s = v?.son || {};
  return (
    <div class="lb">
      {tab !== 'chat' && !(tab === 'montaj' && sub) && <div class="lb-top">
        <div class="between wrap" style="gap:8px">
          <div class="row" style="gap:8px;min-width:0"><span class="tiny mut ell">{b.nom}</span><span class="tiny mut">/</span><b class="lb-nom ell">{nom}</b></div>
          <div class="row wrap lb-son" style="gap:6px">
            {s.jarayonda > 0 && <a class="pill blue" href={`#/l/${bid}/videolar`}>{s.jarayonda} jarayonda</a>}
            {s.kutmoqda > 0 && <a class="pill clay" href={`#/l/${bid}/videolar`}>{s.kutmoqda} tanlov kutmoqda</a>}
            {s.tayyor > 0 && <a class="pill ok" href={`#/l/${bid}/videolar`}>{s.tayyor} tayyor</a>}
          </div>
        </div>
      </div>}
      <div class={'lb-body' + (tab === 'chat' || (tab === 'montaj' && sub) ? ' chatb' : '')}>
        {tab === 'bosh' && <Bosh b={b} v={v} />}
        {tab === 'ovoz' && <Laboratoriya tur="ovoz" key="lo"><OvozLab b={b} /></Laboratoriya>}
        {(tab === 'vizual' || tab === 'matn' || tab === 'ssenariy') && <Laboratoriya tur={tab} key={'l' + tab} />}
        {tab === 'montajlab' && <Laboratoriya tur="montaj" key="lmontaj" />}
        {tab === 'uslublar' && <LoyihaUslublari b={b} key={'u' + bid} />}
        {tab === 'chat' && <Chat id={sub} brend={bid} baza={`l/${bid}/chat`} key={'c' + bid} />}
        {tab === 'videolar' && (sub ? <VideoSahifa id={Number(sub)} b={b} key={sub} /> : <Videolar b={b} v={v} yangila={vYukla} />)}
        {tab === 'kalendar' && <><div class="page wide" style="padding-bottom:0"><Rejalar bid={bid} /></div><Kalendar brend={bid} ichki /></>}
        {tab === 'montaj' && Montaj && <Montaj id={sub} brend={bid} baza={`l/${bid}/montaj`} key={'m' + bid + (sub || '')} />}
        {tab === 'tahlil' && <LoyihaTahlil b={b} />}
        {tab === 'xotira' && <div class="page"><XotiraQism b={b} /></div>}
        {tab === 'fayllar' && <Fayllar brend={bid} key={'f' + bid} />}
        {tab === 'sozlamalar' && <SozlamaTab b={b} />}
        {tab === 'joyla' && <JoylaVazifa id={sub} key={sub} />}
      </div>
    </div>
  );
}

// ======================= BOSH SAHIFA (loyiha bo'yicha «bugun») =======================
// Bir qarashda: nima chiqadi va qachon, nima sizni kutyapti, nima yasalyapti.
const KHOLAT = { goya: ['G‘oya', ''], ssenariy: ['Ssenariy', 'blue'], ishlab_chiqarish: ['Yasalmoqda', 'blue'], tayyor: ['Tayyor', 'ok'], chiqdi: ['Chiqdi', 'vio'] };
function Bosh({ b, v }) {
  const [k, setK] = useState(null);
  useEffect(() => { api('kontentlar').then((r) => setK((r.items || []).filter((x) => x.brend_id === b.id))).catch(() => setK([])); }, [b.id]);
  const bu = bugun();
  const keyingi = (k || []).filter((x) => x.sana && x.sana >= bu && x.holat !== 'chiqdi').slice(0, 12);
  const sanasiz = (k || []).filter((x) => !x.sana && x.holat !== 'chiqdi').length;
  const kut = v ? v.items.filter((x) => x.guruh === 'kutmoqda' || x.guruh === 'tayyor') : null;
  const jar = v ? v.items.filter((x) => x.guruh === 'jarayonda') : null;
  const s = v?.son || {};
  return (
    <div class="page">
      {!b.toifasiz && <AvtoBanner b={b} />}
      <div class="grid4" style="margin-bottom:16px">{[['Jarayonda', s.jarayonda, 'videolar'], ['Sizni kutmoqda', (s.kutmoqda || 0) + (s.tayyor || 0), 'videolar'], ['Joylangan', s.joylangan, 'tahlil'], ['Rejada (oldinda)', k ? keyingi.length : null, 'kalendar']].map(([n, q, t]) => <a class="card p col" style="gap:2px;color:inherit" href={`#/l/${b.id}/${t}`}><span class="tiny mut">{n}</span><b style="font-size:22px">{q ?? '…'}</b></a>)}</div>
      <section class="card p20 col gap8">
        <div class="between"><h2>Keyingi chiqishlar</h2><a class="small" href={`#/l/${b.id}/kalendar`}>Kalendar →</a></div>
        {!k ? <Skel h={80} /> : !keyingi.length ? <div class="small mut">Oldinda rejalashtirilgan video yo‘q{sanasiz ? ` (${sanasiz} ta sanasiz g‘oya bor)` : ''}. <a href={`#/l/${b.id}/chat`}>AI chat</a>’da «1 oylik reja tuz» deb yozing.</div>
          : keyingi.map((x) => { const h = KHOLAT[x.holat] || [x.holat, '']; return (
            <a class="kunli" style="color:inherit" href={'#/kontent/' + x.id}><span class="kic" style="flex-direction:column;gap:0;width:46px"><b style="font-size:15px">{x.sana.slice(8, 10)}</b><span class="tiny mut">{x.sana.slice(5, 7)}-oy</span></span>
              <div class="grow col" style="min-width:0;gap:2px"><b class="small ell">{x.nom}</b><span class="tiny mut">{x.vaqt || '—'} · {(x.platformalar || []).join(', ')}{x.format ? ` · ${x.format === 'uzun' ? '16:9' : '9:16'}` : ''}</span></div>
              <span class={'pill ' + h[1]} style="flex:none">{h[0]}</span></a>); })}
      </section>
      <section class="card p20 col gap8" style="margin-top:16px">
        <div class="between"><h2>Sizni kutmoqda</h2><a class="small" href={`#/l/${b.id}/videolar`}>Videolar →</a></div>
        {!kut ? <Skel h={60} /> : !kut.length ? <div class="small mut">Hozir tanlov yoki tasdiq kutayotgan narsa yo‘q.</div> : kut.slice(0, 8).map((x) => (
          <a class="kunli" style="color:inherit" href={x.tur === 'video' ? `#/l/${b.id}/videolar/${x.id}` : x.suhbat ? `#/l/${b.id}/chat/${x.suhbat}` : `#/l/${b.id}/videolar`}>
            <span class="kic"><Ic n={x.tur === 'video' ? 'film' : 'pen'} s={15} /></span>
            <div class="grow col" style="min-width:0;gap:2px"><b class="small ell">{x.nom}</b><span class="tiny mut">{x.tur === 'video' ? 'Video tayyor — ko‘ring va joylang' : x.bosqich === 'kadr' ? 'Kadr namunasini tasdiqlang' : `${x.ssenariylar || ''} ssenariy variantidan birini tanlang`} · {nisbiy(x.sana)}</span></div>
            <span class={'pill ' + (x.tur === 'video' ? 'ok' : 'clay')} style="flex:none">{x.tur === 'video' ? 'Tayyor' : 'Tanlov'}</span></a>))}
      </section>
      {jar && jar.length > 0 && <section class="card p20 col gap8" style="margin-top:16px">
        <h2>Yasalmoqda</h2>
        {jar.map((x) => <div class="kunli"><span class="kic"><span class="spin" /></span><div class="grow col" style="min-width:0;gap:2px"><b class="small ell">{x.nom}</b><span class="tiny mut">{x.joriy ? String(x.joriy).replace(/^"|"$/g, '') : x.holat === 'navbatda' ? 'navbatda' : 'ishlanmoqda'} · {x.bosqich === 'video' ? 'video' : x.bosqich}</span></div></div>)}
      </section>}
    </div>
  );
}

// Chatga tayyor matn bilan o'tish (Qayta yasash, formatga o'tkazish…)
const chatgaYoz = (bid, matn) => { sessionStorage.setItem('sos-chat-pre', matn); ot(`l/${bid}/chat`); };

// ======================= VIDEOLAR =======================
function Videolar({ b, v, yangila }) {
  const [g, setG] = useState('hammasi');
  if (!v) return <div class="page wide"><Skel h={220} /></div>;
  const l = v.items.filter((x) => g === 'hammasi' || x.guruh === g);
  return (
    <div class="page wide">
      <div class="between wrap" style="gap:10px;margin-bottom:14px">
        <div class="seg hscroll">{GURUH.map(([k, n]) => <button class={g === k ? 'on' : ''} onClick={() => setG(k)}>{n}{k !== 'hammasi' && v.son[k] ? ` · ${v.son[k]}` : ''}</button>)}</div>
        <div class="row" style="gap:6px"><button class="ib" title="Yangilash" onClick={yangila}><Ic n="refresh" s={16} /></button><a class="btn sm clay" href={`#/l/${b.id}/chat`}><Ic n="plus" s={14} />Yangi video</a></div>
      </div>
      {v.post_xato && <div class="tiny mut" style="margin-bottom:8px">Zernio: {v.post_xato}</div>}
      {!l.length ? <Empty>{g === 'hammasi' ? <>Hali video yo‘q. <a href={`#/l/${b.id}/chat`}>Chatda</a> «yangi video» deb yozing yoki Reja’dan boshlang.</> : 'Bu guruhda video yo‘q.'}</Empty> : (
        <div class="vd-grid">{l.map((x) => <VideoKarta x={x} bid={b.id} />)}</div>
      )}
    </div>
  );
}

function VideoKarta({ x, bid }) {
  // Video tayyor bo'lsa — video sahifasi; ssenariy/kadr tanlovi yoki jarayon — chat (tanlov o'sha yerda)
  const h = x.tur === 'video' && x.guruh !== 'jarayonda' ? `#/l/${bid}/videolar/${x.id}` : x.suhbat ? `#/l/${bid}/chat/${x.suhbat}` : `#/l/${bid}/videolar/${x.id}`;
  const gp = GPILL[x.guruh];
  return (
    <a class="vd-k" href={h}>
      <div class={'vd-im' + (x.format === 'uzun' ? ' keng' : '')}>
        {x.muqova ? <img src={x.muqova} alt="" loading="lazy" />
          : x.kichik ? <video src={x.kichik + '#t=1'} preload="metadata" muted playsInline />
          : x.rasmlar.length ? <img src={x.rasmlar[0]} alt="" loading="lazy" />
          : <span class="vd-bosh"><Ic n={x.bosqich === 'ssenariy' ? 'pen' : x.guruh === 'xato' ? 'x' : 'film'} s={26} /><span class="tiny">{x.bosqich === 'ssenariy' ? (x.ssenariylar ? `${x.ssenariylar} ta ssenariy varianti` : 'Ssenariy') : x.bosqich === 'kadr' ? 'Kadr namunasi' : 'Video'}</span></span>}
        {x.guruh === 'jarayonda' && <span class="vd-jar"><span class="spin" />{x.joriy ? String(x.joriy).replace(/^"|"$/g, '').slice(0, 30) : x.holat === 'navbatda' ? 'navbatda' : 'ishlanmoqda'}</span>}
        {x.davomiylik && <span class="vd-dav">{Math.round(x.davomiylik)} s</span>}
      </div>
      <div class="col" style="gap:4px;padding:8px 2px 2px;min-width:0">
        <b class="small ell2">{x.nom}</b>
        <div class="row wrap" style="gap:4px">
          {gp && <span class={'pill ' + gp[1]}>{pillMatn(x, gp)}</span>}
          <span class="pill">{VZ[x.vizual]}</span>
          {x.format && <span class="pill">{x.format === 'uzun' ? '16:9' : '9:16'}</span>}
          {x.versiyalar?.length > 0 && <span class="pill" title={x.versiyalar.map((v) => `${v.nom}: ${v.holat}`).join('\n')}>+{x.versiyalar.length} versiya</span>}
        </div>
        {x.stat ? <span class="tiny mut">👁 {son(x.stat.korish)} · ❤ {son(x.stat.layk)} · 🔖 {son(x.stat.saqlash)} · ↗ {son(x.stat.ulashish)}</span> : <span class="tiny mut">{x.turi || x.uslub || ''}{x.turi || x.uslub ? ' · ' : ''}{nisbiy(x.sana)}</span>}
      </div>
    </a>
  );
}

function VideoSahifa({ id, b }) {
  const [d, setD] = useState(null);
  const [ssOch, setSsOch] = useState(false);
  const [yet, setYet] = useState([]);
  const [qBand, setQBand] = useState(false);
  const [sinovlar, setSinovlar] = useState([]);
  const [sOch, setSOch] = useState(false);
  const [sMatn, setSMatn] = useState('');
  const [sBand, setSBand] = useState(false);
  useEffect(() => { api('loyihaVideo', { id }).then(setD).catch((e) => { xato(e); setD({ xato: e.message }); }); }, [id]);
  const sinovYukla = () => api('sinovRoyxat', { brend_id: b.id, ota_id: id }).then((r) => setSinovlar(r.items || [])).catch(() => {});
  useEffect(() => { sinovYukla(); }, [id]);
  // Sinov rejimi: 2–3 hook varianti real tomoshabinda (Instagram), natija 72 soatdan keyin — bitta tasdiq butun sinov uchun
  const sinovBoshla = async () => {
    const hooklar = sMatn.split('\n').map((x) => x.trim()).filter(Boolean);
    if (hooklar.length === 1) { toast('Kamida 2 ta hook yozing yoki bo‘sh qoldiring'); return; }
    if (!confirm(`Video ${hooklar.length || 3} ta hook varianti bilan Instagram’ga sinov sifatida chiqadi (≥ 200 obunachi bo‘lsa Trial Reels, aks holda Reels bo‘limida, asosiy to‘rda emas). Oddiy joylash o‘rniga shu bo‘ladi. Natija 72 soatdan keyin Telegram’ga keladi. Boshlaymi?`)) return;
    setSBand(true);
    try { const r = await api('sinovBoshla', { brend_id: b.id, ota_id: d.id, hooklar }); if (r.xato) toast(r.xato); else { toast(`Sinov #${r.sinov_id} boshlandi — variantlar yasalmoqda`); setSOch(false); setSMatn(''); sinovYukla(); } } catch (e) { xato(e); }
    setSBand(false);
  };
  // Keyin ulangan akkaunt (masalan Instagram): video unda yo'q bo'lsa — bitta tugma bilan chiqarish
  useEffect(() => { setYet([]); if (d?.holat === 'joylandi') api('yetishmaganAkk', { id }).then((r) => setYet(r.items || [])).catch(() => {}); }, [d?.id, d?.holat]);
  const PNOM = { instagram: 'Instagram', youtube: 'YouTube', tiktok: 'TikTok', telegram: 'Telegram', facebook: 'Facebook' };
  const qoshJoyla = async () => {
    const nom = yet.map((x) => PNOM[x.platforma] || x.platforma).join(', ');
    if (!confirm(`Bu video ${nom}'da yo‘q (akkaunt keyinroq ulangan). Hozir ${nom}'ga ham chiqarilsinmi?`)) return;
    setQBand(true);
    try { const r = await api('qoshimchaJoyla', { id }); if (r.xato) toast(r.xato); else { toast(r.kerakmas ? 'Video hamma akkauntlarda bor' : `Joylandi → ${(r.akkauntlar || []).join(', ')}`); setYet([]); } } catch (e) { xato(e); }
    setQBand(false);
  };
  const orqaga = <a class="small row" style="gap:4px;margin-bottom:12px" href={`#/l/${b.id}/videolar`}><Ic n="back" s={14} />Videolar</a>;
  if (!d) return <div class="page">{orqaga}<Skel h={320} /></div>;
  if (d.xato) return <div class="page">{orqaga}<Empty>{d.xato}</Empty></div>;
  const gp = GPILL[d.guruh];
  const nusxa = (t) => navigator.clipboard?.writeText(t).then(() => toast('Nusxa olindi'));
  return (
    <div class="page">
      {orqaga}
      <div class="ph vph" style="margin-bottom:12px"><div style="min-width:0"><h1 style="font-size:24px;display:block">{d.nom}</h1>
        <div class="row wrap" style="gap:4px;margin-top:6px">{gp && <span class={'pill ' + gp[1]}>{pillMatn(d, gp)}</span>}<span class="pill">{d.vizual === 'real' ? '📷 Real media' : '🎨 2D'}</span>{d.format && <span class="pill">{d.format === 'uzun' ? 'Uzun 16:9' : 'Shorts 9:16'}</span>}{d.davomiylik && <span class="pill">{Math.round(d.davomiylik)} s</span>}{d.turi && <span class="pill">{d.turi}</span>}{d.uslub && <span class="pill">{d.uslub}</span>}<span class="pill">#{d.id}</span></div></div></div>
      <div class="vd-asos">
        <div class={'vd-pleer' + (d.format === 'uzun' ? ' keng' : '')}>{d.media ? <video src={d.media} controls playsInline preload="metadata" poster={d.muqova || undefined} /> : <div class="vd-bosh"><Ic n="film" s={30} /><span class="small mut">{d.guruh === 'xato' ? 'Video yasalmadi' : 'Video hali tayyor emas'}</span></div>}</div>
        <div class="col gap10" style="min-width:0">
          <div class="row wrap" style="gap:6px">
            {d.media && d.holat !== 'joylandi' && <a class="btn pri sm" href={`#/l/${b.id}/joyla/${d.id}`}><Ic n="send" s={14} />Joylash</a>}
            {d.media && d.holat !== 'joylandi' && !sinovlar.some((x) => ['yasalmoqda', 'joylanmoqda', 'joylandi'].includes(x.holat)) && <button class="btn sm" onClick={() => setSOch(!sOch)} title="2–3 hook varianti real tomoshabinda sinaladi"><Ic n="layers" s={14} />🧪 Hook sinovi</button>}
            {d.havola && <a class="btn sm" href={d.havola} target="_blank" rel="noopener"><Ic n="globe" s={14} />Postni ochish</a>}
            {yet.length > 0 && <button class="btn sm pri" disabled={qBand} onClick={qoshJoyla} title={yet.map((x) => `@${x.nom}`).join(', ')}>{qBand ? <span class="spin" /> : <Ic n="send" s={14} />}{yet.map((x) => PNOM[x.platforma] || x.platforma).join(', ')}’ga ham joylash</button>}
            {d.suhbat && <a class="btn sm ghost" href={`#/l/${b.id}/chat/${d.suhbat}`}><Ic n="chat" s={14} />Chatda</a>}
            {d.media && <a class="btn sm ghost" href={d.media} download target="_blank" rel="noopener"><Ic n="down" s={14} />Yuklab olish</a>}
          </div>
          <div class="row wrap" style="gap:6px">
            <button class="btn sm ghost" onClick={() => chatgaYoz(b.id, `Qayta yasash: #${d.id} videoni tuzat — `)}><Ic n="refresh" s={14} />Qayta yasash</button>
            {d.media && <button class="btn sm ghost" onClick={() => chatgaYoz(b.id, `#${d.id} videoni ${d.format === 'uzun' ? 'Shorts 9:16' : 'uzun 16:9'} formatga o‘tkaz`)}><Ic n="layers" s={14} />{d.format === 'uzun' ? 'Shorts’ga' : 'Uzunga'} o‘tkazish</button>}
          </div>
          {sOch && <section class="card p col gap8"><div class="lab">🧪 Hook sinovi</div>
            <div class="tiny mut">Tana bir xil qoladi, faqat birinchi 2–3 soniya (sarlavha + birinchi jumla) almashadi. Har hook yangi qatorda (2–3 ta). Bo‘sh qoldirsangiz — agent 3 xil turda o‘zi yozadi: savol, raqam, xato.</div>
            <textarea class="inp" rows={3} value={sMatn} onInput={(e) => setSMatn(e.target.value)} placeholder={'Orqada sirena — chorrahaga chiqasizmi?\n1 320 000 so‘m jarima: ko‘pchilik shu xatoni qiladi\nSirena eshitilsa «qizil»da yurmang'} />
            <div class="row" style="gap:6px"><button class="btn sm pri" disabled={sBand} onClick={sinovBoshla}>{sBand ? <span class="spin" /> : <Ic n="send" s={14} />}Boshlash</button><button class="btn sm ghost" onClick={() => setSOch(false)}>Bekor</button></div>
          </section>}
          {sinovlar.length > 0 && <section class="card p col gap8"><div class="lab">🧪 Sinovlar</div>
            {sinovlar.map((x) => <div class="col" style="gap:4px"><div class="between"><b class="small">#{x.id} · {({ yasalmoqda: 'variantlar yasalmoqda', joylanmoqda: 'joylanmoqda', joylandi: 'joylandi — natija kutilmoqda', baholanmoqda: 'baholanmoqda', baholandi: 'yakunlandi', xato: 'xato', bekor: 'bekor' })[x.holat] || x.holat}</b><span class="tiny mut">{nisbiy(x.created_at)}</span></div>
              {(x.variantlar || []).map((v) => { const r = (x.natija?.jadval || []).find((j) => j.n === v.n); return <div class="tiny">{x.natija?.golib === v.n ? '🏆' : '▫️'} {v.n}. {v.hook}{r ? ` — ko‘rish ${son(r.korish)}, tomosha ${r.tomosha_foiz == null ? '—' : Math.round(r.tomosha_foiz * 100) + '%'}, skip ${r.skip == null ? '—' : Math.round(r.skip) + '%'}` : v.xato ? ` — ${v.xato}` : ''}</div>; })}
              {x.natija?.sabab && <span class="tiny mut">{x.natija.aniq ? '' : 'Taxminiy: '}{x.natija.sabab}</span>}
              {x.izoh && <span class="tiny" style="color:var(--bad)">{x.izoh}</span>}</div>)}
          </section>}
          {d.postlar.length > 0 ? <section class="card p col gap8"><div class="lab">Natija</div>
            {d.postlar.map((p) => <div class="col" style="gap:4px"><div class="between"><b class="small">{PLAT[p.platforma] || p.platforma}</b><span class="tiny mut">{p.sana}</span></div>
              <div class="vd-stat">{[['Ko‘rish', p.korish], ['Layk', p.layk], ['Saqlash', p.saqlash], ['Ulashish', p.ulashish], ['Izoh', p.izoh], ['Obuna', p.obuna]].map(([n, q]) => <div><b>{son(q)}</b><span class="tiny mut">{n}</span></div>)}</div>
              {(p.tomosha_ms || p.tugatish != null) && <span class="tiny mut">{p.tomosha_ms ? `O‘rtacha tomosha: ${(p.tomosha_ms / 1000).toFixed(1)} s` : ''}{p.tomosha_ms && p.tugatish != null ? ' · ' : ''}{p.tugatish != null ? `Oxirigacha: ${Math.round(p.tugatish)}%` : ''}</span>}</div>)}
          </section> : d.guruh === 'rejada' ? <div class="small" style="color:var(--blue)">{['publishing', 'processing'].includes(d.zernio?.holat) ? 'Zernio hozir kanalga chiqaryapti — bir necha daqiqada ko‘rinadi.' : `Kanalda hali yo‘q: Zernio navbatida turibdi${d.zernio?.vaqt ? `, ${toshVaqt(d.zernio.vaqt)} da (Toshkent vaqti) o‘zi chiqadi` : ''}.`}</div>
            : d.guruh === 'joylangan' ? <div class="tiny mut">Kanalga chiqdi. Natija hali kelmagan (Zernio 30 daqiqada yangilanadi).</div> : null}
          {d.caption && <section class="card p col gap8"><div class="between"><span class="lab">Caption</span><button class="ib" title="Nusxa" onClick={() => nusxa(d.caption)}><Ic n="copy" s={14} /></button></div><div class="small" style="white-space:pre-wrap">{d.caption}</div></section>}
        </div>
      </div>
      {d.xato_sabab && <section class="card p" style="margin-top:16px"><div class="lab">Xato sababi</div><div class="small">{d.xato_sabab}</div></section>}
      {d.versiyalar?.length > 1 && <Versiyalar l={d.versiyalar} joriy={d.id} bid={b.id} />}
      {d.kadrlar.length > 0 && <section class="card p col gap8" style="margin-top:16px"><div class="lab">Tasdiqlangan kadr namunalari</div><div class="row wrap" style="gap:8px">{d.kadrlar.map((u) => <a href={u} target="_blank" rel="noopener"><img src={u} alt="" style="height:180px;border-radius:10px" loading="lazy" /></a>)}</div></section>}
      {d.matn && <section class="card p col gap8" style="margin-top:16px"><div class="lab">Agent hisoboti (manbalar bilan)</div><div class="md small" dangerouslySetInnerHTML={{ __html: md(d.matn) }} /></section>}
      {d.ssenariy && <section class="card p col gap8" style="margin-top:16px"><div class="between"><span class="lab">Ssenariy</span><button class="btn sm ghost" onClick={() => setSsOch(!ssOch)}>{ssOch ? 'Yopish' : 'Ko‘rsatish'}</button></div>{ssOch && <pre class="small" style="white-space:pre-wrap;margin:0;font-family:var(--sans)">{d.ssenariy}</pre>}</section>}
    </div>
  );
}

// Bitta videoning zanjiri: namuna → (nazoratchi qaytargan bo'lsa) qayta namuna → video → (qaytarilsa) qayta video.
// Hammasi bitta video; ro'yxatda faqat asosiysi chiqadi, oraliq versiyalar shu yerda.
function Versiyalar({ l, joriy, bid }) {
  return (
    <section class="card p col gap8" style="margin-top:16px">
      <div class="between"><span class="lab">Shu videoning versiyalari ({l.length})</span><span class="tiny mut">Namuna va nazoratchi qaytargan oraliq versiyalar — chiqadigan video bitta</span></div>
      <div class="col" style="gap:2px">{l.map((v) => (
        <a class={'vs-q' + (v.id === joriy ? ' on' : '')} href={`#/l/${bid}/videolar/${v.id}`} style="color:inherit">
          <span class="vs-im">{v.muqova ? <img src={v.muqova} alt="" loading="lazy" /> : <Ic n={v.bosqich === 'namuna' || v.bosqich === 'kadr' ? 'image' : 'film'} s={14} />}</span>
          <b class="small" style="flex:none">{v.nom}</b>
          <span class="tiny mut grow" style="min-width:0">{v.holat}</span>
          <span class="tiny mut" style="flex:none">#{v.id} · {nisbiy(v.sana)}</span>
        </a>))}
      </div>
    </section>
  );
}

// ======================= TAHLIL =======================
function LoyihaTahlil({ b }) {
  const [kun, setKun] = useState(30);
  const [d, setD] = useState(null);
  const [band, setBand] = useState(false);
  const yukla = (yangila = false) => { setBand(true); api('loyihaNatija', { brend_id: b.id, kun, yangila }).then(setD).catch((e) => { xato(e); setD({ xato: e.message, items: [], vizual: [], turlar: [], platformalar: [], jami: {} }); }).finally(() => setBand(false)); };
  useEffect(() => { setD(null); yukla(); }, [b.id, kun]);
  const j = d?.jami || {};
  return (
    <div class="page wide">
      <div class="between wrap" style="gap:10px;margin-bottom:14px">
        <div class="seg">{[7, 30, 90].map((k) => <button class={kun === k ? 'on' : ''} onClick={() => setKun(k)}>{k} kun</button>)}</div>
        <button class="btn sm ghost" disabled={band} onClick={() => yukla(true)}>{band ? <span class="spin" /> : <Ic n="refresh" s={14} />}Yangilash</button>
      </div>
      {!b.ulangan && <Empty>Bu loyihaga Zernio ulanmagan — postlar natijasi yo‘q. <a href="#/sozlamalar">Tizim holati → Loyihalar</a></Empty>}
      {d?.xato && b.ulangan && <div class="small" style="color:var(--bad);margin-bottom:10px">{d.xato}</div>}
      {!d ? <Skel h={200} /> : <>
        <div class="grid4" style="margin-bottom:16px">{[['Postlar', j.postlar], ['Ko‘rishlar', j.korish], ['O‘rtacha ko‘rish', j.ortacha], ['Faollik', j.faollik != null ? j.faollik + '%' : null], ['Saqlash', j.saqlash], ['Ulashish', j.ulashish], ['Obunachi', j.obunachi?.jami], ['Obunachi o‘sishi', j.obunachi?.osdi != null ? (j.obunachi.osdi > 0 ? '+' : '') + j.obunachi.osdi : null]].map(([n, q]) => <div class="card p col" style="gap:2px"><span class="tiny mut">{n}</span><b style="font-size:22px">{typeof q === 'string' ? q : son(q)}</b></div>)}</div>
        <div class="grid2" style="gap:16px;margin-bottom:16px">
          <Taqqos nom="Real va 2D" l={d.vizual} izoh="Qaysi yo‘l ko‘proq ko‘rish olib kelyapti (o‘rtacha ko‘rish bo‘yicha)" />
          <Taqqos nom="Video turlari" l={d.turlar} izoh="Agent yasagan joylangan videolar bo‘yicha" />
        </div>
        <section class="card p col gap8">
          <div class="between"><span class="lab">Har video · {d.items.length}</span><span class="tiny mut">{d.kesh_vaqt ? `yangilangan ${nisbiy(d.kesh_vaqt)}` : ''}</span></div>
          {!d.items.length ? <div class="small mut">Bu davrda joylangan post yo‘q.</div> : d.items.map((p) => (
            <a class="kunli" style="color:inherit" href={p.vazifa ? `#/l/${b.id}/videolar/${p.vazifa}` : p.havola || '#'} target={p.vazifa ? undefined : '_blank'} rel="noopener">
              {p.muqova ? <img src={p.muqova} alt="" style="width:40px;height:52px;object-fit:cover;border-radius:6px;flex:none" loading="lazy" /> : <span class="kic"><Ic n="film" s={15} /></span>}
              <div class="grow col" style="min-width:0;gap:2px"><b class="small ell">{p.nom || p.matn?.split('\n')[0] || 'Post'}</b>
                <span class="tiny mut">{p.sana} · {PLAT[p.platforma] || p.platforma}{p.vizual ? ` · ${VZ[p.vizual]}` : ''}{p.tur ? ` · ${p.tur}` : ''}{!p.vazifa ? ' · qo‘lda joylangan' : ''}</span></div>
              <span class="tiny" style="flex:none;text-align:right">👁 <b>{son(p.korish)}</b><br /><span class="mut">❤ {son(p.layk)} · 🔖 {son(p.saqlash)} · ↗ {son(p.ulashish)}</span></span>
            </a>))}
        </section>
        {b.ulangan && <LoyihaStat brend={b.id} />}
      </>}
    </div>
  );
}

function Taqqos({ nom, l, izoh }) {
  const max = Math.max(1, ...l.map((x) => x.ortacha));
  return (
    <section class="card p col gap8">
      <div class="lab">{nom}</div>
      <span class="tiny mut">{izoh}</span>
      {!l.length ? <div class="small mut">Ma’lumot hali yo‘q — agent yasagan videolar joylangach chiqadi.</div> : l.map((x) => (
        <div class="col" style="gap:3px"><div class="between small"><span>{x.nom} <span class="tiny mut">· {x.soni} ta</span></span><b>{son(x.ortacha)}</b></div><div class="bar" style="height:6px"><i style={`width:${Math.max(2, (x.ortacha / max) * 100)}%`} /></div></div>))}
    </section>
  );
}

// ======================= SOZLAMALAR =======================
function SozlamaTab({ b }) {
  const stB = useStore();
  const [d, setD] = useState(null);
  const [ovoz, setOvoz] = useState('');
  const [kun, setKun] = useState(0);
  const [vaqt, setVaqt] = useState('');
  const [band, setBand] = useState(false);
  const yukla = () => api('xotira', { brend_id: b.id }).then((r) => { setD(r); setOvoz(r.sozlama?.ovoz || ''); setKun(r.sozlama?.kun || 0); setVaqt(r.sozlama?.vaqt || ''); }).catch((e) => { xato(e); setD({ sozlama: {} }); });
  useEffect(() => { yukla(); }, [b.id]);
  const yoz = async (x, xabar = 'Saqlandi') => { setBand(true); try { await api('sozlamaYoz', { brend_id: b.id, ...x }); await brendlarYukla(); await yukla(); toast(xabar); } catch (e) { xato(e); } setBand(false); };
  const rejimYoz = (k) => { if (k === (b.rejim || 'nazorat')) return; if (k === 'toliq' && !confirm(`«${b.nom}»: to‘liq avtonom rejim yoqilsinmi?\n\nAvval Opus kanal holati va kelajagini ko‘rib chiqib, 1 haftalik reja tuzadi. Keyin shu reja bo‘yicha ssenariy yozdiradi, eng yaxshi variantni o‘zi tanlaydi, video tayyor bo‘lgach kalendardagi vaqtda akkauntlarga O‘ZI joylaydi. Har qadam haqida Telegram’ga xabar keladi. Istalgan payt o‘chirasiz.`)) return; yoz({ rejim: k }, k === 'toliq' ? 'To‘liq avtonom yoqildi — Opus kanalni ko‘rib chiqib, 1 haftalik reja tuzyapti' : k === 'avtonom' ? 'Avtonom: ssenariyni tanlaysiz, joylashni tasdiqlaysiz' : 'Nazorat: har bosqichda siz'); };
  const s = d?.sozlama || {};
  const vz = b.vizual || 'sora';
  return (
    <div class="page">
      <div class="small mut" style="margin-bottom:12px">Bu yerdagini chatda gap bilan ham o‘zgartirish mumkin: «ovozni xotirjamroq qil», «doim real media», «joylash juma 19:00».</div>
      <section class="card p20 col gap12">
        <div class="between wrap" style="gap:8px"><h2>Vizual</h2><div class="seg">{[['sora', 'Har safar so‘ra'], ['real', '📷 Doim real'], ['2d', '🎨 Doim 2D']].map(([k, n]) => <button class={vz === k ? 'on' : ''} disabled={band} onClick={() => yoz({ vizual: k })}>{n}</button>)}</div></div>
        <div class="small mut">{vz === 'sora' ? 'Har yangi video boshida chat «Real yoki 2D?» deb so‘raydi.' : vz === 'real' ? 'So‘ramasdan haqiqiy surat va video bilan (brendbuk uslubida) yasaladi. Bitta video uchun chatda «2D qil» desangiz — o‘sha video 2D bo‘ladi.' : 'So‘ramasdan 2D (pastdagi uslublar) bilan yasaladi. Bitta video uchun chatda «real media» desangiz — o‘sha video real bo‘ladi.'}</div>
      </section>
      <section class="card p20 col gap12" style="margin-top:16px">
        <div class="between wrap" style="gap:8px"><h2>Video rejimi</h2><div class="seg">{REJIMLAR.map(([k, n]) => <button class={(b.rejim || 'nazorat') === k ? 'on' : ''} disabled={band} onClick={() => rejimYoz(k)}>{n}</button>)}</div></div>
        <div class="small mut">{REJIM_TAVSIF[b.rejim || 'nazorat']}</div>
        {b.rejim === 'toliq' && <div class="row wrap" style="gap:8px;align-items:center"><span class="small"><b>Ritm:</b> {CHASTOTA_MATN[s.chastota || 24] || 'har kuni 1'} video{s.jadval === false ? ' · jadvaldan chiqarilgan' : ''}</span>
          <a class="btn sm ghost" href="#/boshqaruv"><Ic n="gear" s={14} />Boshqaruv → Jadval</a><span class="tiny mut">Chastota, joylash vaqti va ish oynalari shu yerda — agent o‘zi shunga moslashadi.</span></div>}
      </section>
      <section class="card p20 col gap12" style="margin-top:16px">
        <h2>Ovoz</h2>
        <textarea class="inp" rows={3} value={ovoz} onInput={(e) => setOvoz(e.target.value)} placeholder="Masalan: Navoiy TTS, erkak hikoyachi; tezlik 1.05; ohang xotirjam va do‘stona" />
        <div class="between wrap" style="gap:8px"><span class="tiny mut">Agent har videoda loyihaning tasdiqlangan ovozini ishlatadi (Gemini TTS; Qurilish Global — Kokoro). Bu yerdagi tavsif qo‘shimcha ohang sifatida beriladi.</span><button class="btn sm pri" disabled={band || !ovoz.trim() || ovoz === (s.ovoz || '')} onClick={() => yoz({ ovoz })}>Saqlash</button></div>
      </section>
      <section class="card p20 col gap12" style="margin-top:16px">
        <div class="between wrap" style="gap:8px"><h2>Bo‘limlar</h2><span class="tiny mut">Kerak bo‘lmaganini yashiring — istalgan payt qayta yoqasiz</span></div>
        <div class="row wrap" style="gap:6px">{LOYIHA_NAV.filter(([k]) => k !== 'bosh' && k !== 'sozlamalar').map(([k, n, ic]) => { const yoq = !yashirin(b).includes(k); return <button class={'btn sm' + (yoq ? '' : ' ghost')} disabled={band} onClick={() => yoz({ yashirin: yoq ? [...yashirin(b), k] : yashirin(b).filter((x) => x !== k) }, yoq ? `«${n}» yashirildi` : `«${n}» ko‘rinadi`)}><Ic n={ic} s={13} />{n}{yoq ? '' : ' (yashirin)'}</button>; })}</div>
      </section>
      <section class="card p20 col gap12" style="margin-top:16px">
        <h2>Joylash vaqti</h2>
        <div class="row wrap" style="gap:8px">
          {b.rejim === 'toliq' ? <span class="small">Kun — «Boshqaruv → Jadval» ritmi bo‘yicha ({CHASTOTA_MATN[s.chastota || 24] || 'har kuni 1'}); soat:</span> : <select class="inp" style="width:auto" value={kun} onChange={(e) => setKun(Number(e.target.value))}><option value={0}>Kun tanlang</option>{KUNLAR.slice(1).map((k, i) => <option value={i + 1}>{k}</option>)}</select>}
          <input class="inp" style="width:110px" type="time" value={vaqt} onInput={(e) => setVaqt(e.target.value)} />
          <button class="btn sm pri" disabled={band || (!kun && b.rejim !== 'toliq') || !/^\d\d:\d\d$/.test(vaqt) || (kun === s.kun && vaqt === s.vaqt)} onClick={() => yoz(b.rejim === 'toliq' ? { vaqt } : { kun, vaqt })}>Saqlash</button>
          <span class="tiny mut">Toshkent vaqti</span>
        </div>
      </section>
      {d?.sozlama?.til && <Pasport s={d.sozlama} />}
      <Turlar b={b} />
      <Uslublar b={b} />
      <Menejer b={b} />
    </div>
  );
}

// ======================= OVOZ LABORATORIYASI (Sinov maydoni) =======================
// Bitta matnni bir nechta ovozda (Gemini TTS) yasab, «xom» va «tabiiy ishlov» variantini yonma-yon eshitish.
// Yoqqan ovozni bitta bosish bilan loyihaning ovoz sozlamasiga o'tkazish.
const GOVOZ = [['Charon', 'Erkak · jiddiy'], ['Orus', 'Erkak · ishonchli'], ['Puck', 'Erkak · quvnoq'], ['Fenrir', 'Erkak · jo‘shqin'], ['Kore', 'Ayol · xotirjam'], ['Aoede', 'Ayol · yengil'], ['Leda', 'Ayol · yosh']];
const OHANG = [
  ['Tabiiy suhbat', 'O‘zbek tilida, do‘stiga gapirayotgandek tabiiy, shoshmasdan, gap oxirlarida ovoz pasayadi, sun’iy urg‘usiz'],
  ['Hikoyachi', 'O‘zbek tilida, xotirjam va iliq hikoyachi ohangida, muhim so‘zdan oldin qisqa pauza qil'],
  ['Hayajonli hook', 'O‘zbek tilida, birinchi gapni hayratda va qiziqtiruvchi ohangda, keyin tinchroq davom et'],
  ['Sir aytgandek', 'O‘zbek tilida, past ovozda, sir aytayotgandek, yaqindan gapirayotgandek'],
];
const NAMUNA = 'Sariq chiroq yondi... Siz esa chorrahaga yetib qoldingiz. Xo‘sh — to‘xtaysizmi, o‘tib ketasizmi? Ko‘pchilik aynan shu yerda xato qiladi.';
const LS_g = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

function wavYoz(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length;
  const dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * ch * 2, true);
  let o = 44; const d = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const x = Math.max(-1, Math.min(1, d[c][i])); dv.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
  return new Blob([dv], { type: 'audio/wav' });
}

// «Tabiiy ishlov»: past shovqinni kesish, loyqalikni kamaytirish, aniqlik, yumshoq kompressor, kichik xona akustikasi, juda past xona shovqini
async function tabiiyQil(blob) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const src = await ac.decodeAudioData(await blob.arrayBuffer());
  try { ac.close(); } catch {}
  const sr = src.sampleRate, uz = src.length + Math.round(sr * 0.5);
  const o = new OfflineAudioContext(1, uz, sr);
  const s = o.createBufferSource(); s.buffer = src;
  const hp = o.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 85;
  const loy = o.createBiquadFilter(); loy.type = 'peaking'; loy.frequency.value = 300; loy.Q.value = 1; loy.gain.value = -2.5;
  const aniq = o.createBiquadFilter(); aniq.type = 'peaking'; aniq.frequency.value = 3800; aniq.Q.value = 0.9; aniq.gain.value = 2;
  const sib = o.createBiquadFilter(); sib.type = 'peaking'; sib.frequency.value = 7000; sib.Q.value = 2; sib.gain.value = -2;
  const k = o.createDynamicsCompressor(); k.threshold.value = -22; k.ratio.value = 2.5; k.attack.value = 0.008; k.release.value = 0.18; k.knee.value = 8;
  const ir = o.createBuffer(2, Math.round(sr * 0.45), sr);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * 0.6; }
  const rv = o.createConvolver(); rv.buffer = ir;
  const quruq = o.createGain(); quruq.gain.value = 0.93;
  const nam = o.createGain(); nam.gain.value = 0.09;
  const out = o.createGain(); out.gain.value = 1.1;
  s.connect(hp); hp.connect(loy); loy.connect(aniq); aniq.connect(sib); sib.connect(k);
  k.connect(quruq); quruq.connect(out); k.connect(rv); rv.connect(nam); nam.connect(out); out.connect(o.destination);
  const nb = o.createBuffer(1, uz, sr); const nd = nb.getChannelData(0); let last = 0;
  for (let i = 0; i < uz; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; nd[i] = last * 0.006; }
  const ns = o.createBufferSource(); ns.buffer = nb; ns.connect(o.destination);
  s.start(0.12); ns.start(0);
  return wavYoz(await o.startRendering());
}

function OvozLab({ b }) {
  const st = useStore();
  const [matn, setMatn] = useState(LS_g('sos-lab-matn', NAMUNA));
  const [ohang, setOhang] = useState(OHANG[0][1]);
  const [tan, setTan] = useState(['Charon', 'Orus', 'Kore']);
  const [natija, setNatija] = useState([]);
  const [band, setBand] = useState(false);
  const loyihalar = st.brendlar.filter((x) => !x.toifasiz);
  const [ous, setOus] = useState([]);
  useEffect(() => { ovozUslublari().then(setOus).catch(() => {}); }, []);
  const uslubga = async (x, uid, tabiiy) => {
    try { await namunaSaqla(uid, tabiiy ? x.tabiiyB : x.xomB, `Gemini TTS · ${x.ovoz}${tabiiy ? ' · tabiiy ishlov (brauzer)' : ' · xom'}`, `ohang: ${x.ohang}`); toast('Namuna uslubga saqlandi — pastdagi kartada izoh yozing'); } catch (e) { xato(e); }
  };
  const yasa = async () => {
    if (!matn.trim()) return toast('Matn yozing');
    try { localStorage.setItem('sos-lab-matn', matn); } catch {}
    setBand(true);
    for (const v of tan) {
      try {
        const r = await api('ovozYasa', { matn, ovoz: v, uslub: ohang });
        const bl = await (await fetch('data:audio/wav;base64,' + r.audio)).blob();
        const tb = await tabiiyQil(bl).catch(() => null);
        const x = { id: Date.now() + v, ovoz: v, model: r.model, soniya: r.soniya, xom: URL.createObjectURL(bl), tabiiy: tb ? URL.createObjectURL(tb) : null, ohang, xomB: bl, tabiiyB: tb };
        setNatija((o) => [x, ...o]);
      } catch (e) { xato(e); }
    }
    setBand(false);
  };
  const otkaz = async (x, bid, tabiiy) => {
    const lb = loyihalar.find((y) => y.id === Number(bid)); if (!lb) return;
    const ovoz = `Gemini TTS (${x.model || 'gemini-3.8-flash-tts'}) · ovoz ${x.ovoz} · ohang: ${x.ohang}${tabiiy ? ' · ishlov: HPF 85 Hz, −2.5 dB 300 Hz, +2 dB 3.8 kHz, de-ess, kompressor 2.5:1, xona reverb 9 %, xona shovqini −56 dB' : ''}`;
    try {
      await api('sozlamaYoz', { brend_id: lb.id, ovoz });
      await api('xotiraQosh', { brend_id: lb.id, tur: 'qoida', matn: `Ovoz Sinov maydonida tanlandi: ${ovoz}` });
      await api('xotiraQosh', { brend_id: b.id, tur: 'tanlov', matn: `«${lb.nom}» uchun tanlandi: ${ovoz}` });
      await brendlarYukla(); toast(`«${lb.nom}» ovozi yangilandi`);
    } catch (e) { xato(e); }
  };
  const navoiy = () => { sessionStorage.setItem('sos-chat-pre', `Navoiy TTS sinovi: shu matnni 3 xil variantda ovozlashtir — (A) hozirgi sozlama, (B) har gapga mos hissiyot va tezlik, turli pauzalar, (C) B + tabiiy ishlov (EQ, kompressor, xona reverb, xona shovqini). Har biriga 1 qator izoh, wav havolalari bilan:\n«${matn}»`); ot(`l/${b.id}/chat`); };
  return (
    <details class="card lab-gem" style="margin-top:12px" open={natija.length > 0}>
      <summary class="lab-uh"><span class="col" style="gap:2px"><b><Ic n="mic" s={15} /> Gemini ovozlari — brauzerda tez sinov</b><span class="tiny mut">30 ta ovoz, bepul tarif · natijani istalgan ovoz uslubiga namuna qilib saqlang</span></span><Ic n="down" s={15} /></summary>
      <div style="padding:0 16px 16px">
      <div class="small mut" style="margin-bottom:12px;max-width:760px">Bir xil matnni bir nechta ovozda yasang va solishtiring. Har birida ikki variant: <b>xom</b> — TTS chiqargani, <b>tabiiy</b> — xona akustikasi, yumshoq kompressor va EQ bilan. Yoqqanini bitta bosish bilan loyihaga o‘tkazasiz. Navoiy TTS (klon, hissiyotlar) va SFX/musiqa sinovlari — <a href={`#/l/${b.id}/chat`}>AI chat</a> orqali.</div>
      <section class="card p20 col gap12">
        <label class="field"><span>Matn</span><textarea class="inp" rows={3} value={matn} onInput={(e) => setMatn(e.target.value)} /></label>
        <div class="field"><span>Ohang</span>
          <div class="chips">{OHANG.map(([n, t]) => <button class={'chip' + (ohang === t ? ' on' : '')} onClick={() => setOhang(t)}>{n}</button>)}</div>
          <input class="inp" value={ohang} onInput={(e) => setOhang(e.target.value)} />
        </div>
        <div class="field"><span>Ovozlar ({tan.length})</span>
          <div class="chips">{GOVOZ.map(([v, n]) => <button class={'chip' + (tan.includes(v) ? ' on' : '')} onClick={() => setTan(tan.includes(v) ? tan.filter((x) => x !== v) : [...tan, v])}>{v} <span class="tiny" style="opacity:.7">{n}</span></button>)}</div>
        </div>
        <div class="between wrap" style="gap:8px">
          <span class="tiny mut">Gemini TTS — har ovoz ≈ 5–15 s. Bepul tarif limiti Tizim holati’da.</span>
          <div class="row wrap" style="gap:6px">
            <button class="btn sm ghost" onClick={navoiy}><Ic n="chat" s={14} />Navoiy bilan (agent)</button>
            <button class="btn clay" disabled={band || !tan.length} onClick={yasa}>{band ? <span class="spin" /> : <Ic n="mic" s={15} />}Ovozlarni yasash</button>
          </div>
        </div>
      </section>
      {natija.length > 0 && <div class="col gap12" style="margin-top:16px">{natija.map((x) => (
        <section class="card p col gap8">
          <div class="between wrap" style="gap:6px"><b>{x.ovoz} <span class="tiny mut">· {(GOVOZ.find(([v]) => v === x.ovoz) || [])[1]} · {x.soniya} s</span></b><span class="tiny mut ell" style="max-width:50%">{x.ohang}</span></div>
          <div class="grid2" style="gap:10px">
            <div class="col" style="gap:4px"><span class="tiny mut">Xom</span><audio controls src={x.xom} style="width:100%" /></div>
            <div class="col" style="gap:4px"><span class="tiny mut">Tabiiy ishlov</span>{x.tabiiy ? <audio controls src={x.tabiiy} style="width:100%" /> : <span class="tiny mut">Brauzer ishlovni qila olmadi</span>}</div>
          </div>
          {loyihalar.length > 0 && <div class="row wrap" style="gap:6px"><span class="tiny mut">Yoqdimi? Loyihaga o‘tkazish:</span>
            <select class="inp" style="width:auto;min-height:30px;font-size:13px" onChange={(e) => { const [bid, tb] = e.target.value.split(':'); if (bid) otkaz(x, bid, tb === '1'); e.target.value = ''; }}>
              <option value="">Loyiha va variant…</option>
              {loyihalar.map((l) => [<option value={`${l.id}:0`}>{l.nom} — xom</option>, <option value={`${l.id}:1`}>{l.nom} — tabiiy ishlov</option>])}
            </select></div>}
          {ous.length > 0 && <div class="row wrap" style="gap:6px"><span class="tiny mut">Uslubga namuna qilib saqlash:</span>
            <select class="inp" style="width:auto;min-height:30px;font-size:13px" onChange={(e) => { const [uid, tb] = e.target.value.split(':'); if (uid) uslubga(x, Number(uid), tb === '1'); e.target.value = ''; }}>
              <option value="">Ovoz uslubi va variant…</option>
              {ous.map((u) => [<option value={`${u.id}:0`}>{u.nom} — xom</option>, x.tabiiyB && <option value={`${u.id}:1`}>{u.nom} — tabiiy ishlov</option>])}
            </select></div>}
        </section>))}</div>}
      </div>
    </details>
  );
}

// ======================= VIDEO REJIMLARI =======================
export const REJIMLAR = [['nazorat', 'Qo‘lda'], ['avtonom', 'Yarim avtonom'], ['toliq', '🤖 To‘liq avtonom']];
export const REJIM_TAVSIF = {
  nazorat: 'Qo‘lda: ssenariy tanlash → 2 ta kadr namunasi → video → joylash, har bosqichda siz tasdiqlaysiz.',
  avtonom: 'Yarim avtonom: ssenariy variantini siz tanlaysiz → video o‘zi yasaladi va tekshiriladi → joylashni siz tasdiqlaysiz.',
  toliq: 'Hech qanday tasdiq so‘ramaydi. Ritm: hozircha har kuni 1 video (akkauntlar o‘sgach — 2 kunda 1) — loyiha o‘z ish oynasida ishlanadi (kuniga 4 oyna, har biri 6 soat). Yoqilishi bilan kanal auditi → yillik maqsad va auditoriya → oylik va haftalik reja (o‘zi tasdiqlanadi). Keyin reja bo‘yicha: ssenariy va hook → eng yaxshi variant → video → kalendardagi vaqtda o‘zi joylaydi. Har videodan 48 soat keyin natijani tahlil qiladi va saboqni keyingi ssenariylarga oladi; reja maqsadi orqada qolsa — rejani o‘zi qayta tuzadi; auditoriya yig‘ilmasa — uslubni tasdiqlangan uslublar orasidan bosqichma-bosqich almashtiradi. Har qadam Telegram’ga qisqa xabar. O‘chirsangiz — boshlangan ishlar to‘xtab, sizni kutadi.',
};

// Loyiha bosh sahifasidagi avtonom panel: o'chiq bo'lsa — bitta bosishda yoqish, yoqiq bo'lsa — holat va o'chirish
function AvtoBanner({ b }) {
  const [band, setBand] = useState(false);
  const ochir = async () => { if (!confirm(`«${b.nom}»: to‘liq avtonom o‘chirilsinmi? Keyingi videolar «Yarim avtonom» rejimda — ssenariyni siz tanlaysiz va joylashni siz tasdiqlaysiz.`)) return; setBand(true); try { await api('sozlamaYoz', { brend_id: b.id, rejim: 'avtonom' }); await brendlarYukla(); toast('To‘liq avtonom o‘chirildi'); } catch (e) { xato(e); } setBand(false); };
  const yoq = async () => { if (!confirm(`«${b.nom}»: to‘liq avtonom yoqilsinmi?\n\nAvval Opus kanal holati va kelajagini ko‘rib chiqib, 1 haftalik reja tuzadi. Keyin shu reja bo‘yicha ssenariy yozdiradi, eng yaxshi variantni o‘zi tanlaydi, video tayyor bo‘lgach kalendardagi vaqtda akkauntlarga O‘ZI joylaydi. Har qadam haqida Telegram’ga xabar keladi. Istalgan payt shu yerdan o‘chirasiz.`)) return; setBand(true); try { await api('sozlamaYoz', { brend_id: b.id, rejim: 'toliq' }); await brendlarYukla(); toast('To‘liq avtonom yoqildi — Opus kanalni ko‘rib chiqib, 1 haftalik reja tuzyapti'); } catch (e) { xato(e); } setBand(false); };
  const [sid, setSid] = useState(null);
  useEffect(() => { if (b.rejim === 'toliq') api('menejer').then((r) => setSid(r.loyihalar?.find((x) => x.id === b.id)?.suhbat || null)).catch(() => {}); }, [b.id, b.rejim]);
  if (b.rejim !== 'toliq') return (
    <section class="card p avto-banner off" style="margin-bottom:16px">
      <div class="col" style="gap:2px;min-width:0"><b class="small">Video rejimi: {b.rejim === 'avtonom' ? '⚡ Yarim avtonom' : '🛂 Qo‘lda'}</b><span class="tiny mut">{b.rejim === 'avtonom' ? 'Ssenariyni siz tanlaysiz, joylashni siz tasdiqlaysiz.' : 'Har bosqichda siz tasdiqlaysiz.'} To‘liq avtonomda reja, ssenariy, video, joylash va tahlil — sizsiz, o‘zini o‘zi yaxshilaydi.{!b.ulangan ? ' Zernio ulanmagan — video yasaladi, lekin joylanmaydi.' : ''}</span></div>
      <button class="btn sm pri" disabled={band} onClick={yoq}>{band ? <span class="spin" /> : '🤖'} To‘liq avtonomni yoqish</button>
    </section>
  );
  return (
    <section class="card p avto-banner" style="margin-bottom:16px">
      <div class="row" style="gap:10px;min-width:0"><span class="avto-dot" /><div class="col" style="gap:2px;min-width:0"><b class="small">🤖 To‘liq avtonom yoqiq</b><span class="tiny mut">Reja (yil · oy · hafta), ssenariy, video, joylash va har videodan keyin tahlil — o‘zi. Har qadam Telegram’ga keladi; {sid && <><a href={'#/chat/' + sid}>menejer chati</a>, </>}<a href={`#/l/${b.id}/videolar`}>videolar</a> va <a href={`#/l/${b.id}/kalendar`}>kalendar</a>da kuzatasiz.</span></div></div>
      <button class="btn sm" disabled={band} onClick={ochir}>{band ? <span class="spin" /> : <Ic n="pause" s={14} />}O‘chirish</button>
    </section>
  );
}
