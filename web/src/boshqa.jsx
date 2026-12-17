import { useEffect, useRef, useState } from 'preact/hooks';
import { api, chatApi, xato, toast, nisbiy, sanaQ, ot, kHolat, STUDIYA_HOLAT, fmt, mb, LS, setToken, sahifalarYukla, siq, b64, rang, brendlarYukla, store } from './lib.js';
import { Ic, Skel, Empty, Xato, useData, Modal, md, useStore, BrendFiltr } from './ui.jsx';
import { KoribChiqish } from './korib.jsx';

// ======================= STUDIYA =======================
const AGENT_H = { navbatda: 'Navbatda', ishlanmoqda: 'Ishlanmoqda', olindi: 'Ishlanmoqda', tasdiq: 'Joylashni kutmoqda', tasdiqlandi: 'Tasdiqlandi', bajarildi: 'Tayyor', joylandi: 'Joylandi', xato: 'Xato', rad: 'Almashtirildi' };
export function Studiya() {
  const [d, yukla, err] = useData('studiya');
  const [video, setVideo] = useState(null);
  const st = useStore();
  const biriktir = async (l, v) => { try { await api('studioBrend', { id: l.id, brend_id: v || null }); toast(v ? 'Loyihaga biriktirildi' : 'Loyihadan chiqarildi'); yukla(true); } catch (e) { xato(e); } };
  if (err) return <div class="page"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page"><Skel h={50} w="40%" /><div class="grid3" style="margin-top:20px"><Skel h={260} /><Skel h={260} /><Skel h={260} /></div></div>;
  const kut = d.kutubxona.reduce((a, x) => ({ ...a, [x.tur]: x.n }), {});
  const royxat = d.loyihalar.filter((l) => !st.brend || l.brend_id === st.brend);
  return (
    <div class="page wide">
      <div class="ph">
        <div><h1>Studiya</h1><div class="sub">Videolar bosqichma-bosqich: ssenariy → ovoz → referenslar → sahnalar → video → reliz.</div></div>
        <div class="row wrap"><a class="btn" href="#/studiya/doska"><Ic n="film" s={16} />To‘liq doska</a><button class="btn clay" onClick={() => ot('kalendar')}><Ic n="cal" s={16} />Kontent rejasi</button></div>
      </div>
      <div class="grid4" style="margin-bottom:18px">
        <div class="card p stat"><div class="lab">Videolar</div><div class="v">{royxat.length}</div></div>
        <div class="card p stat"><div class="lab">Ko‘rib chiqing</div><div class="v" style="color:var(--clayD)">{d.loyihalar.reduce((a, l) => a + l.tekshiruvda, 0)}</div><div class="mut small">bosqich</div></div>
        <div class="card p stat"><div class="lab">Kutubxona</div><div class="v">{Object.values(kut).reduce((a, b) => a + b, 0)}</div><div class="mut small">{kut.qahramon || 0} qahramon · {kut.ovoz || 0} ovoz · {kut.uslub || 0} uslub</div></div>
        <div class="card p stat"><div class="lab">Agent</div><div class="v">{d.agent.filter((a) => ['navbatda', 'ishlamoqda', 'olindi'].includes(a.holat)).length}</div><div class="mut small">navbatda / ishlamoqda</div></div>
      </div>
      <h2 style="margin:6px 0 10px">Ko‘rib chiqish</h2>
      <KoribChiqish url={d.url} onOzgar={() => yukla(true)} />
      <div class="between wrap" style="margin:28px 0 10px;gap:10px"><h2>Videolar</h2><BrendFiltr /></div>
      {!royxat.length ? <Empty>{d.loyihalar.length ? 'Bu loyihaga hali video biriktirilmagan. Videoni biriktirish: «Hamma loyihalar» → kartadagi «Loyiha» ro‘yxati.' : 'Studiyada video yo‘q. Yangi video studiya doskasida («To‘liq doska») ochiladi.'}</Empty> : (
        <div class="cgrid">{royxat.map((l) => (
          <div class="card col" style="overflow:hidden">
            {l.video ? <button class="thumb" style={`aspect-ratio:16/10;border-radius:0;background-image:${l.rasm ? `url('${l.rasm}')` : 'none'}`} onClick={() => setVideo(l)}><span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span style="width:46px;height:46px;border-radius:23px;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center"><Ic n="play" c="#fff" s={20} /></span></span></button>
              : <div class="thumb" style={`aspect-ratio:16/10;border-radius:0;${l.rasm && /^https/.test(l.rasm) ? `background-image:url('${l.rasm}')` : ''};display:flex;align-items:center;justify-content:center`}>{!l.rasm && <Ic n="film" s={30} c="var(--mut2)" />}</div>}
            <div class="col gap8" style="padding:14px 16px 16px;gap:8px">
              <div class="between"><span class="lab">#{l.id}{l.format ? ' · ' + l.format : ''}{l.reklama ? ' · ' + l.reklama : ''}</span>{l.tekshiruvda > 0 && <span class="pill clay">{l.tekshiruvda} ko‘rib chiqing</span>}</div>
              <b style="font-family:var(--serif);font-weight:500;font-size:18px;line-height:1.25">{l.nom}</b>
              {st.brendlar.length > 0 && <label class="row small mut" style="gap:6px"><span>Loyiha</span><select class="inp" style={`min-height:30px;padding:3px 26px 3px 8px;font-size:13px;width:auto;flex:1;${l.brend_id ? `color:${rang((st.brendlar.find((b) => b.id === l.brend_id) || {}).rang).fg}` : ''}`} value={l.brend_id || ''} onChange={(e) => biriktir(l, Number(e.target.value) || null)}><option value="">— Biriktirilmagan</option>{st.brendlar.map((b) => <option value={b.id}>{b.nom}</option>)}</select></label>}
              <div class="bar"><i style={`width:${l.foiz}%`} /></div>
              <div class="pipe">{l.tugunlar.map((t) => <span class={t.holat} title={STUDIYA_HOLAT[t.holat] || t.holat}>{t.nom}</span>)}{l.sahnalar > 0 && <span>{l.sahnalar} sahna</span>}</div>
              {l.reja.length > 0 && <div class="row wrap gap4">{l.reja.map((r) => <a class="pill clay" href={'#/kontent/' + r.id}>📅 {r.sana ? sanaQ(r.sana) : 'sanasiz'} · {kHolat(r.holat)}</a>)}</div>}
              <div class="row wrap" style="margin-top:4px"><a class="btn sm pri" href={'#/studiya/doska?l=' + l.id}>Doskada ochish</a>{l.video && <button class="btn sm" onClick={() => ot('montaj?src=' + encodeURIComponent(l.video.proksi) + '&nom=' + encodeURIComponent(l.nom))}><Ic n="cut" s={14} />Montaj</button>}<span class="grow" /><span class="tiny mut">{nisbiy(l.updated_at || l.created_at)}</span></div>
            </div>
          </div>))}</div>
      )}
      <h2 style="margin:28px 0 10px">Agent ishlari</h2>
      <div class="card p">{d.agent.length ? <div class="list">{d.agent.map((a) => { const h = a.media && ['tasdiq', 'bajarildi', 'tasdiqlandi'].includes(a.holat) ? '#/joyla/' + a.id : a.suhbat_id ? '#/chat/' + a.suhbat_id : null; const ich = <><span class={'pill ' + (a.holat === 'bajarildi' || a.holat === 'joylandi' ? 'ok' : a.holat === 'xato' ? 'bad' : 'blue')}>{AGENT_H[a.holat] || a.holat}</span><span class="pill">{a.bosqich || a.tur}</span><span class="grow ell">#{a.id} · {String(a.buyruq || '').replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, '')}</span><span class="tiny mut">{nisbiy(a.updated_at)}</span>{h && h.startsWith('#/joyla') && <span class="pill clay">Joylash</span>}</>; return h ? <a class="li" href={h} style="color:inherit">{ich}</a> : <div class="li">{ich}</div>; })}</div> : <div class="mut">Hali yo‘q.</div>}</div>
      {video && <Modal title={video.nom} onClose={() => setVideo(null)}><video src={video.video.proksi} controls playsInline style="width:100%;max-height:70vh;border-radius:12px;background:#000" /></Modal>}
    </div>
  );
}

// ======================= FAYLLAR =======================
// Fayl sanasi: Bugun / Kecha / 18-noyabr (Toshkent vaqti)
const faylKun = (s) => { if (!s) return 'Sanasiz'; const t = new Date(new Date(s).getTime() + 5 * 3600e3).toISOString().slice(0, 10); return sanaQ(t); };
const FTUR = { video: 'Video', rasm: 'Rasm', ovoz: 'Ovoz', fayl: 'Hujjat' };

// Video kadri: ko‘rinishga kelganda bir marta olinadi va serverda saqlanadi (keyingi safar darhol chiqadi)
const kadrNavbat = []; let kadrBand = false;
function kadrOl(f) {
  return new Promise((ok) => { kadrNavbat.push({ f, ok }); kadrYur(); });
}
async function kadrYur() {
  if (kadrBand || !kadrNavbat.length) return; kadrBand = true;
  const { f, ok } = kadrNavbat.shift();
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = f.src;
  let tugadi = false;
  const yakun = (r) => { if (tugadi) return; tugadi = true; v.removeAttribute('src'); v.load(); kadrBand = false; ok(r); kadrYur(); };
  const t = setTimeout(() => yakun(null), 20000);
  v.onloadedmetadata = () => { try { v.currentTime = Math.min(1.2, (v.duration || 2) * 0.15); } catch { yakun(null); } };
  v.onseeked = () => { try { const w = 360, h = Math.round(w * (v.videoHeight || 640) / (v.videoWidth || 360)); const c = document.createElement('canvas'); c.width = w; c.height = Math.min(h, 640); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const r = c.toDataURL('image/jpeg', 0.72); clearTimeout(t); yakun(r.length > 2000 ? r : null); } catch { clearTimeout(t); yakun(null); } };
  v.onerror = () => { clearTimeout(t); yakun(null); };
}
function FaylKarta({ f, och }) {
  const [rasm, setRasm] = useState(f.thumb || null);
  const ref = useRef();
  useEffect(() => {
    if (rasm || f.tur !== 'video' || f.katta || !f.src) return;
    const io = new IntersectionObserver(async (e) => {
      if (!e[0].isIntersecting) return; io.disconnect();
      const r = await kadrOl(f); if (!r) return; setRasm(r); api('faylRasm', { kalit: String(f.id), rasm: r }).catch(() => {});
    }, { rootMargin: '200px' });
    ref.current && io.observe(ref.current); return () => io.disconnect();
  }, [f.id]);
  const img = rasm || f.muqova;
  return (
    <button class="ft" ref={ref} onClick={() => och(f)}>
      <div class="ftimg" style={img ? `background-image:url('${img}')` : ''}>
        {!img && <Ic n={f.tur === 'ovoz' ? 'audio' : f.tur === 'video' ? 'video' : f.tur === 'rasm' ? 'image' : 'file'} s={26} />}
        {f.tur === 'video' && <span class="ftplay"><Ic n="play" s={14} /></span>}
        {f.tur === 'ovoz' && <span class="ftplay"><Ic n="audio" s={14} /></span>}
        <span class="fttag">{f.manba === 'studiya' ? 'Studiya' : f.manba === 'agent' ? 'Agent' : FTUR[f.tur] || f.tur}</span>
      </div>
      <div class="ftcap"><span class="ell2">{f.element?.nom || f.nom}</span><span class="tiny mut">{faylKun(f.sana)}{f.hajm ? ' · ' + mb(f.hajm) : ''}{f.versiya > 0 ? ` · +${f.versiya} oraliq versiya` : ''}</span></div>
    </button>
  );
}

// brend — loyiha bo'limi ichida: faqat shu loyiha fayllari
export function Fayllar({ brend = null } = {}) {
  const [tur, setTur] = useState('');
  const [d, yukla, err] = useData('fayllar', tur ? { tur } : {}, [tur]);
  const [kor, setKor] = useState(null);
  const [s, setS] = useState('');
  const [yukl, setYukl] = useState(false);
  const [guruh, setGuruh] = useState(LS.g('sos-fayl-guruh', 'loyiha'));
  const st = useStore();
  const yuklash = async (fs) => { setYukl(true); for (const f0 of fs) { try { const f = await siq(f0); if (f.size > 3.2 * 1048576) { toast(`${f.name}: 3 MB dan katta — Telegram botga yuboring`); continue; } await api('faylYukla', { fayl: await b64(f), mime: f.type, nomi: f.name, brend_id: st.brend || null }); } catch (e) { xato(e); } } setYukl(false); toast('Yuklandi'); yukla(true); };
  const loyihaga = async (f, v) => { try { const r = await api('faylLoyiha', { element_id: f.element.id, brend_id: v }); toast(v ? `Loyihaga o‘tdi${r.kochdi ? ' · Telegram’da ham ko‘chdi' : ''}` : 'Loyihadan olindi'); setKor({ ...f, brend_id: v }); yukla(true); } catch (e) { xato(e); } };
  const royxat = d ? d.items.filter((f) => (!s || String(f.element?.nom || f.nom || '').toLowerCase().includes(s.toLowerCase())) && (brend ? f.brend_id === brend : !st.brend || f.brend_id === st.brend)) : [];
  // Bo‘limlar: loyiha → sana (yoki faqat sana)
  const sanaBoyicha = (l) => { const m = new Map(); for (const f of l) { const k = faylKun(f.sana); (m.get(k) || m.set(k, []).get(k)).push(f); } return [...m.entries()]; };
  const bolimlar = guruh === 'sana' ? [[null, royxat]] : [...st.brendlar.map((b) => [b, royxat.filter((f) => f.brend_id === b.id)]), [{ id: 0, nom: 'Loyihasiz (Telegram arxivi va boshqalar)' }, royxat.filter((f) => !f.brend_id || !st.brendlar.some((b) => b.id === f.brend_id))]].filter(([, l]) => l.length);
  return (
    <div class="page wide">
      <div class="ph"><div><h1>Fayllar</h1><div class="sub">Loyiha va sana bo‘yicha. Videolar ustida kadri, ovozda loyiha muqovasi. Katta fayllar (20 MB+) Telegram’da ochiladi.</div></div>
        <label class="btn pri">{yukl ? <span class="spin" /> : <Ic n="upload" s={16} />}Yuklash<input type="file" multiple hidden onChange={(e) => { const f = [...e.target.files]; e.target.value = ''; f.length && yuklash(f); }} /></label></div>
      {!brend && <div style="margin-bottom:10px"><BrendFiltr /></div>}
      <div class="between wrap" style="margin-bottom:14px;gap:8px">
        <div class="chips hscroll">{[['', 'Hammasi'], ['video', 'Video'], ['rasm', 'Rasm'], ['ovoz', 'Ovoz'], ['fayl', 'Hujjat']].map(([v, n]) => <button class={'chip' + (tur === v ? ' on' : '')} onClick={() => setTur(v)}>{n}</button>)}</div>
        <div class="row" style="gap:8px;flex:1;justify-content:flex-end;min-width:0">
          <div class="seg">{[['loyiha', 'Loyiha'], ['sana', 'Sana']].map(([v, n]) => <button class={guruh === v ? 'on' : ''} onClick={() => { setGuruh(v); LS.s('sos-fayl-guruh', v); }}>{n}</button>)}</div>
          <input class="inp" style="width:200px;min-width:0;flex:1;max-width:240px" placeholder="Nomi bo‘yicha…" value={s} onInput={(e) => setS(e.target.value)} />
        </div>
      </div>
      {err ? <Xato m={err} qayta={yukla} /> : !d ? <div class="fgrid">{[1, 2, 3, 4, 5, 6].map(() => <Skel h={190} />)}</div> : !royxat.length ? <Empty>{d.items.length ? 'Bu filtrga mos fayl yo‘q.' : 'Fayl yo‘q. Botga rasm/video yuborsangiz yoki yozuvga biriktirsangiz, shu yerda chiqadi.'}</Empty> : (
        <div class="col" style="gap:22px" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); yuklash([...e.dataTransfer.files]); }}>
          {bolimlar.map(([b, l]) => (
            <section>
              {b && <h2 class="fsek">{b.id ? <i class="bdot" style={`background:${rang(b.rang).fg}`} /> : <Ic n="folder" s={16} c="var(--mut)" />}{b.nom}<span class="tiny mut" style="font-family:var(--sans)">{l.length} ta</span></h2>}
              {sanaBoyicha(l).map(([kun, fl]) => (
                <div style="margin-bottom:12px">
                  <div class="fsana">{kun}</div>
                  <div class="fgrid">{fl.map((f) => <FaylKarta f={f} och={setKor} key={f.id} />)}</div>
                </div>))}
            </section>))}
        </div>
      )}
      {kor && <Modal title={kor.element?.nom || kor.nom || 'Fayl'} onClose={() => setKor(null)} foot={<div class="row wrap">{kor.element && st.brendlar.length > 0 && <select class="inp" style="width:auto;min-height:34px;padding:4px 28px 4px 10px;font-size:13px" value={kor.brend_id || ''} onChange={(e) => loyihaga(kor, Number(e.target.value) || null)}><option value="">📁 Loyihasiz</option>{st.brendlar.map((b) => <option value={b.id}>📁 {b.nom}</option>)}</select>}{kor.element && <a class="btn sm" href={'#/e/' + kor.element.id} onClick={() => setKor(null)}>Yozuvni ochish</a>}{kor.tgLink && <a class="btn sm" href={kor.tgLink} target="_blank" rel="noopener">Telegram’da <Ic n="up" s={13} /></a>}{(kor.tur === 'video' || kor.tur === 'ovoz') && kor.src && <button class="btn sm" onClick={() => { setKor(null); ot('montaj?src=' + encodeURIComponent(kor.src) + '&nom=' + encodeURIComponent(kor.element?.nom || kor.nom || 'Montaj')); }}><Ic n="cut" s={14} />Montajda ochish</button>}<span class="grow" />{kor.hajm && <span class="tiny mut">{mb(kor.hajm)}</span>}</div>}>
        {kor.katta ? <div class="empty">Fayl katta ({mb(kor.hajm)}) — Telegram’da oching.</div>
          : kor.tur === 'video' ? <><video src={kor.src} controls playsInline style="width:100%;max-height:65vh;border-radius:12px;background:#000" />
            {kor.versiya > 0 && kor.brend_id && <a class="small row" style="gap:6px;margin-top:10px" href={`#/l/${kor.brend_id}/videolar/${kor.agent_id}`} onClick={() => setKor(null)}><Ic n="layers" s={14} />Yana {kor.versiya} ta oraliq versiya (namuna, qaytarilganlar) — video sahifasida</a>}</>
          : kor.tur === 'ovoz' ? <audio src={kor.src} controls style="width:100%" />
          : kor.tur === 'rasm' ? <img src={kor.src || kor.thumb} style="width:100%;border-radius:12px" />
          : <a class="btn" href={kor.src} target="_blank" rel="noopener">Faylni ochish</a>}
      </Modal>}
    </div>
  );
}

// ======================= TAHLIL =======================
export function Research({ ichki } = {}) {
  const stT = useStore();
  const [savol, setSavol] = useState('');
  const [band, setBand] = useState(false);
  const [natija, setNatija] = useState(null);
  const [stat] = useData('akkauntStat');
  const [sah] = useData('sahifalar');
  const izla = async (s) => {
    const q = String(s ?? savol).trim(); if (q.length < 3) return;
    setSavol(q); setBand(true); setNatija(null);
    try { const r = await api('research', { savol: q, saqla: true, brend_id: stT.brend || null }); setNatija(r); sahifalarYukla(); } catch (e) { xato(e); }
    setBand(false);
  };
  const claudega = async () => {
    const q = savol.trim(); if (q.length < 3) return;
    setBand(true);
    try {
      const r = await chatApi('yoz', { model: 'claude-agent', matn: `Chuqur internet research qil va natijani sahifa qilib saqla (manbalar bilan): ${q}` });
      toast('Claude’ga yuborildi — javob chatda chiqadi'); ot('chat/' + r.id);
    } catch (e) { xato(e); }
    setBand(false);
  };
  const k = stat?.kesh?.data;
  const tadqiq = (sah?.sahifalar || []).filter((p) => p.ikon === '🔎').slice(0, 12);
  return (
    <div class={ichki ? '' : 'page'}>
      {!ichki && <div class="ph"><div><h1>Research</h1><div class="sub">Internetdan research va trendlar. Har research sahifa bo‘lib saqlanadi.</div></div></div>}
      <form class="card p20 col gap12" onSubmit={(e) => { e.preventDefault(); izla(); }}>
        <div class="row"><Ic n="globe" c="var(--clayD)" /><input class="grow" style="border:0;outline:none;background:transparent;font-size:17px" placeholder="Nimani o‘rganamiz? Masalan: o‘zbek Instagram’ida komediya Reels trendlari" value={savol} onInput={(e) => setSavol(e.target.value)} /><button class="btn clay" disabled={band || savol.trim().length < 3}>{band ? <span class="spin" /> : 'Izlash'}</button></div>
        <div class="row wrap small mut" style="gap:8px"><span class="grow" style="flex:1 1 220px">«Izlash» — tez (Gemini, darhol). Chuqur va aniq research uchun obunadagi Claude’ga yuboring (odatda 5–15 daqiqa, natija chatga keladi).</span><button type="button" class="btn sm" disabled={band || savol.trim().length < 3} onClick={claudega}><Ic n="spark" s={14} />Claude bilan chuqur</button></div>
        <div class="chips">{['Instagram Reels’da hozir qaysi formatlar ko‘p tarqalyapti', 'O‘quvchi va o‘qituvchilar haqidagi kulgili kontent g‘oyalari: xorijiy namunalar', 'YouTube Shorts algoritmi 2026: ko‘rish vaqti va hook', 'Kichik biznes uchun CRM reklamasi — raqobatchilar qanday kontent qilyapti'].map((t) => <button type="button" class="chip" onClick={() => izla(t)}>{t}</button>)}</div>
      </form>
      {band && <div class="card p20" style="margin-top:16px"><div class="row"><span class="spin" /> Internetdan izlanmoqda va manbalar o‘qilmoqda… (30–60 s)</div></div>}
      {natija && <div class="card p20" style="margin-top:16px">
        <div class="between" style="margin-bottom:8px"><span class="lab">Natija · {natija.manbalar.length} manba</span><span class="row">{natija.sahifa_id && <a class="btn sm" href={'#/sahifa/' + natija.sahifa_id}><Ic n="page" s={14} />Sahifada ochish</a>}<button class="btn sm" onClick={() => { sessionStorage.setItem('sos-chat-pre', `«${savol}» bo‘yicha research natijasi:\n\n${natija.matn.slice(0, 3000)}\n\nShu asosida menga 5 ta kontent g‘oyasi ber:`); ot('chat'); }}><Ic n="chat" s={14} />Chatda davom ettirish</button></span></div>
        <div class="msg m" dangerouslySetInnerHTML={{ __html: md(natija.matn) }} />
        {natija.manbalar.length > 0 && <><hr class="sep" /><div class="col gap4">{natija.manbalar.map((m, i) => <a href={m.url} target="_blank" rel="noopener" class="small ell">[{i + 1}] {m.nom}</a>)}</div></>}
      </div>}
      <div class={k?.jami ? 'grid2' : 'col'} style="margin-top:20px;align-items:start">
        {k?.jami && <section class="card p col gap12">
          <div class="between"><h2>product CRM · Instagram</h2>{stat?.kesh?.vaqt && <span class="tiny mut">{nisbiy(stat.kesh.vaqt)}</span>}</div>
          {k?.jami ? <div class="grid3" style="gap:10px">{[['Ko‘rishlar', k.jami.views], ['Qamrov', k.jami.reach], ['Layk', k.jami.likes], ['Izoh', k.jami.comments], ['Ulashish', k.jami.shares], ['Saqlash', k.jami.saves]].map(([n, v]) => <div class="stat"><div class="tiny mut">{n}</div><div class="v" style="font-size:22px">{fmt(v)}</div></div>)}</div> : <div class="mut small">Hisobot hali yo‘q — agent kunlik hisobotni yig‘gach chiqadi.</div>}
          {k?.jami?.engagementRate != null && <div class="small mut">Faollik darajasi: <b>{k.jami.engagementRate}%</b></div>}
        </section>}
        <section class="card p"><h2 style="margin-bottom:4px">Saqlangan research</h2>{tadqiq.length ? <div class="list">{tadqiq.map((p) => <a class="li" href={'#/sahifa/' + p.id} style="color:inherit"><span>🔎</span><span class="grow ell">{p.nom.replace(/^🔎\s*/, '')}</span><span class="tiny mut">{nisbiy(p.updated_at)}</span></a>)}</div> : <div class="mut small">Hali research yo‘q.</div>}</section>
      </div>
    </div>
  );
}

// ======================= TIZIM HOLATI (integratsiyalar) =======================
const MODEL_NOM = { 'gemini-3.5-flash-lite': 'Flash-Lite (chat)', 'gemini-3.5-flash': 'Flash (chat, research)', 'gemini-3.8-flash': '3.8 Flash', 'gemini-3.1-pro-preview': 'Pro', 'gemini-3.8-flash-tts': 'TTS (AI ovoz)', 'google-search': 'Google qidiruv' };
const mNom = (m) => MODEL_NOM[m] || m;
function HolatPill({ h }) {
  if (h === 200) return <span class="pill ok">Ishlaydi</span>;
  if (h === 429) return <span class="pill bad">Limit tugagan</span>;
  if (h === 404) return <span class="pill">Mavjud emas</span>;
  if (h === 503) return <span class="pill warn">Band (503)</span>;
  if (h === 0) return <span class="pill warn">Sekin (20 s+)</span>;
  return <span class="pill warn">Xato {h}</span>;
}
const Kv = ({ k, v }) => <div class="kv"><span class="mut small">{k}</span><b class="small">{v}</b></div>;
const Bar = ({ p }) => <div class="bar" style="height:8px"><i style={`width:${Math.min(100, Math.max(1, p))}%;${p > 80 ? 'background:var(--bad)' : ''}`} /></div>;

// Loyihalar (brendlar): har biri alohida Zernio akkaunti (API kaliti) bilan. Kalit serverda shifrlanadi, brauzerga qaytmaydi.
const platIc = (p) => (p === 'youtube' ? 'yt' : p === 'instagram' ? 'insta' : p === 'telegram' ? 'tgram' : 'globe');
function Loyihalar({ z, yukla }) {
  useStore();
  const [nom, setNom] = useState('');
  const [kalit, setKalit] = useState('');
  const [band, setBand] = useState(null);
  const [och, setOch] = useState(null); // { id, tur: 'kalit' | 'nom', qiymat }
  const hamma = z.brendlar || [];
  const l = hamma.filter((b) => !b.arxiv);
  const ark = hamma.filter((b) => b.arxiv);
  const [arkOch, setArkOch] = useState(false);
  const ranglar = z.ranglar || ['loy'];
  const qil = async (kim, f, xabar) => { setBand(kim); try { await f(); xabar && toast(xabar); setOch(null); await brendlarYukla().catch(() => {}); await yukla(true); return true; } catch (e) { xato(e); } finally { setBand(null); } };
  const qosh = async () => { if (await qil('yangi', () => api('brendSaqla', { nom, kalit: kalit || undefined }), kalit ? 'Loyiha qo‘shildi, Zernio ulandi' : 'Loyiha qo‘shildi')) { setNom(''); setKalit(''); } };
  return (
    <div class="col gap12">
      <span class="small mut">Har bir loyiha (masalan: Multik, Kino, Avtomobil) — alohida Zernio akkaunti. Kontent rejasi, kalendar va joylash loyihalar bo‘yicha bo‘linadi. Kalit: zernio.com → Settings → API Keys; bazada shifrlangan holda saqlanadi.</span>
      {l.map((b) => {
        const r = rang(b.rang);
        return (
          <div class="card p col gap8" style="box-shadow:none;background:var(--panel);gap:8px">
            <div class="row" style="gap:10px">
              <button title="Rangni almashtirish" onClick={() => qil(b.id, () => api('brendSaqla', { id: b.id, rang: ranglar[(ranglar.indexOf(b.rang) + 1) % ranglar.length] }))} style={`width:16px;height:16px;border-radius:8px;background:${r.fg};flex:none`} />
              {och && och.id === b.id && och.tur === 'nom'
                ? <form class="row grow" onSubmit={(e) => { e.preventDefault(); qil(b.id, () => api('brendSaqla', { id: b.id, nom: och.qiymat }), 'Nomi o‘zgardi'); }}><input class="inp" autoFocus maxLength={40} value={och.qiymat} onInput={(e) => setOch({ ...och, qiymat: e.target.value })} /><button class="btn sm pri" disabled={band === b.id || !och.qiymat.trim()}>Saqlash</button><button type="button" class="btn sm ghost" onClick={() => setOch(null)}>Bekor</button></form>
                : <><b class="grow ell" style="font-weight:600">{b.nom}</b>
                  {b.xato ? <span class="pill bad">Xato</span> : b.ulangan ? <span class="pill ok">{b.akkauntlar.length} akkaunt</span> : <span class="pill">Zernio ulanmagan</span>}</>}
            </div>
            {b.xato && <div class="small" style="color:var(--bad)">{b.xato}</div>}
            {b.ulangan && !b.xato && (b.akkauntlar.length ? <div class="row wrap gap4">{b.akkauntlar.map((a) => <span class="pill" style="background:var(--card)"><Ic n={platIc(a.platforma)} s={12} />{a.nom}</span>)}</div> : <span class="small mut">Bu Zernio akkauntiga hali ijtimoiy tarmoq ulanmagan (zernio.com → Accounts).</span>)}
            {(() => { const sb = store.brendlar.find((x) => x.id === b.id) || b; return !(och && och.id === b.id) && (sb.tavsif || sb.havolalar?.ig) ? <div class="small mut" style="white-space:pre-wrap">{sb.tavsif ? sb.tavsif.slice(0, 160) : ''}{sb.havolalar?.ig ? `\n🔗 ${sb.havolalar.ig.split('\n')[0]}…` : ''}</div> : null; })()}
            {och && och.id === b.id && och.tur === 'tavsif' && <form class="col gap8" style="gap:8px" onSubmit={(e) => { e.preventDefault(); qil(b.id, () => api('brendSaqla', { id: b.id, tavsif: och.tavsif, havolalar: { ig: och.ig, tg: och.tg } }), 'Saqlandi'); }}>
              <label class="field"><span>Tavsif — agentlar uchun: nima haqida, kim uchun, uslub, reklama qilinadigan mahsulot (bo‘lsa)</span><textarea class="inp" rows={3} value={och.tavsif} onInput={(e) => setOch({ ...och, tavsif: e.target.value })} placeholder="Masalan: Multik — oilaviy multfilmlar, reklamasiz, bolalar ham ko‘radi." /></label>
              <label class="field"><span>Instagram/YouTube post oxiriga qo‘shiladigan havolalar (bo‘sh — hech narsa qo‘shilmaydi)</span><textarea class="inp" rows={3} value={och.ig} onInput={(e) => setOch({ ...och, ig: e.target.value })} placeholder="📢 Kanal: @..." /></label>
              <label class="field"><span>Telegram post oxiriga</span><textarea class="inp" rows={2} value={och.tg} onInput={(e) => setOch({ ...och, tg: e.target.value })} placeholder="📢 Kanal: t.me/..." /></label>
              <div class="row"><button class="btn sm pri" disabled={band === b.id}>Saqlash</button><button type="button" class="btn sm ghost" onClick={() => setOch(null)}>Bekor</button></div>
            </form>}
            {och && och.id === b.id && och.tur === 'kalit' && <form class="row" onSubmit={(e) => { e.preventDefault(); qil(b.id, () => api('brendSaqla', { id: b.id, kalit: och.qiymat }), 'Zernio ulandi'); }}><input class="inp" type="password" autoFocus autoComplete="off" placeholder="sk_… (shu loyihaning Zernio kaliti)" value={och.qiymat} onInput={(e) => setOch({ ...och, qiymat: e.target.value })} /><button class="btn pri" disabled={band === b.id || och.qiymat.trim().length < 16}>{band === b.id ? <span class="spin" /> : 'Ulash'}</button><button type="button" class="btn ghost" onClick={() => setOch(null)}>Bekor</button></form>}
            {!(och && och.id === b.id) && <div class="row wrap" style="gap:6px">
              <button class="btn sm" disabled={band === b.id} onClick={() => setOch({ id: b.id, tur: 'kalit', qiymat: '' })}><Ic n="link" s={14} />{b.ulangan ? 'Kalitni almashtirish' : 'Zernio’ni ulash'}</button>
              <a class="btn sm ghost" href={'#/l/' + b.id}><Ic n="brain" s={14} />Sahifasi</a>
              <button class="btn sm ghost" disabled={band === b.id} onClick={() => setOch({ id: b.id, tur: 'nom', qiymat: b.nom })}><Ic n="pen" s={14} />Nomi</button>
              <button class="btn sm ghost" disabled={band === b.id} onClick={() => { const sb = store.brendlar.find((x) => x.id === b.id) || b; setOch({ id: b.id, tur: 'tavsif', tavsif: sb.tavsif || '', ig: sb.havolalar?.ig || '', tg: sb.havolalar?.tg || '' }); }}><Ic n="page" s={14} />Tavsif va havolalar</button>
              {b.ulangan && <button class="btn sm ghost" disabled={band === b.id} onClick={() => confirm(`«${b.nom}» loyihasidan Zernio uzilsinmi? Loyiha va kontent rejasi qoladi.`) && qil(b.id, () => api('brendUz', { id: b.id }), 'Zernio uzildi')}>Uzish</button>}
              <span class="grow" />
              <button class="btn sm ghost" disabled={band === b.id} title="Ma'lumot saqlanadi; menyu, chat, menejer va joylashdan yashiriladi" onClick={() => confirm(`«${b.nom}» arxivga o‘tkazilsinmi? Ma’lumotlar saqlanadi, keyin qaytarish mumkin.`) && qil(b.id, () => api('brendArxiv', { id: b.id, arxiv: true }), 'Arxivga o‘tkazildi')}>Arxivga</button>
              <button class="btn sm ghost danger" disabled={band === b.id} onClick={() => confirm(`«${b.nom}» loyihasi o‘chirilsinmi? Kontent rejasidagi chiqishlar o‘chmaydi — loyihasiz bo‘lib qoladi.`) && qil(b.id, () => api('brendOchir', { id: b.id }), 'Loyiha o‘chirildi')}><Ic n="trash" s={14} />O‘chirish</button>
            </div>}
          </div>
        );
      })}
      {ark.length > 0 && <div class="col gap8" style="gap:6px">
        <button class="btn sm ghost" style="align-self:flex-start" onClick={() => setArkOch(!arkOch)}>🗄 Arxiv ({ark.length}) {arkOch ? '▲' : '▼'}</button>
        {arkOch && ark.map((b) => <div class="row card p" style="box-shadow:none;background:var(--panel);gap:8px"><b class="grow ell mut" style="font-weight:600">{b.nom}</b><span class="pill">arxivda</span><button class="btn sm" disabled={band === b.id} onClick={() => qil(b.id, () => api('brendArxiv', { id: b.id, arxiv: false }), 'Arxivdan qaytarildi')}>Qaytarish</button></div>)}
      </div>}
      <form class="col gap8" style="gap:8px" onSubmit={(e) => { e.preventDefault(); qosh(); }}>
        <b class="small">{l.length ? 'Yana loyiha qo‘shish' : 'Birinchi loyihani qo‘shing'}</b>
        <div class="row wrap"><input class="inp" style="flex:1 1 160px" maxLength={40} placeholder="Loyiha nomi: Multik" value={nom} onInput={(e) => setNom(e.target.value)} /><input class="inp" style="flex:2 1 220px" type="password" autoComplete="off" placeholder="Zernio kaliti sk_… (keyin ham ulash mumkin)" value={kalit} onInput={(e) => setKalit(e.target.value)} /><button class="btn pri" disabled={band === 'yangi' || !nom.trim() || (kalit && kalit.trim().length < 16)}>{band === 'yangi' ? <span class="spin" /> : <><Ic n="plus" s={15} />Qo‘shish</>}</button></div>
      </form>
    </div>
  );
}

// Sinov davri ma'lumotlarini tozalash (egasi qarori, 2026-11-21) — avval ro'yxat, keyin «TOZALASH» so'zi bilan tasdiq
function Tozalash() {
  const [d, setD] = useState(null);
  const [band, setBand] = useState(false);
  const [nat, setNat] = useState(null);
  const kor = async () => { setBand(true); try { setD(await api('tozalashKorish')); } catch (e) { xato(e); } setBand(false); };
  const ochir = async () => {
    const t = prompt(`Jami ${d.jami} ta yozuv butunlay o‘chadi va QAYTMAYDI.\nQoladi: ${d.qoladi}.\n\nDavom etish uchun TOZALASH deb yozing:`);
    if (t !== 'TOZALASH') return;
    setBand(true); try { const r = await api('tozalash', { tasdiq: t }); setNat(r); setD(null); toast(`Tozalandi: ${r.jami} ta yozuv`); brendlarYukla(); } catch (e) { xato(e); } setBand(false);
  };
  return (
    <section class="card p col gap12" style="margin-top:16px">
      <div class="between wrap" style="gap:8px"><h2>Sinov ma’lumotlarini tozalash</h2>{!d && <button class="btn sm" disabled={band} onClick={kor}>Nima o‘chishini ko‘rish</button>}</div>
      <div class="small mut">v3 dan oldingi sinov ishlari: ssenariy va video vazifalari, kalendar, rejalar, loyiha chatlari, menejer jurnali, montaj. Loyihalar, xotira, bilim bazasi va shaxsiy bo‘limlar qoladi.</div>
      {d && <div class="col gap8">{d.items.map((x) => <div class="row between small"><span>{x.nom}</span><b>{x.soni}</b></div>)}<div class="row wrap" style="gap:8px"><button class="btn danger" disabled={band || !d.jami} onClick={ochir}>Tozalash ({d.jami})</button><button class="btn ghost" onClick={() => setD(null)}>Bekor</button></div></div>}
      {nat && <div class="small">✅ O‘chirildi: {nat.items.map((x) => `${x.nom} — ${x.ochdi}`).join(' · ')}</div>}
    </section>
  );
}

export function Sozlamalar() {
  const [d, yukla, err] = useData('tizimHolati');
  const [tek, setTek] = useState(null);
  const [tekBand, setTekBand] = useState(false);
  const tekshir = async () => { setTekBand(true); try { const r = await api('aiTekshir'); setTek(r.items); yukla(true); } catch (e) { xato(e); } setTekBand(false); };
  const Sek = ({ ic, nom, ok, izoh, children }) => <section class="card p col gap12"><div class="row gap12"><span class="hic"><Ic n={ic} /></span><div class="grow col"><b style="font-weight:600">{nom}</b>{izoh && <span class="tiny mut">{izoh}</span>}</div><span class={'pill ' + (ok ? 'ok' : 'bad')}>{ok ? 'Ishlayapti' : 'Muammo'}</span></div>{children}</section>;
  const X = ({ o }) => (o && o.ok === false && o.xato ? <div class="small" style="color:var(--bad)">{o.xato}</div> : null);
  if (err) return <div class="page narrow"><Xato m={err} qayta={yukla} /></div>;
  if (!d) return <div class="page narrow"><Skel h={50} w="40%" /><div class="col gap12" style="margin-top:20px"><Skel h={160} /><Skel h={160} /><Skel h={160} /></div></div>;
  const { neon: n, telegram: t, notion: no, ai, agent: ag, groq: g, zernio: z } = d;
  const tekMap = {};
  for (const r of tek || ai.tekshiruv || []) tekMap[r.kalit + ':' + r.model] = r;
  const bugunMap = {};
  for (const r of ai.bugun || []) bugunMap[r.kalit + ':' + r.model] = r;
  const modellar = [...new Set([...Object.keys(MODEL_NOM), ...(ai.bugun || []).map((r) => r.model)])];
  const jamiBugun = (ai.bugun || []).reduce((a, r) => a + r.jami, 0), jami429 = (ai.bugun || []).reduce((a, r) => a + r.lim, 0);
  const tekVaqt = tek ? new Date().toISOString() : (ai.tekshiruv || []).reduce((a, r) => (r.vaqt && r.vaqt > a ? r.vaqt : a), '');
  const qisqa = [['Neon', n.ok], ['Telegram', t.ok], ['Notion', no.ok], ['Gemini', ai.ok], ['Claude agent', ag.ok], ['Zernio', z.ok], ['Groq', g.ok]];
  return (
    <div class="page narrow">
      <div class="ph"><div><h1>Tizim holati</h1><div class="sub">Baza, Telegram fayllari, Notion va AI limitlari — jonli tekshiruv. {nisbiy(d.vaqt)} yangilandi.</div></div><button class="btn" onClick={() => yukla(true)}><Ic n="repeat" s={15} />Yangilash</button></div>
      <div class="row wrap gap4" style="margin-bottom:16px">{qisqa.map(([k, ok]) => <span class={'pill ' + (ok ? 'ok' : 'bad')}>{ok ? '●' : '○'} {k}</span>)}</div>
      <div class="col gap12">

        <Sek ic="spark" nom="AI limitlari" ok={ai.ok} izoh={`${ai.kalitlar?.length || 0} ta bepul Gemini kaliti · bugun ${jamiBugun} so‘rov${jami429 ? ` · ${jami429} marta limitga urildi` : ''}`}>
          <X o={ai} />
          <div class="row wrap between" style="gap:8px"><span class="small mut">Google qolgan limitni ko‘rsatmaydi. «Tekshirish» har model × kalitga bitta kichik so‘rov yuboradi va hozir ishlayaptimi — aniq ko‘rsatadi.</span>
            <button class="btn clay sm" disabled={tekBand} onClick={tekshir}>{tekBand ? <><span class="spin" /> Tekshirilmoqda…</> : <><Ic n="zap" s={14} />Limitlarni tekshirish</>}</button></div>
          {tekVaqt && <span class="tiny mut">Oxirgi tekshiruv: {nisbiy(tekVaqt)}</span>}
          <div class="tblw"><table class="tbl"><thead><tr><th>Model</th>{(ai.kalitlar || []).map((k) => <th>{k.n}-kalit <span class="mut">…{k.oxiri}</span></th>)}</tr></thead>
            <tbody>{modellar.map((m) => <tr><td class="small">{mNom(m)}</td>{(ai.kalitlar || []).map((k) => { const r = tekMap[k.n + ':' + m], b = bugunMap[k.n + ':' + m]; return <td class="small">
              <div class="col" style="gap:2px">{r ? <span title={r.xato || ''}><HolatPill h={r.holat} />{r.holat === 200 && <span class="tiny mut"> {(r.ms / 1000).toFixed(1)} s</span>}</span> : <span class="tiny mut">tekshirilmagan</span>}
              {b && <span class="tiny mut">bugun {b.jami}{b.lim ? ` · ${b.lim}× limit` : ''}</span>}</div></td>; })}</tr>)}</tbody></table></div>
          {ai.soat?.length > 0 && <div class="col gap4"><span class="tiny mut">Oxirgi 24 soat (so‘rovlar, soat bo‘yicha)</span><div class="ustunlar" style="height:48px">{ai.soat.map((s) => { const mx = Math.max(...ai.soat.map((x) => x.n)); return <span class="bar2" title={`${s.soat}:00 — ${s.n}`} style={`height:${Math.max(4, (s.n / mx) * 46)}px;background:var(--clay)`} />; })}</div></div>}
          <div class="hr" />
          <div class="grid2" style="gap:10px">
            <div class="col gap4"><b class="small">Claude (agent, obuna orqali)</b>
              <Kv k="Navbatda" v={ag.navbatda ?? '—'} /><Kv k="Ishlanmoqda" v={ag.ishlanmoqda ?? '—'} /><Kv k="Tasdiq kutmoqda" v={ag.tasdiq ?? '—'} /><Kv k="Bugun bajarildi" v={ag.bugun ?? '—'} />
              <Kv k="Keyingi ishga tushish" v={ag.keyingi ? `${ag.keyingi.ertaga ? 'ertaga ' : ''}${ag.keyingi.vaqt}` : '—'} /><X o={ag} /></div>
            <div class="col gap4"><b class="small">Internet qidiruv (Tahlil)</b>{ai.tavily ? <span class="pill ok" style="width:fit-content">Tavily API</span> : <><span class="pill warn" style="width:fit-content">Zaxira: Bing + Wikipedia</span><span class="tiny mut">Google qidiruv limiti 0. Sifatli research uchun bepul Tavily kaliti (oyiga 1000 so‘rov) qo‘shish mumkin.</span></>}</div>
            <div class="col gap4"><b class="small">Groq (ovozni matnga, zaxira)</b>{g.ok ? <span class="pill ok" style="width:fit-content">Ishlaydi</span> : <><span class="pill bad" style="width:fit-content">Ishlamaydi</span><span class="tiny mut">{String(g.xato || "").replace(/\.$/, "")}. Ovoz → matn Gemini orqali ishlayapti.</span></>}</div>
          </div>
        </Sek>

        <Sek ic="zap" nom="Neon (asosiy baza)" ok={n.ok} izoh={n.ok ? `PostgreSQL ${n.versiya} · javob ${n.ping} ms · ${n.ulanishlar} ulanish` : ''}>
          <X o={n} />
          {n.ok && <>
            <div class="col gap4"><div class="between small"><span>Hajm: <b>{n.mb} MB</b> / {n.limitMb} MB</span><span class="mut">{n.foiz}%</span></div><Bar p={n.foiz} /><span class="tiny mut">Bepul tarif: 1 GB va oyiga 100 CU-soat har loyihaga.</span></div>
            <div class="tblw"><table class="tbl"><thead><tr><th>Jadval</th><th style="text-align:right">Qator</th><th style="text-align:right">Hajm</th></tr></thead><tbody>{n.jadvallar.map((j) => <tr><td class="small">{j.nom}</td><td class="small" style="text-align:right">{fmt(j.qator)}</td><td class="small mut" style="text-align:right">{j.kb >= 1024 ? (j.kb / 1024).toFixed(1) + ' MB' : j.kb + ' KB'}</td></tr>)}</tbody></table></div>
          </>}
        </Sek>

        <Sek ic="tgram" nom="Telegram (bot va fayllar guruhi)" ok={t.ok && (!t.guruh || t.guruh.ok)} izoh={t.ok ? `@${t.bot.username}` : ''}>
          <X o={t} />
          {t.ok && <>
            {t.webhook && <div class="col gap4"><Kv k="Webhook" v={t.webhook.ulangan ? t.webhook.host : 'ulanmagan'} /><Kv k="Kutayotgan xabarlar" v={t.webhook.kutayotgan} />{t.webhook.oxirgiXato && <div class="small" style="color:var(--warn)">Oxirgi xato ({nisbiy(t.webhook.oxirgiXatoVaqt)}): {t.webhook.oxirgiXato}</div>}</div>}
            <div class="hr" />
            {!t.guruh ? <span class="small mut">Fayllar guruhi sozlanmagan (FILES_CHAT_ID).</span> : !t.guruh.ok ? <div class="small" style="color:var(--bad)">Fayllar guruhi: {t.guruh.xato}</div> : <div class="col gap4">
              <Kv k="Fayllar guruhi" v={t.guruh.nom} /><Kv k="Turi" v={t.guruh.forum ? 'Forum (mavzular bilan)' : 'Oddiy guruh'} /><Kv k="A’zolar" v={t.guruh.azolar ?? '—'} /><Kv k="Mavzular" v={t.guruh.mavzular.length ? t.guruh.mavzular.join(', ') : 'umumiy'} /></div>}
            <div class="col gap4"><Kv k="Arxivdagi fayllar" v={`${t.fayllar.soni} ta · ${t.fayllar.mb} MB`} />
              {t.fayllar.bolimlar.map((b) => <Kv k={'· ' + b.bolim} v={`${b.n} ta · ${b.mb} MB · ${nisbiy(b.oxirgi)}`} />)}</div>
            {t.fayllar.oxirgi.length > 0 && <div class="col gap4"><span class="tiny mut">Oxirgi fayllar</span>{t.fayllar.oxirgi.map((f) => <div class="between small"><span class="ell">{f.nom || f.tur}</span><span class="tiny mut">{mb(Number(f.hajm))} · {nisbiy(f.created_at)}</span></div>)}</div>}
          </>}
        </Sek>

        <Sek ic="page" nom="Notion" ok={no.ok} izoh={no.ok ? `${no.workspace || ''} · ${no.bot} · javob ${no.ping} ms` : ''}>
          <X o={no} />
          {no.ok && <div class="col gap4"><Kv k="Integratsiya ko‘radigan sahifalar" v={no.sahifalar == null ? '—' : no.sahifalar + (no.yana ? '+' : '')} /><Kv k="Studiya OS’ga import qilingan" v={`${no.import.n} ta${no.import.oxirgi ? ' · oxirgisi ' + nisbiy(no.import.oxirgi) : ''}`} />
            <span class="tiny mut">Import: «Sahifalar» → «Notion’dan import».</span></div>}
        </Sek>

        <Sek ic="insta" nom="Loyihalar va Zernio akkauntlari" ok={z.ok} izoh={z.brendlar ? `${z.brendlar.length} ta loyiha · ${z.brendlar.filter((b) => b.ulangan).length} tasi Zernio’ga ulangan` : ''}>
          <Loyihalar z={z} yukla={yukla} />
        </Sek>

        <Tozalash />

        <div class="card p between"><span class="small mut">Bu brauzerdan chiqish</span><button class="btn sm" onClick={() => { setToken(''); location.reload(); }}><Ic n="logout" s={15} />Chiqish</button></div>
      </div>
    </div>
  );
}

// Har loyiha (Zernio akkaunti) bo‘yicha alohida statistika — loyihalar aralashmaydi
const PLAT = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', telegram: 'Telegram', threads: 'Threads' };
export function LoyihaStat({ brend: brendProp } = {}) {
  const s = useStore();
  const ul = s.brendlar.filter((b) => b.ulangan);
  const [b, setB] = useState(null);
  const [kun, setKun] = useState(28);
  const [d, setD] = useState(null);
  const [xat, setXat] = useState(null);
  const tanlangan = brendProp ?? b ?? (ul.find((x) => x.id === s.brend) || ul[0] || {}).id;
  useEffect(() => {
    if (!tanlangan) return; setD(null); setXat(null);
    api('loyihaStat', { brend_id: tanlangan, kun }).then(setD).catch((e) => setXat(e.message));
  }, [tanlangan, kun]);
  if (!ul.length) return null;
  const j = d?.jami || {}, o = d?.oldingi || {};
  const farq = (a, c) => (c ? Math.round(((a - c) / c) * 100) : null);
  const kor = [['Ko‘rishlar', 'views'], ['Layk', 'likes'], ['Izoh', 'comments'], ['Ulashish', 'shares'], ['Saqlash', 'saves']].filter(([, k]) => k === 'views' || k === 'likes' || j[k]);
  return (
    <section class="card p20 col gap12" style="margin-top:20px">
      <div class="between wrap" style="gap:8px"><h2>Loyihalar statistikasi</h2>
        <div class="seg">{[7, 28, 90].map((n) => <button class={kun === n ? 'on' : ''} onClick={() => setKun(n)}>{n} kun</button>)}</div></div>
      {!brendProp && <div class="chips">{ul.map((x) => <button class={'chip' + (tanlangan === x.id ? ' on' : '')} onClick={() => setB(x.id)}><i class="bdot" style={`background:${rang(x.rang).fg}`} />{x.nom}</button>)}</div>}
      {xat ? <div class="empty">{xat}</div> : !d ? <Skel h={120} /> : !(d.akkauntlar || []).length ? <div class="empty">Bu loyihaning Zernio’sida akkaunt yo‘q.</div> : <>
        <div class="grid3" style="gap:10px">
          {kor.map(([n, k]) => { const f = farq(j[k] || 0, o[k] || 0); return <div class="stat"><div class="tiny mut">{n}</div><div class="v" style="font-size:22px">{fmt(j[k] || 0)}</div>{f != null && <div class="tiny" style={`color:var(${f >= 0 ? '--ok' : '--bad'})`}>{f >= 0 ? '+' : ''}{f}% oldingi {kun} kunga</div>}</div>; })}
          <div class="stat"><div class="tiny mut">Obunachilar</div><div class="v" style="font-size:22px">{fmt(d.obunachi?.current || 0)}</div>{d.obunachi?.gained ? <div class="tiny mut">+{d.obunachi.gained} shu davrda</div> : null}</div>
          {j.engagementRate != null && <div class="stat"><div class="tiny mut">Faollik</div><div class="v" style="font-size:22px">{j.engagementRate}%</div></div>}
        </div>
        <div class="col gap4">{(d.obunachi?.byAccount || []).map((a) => { const ak = d.akkauntlar.find((x) => x.id === a.accountId) || {}; return <div class="row small" style="gap:8px">{ak.rasm && <img src={ak.rasm} width="20" height="20" style="border-radius:50%" />}<span class="grow ell">{PLAT[a.platform] || a.platform} · {ak.nom || a.accountId}</span><span class="mut">{fmt(a.current)} obunachi</span></div>; })}</div>
        {d.eng_yaxshi.length > 0 && <><div class="lab">Eng yaxshi postlar</div><div class="col gap4">{d.eng_yaxshi.map((p) => <div class="row small" style="gap:8px"><span class="grow">{PLAT[p.platforma] || p.platforma}{p.sana ? ' · ' + sanaQ(String(p.sana).slice(0, 10)) : ''}</span><span class="mut">{fmt(p.korish || 0)} ko‘rish · {fmt(p.layk || 0)} layk</span></div>)}</div></>}
        <div class="tiny mut">{d.davr.bosh} — {d.davr.oxir} · Zernio (YouTube ko‘rishlari 2–3 kun kechikadi)</div>
      </>}
    </section>
  );
}
