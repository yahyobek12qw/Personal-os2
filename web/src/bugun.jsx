import { useEffect, useState } from 'preact/hooks';
import { api, xato, salom, sanaUz, sanaQ, fmt, ot, kHolat, set, nisbiy, toast } from './lib.js';
import { Ic, Skel, Ring, SohaPill, Xato, useData, BrendNuqta } from './ui.jsx';
import { chatdaTayyorla } from './kalendar.jsx';

export function Belgi({ x, onBajar }) {
  if (['vazifa', 'qadam', 'dars'].includes(x.tur)) {
    const on = x.holat === 'bajarildi';
    return <button class={'chk' + (on ? ' on' : '')} onClick={(e) => { e.stopPropagation(); onBajar(x); }} aria-label="Bajarildi">{on && <Ic n="check" s={12} w={3} />}</button>;
  }
  return <span style="width:19px;display:flex;justify-content:center;color:var(--mut)"><Ic n={{ voqea: 'cal', qayd: 'pen', goya: 'bulb', havola: 'link', xarajat: 'receipt', daromad: 'income' }[x.tur] || 'list'} s={15} /></span>;
}

export async function bajarAlmashtir(x, yukla) {
  const yangi = x.holat === 'bajarildi' ? 'ochiq' : 'bajarildi';
  x.holat = yangi;
  try { await api('holat', { id: x.id, holat: yangi }); yukla(true); } catch (e) { xato(e); yukla(true); }
}

export function Qator({ x, yukla, sana = true }) {
  return (
    <div class={'li' + (x.holat === 'bajarildi' ? ' done' : '')}>
      <Belgi x={x} onBajar={(y) => bajarAlmashtir(y, yukla)} />
      <a href={'#/e/' + x.id} class="grow col" style="color:inherit;text-decoration:none;gap:3px;min-width:0">
        <span class="nm ell">{x.nom}</span>
        <span class="row wrap gap4">{sana && x.sana && <span class={'pill' + (x.sana < new Date(Date.now() + 18e6).toISOString().slice(0, 10) && x.holat !== 'bajarildi' ? ' bad' : '')}>{sanaQ(x.sana)}{x.vaqt ? ' · ' + x.vaqt : ''}</span>}<SohaPill id={x.soha_id} />{x.ota_nom && <span class="pill">📁 {x.ota_nom}</span>}{x.summa != null && ['xarajat', 'daromad'].includes(x.tur) && <span class="small" style={`font-weight:600;color:${x.tur === 'daromad' ? 'var(--ok)' : 'inherit'}`}>{x.tur === 'daromad' ? '+' : '−'}{fmt(x.summa)}</span>}</span>
      </a>
    </div>
  );
}

export function Bugun({ tez }) {
  const [d, yukla, err] = useData('xulosa');
  useEffect(() => { const f = () => yukla(true); addEventListener('sos-yangila', f); return () => removeEventListener('sos-yangila', f); }, []);
  useEffect(() => { if (d) set({ inbox: d.bugun.inbox, tekshiruv: d.studiya.tekshiruv }); }, [d]);
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page col gap16"><Skel h={60} w="50%" /><div class="grid3"><Skel h={110} /><Skel h={110} /><Skel h={110} /></div><Skel h={260} /></div>;
  const b = d.bugun, p = b.progress;
  const odat = async (o) => { o.done = !o.done; o.streak += o.done ? 1 : -1; yukla(true); try { await api('odat', { id: o.id, done: o.done }); } catch (e) { xato(e); } };
  const k = b.keyingi;
  return (
    <div class="page">
      <div class="ph salomph"><div><div class="mut">{sanaUz(b.sana)}</div><h1>{salom()}, Yahyobek</h1></div>
        <div class="row"><button class="btn" onClick={() => ot('chat')}><Ic n="chat" s={16} />Chatga yozish</button><button class="btn pri" onClick={tez}><Ic n="plus" s={16} />Qo‘shish</button></div></div>

      <div class="grid3" style="margin-bottom:18px">
        <div class="card p20 row gap16" style="background:var(--hero);color:#FAF9F5;border:0">
          <div class="grow col gap4"><span class="lab" style="color:#E8A58C">{k ? 'Keyingi · ' + k.vaqt : 'Bugungi reja'}</span>
            <span style="font-family:var(--serif);font-size:20px;line-height:1.25">{k ? k.nom : p.jami ? (p.jami - p.bajarildi) + ' ta ish qoldi' : 'Reja bo‘sh'}</span></div>
          <Ring p={p.jami ? p.bajarildi / p.jami : 0} size={58} w={5} track="rgba(250,249,245,.15)">{p.bajarildi}/{p.jami}</Ring>
        </div>
        <a class="card p20 col gap4" href="#/kalendar" style="color:inherit;text-decoration:none"><span class="lab">Kontent · 7 kun</span><span class="stat"><span class="v">{d.kontent.length}</span></span><span class="mut small">{d.kontent[0] ? `Keyingisi: ${d.kontent[0].nom} · ${sanaQ(d.kontent[0].sana)}` : 'Rejada chiqish yo‘q'}</span></a>
        <a class="card p20 col gap4" href="#/studiya" style="color:inherit;text-decoration:none"><span class="lab">Studiya</span><span class="stat"><span class="v">{d.studiya.tekshiruv}</span></span><span class="mut small">{d.studiya.tekshiruv ? 'bosqich ko‘rib chiqishingizni kutyapti' : 'Ko‘rib chiqiladigan narsa yo‘q'}</span></a>
      </div>

      <div class="grid2" style="align-items:start">
        <div class="col gap16">
          <section class="card p">
            <div class="between" style="margin-bottom:4px"><h2>Kun rejasi</h2><span class="mut small">{p.bajarildi} / {p.jami}</span></div>
            {b.reja.length ? <div class="list">{b.reja.map((x) => <Qator x={x} yukla={yukla} sana={false} />)}</div> : <div class="mut small" style="padding:6px 0">Bugunga hech narsa yo‘q.</div>}
            <form class="row" style="border-top:.5px solid var(--line);padding-top:8px;margin-top:4px" onSubmit={async (e) => { e.preventDefault(); const i = e.target.q; const v = i.value.trim(); if (!v) return; i.value = ''; try { await api('tez', { matn: v, x: /bugun|ertaga|\d{1,2}[:.]\d{2}|dushanba|seshanba|chorshanba|payshanba|juma|shanba|yakshanba/i.test(v) ? {} : { sana: b.sana } }); yukla(true); } catch (er) { xato(er); } }}><Ic n="plus" s={16} c="var(--mut)" /><input name="q" class="grow" style="border:0;outline:none;background:transparent" placeholder="Bugunga qo‘shish: 15:00 kafedra yig‘ilishi" /></form>
          </section>
          {b.kechikkan.length > 0 && <section class="card p"><div class="between"><h2>Kechikkan</h2><span class="row"><button class="btn sm ghost" onClick={async () => { try { for (const x of b.kechikkan) await api('saqla', { id: x.id, x: { sana: b.sana } }); toast('Hammasi bugunga ko‘chirildi'); yukla(true); } catch (e) { xato(e); } }}>Hammasini bugunga</button><span class="pill bad">{b.kechikkan.length}</span></span></div><div class="list">{b.kechikkan.map((x) => <Qator x={x} yukla={yukla} />)}</div></section>}
          {b.pul.length > 0 && <section class="card p"><h2 style="margin-bottom:6px">Pul eslatmalari</h2><div class="list">{b.pul.map((x) => <a class="li" href={'#/e/' + x.id} style="color:inherit"><Ic n={x.tur === 'qarz' ? 'debt' : 'repeat'} s={16} c="var(--mut)" /><span class="grow">{x.nom}</span><span class="small">{x.summa ? fmt(x.summa) : ''}</span><span class={'pill' + (x.kechikkan ? ' bad' : '')}>{x.kechikkan ? 'Kechikdi' : sanaQ(x.sana)}</span></a>)}</div></section>}
        </div>
        <div class="col gap16">
          <section class="card p">
            <div class="between" style="margin-bottom:10px"><h2>Odatlar</h2><span class="mut small">{b.odatlar.filter((o) => o.done).length} / {b.odatlar.length}</span></div>
            {b.odatlar.length ? <div class="grid3">{b.odatlar.map((o) => (
              <button class="col" style="align-items:center;gap:6px;padding:8px 4px;border-radius:12px" onClick={() => odat(o)}>
                <Ring p={o.done ? 1 : 0} size={46} w={4}><Ic n="check" s={16} w={2.6} c={o.done ? 'var(--clay)' : 'var(--mut2)'} /></Ring>
                <span class="small" style="font-weight:500;text-align:center;line-height:1.25">{o.nom}</span><span class="tiny mut row gap4"><Ic n="flame" s={11} c="var(--clay)" />{o.streak} kun</span>
              </button>))}</div> : <div class="empty small">Odat yo‘q. Chatga «odat: Sport» deb yozing.</div>}
          </section>
          <section class="card p">
            <div class="between" style="margin-bottom:4px"><h2>Kontent rejasi</h2><a class="small" href="#/kalendar">Kalendar →</a></div>
            {d.kontent.length ? <div class="list">{d.kontent.map((x) => <a class="li" href={'#/kontent/' + x.id} style="color:inherit"><Ic n={x.turi === 'karusel' ? 'image' : 'video'} s={16} c="var(--clayD)" /><BrendNuqta id={x.brend_id} /><span class="grow ell">{x.nom}</span><span class="pill">{kHolat(x.holat)}</span><span class="pill clay">{sanaQ(x.sana)}{x.vaqt ? ' · ' + x.vaqt : ''}</span>{(x.turi === 'video' || !x.turi) && ['goya', 'ssenariy'].includes(x.holat) && <button class="btn sm clay" style="flex:none;min-height:28px" onClick={(e) => { e.preventDefault(); e.stopPropagation(); chatdaTayyorla(x); }} title="Chatda ssenariy, tasdiqdan keyin video"><Ic n="spark" s={12} />Tayyorlash</button>}</a>)}</div> : <div class="empty small">Keyingi 7 kunga chiqish rejalashtirilmagan.</div>}
          </section>
          <section class="card p">
            <div class="between" style="margin-bottom:4px"><h2>Oxirgi sahifalar</h2><a class="small" href="#/sahifalar">Hammasi →</a></div>
            {d.sahifalar.length ? <div class="list">{d.sahifalar.map((s) => <a class="li" href={'#/sahifa/' + s.id} style="color:inherit"><span style="width:20px;text-align:center">{s.ikon || '📄'}</span><span class="grow ell">{s.nom}</span><span class="tiny mut">{nisbiy(s.updated_at)}</span></a>)}</div> : <div class="empty small">Hali sahifa yo‘q.</div>}
          </section>
          <Kundalik k={b.kundalik} />
        </div>
      </div>
    </div>
  );
}

function Kundalik({ k }) {
  const [v, setV] = useState(k?.kayfiyat || 0);
  const [m, setM] = useState(k?.matn || '');
  const MOOD = ['Yomon', 'Past', 'O‘rtacha', 'Yaxshi', 'A’lo'];
  const saqla = async (x) => { try { await api('kundalik', x); } catch (e) { xato(e); } };
  return (
    <section class="card p col gap12">
      <h2>Kun qanday o‘tdi?</h2>
      <div class="seg" style="width:100%">{MOOD.map((t, i) => <button class={v === i + 1 ? 'on' : ''} style="flex:1" onClick={() => { setV(i + 1); saqla({ kayfiyat: i + 1 }); }}>{t}</button>)}</div>
      <textarea class="inp" rows={2} placeholder="Bir-ikki qator: bugun nima bo‘ldi, nimani o‘rgandim…" value={m} onInput={(e) => setM(e.target.value)} onBlur={() => m !== (k?.matn || '') && saqla({ matn: m }).then(() => toast('Kundalik saqlandi'))} />
    </section>
  );
}
