// Studiya: ko'rib chiqish lentasi — agent tayyorlagan bosqichlarni shu yerda tasdiqlash / qayta yuborish.
// Mantiq eski doskaning API'sida (server proksi orqali). Joylash (reliz) — faqat doskada.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, nisbiy, STUDIYA_HOLAT, ot } from './lib.js';
import { Ic, Skel, Empty } from './ui.jsx';

const media = (m = {}) => {
  const u = m.media_url || '';
  const t = m.media_tur || (/\.(mp3|wav|m4a|ogg|aac)(\?|$)/i.test(u) ? 'ovoz' : /\.(mp4|webm|mov)(\?|$)/i.test(u) ? 'video' : u ? 'rasm' : '');
  return { u, t };
};
const xavfsizUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');

function Media({ m }) {
  const md = media(m);
  const u = xavfsizUrl(md.u);
  if (u && md.t === 'video') return <video class="kmedia" src={u} poster={xavfsizUrl(m.rasm) || undefined} controls playsInline preload="metadata" />;
  if (u && md.t === 'ovoz') return <audio src={u} controls preload="metadata" style="width:100%" />;
  const r = (md.t === 'rasm' && u) || xavfsizUrl(m.rasm) || xavfsizUrl((m.rasmlar || [])[0]) || xavfsizUrl((m.media_urls || [])[0]);
  return r ? <img class="kmedia" src={r} loading="lazy" alt="" /> : null;
}

function Matn({ m }) {
  const t = m.matn || m.tavsif || m.ovoz_qismi || m.caption;
  const c = [m.sahnalar && `${m.sahnalar} sahna`, m.davomiylik, m.ovoz, m.ustun].filter(Boolean);
  return <>
    {m.hook && <p class="khook">“{m.hook}”</p>}
    {t && <p class="kmatn">{String(t).slice(0, 700)}</p>}
    {c.length > 0 && <div class="row wrap gap4">{c.map((x) => <span class="pill">{String(x)}</span>)}</div>}
  </>;
}

const varMatn = (v) => v.hook || v.matn || v.tavsif || v.ovoz_qismi || v.caption || '';

function TugunKarta({ n, amal, doska }) {
  const [izoh, setIzoh] = useState(null);
  const m = n.mazmun || {};
  const vs = Array.isArray(m.variantlar) && m.variantlar.length > 1 ? m.variantlar : null;
  const tanlanmagan = vs && m.tanlangan == null;
  const yubor = () => { const t = (izoh || '').trim(); if (!t) return toast('Nimani o‘zgartirish kerakligini yozing'); amal('qayta', { tugun: Number(n.id), izoh: t }, 'Agentga qaytdi'); };
  return (
    <article class="card kkarta">
      <div class="between small"><span class="mut ell">#{n.loyiha_id} · {n.loyiha_nom}</span><span class={'pill ' + (n.holat === 'xato' ? 'bad' : 'clay')}>{STUDIYA_HOLAT[n.holat] || n.holat}</span></div>
      <h3>{n.nom}</h3>
      <Media m={m} />
      {vs ? <div class="col gap8"><span class="lab">{vs.length} ta variant — bittasini tanlang</span><div class="kvars">{vs.map((v, i) => (
        <button class={'kvar' + (m.tanlangan === i ? ' on' : '')} onClick={(e) => { if (e.target.closest('audio,video')) return; amal('variant', { tugun: Number(n.id), i }, `${i + 1}-variant tanlandi`); }}>
          <b class="small">Variant {i + 1}{m.tanlangan === i ? ' · tanlangan' : ''}</b>
          {media(v).t === 'ovoz' && xavfsizUrl(media(v).u) && <audio src={media(v).u} controls preload="none" style="width:100%" />}
          {xavfsizUrl(v.rasm) && <img src={v.rasm} alt="" />}
          <span class="small">{String(varMatn(v)).slice(0, 220)}</span>
        </button>))}</div></div> : <Matn m={m} />}
      {n.holat === 'xato' && <p class="small" style="color:var(--bad);margin:0">{m.xato || 'Agent bu qadamda xatoga uchradi.'}</p>}
      {izoh !== null && <div class="col gap8">
        <textarea class="inp" rows={3} placeholder="Nimani o‘zgartirish kerak?" value={izoh} onInput={(e) => setIzoh(e.target.value)} autoFocus />
        <div class="row wrap"><button class="btn clay sm" onClick={yubor}>Agentga yuborish</button>
          {n.tur !== 'reliz' && <button class="btn sm ghost" onClick={() => confirm('Rad etilsinmi? Agent bu qismni boshidan, boshqa yondashuv bilan qiladi.') && amal('rad', { tugun: Number(n.id), izoh: (izoh || '').trim() }, 'Rad etildi')}>Butunlay rad etish</button>}
          <button class="btn sm ghost" onClick={() => setIzoh(null)}>Bekor</button></div>
      </div>}
      {izoh === null && <div class="row wrap">
        {n.holat === 'tekshiruvda' && n.tur === 'reliz' && <>
          <a class="btn clay sm" href={doska(n.loyiha_id)}><Ic n="up" s={14} />Joylash — doskada</a>
          <button class="btn sm" onClick={() => setIzoh('')}>Matnni qayta yozsin</button></>}
        {n.holat === 'tekshiruvda' && n.tur !== 'reliz' && <>
          <button class="btn okb sm" disabled={tanlanmagan} title={tanlanmagan ? 'Avval variant tanlang' : ''} onClick={() => amal('tasdiq', { tugun: Number(n.id) }, 'Tasdiqlandi')}><Ic n="check" s={15} w={2.4} />{tanlanmagan ? 'Tanlab tasdiqlang' : 'Tasdiqlash'}</button>
          <button class="btn sm" onClick={() => setIzoh('')}>Qayta</button></>}
        {n.holat === 'eskirgan' && <><span class="small mut" style="width:100%">Yuqoridagi bosqich o‘zgardi. Bu qism yangilansinmi?</span>
          <button class="btn clay sm" onClick={() => amal('eskirgan', { tugun: Number(n.id), qayta: true }, 'Yangilanadi')}>Yangilansin</button>
          <button class="btn sm" onClick={() => amal('eskirgan', { tugun: Number(n.id), qayta: false }, 'Qoldirildi')}>Shunday qolsin</button></>}
        {n.holat === 'xato' && <button class="btn clay sm" onClick={() => amal('urin', { tugun: Number(n.id) }, 'Qayta urinadi')}>Qayta urinish</button>}
        <span class="grow" /><a class="btn ghost sm" href={doska(n.loyiha_id)}>Doskada</a>
      </div>}
    </article>
  );
}

function VazifaKarta({ v, amal }) {
  const [izoh, setIzoh] = useState(null);
  const n = v.natija || {};
  return (
    <article class="card kkarta">
      <div class="between small"><span class="mut">#{v.id} · agent vazifasi · {v.tur}</span><span class="pill clay">Tasdiq</span></div>
      <h3>{String(v.buyruq).slice(0, 140)}</h3>
      <Media m={n} />
      {(n.caption || n.matn) && <p class="kmatn">{String(n.caption || n.matn).slice(0, 700)}</p>}
      {izoh !== null ? <div class="col gap8">
        <textarea class="inp" rows={3} placeholder="Nimani o‘zgartirish kerak?" value={izoh} onInput={(e) => setIzoh(e.target.value)} autoFocus />
        <div class="row"><button class="btn clay sm" onClick={() => { const t = izoh.trim(); if (!t) return toast('Izoh yozing'); amal('vazifa', { id: v.id, amal: 'oz', izoh: t }, 'Agentga qaytdi'); }}>Agentga yuborish</button><button class="btn sm ghost" onClick={() => setIzoh(null)}>Bekor</button></div>
      </div> : <div class="row wrap">
        {(n.media_url || (n.media_urls || []).length)
          ? <button class="btn okb sm" onClick={() => ot('joyla/' + v.id)}><Ic n="send" s={15} />Joylash — loyiha tanlash</button>
          : <button class="btn okb sm" onClick={() => confirm('Tasdiqlansinmi? Agent shu natija bilan keyingi qadamga o‘tadi.') && amal('vazifa', { id: v.id, amal: 'ha' }, 'Tasdiqlandi')}><Ic n="check" s={15} w={2.4} />Ha</button>}
        <button class="btn sm" onClick={() => setIzoh('')}>O‘zgartir</button>
        <button class="btn sm ghost" style="color:var(--bad)" onClick={() => confirm('Rad etilsinmi? Bu vazifa yopiladi.') && amal('vazifa', { id: v.id, amal: 'yoq' }, 'Rad etildi')}>Yo‘q</button>
      </div>}
    </article>
  );
}

export function KoribChiqish({ url, onOzgar }) {
  const [L, setL] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('kut');
  const [band, setBand] = useState(false);
  const yukla = async () => { try { setL(await api('studio', { amal: 'kutish' })); setErr(''); } catch (e) { setErr(e.message); } };
  useEffect(() => { yukla(); const t = setInterval(() => document.visibilityState === 'visible' && yukla(), 60000); return () => clearInterval(t); }, []);
  const doska = (l) => `#/studiya/doska?l=${l}`;
  const amal = async (a, body, ok) => {
    if (band) return; setBand(true);
    try { await api('studio', { amal: a, ...body }); toast(ok); await yukla(); onOzgar && onOzgar(); } catch (e) { xato(e); }
    setBand(false);
  };
  if (err) return <div class="card p small" style="color:var(--bad)">Ko‘rib chiqish lentasi yuklanmadi: {err} <button class="btn sm" onClick={yukla}>Qayta</button></div>;
  if (!L) return <Skel h={220} />;
  // Eski doska javobi to'liq bo'lmasa ham sahifa yiqilmasin
  const TG = L.tugunlar || [], VZ = L.vazifalar || [], JR = L.jarayon || [];
  const nk = TG.length + VZ.length, nj = JR.length;
  return (
    <section class="col gap12" style={band ? 'opacity:.6;pointer-events:none' : ''}>
      <div class="between wrap" style="gap:10px">
        <div class="seg">
          <button class={tab === 'kut' ? 'on' : ''} onClick={() => setTab('kut')}>Ko‘rib chiqing{nk ? <b class="segn">{nk}</b> : ''}</button>
          <button class={tab === 'jar' ? 'on' : ''} onClick={() => setTab('jar')}>Jarayonda{nj ? <b class="segn">{nj}</b> : ''}</button>
        </div>
        <span class="small mut">{L.agent?.ishlayapti ? 'Agent hozir ishlayapti' : 'Agent faqat chaqirilganda ishlaydi'}</span>
      </div>
      {tab === 'kut' ? (nk ? <div class="kgrid">{VZ.map((v) => <VazifaKarta v={v} amal={amal} />)}{TG.map((n) => <TugunKarta n={n} amal={amal} doska={doska} />)}</div>
        : <Empty>Hozircha hammasi ko‘rilgan.</Empty>)
        : (nj ? <div class="card p"><div class="list">{JR.map((x) => <a class="li" href={doska(x.loyiha_id)} style="color:inherit"><span class="pill blue">{STUDIYA_HOLAT[x.holat] || x.holat}</span><span class="grow ell">{x.nom} · <span class="mut">#{x.loyiha_id} {x.loyiha_nom}</span></span>{x.foiz != null && <span class="tiny mut">{x.foiz}%</span>}<span class="tiny mut">{nisbiy(x.updated_at)}</span></a>)}</div></div>
          : <Empty>Agent hozir hech narsa qilmayapti.</Empty>)}
    </section>
  );
}
