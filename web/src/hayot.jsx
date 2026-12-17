import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, rang, sanaQ, fmt, ot, OYLAR2, KAT, TUR, turNom, sohalarYukla, kunQosh, bugun, siq, b64, mb, RANGLAR } from './lib.js';
import { Ic, Skel, Empty, SohaPill, Xato, useData, useStore, Modal } from './ui.jsx';
import { Qator } from './bugun.jsx';

// ======================= HAYOT (sohalar) =======================
export function Hayot({ id }) {
  return id ? <Soha id={id} /> : <Sohalar />;
}

function Sohalar() {
  const [d, yukla, err] = useData('sohalar');
  const [tahrir, setTahrir] = useState(null);
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page"><Skel h={50} w="40%" /><div class="grid4" style="margin-top:20px">{[1, 2, 3, 4, 5, 6, 7, 8].map(() => <Skel h={130} />)}</div></div>;
  const h = d.hafta;
  return (
    <div class="page">
      <div class="ph"><div><h1>Hayot</h1><div class="sub">Hayotingizning sohalari — har birida vazifa, loyiha, qayd va odatlar.</div></div><button class="btn" onClick={() => setTahrir({})}><Ic n="plus" s={16} />Soha</button></div>
      <div class="grid4" style="margin-bottom:18px">
        <div class="card p stat"><div class="lab">Bu hafta</div><div class="v">{h.vazifa}</div><div class="mut small">vazifa</div></div>
        <div class="card p stat"><div class="lab">Odatlar</div><div class="v">{h.odatFoiz == null ? '—' : h.odatFoiz + '%'}</div><div class="mut small">7 kunda</div></div>
        <a class="card p stat" href="#/moliya" style="color:inherit;text-decoration:none"><div class="lab">Daromad</div><div class="v" style="color:var(--ok)">+{fmt(h.daromad)}</div><div class="mut small">shu oy</div></a>
        <a class="card p stat" href="#/moliya" style="color:inherit;text-decoration:none"><div class="lab">Xarajat</div><div class="v">{fmt(h.xarajat)}</div><div class="mut small">shu oy</div></a>
      </div>
      <div class="grid4">
        {d.sohalar.map((s) => {
          const c = rang(s.rang);
          return (
            <a href={'#/soha/' + s.id} class="col" style={`background:${c.bg};color:${c.fg};border-radius:16px;padding:16px;gap:14px;min-height:140px;text-decoration:none`}>
              <div class="between"><span style="width:38px;height:38px;border-radius:11px;background:rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center"><Ic n={s.ikon} s={19} c={c.fg} w={2} /></span><span style="font-family:var(--serif);font-size:17px">{s.ochiq ? s.ochiq + ' ochiq' : s.jami ? s.jami + ' ta' : ''}</span></div>
              <div class="col" style="margin-top:auto;gap:2px;min-width:0"><b style="color:var(--ink);font-weight:600">{s.nom}</b><span class="small ell" style="color:var(--ink2)">{s.keyingi ? `${s.keyingi.nom} · ${sanaQ(s.keyingi.sana)}` : s.jami ? s.jami + ' ta yozuv' : 'Hali bo‘sh'}</span></div>
            </a>
          );
        })}
      </div>
      {d.sohasiz > 0 && <a class="card p row" href="#/soha/sohasiz" style="margin-top:14px;color:inherit"><span class="grow">Sohasiz yozuvlar <span class="mut">· {d.sohasiz} ta — sohaga biriktiring</span></span><Ic n="chev" s={16} /></a>}
      {tahrir && <SohaModal s={tahrir} yop={() => setTahrir(null)} ok={() => { setTahrir(null); yukla(true); sohalarYukla(); }} />}
    </div>
  );
}

function SohaModal({ s, yop, ok }) {
  const [x, setX] = useState({ nom: s.nom || '', izoh: s.izoh || '', rang: s.rang || 'yashil', ikon: s.ikon || 'star' });
  const saqla = async () => { try { await api('sohaSaqla', { id: s.id || null, x }); toast('Saqlandi'); ok(); } catch (e) { xato(e); } };
  return (
    <Modal title={s.id ? 'Sohani tahrirlash' : 'Yangi soha'} onClose={yop} foot={<div class="row" style="justify-content:space-between">{s.id ? <button class="btn ghost danger" onClick={async () => { await api('sohaSaqla', { id: s.id, x: { arxiv: true } }); toast('Yashirildi'); ok(); ot('hayot'); }}>Yashirish</button> : <span />}<button class="btn pri" onClick={saqla}>Saqlash</button></div>}>
      <label class="field"><span>Nomi</span><input class="inp" value={x.nom} onInput={(e) => setX({ ...x, nom: e.target.value })} placeholder="Masalan: Sayohat" /></label>
      <label class="field"><span>Izoh</span><input class="inp" value={x.izoh} onInput={(e) => setX({ ...x, izoh: e.target.value })} /></label>
      <div class="field"><span>Rangi</span><div class="chips">{RANGLAR.map((r) => <button class={'chip' + (x.rang === r ? ' on' : '')} onClick={() => setX({ ...x, rang: r })}><span style={`display:inline-block;width:12px;height:12px;border-radius:6px;background:${rang(r).fg}`} /></button>)}</div></div>
      <div class="field"><span>Belgisi</span><div class="chips">{['work', 'cap', 'folder', 'coins', 'heart', 'home', 'star', 'spark', 'book', 'target', 'film', 'globe'].map((k) => <button class={'chip' + (x.ikon === k ? ' on' : '')} onClick={() => setX({ ...x, ikon: k })}><Ic n={k} s={15} /></button>)}</div></div>
    </Modal>
  );
}

function Soha({ id }) {
  const [d, yukla, err] = useData('soha', { id });
  const [fil, setFil] = useState('hammasi');
  const [tahrir, setTahrir] = useState(false);
  useEffect(() => { const f = () => yukla(true); addEventListener('sos-yangila', f); return () => removeEventListener('sos-yangila', f); }, []);
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page"><Skel h={140} /><Skel h={300} /></div>;
  const s = d.soha, c = rang(s.rang), st = d.statlar;
  const F = [['hammasi', 'Hammasi'], ['vazifa', 'Vazifalar'], ['kont', 'Loyihalar'], ['qayd', 'Qaydlar'], ['bajarildi', 'Bajarilgan']];
  const yangi = async () => { const nom = prompt('Nima qo‘shamiz? (masalan: ertaga 10:00 hisobot topshirish)'); if (!nom) return; try { await api('tez', { matn: nom, x: s.id === 'sohasiz' ? {} : { soha_id: s.id } }); toast('Qo‘shildi'); yukla(true); } catch (e) { xato(e); } };
  return (
    <div class="page">
      <div style={`background:${c.bg};border-radius:20px;padding:18px 20px;margin-bottom:18px`} class="col gap12">
        <div class="between"><a href="#/hayot" class="row small" style={`color:${c.fg}`}><Ic n="back" s={15} c={c.fg} />Hayot</a>{s.id !== 'sohasiz' && <button class="ib" onClick={() => setTahrir(true)}><Ic n="dots" c={c.fg} /></button>}</div>
        <div class="row gap12"><span style="width:50px;height:50px;border-radius:14px;background:rgba(255,255,255,.6);display:flex;align-items:center;justify-content:center"><Ic n={s.ikon} s={24} c={c.fg} w={2} /></span><div><h1 style="color:var(--ink)">{s.nom}</h1>{s.izoh && <div class="small" style="color:var(--ink2)">{s.izoh}</div>}</div></div>
        <div class="row">{[[st.bugun, 'bugun'], [st.ochiq, 'ochiq ish'], [st.qayd, 'qayd']].map(([v, l]) => <div style="flex:1;background:rgba(255,255,255,.6);border-radius:12px;padding:8px 12px"><div style="font-family:var(--serif);font-size:20px;color:var(--ink)">{v || 0}</div><div class="small" style="color:var(--ink2)">{l}</div></div>)}</div>
      </div>
      <div class="between" style="margin-bottom:14px"><div class="chips">{F.map(([v, n]) => <button class={'chip' + (fil === v ? ' on' : '')} onClick={() => setFil(v)}>{n}</button>)}</div><button class="btn pri sm" onClick={yangi}><Ic n="plus" s={15} />Qo‘shish</button></div>
      <div class="col gap16">
        {(fil === 'hammasi' || fil === 'kont') && d.konteynerlar.length > 0 && <div class="grid3">{d.konteynerlar.map((x) => { const p = x.bolalar ? x.bajarilgan / x.bolalar : (x.progress || 0) / 100; return <a class="card p col gap8" href={'#/e/' + x.id} style="color:inherit;gap:8px"><span class="lab">{turNom(x.tur)}{x.meta?.bosqich ? ' · ' + x.meta.bosqich : ''}</span><b style="font-family:var(--serif);font-weight:500;font-size:17px">{x.nom}</b><div class="bar"><i style={`width:${Math.round(p * 100)}%;background:${c.fg}`} /></div><span class="mut small">{x.bolalar ? `${x.bajarilgan} / ${x.bolalar}` : (x.progress || 0) + '%'}</span></a>; })}</div>}
        {(fil === 'hammasi' || fil === 'vazifa') && <section class="card p"><h3 class="lab" style="margin-bottom:4px">Vazifalar</h3>{d.vazifalar.length ? <div class="list">{d.vazifalar.map((x) => <Qator x={x} yukla={yukla} />)}</div> : <div class="mut small" style="padding:8px 0">Ochiq vazifa yo‘q.</div>}</section>}
        {(fil === 'hammasi' || fil === 'qayd') && d.qaydlar.length > 0 && <section class="card p"><h3 class="lab" style="margin-bottom:4px">Qaydlar va g‘oyalar</h3><div class="list">{d.qaydlar.map((x) => <Qator x={x} yukla={yukla} />)}</div></section>}
        {fil === 'bajarildi' && <section class="card p">{d.bajarilgan.length ? <div class="list">{d.bajarilgan.map((x) => <Qator x={x} yukla={yukla} />)}</div> : <div class="mut">Hali yo‘q.</div>}</section>}
        {d.moliya && fil === 'hammasi' && <a class="card p between" href="#/moliya" style="color:inherit"><span>Moliya bo‘limi — balans, byudjet, qarzlar</span><Ic n="chev" s={16} /></a>}
      </div>
      {tahrir && <SohaModal s={s} yop={() => setTahrir(false)} ok={() => { setTahrir(false); yukla(true); sohalarYukla(); }} />}
    </div>
  );
}

// ======================= INBOX =======================
export function Inbox() {
  const [d, yukla, err] = useData('inbox');
  const st = useStore();
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page"><Skel h={300} /></div>;
  const ber = async (id, x, m) => { try { await api('saqla', { id, x: { ...x, inbox: false } }); toast(m); yukla(true); } catch (e) { xato(e); } };
  return (
    <div class="page narrow">
      <div class="ph"><div><h1>Inbox</h1><div class="sub">Bot, chat yoki tez qo‘shishdan kelgan, sohasi aniqlanmagan yozuvlar.</div></div></div>
      {!d.items.length ? <Empty>Inbox bo‘sh — hammasi saralangan. 🎉</Empty> : <div class="col gap12">{d.items.map((x) => (
        <div class="card p col gap8">
          <a href={'#/e/' + x.id} style="color:inherit" class="col gap4"><span style="font-weight:500">{x.nom}</span><span class="row gap4"><span class="pill">{turNom(x.tur)}</span>{x.sana && <span class="pill clay">{sanaQ(x.sana)}</span>}</span></a>
          <div class="chips">{st.sohalar.map((s) => { const c = rang(s.rang); return <button class="chip" style={`background:${c.bg};color:${c.fg};border:0`} onClick={() => ber(x.id, { soha_id: s.id }, 'Sohaga biriktirildi')}>{s.nom.split(' ·')[0]}</button>; })}</div>
          <div class="row"><button class="btn sm" onClick={() => ber(x.id, { sana: bugun() }, 'Bugunga')}>Bugun</button><button class="btn sm" onClick={() => ber(x.id, { sana: kunQosh(bugun(), 1) }, 'Ertaga')}>Ertaga</button><span class="grow" /><button class="ib" onClick={async () => { if (!confirm('O‘chirilsinmi?')) return; await api('ochir', { id: x.id }); yukla(true); }}><Ic n="trash" s={16} /></button></div>
        </div>))}</div>}
    </div>
  );
}

// ======================= MOLIYA =======================
export function Moliya() {
  const [oy, setOy] = useState(bugun().slice(0, 7));
  const [d, yukla, err] = useData('moliya', { oy });
  const [tr] = useData('moliyaTrend', null, [oy]);
  const [tez, setTez] = useState('');
  const [byud, setByud] = useState(null);
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  const oyQosh = (n) => { const [y, m] = oy.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1 + n, 1)); setOy(x.toISOString().slice(0, 7)); };
  const qosh = async (e) => { e.preventDefault(); if (!tez.trim()) return; try { const r = await api('tez', { matn: tez }); toast(r.tahlil.tur === 'xarajat' || r.tahlil.tur === 'daromad' ? 'Yozildi' : 'Saqlandi (summa topilmadi — «-25k tushlik» kabi yozing)'); setTez(''); yukla(true); } catch (er) { xato(er); } };
  const yangiTur = async (t) => { const nom = { tolov: 'Yangi doimiy to‘lov', qarz: 'Yangi qarz', maqsad: 'Yangi jamg‘arma' }[t]; try { const r = await api('saqla', { x: { tur: t, nom, soha_id: 'pul', meta: t === 'qarz' ? { yonalish: 'Men berdim' } : t === 'maqsad' ? { yigilgan: 0 } : { kun: 1, turi: 'Xarajat' } } }); ot('e/' + r.id); } catch (e) { xato(e); } };
  return (
    <div class="page">
      <div class="ph"><div><h1>Moliya</h1><div class="sub">Daromad, xarajat, byudjet, qarzlar va jamg‘arma.</div></div>
        <div class="row"><button class="ib" onClick={() => oyQosh(-1)}><Ic n="back" /></button><b style="min-width:120px;text-align:center">{OYLAR2[Number(oy.slice(5)) - 1]} {oy.slice(0, 4)}</b><button class="ib" onClick={() => oyQosh(1)}><Ic n="chev" /></button></div></div>
      <form class="card p row" style="margin-bottom:16px" onSubmit={qosh}><Ic n="plus" c="var(--mut)" /><input class="grow" style="border:0;outline:none;background:transparent;font-size:15px" placeholder="-25k tushlik · +3mln maosh · -120 000 internet" value={tez} onInput={(e) => setTez(e.target.value)} /><button class="btn pri sm" disabled={!tez.trim()}>Yozish</button></form>
      {!d ? <Skel h={300} /> : (() => {
        const bal = d.daromad - d.xarajat, by = d.byudjet || {}, max = Math.max(1, ...d.kategoriyalar.map((k) => k.summa));
        return (
          <div class="col gap16">
            <div class="grid3">
              <div class="card p20 stat"><div class="lab">Balans</div><div class="v" style={`color:${bal >= 0 ? 'var(--ok)' : 'var(--bad)'}`}>{bal >= 0 ? '+' : ''}{fmt(bal)}</div><div class="mut small">so‘m</div></div>
              <div class="card p20 stat"><div class="lab">Daromad</div><div class="v" style="color:var(--ok)">+{fmt(d.daromad)}</div></div>
              <div class="card p20 stat"><div class="lab">Xarajat</div><div class="v">{fmt(d.xarajat)}</div></div>
            </div>
            <div class="grid2" style="align-items:start">
              <section class="card p col gap12"><div class="between"><h2>6 oylik dinamika</h2><span class="row tiny mut gap12"><span class="row gap4"><i class="dot" style="background:var(--ok)" />Daromad</span><span class="row gap4"><i class="dot" style="background:var(--clay)" />Xarajat</span></span></div>
                {!tr ? <Skel h={150} /> : !tr.oylar.length ? <div class="mut small">Ma’lumot yo‘q.</div> : (() => { const mx = Math.max(1, ...tr.oylar.flatMap((o) => [o.daromad, o.xarajat])); return <div class="ustunlar">{tr.oylar.map((o) => <div class="col" style="align-items:center;gap:4px;flex:1"><div class="row" style="align-items:flex-end;gap:3px;height:130px"><i class="bar2" style={`height:${(o.daromad / mx) * 100}%;background:var(--ok)`} title={'+' + fmt(o.daromad)} /><i class="bar2" style={`height:${(o.xarajat / mx) * 100}%;background:var(--clay)`} title={'−' + fmt(o.xarajat)} /></div><span class="tiny mut">{OYLAR2[Number(o.oy.slice(5)) - 1].slice(0, 3)}</span></div>)}</div>; })()}
              </section>
              <section class="card p col gap12"><h2>Xarajat tarkibi</h2>
                {d.kategoriyalar.length ? (() => { const RR = ['#D97757', '#5E7046', '#365F78', '#574683', '#7D5F0E', '#9E3636', '#2F6B5B', '#8A8983']; let a = 0; const jami = d.kategoriyalar.reduce((x, k) => x + k.summa, 0) || 1; const g = d.kategoriyalar.map((k, i) => { const b = a; a += (k.summa / jami) * 360; return `${RR[i % RR.length]} ${b}deg ${a}deg`; }).join(','); return <div class="row gap16"><div style={`width:120px;height:120px;border-radius:60px;background:conic-gradient(${g});flex:none;mask:radial-gradient(circle,transparent 34px,#000 35px);-webkit-mask:radial-gradient(circle,transparent 34px,#000 35px)`} /><div class="col gap4 grow">{d.kategoriyalar.map((k, i) => <div class="between small"><span class="row gap4"><i class="dot" style={`background:${RR[i % RR.length]}`} />{k.nom}</span><span class="mut">{Math.round((k.summa / jami) * 100)}%</span></div>)}</div></div>; })() : <div class="mut small">Bu oyda xarajat yo‘q.</div>}
              </section>
            </div>
            <div class="grid2" style="align-items:start">
              <section class="card p col gap12">
                <div class="between"><h2>Kategoriyalar</h2><button class="btn sm ghost" onClick={() => setByud({ ...by })}>Byudjet</button></div>
                {d.kategoriyalar.length ? d.kategoriyalar.map((k) => { const l = by[k.nom]; return <div class="col gap4"><div class="between small"><span>{k.nom}</span><span class="mut">{fmt(k.summa)}{l ? ' / ' + fmt(l) : ''}</span></div><div class="bar"><i style={`width:${l ? Math.min(100, (k.summa / l) * 100) : (k.summa / max) * 100}%;${l && k.summa > l ? 'background:var(--bad)' : ''}`} /></div></div>; }) : <div class="mut small">Bu oyda xarajat yo‘q.</div>}
              </section>
              <section class="card p"><h2 style="margin-bottom:4px">Oxirgi yozuvlar</h2>{d.oxirgi.length ? <div class="list">{d.oxirgi.map((x) => <a class="li" href={'#/e/' + x.id} style="color:inherit"><Ic n={x.tur === 'daromad' ? 'income' : 'receipt'} s={16} c={x.tur === 'daromad' ? 'var(--ok)' : 'var(--mut)'} /><span class="grow ell">{x.nom}<span class="tiny mut"> · {x.kategoriya || 'Boshqa'}</span></span><span class="small mut">{sanaQ(x.sana)}</span><b style={`font-weight:600;color:${x.tur === 'daromad' ? 'var(--ok)' : 'inherit'}`}>{x.tur === 'daromad' ? '+' : '−'}{fmt(x.summa)}</b></a>)}</div> : <div class="mut small">Yozuv yo‘q.</div>}</section>
            </div>
            <div class="grid3">
              {[['Doimiy to‘lovlar', d.tolovlar, 'tolov'], ['Qarzlar', d.qarzlar, 'qarz'], ['Jamg‘arma', d.maqsadlar, 'maqsad']].map(([t, l, tur]) => (
                <section class="card p"><div class="between" style="margin-bottom:4px"><h3>{t}</h3><button class="ib" onClick={() => yangiTur(tur)} title="Qo‘shish"><Ic n="plus" s={16} /></button></div>
                  {l.length ? <div class="list">{l.map((x) => <a class={'li' + (x.holat === 'bajarildi' ? ' done' : '')} href={'#/e/' + x.id} style="color:inherit"><span class="grow ell nm">{x.nom}</span><span class="small">{tur === 'maqsad' ? `${fmt(x.meta?.yigilgan || 0)} / ${fmt(x.summa)}` : x.summa ? fmt(x.summa) : ''}</span></a>)}</div> : <div class="mut small">Yo‘q</div>}</section>
              ))}
            </div>
          </div>
        );
      })()}
      {byud && <Modal title="Oylik byudjet" onClose={() => setByud(null)} foot={<div class="row" style="justify-content:flex-end"><button class="btn pri" onClick={async () => { try { await api('byudjetSaqla', { byudjet: byud }); toast('Byudjet saqlandi'); setByud(null); yukla(true); } catch (e) { xato(e); } }}>Saqlash</button></div>}>
        <p class="mut small" style="margin:0">Har kategoriya uchun oylik chegara (so‘m). Bo‘sh qoldirilsa — chegara yo‘q.</p>
        {KAT.filter((k) => !['Maosh', 'Loyiha daromadi'].includes(k)).map((k) => <label class="row"><span class="grow">{k}</span><input class="inp" style="width:160px" inputMode="numeric" value={byud[k] || ''} onInput={(e) => setByud({ ...byud, [k]: Number(e.target.value.replace(/\D/g, '')) || 0 })} /></label>)}
      </Modal>}
    </div>
  );
}

// ======================= ELEMENT PANELI =======================
export function ElementPanel({ id, yop }) {
  const [d, yukla, err] = useData('element', { id }, [id]);
  const st = useStore();
  const [yukl, setYukl] = useState(false);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') yop(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const saqla = async (x, jim) => { try { await api('saqla', { id, x }); if (!jim) toast('Saqlandi'); yukla(true); dispatchEvent(new Event('sos-yangila')); } catch (e) { xato(e); } };
  const fayl = async (fs) => { setYukl(true); for (const f0 of fs) { try { const f = await siq(f0); if (f.size > 3.2 * 1048576) { toast(`${f.name} katta (${mb(f.size)}) — Telegram botga yuboring`); continue; } await api('biriktir', { id, fayl: await b64(f), mime: f.type, nomi: f.name }); } catch (e) { xato(e); } } setYukl(false); yukla(true); };
  return (
    <>
      <div class="sideveil" style="z-index:44;position:fixed;inset:0;background:rgba(20,20,19,.25)" onClick={yop} />
      <aside class="drawer">
        {err ? <div style="padding:20px"><Xato m={err} qayta={yukla} /></div> : !d ? <div style="padding:20px" class="col gap12"><Skel h={40} /><Skel h={200} /></div> : (() => {
          const e = d.element, m = e.meta || {};
          const P = (ic, l, v) => <div class="row" style="min-height:40px;border-top:.5px solid var(--line)"><span class="row mut small" style="width:120px;flex:none"><Ic n={ic} s={15} />{l}</span><span class="grow row wrap">{v}</span></div>;
          return (
            <div style="padding:16px 20px 40px" class="col gap12">
              <div class="between"><span class="row mut small"><Ic n={(TUR[e.tur] || [, 'list'])[1]} s={15} />{turNom(e.tur)}{e.ota_nom && <a href={'#/e/' + e.ota_id}>· {e.ota_nom}</a>}</span>
                <div class="row"><button class="ib" title="O‘chirish" onClick={async () => { if (!confirm('Yozuv o‘chirilsinmi?')) return; await api('ochir', { id }); toast('O‘chirildi'); dispatchEvent(new Event('sos-yangila')); yop(); }}><Ic n="trash" s={16} /></button><button class="ib" onClick={yop}><Ic n="x" /></button></div></div>
              <textarea class="inp" style="font-family:var(--serif);font-size:24px;border:0;padding:0;background:transparent;box-shadow:none;resize:none" rows={2} value={e.nom} onBlur={(ev) => ev.target.value !== e.nom && saqla({ nom: ev.target.value }, true)} />
              <div class="col">
                {P('list', 'Turi', <select class="inp" style="width:auto;min-height:32px" value={e.tur} onChange={(ev) => saqla({ tur: ev.target.value })}>{Object.keys(TUR).map((t) => <option value={t}>{turNom(t)}</option>)}</select>)}
                {P('areas', 'Soha', <select class="inp" style="width:auto;min-height:32px" value={e.soha_id || ''} onChange={(ev) => saqla({ soha_id: ev.target.value || null })}><option value="">— Sohasiz</option>{st.sohalar.map((s) => <option value={s.id}>{s.nom}</option>)}</select>)}
                {P('check', 'Holat', <div class="seg">{[['ochiq', 'Ochiq'], ['jarayonda', 'Jarayonda'], ['bajarildi', 'Bajarildi']].map(([v, n]) => <button class={e.holat === v ? 'on' : ''} onClick={() => saqla({ holat: v })}>{n}</button>)}</div>)}
                {!['odat', 'tolov'].includes(e.tur) && P('cal', 'Sana', <><input type="date" class="inp" style="width:auto;min-height:32px" value={e.sana || ''} onChange={(ev) => saqla({ sana: ev.target.value || null }, true)} /><input type="time" class="inp" style="width:auto;min-height:32px" value={e.vaqt || ''} onChange={(ev) => saqla({ vaqt: ev.target.value || null }, true)} /></>)}
                {['xarajat', 'daromad', 'qarz', 'maqsad', 'tolov'].includes(e.tur) && P('coins', 'Summa', <input class="inp" style="width:160px;min-height:32px" inputMode="numeric" defaultValue={e.summa != null ? fmt(e.summa) : ''} onBlur={(ev) => saqla({ summa: ev.target.value }, true)} />)}
                {['xarajat', 'tolov'].includes(e.tur) && P('receipt', 'Kategoriya', <select class="inp" style="width:auto;min-height:32px" value={e.kategoriya || ''} onChange={(ev) => saqla({ kategoriya: ev.target.value })}><option value="">—</option>{KAT.map((k) => <option>{k}</option>)}</select>)}
                {e.tur === 'tolov' && P('repeat', 'Har oy', <><input class="inp" style="width:80px;min-height:32px" inputMode="numeric" defaultValue={m.kun || ''} onBlur={(ev) => saqla({ meta: { kun: Number(ev.target.value) || 1 } }, true)} /><span class="mut small">-kuni</span><button class="btn sm" onClick={async () => { await api('tolandi', { id }); toast('Moliyaga yozildi'); yukla(true); }}>To‘landi</button></>)}
                {e.tur === 'maqsad' && P('target', 'Yig‘ilgan', <><b>{fmt(m.yigilgan || 0)}</b><button class="btn sm" onClick={async () => { const v = prompt('Qancha qo‘shamiz?'); if (!v) return; await api('jamgar', { id, summa: v }); yukla(true); }}>+ Qo‘shish</button></>)}
                {e.tur === 'qarz' && P('debt', 'Yo‘nalish', <div class="seg">{['Men berdim', 'Men oldim'].map((v) => <button class={m.yonalish === v ? 'on' : ''} onClick={() => saqla({ meta: { yonalish: v } })}>{v}</button>)}</div>)}
                {P('link', 'Havola', <input class="inp" style="min-height:32px" type="url" placeholder="https://…" defaultValue={e.havola || ''} onBlur={(ev) => ev.target.value !== (e.havola || '') && saqla({ havola: ev.target.value }, true)} />)}
              </div>
              <div class="field"><span>Qayd</span><textarea class="inp" rows={6} defaultValue={e.matn || ''} placeholder="Fikrlar, konspekt, havolalar…" onBlur={(ev) => ev.target.value !== (e.matn || '') && saqla({ matn: ev.target.value }, true)} /></div>
              {d.bolalar.length > 0 && <div class="col"><span class="lab">Ichidagilar · {d.bolalar.filter((x) => x.holat === 'bajarildi').length}/{d.bolalar.length}</span><div class="list">{d.bolalar.map((x) => <Qator x={x} yukla={yukla} />)}</div></div>}
              <form class="row" onSubmit={async (ev) => { ev.preventDefault(); const i = ev.target.q; if (!i.value.trim()) return; await api('saqla', { x: { tur: 'qadam', nom: i.value.trim(), ota_id: id, soha_id: e.soha_id } }); i.value = ''; yukla(true); }}><Ic n="plus" s={16} c="var(--mut)" /><input name="q" class="grow" style="border:0;outline:none;background:transparent" placeholder="Qadam qo‘shish" /></form>
              <div class="col gap8">
                <div class="between"><span class="lab">Media · {d.fayllar.length}</span><label class="btn sm">{yukl ? <span class="spin" /> : <Ic n="upload" s={15} />}Qo‘shish<input type="file" multiple hidden accept="image/*,video/*,audio/*,application/pdf" onChange={(ev) => { const f = [...ev.target.files]; ev.target.value = ''; f.length && fayl(f); }} /></label></div>
                {d.fayllar.length > 0 && <div class="mgrid" style="grid-template-columns:repeat(3,1fr)">{d.fayllar.map((f) => <a class="mt" href={f.src || f.tgLink || '#'} target="_blank" rel="noopener" style={f.thumb ? `background-image:url('${f.thumb}')` : ''}>{!f.thumb && <Ic n={f.tur === 'ovoz' ? 'audio' : f.tur === 'video' ? 'video' : 'file'} s={22} />}<span class="cap">{f.nom || f.tur}</span></a>)}</div>}
              </div>
            </div>
          );
        })()}
      </aside>
    </>
  );
}
