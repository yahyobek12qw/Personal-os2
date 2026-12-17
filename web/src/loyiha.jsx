// Loyiha xotirasi: profil (Opus tahlili), egasining qoidalari, tanlovlar, trendlar, videolar, natijalar.
// Chat va Opus agenti ssenariy/video oldidan shu yerdagi ma'lumotga tayanadi.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, ot, rang, brendlarYukla } from './lib.js';
import { Ic, Skel, Empty, useStore, md, Modal } from './ui.jsx';
import { LoyihaStat } from './boshqa.jsx';
import { TurTanlov } from './turtanlov.jsx';
import { VIDEO_TURLAR, USTUNLAR, TUR_MAP, turFormatlar } from '../../lib/turlar.ts';
import { USLUBLAR_2D as USLUBLAR, USLUB_MAP, uslubRasm } from '../../lib/uslublar.ts';

const TUR = { qoida: ['Egasining qoidalari', 'clay'], profil: ['Profil', 'clay'], tanlov: ['Tanlovlar', 'blue'], fikr: ['Fikrlar', 'blue'], saboq: ['Saboqlar', 'ok'], natija: ['Natijalar', 'ok'], tahlil: ['Tahlil', 'ok'], trend: ['Trendlar', 'vio'], ssenariy: ['Ssenariy variantlari', ''], video: ['Videolar', ''], post: ['Joylangan', ''], niyat: ['Agent niyatlari', 'vio'], kerak: ['Agentga kerak', 'warn'] };
const PROFIL = [['til', 'Til'], ['auditoriya', 'Auditoriya'], ['janr', 'Janr'], ['format', 'Format'], ['uzunlik', 'Uzunlik'], ['ovoz', 'Ovoz'], ['uslub', 'Uslub'], ['dvigatel', 'Dvigatel'], ['ishlagan', 'Ishlagan'], ['ishlamagan', 'Ishlamagan'], ['maqsad', 'Maqsad'], ['chastota', 'Chastota']];

// Loyiha bo'limining «Xotira» tabi: Opus tahlili, profil, xotira yozuvlari (qoida, fikr, saboq, trend, tanlov…)
export function XotiraQism({ b }) {
  const bid = b.id;
  const [d, setD] = useState(null);
  const [yangi, setYangi] = useState('');
  const [tur, setTur] = useState('qoida');
  const [tah, setTah] = useState(null);
  const yukla = () => api('xotira', { brend_id: bid }).then(setD).catch((e) => { xato(e); setD({ items: [], profil: null }); });
  useEffect(() => { yukla(); }, [bid]);
  const qosh = async (e) => { e.preventDefault(); if (!yangi.trim()) return; try { await api('xotiraQosh', { brend_id: bid, tur, matn: yangi }); setYangi(''); toast('Xotiraga yozildi'); yukla(); } catch (er) { xato(er); } };
  const ochir = async (x) => { if (!confirm('Bu yozuv o‘chirilsinmi?')) return; try { await api('xotiraOchir', { id: x.id }); yukla(); } catch (e) { xato(e); } };
  const tahlil = async () => { try { const r = await api('loyihaTahlili', { brend_id: bid }); setTah(r.agent_id); toast(`Opus tahlili navbatda (#${r.agent_id}) — xotira o‘zi yangilanadi`); } catch (e) { xato(e); } };
  const guruh = d ? Object.keys(TUR).map((t) => [t, d.items.filter((x) => x.tur === t)]).filter(([, l]) => l.length) : [];
  const p = d?.profil || {};
  return (
    <>
      <div class="between wrap" style="gap:8px;margin-bottom:12px">
        <div class="small mut" style="max-width:640px">Chat va Opus har ssenariy oldidan shularni o‘qiydi. Bu loyihaning xotirasi boshqasiga aralashmaydi.</div>
        <button class="btn clay" disabled={!!tah} onClick={tahlil}><Ic n="spark" s={15} />{tah ? `Tahlil #${tah} navbatda` : 'Opus bilan tahlil'}</button>
      </div>
      <section class="card p20 col gap8">
        <div class="between"><h2>Profil</h2>{p.yangilangan && <span class="tiny mut">{String(p.yangilangan).slice(0, 10)}</span>}</div>
        {!d ? <Skel h={80} /> : !d.profil ? <div class="small mut">Hali yo‘q. «Opus bilan tahlil» — postlar natijasidan til, auditoriya, format, nima ishlagani aniqlanadi. Birinchi ssenariy so‘rovida ham o‘zi to‘ldiriladi.</div>
          : <div class="kv">{PROFIL.filter(([k]) => p[k]).map(([k, n]) => <><span class="mut small">{n}</span><span class="small">{String(p[k])}</span></>)}</div>}
      </section>
      <section class="card p20 col gap12" style="margin-top:16px">
        <h2>Xotira</h2>
        <form class="row wrap" style="gap:8px" onSubmit={qosh}>
          <select class="inp" style="width:auto" value={tur} onChange={(e) => setTur(e.target.value)}><option value="qoida">Qoida</option><option value="fikr">Fikr</option><option value="saboq">Saboq</option><option value="trend">Trend</option></select>
          <input class="inp grow" style="min-width:180px" placeholder="Masalan: «Hikoyachi ovozi xotirjam erkak, oxirida savol bilan tugasin»" value={yangi} onInput={(e) => setYangi(e.target.value)} />
          <button class="btn pri">Qo‘shish</button>
        </form>
        {!d ? <Skel h={120} /> : !guruh.length ? <Empty>Xotira bo‘sh. Ssenariy so‘raganingizda, tanlaganingizda va video tayyor bo‘lganda o‘zi to‘ladi.</Empty> : guruh.map(([t, l]) => (
          <div class="col" style="gap:4px">
            <div class="lab">{TUR[t][0]} · {l.length}</div>
            {l.map((x) => <div class="kunli"><span class={'pill ' + TUR[t][1]} style="flex:none">{x.sana.slice(5, 10)}</span><span class="grow small" style="min-width:0;word-break:break-word">{x.matn}</span><span class="tiny mut" style="flex:none">{x.manba}</span><button class="ib" style="width:28px;height:28px;flex:none" title="O‘chirish" onClick={() => ochir(x)}><Ic n="trash" s={13} /></button></div>)}
          </div>))}
      </section>
    </>
  );
}

// ======================= PASPORT (v3: til, bozor, 2 platforma, hafta kuni, brend uslubi) =======================
const KUNLAR = ['', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export function Pasport({ s }) {
  const br = s.brend || {};
  const sh = br.f ? [...new Set(Object.values(br.f))] : [];
  return (
    <section class="card p20 col gap8" style="margin-top:16px">
      <div class="between"><h2>Pasport va uslub</h2><span class="tiny mut">Yakshanba — tahlil kuni</span></div>
      <div class="kv">
        <span class="mut small">Til</span><span class="small">{s.til === 'en' ? 'Ingliz' : 'O‘zbek (lotin)'}</span>
        <span class="mut small">Bozor</span><span class="small">{s.bozor || '—'}</span>
        <span class="mut small">Platformalar</span><span class="small">{(s.platformalar || []).join(' + ') || '—'}</span>
        <span class="mut small">Video kuni</span><span class="small">{KUNLAR[s.kun] || '—'}{s.vaqt ? ` · ${s.vaqt} (Toshkent)` : ''} · haftasiga 1</span>
        {s.tarjima_manba && <><span class="mut small">Manba</span><span class="small">Qurilish Global videolarining o‘zbekcha versiyasi</span></>}
        <span class="mut small">Mavzular</span><span class="small">{(s.mavzular || []).join(', ') || 'hammasi'}</span>
        <span class="mut small">Shriftlar</span><span class="small">{sh.join(' · ') || '—'}</span>
        <span class="mut small">Ranglar</span><span class="row" style="gap:6px">{[br.r?.ak, br.r?.ak2].filter(Boolean).map((c) => <i title={c} style={`width:22px;height:22px;border-radius:6px;background:${c};display:inline-block;border:1px solid #0002`} />)}</span>
        {s.ovoz && <><span class="mut small">Ovoz</span><span class="small">{s.ovoz}</span></>}
      </div>
    </section>
  );
}

// ======================= AVTONOM MENEJER =======================
export function Menejer({ b }) {
  const [d, setD] = useState(null);
  const [band, setBand] = useState(false);
  const [nat, setNat] = useState(null);
  const yukla = () => api('menejer').then(setD).catch(() => setD({ loyihalar: [], jurnal: [] }));
  useEffect(() => { yukla(); }, [b.id]);
  const m = d?.loyihalar.find((x) => x.id === b.id);
  const yoz = async (x) => { try { await api('sozlamaYoz', { brend_id: b.id, ...x }); await yukla(); toast(x.menejer === true ? 'Menejer yoqildi — har kuni 08:00 da tekshiradi' : x.menejer === false ? 'Menejer o‘chirildi' : 'Saqlandi'); } catch (e) { xato(e); } };
  const hozir = async () => { setBand(true); try { const r = await api('menejerIshga', { brend_id: b.id }); setNat(r.loyihalar?.[0] || null); toast('Tekshirildi — hisobot Telegram’ga ham yuborildi'); yukla(); } catch (e) { xato(e); } setBand(false); };
  const [nb, setNb] = useState(false);
  const notion = async () => { setNb(true); try { const r = await api('notionYoz', { brend_id: b.id }); toast('Notion sahifasi yangilandi'); if (r.url) window.open(r.url, '_blank', 'noopener'); } catch (e) { xato(e); } setNb(false); };
  const jur = (d?.jurnal || []).filter((x) => x.brend_id === b.id).slice(0, 6);
  return (
    <section class="card p20 col gap12" style="margin-top:16px">
      <div class="between wrap" style="gap:8px"><h2 class="row" style="gap:8px"><Ic n="brain" s={18} />Avtonom menejer</h2>
        {m && <div class="seg"><button class={!m.menejer ? 'on' : ''} onClick={() => yoz({ menejer: false })}>O‘chiq</button><button class={m.menejer ? 'on' : ''} onClick={() => yoz({ menejer: true })}>Yoqiq</button></div>}</div>
      <div class="small mut">Har kuni 08:00 da shu loyihani o‘zi ko‘rib chiqadi: haftalik reja yo‘q bo‘lsa — Opus’ga buyuradi; reja tugasa — natijani tahlil qildiradi; kalendarda 2 kun ichida band bo‘lsa — ssenariy variantlarini oldindan buyuradi; tayyor, lekin joylanmagan videolarni eslatadi. Hisobot Telegram’ga keladi. {b.rejim === 'toliq' ? <b>To‘liq avtonom: variantni o‘zi tanlaydi va videoni o‘zi joylaydi.</b> : <b>Post faqat siz bosganda chiqadi.</b>}{b.rejim === 'avtonom' || b.rejim === 'toliq' ? ' Avtonom rejimda menejer tuzgan reja o‘zi tasdiqlanib kalendarga tushadi.' : ' Nazorat rejimida reja ham sizning tasdig‘ingizni kutadi.'}</div>
      {m && <div class="row wrap" style="gap:8px;align-items:center">
        <label class="row small" style="gap:6px"><span class="mut">Kuniga Opus ishi</span><select class="inp" style="width:auto;min-height:32px;padding:3px 26px 3px 8px" value={m.limit} onChange={(e) => yoz({ menejer_limit: Number(e.target.value) })}>{[0, 1, 2, 3].map((n) => <option value={n}>{n === 0 ? '0 — faqat hisobot' : n}</option>)}</select></label>
        <button class="btn sm" disabled={band} onClick={hozir}>{band ? <span class="spin" /> : <Ic n="refresh" s={14} />}Hozir tekshir</button>
        {m.suhbat && <a class="btn sm ghost" href={'#/chat/' + m.suhbat}><Ic n="chat" s={14} />Menejer chati</a>}
        <button class="btn sm ghost" disabled={nb} onClick={notion}>{nb ? <span class="spin" /> : <Ic n="page" s={14} />}Notion’ga yozish</button>
      </div>}
      {nat && <div class="zj-k small col gap4">{[...nat.boshlandi.map((x) => '▶️ ' + x), ...nat.qatorlar].map((x) => <div dangerouslySetInnerHTML={{ __html: x }} />)}</div>}
      {jur.length > 0 && <div class="col" style="gap:4px"><div class="lab">Oxirgi ishlar</div>{jur.map((x) => <div class="kunli"><span class="pill" style="flex:none">{x.sana.slice(5)}</span><span class="grow tiny" style="min-width:0;word-break:break-word">{x.amal === 'tekshiruv' ? '' : <b>{x.amal}{x.agent_id ? ` #${x.agent_id}` : ''} · </b>}{x.matn}</span></div>)}</div>}
    </section>
  );
}

// ======================= REJALAR =======================
const DAVR = { hafta: 'Hafta', oy: 'Oy', yil: 'Yil' };
const HOLAT = { qoralama: ['Qoralama — tasdiq kutyapti', 'blue'], faol: ['Faol', 'ok'], tugadi: ['Tugagan', ''], bekor: ['Bekor', ''] };
const HOLATI = { yaxshi: ['🟢 Reja bo‘yicha', 'ok'], orqada: ['🟡 Biroz orqada', 'clay'], xavf: ['🔴 Ancha orqada', 'clay'], nomalum: ['⚪ Ma’lumot kam', ''] };

export function Rejalar({ bid }) {
  const [d, setD] = useState(null);
  const [yangi, setYangi] = useState(null);
  const [izoh, setIzoh] = useState('');
  const [band, setBand] = useState(false);
  const [och, setOch] = useState(null);
  const yukla = () => api('rejalar', { brend_id: bid }).then(setD).catch((e) => { xato(e); setD({ items: [] }); });
  useEffect(() => { yukla(); }, [bid]);
  const buyur = async () => { setBand(true); try { const r = await api('rejaBuyurtma', { brend_id: bid, davr: yangi, izoh }); toast(`Opus ${DAVR[yangi].toLowerCase()} rejasini tuzyapti (#${r.agent_id}) — tayyor bo‘lsa Telegram’ga xabar keladi`); setYangi(null); setIzoh(''); } catch (e) { xato(e); } setBand(false); };
  return (
    <section class="card p20 col gap12" style="margin-top:16px">
      <div class="between wrap" style="gap:8px"><h2>Rejalar</h2>
        <div class="row wrap" style="gap:6px">{Object.entries(DAVR).map(([k, n]) => <button class={'btn sm' + (yangi === k ? ' clay' : '')} onClick={() => setYangi(yangi === k ? null : k)}><Ic n="plus" s={13} />{n}</button>)}</div></div>
      {yangi && <div class="zj-k col gap8">
        <div class="small"><b>{DAVR[yangi]}lik reja</b> — Opus loyiha xotirasi, statistikasi va trendlardan o‘lchanadigan maqsadlar va kalendar bandlarini tuzadi. Siz tasdiqlaysiz — bandlar kalendarga tushadi.</div>
        <textarea class="inp" rows={2} placeholder="Talablaringiz (ixtiyoriy): «haftada 4 ta Shorts», «obunachini 100 ga yetkazish», «yangi seriya»…" value={izoh} onInput={(e) => setIzoh(e.target.value)} />
        <div class="row gap4"><button class="btn sm clay" disabled={band} onClick={buyur}>{band ? <span class="spin" /> : <Ic n="spark" s={13} />}Opus’ga topshirish</button><button class="btn sm ghost" onClick={() => setYangi(null)}>Bekor</button></div>
      </div>}
      {!d ? <Skel h={90} /> : !d.items.length ? <Empty>Reja yo‘q. «+ Hafta» bilan boshlang yoki menejerni yoqing — o‘zi tuzdiradi.</Empty>
        : d.items.map((r) => <RejaQator r={r} och={och === r.id} setOch={(v) => setOch(v ? r.id : null)} yangila={yukla} />)}
    </section>
  );
}

function RejaQator({ r, och, setOch, yangila }) {
  const [t, setT] = useState(null);
  const [band, setBand] = useState(false);
  useEffect(() => { if (och && !t) api('reja', { id: r.id }).then(setT).catch(xato); }, [och]);
  const h = HOLAT[r.holat] || [r.holat, ''];
  const x = t || r;
  const amal = async (nom, ext = {}, ok = '') => { setBand(true); try { const res = await api(nom, { id: r.id, ...ext }); if (res?.xato) throw new Error(res.xato); toast(ok || 'Bajarildi'); setT(null); await yangila(); } catch (e) { xato(e); } setBand(false); };
  const qolda = async (i, m) => { const v = prompt(`«${m.nom}» — hozirgi qiymat:`, m.hozir ?? ''); if (v == null || v === '') return; await amal('maqsadYangila', { i, hozir: Number(String(v).replace(/[^\d.]/g, '')) }, 'Yangilandi'); };
  return (
    <div class="zj-k col gap8">
      <button class="col" style="gap:6px;align-items:stretch;background:none;border:0;padding:0;text-align:left;color:inherit;cursor:pointer;width:100%" onClick={() => setOch(!och)}>
        <span class="between" style="gap:8px;align-items:flex-start"><b style="min-width:0">{DAVR[r.davr]} · {r.nom}</b><Ic n={och ? 'down' : 'chev'} s={14} /></span>
        <span class="row wrap" style="gap:6px;align-items:center"><span class={'pill ' + h[1]}>{h[0]}</span>{r.holati && r.holat === 'faol' && <span class={'pill ' + HOLATI[r.holati][1]}>{HOLATI[r.holati][0]}</span>}<span class="tiny mut">{r.bosh} … {r.oxir}{r.bandlar_jami != null ? ` · kalendar ${r.bandlar_chiqdi}/${r.bandlar_jami}` : ` · ${r.bandlar_soni} band`}</span></span>
      </button>
      {r.umumiy_foiz != null && <div class="col" style="gap:3px"><div class="bar"><i style={`width:${r.umumiy_foiz}%`} /></div><span class="tiny mut">Bajarildi {r.umumiy_foiz}% · vaqt o‘tdi {r.vaqt_foiz}%</span></div>}
      {(x.maqsadlar || []).length > 0 && <div class="col" style="gap:6px">{x.maqsadlar.map((m, i) => (
        <div class="col" style="gap:2px">
          <div class="between small" style="gap:6px"><span>🎯 {m.nom}</span><span class="mono tiny">{m.hozir != null ? Number(m.hozir).toLocaleString('uz') : '—'} / {Number(m.maqsad).toLocaleString('uz')}{m.birlik || ''}{(r.holat === 'faol' && !m.avto) ? <button class="btn sm ghost" style="min-height:22px;padding:0 6px;margin-left:4px" onClick={() => qolda(i, m)}>✎</button> : null}</span></div>
          {m.foiz != null && <div class="bar" style="height:4px"><i style={`width:${m.foiz}%;background:var(--ok, #3a8)`} /></div>}
        </div>))}</div>}
      {och && <>
        {!t ? <Skel h={60} /> : <>
          {t.matn && <div class="msg m small" dangerouslySetInnerHTML={{ __html: md(t.matn) }} />}
          {r.holat === 'qoralama' && (t.bandlar || []).length > 0 && <div class="col" style="gap:3px"><div class="lab">Kalendarga tushadi · {t.bandlar.length}</div>{t.bandlar.map((b) => <div class="small row" style="gap:6px;align-items:baseline"><span class="mono tiny mut" style="min-width:74px">{b.sana || 'sanasiz'}</span><span class="grow">{TUR_MAP[b.tur] ? TUR_MAP[b.tur].emoji + ' ' : ''}{b.nom}{b.izoh ? <span class="tiny mut"> · {b.izoh}</span> : null}</span></div>)}</div>}
          {(t.kalendar || []).length > 0 && <div class="col" style="gap:3px"><div class="lab">Kalendarda</div>{t.kalendar.map((k) => <a class="small row" style="gap:6px;align-items:baseline;color:inherit" href={'#/kontent/' + k.id}><span class="mono tiny mut" style="min-width:74px">{k.sana || 'sanasiz'}</span><span class="grow">{k.nom}</span><span class={'pill' + (k.holat === 'chiqdi' ? ' ok' : '')}>{k.holat}</span></a>)}</div>}
          {t.tahlil && <><div class="lab">Tahlil</div><div class="msg m small" dangerouslySetInnerHTML={{ __html: md(t.tahlil) }} /></>}
        </>}
        <div class="row wrap gap4">
          {r.holat === 'qoralama' && <button class="btn sm clay" disabled={band} onClick={() => amal('rejaTasdiq', {}, 'Reja faol — bandlar kalendarda')}><Ic n="check" s={13} />Tasdiqlash — kalendarga</button>}
          {(r.holat === 'faol' || r.holat === 'tugadi') && <button class="btn sm" disabled={band} onClick={() => amal('rejaTahlil', {}, 'Opus natijani tahlil qilyapti — saboqlar xotiraga yoziladi')}><Ic n="spark" s={13} />Natijani tahlil qilish</button>}
          {r.holat !== 'bekor' && r.holat !== 'tugadi' && <button class="btn sm ghost" disabled={band} onClick={() => confirm('Reja bekor qilinsinmi? Boshlanmagan bandlar ham bekor bo‘ladi.') && amal('rejaHolat', { holat: 'bekor' }, 'Bekor qilindi')}>Bekor qilish</button>}
        </div>
      </>}
    </div>
  );
}

// ======================= VIDEO TURLARI (loyiha bo'yicha) =======================
// Egasi shu loyihada qaysi turlar ishlatilishini belgilaydi; Opus ssenariy va reja tuzishda faqat shulardan tanlaydi.
export function Turlar({ b }) {
  const [stat, setStat] = useState(null);
  const [tah, setTah] = useState(false);
  const [och, setOch] = useState(null); // tanlagich: { tur }
  const [band, setBand] = useState(false);
  useEffect(() => { setStat(null); api('turStat', { brend_id: b.id }).then((r) => setStat(r.items)).catch(() => setStat([])); }, [b.id]);
  const yoq = Array.isArray(b.turlar) ? b.turlar : [];
  const hammasi = !yoq.length;
  const saqla = async (l) => { setBand(true); try { await api('sozlamaYoz', { brend_id: b.id, turlar: l }); await brendlarYukla(); } catch (e) { xato(e); } setBand(false); };
  const tog = (id) => { const bor = hammasi ? VIDEO_TURLAR.map((t) => t.id) : yoq; const l = bor.includes(id) ? bor.filter((x) => x !== id) : [...bor, id]; if (!l.length) return toast('Kamida bitta tur qolsin'); saqla(l.length === VIDEO_TURLAR.length ? [] : l); };
  const sm = Object.fromEntries((stat || []).map((x) => [x.id, x]));
  const yaxshi = (stat || []).filter((x) => x.korish != null).sort((a, c) => c.korish - a.korish).slice(0, 3);
  // Ko'rish rejimida faqat yoqilganlar; «Tahrirlash»da hammasi (belgilash bilan)
  const korinadi = (t) => tah || hammasi || yoq.includes(t.id);
  return (
    <section class="card p20 col gap12" style="margin-top:16px">
      <div class="between wrap" style="gap:8px"><h2>Video turlari</h2>
        <div class="row wrap" style="gap:6px"><button class="btn sm clay" onClick={() => setOch({ tur: undefined })}><Ic n="film" s={14} />Video buyurtma</button><button class="btn sm ghost" onClick={() => setTah(!tah)}>{tah ? 'Tayyor' : 'Tahrirlash'}</button></div></div>
      <div class="small mut">{hammasi ? `Hamma ${VIDEO_TURLAR.length} ta tur ruxsat.` : `${yoq.length} ta tur yoqilgan.`} Opus ssenariy variantlari va rejani faqat shu turlardan tuzadi; har variant boshqa turda bo‘ladi — qaysi tur ishlashini natijadan ko‘rasiz.</div>
      {yaxshi.length > 0 && <div class="zj-k small"><b>Eng yaxshi ishlagan turlar</b>{yaxshi.map((x) => <span>{x.emoji} {x.nom} — o‘rtacha {Number(x.korish).toLocaleString('uz')} ko‘rish ({x.olchandi} ta post)</span>)}</div>}
      {Object.entries(USTUNLAR).map(([k, n]) => { const l = VIDEO_TURLAR.filter((t) => t.ustun === k && korinadi(t)); if (!l.length) return null; return (
        <div class="col" style="gap:6px"><div class="lab">{n}</div>
          <div class="tt-grid">{l.map((t) => { const on = hammasi || yoq.includes(t.id); const x = sm[t.id]; return (
            <div class={'tt-k' + (on ? '' : ' off')}>
              <span class="tt-e">{t.emoji}</span>
              <span class="col grow" style="min-width:0;gap:1px"><b class="ell">{t.nom}</b><span class="tiny mut ell2">{t.qisqa}</span>
                <span class="tiny mut">{turFormatlar(t).map((f) => (f === 'uzun' ? '16:9' : '9:16')).join(' · ')}{x ? ` · ${x.video} video${x.joylandi ? `, ${x.joylandi} joylangan` : ''}${x.korish != null ? ` · ~${Number(x.korish).toLocaleString('uz')} ko‘rish` : ''}` : stat ? ' · hali sinalmagan' : ''}</span></span>
              {tah ? <button class={'chk' + (on ? ' on' : '')} disabled={band} onClick={() => tog(t.id)} aria-label={on ? 'O‘chirish' : 'Yoqish'}>{on && <Ic n="check" s={13} w={2.6} />}</button>
                : on && <button class="ib" title="Shu turda video" onClick={() => setOch({ tur: t.id })}><Ic n="chev" s={15} /></button>}
            </div>); })}</div>
        </div>); })}
      {tah && !hammasi && <button class="btn sm ghost" style="align-self:flex-start" disabled={band} onClick={() => saqla([])}>Hammasini yoqish</button>}
      {och && <TurTanlov brend={b.id} tur={och.tur} yop={() => setOch(null)} />}
    </section>
  );
}

// ======================= VIZUAL USLUBLAR (loyiha bo'yicha) =======================
// Videoning ko'rinishi: 2D, Blender, stickman, qog'oz, akvarel… Opus faqat yoqilganlardan tanlaydi (bo'sh — hammasi).
export function Uslublar({ b }) {
  const [tah, setTah] = useState(false);
  const [och, setOch] = useState(null); // { uslub }
  const [kor, setKor] = useState(null); // katta namuna
  const [band, setBand] = useState(false);
  const yoq = Array.isArray(b.uslublar) ? b.uslublar : [];
  const hammasi = !yoq.length;
  const saqla = async (l) => { setBand(true); try { await api('sozlamaYoz', { brend_id: b.id, uslublar: l }); await brendlarYukla(); } catch (e) { xato(e); } setBand(false); };
  const tog = (id) => { const bor = hammasi ? USLUBLAR.map((u) => u.id) : yoq; const l = bor.includes(id) ? bor.filter((x) => x !== id) : [...bor, id]; if (!l.length) return toast('Kamida bitta uslub qolsin'); saqla(l.length === USLUBLAR.length ? [] : l); };
  const list = USLUBLAR.filter((u) => tah || hammasi || yoq.includes(u.id));
  return (
    <section class="card p20 col gap12" style="margin-top:16px">
      <h2>Vizual</h2>
      <div class="row gap12" style="align-items:flex-start">
        <img src={uslubRasm('real')} alt="" style="width:72px;border-radius:10px;flex:none" loading="lazy" />
        <div class="col gap8 small"><span>Har video boshida chat so‘raydi: <b>{USLUB_MAP.real.emoji} Real media</b> (haqiqiy surat va video, loyiha brendbuki §4) yoki <b>🎨 2D</b> (pastdagi uslublar).</span>
          <span class="tiny mut">Real media manbalari: Pixabay, Unsplash, Openverse, Mixkit, Commons, arxiv — Tahlil → Resurslar.</span></div>
      </div>
      <div class="between wrap" style="gap:8px"><h3>🎨 2D uslublari</h3>
        <button class="btn sm ghost" onClick={() => setTah(!tah)}>{tah ? 'Tayyor' : 'Tahrirlash'}</button></div>
      <div class="small mut">{hammasi ? `Hamma ${USLUBLAR.length} ta uslub ruxsat.` : `${yoq.length} ta uslub yoqilgan.`} Standart — aralash: har videoda 3–5 uslub, Opus har sahnaga mazmuniga mos uslubni yoqilganlar orasidan tanlaydi (auditoriya bir xillikdan zerikmasin). Bosing — namuna va butun video shu uslubda buyurtma.</div>
      <div class="us-grid">{list.map((u) => { const on = hammasi || yoq.includes(u.id); return (
        <div class={'us-k us-g' + (on ? '' : ' off')}>
          <button class="us-imb" onClick={() => (tah ? tog(u.id) : setKor(u))} aria-label={u.nom}><img class="us-im" src={uslubRasm(u.id)} alt="" loading="lazy" /></button>
          {tah && <button class={'chk us-chk' + (on ? ' on' : '')} disabled={band} onClick={() => tog(u.id)} aria-label={on ? 'O‘chirish' : 'Yoqish'}>{on && <Ic n="check" s={13} w={2.6} />}</button>}
          <span class="us-n">{u.emoji} {u.nom}</span>
          <span class="tiny mut">{u.formatlar.map((f) => (f === 'uzun' ? '16:9' : '9:16')).join(' · ')} · {u.dvigatel === 'blender' ? 'Blender' : u.dvigatel === 'stickman' ? 'Stickman' : '2D'}</span>
        </div>); })}</div>
      {tah && !hammasi && <button class="btn sm ghost" style="align-self:flex-start" disabled={band} onClick={() => saqla([])}>Hammasini yoqish</button>}
      {kor && <Modal title={`${kor.emoji} ${kor.nom}`} onClose={() => setKor(null)} foot={<div class="between wrap" style="gap:8px"><span class="tiny mut">{kor.formatlar.length === 1 ? 'Faqat Shorts 9:16' : 'Shorts va uzun 16:9'}</span><button class="btn clay" onClick={() => { setOch({ uslub: kor.id }); setKor(null); }}><Ic n="film" s={14} />Shu uslubda video</button></div>}>
        <div class="us-katta"><img src={uslubRasm(kor.id)} alt="" /><div class="col gap8 small"><span>{kor.qisqa}.</span><span class="tiny"><span class="mut">Mos turlar:</span> {kor.mos.map((t) => (TUR_MAP[t] ? `${TUR_MAP[t].emoji} ${TUR_MAP[t].nom}` : t)).join(', ')}</span><span class="tiny"><span class="mut">Qanday yasaladi:</span> {kor.tayyorlash}</span>{kor.cheklov && <span class="tiny mut">⚠️ {kor.cheklov}</span>}</div></div>
      </Modal>}
      {och && <TurTanlov brend={b.id} uslub={och.uslub} yop={() => setOch(null)} />}
    </section>
  );
}
