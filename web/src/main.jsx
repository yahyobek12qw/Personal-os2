import { render } from 'preact';
import { useEffect, useState, useRef } from 'preact/hooks';
import { api, tg, token, setToken, onKirish, mavzu, mavzuQoy, yol, ot, store, set, sohalarYukla, sahifalarYukla, brendlarYukla, xato, toast, toliqBoshla, toliqMumkin, toliqmi, toliqQoy, toliqKuzat, rang, LS } from './lib.js';
import { Ic, Modal, Skel, useStore } from './ui.jsx';
import { Chat } from './chat.jsx';
import { Bugun } from './bugun.jsx';
import { Hayot, Inbox, Moliya, ElementPanel } from './hayot.jsx';
import { Kalendar, KontentModal, JoylaVazifa } from './kalendar.jsx';
import { LoyihaBolim, bolimNav } from './bolim.jsx';
import { Loyihalar } from './loyihalar.jsx';
import { Studiya, Fayllar, Sozlamalar } from './boshqa.jsx';
import { Tahlil } from './tahlil.jsx';
import { Sahifalar } from './sahifalar.jsx';
import { AgentPanel } from './agent.jsx';
import { Boshqaruv } from './boshqaruv.jsx';

mavzuQoy();
if (tg) { try { tg.ready(); tg.expand(); tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch {} }
toliqBoshla();

// To'liq ekran holati (Telegram yoki brauzer) — tugmalar uchun
function useToliq() {
  const [, y] = useState(0);
  useEffect(() => { const b = toliqKuzat(() => y((n) => n + 1)); y((n) => n + 1); return b; }, []); // obunadan oldin o'zgargan bo'lsa ham holat mos tushadi
  return { mumkin: toliqMumkin(), yoq: toliqmi() };
}

// Shaxsiy bo'limlar (menyuda yig'iladigan «Shaxsiy» guruhi)
const SHAXSIY = [['bugun', 'Bugun', 'sun'], ['kalendar', 'Kalendar', 'cal'], ['moliya', 'Moliya', 'coins'], ['hayot', 'Hayot', 'areas'], ['inbox', 'Inbox', 'inbox'], ['fayllar', 'Fayllar', 'folder'], ['montaj', 'Montaj (umumiy)', 'cut'], ['tahlil', 'Umumiy tahlil va limitlar', 'chart']];
const NAV = [
  ['chat', 'Chat', 'chat'], ['bugun', 'Bugun', 'sun'], ['kalendar', 'Kalendar', 'cal'], ['montaj', 'Montaj', 'cut'],
  ['tahlil', 'Umumiy tahlil', 'chart'], ['moliya', 'Moliya', 'coins'], ['hayot', 'Hayot', 'areas'], ['inbox', 'Inbox', 'inbox'], ['fayllar', 'Fayllar', 'folder'],
];

// ---------------- Kirish ----------------
function Kirish({ ok }) {
  const [bosqich, setB] = useState(0);
  const [kod, setKod] = useState('');
  const [band, setBand] = useState(false);
  const sora = async () => { setBand(true); try { await api('kodSora'); setB(1); toast('Kod Telegram botga yuborildi'); } catch (e) { xato(e); } setBand(false); };
  const tek = async (e) => { e.preventDefault(); setBand(true); try { const r = await api('kodTekshir', { kod }); setToken(r.token); ok(); } catch (er) { xato(er); } setBand(false); };
  return (
    <div class="login"><div class="box">
      <div class="logo" style="width:56px;height:56px;font-size:30px;border-radius:16px;margin:0 auto">S</div>
      <h1>Studiya OS</h1>
      <p class="mut" style="margin:0">Shaxsiy hayot, kontent studiya va ish — bitta joyda.</p>
      {bosqich === 0 ? (
        <button class="btn clay" style="min-height:46px" disabled={band} onClick={sora}>{band ? <span class="spin" /> : <Ic n="tgram" />} Telegram orqali kod olish</button>
      ) : (
        <form class="col gap12" onSubmit={tek}>
          <input class="inp kod" inputMode="numeric" autoFocus maxLength={6} placeholder="••••••" value={kod} onInput={(e) => setKod(e.target.value.replace(/\D/g, ''))} />
          <button class="btn pri" style="min-height:44px" disabled={band || kod.length < 6}>{band ? <span class="spin" /> : 'Kirish'}</button>
          <button type="button" class="btn ghost sm" onClick={sora}>Kodni qayta yuborish</button>
        </form>
      )}
      <p class="tiny mut" style="margin:0">Kod faqat egasining Telegram'iga keladi. Telegram'dagi bot orqali ochsangiz, kod kerak emas.</p>
    </div></div>
  );
}

// ---------------- Buyruqlar paneli (Ctrl+K) ----------------
function Cmdk({ yop }) {
  const [s, setS] = useState('');
  const [r, setR] = useState([]);
  const [i, setI] = useState(0);
  const st = useStore();
  useEffect(() => {
    const t = setTimeout(async () => {
      if (s.trim().length < 2) return setR([]);
      try { setR((await api('qidiruv', { q: s })).items); setI(0); } catch {}
    }, 220);
    return () => clearTimeout(t);
  }, [s]);
  const nav = NAV.filter(([, n]) => !s || n.toLowerCase().includes(s.toLowerCase())).map(([h, n, ic]) => ({ t: n, ic, f: () => ot(h), izoh: 'Bo‘lim' }));
  const sah = s.length < 2 ? st.sahifalar.slice(0, 5).map((p) => ({ t: p.nom, ic: 'page', emoji: p.ikon, f: () => ot('sahifa/' + p.id), izoh: 'Sahifa' })) : [];
  const nat = r.map((x) => ({ t: x.nom, ic: x.turi === 'sahifa' ? 'page' : x.turi === 'kontent' ? 'cal' : x.turi === 'studiya' ? 'film' : 'check', emoji: x.ikon, izoh: x.izoh || x.turi, f: () => ot(x.turi === 'sahifa' ? 'sahifa/' + x.id : x.turi === 'kontent' ? 'kontent/' + x.id : x.turi === 'studiya' ? 'studiya' : 'e/' + x.id) }));
  const amallar = s.trim() ? [{ t: `Chatda so‘rash: “${s.trim().slice(0, 40)}”`, ic: 'chat', f: () => { sessionStorage.setItem('sos-chat-pre', s.trim()); ot('chat'); } }, { t: `Yangi sahifa: “${s.trim().slice(0, 40)}”`, ic: 'plus', f: async () => { const x = await api('sahifaSaqla', { x: { nom: s.trim(), ikon: '📄' } }); sahifalarYukla(); ot('sahifa/' + x.id); } }] : [];
  const hammasi = [...nat, ...sah, ...nav, ...amallar];
  const tanla = (x) => { yop(); x && x.f(); };
  return (
    <div class="veil" onMouseDown={(e) => e.target === e.currentTarget && yop()}>
      <div class="modal cmdk" style="max-width:620px">
        <div class="row" style="padding:14px 16px;border-bottom:.5px solid var(--line)"><Ic n="search" c="var(--mut)" />
          <input autoFocus class="grow" style="border:0;outline:none;background:transparent;font-size:16px" placeholder="Qidirish yoki buyruq…" value={s} onInput={(e) => setS(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, hammasi.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); } else if (e.key === 'Enter') tanla(hammasi[i]); else if (e.key === 'Escape') yop(); }} />
          <span class="kbd">Esc</span></div>
        <div class="res">{hammasi.map((x, k) => <button class={'it' + (k === i ? ' on' : '')} onMouseEnter={() => setI(k)} onClick={() => tanla(x)}>{x.emoji ? <span style="width:18px;text-align:center">{x.emoji}</span> : <Ic n={x.ic} s={17} c="var(--mut)" />}<span class="grow ell">{x.t}</span><span class="tiny mut ell" style="max-width:40%">{x.izoh}</span></button>)}
          {!hammasi.length && <div class="mut" style="padding:16px;text-align:center">Hech narsa topilmadi</div>}</div>
      </div>
    </div>
  );
}

// ---------------- Tez qo'shish ----------------
function TezQosh({ yop }) {
  const [m, setM] = useState('');
  const [t, setT] = useState(null);
  const [band, setBand] = useState(false);
  useEffect(() => { const x = setTimeout(async () => { if (!m.trim()) return setT(null); try { setT(await api('tahlil', { matn: m })); } catch {} }, 300); return () => clearTimeout(x); }, [m]);
  const saqla = async (e) => { e && e.preventDefault(); if (!m.trim()) return; setBand(true); try { const r = await api('tez', { matn: m }); toast('Saqlandi' + (r.tahlil.inbox ? ' · Inbox' : '')); yop(); dispatchEvent(new Event('sos-yangila')); } catch (er) { xato(er); } setBand(false); };
  return (
    <Modal title="Tez qo‘shish" onClose={yop}>
      <form onSubmit={saqla} class="col gap12">
        <textarea class="inp" rows={3} autoFocus placeholder="ertaga 9:00 TATU topshiriq · -25k tushlik · g: yangi g‘oya · odat: Sport" value={m} onInput={(e) => setM(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) saqla(e); }} />
        {t && <div class="row wrap gap4"><span class="pill">{t.tur}</span>{t.sana && <span class="pill clay">{t.sana}{t.vaqt ? ' · ' + t.vaqt : ''}</span>}{t.summa && <span class="pill">{t.summa} so‘m</span>}{t.soha_id && <span class="pill ok">{t.soha_id}</span>}{t.ota_nom && <span class="pill">📁 {t.ota_nom}</span>}{t.inbox && <span class="pill">Inbox</span>}<span class="mut small">→ {t.nom}</span></div>}
        <div class="row" style="justify-content:flex-end"><button class="btn pri" disabled={band || !m.trim()}>{band ? <span class="spin" /> : 'Saqlash'}</button></div>
      </form>
    </Modal>
  );
}

// ---------------- Sahifalar daraxti ----------------
function Daraxt({ ota = null, chuqur = 0, joriy }) {
  const st = useStore();
  const [och, setOch] = useState(() => { try { return JSON.parse(localStorage.getItem('sos-ochiq') || '{}'); } catch { return {}; } });
  const bolalar = st.sahifalar.filter((p) => (p.ota_id || null) === ota);
  const tog = (id) => { const n = { ...och, [id]: !och[id] }; setOch(n); try { localStorage.setItem('sos-ochiq', JSON.stringify(n)); } catch {} };
  return bolalar.map((p) => {
    const bor = st.sahifalar.some((x) => x.ota_id === p.id);
    return (
      <div>
        <a class={'nav' + (joriy === 'sahifa/' + p.id ? ' on' : '')} href={'#/sahifa/' + p.id} style={`padding-left:${6 + chuqur * 14}px`}>
          <span class="tog" onClick={(e) => { e.preventDefault(); e.stopPropagation(); bor && tog(p.id); }} style={bor ? '' : 'opacity:.25'}><Ic n={och[p.id] ? 'down' : 'chev'} s={12} w={2.2} /></span>
          <span style="width:18px;text-align:center;flex:none">{p.ikon || '📄'}</span><span class="ell">{p.nom}</span>
        </a>
        {och[p.id] && bor && <Daraxt ota={p.id} chuqur={chuqur + 1} joriy={joriy} />}
      </div>
    );
  });
}

// Menyu ikki holatli: (1) tashqarida — faqat Umumiy chat, loyihalar ro'yxati va «Yangi loyiha»;
// (2) loyiha ichida (#/l/<id>/…) — shu loyihaning hamma bo'limlari (AI chat, videolar, kalendar, montaj, tahlil, xotira, fayllar, sozlamalar).
function Sidebar({ joriy, open, yop, cmdk }) {
  const st = useStore();
  const [dark, setDark] = useState(mavzu() === 'dark');
  const [yangiL, setYangiL] = useState(false);
  const [asosiy, lid, ltab] = joriy.split('/');
  const ichida = (asosiy === 'l' || asosiy === 'loyiha') && lid;
  const b = ichida ? st.brendlar.find((x) => String(x.id) === lid) : null;
  const tq = useToliq();
  const son = (b && st.loyihaSon?.[b.id]) || {};
  const tanlov = (son.tayyor || 0) + (son.kutmoqda || 0);
  const NAV = bolimNav(b);
  const tabB = NAV.some(([t]) => t === ltab) ? ltab : ltab === 'reja' ? 'kalendar' : ltab === 'joyla' ? 'videolar' : asosiy === 'loyiha' ? 'xotira' : NAV[0][0];
  const loyihalar = st.brendlar.filter((x) => !x.toifasiz);
  const sinov = st.brendlar.find((x) => x.toifasiz);
  const [shaxsiy, setShaxsiy] = useState(LS.g('sos-shaxsiy', '0') === '1');
  const sinovga = async () => { try { const r = sinov ? { id: sinov.id } : await api('sinovOl'); if (!sinov) await brendlarYukla(); yop(); ot('l/' + r.id); } catch (e) { xato(e); } };
  const sev = st.sahifalar.filter((p) => p.sevimli);
  const yangiSahifa = async () => { try { const r = await api('sahifaSaqla', { x: { nom: 'Nomsiz', ikon: '📄' } }); await sahifalarYukla(); ot('sahifa/' + r.id); } catch (e) { xato(e); } };
  return (
    <>
      {open && <div class="sideveil" onClick={yop} />}
      <aside class={'side' + (open ? ' open' : '')}>
        {!ichida ? <>
          <div class="top"><div class="logo">S</div><div class="grow"><div style="font-weight:600">Studiya OS</div><div class="tiny mut">Yahyobek</div></div>
            <button class="ib" title="Qidirish (⌘K)" onClick={cmdk}><Ic n="search" s={17} /></button></div>
          <div class="scroll">
            <a class={'nav' + (asosiy === 'chat' ? ' on' : '')} href="#/chat" onClick={yop}><Ic n="chat" s={17} cls="ic" /><span>Umumiy chat</span></a>
            <a class={'nav' + (asosiy === 'agent' || !asosiy ? ' on' : '')} href="#/agent" onClick={yop}><Ic n="brain" s={17} cls="ic" /><span class="grow">Avtonom agent</span>{st.ochirSon > 0 && <span class="cnt hot" title="O‘chirishga ruxsat so‘rovlari">{st.ochirSon}</span>}{(st.brendlar || []).some((b) => b.rejim === 'toliq') && <span class="avto-dot" title="To‘liq avtonom loyiha bor" />}</a>
            <a class={'nav' + (asosiy === 'boshqaruv' ? ' on' : '')} href="#/boshqaruv" onClick={yop}><Ic n="sliders" s={17} cls="ic" /><span class="grow">Boshqaruv</span><span class="tiny mut">jadval · sarf</span></a>
            <button class="nav" onClick={sinovga}><span class="lbelgi" style="width:22px;height:22px;font-size:12px;background:var(--panel);color:var(--ink2)">🧪</span><span class="grow">Sinov maydoni</span><span class="tiny mut">toifasiz</span></button>
            <div class="sec-t">Loyihalar</div>
            {loyihalar.map((x) => <a class="nav lnav" href={'#/l/' + x.id} onClick={yop}><LoyihaBelgi b={x} /><span class="ell grow">{x.nom}</span>{st.loyihaSon?.[x.id] && (st.loyihaSon[x.id].tayyor || 0) + (st.loyihaSon[x.id].kutmoqda || 0) > 0 && <span class="cnt hot">{(st.loyihaSon[x.id].tayyor || 0) + (st.loyihaSon[x.id].kutmoqda || 0)}</span>}</a>)}
            <button class="nav mut" onClick={() => setYangiL(true)}><Ic n="plus" s={17} cls="ic" /><span>Yangi loyiha</span></button>
            <button class="sec-t" style="width:100%;cursor:pointer" onClick={() => { setShaxsiy(!shaxsiy); LS.s('sos-shaxsiy', shaxsiy ? '0' : '1'); }}><span class="row" style="gap:4px"><Ic n={shaxsiy ? 'down' : 'chev'} s={12} w={2.2} />Shaxsiy</span>{!shaxsiy && st.inbox > 0 && <span class="cnt">{st.inbox}</span>}</button>
            {shaxsiy && <>
              {SHAXSIY.map(([h, n, ic]) => <a class={'nav' + (asosiy === h || (h === 'hayot' && asosiy === 'soha') ? ' on' : '')} href={'#/' + h} onClick={yop}><Ic n={ic} s={17} cls="ic" /><span>{n}</span>{h === 'inbox' && st.inbox > 0 && <span class="cnt">{st.inbox}</span>}</a>)}
              {sev.length > 0 && <div class="tree">{sev.map((p) => <a class={'nav' + (joriy === 'sahifa/' + p.id ? ' on' : '')} href={'#/sahifa/' + p.id} onClick={yop}><span style="width:18px;text-align:center">{p.ikon || '📄'}</span><span class="ell">{p.nom}</span></a>)}</div>}
              <div class="sec-t"><a href="#/sahifalar" style="color:inherit" onClick={yop}>Sahifalar</a><button title="Yangi sahifa" onClick={yangiSahifa}><Ic n="plus" s={14} w={2.2} /></button></div>
              <div class="tree"><Daraxt joriy={joriy} />{!st.sahifalar.length && <button class="nav mut" onClick={yangiSahifa}><Ic n="plus" s={15} /> Birinchi sahifa</button>}</div>
            </>}
          </div>
        </> : <>
          <div class="top" style="flex-direction:column;align-items:stretch;gap:10px">
            <a class="small row mut" style="gap:4px" href="#/chat" onClick={yop}><Ic n="back" s={14} />Barcha loyihalar</a>
            <div class="row" style="gap:10px;min-width:0">{b ? (b.toifasiz ? <span class="lbelgi" style="width:34px;height:34px;font-size:18px;background:var(--panel)">🧪</span> : <LoyihaBelgi b={b} katta />) : <span class="spin" />}<div class="col grow" style="min-width:0"><b class="ell">{b?.nom || 'Loyiha'}</b><span class="tiny mut ell">{!b ? '' : b.toifasiz ? 'toifasiz · sinovlar hech qayerga joylanmaydi' : [b.ulangan ? 'Zernio ulangan' : 'Zernio ulanmagan', b.vizual === 'real' ? 'doim real' : b.vizual === '2d' ? 'doim 2D' : 'real/2D so‘raladi'].join(' · ')}</span></div></div>
          </div>
          <div class="scroll">
            {NAV.map(([t, n, ic]) => <a class={'nav' + (tabB === t ? ' on' : '')} href={`#/l/${lid}/${t}`} onClick={yop}><Ic n={ic} s={17} cls="ic" /><span class="grow">{n}</span>
              {t === 'videolar' && tanlov > 0 && <span class="cnt hot" title="Tayyor yoki tanlovingizni kutmoqda">{tanlov}</span>}
              {t === 'videolar' && !tanlov && son.jarayonda > 0 && <span class="cnt">{son.jarayonda}</span>}</a>)}
            {loyihalar.filter((x) => String(x.id) !== lid).length > 0 && <><div class="sec-t">Boshqa loyihalar</div>
              {loyihalar.filter((x) => String(x.id) !== lid).map((x) => <a class="nav lnav" href={`#/l/${x.id}/${bolimNav(x).some(([t]) => t === tabB) ? tabB : ''}`} onClick={yop}><LoyihaBelgi b={x} /><span class="ell">{x.nom}</span></a>)}</>}
          </div>
        </>}
        <div class="bot">
          {tq.mumkin && <button class="nav" onClick={() => { toliqQoy(!tq.yoq); yop(); }}><Ic n={tq.yoq ? 'unfull' : 'full'} s={17} cls="ic" /><span>{tq.yoq ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}</span></button>}
          <a class={'nav' + (asosiy === 'sozlamalar' ? ' on' : '')} href="#/sozlamalar" onClick={yop}><Ic n="gear" s={17} cls="ic" /><span>Tizim holati</span></a>
          <button class="nav" onClick={() => { const y = dark ? 'light' : 'dark'; mavzuQoy(y); setDark(!dark); set({}); }}><Ic n={dark ? 'sun' : 'moon'} s={17} cls="ic" /><span>{dark ? 'Yorug‘ mavzu' : 'Qorong‘i mavzu'}</span></button>
        </div>
      </aside>
      {yangiL && <YangiLoyiha yop={() => setYangiL(false)} ok={(id) => { setYangiL(false); yop(); ot('l/' + id); }} />}
    </>
  );
}

// Loyiha belgisi: rangli kvadrat + bosh harf
function LoyihaBelgi({ b, katta = false }) {
  const r = rang(b.rang);
  const o = katta ? 34 : 22;
  return <span class="lbelgi" style={`width:${o}px;height:${o}px;font-size:${katta ? 16 : 12}px;background:${r.bg || 'var(--panel)'};color:${r.fg}`}>{String(b.nom || '?').trim().charAt(0).toUpperCase()}</span>;
}

// Yangi loyiha: nom (+ ixtiyoriy Zernio kaliti) → menyuda o'z bo'limi paydo bo'ladi
function YangiLoyiha({ yop, ok }) {
  const [nom, setNom] = useState('');
  const [kalit, setKalit] = useState('');
  const [band, setBand] = useState(false);
  const saqla = async (e) => { e.preventDefault(); if (!nom.trim()) return; setBand(true); try { const r = await api('brendSaqla', { nom: nom.trim(), kalit: kalit.trim() || undefined }); await brendlarYukla(); toast('Loyiha qo‘shildi'); ok(r.id); } catch (er) { xato(er); setBand(false); } };
  return (
    <Modal title="Yangi loyiha" onClose={yop}>
      <form class="col gap12" onSubmit={saqla}>
        <label class="field"><span>Nomi</span><input class="inp" autoFocus value={nom} onInput={(e) => setNom(e.target.value)} placeholder="Masalan: Oshxona" /></label>
        <label class="field"><span>Zernio API kaliti (ixtiyoriy — keyin ham qo‘shsa bo‘ladi)</span><input class="inp" value={kalit} onInput={(e) => setKalit(e.target.value)} placeholder="sk_…" autoComplete="off" /></label>
        <div class="tiny mut">Loyihaning o‘z chati, videolari, kalendari, montaji, tahlili va xotirasi bo‘ladi — boshqa loyihalar bilan aralashmaydi.</div>
        <div class="row" style="justify-content:flex-end"><button class="btn pri" disabled={band || !nom.trim()}>{band ? <span class="spin" /> : 'Qo‘shish'}</button></div>
      </form>
    </Modal>
  );
}

const SARLAVHA = { ...Object.fromEntries(NAV.map(([h, n]) => [h, n])), sahifalar: 'Sahifalar', sozlamalar: 'Tizim holati', agent: 'Avtonom agent', boshqaruv: 'Boshqaruv', soha: 'Hayot', loyiha: 'Loyiha', l: 'Loyiha', loyihalar: 'Loyihalar', studiya: 'Studiya', joyla: 'Joylash' };

function App() {
  const [kirdi, setKirdi] = useState(Boolean(token()) || Boolean(tg));
  const [joriy, setJoriy] = useState(yol());
  const [open, setOpen] = useState(false);
  const [cmdk, setCmdk] = useState(false);
  const [tez, setTez] = useState(false);
  const oxirgi = useRef('bugun');
  const tq = useToliq();
  const stA = useStore(); // loyiha nomi mobil sarlavhada (brendlar yuklangach yangilanadi)

  useEffect(() => { onKirish(() => { setToken(''); if (!tg) setKirdi(false); }); }, []);
  useEffect(() => {
    if (!kirdi) return;
    (async () => {
      if (tg && !token()) { try { setToken((await api('kirishInit', { initData: tg.initData })).token); } catch {} }
      sohalarYukla().catch(() => {});
      sahifalarYukla().catch(() => {});
      brendlarYukla().catch(() => {});
      api('xulosa').then((r) => set({ inbox: r.bugun.inbox, tekshiruv: r.studiya.tekshiruv })).catch(() => {});
    })();
  }, [kirdi]);
  useEffect(() => {
    const f = () => { const y = yol(); if (!/^(e|kontent)\//.test(y)) oxirgi.current = y; setJoriy(y); setOpen(false); };
    addEventListener('hashchange', f);
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdk(true); } };
    addEventListener('keydown', k);
    return () => { removeEventListener('hashchange', f); removeEventListener('keydown', k); };
  }, []);
  useEffect(() => {
    if (!tg) return;
    const bor = joriy.includes('/') || !['', 'agent', 'chat', 'bugun'].includes(joriy);
    try { bor ? tg.BackButton.show() : tg.BackButton.hide(); } catch {}
    const b = () => history.back();
    try { tg.BackButton.onClick(b); } catch {}
    return () => { try { tg.BackButton.offClick(b); } catch {} };
  }, [joriy]);

  if (!kirdi) return <Kirish ok={() => setKirdi(true)} />;

  const ustki = /^(e|kontent)\//.test(joriy);
  const sahifa = ustki ? oxirgi.current : joriy;
  const [bosh, id, t3, t4] = sahifa.split('/');
  let P;
  switch (bosh) {
    case 'chat': P = <Chat id={id} umumiy />; break;
    case 'bugun': P = <Bugun tez={() => setTez(true)} />; break;
    case 'kalendar': P = <Kalendar />; break;
    case 'sahifalar': P = <Sahifalar />; break;
    case 'sahifa': P = <Sahifalar id={id} key={id} />; break;
    case 'studiya': P = id === 'doska' ? <StudiyaDoska key={location.hash} /> : <Studiya />; break;
    case 'montaj': P = id === 'eski' ? <MontajLazy key={id} /> : id === 'opencut' ? <MontajPro key={location.hash} /> : <KesimLazy id={id} key={id || 'royxat'} />; break;
    case 'joyla': P = <JoylaVazifa id={id} key={id} />; break;
    case 'l': P = <LoyihaBolim id={id} tab={t3} sub={t4} key={id} Montaj={KesimLazy} />; break;
    case 'loyiha': P = <LoyihaBolim id={id} tab={t3 || 'xotira'} sub={t4} key={id} Montaj={KesimLazy} />; break;
    case 'loyihalar': P = <Loyihalar />; break;
    case 'tahlil': P = <Tahlil />; break;
    case 'agent': P = <AgentPanel />; break;
    case 'boshqaruv': P = <Boshqaruv />; break;
    case 'moliya': P = <Moliya />; break;
    case 'hayot': case 'soha': P = <Hayot id={id} key={id || 'h'} />; break;
    case 'inbox': P = <Inbox />; break;
    case 'fayllar': P = <Fayllar />; break;
    case 'sozlamalar': P = <Sozlamalar />; break;
    // Bosh sahifa — avtonom agentlar boshqaruvi (nima bo'lyapti, sizdan nima kerak)
    default: P = <AgentPanel />;
  }
  const [ub, uid] = joriy.split('/');
  const orqaga = () => { if (history.length > 1) history.back(); else ot(oxirgi.current); };
  const tab = (h) => (bosh === h || (h === 'agent' && !bosh) ? ' on' : '');
  return (
    <div class={'shell' + ((bosh === 'montaj' && id && id !== 'eski') || (bosh === 'studiya' && id === 'doska') || (bosh === 'l' && t3 === 'montaj' && t4) ? ' tolaekran' : '') + ((bosh === 'montaj' && id && id !== 'eski' && id !== 'opencut') || (bosh === 'l' && t3 === 'montaj' && t4) ? ' kmtola' : '')}>
      <Sidebar joriy={sahifa} open={open} yop={() => setOpen(false)} cmdk={() => { setOpen(false); setCmdk(true); }} tez={() => { setOpen(false); setTez(true); }} />
      <main class="main" id="main">
        <div class="mtop"><button class="ib" onClick={() => setOpen(true)} aria-label="Menyu"><Ic n="menu" /></button><span class="t ell">{(bosh === 'l' || bosh === 'loyiha') ? ((stA.brendlar || []).find((b) => String(b.id) === id) || {}).nom || 'Loyiha' : SARLAVHA[bosh] || (bosh === 'sahifa' ? 'Sahifa' : 'Studiya OS')}</span>{tq.mumkin && <button class="ib" onClick={() => toliqQoy(!tq.yoq)} aria-label={tq.yoq ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'} title={tq.yoq ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}><Ic n={tq.yoq ? 'unfull' : 'full'} /></button>}<button class="ib" onClick={() => setCmdk(true)} aria-label="Qidirish"><Ic n="search" /></button><button class="ib" onClick={() => setTez(true)} aria-label="Qo‘shish"><Ic n="plus" /></button></div>
        {P}
      </main>
      <nav class="tabbar">
        {(bosh === 'l' || bosh === 'loyiha') && id ? <>
          {(((stA.brendlar || []).find((x) => String(x.id) === id) || {}).toifasiz ? [['ovoz', 'Ovoz', 'mic'], ['chat', 'AI chat', 'chat'], ['videolar', 'Videolar', 'film'], ['montaj', 'Montaj', 'cut']] : [['bosh', 'Bosh', 'home'], ['chat', 'AI chat', 'chat'], ['videolar', 'Videolar', 'film'], ['kalendar', 'Kalendar', 'cal']]).map(([t, n, ic], i) => <button class={(t3 || (i === 0 ? t : '')) === t || (t === 'kalendar' && t3 === 'reja') ? 'on' : ''} onClick={() => ot(`l/${id}/${t}`)}><Ic n={ic} s={21} cls="ic" />{n}</button>)}
          <button onClick={() => setOpen(true)}><Ic n="menu" s={21} cls="ic" />Bo‘limlar</button>
        </> : <>
          <button class={tab('chat')} onClick={() => ot('chat')}><Ic n="chat" s={21} cls="ic" />Chat</button>
          <button class={tab('agent')} onClick={() => ot('agent')}><span class="tb-ic"><Ic n="brain" s={21} cls="ic" />{stA.ochirSon > 0 && <i class="tb-n">{stA.ochirSon}</i>}</span>Agent</button>
          <button class={tab('l')} onClick={() => setOpen(true)}><Ic n="layers" s={21} cls="ic" />Loyihalar</button>
        </>}
      </nav>
      {ub === 'e' && uid && <ElementPanel id={uid} yop={orqaga} />}
      {ub === 'kontent' && uid && <KontentModal id={uid} yop={orqaga} />}
      {cmdk && <Cmdk yop={() => setCmdk(false)} />}
      {tez && <TezQosh yop={() => setTez(false)} />}
    </div>
  );
}

// Montaj Pro — OpenCut asosidagi to'liq muharrir (studiya-os.vercel.app/tahrir, bir xil origin)
function MontajPro() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  const src = q.get('src');
  const k = q.get('kontent');
  const yol = src || k ? `/tahrir/projects?yangi=1${src ? '&src=' + encodeURIComponent(src) : ''}&nom=${encodeURIComponent(q.get('nom') || 'Yangi montaj')}${k ? '&kontent=' + encodeURIComponent(k) : ''}` : '/tahrir/projects';
  return <div class="montajpro"><iframe src={yol} title="Montaj" allow="autoplay; fullscreen; clipboard-read; clipboard-write" /></div>;
}

// Studiya doskasi (to'liq: loyihalar, variantlar, qahramonlar, ovozlar, joylash) — eski doska shu ilova ichida.
// /app/* va /api/studio Studiya OS domeniga rewrite qilingan; kirish — Telegram initData (Telegram ichida o'zinikini,
// brauzerda server egasi nomidan imzolab beradi).
function StudiyaDoska() {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    (async () => {
      const q = new URLSearchParams(location.hash.split('?')[1] || '');
      let d = tg && tg.initData;
      if (!d) { try { d = (await api('studioInit')).initData; } catch (e) { xato(e); return; } }
      const h = new URLSearchParams({ tgWebAppData: d, tgWebAppVersion: '7.10', tgWebAppPlatform: 'web' });
      if (q.get('l')) h.set('l', q.get('l'));
      setSrc('/app#' + h.toString());
    })();
  }, []);
  return <div class="montajpro">{src ? <iframe src={src} title="Studiya doskasi" allow="autoplay; fullscreen; clipboard-read; clipboard-write" /> : <div class="page"><Skel h={300} /></div>}</div>;
}

// Montaj (yangi, o'zimizniki) — alohida modul, kerak bo'lganda yuklanadi
function KesimLazy({ id, brend = null, baza = 'montaj' }) {
  const [M, setM] = useState(null);
  useEffect(() => { import('./kesim/index.jsx').then((m) => setM(() => m.Montaj2)).catch(xato); }, []);
  return M ? <M id={id} brend={brend} baza={baza} /> : <div class="page"><div class="row"><span class="spin" /> Montaj yuklanmoqda…</div></div>;
}

// Montaj (eski, tezkor) — og'ir modul, faqat kerak bo'lganda yuklanadi
function MontajLazy({ id }) {
  const [M, setM] = useState(null);
  useEffect(() => { import('./montaj.jsx').then((m) => setM(() => m.Montaj)).catch(xato); }, []);
  return M ? <M id={id} /> : <div class="page"><div class="row"><span class="spin" /> Montaj yuklanmoqda…</div></div>;
}

render(<App />, document.getElementById('root'));
