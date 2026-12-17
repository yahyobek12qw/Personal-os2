// «Avtonom agent» — bosh menyudagi bo'lim: har loyiha bo'yicha agent nima qildi, maqsadlari, hozir nima qilyapti,
// keyingi qadamlari, nimani o'zgartirmoqchi (vizual, ovoz, uslub, hook…) va unga nima kerak. Bitta kontent-meyker hisoboti.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, rang, nisbiy, LS, toast, set, store } from './lib.js';
import { Ic, Skel, Empty, md } from './ui.jsx';

const REJIM = { toliq: ['🤖 To‘liq avtonom', 'clay'], avtonom: ['⚡ Yarim avtonom', 'blue'], nazorat: ['🛂 Qo‘lda', ''] };
const HOLATI = { yaxshi: ['Reja bo‘yicha', 'ok'], orqada: ['Orqada', 'warn'], xavf: ['Xavf', 'bad'], nomalum: ['—', ''] };
const DAVR = { yil: 'Yillik maqsad', oy: 'Oylik reja', hafta: 'Haftalik reja' };
const TEG = { vizual: ['🎨', 'Vizual'], ovoz: ['🎙', 'Ovoz'], uslub: ['✨', 'Uslub'], hook: ['🪝', 'Hook'], mavzu: ['💡', 'Mavzu'], format: ['📐', 'Format'], vaqt: ['🕒', 'Vaqt'], tur: ['🎞', 'Video turi'], uzunlik: ['⏱', 'Uzunlik'] };
const USLUB_TUR = { ovoz: 'Ovoz', vizual: 'Vizual', matn: 'Matn', ssenariy: 'Ssenariy', montaj: 'Montaj' };
// Zanjirdagi holat (avtopilot belgisi) — oddiy tilda
const AVTO_HOLAT = (a) => (a === 'pauza_bekor' ? '⏸ rejali post bekor qilingan (pauza)' : a.startsWith('tekshiruvda') ? '🔍 nazoratda' : a === 'qayta' ? '↩️ qayta yasalmoqda' : a === 'rad' ? '❌ nazoratdan o‘tmadi' : a.startsWith('video:') ? `🎬 video yasalmoqda #${a.split(':')[1]}` : a.startsWith('almashtirildi:') ? `🔁 o‘rniga #${a.split(':')[1]}` : a === 'bekor' ? '⏹ bekor qilindi' : a === 'ochirildi' ? '🗑 o‘chirildi (siz tasdiqlagansiz)' : a === 'xato' ? '⚠️ xato — nazoratchi tuzatmoqda' : '');
const JURNAL_BELGI = { operator: '🛠', avto_ssenariy: '📝', reja: '🗓', audit: '🔎', ochirish: '🗑' };
// Jadval v6 (2026-11-26): oynalar serverda «Boshqaruv → Jadval» sozlamasidan hisoblanadi (lib/ritm.ts) — bu yerda faqat ko'rsatiladi.
export const CHASTOTA_MATN = { 6: '6 soatda 1', 12: '12 soatda 1', 24: 'har kuni 1', 48: '2 kunda 1', 72: '3 kunda 1', 168: 'haftada 1' };
const sanaF = (s) => (s ? `${s.slice(8, 10)}.${s.slice(5, 7)}` : '—');
const tegli = (m) => { const x = String(m || '').match(/^\s*\[([a-z_]+)\]\s*/i); return x ? [x[1].toLowerCase(), m.slice(x[0].length)] : [null, m]; };

export function AgentPanel() {
  const [d, setD] = useState(null);
  const [tan, setTan] = useState(Number(LS.g('sos-agent-l', '0')) || 0);
  const yukla = () => api('agentPanel').then((r) => { setD(r); set({ ochirSon: r.ochirish?.kutilmoqda?.length || 0 }); }).catch((e) => { xato(e); setD((x) => x || { loyihalar: [] }); });
  useEffect(() => { yukla(); const t = setInterval(yukla, 60000); return () => clearInterval(t); }, []);
  const l = d?.loyihalar || [];
  const p = l.find((x) => x.id === tan) || l[0];
  const tanla = (id) => { setTan(id); LS.s('sos-agent-l', String(id)); };
  return (
    <div class="page agentp">
      <div class="between wrap" style="gap:10px;margin-bottom:14px">
        <div class="col" style="gap:2px"><h1 class="row" style="gap:8px;margin:0"><Ic n="brain" s={22} />Avtonom agent</h1><span class="small mut">Har loyiha bo‘yicha: nima qildi, maqsadlari, hozir nima qilyapti, keyingi qadamlari va nimani o‘zgartirmoqchi.</span></div>
        <button class="btn sm ghost" onClick={yukla}><Ic n="refresh" s={14} />Yangilash</button>
      </div>
      {!d ? <Skel h={240} /> : !l.length ? <Empty>Loyiha yo‘q.</Empty> : <>
        <Tushuntirish />
        <SizdanKerak l={l} och={d.ochirish} yangila={yukla} tanla={tanla} />
        <Ritm l={l} oynalar={d.oynalar || []} joriy={d.joriy_oyna} tanla={tanla} />
        <div class="agent-tabs">{l.map((x) => { const r = rang(x.rang); const ish = (x.hozir || []).some((h) => h.holat === 'ishlanmoqda'); return (
          <button class={'agent-tab' + (p && p.id === x.id ? ' on' : '')} onClick={() => tanla(x.id)}>
            <i class="bdot" style={`background:${r.fg}`} /><span class="ell">{x.nom}</span>{x.avto_holat === 'pauza' ? <span class="tiny">⏸</span> : x.avto_holat === 'toxtat_taklifi' ? <span class="tiny">🛑</span> : ish ? <span class="avto-dot" title="Hozir ishlayapti" /> : x.rejim === 'toliq' ? <span class="tiny">🤖</span> : null}
          </button>); })}</div>
        {p && (p.xato ? <Empty>{p.xato}</Empty> : <Loyiha p={p} yangila={yukla} />)}
      </>}
    </div>
  );
}

// Qanday ishlaydi — bir qarashda (yopib qo'ysa bo'ladi)
function Tushuntirish() {
  const [ochiq, setOchiq] = useState(LS.g('sos-agent-tush', '1') === '1');
  const ot = () => { setOchiq(!ochiq); LS.s('sos-agent-tush', ochiq ? '0' : '1'); };
  return (
    <section class="card p20 col gap8 agent-tush" style="margin-bottom:14px">
      <button class="between agent-tush-b" onClick={ot}><b class="row" style="gap:8px"><Ic n="bulb" s={16} />Qanday ishlaydi?</b><Ic n={ochiq ? 'down' : 'chev'} s={14} /></button>
      {ochiq && <div class="agent-tush-g">
        <div class="col gap4"><b class="small">🛠 Ishlab chiqaruvchi agent</b><span class="small mut">Har to‘liq avtonom loyiha uchun: reja → ssenariy → namuna (loyihaning tasdiqlangan uslubi, 2 kadr, ovoz) → video va platformaga xos matnlar → joylash. Ritm — har loyiha uchun «Boshqaruv → Jadval» da (chastota, joylash vaqti); kun shu kungi videolar soniga teng oynalarga bo‘linadi, har oynada raqobatchi tekshiruvi.</span></div>
        <div class="col gap4"><b class="small">🔍 Nazoratchi agent</b><span class="small mut">Sizning o‘rningizda 3 bosqichda tekshiradi: ssenariyni tomoshabin ko‘zi bilan tanlaydi; 2 kadrni (matn, rang, emotsiya, nisha) ko‘radi va ovozni eshit.py bilan eshitadi; tayyor video va YouTube/Instagram matnlarini tekshiradi — o‘tmasa qaytaradi. Har 3 kunda loyiha o‘sishini raqobatchilar bilan solishtiradi.</span></div>
        <div class="col gap4"><b class="small">🙋 Siz</b><span class="small mut">Faqat «Sizdan kerak» ro‘yxatini bajarasiz (logo, banner, bio…) va «Bajardim» bosasiz. Agentlar kalendar, video yoki postni o‘chirmoqchi bo‘lsa — avval sizdan so‘raydi: «Ha, o‘chir» bosmaguningizcha hech narsa o‘chmaydi.</span></div>
      </div>}
    </section>
  );
}

const qoldi = (m) => { if (!m) return ''; const d = Math.round((new Date(m).getTime() - Date.now()) / 60000); return d < 0 ? 'muddat o‘tdi' : d < 60 ? `${d} daq qoldi` : d < 1440 ? `${Math.round(d / 60)} soat qoldi` : `${Math.round(d / 1440)} kun qoldi`; };

// O'chirishga ruxsat so'rovlari (egasi qarori, 2026-11-25): agentlar kalendar bandi, video yoki postni faqat shu yerda
// «Ha, o'chir» bosilgandan keyin o'chiradi. «Yo'q» — o'chmaydi va qayta so'ralmaydi; 72 soat javobsiz — so'rov eskiradi.
const OCH_HOLAT = { bajarildi: ['✅ O‘chirildi', 'ok'], qisman: ['⚠️ Qisman', 'warn'], xato: ['⚠️ Xato', 'bad'], rad: ['✋ Rad etildi', ''], eskirdi: ['⌛ Javobsiz qoldi', ''], bajarilmoqda: ['⏳ O‘chirilmoqda', 'warn'] };
const OCH_IKON = { kalendar: '🗓', video: '🎬', post: '📣', xotira: '🧠', reja: '🧭', sozlama: '⚙️' };
function OchirishSorovlar({ och, yangila, tanla }) {
  const [band, setBand] = useState(0);
  const [koproq, setKoproq] = useState({});
  const [tarix, setTarix] = useState(false);
  const kut = och?.kutilmoqda || [];
  const oxirgi = och?.oxirgi || [];
  // Telegram tugmasidan kelinganda (#/agent?ochir=ID) — o'sha so'rovga olib boradi
  useEffect(() => {
    const m = location.hash.match(/ochir=(\d+)/);
    if (!m || !kut.length) return;
    const el = document.getElementById('ochir-' + m[1]);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('on'); }
  }, [kut.length]);
  const qaror = async (s, q) => {
    if (q === 'ha' && !confirm(`${s.loyiha}: ${s.tur_nom} ${s.tur === 'sozlama' ? 'qo‘llansinmi?' : 'o‘chirilsinmi?\nQaytarib bo‘lmaydi.'}`)) return;
    setBand(s.id);
    try {
      const r = await api('ochirishQaror', { id: s.id, qaror: q });
      if (r.xato) toast(r.xato);
      else toast(q === 'yoq' ? 'Rad etildi — o‘chirilmaydi, agent qayta so‘ramaydi' : r.holat === 'bajarildi' ? `O‘chirildi: ${r.xulosa}` : `Natija: ${r.xulosa || r.holat}`);
      set({ ochirSon: Math.max(0, (store.ochirSon || 1) - 1) });
      await yangila();
    } catch (e) { xato(e); }
    setBand(0);
  };
  if (!kut.length && !oxirgi.length) return null;
  return <>
    {kut.map((s) => { const ob = s.obyektlar || []; const n = koproq[s.id] ? ob.length : 4; return (
      <div class="agent-row agent-row2 ochir-k" id={'ochir-' + s.id}>
        <span style="flex:none">🗑</span>
        <div class="col grow" style="gap:4px;min-width:0">
          <span class="small"><span class="pill" style="cursor:pointer" onClick={() => tanla(s.brend_id)}>{s.loyiha}</span> <b>{s.kim_nom}</b> {s.tur === 'sozlama' ? 'o‘zgartirishga' : 'o‘chirishga'} ruxsat so‘rayapti: <b>{OCH_IKON[s.tur]} {s.tur_nom}</b></span>
          <div class="col ochir-l">{ob.slice(0, n).map((o) => (
            <div class="row ochir-o">
              {o.muqova && <img src={o.muqova} alt="" loading="lazy" />}
              <span class="tiny grow" style="min-width:0">{o.sana && <span class="mut">{o.sana.slice(8, 10)}.{o.sana.slice(5, 7)} </span>}«{o.nom}»{o.holat && <span class="mut"> · {o.holat}</span>}{o.platformalar?.length ? <span class="mut"> · {o.platformalar.join(', ')}</span> : null}{o.havola && <> · <a href={o.havola} target="_blank" rel="noopener">ochish</a></>}{o.izoh && <span class="mut"> — {o.izoh}</span>}</span>
            </div>))}
            {ob.length > 4 && <button class="tiny mut" style="text-align:left" onClick={() => setKoproq({ ...koproq, [s.id]: !koproq[s.id] })}>{koproq[s.id] ? 'Yig‘ish' : `Yana ${ob.length - 4} ta`}</button>}
          </div>
          <span class="tiny"><b>Sabab:</b> {s.sabab}</span>
          <span class="tiny mut">{nisbiy(s.created_at)} · javob kutilmoqda ({qoldi(s.eskiradi)}) — siz «Ha» demaguningizcha hech narsa o‘chmaydi</span>
        </div>
        <div class="row" style="gap:6px;flex:none">
          <button class="btn sm danger" disabled={!!band} onClick={() => qaror(s, 'ha')}>{band === s.id ? <span class="spin" /> : <Ic n="trash" s={14} />}{s.tur === 'sozlama' ? 'Ha, qo‘lla' : 'Ha, o‘chir'}</button>
          <button class="btn sm" disabled={!!band} onClick={() => qaror(s, 'yoq')}>Yo‘q</button>
        </div>
      </div>); })}
    {oxirgi.length > 0 && <div class="col" style="gap:2px">
      <button class="tiny mut row" style="gap:4px;text-align:left" onClick={() => setTarix(!tarix)}><Ic n={tarix ? 'down' : 'chev'} s={12} />O‘chirish bo‘yicha oxirgi qarorlar ({oxirgi.length})</button>
      {tarix && oxirgi.map((s) => <div class="agent-row"><span class={'pill ' + (OCH_HOLAT[s.holat] || ['', ''])[1]} style="flex:none">{(OCH_HOLAT[s.holat] || [s.holat])[0]}</span><span class="tiny grow" style="min-width:0;overflow-wrap:anywhere"><b>{s.loyiha}</b> · {OCH_IKON[s.tur]} {s.tur_nom} · {s.kim_nom}{s.natija?.xulosa ? ` — ${s.natija.xulosa}` : ''}<span class="mut"> · {nisbiy(s.hal_at || s.created_at)}</span></span></div>)}
    </div>}
  </>;
}

// Sizdan kerak — barcha loyihalar bo'yicha egasi vazifalari (nazoratchi beradi) va to'xtatish takliflari
function SizdanKerak({ l, och, yangila, tanla }) {
  const [band, setBand] = useState(0);
  const vaz = l.flatMap((p) => (p.vazifalar || []).filter((v) => v.holat === 'ochiq').map((v) => ({ ...v, p })));
  const tox = l.filter((p) => p.avto_holat === 'toxtat_taklifi');
  const bajar = async (v) => { setBand(v.id); try { await api('egasiVazifaBajarildi', { id: v.id }); toast('Belgilandi — barchasi bajarilgach nazoratchi tekshiradi'); await yangila(); } catch (e) { xato(e); } setBand(0); };
  const qaror = async (p, q) => { if (q === 'toxtat' && !confirm(`«${p.nom}» to‘xtatilsinmi? Rejim «Qo‘lda»ga o‘tadi, agent bu loyihada ishlamaydi.`)) return; setBand(-p.id); try { await api('egasiQarori', { brend_id: p.id, qaror: q }); toast(q === 'toxtat' ? 'Loyiha to‘xtatildi' : 'Davom — nazoratchi qayta tekshiradi'); await yangila(); } catch (e) { xato(e); } setBand(0); };
  return (
    <section class={'card p20 col gap8 agent-kerak' + (vaz.length || tox.length || och?.kutilmoqda?.length ? ' bor' : '')} style="margin-bottom:14px">
      <div class="between wrap" style="gap:8px"><h2 class="row" style="gap:8px"><Ic n="inbox" s={17} />Sizdan kerak</h2><span class="tiny mut">{och?.kutilmoqda?.length ? 'Agentlar o‘chirishga ruxsat so‘rayapti — «Ha, o‘chir» yoki «Yo‘q».' : vaz.length || tox.length ? 'Nazoratchi bergan vazifalar — bajarib «Bajardim» bosing. Pauzadagi loyiha shularni kutadi.' : 'Hozircha hech narsa — agentlar o‘zi ishlayapti'}</span></div>
      <OchirishSorovlar och={och} yangila={yangila} tanla={tanla} />
      {tox.map((p) => <div class="agent-row agent-row2"><span style="flex:none">🛑</span><div class="col grow" style="gap:2px;min-width:0"><b class="small">{p.nom}: nazoratchi loyihani to‘xtatishni taklif qilmoqda</b><span class="tiny mut">{p.nazorat?.holat?.[0]?.xulosa || ''}</span></div><div class="row" style="gap:6px;flex:none"><button class="btn sm" disabled={!!band} onClick={() => qaror(p, 'davom')}>Davom</button><button class="btn sm danger" disabled={!!band} onClick={() => qaror(p, 'toxtat')}>To‘xtatish</button></div></div>)}
      {vaz.map((v) => <div class="agent-row agent-row2"><span class="pill" style="flex:none;cursor:pointer" onClick={() => tanla(v.p.id)}>{v.p.nom}</span><div class="col grow" style="gap:2px;min-width:0"><span class="small"><b>{v.matn}</b></span>{v.sabab && <span class="tiny mut">{v.sabab}</span>}<span class={'tiny' + (qoldi(v.muddat) === 'muddat o‘tdi' ? '' : ' mut')} style={qoldi(v.muddat) === 'muddat o‘tdi' ? 'color:var(--bad);font-weight:600' : ''}>{qoldi(v.muddat)}</span></div><button class="btn sm pri" style="flex:none" disabled={!!band} onClick={() => bajar(v)}>{band === v.id ? <span class="spin" /> : <Ic n="check" s={14} />}Bajardim</button></div>)}
    </section>
  );
}

// Bugungi ish oynalari (Jadval v6): har oynada bitta loyiha ishlanadi; chastota va vaqtni «Boshqaruv → Jadval» da o'zgartirasiz
function Ritm({ l, oynalar, joriy, tanla }) {
  const nom = (id) => (l.find((x) => x.id === id) || {}).nom || '#' + id;
  return (
    <section class="card p20 col gap8" style="margin-bottom:14px">
      <div class="between wrap" style="gap:8px"><h2 class="row" style="gap:8px"><Ic n="cal" s={17} />Bugungi ish oynalari</h2><a class="btn sm ghost" href="#/boshqaruv"><Ic n="gear" s={14} />Jadvalni o‘zgartirish</a></div>
      {!oynalar.length ? <div class="small mut">Bugun jadvalda video yo‘q (hamma loyiha o‘chiq yoki bugun navbati emas).</div> :
      <div class="ritm bir"><div class="ritm-q"><span class="lab">Bugun</span>{oynalar.map((o) => { const on = joriy && joriy.kalit === o.kalit; return (
        <button class={'ritm-o' + (on ? ' on' : '')} onClick={() => tanla(o.id)}>
          <span class="tiny mut">{o.matn}</span><b class="small ell">{nom(o.id)}</b><span class="tiny">{on ? '● hozir · ' : ''}chiqadi {o.nashr}</span>
        </button>); })}</div></div>}
    </section>
  );
}

function Karta({ t, ic, children, o, cls = '' }) {
  return <section class={'card p20 col gap8 ' + cls}><div class="between" style="gap:8px"><h2 class="row" style="gap:8px">{ic && <Ic n={ic} s={17} />}{t}</h2>{o}</div>{children}</section>;
}

const QAROR = { ok: ['✅ O‘tdi', 'ok'], qayta: ['↩️ Qayta yasash', 'warn'], rad: ['❌ Rad', 'bad'], davom: ['✅ Davom', 'ok'], ozgartir: ['🔄 Yo‘nalishni o‘zgartirish', 'warn'], toxtat: ['🛑 To‘xtatish taklifi', 'bad'] };

function Nazoratchi({ p, yangila }) {
  const h = p.nazorat?.holat?.[0];
  const t = h?.tafsilot || {};
  const [ochiq, setOchiq] = useState(false);
  const [band, setBand] = useState(false);
  const qayta = async () => { setBand(true); try { const r = await api('nazoratBuyurtma', { brend_id: p.id }); if (r.xato) toast(r.xato); else { toast('Nazoratchi tahlilni boshladi — 10–15 daqiqa'); await yangila?.(); } } catch (e) { xato(e); } setBand(false); };
  return (
    <Karta t="🔍 Nazoratchi agent" cls="agent-wide" o={p.rejim === 'toliq' && <button class="btn sm ghost" disabled={band} onClick={qayta}>{band ? <span class="spin" /> : <Ic n="refresh" s={13} />}Hozir tahlil</button>}>
      {!h ? <div class="small mut">{p.rejim === 'toliq' ? 'Birinchi tahlil navbatda — loyiha o‘sishi, raqobatchilar va auditoriya ko‘rib chiqiladi.' : 'Nazoratchi faqat to‘liq avtonom loyihalarda ishlaydi.'}</div> : <>
        <div class="row wrap" style="gap:6px;align-items:center"><span class={'pill ' + (QAROR[h.qaror] || ['', ''])[1]}>{(QAROR[h.qaror] || [h.qaror])[0]}</span>{h.baho && <span class="pill">Baho: {h.baho}/10</span>}<span class="tiny mut">{h.tur === 'tekshiruv' ? 'Vazifalar tekshiruvi' : 'Loyiha holati'} · {nisbiy(h.created_at)}</span></div>
        <div class="small">{h.xulosa}</div>
        {h.yonalish && <div class="agent-niyat small"><b>Yangi yo‘nalish:</b> {h.yonalish}</div>}
        {(t.osish || t.auditoriya || (t.raqobatchilar || []).length || (t.tavsiyalar || []).length) && <button class="btn sm ghost" style="align-self:flex-start" onClick={() => setOchiq(!ochiq)}><Ic n={ochiq ? 'down' : 'chev'} s={13} />O‘sish, raqobatchilar va tavsiyalar</button>}
        {ochiq && <div class="col gap8 small">
          {t.osish && <div><b>O‘sish:</b> {t.osish}</div>}
          {t.auditoriya && <div><b>Auditoriya:</b> {t.auditoriya}</div>}
          {t.ishlab_chiqaruvchi && <div><b>Ishlab chiqaruvchi agent:</b> {t.ishlab_chiqaruvchi}</div>}
          {(t.raqobatchilar || []).length > 0 && <div class="col gap4"><b>Raqobatchilar:</b>{t.raqobatchilar.map((r) => <span class="tiny">• {r.nom}{r.obunachi ? ` — ${r.obunachi}` : ''}{r.format ? ` · ${r.format}` : ''}</span>)}</div>}
          {(t.tavsiyalar || []).length > 0 && <div class="col gap4"><b>Tavsiyalar:</b>{t.tavsiyalar.map((r) => <span class="tiny">• {r}</span>)}</div>}
        </div>}
      </>}
      {(p.nazorat?.video || []).length > 0 && <div class="col" style="gap:0;margin-top:4px"><span class="lab">Bosqichli tekshiruv · ssenariy → kadr va ovoz → video</span>{p.nazorat.video.map((v) => <div class="agent-row agent-row2">{v.kadr ? <a href={v.kadr} target="_blank" rel="noopener" style="flex:none"><img src={v.kadr} alt="" style="width:34px;height:48px;object-fit:cover;border-radius:6px" /></a> : null}<span class={'pill ' + (QAROR[v.qaror] || ['', ''])[1]} style="flex:none">{(QAROR[v.qaror] || [v.qaror])[0]}</span><div class="col grow" style="gap:1px;min-width:0"><span class="small ell">{({ ssenariy: '📝 ', namuna: '🎨 ', video: '🎬 ' })[v.tur] || ''}{v.tur === 'namuna' && v.uslub ? `«${v.uslub}» · ` : ''}{v.sarlavha || v.nom || `#${v.video_id}`}{v.baho ? ` · ${v.baho}/10` : ''}</span><span class="tiny mut">{String(v.xulosa || '').slice(0, 220)}</span></div><span class="tiny mut" style="flex:none">{nisbiy(v.created_at)}</span></div>)}</div>}
    </Karta>
  );
}

function Loyiha({ p, yangila }) {
  const rj = REJIM[p.rejim] || REJIM.nazorat;
  const [ochiq, setOchiq] = useState(false);
  const niyat = {};
  for (const n of p.niyatlar || []) { const [t, m] = tegli(n.matn); (niyat[t || 'boshqa'] ||= []).push({ ...n, matn: m }); }
  return (
    <div class="agent-grid">
      <div class={'agent-xulosa agent-wide' + (p.avto_holat === 'pauza' || p.avto_holat === 'toxtat_taklifi' ? ' diq' : '')}>{p.xulosa}</div>
      <Karta t="Holat" ic="layers" cls="agent-wide agent-holat" o={<a class="btn sm ghost" href={'#/l/' + p.id}>Loyiha →</a>}>
        <div class="row wrap" style="gap:6px">
          <span class={'pill ' + rj[1]}>{rj[0]}</span>
          <span class={'pill' + (p.menejer ? ' blue' : '')}>{p.menejer ? 'Menejer yoqiq · har kuni 08:00' : 'Menejer o‘chiq'}</span>
          <span class={'pill' + (p.ulangan ? ' ok' : ' warn')}>{p.ulangan ? 'Zernio ulangan' : 'Zernio ulanmagan'}</span>
          <span class="pill">Joylandi: 7 kunda {p.statistika?.joylandi_7 ?? 0} · 30 kunda {p.statistika?.joylandi_30 ?? 0}</span>
          {p.toliq_sana && <span class="pill">To‘liq avtonom: {sanaF(p.toliq_sana.slice(0, 10))} dan</span>}
          {p.oyna && <span class={'pill' + (p.oynada ? ' ok' : '')}>Ish oynasi: {p.oyna}{p.oynada ? ' · hozir' : ''}{p.ritm ? ' · ' + p.ritm : ''}</span>}
          {p.rejim === 'toliq' && p.jadval === false && <span class="pill warn">Jadvaldan chiqarilgan</span>}
        </div>
        {p.rejim !== 'toliq' && <div class="small mut">Bu loyiha to‘liq avtonom emas — agent faqat siz buyurganda ishlaydi. <a href={'#/l/' + p.id}>Bosh sahifadan yoqish →</a></div>}
        <div class="row wrap" style="gap:8px">{p.suhbat && <a class="btn sm" href={'#/chat/' + p.suhbat}><Ic n="chat" s={14} />Menejer chati</a>}<a class="btn sm ghost" href={'#/l/' + p.id + '/kalendar'}><Ic n="cal" s={14} />Kalendar</a><a class="btn sm ghost" href={'#/l/' + p.id + '/videolar'}><Ic n="film" s={14} />Videolar</a></div>
      </Karta>

      <Nazoratchi p={p} yangila={yangila} />

      <Karta t="🛠 Hozir nima qilyapti" ic="refresh">
        {!(p.hozir || []).length ? <div class="small mut">{p.oyna ? `Hozir ish yo‘q. Navbatdagi ish oynasida (${p.oyna}) o‘zi boshlaydi.` : 'Hozir ish yo‘q. Keyingi tekshiruv — ertaga 08:00 yoki agent natija qaytarganda.'}</div>
          : p.hozir.map((h) => <div class="agent-row"><span class={h.holat === 'ishlanmoqda' ? 'avto-dot' : 'agent-kut'} /><div class="col grow" style="gap:1px;min-width:0"><b class="small">{h.bosqich} #{h.id}</b><span class="tiny mut ell">{h.nom}</span>{h.qadam && <span class="tiny">→ {h.qadam}</span>}</div><span class="tiny mut" style="flex:none">{h.holat === 'ishlanmoqda' ? 'ishlayapti' : 'navbatda'}</span></div>)}
      </Karta>

      <Karta t="Keyingi qadamlar" ic="cal">
        {!(p.keyingi || []).length ? <div class="small mut">Rejada hali ish yo‘q — menejer haftalik reja tuzgach shu yerda chiqadi.</div>
          : p.keyingi.map((k) => <div class="agent-row"><span class="pill" style="flex:none;min-width:48px;justify-content:center">{sanaF(k.sana)}</span><span class="small grow" style="min-width:0">{k.matn}</span>{k.holat && <span class="tiny mut" style="flex:none">{k.holat}</span>}</div>)}
      </Karta>

      <Karta t="Maqsadlar" ic="target" cls="agent-wide">
        {!p.rejalar?.yil && !p.rejalar?.oy && !p.rejalar?.hafta ? <div class="small mut">Faol reja yo‘q.{p.rejim === 'toliq' ? ' Agent yillik → oylik → haftalik rejani o‘zi tuzadi.' : ''}</div>
          : <div class="agent-rejalar">{['yil', 'oy', 'hafta'].map((dv) => { const r = p.rejalar[dv]; if (!r) return <div class="agent-reja mut small">{DAVR[dv]}: hali yo‘q</div>; const h = HOLATI[r.holati] || HOLATI.nomalum; return (
            <div class="agent-reja col gap8">
              <div class="between" style="gap:6px"><b class="small">{DAVR[dv]}</b>{r.holati && <span class={'pill ' + h[1]}>{h[0]}</span>}</div>
              <span class="tiny mut">{r.nom} · {sanaF(r.bosh)}–{sanaF(r.oxir)}{r.umumiy_foiz != null ? ` · bajarildi ${r.umumiy_foiz}% (vaqt ${r.vaqt_foiz}%)` : ''}</span>
              {(r.maqsadlar || []).map((m) => <div class="col" style="gap:3px"><div class="between tiny" style="gap:6px"><span class="ell">{m.nom}</span><span class="mut" style="flex:none">{m.hozir ?? '?'} / {m.maqsad}{m.birlik}</span></div><div class="bar"><i style={`width:${Math.max(0, Math.min(100, m.foiz ?? 0))}%`} /></div></div>)}
            </div>); })}</div>}
        {p.rejalar?.yil?.matn && <><button class="btn sm ghost" style="align-self:flex-start" onClick={() => setOchiq(!ochiq)}><Ic n={ochiq ? 'down' : 'chev'} s={13} />Strategiya va auditoriya (yillik reja)</button>{ochiq && <div class="md small agent-md" dangerouslySetInnerHTML={{ __html: md(p.rejalar.yil.matn) }} />}</>}
      </Karta>

      <Karta t="Nimani o‘zgartirmoqchi" ic="spark">
        {!(p.niyatlar || []).length ? <div class="small mut">Hali yozilmagan. Agent har video tahlilidan va reja tuzgandan keyin bu yerga vizual, ovoz, uslub, hook va mavzu bo‘yicha niyatlarini yozadi.</div>
          : Object.entries(niyat).map(([t, l]) => <div class="col" style="gap:4px"><span class="lab">{TEG[t] ? `${TEG[t][0]} ${TEG[t][1]}` : 'Boshqa'}</span>{l.slice(0, 3).map((n) => <div class="small agent-niyat">{n.matn}<span class="tiny mut"> · {sanaF(n.sana)}</span></div>)}</div>)}
      </Karta>

      <Karta t="Unga kerak" ic="inbox">
        {!(p.kerak || []).length ? <div class="small mut">Hozircha hech narsa — o‘zi ishlay oladi.</div>
          : p.kerak.map((k) => <div class="agent-row"><span style="flex:none">{k.manba === 'tizim' ? '⚙️' : '🙋'}</span><span class="small grow">{k.matn}</span></div>)}
      </Karta>

      <Karta t="Nima qildi (14 kun)" ic="check" cls="agent-wide">
        {!(p.qildi || []).length ? <div class="small mut">Oxirgi 14 kunda tugagan ish yo‘q.</div>
          : p.qildi.map((q) => <div class="agent-row"><span class="tiny mut" style="flex:none;width:76px">{nisbiy(q.sana)}</span><div class="col grow" style="gap:1px;min-width:0"><span class="small"><b>{q.bosqich}</b> #{q.id} · {q.nom}{q.avto && q.avto.startsWith('tanlandi') ? ` · avtopilot ${q.avto.split(':')[1]}-variantni tanladi` : ''}</span>{q.qisqa && <span class="tiny mut">{q.qisqa}</span>}{q.joylash && q.avto !== 'pauza_bekor' && <span class="tiny">{(q.joylash.havolalar || []).length ? '✅ chiqdi' : q.joylash.vaqt ? `🗓 rejalandi ${String(q.joylash.vaqt).replace('T', ' ').slice(0, 16)}` : '✅ joylandi'}{(q.joylash.havolalar || []).map((h) => <> · <a href={h.havola} target="_blank" rel="noopener">{h.platforma} ↗</a></>)}</span>}{q.avto && AVTO_HOLAT(q.avto) && <span class="tiny mut">{AVTO_HOLAT(q.avto)}</span>}</div>{q.holat === 'xato' && <span class="pill bad" style="flex:none">xato</span>}</div>)}
      </Karta>

      <Karta t="Operator jurnali" ic="refresh" cls="agent-wide">
        {!(p.jurnal || []).length ? <div class="small mut">Hali yozuv yo‘q. Operator qotgan ishni qayta boshlasa, xatoni tuzatsa, postni rejalasa yoki o‘chirsa — shu yerda vaqti bilan ko‘rinadi.</div>
          : p.jurnal.map((j) => <div class="agent-row"><span class="tiny mut" style="flex:none;width:76px">{j.vaqt ? nisbiy(j.vaqt) : sanaF(j.sana)}</span><span class="small grow" style="min-width:0;overflow-wrap:anywhere">{JURNAL_BELGI[j.amal] || '•'} {j.matn}</span></div>)}
      </Karta>

      <Karta t="Saboqlar" ic="brain">
        {!(p.saboqlar || []).length ? <div class="small mut">Har video tahlilidan keyin shu yerda saboqlar paydo bo‘ladi.</div>
          : p.saboqlar.map((s) => { const [t, m] = tegli(s.matn); return <div class="small agent-niyat">{t && TEG[t] ? `${TEG[t][0]} ` : ''}{m}<span class="tiny mut"> · {sanaF(s.sana)}</span></div>; })}
      </Karta>

      <Karta t="Hozirgi uslublar" ic="palette" o={<a class="small" href={'#/l/' + p.id + '/uslublar'}>Uslublar →</a>}>
        {!Object.keys(p.uslublar || {}).length ? <div class="small mut">Uslub biriktirilmagan.</div>
          : Object.entries(p.uslublar).map(([t, l]) => <div class="row wrap" style="gap:4px;align-items:center"><span class="lab" style="min-width:64px">{USLUB_TUR[t] || t}</span>{l.map((n) => <span class="pill">{n}</span>)}</div>)}
      </Karta>
    </div>
  );
}
