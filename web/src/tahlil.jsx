// Tahlil: Natijalar (loyihalar bo'yicha videolar va ular nima olib kelgani, eng yaxshi videolar),
// Resurslar (stok kalitlari limiti, ishlatilgan media, AI/agent/baza/Zernio) va Research.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, nisbiy, sanaQ, fmt, rang, LS } from './lib.js';
import { Ic, Skel, Empty, Xato } from './ui.jsx';
import { Research, LoyihaStat } from './boshqa.jsx';

const PLAT = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', telegram: 'Telegram', threads: 'Threads' };
const Bar = ({ p, c }) => <div class="bar" style="height:8px"><i style={`width:${Math.min(100, Math.max(p > 0 ? 2 : 0, p))}%;background:${c || (p > 85 ? 'var(--bad)' : p > 60 ? 'var(--warn)' : 'var(--ok)')}`} /></div>;
const Stat = ({ n, v, iz }) => <div class="stat"><div class="tiny mut">{n}</div><div class="v" style="font-size:22px">{v}</div>{iz && <div class="tiny mut">{iz}</div>}</div>;
const Nuqta = ({ r }) => <i class="bdot" style={`background:${rang(r).fg}`} />;

// Tayyor videolar qayerga ketdi (lib/tahlilHisob.ts — videoSinf)
const SINF = [
  ['joylandi', 'Joylandi', 'var(--ok)', 'Zernio postiga bog\u2018langan (chatdan joylangani ham)'],
  ['navbatda', 'Navbatda', 'var(--blue)', 'Tayyor, nazorat yoki joylash vaqtini kutmoqda (3 kundan yangi)'],
  ['qoldi', 'Qolib ketgan', 'var(--warn)', 'Tayyor, lekin 3 kundan ko\u2018p joylanmagan'],
  ['eski', 'Eski versiya', 'var(--vio)', 'Nazoratchi qaytargan urinish yoki almashtirilgan versiya'],
  ['rad', 'Rad', 'var(--bad)', 'Nazoratdan o\u2018tmagan, takror yoki fayli yo\u2018q'],
  ['arxiv', 'Arxiv', 'var(--mut2)', 'Bekor qilingan, yangi tizimga o\u2018tishda arxivlangan yoki postdan olib tashlangan'],
];
function Taqsimot({ v, katta }) {
  const jami = SINF.reduce((a, [k]) => a + (v?.[k] || 0), 0);
  if (!jami) return null;
  return (
    <div class="col" style="gap:6px">
      <div style={`display:flex;height:${katta ? 10 : 7}px;border-radius:5px;overflow:hidden;background:var(--panel)`}>
        {SINF.map(([k, n, c]) => v[k] ? <i title={`${n}: ${v[k]}`} style={`display:block;width:${(v[k] / jami) * 100}%;background:${c}`} /> : null)}
      </div>
      <div class="row wrap tiny mut" style="gap:4px 10px">
        {SINF.map(([k, n, c, iz]) => v[k] ? <span class="row" style="gap:4px" title={iz}><i style={`width:8px;height:8px;border-radius:2px;background:${c};display:inline-block`} />{n} <b style="color:var(--ink)">{v[k]}</b></span> : null)}
      </div>
    </div>
  );
}
// «29.11 18:00» (Toshkent vaqti)
const qisqaVaqt = (s) => { const t = Date.parse(s); if (!t) return ''; const x = new Date(t + 5 * 3600e3).toISOString(); return `${x.slice(8, 10)}.${x.slice(5, 7)} ${x.slice(11, 16)}`; };

export function Tahlil() {
  const [tab, setTab] = useState(LS.g('sos-tahlil-tab', 'natija'));
  const ot = (t) => { setTab(t); LS.s('sos-tahlil-tab', t); };
  return (
    <div class="page">
      <div class="ph between wrap" style="gap:10px"><div><h1>Tahlil</h1><div class="sub">Loyihalar natijasi, cheklangan resurslar va research — bitta joyda.</div></div>
        <div class="seg">{[['natija', 'Natijalar'], ['resurs', 'Resurslar'], ['research', 'Research']].map(([k, n]) => <button class={tab === k ? 'on' : ''} onClick={() => ot(k)}>{n}</button>)}</div></div>
      {tab === 'natija' ? <Natijalar /> : tab === 'resurs' ? <Resurslar /> : <Research ichki />}
    </div>
  );
}

// ---------------- Natijalar ----------------
const METR = [['korish', 'Ko‘rish'], ['layk', 'Layk'], ['saqlash', 'Saqlash'], ['ulashish', 'Ulashish'], ['izoh', 'Izoh']];
function Natijalar() {
  const [kun, setKun] = useState(30);
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [band, setBand] = useState(false);
  const [tart, setTart] = useState('korish');
  const yukla = async (yangila = false) => { setBand(true); setErr(null); try { setD(await api('tahlilNatija', { kun, yangila })); } catch (e) { setErr(e.message); } setBand(false); };
  useEffect(() => { setD(null); yukla(); }, [kun]);
  if (err) return <Xato m={err} qayta={() => yukla(true)} />;
  const j = d?.jami || {};
  const top = d ? [...d.top].sort((a, c) => (c[tart] || 0) - (a[tart] || 0)) : [];
  return (
    <div class="col gap16">
      <div class="between wrap" style="gap:8px">
        <div class="seg">{[7, 30, 90].map((n) => <button class={kun === n ? 'on' : ''} onClick={() => setKun(n)}>{n} kun</button>)}</div>
        <span class="row small mut" style="gap:8px">{d?.kesh_vaqt && <span>{nisbiy(d.kesh_vaqt)} hisoblangan</span>}<button class="btn sm" disabled={band} onClick={() => yukla(true)}>{band ? <span class="spin" /> : <Ic n="repeat" s={14} />}Yangilash</button></span>
      </div>
      {!d ? <><Skel h={90} /><div class="grid3"><Skel h={200} /><Skel h={200} /><Skel h={200} /></div></> : <>
        <div class="grid3" style="gap:10px">
          <Stat n="Tayyor videolar" v={fmt(j.tayyor)} iz={`${fmt(j.joylandi)} tasi joylandi${(j.namuna || j.sinov) ? ` · namuna ${fmt(j.namuna || 0)} va sinov ${fmt(j.sinov || 0)} kirmaydi` : ''}`} />
          <Stat n="Chiqqan videolar" v={fmt(j.chiqqan ?? j.postlar)} iz={`${fmt(j.postlar)} post (IG + YT alohida)${j.tashqi ? ` · ${fmt(j.tashqi)} tasi Studiya'dan tashqari` : ''}`} />
          <Stat n="Ko‘rishlar" v={fmt(j.korish)} iz={j.chiqqan ? `o‘rtacha ${fmt(j.korish / j.chiqqan)} / video · ${fmt(j.korish / (j.postlar || 1))} / post` : j.postlar ? `o‘rtacha ${fmt(j.korish / j.postlar)} / post` : ''} />
          <Stat n="Layk · izoh" v={`${fmt(j.layk)} · ${fmt(j.izoh)}`} />
          <Stat n="Saqlash · ulashish" v={`${fmt(j.saqlash)} · ${fmt(j.ulashish)}`} iz="eng qimmatli signal" />
          <Stat n="Yangi obunachi" v={(j.obunachi > 0 ? '+' : '') + fmt(j.obunachi)} iz={`stok media: ${fmt(j.media)} ta ishlatildi`} />
        </div>

        {j.tayyor > 0 && <section class="card p col gap8">
          <div class="between wrap" style="gap:6px"><b>Tayyor videolar qayerga ketdi</b><span class="tiny mut">{d.davr.bosh} dan yasalgan {fmt(j.tayyor)} ta yakuniy video</span></div>
          <Taqsimot v={j} katta />
        </section>}
        {(j.takror > 0 || j.eskirgan > 0) && <div class="col gap4 small">
          {j.takror > 0 && <div class="row" style="gap:8px"><span class="pill bad" style="flex:none">Takror</span><span>{j.takror} ta juft: bir mavzu qisqa vaqtda ikki marta chiqqan — loyiha kartasida.</span></div>}
          {j.eskirgan > 0 && <div class="row" style="gap:8px"><span class="pill warn" style="flex:none">Eskirgan</span><span>{j.eskirgan} ta postning raqami yangilanmayapti (platforma bermayapti, oxirgi ma'lum qiymat ko'rsatilgan).</span></div>}
        </div>}

        <section class="col gap8">
          <div class="lab">Loyihalar · {d.davr.bosh} dan</div>
          <div class="grid3 tl-k" style="gap:12px">{d.items.map((x) => <LoyihaKarta x={x} />)}</div>
        </section>

        <section class="card p20 col gap12">
          <div class="between wrap" style="gap:8px"><h2>Eng yaxshi videolar</h2>
            <div class="chips">{METR.map(([k, n]) => <button class={'chip' + (tart === k ? ' on' : '')} onClick={() => setTart(k)}>{n}</button>)}</div></div>
          {!top.length ? <Empty>Bu davrda Zernio orqali ko‘rinadigan post yo‘q. Loyihaning Zernio kaliti ulanganini tekshiring.</Empty> :
            <div class="tblw"><table class="tbl"><thead><tr><th>#</th><th>Video</th><th>Loyiha</th>{METR.map(([k, n]) => <th style={`text-align:right${tart === k ? ';color:var(--ink)' : ''}`}>{n}</th>)}<th style="text-align:right">Faollik</th><th /></tr></thead>
              <tbody>{top.map((p, i) => { const f = p.korish ? Math.round(((p.layk + p.izoh + p.ulashish + p.saqlash) / p.korish) * 1000) / 10 : null; return <tr>
                <td class="small mut">{i + 1}</td>
                <td class="small" style="min-width:180px"><div class="row" style="gap:8px">{p.muqova && <img src={p.muqova} loading="lazy" style="width:34px;height:48px;object-fit:cover;border-radius:6px;flex:none" />}<div class="col" style="gap:2px;min-width:0"><span class="ell" style="max-width:260px">{p.vazifa || p.matn || '—'}</span><span class="tiny mut">{PLAT[p.platforma] || p.platforma} · {p.sana ? sanaQ(p.sana) : ''}{p.tomosha_ms ? ` · ${(p.tomosha_ms / 1000).toFixed(1)} s tomosha` : ''}</span></div></div></td>
                <td class="small"><span class="row" style="gap:6px"><Nuqta r={p.rang} />{p.brend}</span></td>
                {METR.map(([k]) => <td class="small" style={`text-align:right${tart === k ? ';font-weight:600' : ''}`}>{fmt(p[k])}</td>)}
                <td class="small mut" style="text-align:right">{f != null ? f + '%' : '—'}</td>
                <td>{p.havola && <a class="btn sm ghost" href={p.havola} target="_blank" rel="noopener" title="Ochish"><Ic n="link" s={14} /></a>}</td></tr>; })}</tbody></table></div>}
          <span class="tiny mut">Faollik = (layk + izoh + ulashish + saqlash) / ko‘rish. YouTube ko‘rishlari 2–3 kun kechikib keladi.</span>
        </section>
        <LoyihaStat />
      </>}
    </div>
  );
}

function LoyihaKarta({ x }) {
  const r = rang(x.rang), v = x.videolar, t = x.top?.[0];
  return (
    <section class="card p col gap10" style={`border-top:3px solid ${r.fg}`}>
      <div class="between"><b class="row" style="gap:8px"><Nuqta r={x.rang} />{x.nom}</b>{!x.ulangan && <span class="pill warn">Zernio ulanmagan</span>}</div>
      <div class="grid3" style="gap:6px">
        <div class="col"><span class="tiny mut">Tayyor</span><b>{v.tayyor}</b><span class="tiny mut">joylandi {v.joylandi}</span></div>
        <div class="col"><span class="tiny mut">Chiqdi</span><b>{x.chiqish ? x.chiqish.soni : x.postlar}</b><span class="tiny mut">{x.postlar} post</span></div>
        <div class="col"><span class="tiny mut">Obunachi</span><b>{x.obunachi?.osdi != null ? (x.obunachi.osdi > 0 ? '+' : '') + fmt(x.obunachi.osdi) : '—'}</b><span class="tiny mut">{x.obunachi?.jami != null ? 'jami ' + fmt(x.obunachi.jami) : ''}</span></div>
      </div>
      <div class="col gap4 small">
        <div class="between"><span class="mut">Ko‘rish</span><b>{fmt(x.korish)}{x.postlar ? <span class="tiny mut"> · {fmt(x.ortacha)}/post</span> : null}</b></div>
        <div class="between"><span class="mut">Layk · saqlash · ulashish</span><b>{fmt(x.layk)} · {fmt(x.saqlash)} · {fmt(x.ulashish)}</b></div>
        <div class="between"><span class="mut">Faollik</span><b>{x.faollik != null ? x.faollik + '%' : '—'}</b></div>
        <div class="between"><span class="mut">Stok media</span><b>{x.media} ta</b></div>
      </div>
      <Taqsimot v={v} />
      {(v.namuna > 0 || v.sinov > 0 || x.chiqish?.tashqi > 0) && <span class="tiny mut">{[v.namuna ? `kadr namunasi ${v.namuna}` : '', v.sinov ? `hook sinovi ${v.sinov}` : '', x.chiqish?.tashqi ? `Studiya'dan tashqari chiqqan ${x.chiqish.tashqi}` : ''].filter(Boolean).join(' · ')}</span>}
      {(x.takror || []).map((t) => <div class="tiny" style="color:var(--bad)">Takror: «{t.a}» ({qisqaVaqt(t.a_vaqt)}) va «{t.b}» ({qisqaVaqt(t.b_vaqt)}) — {t.platforma}, o'xshashlik {t.oxshash} %</div>)}
      {x.eskirgan && <div class="tiny" style="color:var(--warn)">{x.eskirgan.soni} ta post raqami yangilanmayapti{x.eskirgan.eng_eski ? ` (eng eskisi ${sanaQ(String(x.eskirgan.eng_eski).slice(0, 10))})` : ''} — ko'rishlar haqiqatdan kam bo'lishi mumkin</div>}
      {x.xato && <div class="tiny" style="color:var(--bad)">{x.xato}</div>}
      {t ? <a class="row small" style="gap:8px;padding:8px;background:var(--panel);border-radius:10px;color:inherit" href={t.havola || '#'} target="_blank" rel="noopener">
        {t.muqova ? <img src={t.muqova} loading="lazy" style="width:30px;height:42px;object-fit:cover;border-radius:5px;flex:none" /> : <Ic n="film" s={18} />}
        <span class="col grow" style="min-width:0;gap:2px"><span class="tiny mut">Eng yaxshi · {PLAT[t.platforma] || t.platforma}</span><span class="ell">{t.vazifa || t.matn || '—'}</span></span>
        <b class="small">{fmt(t.korish)}</b></a> : <span class="tiny mut">Bu davrda post yo‘q.</span>}
    </section>
  );
}

// ---------------- Resurslar ----------------
function Resurslar() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const yukla = async () => { setErr(null); try { setD(await api('tahlilResurs')); } catch (e) { setErr(e.message); } };
  useEffect(() => { yukla(); const t = setInterval(yukla, 30000); return () => clearInterval(t); }, []);
  if (err) return <Xato m={err} qayta={yukla} />;
  if (!d) return <div class="grid3"><Skel h={220} /><Skel h={220} /><Skel h={220} /></div>;
  const mx = Math.max(1, ...d.kunlik.map((k) => k.sorov + k.ishlatildi));
  return (
    <div class="col gap16">
      <div class="between small mut"><span>Har 30 soniyada yangilanadi · {nisbiy(d.vaqt)}</span><button class="btn sm" onClick={yukla}><Ic n="repeat" s={14} />Yangilash</button></div>
      <section class="col gap8"><div class="lab">Stok media kalitlari</div>
        <div class="grid3 tl-k" style="gap:12px">{d.manbalar.map((m) => <ManbaKarta m={m} />)}</div></section>

      <div class="grid2" style="align-items:start">
        <section class="card p col gap10"><b>Ishlatilgan media · 30 kun</b>
          {!d.ishlatildi.manba.length ? <span class="small mut">Hali yozilmagan. Agent `media.py sget` / `mget` / `cget` bilan yuklaganda shu yerda chiqadi.</span> : <>
            {d.ishlatildi.manba.map((x) => { const m = Math.max(...d.ishlatildi.manba.map((y) => y.n)); return <div class="col gap4"><div class="between small"><span>{x.manba}</span><b>{x.n}</b></div><Bar p={(x.n / m) * 100} c="var(--clay)" /></div>; })}
            <div class="hr" /><span class="tiny mut">Loyihalar bo‘yicha</span>
            {d.ishlatildi.loyiha.map((x) => <div class="between small"><span>{x.nom}</span><b>{x.n}</b></div>)}</>}
        </section>
        <section class="card p col gap10"><b>So‘rovlar · 14 kun</b>
          {!d.kunlik.length ? <span class="small mut">Hali so‘rov yo‘q.</span> : <>
            <div class="ustunlar" style="height:70px">{d.kunlik.map((k) => <span class="col" style="align-items:center;gap:2px" title={`${k.kun}: ${k.sorov} so‘rov, ${k.ishlatildi} media`}>
              <span class="bar2" style={`height:${Math.max(3, ((k.sorov + k.ishlatildi) / mx) * 60)}px;background:var(--clay)`} /><span class="tiny mut" style="font-size:9px">{k.kun.slice(3)}</span></span>)}</div>
            <span class="tiny mut">API qidiruv + yuklangan media (kesh javoblari limitga kirmaydi)</span></>}
        </section>
      </div>

      {d.oxirgi.length > 0 && <section class="card p col gap10"><b>Oxirgi ishlatilgan media</b>
        <div class="grid3 tl-k" style="gap:8px">{d.oxirgi.map((x) => <a class="row small" style="gap:8px;color:inherit" href={x.sahifa || '#'} target="_blank" rel="noopener">
          {x.korinish ? <img src={x.korinish} loading="lazy" style="width:44px;height:44px;object-fit:cover;border-radius:8px;flex:none" /> : <span class="hic"><Ic n={x.tur === 'video' ? 'film' : 'image'} /></span>}
          <span class="col" style="min-width:0;gap:2px"><span class="ell">{x.manba} · {x.muallif || '—'}</span><span class="tiny mut ell">{x.litsenziya || ''}{x.loyiha ? ' · ' + x.loyiha : ''} · {nisbiy(x.vaqt)}</span></span></a>)}</div></section>}

      <section class="col gap8"><div class="lab">Boshqa cheklangan resurslar</div>
        <div class="grid3 tl-k" style="gap:12px">
          <section class="card p col gap8"><b class="row" style="gap:8px"><Ic n="spark" s={16} />Gemini (bepul kalitlar)</b>
            <div class="between small"><span class="mut">Bugun so‘rov</span><b>{fmt(d.ai.sorov)}</b></div>
            <div class="between small"><span class="mut">Limitga urildi</span><b style={d.ai.lim ? 'color:var(--warn)' : ''}>{d.ai.lim} marta</b></div>
            <span class="tiny mut">Batafsil har kalit × model — «Tizim holati».</span></section>
          <section class="card p col gap8"><b class="row" style="gap:8px"><Ic n="chat" s={16} />Claude agent (obuna)</b>
            <div class="between small"><span class="mut">Hozir ishlayapti / navbatda</span><b>{d.agent.faol ?? '—'}</b></div>
            <div class="between small"><span class="mut">Vazifalar: hafta · oy</span><b>{d.agent.hafta ?? '—'} · {d.agent.oy ?? '—'}</b></div>
            <div class="between small"><span class="mut">Video vazifalar (oy)</span><b>{d.agent.video_oy ?? '—'}</b></div>
            <span class="tiny mut">Obuna limiti Anthropic tomonidan — bu yerda faqat sarf.</span></section>
          <section class="card p col gap8"><b class="row" style="gap:8px"><Ic n="zap" s={16} />Neon baza</b>
            <div class="between small"><span>{d.neon.mb} MB / {d.neon.limitMb} MB</span><span class="mut">{d.neon.foiz}%</span></div><Bar p={d.neon.foiz} />
            <span class="tiny mut">Bepul tarif: 1 GB.</span></section>
        </div>
        <section class="card p col gap8"><b class="row" style="gap:8px"><Ic n="insta" s={16} />Zernio · {d.zernio.limit}</b>
          <div class="grid3" style="gap:6px">{d.zernio.loyihalar.map((b) => <div class="between small"><span class="row" style="gap:6px"><Nuqta r={b.rang} />{b.nom}{!b.ulangan && <span class="tiny mut"> (ulanmagan)</span>}</span><span class="mut">shu oy {b.joylandi_oy} post</span></div>)}</div></section>
      </section>
    </div>
  );
}

function ManbaKarta({ m }) {
  const foiz = m.jami_max ? Math.round(((m.jami_max - m.jami_qolgan) / m.jami_max) * 100) : 0;
  const oyna = m.oyna === 60 ? 'daqiqa' : m.oyna === 3600 ? 'soat' : '';
  return (
    <section class="card p col gap10">
      <div class="between"><b>{m.nom}</b><span class="pill">{m.kalit_soni ? `${m.kalit_soni} kalit` : 'kalitsiz'}</span></div>
      <span class="tiny mut">{m.nima} · {m.limit}</span>
      {m.jami_max > 0 && <div class="col gap4"><div class="between small"><span>Shu {oyna}da qoldi: <b>{m.jami_qolgan}</b> / {m.jami_max}</span><span class="mut">{foiz}% ishlatildi</span></div><Bar p={foiz} /></div>}
      {m.kalitlar.length > 0 && <div class="col gap4">{m.kalitlar.map((k) => <div class="between tiny">
        <span class="row" style="gap:6px"><span class={'pill ' + (k.holat == null ? '' : k.holat === 200 ? 'ok' : k.holat === 429 ? 'warn' : 'bad')}>{k.kalit}-kalit</span>{k.oxirgi && <span class="mut">{nisbiy(k.oxirgi)}</span>}</span>
        <span class="mut">{k.qolgan}/{k.max} qoldi</span></div>)}</div>}
      <div class="grid3" style="gap:4px">
        <div class="col"><span class="tiny mut">Bugun so‘rov</span><b class="small">{m.bugun.sorov}</b></div>
        <div class="col"><span class="tiny mut">Keshdan</span><b class="small">{m.bugun.kesh}</b></div>
        <div class="col"><span class="tiny mut">Ishlatildi</span><b class="small">{m.bugun.ishlatildi}</b></div>
      </div>
      {m.bugun.lim > 0 && <span class="tiny" style="color:var(--warn)">Bugun {m.bugun.lim} marta limitga urildi — keyingi kalitga o‘tildi.</span>}
      <span class="tiny mut">{m.izoh}</span>
    </section>
  );
}
