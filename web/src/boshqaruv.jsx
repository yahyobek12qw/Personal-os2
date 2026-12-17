// Boshqaruv (egasi qarori 2026-11-26): agentga yozmasdan o'zingiz boshqarasiz.
//  Jadval — har loyiha: jadvalda yoq/o'ch, chastota (6 soat … haftada 1), joylash vaqti; kun avtomatik oynalarga bo'linadi.
//  Sarf — qaysi loyiha / video AI'ga qancha kuch sarflayapti; claude.ai «Usage» foizini kiritsangiz — limit % va Pro bashorati.
import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, fmt, LS, bugun as bugunF } from './lib.js';
import { Ic, Skel, Xato } from './ui.jsx';

const HQ = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];
const kunQ = (s) => `${HQ[new Date(s + 'T00:00:00Z').getUTCDay()]} ${s.slice(8, 10)}.${s.slice(5, 7)}`;
const Bar = ({ p, c }) => <div class="bar" style="height:8px"><i style={`width:${Math.min(100, Math.max(p > 0 ? 2 : 0, p))}%;background:${c || (p > 85 ? 'var(--bad)' : p > 60 ? 'var(--warn)' : 'var(--ok)')}`} /></div>;

export function Boshqaruv() {
  const [tab, setTab] = useState(LS.g('sos-boshq-tab', 'jadval'));
  const ot = (t) => { setTab(t); LS.s('sos-boshq-tab', t); };
  return (
    <div class="page">
      <div class="ph between wrap" style="gap:10px"><div><h1>Boshqaruv</h1><div class="sub">Agentga yozmasdan: qaysi loyiha qanchada bir video chiqaradi va AI kuchi qayerga ketyapti.</div></div>
        <div class="seg">{[['jadval', 'Jadval'], ['sarf', 'Sarf (limit)'], ['otish', 'Yangi tizimga o‘tish']].map(([k, n]) => <button class={tab === k ? 'on' : ''} onClick={() => ot(k)}>{n}</button>)}</div></div>
      {tab === 'jadval' ? <Jadval /> : tab === 'sarf' ? <Sarf /> : <Otish />}
    </div>
  );
}

// ---------------- Jadval (v2): qoralama → ko'rib chiqish → tatbiq ----------------
const HOLAT = { jadvalda: { n: 'Jadvalda', c: 'ok' }, pauza: { n: 'Pauza', c: 'warn' }, tashqarida: { n: 'Jadvaldan tashqarida', c: '' }, arxiv: { n: 'Arxiv', c: '' } };
const RANG = ['#3b82f6', '#12b76a', '#f79009', '#9e77ed', '#ee46bc', '#06aed4', '#f04438', '#667085', '#a15c07'];
const rang = (id) => RANG[Math.abs(Number(id)) % RANG.length];
const hhmm = (d) => { d = ((Math.round(d) % 1440) + 1440) % 1440; return String(Math.floor(d / 60)).padStart(2, '0') + ':' + String(d % 60).padStart(2, '0'); };
const tozala = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

// 24 soatlik chiziq: har oyna — rangli bo'lak (oldingi kechqurundan boshlanganlari 0 dan kesiladi)
function Chiziq({ oynalar, hozir }) {
  return (
    <div style="position:relative;height:34px;border-radius:8px;background:var(--panel);overflow:hidden">
      {[0, 6, 12, 18].map((h) => <span class="tiny mut" style={`position:absolute;left:${(h / 24) * 100}%;top:20px;padding-left:3px`}>{h}:00</span>)}
      {oynalar.map((o) => { const a = Math.max(0, o.bosh), b = Math.min(1440, o.oxir); if (b <= a) return null; return (
        <i title={`${o.nom}: ${o.matn}, chiqadi ${o.nashr}`} style={`position:absolute;top:3px;height:16px;left:${(a / 1440) * 100}%;width:${((b - a) / 1440) * 100}%;background:${rang(o.id)};opacity:.85;border-radius:4px;border:1px solid var(--card)`} />); })}
      {hozir != null && <i style={`position:absolute;top:0;bottom:0;width:2px;left:${(hozir / 1440) * 100}%;background:var(--bad,#f04438)`} />}
    </div>
  );
}

function Jadval() {
  const [d, setD] = useState(null); const [err, setErr] = useState(null);
  const [q, setQ] = useState({}); // qoralama: id → o'zgarishlar
  const [kor, setKor] = useState(null); const [band, setBand] = useState(false); const [nat, setNat] = useState(null);
  const [arxivOch, setArxivOch] = useState(false);
  const yukla = async () => { setErr(null); try { setD(await api('jadval')); } catch (e) { setErr(e.message); } };
  useEffect(() => { yukla(); }, []);
  if (err) return <Xato m={err} qayta={yukla} />;
  if (!d) return <Skel h={300} />;
  const ozgarishlar = Object.entries(q).map(([id, o]) => tozala({ id: Number(id), ...o })).filter((o) => Object.keys(o).length > 1);
  const qoy = (id, o) => { setKor(null); setNat(null); setQ((x) => ({ ...x, [id]: { ...(x[id] || {}), ...o } })); };
  const tashla = (id) => { setKor(null); setQ((x) => { const y = { ...x }; delete y[id]; return y; }); };
  const korib = async () => { setBand(true); try { setKor(await api('jadvalKorib', { ozgarishlar })); setTimeout(() => document.getElementById('korib')?.scrollIntoView({ behavior: 'smooth' }), 50); } catch (e) { xato(e); } setBand(false); };
  const tatbiq = async () => { setBand(true); try { const r = await api('jadvalTatbiq', { ozgarishlar }); if (r?.xato) throw new Error(r.xato); setNat(r); setQ({}); setKor(null); toast('Tatbiq qilindi'); await yukla(); } catch (e) { xato(e); } setBand(false); };
  const turtki = async () => { setBand(true); try { const r = await api('jadvalTurtki'); toast(r.ishlar?.length ? r.ishlar.slice(0, 3).join(' · ') : 'Avtopilot tekshirdi — yangi ish kerak emas'); await yukla(); } catch (e) { xato(e); } setBand(false); };
  const tavsiyaQoll = (t) => { for (const o of t.ozgarishlar) { const { id, ...r } = o; qoy(id, r); } toast('Tavsiya qoralamaga qo‘shildi — «Ko‘rib chiqish» ni bosing'); };
  const guruh = (h) => d.loyihalar.filter((x) => (q[x.id]?.holat || x.holat) === h);
  return (
    <div class="col gap16" style="padding-bottom:80px">
      <section class="card p20 col gap8">
        <div class="between wrap" style="gap:8px"><h2>Hozir</h2><button class="btn sm" disabled={band} onClick={turtki}><Ic n="play" s={14} />Hozir ishga tushirish</button></div>
        {!d.hozir.length ? <div class="small mut">Hozir hech bir loyihaning oynasi ochiq emas.</div> : d.hozir.map((o) => (
          <div class="col gap4" style="padding:10px;border-radius:10px;background:var(--panel)">
            <div class="row" style="gap:8px"><i style={`width:10px;height:10px;border-radius:50%;background:${rang(o.id)}`} /><b>{o.nom}</b><span class="small mut">{o.tolik} · chiqadi {o.nashr}</span></div>
            {o.ishlar.length ? o.ishlar.map((x) => <div class="small">▶ #{x.id} {x.bosqich} — {x.holat}{x.qadam ? ` · ${x.qadam}` : ''} <span class="mut">«{String(x.nom || '').slice(0, 60)}»</span></div>)
              : <div class="small mut">{o.izoh}</div>}
          </div>))}
        <Chiziq oynalar={d.bugungi.oynalar} hozir={d.hozir_daq} />
        <div class="tiny mut">Avtopilot har soat boshida tekshiradi; «Hozir ishga tushirish» — kutmasdan.</div>
      </section>

      {d.tavsiya?.matn?.length > 0 && (
        <section class="card p20 col gap8">
          <div class="between wrap" style="gap:8px"><h2>Tavsiya</h2>{d.tavsiya.ozgarishlar.length > 0 && <button class="btn sm" onClick={() => tavsiyaQoll(d.tavsiya)}>Tavsiyani qo‘llash</button>}</div>
          {d.tavsiya.matn.map((m) => <div class="small">• {m}</div>)}
        </section>)}

      {['jadvalda', 'pauza', 'tashqarida'].map((h) => { const l = guruh(h); if (!l.length) return null; return (
        <section class="card p20 col gap12">
          <h2>{HOLAT[h].n} <span class="mut small">({l.length})</span></h2>
          {l.map((x) => <LoyihaKarta x={x} d={d} o={q[x.id] || {}} qoy={(o) => qoy(x.id, o)} tashla={() => tashla(x.id)} />)}
        </section>); })}
      {guruh('arxiv').length > 0 && (
        <section class="card p20 col gap12">
          <button class="between" style="all:unset;cursor:pointer;display:flex;justify-content:space-between" onClick={() => setArxivOch(!arxivOch)}><h2>Arxiv <span class="mut small">({guruh('arxiv').length})</span></h2><span class="small mut">{arxivOch ? 'yopish' : 'ochish'}</span></button>
          {arxivOch && guruh('arxiv').map((x) => <LoyihaKarta x={x} d={d} o={q[x.id] || {}} qoy={(o) => qoy(x.id, o)} tashla={() => tashla(x.id)} />)}
        </section>)}

      <div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">
        {[d.bugungi, d.ertangi].map((k, i) => (
          <section class="card p20 col gap8"><h2>{i ? 'Ertaga' : 'Bugun'} · {k.nom}</h2>
            <Chiziq oynalar={k.oynalar} hozir={i ? null : d.hozir_daq} />
            {!k.oynalar.length ? <div class="small mut">Video yo‘q — agent bu kuni yangi ish boshlamaydi.</div> : k.oynalar.map((o) => (
              <div class="between" style="gap:8px;padding:6px 8px;border-radius:8px;background:var(--panel)">
                <span class="row" style="gap:6px"><i style={`width:8px;height:8px;border-radius:50%;background:${rang(o.id)}`} /><b class="small">{o.nom}</b></span>
                <span class="tiny mut">{o.matn}{o.qolda ? ' (qo‘lda)' : ''} · chiqadi {o.nashr}</span></div>))}
          </section>))}
      </div>
      <section class="card p20 col gap8"><h2>7 kun</h2>
        <div class="row wrap" style="gap:6px">{d.hafta.map((h) => <span class="pill">{h.nom}: {h.son} video</span>)}</div>
      </section>

      {kor && (
        <section id="korib" class="card p20 col gap12" style="border:2px solid var(--acc,#3b82f6)">
          <h2>Ko‘rib chiqish — hali hech narsa o‘zgarmadi</h2>
          {kor.xatolar.map((m) => <div class="small" style="color:var(--bad)">✖ {m}</div>)}
          {kor.farq.map((f) => (
            <div class="col gap4" style="padding:10px;border-radius:10px;background:var(--panel)">
              <b>{f.nom}</b>
              <div class="small"><span class="mut">{f.eski}</span> → <b>{f.yangi}</b></div>
              <div class="small">Kalendar: {f.kalendar.kochadi} band ko‘chadi, {f.kalendar.yangi} yangi band, {f.kalendar.bekor} bekor{f.kalendar.vaqt ? `, ${f.kalendar.vaqt} band vaqti o‘zgaradi` : ''}{f.kalendar.misol.map((m) => <span class="mut"> · «{String(m.nom).slice(0, 40)}» {m.eski}→{m.yangi}</span>)}</div>
              {f.tasir.map((t) => <div class="small">• {t}</div>)}
            </div>))}
          {kor.ogoh.length > 0 && <div class="col gap4">{kor.ogoh.map((m) => <div class="small" style="color:var(--warn,#b54708)">⚠ {m}</div>)}</div>}
          {kor.tavsiya?.ozgarishlar?.length > 0 && <div class="col gap4"><b class="small">Tavsiya</b>{kor.tavsiya.matn.map((m) => <div class="small">• {m}</div>)}<button class="btn sm" style="align-self:flex-start" onClick={() => tavsiyaQoll(kor.tavsiya)}>Tavsiyani qo‘llash</button></div>}
          {kor.oynalar.map((k) => <div class="col gap4"><span class="small"><b>{k.nom}</b> — yangi oynalar</span><Chiziq oynalar={k.oynalar} />
            <div class="row wrap" style="gap:6px">{k.oynalar.map((o) => <span class="pill" style="font-size:11px">{o.nom}: {o.matn} → {o.nashr}</span>)}</div></div>)}
          <div class="row wrap" style="gap:6px">{kor.hafta.map((h) => <span class="pill">{h.nom}: {h.son}</span>)}</div>
          {kor.limit && <div class="small">Limit bashorati (Sarf o‘lchovlari bo‘yicha): hozirgi tarifda ~<b>{kor.limit.hafta_foiz}%</b>/hafta, Pro’da ~<b>{kor.limit.pro_foiz}%</b>/hafta</div>}
          <div class="col gap4"><b class="small">Tatbiqdan keyin avtomatik yangilanadi:</b>{kor.integratsiya.map((m) => <div class="tiny mut">• {m}</div>)}</div>
          <div class="row" style="gap:8px"><button class="btn pri" disabled={band || kor.xatolar.length > 0} onClick={tatbiq}><Ic n="check" s={15} />Tatbiq qilish</button><button class="btn ghost" onClick={() => setKor(null)}>Qaytish</button></div>
        </section>)}

      {nat && (
        <section class="card p20 col gap6" style="border:2px solid var(--ok,#12b76a)">
          <h2>Tatbiq qilindi</h2>
          {nat.natija.map((n) => <div class="small">✓ <b>{n.nom}</b>: {n.ritm} · kalendar: {n.kalendar.kochadi} ko‘chdi, {n.kalendar.yangi} yangi, {n.kalendar.bekor} bekor</div>)}
          {nat.auditlar.map((a) => <div class="small">▶ {a}</div>)}
          <div class="tiny mut">Agent, nazoratchi, reja va kalendar shu sozlamadan ishlaydi; menejer chatlariga va Telegram’ga xabar yuborildi.</div>
        </section>)}

      {ozgarishlar.length > 0 && (
        <div style="position:sticky;bottom:10px;z-index:5;display:flex;gap:8px;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:14px;background:var(--card);box-shadow:0 6px 24px rgba(0,0,0,.18);border:1px solid var(--line)">
          <span class="small"><b>{ozgarishlar.length}</b> loyihada o‘zgarish (hali saqlanmagan)</span>
          <span class="row" style="gap:6px"><button class="btn sm ghost" onClick={() => { setQ({}); setKor(null); }}>Bekor</button><button class="btn sm pri" disabled={band} onClick={korib}>Ko‘rib chiqish</button></span>
        </div>)}
    </div>
  );
}

function LoyihaKarta({ x, d, o, qoy, tashla }) {
  const v = (k) => (o[k] !== undefined ? o[k] : x[k]);
  const holat = v('holat'); const ch = Number(v('chastota')); const oyna = v('oyna');
  const ozg = Object.keys(o).length > 0;
  const fallback = new Date(Date.now() + 5 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10);
  return (
    <div class="col gap8" style={`padding:12px;border:1px solid ${ozg ? 'var(--acc,#3b82f6)' : 'var(--line)'};border-radius:12px`}>
      <div class="between wrap" style="gap:8px">
        <span class="row" style="gap:8px"><i style={`width:10px;height:10px;border-radius:50%;background:${rang(x.id)}`} /><a href={'#/l/' + x.id}><b>{x.nom}</b></a>
          {!x.ulangan && <span class="pill warn" title="Zernio ulanmagan — video yasaladi, joylanmaydi">Zernio yo‘q</span>}
          {x.nazorat_holat && <span class="pill warn">nazoratchi pauzasi</span>}
          {ozg && <span class="pill blue">o‘zgardi</span>}</span>
        {ozg && <button class="btn sm ghost" onClick={tashla}>O‘zgarishni bekor</button>}
      </div>
      <div class="seg" style="flex-wrap:wrap">{['jadvalda', 'pauza', 'tashqarida', 'arxiv'].map((h) => (
        <button class={holat === h ? 'on' : ''} onClick={() => qoy(h === x.holat && h !== 'pauza' ? { holat: undefined } : { holat: h, ...(h === 'pauza' && !v('pauza_gacha') ? { pauza_gacha: fallback } : {}) })}>{h === 'jadvalda' ? (x.rejim === 'toliq' ? 'Jadvalda' : 'Qo‘shish') : HOLAT[h].n}</button>))}</div>
      {holat === 'pauza' && <div class="row wrap" style="gap:8px;align-items:center"><span class="small">Pauza tugaydi (shu kun ham video yo‘q):</span>
        <input class="inp" style="width:160px" type="date" value={v('pauza_gacha') || fallback} onInput={(e) => qoy({ holat: 'pauza', pauza_gacha: e.target.value })} />
        {[3, 7, 14].map((n) => <button class="btn sm ghost" onClick={() => qoy({ holat: 'pauza', pauza_gacha: new Date(Date.now() + 5 * 3600e3 + (n - 1) * 864e5).toISOString().slice(0, 10) })}>{n} kun</button>)}</div>}
      {holat === 'jadvalda' && x.rejim !== 'toliq' && <div class="small" style="color:var(--acc,#3b82f6)">Tatbiqdan keyin to‘liq avtonom yoqiladi: agent kanal holatini, raqobatchilarni o‘rganadi va reja tuzadi, keyin jadval bo‘yicha video qiladi.</div>}
      {(holat === 'jadvalda' || holat === 'pauza') && (<>
        <div class="row wrap" style="gap:8px;align-items:center">
          <select class="inp" style="width:auto" value={ch} onChange={(e) => qoy({ chastota: Number(e.target.value) })}>{d.chastotalar.map((c) => <option value={c.soat}>{c.matn}</option>)}</select>
          <span class="small">joylash</span><input class="inp" style="width:120px" type="time" value={v('vaqt')} onInput={(e) => qoy({ vaqt: e.target.value })} />
          {ch >= 48 && <><span class="small">boshlanish</span><input class="inp" style="width:150px" type="date" value={v('jadval_bosh') || new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10)} onInput={(e) => qoy({ jadval_bosh: e.target.value })} /></>}
        </div>
        <div class="row wrap" style="gap:8px;align-items:center">
          <span class="small">Ishlab chiqarish oynasi:</span>
          <div class="seg"><button class={!oyna ? 'on' : ''} onClick={() => qoy({ oyna: null })}>Avto</button><button class={oyna ? 'on' : ''} onClick={() => qoy({ oyna: oyna || { bosh: '08:00', soat: 6 } })}>Qo‘lda</button></div>
          {oyna && <><input class="inp" style="width:120px" type="time" value={oyna.bosh} onInput={(e) => qoy({ oyna: { ...oyna, bosh: e.target.value } })} /><span class="small">dan</span>
            <input class="inp" style="width:80px" type="number" min="1" max="24" step="0.5" value={oyna.soat} onInput={(e) => qoy({ oyna: { ...oyna, soat: Number(e.target.value) } })} /><span class="small">soat</span></>}
        </div>
        <div class="tiny mut">{d.chastotalar.find((c) => c.soat === ch)?.matn} · {oyna ? `oyna ${oyna.bosh} dan ${oyna.soat} soat — shu vaqtda video tayyorlanib, ${v('vaqt')} da chiqadi` : 'oyna avto: kun shu kungi videolar soniga teng bo‘linadi'}{!ozg && x.keyingi ? ` · ${x.keyingi.hozir ? 'hozir ishlayapti' : 'keyingi oyna'}: ${x.keyingi.tolik}` : ''}</div>
      </>)}
      {holat === 'tashqarida' && <div class="tiny mut">Agent bu loyihada yangi ish boshlamaydi (boshlangani tugatiladi). Kalendar bandlari saqlanadi.</div>}
      {holat === 'arxiv' && <div class="tiny mut">Arxivda: boshqa bo‘limlarda ko‘rinmaydi, agent ishlamaydi. Qaytarish — «Jadvaldan tashqarida» yoki «Jadvalda».</div>}
    </div>
  );
}

// ---------------- Sarf ----------------
const MODEL = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', boshqa: 'Boshqa' };
function Sarf() {
  const [kun, setKun] = useState(7); const [d, setD] = useState(null); const [err, setErr] = useState(null);
  const [foiz, setFoiz] = useState(''); const [band, setBand] = useState(false); const [soz, setSoz] = useState(false);
  const yukla = async () => { setErr(null); try { setD(await api('sarf', { kun })); } catch (e) { setErr(e.message); } };
  useEffect(() => { setD(null); yukla(); }, [kun]);
  const olchov = async () => { setBand(true); try { const r = await api('limitYoz', { foiz }); if (r?.xato) throw new Error(r.xato); setFoiz(''); toast('O‘lchov saqlandi'); await yukla(); } catch (e) { xato(e); } setBand(false); };
  const ochir = async (id) => { try { await api('limitOchir', { id }); await yukla(); } catch (e) { xato(e); } };
  if (err) return <Xato m={err} qayta={yukla} />;
  if (!d) return <Skel h={300} />;
  const maks = Math.max(1, ...d.loyihalar.map((x) => x.birlik));
  return (
    <div class="col gap16">
      <section class="card p20 col gap8">
        <div class="between wrap" style="gap:8px"><h2>Limit o‘lchovi</h2><div class="seg">{[7, 14, 30].map((k) => <button class={kun === k ? 'on' : ''} onClick={() => setKun(k)}>{k} kun</button>)}</div></div>
        <div class="small mut">claude.ai → Sozlamalar → Usage (yoki Claude ilovasidagi limit) da <b>haftalik limit foizini</b> ko‘rib, shu yerga yozing. Kuniga 1–2 marta (masalan ertalab va kechqurun) yetarli — ikki o‘lchov orasidagi farq loyihalarga taqsimlanadi.</div>
        <div class="row wrap" style="gap:8px;align-items:center"><input class="inp" style="width:120px" inputMode="decimal" placeholder="masalan 37" value={foiz} onInput={(e) => setFoiz(e.target.value)} /><span class="small">% ishlatilgan</span>
          <button class="btn sm pri" disabled={band || foiz === ''} onClick={olchov}>Saqlash</button></div>
        {d.olchovlar.length > 0 && <div class="row wrap" style="gap:6px">{d.olchovlar.slice(0, 8).map((o) => <span class="pill">{new Date(o.vaqt).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {o.foiz}% <button class="ib" style="padding:0 2px" title="O‘chirish" onClick={() => ochir(o.id)}>×</button></span>)}</div>}
        {d.kalibr ? <div class="small">1 kuch birligi ≈ <b>{d.kalibr.foiz_birlik}%</b> haftalik limit (o‘lchov: +{d.kalibr.delta}% / {fmt(d.kalibr.birlik)} birlik).</div>
          : <div class="small warn">Hali % hisoblab bo‘lmaydi — kamida 2 ta o‘lchov kerak (orasida agentlar ishlagan bo‘lsin). Hozircha loyihalar o‘zaro birlikda solishtiriladi.</div>}
        {d.bashorat && <div class="row wrap" style="gap:8px">
          <span class={'pill' + (d.bashorat.hozirgi_hafta_foiz > 85 ? ' bad' : d.bashorat.hozirgi_hafta_foiz > 60 ? ' warn' : ' ok')}>Hozirgi tarifda haftasiga ~{d.bashorat.hozirgi_hafta_foiz}%</span>
          <span class={'pill' + (d.bashorat.pro_hafta_foiz > 100 ? ' bad' : d.bashorat.pro_hafta_foiz > 70 ? ' warn' : ' ok')}>Pro’da (÷{d.bashorat.koef}) shu jadval bilan ~{d.bashorat.pro_hafta_foiz}% / hafta</span></div>}
      </section>
      <section class="card p20 col gap12">
        <div class="between wrap" style="gap:8px"><h2>Loyihalar — {d.kun} kun</h2><span class="tiny mut">Jami {fmt(d.jami)} birlik</span></div>
        {!d.loyihalar.length && <div class="small mut">Bu davrda agent seanslari topilmadi.</div>}
        {d.loyihalar.map((x) => (
          <div class="col gap6" style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div class="between wrap" style="gap:8px"><b>{x.nom}</b><span class="small">{fmt(x.birlik)} birlik · {x.ulush}%{x.foiz_hafta != null ? ` · ~${x.foiz_hafta}% limit/hafta` : ''}</span></div>
            <Bar p={(x.birlik / maks) * 100} c="var(--acc, #3b82f6)" />
            <div class="tiny mut">{x.seans} seans · {fmt(x.daqiqa)} daq · {x.video} video chiqdi{x.bir_video != null ? ` · 1 video ≈ ${fmt(x.bir_video)} birlik${x.foiz_video != null ? ` (~${x.foiz_video}% limit)` : ''}` : ''}{x.isrof ? ` · qaytarish/xatoga ${fmt(x.isrof)} birlik (${Math.round((x.isrof / Math.max(1, x.birlik)) * 100)}%)` : ''}{x.pro_foiz_hafta != null ? ` · Pro’da hozirgi chastotada ~${x.pro_foiz_hafta}%/hafta` : ''}</div>
            <div class="row wrap" style="gap:4px">{x.bosqich.slice(0, 6).map((b) => <span class="pill" style="font-size:11px">{b.n}: {fmt(b.v)}</span>)}{Object.entries(x.model).map(([m, v]) => <span class="pill blue" style="font-size:11px">{MODEL[m] || m}: {fmt(v)}</span>)}</div>
            <div class="row" style="gap:2px;align-items:flex-end;height:28px">{x.kunlar.map((v, i) => <i title={`${d.kunlar[i]}: ${v}`} style={`display:block;flex:1;min-width:3px;height:${Math.max(2, (v / Math.max(1, ...x.kunlar)) * 28)}px;background:var(--acc,#3b82f6);opacity:.7;border-radius:2px`} />)}</div>
          </div>))}
      </section>
      <section class="card p20 col gap8">
        <div class="between wrap" style="gap:8px"><h2>Qanday hisoblanadi</h2><button class="btn sm ghost" onClick={() => setSoz(!soz)}>{soz ? 'Yopish' : 'Og‘irliklar'}</button></div>
        <div class="small mut">{d.izoh} Limit kam bo‘lsa: (1) eng ko‘p yeydigan loyihani «haftada 1» ga o‘tkazing yoki jadvaldan chiqaring; (2) qaytarish/xato ulushi katta loyihada vizualni soddalashtiring; (3) «Nazorat · raqobatchi» ko‘p bo‘lsa — chastotani kamaytiring (raqobatchi tekshiruvi loyiha oynasida, ya’ni video kuni bo‘ladi).</div>
        {soz && <SarfSozlama s={d.sozlama} ok={yukla} />}
      </section>
    </div>
  );
}

function SarfSozlama({ s, ok }) {
  const [v, setV] = useState({ ...s.vazn }); const [k, setK] = useState(s.koef);
  const saqla = async () => { try { await api('sarfSozlama', { vazn: v, koef: k }); toast('Saqlandi'); ok(); } catch (e) { xato(e); } };
  return (
    <div class="col gap8">
      <div class="row wrap" style="gap:8px">{Object.keys(v).map((m) => <label class="row small" style="gap:4px">{MODEL[m] || m}<input class="inp" style="width:70px" inputMode="decimal" value={v[m]} onInput={(e) => setV({ ...v, [m]: e.target.value })} /></label>)}</div>
      <label class="row small" style="gap:6px">Hozirgi tarif Pro’dan necha baravar katta (Max 5x → 5, Max 20x → 20)<input class="inp" style="width:70px" inputMode="decimal" value={k} onInput={(e) => setK(e.target.value)} /></label>
      <button class="btn sm pri" style="align-self:flex-start" onClick={saqla}>Saqlash</button>
    </div>
  );
}

// ---------------- Yangi vizualga o'tish (bir martalik) ----------------
function Otish() {
  const [d, setD] = useState(null); const [err, setErr] = useState(null); const [tan, setTan] = useState({}); const [reja, setReja] = useState({});
  const [band, setBand] = useState(false); const [nat, setNat] = useState(null);
  const yukla = async () => { setErr(null); try { const r = await api('otishKorib'); setD(r); const t = {}; const rj = {}; for (const l of r.loyihalar) { rj[l.id] = !r.bajarilgan; for (const v of l.tayyor) t[v.id] = v.tavsiya; } setTan(t); setReja((o) => (Object.keys(o).length ? o : rj)); } catch (e) { setErr(e.message); } };
  useEffect(() => { yukla(); }, []);
  if (err) return <Xato m={err} qayta={yukla} />;
  if (!d) return <Skel h={300} />;
  const bekorSoni = Object.values(tan).filter((x) => x === 'bekor').length; const rejaSoni = Object.values(reja).filter(Boolean).length;
  const tatbiq = async () => {
    if (!confirm(`${bekorSoni} ta eski video Zernio rejasidan olinadi va arxivga o‘tadi${rejaSoni ? `; ${rejaSoni} loyihada eski kalendar, reja va navbatdagi ishlar arxivlanib, yangi tizim bo‘yicha reja tuziladi` : ''}. Joylangan postlarga tegilmaydi. Davom etamizmi?`)) return;
    setBand(true); try { const r = await api('otishTatbiq', { majburiy: !!d.bajarilgan && rejaSoni > 0, videolar: Object.entries(tan).map(([id, amal]) => ({ id: Number(id), amal })), yangi_reja: Object.entries(reja).filter(([, v]) => v).map(([id]) => Number(id)) }); setNat(r); await yukla(); } catch (e) { xato(e); } setBand(false);
  };
  return (
    <div class="col gap16">
      <section class="card p20 col gap8">
        <h2>Yangi tizimga o‘tish (2026-11-30)</h2>
        <div class="small mut">{d.izoh}</div>
        {d.otdi && <div class="small" style="color:var(--ok)">✓ O‘tish bajarilgan: {new Date(d.otdi.birinchi || d.otdi.sana).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' })}. Qayta bosish shart emas — yangi tizimda yasalgan videolar va rejalar bu yerda ko‘rinmaydi va ularga tegilmaydi.</div>}
      </section>
      {d.loyihalar.map((l) => (
        <section class="card p20 col gap8">
          <h2>{l.nom}</h2>
          {!l.tayyor.length ? <div class="small mut">Zernio’da rejalangan tayyor video yo‘q.</div> : l.tayyor.map((v) => (
            <div class="between wrap" style="gap:8px;padding:8px 10px;border-radius:10px;background:var(--panel)">
              <span class="col"><b class="small">#{v.id} «{String(v.nom || v.band || '').slice(0, 70)}»</b><span class="tiny mut">chiqadi {String(v.vaqt || '').replace('T', ' ')} · yasalgan {new Date(v.created_at).toLocaleDateString('ru-RU')}{v.eski ? ' · eski vizual' : ' · yangi vizual'}</span></span>
              <div class="seg"><button class={tan[v.id] === 'qoladi' ? 'on' : ''} onClick={() => setTan({ ...tan, [v.id]: 'qoladi' })}>Qoladi</button><button class={tan[v.id] === 'bekor' ? 'on' : ''} onClick={() => setTan({ ...tan, [v.id]: 'bekor' })}>Arxivga</button></div>
            </div>))}
          <label class="row small" style="gap:6px;cursor:pointer"><input type="checkbox" checked={!!reja[l.id]} onChange={(e) => setReja({ ...reja, [l.id]: e.target.checked })} />
            {d.bajarilgan ? '⚠️ O‘tish bajarilgan — faqat zarur bo‘lsa: ' : ''}Eski kalendar, reja va navbatdagi ishlarni arxivlab, yangi tizim bo‘yicha reja tuzish ({l.bandlar.n || 0} band{l.bandlar.n ? `, ${l.bandlar.bosh}…${l.bandlar.oxir}` : ''}; 1 ta Opus ishi). Belgilanmasa — loyiha eski kalendar bilan davom etadi.</label>
        </section>))}
      <div class="row" style="gap:8px"><button class="btn pri" disabled={band || (!bekorSoni && !rejaSoni)} onClick={tatbiq}>Tatbiq qilish ({bekorSoni} video, {rejaSoni} reja)</button></div>
      {nat && <section class="card p20 col gap4" style="border:2px solid var(--ok,#12b76a)"><h2>Bajarildi</h2>{nat.qator.map((x) => <div class="small">✓ {x}</div>)}</section>}
    </div>
  );
}

