// Loyihalar markazi: 4–5 loyihani bir qarashda boshqarish — rejim, menejer, faol reja, navbatdagi bandlar,
// ishlanayotgan va joylashni kutayotgan videolar; har biridan bir bosishda video buyurtma, loyiha sahifasi, kalendar.
import { useEffect, useState } from 'preact/hooks';
import { api, rang, sanaQ, ot, brendQoy, kHolat } from './lib.js';
import { Ic, Skel, Empty, Xato, useData, TurPill } from './ui.jsx';
import { TurTanlov, loyihaTurlari } from './turtanlov.jsx';
import { VIDEO_TURLAR } from '../../lib/turlar.ts';

const HOLATI = { yaxshi: ['🟢 Reja bo‘yicha', 'ok'], orqada: ['🟡 Biroz orqada', 'warn'], xavf: ['🔴 Ancha orqada', 'bad'], nomalum: ['⚪ Ma’lumot kam', ''] };
const DAVR = { hafta: 'Hafta', oy: 'Oy', yil: 'Yil' };

export function Loyihalar() {
  const [d, yukla, err] = useData('loyihalarHolat');
  const [och, setOch] = useState(null); // { brend, tur }
  useEffect(() => { const f = () => yukla(true); addEventListener('sos-yangila', f); return () => removeEventListener('sos-yangila', f); }, []);
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  const l = d?.items || [];
  const jami = (k) => l.reduce((a, x) => a + (x[k] || 0), 0);
  return (
    <div class="page wide">
      <div class="ph">
        <div><h1>Loyihalar</h1><div class="sub">Har loyiha alohida: o‘z akkauntlari, xotirasi, rejasi va video turlari. Bir bosishda keyingi video.</div></div>
        <div class="row wrap"><a class="btn" href="#/sozlamalar"><Ic n="plus" s={15} />Loyiha qo‘shish</a></div>
      </div>
      {!d ? <div class="cgrid"><Skel h={260} /><Skel h={260} /><Skel h={260} /></div> : !l.length ? <Empty>Loyiha yo‘q. «Tizim holati → Loyihalar»da birinchi loyihani qo‘shing va Zernio kalitini ulang.</Empty> : <>
        <div class="card lk-st" style="margin-bottom:16px;border:.5px solid var(--line);border-radius:14px;overflow:hidden">
          <a href="#/chat"><b>{jami('ishlanmoqda')}</b><span>ishlanmoqda</span></a>
          <a href="#/chat" class={jami('kutmoqda') ? 'hot' : ''}><b>{jami('kutmoqda')}</b><span>joylashni kutmoqda</span></a>
          <a href="#/kalendar"><b>{jami('bugun')}</b><span>bugun rejada</span></a>
          <a href="#/kalendar" class={jami('otgan') ? 'bad' : ''}><b>{jami('otgan')}</b><span>muddati o‘tgan</span></a>
        </div>
        <div class="cgrid">{l.map((b) => <LoyihaKarta b={b} video={(tur) => setOch({ brend: b.id, tur })} />)}</div>
      </>}
      {och && <TurTanlov brend={och.brend} tur={och.tur} yop={() => setOch(null)} />}
    </div>
  );
}

function LoyihaKarta({ b, video }) {
  const r = rang(b.rang);
  const turlar = loyihaTurlari({ turlar: b.turlar });
  const rj = b.reja;
  const kalendar = () => { brendQoy(b.id); ot('kalendar'); };
  const chat = () => { sessionStorage.setItem('sos-chat-loyiha', String(b.id)); ot('chat'); };
  return (
    <section class="card col lk" style={`border-top:3px solid ${r.fg}`}>
      <div class="col" style="gap:8px;padding:14px 16px 0">
        <div class="between" style="gap:8px;align-items:flex-start">
          <a class="row" style="gap:8px;color:inherit;min-width:0" href={'#/l/' + b.id}><i class="bdot" style={`background:${r.fg};width:11px;height:11px`} /><b class="ell" style="font-family:var(--serif);font-weight:500;font-size:20px">{b.nom}</b></a>
          <span class={'pill ' + (b.ulangan ? 'ok' : '')} style="flex:none">{b.ulangan ? 'Zernio' : 'Ulanmagan'}</span>
        </div>
        <div class="row wrap" style="gap:4px"><span class={'pill' + (b.rejim === 'toliq' ? ' clay' : '')}>{b.rejim === 'toliq' ? '🤖 To‘liq avtonom' : b.rejim === 'avtonom' ? '⚡ Yarim avtonom' : '🛂 Qo‘lda'}</span><span class={'pill' + (b.menejer ? ' blue' : '')}>{b.menejer ? '🤖 Menejer yoqiq' : 'Menejer o‘chiq'}</span>{b.qoralama_reja > 0 && <span class="pill clay">Reja tasdiq kutyapti</span>}</div>
      </div>
      <div class="lk-st">
        <a href={'#/chat'} onClick={chat}><b>{b.ishlanmoqda}</b><span>ishlanmoqda</span></a>
        <a href="#/chat" onClick={chat} class={b.kutmoqda ? 'hot' : ''}><b>{b.kutmoqda}</b><span>joylashni kutmoqda</span></a>
        <button onClick={kalendar}><b>{b.rejada}</b><span>rejada</span></button>
        <button onClick={kalendar} class={b.otgan ? 'bad' : ''}><b>{b.otgan}</b><span>muddati o‘tgan</span></button>
      </div>
      <div class="col" style="gap:8px;padding:0 16px 14px;flex:1">
        {rj ? <div class="col" style="gap:4px">
          <div class="between small" style="gap:6px"><span class="ell">🗓 {DAVR[rj.davr]} · {rj.nom}</span>{rj.holati && <span class={'pill ' + (HOLATI[rj.holati] || HOLATI.nomalum)[1]} style="flex:none">{(HOLATI[rj.holati] || HOLATI.nomalum)[0]}</span>}</div>
          {rj.umumiy_foiz != null && <><div class="bar"><i style={`width:${rj.umumiy_foiz}%`} /></div><span class="tiny mut">Bajarildi {rj.umumiy_foiz}% · vaqt {rj.vaqt_foiz}%{rj.bandlar_jami != null ? ` · kalendar ${rj.bandlar_chiqdi}/${rj.bandlar_jami}` : ''}</span></>}
        </div> : <a class="small" href={'#/l/' + b.id + '/reja'}>Faol reja yo‘q — haftalik reja tuzish →</a>}
        <div class="col" style="gap:2px">
          <span class="lab">Keyingi</span>
          {b.keyingi.length ? b.keyingi.map((k) => <a class="lk-k" href={'#/kontent/' + k.id}><span class="mono tiny mut" style="min-width:58px">{sanaQ(k.sana)}{k.vaqt ? ' ' + k.vaqt : ''}</span><span class="grow ell small">{k.nom}</span><TurPill id={k.video_turi} qisqa /><span class="tiny mut" style="flex:none">{kHolat(k.holat)}</span></a>) : <span class="tiny mut">Kalendarda kelgusi band yo‘q.</span>}
        </div>
        <div class="col" style="gap:4px">
          <span class="lab">Video turlari · {turlar.length === VIDEO_TURLAR.length ? 'hammasi' : turlar.length}</span>
          <div class="chips hscroll">{turlar.slice(0, 12).map((t) => <button class="chip" style="font-size:12px;padding:3px 9px" title={t.qisqa} onClick={() => video(t.id)}>{t.emoji} {t.nom}</button>)}</div>
        </div>
        <span class="grow" />
        <div class="row wrap" style="gap:6px">
          <button class="btn sm clay" onClick={() => video(undefined)}><Ic n="film" s={14} />Video</button>
          <a class="btn sm" href={'#/l/' + b.id}><Ic n="brain" s={14} />Loyiha</a>
          <button class="btn sm ghost" onClick={kalendar}><Ic n="cal" s={14} />Kalendar</button>
          <button class="btn sm ghost" onClick={chat}><Ic n="chat" s={14} />Chat</button>
        </div>
      </div>
    </section>
  );
}
