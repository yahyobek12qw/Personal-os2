import { useEffect, useRef, useState } from 'preact/hooks';
import { chatApi, chatOqim, api, xato, ot, salom, nisbiy, b64, toast, sahifalarYukla, LS, siq, store, sanaQ, kHolat, rang, brendlarYukla } from './lib.js';
import { Ic, md, Modal, useStore, BrendPill, BrendNuqta, TurPill, UslubPill } from './ui.jsx';
import { USLUB_MAP, uslubRasm } from '../../lib/uslublar.ts';
import { Joylash, tayyorlashMatni } from './kalendar.jsx';
import { TurTanlov, loyihaTurlari } from './turtanlov.jsx';
import { TUR_MAP, turFormatlar } from '../../lib/turlar.ts';

const TAKLIFLAR = [
  ['Trenddan videogacha', 'Bugun Instagram Reels’da qaysi mavzular trendda? 5 ta kulgili skit g‘oyasini ber'],
  ['Bugungi rejam', 'Bugun nima ishlarim bor? Kechikkanlari ham'],
  ['Kontent haftasi', 'Shu haftalik kontent rejasini ko‘rsat va bo‘sh kunlarni ayt'],
  ['Trend research', 'Instagram Reels’da hozir qaysi qisqa video formatlari yaxshi ishlayapti? Manbalar bilan'],
  ['Moliya', 'Shu oy qancha daromad va xarajat qildim, qaysi kategoriyaga ko‘p ketdi?'],
  ['Sahifa yoz', 'Keyingi hafta uchun kontent reja sahifasini tuz: har kuni bitta g‘oya'],
  ['Yozib qo‘y', 'ertaga 10:00 da EduFlow demo videosini ko‘rib chiqish'],
];
const ASBOB_NOM = { ssenariy_buyurtma: 'Ssenariy (Opus)', ssenariy_tanla: 'Tanlov', kadr_tasdiq: 'Kadr', xotiraga_yoz: 'Xotira', loyiha_tahlili: 'Tahlil (Opus)', loyiha_statistikasi: 'Statistika', bugun_holati: 'Bugungi reja', yozuv_qosh: 'Yozuv qo‘shildi', yozuvlar: 'Yozuvlar', yozuv_yangila: 'Yozuv yangilandi', moliya: 'Moliya', kalendar: 'Kalendar', sahifa_yarat: 'Sahifa', sahifa_qidir: 'Sahifalar', sahifa_oqi: 'Sahifa o‘qildi', sahifaga_qosh: 'Sahifaga qo‘shildi', kontent_rejasi: 'Kontent rejasi', kontent_qosh: 'Kontent qo‘shildi', kontent_yangila: 'Kontent yangilandi', studiya_holati: 'Studiya', internet_research: 'Internet', claude_agentga_topshir: 'Claude navbati', video_buyurtma: 'Video buyurtma', keyingi_qadamlar: 'Tugmalar', joylash_oynasi: 'Joylash' };
// Faol loyihaga mos tez amallar
const loyihaTakliflari = (b) => b ? [
  ['Keyingi video', `${b.nom}: keyingi video uchun ssenariy variantlari (Opus — xotira, postlar natijasi va trendlar asosida)`],
  ['Loyiha tahlili', `${b.nom} loyihasini Opus bilan chuqur tahlil qil: nima ishlayapti, nima yo‘q, keyingi qadamlar`],
  ['Statistika', `${b.nom} loyihasining oxirgi 28 kunlik statistikasi: nima yaxshi ishladi?`],
  ['Haftalik reja', `${b.nom} uchun keyingi 7 kunga kontent reja tuz va kalendarga qo‘sh`],
] : TAKLIFLAR.slice(0, 6);

const MODEL_QISQA = { 'gemini-3.5-flash-lite': 'Flash-Lite', 'gemini-3.5-flash': 'Gemini Flash', 'claude-agent': 'Claude (agent)', 'claude-sonnet-5-5': 'Sonnet 5.5', 'claude-opus-5-5': 'Opus 5.5', 'claude-haiku-5-5': 'Haiku 5.5' };

function ModelTanlov({ model, setModel, modellar, ochKalit }) {
  const [o, setO] = useState(false);
  const ref = useRef();
  useEffect(() => { if (!o) return; const f = (e) => ref.current && !ref.current.contains(e.target) && setO(false); setTimeout(() => addEventListener('mousedown', f)); return () => removeEventListener('mousedown', f); }, [o]);
  return (
    <span ref={ref} style="position:relative">
      <button class="btn ghost sm" onClick={() => setO(!o)} title="Model"><Ic n={model.startsWith('claude') ? 'spark' : 'zap'} s={14} />{MODEL_QISQA[model] || model}<Ic n="down" s={13} /></button>
      {o && <div class="card" style="position:absolute;bottom:110%;left:0;z-index:40;width:320px;padding:6px;box-shadow:var(--sh2)">
        {modellar.filter((m) => m.bor || m.tur !== 'claude').map((m) => <button class="li" style={`padding:8px 10px;align-items:flex-start;${m.bor ? '' : 'opacity:.55'}`} onClick={() => { if (!m.bor) { setO(false); return ochKalit(); } setModel(m.id); LS.s('sos-model', m.id); setO(false); }}>
          <Ic n={m.tur === 'gemini' ? 'zap' : 'spark'} s={16} c={m.tur === 'gemini' ? 'var(--blue)' : 'var(--clayD)'} />
          <span class="grow col"><span style="font-weight:500">{m.nom}</span><span class="tiny mut">{m.izoh}</span></span>{model === m.id && <Ic n="check" s={15} c="var(--clay)" />}</button>)}
        <hr class="sep" style="margin:4px 0" /><button class="li small mut" style="padding:6px 10px" onClick={() => { setO(false); ochKalit(); }}><Ic n="gear" s={14} />Doimiy ko‘rsatmalar</button>
      </div>}
    </span>
  );
}

function Sozlama({ yop, yangila }) {
  const [k, setK] = useState('');
  const [kor, setKor] = useState(null);
  const [band, setBand] = useState(false);
  const [bor, setBor] = useState(false);
  useEffect(() => { chatApi('korsatma').then((r) => setKor(r.matn)).catch(xato); chatApi('modellar').then((r) => setBor(r.items.some((m) => m.tur === 'claude' && m.bor))).catch(() => {}); }, []);
  return (
    <Modal title="Chat sozlamalari" onClose={yop}>
      <div class="field"><span>Doimiy ko‘rsatmalar (har javobda hisobga olinadi)</span>
        <textarea class="inp" rows={5} placeholder="Masalan: Men IT o‘qituvchi va kontent studiya egasiman. Javoblar qisqa, punktlar bilan. Kontent g‘oyalarida avval kulgi, keyin mahsulot." value={kor || ''} onInput={(e) => setKor(e.target.value)} />
        <div class="row" style="justify-content:flex-end"><button class="btn sm pri" onClick={async () => { await chatApi('korsatma', { matn: kor || '' }); toast('Saqlandi'); }}>Saqlash</button></div></div>
      <p class="small mut" style="margin:0">Claude (agent) — obunangizdagi Claude: topshiriq navbatga tushadi va Claude chaqiriladi (avtomatik jadval yo‘q — faqat siz buyurganda ishlaydi). Javob shu chatga keladi. Video ham shu yerda yasaladi: «video yasa» deng. Gemini — darhol javob beradi (bepul).</p>
    </Modal>
  );
}

// brend — loyiha bo'limi ichidagi chat: faqat shu loyiha suhbatlari, loyiha qat'iy; baza — havola boshi
export function Chat({ id, brend = null, baza = 'chat', umumiy = false }) {
  const [xab, setXab] = useState(id ? null : []);
  const [m, setM] = useState('');
  const [band, setBand] = useState(false);
  const [suhbatlar, setSuhbatlar] = useState([]);
  const [qidir, setQidir] = useState('');
  const [rec, setRec] = useState(null);
  const [model, setModel] = useState(LS.g('sos-model', 'gemini-3.5-flash-lite'));
  const [modellar, setModellar] = useState([]);
  const [fayllar, setFayllar] = useState([]);
  const [soz, setSoz] = useState(false);
  const [joyla, setJoyla] = useState(null);
  const [panel, setPanel] = useState(innerWidth > 900 && LS.g('sos-chat-panel', '1') === '1');
  const brendlar = useStore().brendlar;
  const [loy0, setLoyS] = useState(() => { const p = sessionStorage.getItem('sos-chat-loyiha'); if (p) { sessionStorage.removeItem('sos-chat-loyiha'); return Number(p) || null; } const v = LS.g('sos-chat-loyiha', ''); return v ? Number(v) || null : null; });
  const loy = brend || (umumiy ? null : loy0);
  const loyRef = useRef(loy); loyRef.current = loy;
  const setLoy = (v) => { if (brend) return; setLoyS(v); LS.s('sos-chat-loyiha', v ? String(v) : ''); };
  const [bosh, setBosh] = useState(null);
  // Video turi tanlagichi: null — yopiq; { tur } — ochiq (tur undefined — ro'yxatdan boshlanadi)
  const [turOch, setTurOch] = useState(() => { const t = sessionStorage.getItem('sos-chat-tur'); if (t == null) return null; sessionStorage.removeItem('sos-chat-tur'); return { tur: t === '*' ? undefined : t === 'avto' ? null : t }; });
  const toxtatdim = useRef(false);
  const mobil = () => innerWidth <= 900;
  const box = useRef(); const ta = useRef(); const abort = useRef(null); const pastda = useRef(true);
  const joriyId = useRef(id);
  joriyId.current = id;

  const royxat = (s = qidir) => chatApi('royxat', { ...(s ? { q: s } : {}), ...(brend ? { brend_id: brend } : {}), ...(umumiy ? { umumiy: true } : {}) }).then((r) => setSuhbatlar(r.items)).catch(() => {});
  const mYukla = () => chatApi('modellar').then((r) => { setModellar(r.items); if (!r.items.find((x) => x.id === model && x.bor)) setModel('gemini-3.5-flash-lite'); }).catch(() => {});
  useEffect(() => { royxat(); mYukla(); }, []);
  useEffect(() => { const t = setTimeout(() => royxat(qidir), 250); return () => clearTimeout(t); }, [qidir]);
  useEffect(() => {
    if (!id) { setXab([]); const pre = sessionStorage.getItem('sos-chat-pre'); if (pre) { sessionStorage.removeItem('sos-chat-pre'); setM(pre); setTimeout(() => ta.current && ta.current.focus(), 50); } return; }
    if (xab && xab.__id === id) return;
    setXab(null);
    chatApi('xabarlar', { id }).then((r) => { const l = r.items; l.__id = id; setXab(l); }).catch((e) => { xato(e); ot(baza); });
    const sb = suhbatlar.find((x) => x.id === id); if (sb && !brend) setLoyS(sb.brend_id || null);
  }, [id]);
  // Claude agent javoblarini kuzatish
  useEffect(() => {
    if (!id || !xab || !xab.some((x) => x.meta?.agent_id && !x.meta?.tayyor)) return;
    const f = async () => {
      try {
        const r = await chatApi('agentHolat', { id });
        if (joriyId.current !== id) return;
        setXab((o) => { if (!o) return o; const l = o.map((x) => { const y = r.items.find((z) => z.id === x.id); return y ? (y.rol ? y : { ...x, holat: y.holat, bosqich: y.bosqich }) : x; }); l.__id = o.__id; return l; });
      } catch {}
    };
    f(); const i = setInterval(f, 20000); return () => clearInterval(i);
  }, [id, xab && xab.length, xab && xab.filter((x) => x.meta?.tayyor).length]);
  useEffect(() => { const b = box.current; if (b && xab && xab.length && pastda.current) b.scrollTop = b.scrollHeight; }, [xab, band]);
  useEffect(() => { const t = ta.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(240, t.scrollHeight) + 'px'; } }, [m]);
  useEffect(() => { if (id) return; setBosh(null); chatApi('boshHolat', { brend_id: loy }).then(setBosh).catch(() => setBosh({ navbat: [], kutmoqda: [], ishlanmoqda: [] })); }, [id, loy]);
  // Ilova orqa fondan qaytganda (telefon): javob uzilgan bo‘lsa — serverdagi yakuniy javobni qayta o‘qiymiz
  useEffect(() => { const f = () => { if (document.visibilityState === 'visible' && joriyId.current && !abort.current) qaytaOqi(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  const qaytaOqi = (sid = joriyId.current) => sid && chatApi('xabarlar', { id: sid }).then((r) => { if (joriyId.current !== sid && joriyId.current) return; const l = r.items; l.__id = sid; setXab(l); }).catch(() => {});

  async function yubor(matn, qayta, mOverride) {
    const mdl = mOverride || model;
    const t = String(matn ?? m).trim();
    if ((!t && !fayllar.length && !qayta) || band) return;
    setM(''); const fl = fayllar; setFayllar([]);
    let l = [...(xab || [])];
    if (qayta) { if (l.length && l[l.length - 1].rol === 'model') l.pop(); }
    else l.push({ rol: 'user', matn: t || '(fayl)', id: 'tmp', meta: fl.length ? { fayllar: fl.map((f) => ({ nom: f.nom, mime: f.mime })) } : {} });
    const javob = { rol: 'model', matn: '', id: 'oqim', amallar: [], meta: { model: mdl } };
    l = [...l, javob]; l.__id = xab?.__id;
    setXab(l); setBand(true); pastda.current = true;
    const ac = new AbortController(); abort.current = ac;
    let sid = id;
    try {
      toxtatdim.current = false;
      const r = await chatOqim(qayta ? 'qayta' : 'yoz', { id: id || null, matn: t, model: mdl, fayllar: fl, loyiha_id: loyRef.current, qatiy: Boolean(brend), rejim: (brendlar.find((b) => b.id === loyRef.current) || {}).rejim || 'nazorat' }, (e) => {
        if (e.t === 'boshlandi') sid = e.id;
        else if (e.t === 'matn') { javob.matn += e.d; setXab((o) => { const n = [...o]; n.__id = o.__id; return n; }); }
        else if (e.t === 'asbob' && e.holat === 'tugadi') { javob.amallar = [...javob.amallar, e]; setXab((o) => { const n = [...o]; n.__id = o.__id; return n; }); }
        else if (e.t === 'asbob') { javob.jarayon = ASBOB_NOM[e.asbob] || e.asbob; setXab((o) => { const n = [...o]; n.__id = o.__id; return n; }); }
      }, ac.signal);
      const yakun = r && r.xabar ? r.xabar : null;
      if (r && r.id) sid = r.id;
      setXab((o) => { const n = o.map((x) => (x === javob ? (yakun || x) : x)); n.__id = sid; return n; });
      if (yakun && yakun.meta?.joylash) joylashOch(yakun.meta.joylash, l);
      if (yakun && (yakun.amallar || []).some((a) => /sahifa_yarat/.test(a.asbob))) sahifalarYukla();
      if (yakun && (yakun.amallar || []).some((a) => /yozuv_|kontent_/.test(a.asbob))) dispatchEvent(new Event('sos-yangila'));
      if (!id && sid) { history.replaceState(null, '', '#/' + baza + '/' + sid); dispatchEvent(new HashChangeEvent('hashchange')); }
      royxat();
    } catch (e) {
      const ozim = e.name === 'AbortError' && toxtatdim.current;
      if (ozim) { javob.matn += javob.matn ? '\n\n_(to‘xtatildi)_' : '_(to‘xtatildi)_'; }
      else { javob.matn = javob.matn || ''; javob.jarayon = 'Aloqa uzildi — javob serverdan olinmoqda'; }
      setXab((o) => { const n = [...o]; n.__id = sid || o.__id; return n; });
      if (!id && sid) { history.replaceState(null, '', '#/' + baza + '/' + sid); dispatchEvent(new HashChangeEvent('hashchange')); }
      // Telefon uxlab qolsa yoki tarmoq uzilsa — server javobni baribir yozadi: bir necha marta tekshiramiz
      if (!ozim && sid) { for (const k of [2500, 6000, 12000, 25000]) setTimeout(() => qaytaOqi(sid), k); }
    }
    abort.current = null; setBand(false);
  }

  const faylQosh = async (fs) => {
    const out = [...fayllar];
    for (const f0 of fs) {
      if (!/^image\/|application\/pdf/.test(f0.type)) { toast(`${f0.name}: faqat rasm yoki PDF`); continue; }
      const f = f0.type.startsWith('image/') ? await siq(f0, 1600) : f0;
      if (f.size > 3 * 1048576) { toast(`${f.name} juda katta (3 MB gacha)`); continue; }
      out.push({ nom: f.name, mime: f.type, b64: await b64(f), url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null });
    }
    setFayllar(out.slice(0, 4));
  };

  async function ovoz() {
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Bu qurilmada ovoz yozib bo‘lmaydi');
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((x) => MediaRecorder.isTypeSupported(x)) || '';
      const r = new MediaRecorder(st, mime ? { mimeType: mime } : undefined);
      const ch = []; const t0 = Date.now();
      r.ondataavailable = (e) => e.data.size && ch.push(e.data);
      r.onstop = async () => {
        st.getTracks().forEach((x) => x.stop()); setRec(null);
        const blob = new Blob(ch, { type: (r.mimeType || 'audio/webm').split(';')[0] });
        if (blob.size < 2000) return toast('Ovoz juda qisqa');
        toast('Matnga aylantirilmoqda…');
        try { const j = await api('ovoz', { audio: await b64(blob), mime: r.mimeType, soniya: Math.round((Date.now() - t0) / 1000) }); if (j.matn) setM((x) => (x ? x + ' ' : '') + j.matn); else toast('Ovozdan matn chiqmadi'); } catch (e) { xato(e); }
      };
      r.start(250); setRec(r);
    } catch { toast('Mikrofonga ruxsat bering'); }
  }

  const nomla = async (s) => { const n = prompt('Suhbat nomi:', s.nom); if (!n) return; await chatApi('nomla', { id: s.id, nom: n }); royxat(); };
  const ochir = async (sid) => { if (!confirm('Suhbat o‘chirilsinmi?')) return; try { await chatApi('ochir', { id: sid }); royxat(); if (sid === id) ot(baza); } catch (e) { xato(e); } };
  const nusxa = (t) => { navigator.clipboard?.writeText(t).then(() => toast('Nusxa olindi')).catch(() => {}); };
  const sahifagaSaqla = async (t) => { try { const r = await api('sahifaSaqla', { x: { nom: (t.split('\n')[0] || 'Chatdan').replace(/[#*]/g, '').slice(0, 60), ikon: '💬', kontentMatn: t } }); await sahifalarYukla(); toast('Sahifa yaratildi'); ot('sahifa/' + r.id); } catch (e) { xato(e); } };
  const oxirgiModel = xab && [...xab].reverse().find((x) => x.rol === 'model');
  const faolB = brendlar.find((b) => b.id === loy) || null;
  const tayyorla = (k) => { if (k.brend_id) setLoy(k.brend_id); setM(tayyorlashMatni(k)); setTimeout(() => { const t = ta.current; if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, 40); };
  // Joylash oynasi: shu suhbatdagi oxirgi tayyor video bilan (yoki berilgan video bilan)
  function joylashOch(j = {}, royxat = xab, video) {
    const v = video || [...(royxat || [])].reverse().find((y) => y.meta?.video)?.meta;
    const vid = v?.video || null;
    setJoyla({ id: null, agent_id: v?.agent_id || null, nom: (v && v.nom) || 'Chatdan video', turi: 'video', media_url: vid?.url || '', caption: j.matn || vid?.caption || '', brend_id: j.brend_id || v?.brend_id || null, format: v?.format || null, sarlavha: v?.sarlavha || null, platformalar: v?.format === 'uzun' ? ['youtube'] : v?.format === 'shorts' ? ['youtube', 'instagram'] : ['instagram'] });
  }
  const montajgaOch = (url, nom) => ot(`montaj?src=${encodeURIComponent(url)}&nom=${encodeURIComponent(nom || 'Chatdan video')}`);
  const ozgartir = (x) => { setM(`Videoni o‘zgartir (#${x.meta.agent_id}): `); setTimeout(() => ta.current && ta.current.focus(), 30); };
  // Zanjir tugmalari: tanlash / yangi variant / kadr tasdiq / kadrni qayta
  const zanjir = async (amal, agent_id, ext = {}) => {
    const sid = joriyId.current || id; if (!sid) return;
    try { const r = await chatApi('zanjir', { id: sid, amal, agent_id, ...ext }); setXab((o) => { const n = [...o.map((y) => (y.meta?.agent_id === agent_id ? { ...y, meta: { ...y.meta, tanlandi: { amal, raqam: ext.raqam ?? null } } } : y)), ...r.items]; n.__id = o.__id; return n; }); pastda.current = true; setTimeout(() => box.current?.scrollTo({ top: 1e9, behavior: 'smooth' }), 60); }
    catch (e) { xato(e); }
  };
  const tezJoyla = async (x) => {
    if (!confirm('Video loyihaning hamma akkauntlariga hozir joylansinmi?')) return;
    const yubor = (majburiy) => chatApi('tezJoyla', { agent_id: x.meta.agent_id, xabar_id: x.id, ...(majburiy ? { majburiy: true } : {}) });
    try {
      let r;
      // Takror to'sig'i: shu mavzu yaqinda chiqqan bo'lsa server rad etadi — egasi bilib turib qayta tasdiqlasa joylanadi
      try { r = await yubor(false); }
      catch (e) { if (!/^Takror:/.test(e?.message || '') || !confirm(e.message + '\n\nBaribir joylansinmi?')) throw e; r = await yubor(true); }
      toast('Joylandi: ' + (r.akkauntlar || []).join(', ')); setXab((o) => { const n = o.map((y) => (y.id === x.id ? { ...y, meta: { ...y.meta, joylandi: { akkauntlar: r.akkauntlar } } } : y)); n.__id = o.__id; return n; });
    }
    catch (e) { if (!/^Takror:/.test(e?.message || '')) xato(e); }
  };
  const qaytaChaqir = async (tur) => { try { const r = await chatApi('claudeChaqir', { tur }); toast(r.chaqirildi ? 'Claude chaqirildi' : r.sabab === 'yaqinda chaqirilgan' ? 'Claude hozirgina chaqirilgan — kuting' : 'Chaqirib bo‘lmadi: ' + (r.sabab || '')); } catch (e) { xato(e); } };

  return (
    <div class="chatwrap">
      {panel && <aside class="chatside">
        <div class="row" style="padding:12px 12px 8px"><button class="btn sm grow" onClick={() => { ot(baza); if (mobil()) setPanel(false); }}><Ic n="plus" s={14} />Yangi suhbat</button><button class="ib" title="Yopish" onClick={() => { setPanel(false); if (!mobil()) LS.s('sos-chat-panel', '0'); }}><Ic n="back" s={15} /></button></div>
        <div style="padding:0 12px 6px"><input class="inp" style="min-height:32px;font-size:13px" placeholder="Suhbatlardan qidirish…" value={qidir} onInput={(e) => setQidir(e.target.value)} /></div>
        <div class="col" style="overflow-y:auto;padding:4px 8px 12px;flex:1">
          {suhbatlar.map((s) => <div class={'nav' + (s.id === id ? ' on' : '')} style="padding:6px 8px;gap:4px" onClick={() => { ot(baza + '/' + s.id); if (mobil()) setPanel(false); }}>{s.brend_id && !brend ? <BrendNuqta id={s.brend_id} /> : null}<span class="grow ell small" style="cursor:pointer">{s.nom}</span><span class="tiny mut">{nisbiy(s.updated_at)}</span>
            <span class="row chatact" style="gap:0"><button class="ib" style="width:24px;height:24px" onClick={(e) => { e.stopPropagation(); nomla(s); }} title="Nomini o‘zgartirish"><Ic n="pen" s={12} /></button><button class="ib" style="width:24px;height:24px" onClick={(e) => { e.stopPropagation(); ochir(s.id); }} title="O‘chirish"><Ic n="trash" s={12} /></button></span></div>)}
          {!suhbatlar.length && <div class="tiny mut" style="padding:8px">Suhbat yo‘q</div>}
        </div>
      </aside>}
      <div class="chat">
        <div class="chattop">
          {!panel && <button class="ib" title="Suhbatlar" onClick={() => { setPanel(true); if (!mobil()) LS.s('sos-chat-panel', '1'); }}><Ic n="list" s={17} /></button>}
          {brend || umumiy ? <div class="grow" /> : <div class="chips hscroll grow" style="min-width:0">
            <button class={'chip' + (!loy ? ' on' : '')} onClick={() => setLoy(null)}>Hamma loyihalar</button>
            {brendlar.map((b) => <button class={'chip' + (loy === b.id ? ' on' : '')} onClick={() => setLoy(b.id)}><i class="bdot" style={`background:${rang(b.rang).fg}`} />{b.nom}</button>)}
          </div>}
          {brendlar.length > 0 && !umumiy && <button class="btn sm clay" style="flex:none;min-height:32px" title="Video turi tanlab, Opus’dan ssenariy" onClick={() => setTurOch({ tur: undefined })}><Ic n="film" s={14} />Video</button>}
          {id && <button class="ib" title="Yangi suhbat" onClick={() => ot(baza)}><Ic n="plus" s={17} /></button>}
        </div>
        {faolB && !brend && <div class="chatrejim">
          <span class="tiny mut">Video rejimi:</span>
          <div class="seg">{[['nazorat', 'Qo‘lda'], ['avtonom', 'Yarim'], ['toliq', 'To‘liq']].map(([v, n]) => <button class={(faolB.rejim || 'nazorat') === v ? 'on' : ''} title={v === 'toliq' ? 'To‘liq avtonom: tanlash va joylash ham o‘zi' : ''} onClick={async () => { if ((faolB.rejim || 'nazorat') === v) return; if (v === 'toliq' && !confirm(`«${faolB.nom}»: to‘liq avtonom yoqilsinmi? Variantni o‘zi tanlaydi va videoni o‘zi joylaydi; Telegram’ga xabar keladi.`)) return; try { await api('sozlamaYoz', { brend_id: faolB.id, rejim: v }); await brendlarYukla(); toast(v === 'toliq' ? 'To‘liq avtonom: tanlash va joylash ham o‘zi' : v === 'avtonom' ? 'Avtonom: ssenariyni tanlaysiz, oxirida joylashni tasdiqlaysiz' : 'Nazorat: ssenariy → kadr namunasi → video → joylash, har bosqichda siz'); } catch (e) { xato(e); } }}>{n}</button>)}</div>
          <a class="btn sm ghost" href={'#/l/' + faolB.id}><Ic n="brain" s={14} />Xotira</a>
        </div>}
        <div class="msgs" ref={box} onScroll={(e) => { const b = e.currentTarget; pastda.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80; }}>
          {xab === null ? <div class="inner"><div class="row mut"><span class="spin" /> Yuklanmoqda…</div></div> : !xab.length ? (
            <div class="hello2">
              <div class="row" style="gap:12px;align-items:center"><div class="logo" style="width:42px;height:42px;font-size:22px;border-radius:13px;flex:none">S</div><div class="col" style="min-width:0"><h1 style="margin:0">{salom()}, Yahyobek</h1><span class="mut small">{faolB ? (brend ? `«${faolB.nom}» chati — video, ssenariy, ovoz va uslublarni shu yerda so‘rang yoki o‘zgartiring` : `«${faolB.nom}» loyihasi bilan ishlaymiz — yuqoridan almashtirish mumkin`) : umumiy ? 'Umumiy chat — loyihaga tegishli bo‘lmagan savollar uchun. Loyiha ishlari (video, ssenariy, sozlama) — chap menyudan loyihaga kiring' : 'Loyihani yuqorida tanlang — chat o‘sha loyiha uchun ishlaydi'}</span></div></div>
              {bosh === null ? <div class="row mut small"><span class="spin" /> Loyiha holati…</div> : <>
                {bosh.ishlanmoqda.length > 0 && <section class="hcard"><div class="lab">Ishlanmoqda</div>{bosh.ishlanmoqda.map((a) => <div class="kunli"><span class="kic"><span class="spin" /></span><div class="grow col" style="min-width:0;gap:3px"><span class="kunnom">#{a.id} · {a.nom}</span><div class="row wrap" style="gap:4px"><span class="pill blue">{a.holat === 'navbatda' ? 'Navbatda' : a.bosqich || 'Ishlanmoqda'}</span>{!loy && <BrendPill id={a.brend_id} />}</div></div></div>)}</section>}
                {bosh.kutmoqda.length > 0 && <section class="hcard"><div class="lab">Joylashni kutmoqda</div>{bosh.kutmoqda.map((a) => <div class="kunli"><span class="kic"><Ic n="film" s={15} /></span><div class="grow col" style="min-width:0;gap:3px"><a class="kunnom" href={'#/joyla/' + a.id}>#{a.id} · {a.nom}</a><div class="row wrap" style="gap:4px">{!loy && <BrendPill id={a.brend_id} />}<span class="pill">{sanaQ(a.sana)}</span></div></div><a class="btn sm clay" style="flex:none" href={'#/joyla/' + a.id}><Ic n="send" s={13} />Joylash</a></div>)}</section>}
                {bosh.navbat.length > 0 && <section class="hcard"><div class="between"><span class="lab">Kalendardagi navbatdagi videolar</span><a class="small" href={brend ? `#/l/${brend}/reja` : '#/kalendar'}>Kalendar →</a></div>{bosh.navbat.map((k) => <div class="kunli"><span class="kic"><Ic n="video" s={15} /></span><div class="grow col" style="min-width:0;gap:3px"><a class="kunnom" href={'#/kontent/' + k.id}>{k.nom}</a><div class="row wrap" style="gap:4px"><span class="pill clay">{k.sana ? sanaQ(k.sana) : 'Sanasiz'}{k.vaqt ? ' · ' + k.vaqt : ''}</span>{!loy && <BrendPill id={k.brend_id} />}<TurPill id={k.video_turi} /><UslubPill id={k.uslub} /><span class="pill">{kHolat(k.holat)}</span></div></div>{k.holat !== 'ishlab_chiqarish' && <button class="btn sm clay" style="flex:none" onClick={() => tayyorla(k)}><Ic n="spark" s={13} />Tayyorlash</button>}</div>)}</section>}
              </>}
              {brendlar.length > 0 && !umumiy && <section class="hcard"><div class="between"><span class="lab">Qanday video qilamiz?</span><button class="btn sm ghost" style="min-height:26px" onClick={() => setTurOch({ tur: undefined })}>Hamma turlar →</button></div>
                <div class="chips hscroll" style="padding:4px 0 8px"><button class="chip" onClick={() => setTurOch({ tur: null })}>🎲 Opus tanlasin</button>{loyihaTurlari(faolB).slice(0, 10).map((t) => <button class="chip" title={t.qisqa} onClick={() => setTurOch({ tur: t.id })}>{t.emoji} {t.nom}</button>)}</div></section>}
              <div class="sugs">{loyihaTakliflari(faolB).map(([t, q]) => <button class="sug" onClick={() => yubor(q)}><b style="font-weight:600">{t}</b><span class="mut small">{q}</span></button>)}</div>
            </div>
          ) : (
            <div class="inner">
              {xab.map((x, i) => x.rol === 'user'
                ? <div class="msg u">{(x.meta?.fayllar || []).length > 0 && <div class="row wrap gap4" style="margin-bottom:6px">{x.meta.fayllar.map((f) => <span class="pill"><Ic n={f.mime === 'application/pdf' ? 'file' : 'image'} s={12} />{f.nom}</span>)}</div>}{x.matn}</div>
                : <div class="msg m">
                    {(x.amallar || []).length > 0 && <div class="tools">{x.amallar.map((a) => { const ic = <><Ic n={a.ok ? 'check' : 'x'} s={12} w={2.4} />{ASBOB_NOM[a.asbob] || a.asbob}{a.natija && a.natija !== 'Bajarildi' ? ' · ' + a.natija : ''}</>; return a.havola ? <a class={'tool' + (a.ok ? '' : ' bad')} href={a.havola}>{ic}</a> : <span class={'tool' + (a.ok ? '' : ' bad')}>{ic}</span>; })}</div>}
                    {x.meta?.agent_id && !x.meta?.tayyor ? (
                      <div class="card p row gap12" style="background:var(--claySoft);border:0"><span class="spin" /><div class="col grow"><b style="font-weight:600;color:var(--clayD)">{({ ssenariy: '📝 Opus ssenariy variantlarini tayyorlayapti', kadr: '🖼 Opus kadr namunasini chizyapti', tahlil: '📊 Opus loyihani tahlil qilyapti' })[x.meta.bosqich] || (x.meta.agent_tur === 'video' ? '🎬 Video yasalmoqda' : 'Claude (agent) ishlayapti')}</b><span class="small mut">{x.holat === 'olindi' || x.holat === 'ishlamoqda' ? `Ishlayapti${x.bosqich ? ': ' + x.bosqich : ''}` : ((x.eta || x.meta.eta)?.matn || 'Navbatda')} · #{x.meta.agent_id}{x.meta.agent_tur === 'video' ? ' · video odatda 20–60 daqiqa' : x.meta.bosqich === 'ssenariy' ? ' · trend va loyiha tahlili bilan, 3–10 daqiqa' : x.meta.bosqich === 'kadr' ? ' · 5–15 daqiqa' : ''}</span></div>{(x.eta || x.meta.eta)?.darhol && !(x.holat === 'olindi' || x.holat === 'ishlamoqda') && <button class="btn ghost sm" onClick={() => qaytaChaqir(x.meta.agent_tur)} title="Claude'ni qayta chaqirish">Qayta chaqirish</button>}</div>
                    ) : x.id === 'oqim' && !x.matn ? <div class="row mut small">{x.jarayon ? <><span class="spin" />{x.jarayon}…</> : <span class="typing"><i /><i /><i /></span>}</div>
                      : <div dangerouslySetInnerHTML={{ __html: md(x.matn) }} />}
                    {x.meta?.ssenariylar && <SsenariyTanlov x={x} zanjir={zanjir} />}
                    {x.meta?.rasmlar && <KadrTasdiq x={x} zanjir={zanjir} />}
                    {x.meta?.reja && <RejaKarta x={x} zanjir={zanjir} />}
                    {x.meta?.video && x.meta?.avtopilot && !x.meta?.tezjoyla && <div class="zj-joy">{x.meta.joylandi ? <span class="row" style="gap:6px"><Ic n="check" s={15} />{x.meta.joylandi.vaqt ? `Rejalandi (${String(x.meta.joylandi.vaqt).replace('T', ' ').slice(0, 16)})` : 'Joylandi'}: {(x.meta.joylandi.akkauntlar || []).join(', ')}</span> : <span class="small">🤖 To‘liq avtonom: avtopilot bu videoni kalendardagi vaqtda o‘zi joylaydi.</span>}</div>}
                    {x.meta?.video && x.meta?.tezjoyla && <div class="zj-joy">{x.meta.joylandi ? <span class="row" style="gap:6px"><Ic n="check" s={15} />Joylandi: {(x.meta.joylandi.akkauntlar || []).join(', ')}</span> : <><span class="small">Avtonom rejim: video tayyor. Loyihaning hamma akkauntlariga hozir joylaymi?</span><div class="row wrap gap4"><button class="btn sm clay" onClick={() => tezJoyla(x)}><Ic n="send" s={13} />Ha, joylash</button><button class="btn sm ghost" onClick={() => joylashOch({}, xab, x.meta)}>Boshqacha joylash</button></div></>}</div>}
                    {x.meta?.video && <div class="vcard">
                      <video src={x.meta.video.url} controls playsInline preload="metadata" onError={(e) => { const a = x.meta.video.arxiv; if (a && e.currentTarget.src !== a) e.currentTarget.src = a; }} />
                      <div class="row wrap gap4">
                        <button class="btn sm clay" onClick={() => joylashOch({}, xab, x.meta)}><Ic n="send" s={13} />Joylash</button>
                        <button class="btn sm" onClick={() => montajgaOch(x.meta.video.arxiv || x.meta.video.url, x.meta.nom)}><Ic n="film" s={13} />Montajda ochish</button>
                        <button class="btn sm ghost" onClick={() => ozgartir(x)}><Ic n="pen" s={13} />O‘zgartirish</button>
                        <a class="btn sm ghost" style="color:inherit" href={x.meta.video.url} target="_blank" rel="noopener" download><Ic n="down" s={13} />Yuklab olish</a>
                      </div>
                    </div>}
                    {x.meta?.joylash && x.id !== 'oqim' && <div class="row" style="margin-top:6px"><button class="btn sm clay" onClick={() => joylashOch(x.meta.joylash)}><Ic n="send" s={13} />Joylash oynasini ochish</button></div>}
                    {(x.meta?.takliflar || []).length > 0 && <div class="row wrap gap4" style="margin-top:6px">{x.meta.takliflar.map((tk) => <button class="chip" style="font-size:12.5px" onClick={() => yubor(tk.buyruq || tk.matn, false, tk.model)}><Ic n={tk.model === 'claude-agent' ? 'spark' : 'zap'} s={12} /> {tk.matn}</button>)}</div>}
                    {x.id !== 'oqim' && x.matn && !(x.meta?.agent_id && !x.meta?.tayyor) && <div class="row msgact">
                      <button class="ib" style="width:28px;height:28px" title="Nusxa" onClick={() => nusxa(x.matn)}><Ic n="copy" s={14} /></button>
                      <button class="ib" style="width:28px;height:28px" title="Sahifaga saqlash" onClick={() => sahifagaSaqla(x.matn)}><Ic n="page" s={14} /></button>
                      {x === oxirgiModel && <button class="ib" style="width:28px;height:28px" title="Qayta javob" onClick={() => yubor('', true)}><Ic n="repeat" s={14} /></button>}
                      {x === oxirgiModel && !String(x.meta?.model || '').startsWith('claude') && <button class="btn ghost sm" style="min-height:26px;padding:0 8px;font-size:12px" title="Shu savolni obunangizdagi Claude chuqurroq bajarsin" onClick={() => { const u = [...xab].reverse().find((y) => y.rol === 'user'); u && yubor(u.matn, false, 'claude-agent'); }}><Ic n="spark" s={12} />Claude chuqurroq</button>}
                      <span class="tiny mut">{MODEL_QISQA[x.meta?.model] || x.meta?.model || ''}</span>
                    </div>}
                  </div>)}
            </div>
          )}
        </div>
        <div class="composer" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); faylQosh([...e.dataTransfer.files]); }}>
          <div class="box">
            {fayllar.length > 0 && <div class="row wrap gap4">{fayllar.map((f, i) => <span class="pill" style="padding:3px 4px 3px 3px">{f.url ? <img src={f.url} style="width:22px;height:22px;border-radius:5px;object-fit:cover" /> : <Ic n="file" s={13} />}<span class="ell" style="max-width:140px">{f.nom}</span><button class="ib" style="width:20px;height:20px" onClick={() => setFayllar(fayllar.filter((_, j) => j !== i))}><Ic n="x" s={11} /></button></span>)}</div>}
            <textarea ref={ta} rows={1} placeholder={rec ? 'Gapiring… tugatish uchun mikrofonni bosing' : model === 'claude-agent' ? 'Claude agentga topshiriq yozing…' : mobil() ? (faolB ? `${faolB.nom}: yozing yoki gapiring…` : 'Yozing yoki gapiring…') : 'Yozing… (Enter — yuborish, Shift+Enter — yangi qator)'} value={m} onInput={(e) => setM(e.target.value)}
              onPaste={(e) => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); faylQosh(f); } }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); yubor(); } }} />
            <div class="between">
              <div class="row" style="gap:2px">
                <label class="ib" title="Rasm yoki PDF biriktirish"><Ic n="plus" /><input type="file" hidden multiple accept="image/*,application/pdf" onChange={(e) => { faylQosh([...e.target.files]); e.target.value = ''; }} /></label>
                <ModelTanlov model={model} setModel={setModel} modellar={modellar} ochKalit={() => setSoz(true)} />
              </div>
              <div class="row">
                <button class="ib" onClick={ovoz} title="Ovoz bilan yozish" style={rec ? 'background:var(--claySoft);color:var(--clayD)' : ''}><Ic n="mic" /></button>
                {band ? <button class="send" style="background:var(--ink)" onClick={() => { toxtatdim.current = true; abort.current && abort.current.abort(); }} aria-label="To‘xtatish"><span style="width:11px;height:11px;border-radius:2px;background:var(--bg)" /></button>
                  : <button class="send" disabled={!m.trim() && !fayllar.length} onClick={() => yubor()} aria-label="Yuborish"><Ic n="send" s={17} w={2.2} /></button>}
              </div>
            </div>
          </div>
          <div class="tiny mut" style="text-align:center;margin-top:6px">AI xato qilishi mumkin · joylash va pul — faqat sizning tasdig‘ingiz bilan</div>
        </div>
      </div>
      {soz && <Sozlama yop={() => setSoz(false)} yangila={mYukla} />}
      {turOch && <TurTanlov brend={loy} tur={turOch.tur} suhbat={id || null} yop={() => setTurOch(null)} ok={(r) => {
        setTurOch(null);
        if (r.id === id) { setXab((o) => { const n = [...(o || []), ...r.items]; n.__id = id; return n; }); pastda.current = true; }
        else ot(baza + '/' + r.id);
        royxat();
      }} />}
      {joyla && <Joylash k={joyla} yop={() => setJoyla(null)} ok={(brend, r) => { if (joyla.agent_id) api('vazifaJoylandi', { id: joyla.agent_id, brend_id: brend || null, post_id: r?.id || null, holat: r?.rejim === 'qoralama' ? 'qoralama' : r?.rejim === 'vaqt' ? 'rejalashtirildi' : 'joylandi' }).catch(() => {}); setJoyla(null); dispatchEvent(new Event('sos-yangila')); }}
        saqla={async (br) => { try { const r = await api('kontentSaqla', { x: { nom: joyla.nom, turi: 'video', holat: 'tayyor', platformalar: joyla.platformalar || ['instagram'], format: joyla.format || null, media_url: joyla.media_url || null, caption: joyla.caption || null, brend_id: br || joyla.brend_id || null } }); return r.id; } catch (e) { xato(e); return null; } }} />}
    </div>
  );
}

// Opus bergan ssenariy variantlari: har biri karta, «Shuni tanlayman» + fikr
function SsenariyTanlov({ x, zanjir }) {
  const [och, setOch] = useState(null);
  const [fikr, setFikr] = useState('');
  const [band, setBand] = useState(false);
  const l = x.meta.ssenariylar || [];
  const tanlandi = x.meta.tanlandi;
  // Format: har variantniki (Opus yozgan) — egasi tanlashdan oldin almashtirishi mumkin
  // Tur faqat bitta formatni qo'llasa — almashtirgich ko'rsatilmaydi
  const fQoll = (s) => (TUR_MAP[s.tur] ? turFormatlar(TUR_MAP[s.tur]) : ['shorts', 'uzun']);
  const fOl = (s) => { const f = s.format === 'uzun' || s.format === 'shorts' ? s.format : Number(s.uzunlik) > 75 ? 'uzun' : 'shorts'; const q = fQoll(s); return q.includes(f) ? f : q[0]; };
  const [fmt, setFmt] = useState({});
  const fmtI = (i) => fmt[i] || fOl(l[i] || {});
  const bos = async (amal, ext) => { if (tanlandi) return; setBand(true); await zanjir(amal, x.meta.agent_id, { izoh: fikr, ...ext }); setBand(false); setFikr(''); };
  return (
    <div class="zj col gap8">
      {tanlandi && <div class="pill ok" style="align-self:flex-start">✓ {tanlandi.amal === 'yangi' ? 'Yangi variantlar so‘raldi' : `${tanlandi.raqam}-variant tanlandi${tanlandi.format ? ` · ${tanlandi.format === 'uzun' ? 'uzun 16:9' : 'Shorts 9:16'}` : ''}`}</div>}
      {l.map((s, i) => (
        <div class="zj-k">
          <div class="between" style="gap:8px;align-items:flex-start"><b>{i + 1}. {s.nom}</b>{s.uzunlik ? <span class="pill" style="flex:none">{Number(s.uzunlik) >= 90 ? `${Math.round(Number(s.uzunlik) / 6) / 10} daq` : `${s.uzunlik} s`}</span> : null}</div>
          {s.maqsad && <div class="small"><span class="mut">Maqsad:</span> {s.maqsad}</div>}
          {s.trend && <div class="small"><span class="mut">Trend:</span> {s.trend}</div>}
          {s.hook && <div class="small"><span class="mut">Hook:</span> {s.hook}</div>}
          {(TUR_MAP[s.tur] || USLUB_MAP[s.uslub] || s.uslublar?.length) && <div class="row wrap" style="gap:4px;align-items:center">{(s.uslublar?.length > 1 ? s.uslublar : USLUB_MAP[s.uslub] ? [s.uslub] : []).filter((x) => USLUB_MAP[x]).slice(0, 6).map((x) => <img class="us-mini" src={uslubRasm(x)} alt="" title={USLUB_MAP[x].nom} loading="lazy" />)}<TurPill id={s.tur} />{s.uslublar?.length > 1 ? <span class="pill blue" title={s.uslublar.map((x) => USLUB_MAP[x]?.nom || x).join(' → ')}>🎲 {s.uslublar.length} uslub: {s.uslublar.map((x) => USLUB_MAP[x]?.emoji || '').join('')}</span> : <UslubPill id={s.uslub} />}</div>}
          <div class="row wrap tiny mut" style="gap:6px">{s.til && <span>🌐 {s.til}</span>}{s.ovoz && <span>🎙 {String(s.ovoz).slice(0, 60)}</span>}{s.dvigatel && <span>🎬 {s.dvigatel}</span>}{s.mavzu && <span title="Videoning umumiy ko'rinishi (motion-kit mavzusi)">🎨 {s.mavzu}</span>}</div>
          {s.xavf && <div class="tiny mut">⚠️ {s.xavf}</div>}
          {!tanlandi && <div class="tiny mut">{fmtI(i) === 'uzun' ? '🎬 Uzun YouTube video · 1920×1080 · 5–8 daqiqa · faqat YouTube' : '📱 Shorts / Reels · 1080×1920 · 1 daqiqagacha · YouTube Shorts + Instagram'}{fmt[i] && fmt[i] !== fOl(s) ? ' — ssenariy shu formatga moslanadi' : ''}{USLUB_MAP[s.uslub] && !USLUB_MAP[s.uslub].formatlar.includes(fmtI(i)) ? ` · «${USLUB_MAP[s.uslub].nom}» uslubi bu formatni qo‘llamaydi — stickman’da yasaladi` : ''}{s.uslublar?.length > 1 && s.uslublar.some((x) => USLUB_MAP[x] && !USLUB_MAP[x].formatlar.includes(fmtI(i))) ? ` · ${s.uslublar.filter((x) => USLUB_MAP[x] && !USLUB_MAP[x].formatlar.includes(fmtI(i))).map((x) => USLUB_MAP[x].nom).join(', ')} bu formatda tushiriladi` : ''}</div>}
          {och === i ? <pre class="zj-matn">{s.matn}</pre> : null}
          <div class="row wrap gap4">
            {!tanlandi && fQoll(s).length > 1 && <div class="seg" title="Video formati">
              <button class={fmtI(i) === 'shorts' ? 'on' : ''} onClick={() => setFmt({ ...fmt, [i]: 'shorts' })}>Shorts 9:16</button>
              <button class={fmtI(i) === 'uzun' ? 'on' : ''} onClick={() => setFmt({ ...fmt, [i]: 'uzun' })}>Uzun 16:9</button>
            </div>}
            {!tanlandi && <button class="btn sm clay" disabled={band} onClick={() => bos('tanla', { raqam: i + 1, format: fmtI(i) })}><Ic n="check" s={13} />Shuni tanlayman</button>}
            <button class="btn sm ghost" onClick={() => setOch(och === i ? null : i)}>{och === i ? 'Yopish' : 'To‘liq ssenariy'}</button>
          </div>
        </div>))}
      {!tanlandi && <div class="zj-fikr"><textarea class="inp" rows={2} placeholder="Fikringiz (ixtiyoriy): «1-ni olaman, lekin oxiri kulgiliroq bo‘lsin»…" value={fikr} onInput={(e) => setFikr(e.target.value)} />
        <div class="row wrap gap4"><button class="btn sm ghost" disabled={band} onClick={() => bos('yangi')}><Ic n="refresh" s={13} />Boshqa variantlar</button><span class="tiny mut grow">{x.meta.rejim === 'toliq' ? (x.meta.tanlandi ? 'Avtopilot tanladi.' : 'To‘liq avtonom: avtopilot agent tavsiya qilgan variantni o‘zi tanlaydi (siz oldinroq tanlasangiz — sizniki).') : `Tanlaganingizdan keyin: ${x.meta.rejim === 'avtonom' ? 'video yasaladi (avtonom).' : '1–2 kadr namunasi ko‘rsatiladi.'}`}</span></div></div>}
    </div>
  );
}

// Opus tuzgan reja: maqsadlar + kalendar bandlari, «Tasdiqlash → kalendar» / «Qayta tuz»
const DAVR_UZ = { hafta: 'Haftalik', oy: 'Oylik', yil: 'Yillik' };
export function RejaKarta({ x, zanjir }) {
  const r = x.meta.reja;
  const [fikr, setFikr] = useState('');
  const [band, setBand] = useState(false);
  const [hammasi, setHammasi] = useState(false);
  const tanlandi = x.meta.tanlandi || (r.holat !== 'qoralama' ? { amal: 'reja' } : null);
  const bos = async (amal) => { if (tanlandi) return; setBand(true); await zanjir(amal, x.meta.agent_id, { izoh: fikr, reja_id: r.id }); setBand(false); setFikr(''); };
  const bl = r.bandlar || [];
  return (
    <div class="zj col gap8">
      <div class="zj-k">
        <div class="col" style="gap:4px"><b>🗓 {DAVR_UZ[r.davr] || ''} reja · {r.nom}</b><span class="tiny mut">{r.bosh} … {r.oxir}</span></div>
        {(r.maqsadlar || []).length > 0 && <div class="col gap4">{r.maqsadlar.map((m) => <div class="small">🎯 <b>{m.nom}</b>: {Number(m.maqsad).toLocaleString('uz')}{m.birlik || ''}{m.izoh ? <span class="mut"> — {m.izoh}</span> : null}</div>)}</div>}
        {bl.length > 0 && <div class="col gap4" style="margin-top:6px">
          <span class="tiny mut">Kalendarga tushadigan bandlar: {bl.length} ta</span>
          {(hammasi ? bl : bl.slice(0, 6)).map((b) => <div class="small row" style="gap:6px;align-items:baseline"><span class="mono tiny mut" style="min-width:74px">{b.sana || 'sanasiz'}</span><span class="grow">{TUR_MAP[b.tur] ? TUR_MAP[b.tur].emoji + ' ' : ''}{b.nom}{b.izoh ? <span class="tiny mut"> · {String(b.izoh).slice(0, 90)}</span> : null}</span></div>)}
          {bl.length > 6 && <button class="btn sm ghost" style="align-self:flex-start" onClick={() => setHammasi(!hammasi)}>{hammasi ? 'Kamroq' : `Yana ${bl.length - 6} ta`}</button>}
        </div>}
        <a class="tiny" href={`#/l/${r.brend_id}/reja`}>Loyiha sahifasida to‘liq reja →</a>
      </div>
      {tanlandi ? <div class="pill ok" style="align-self:flex-start">✓ {tanlandi.amal === 'rejaQayta' ? 'Qayta tuzish so‘raldi' : 'Tasdiqlangan — kalendarda'}</div> : <>
        <textarea class="inp" rows={2} placeholder="Fikr (ixtiyoriy): «haftada 3 ta yetadi», «shorts ko‘proq»…" value={fikr} onInput={(e) => setFikr(e.target.value)} />
        <div class="row wrap gap4"><button class="btn sm clay" disabled={band} onClick={() => bos('reja')}><Ic n="check" s={13} />Tasdiqlash — kalendarga</button><button class="btn sm ghost" disabled={band} onClick={() => bos('rejaQayta')}><Ic n="refresh" s={13} />Qayta tuz</button></div></>}
    </div>
  );
}

function KadrTasdiq({ x, zanjir }) {
  const [fikr, setFikr] = useState('');
  const [band, setBand] = useState(false);
  const tanlandi = x.meta.tanlandi;
  const bos = async (amal) => { if (tanlandi) return; if (amal === 'kadrQayta' && !fikr.trim()) return toast('Nimani o‘zgartirish kerakligini yozing'); setBand(true); await zanjir(amal, x.meta.agent_id, { izoh: fikr }); setBand(false); setFikr(''); };
  return (
    <div class="zj col gap8">
      <div class="zj-rasm">{x.meta.rasmlar.map((u) => <a href={u} target="_blank" rel="noopener"><img src={u} loading="lazy" /></a>)}</div>
      {tanlandi ? <div class="pill ok" style="align-self:flex-start">✓ {tanlandi.amal === 'kadr' ? 'Tasdiqlandi — video boshlandi' : 'Qayta chizish so‘raldi'}</div> : <>
      <textarea class="inp" rows={2} placeholder="Izoh (ixtiyoriy): «qahramon kattaroq», «fon yorqinroq»…" value={fikr} onInput={(e) => setFikr(e.target.value)} />
      <div class="row wrap gap4"><button class="btn sm clay" disabled={band} onClick={() => bos('kadr')}><Ic n="check" s={13} />Ma’qul — videoni boshla</button><button class="btn sm ghost" disabled={band} onClick={() => bos('kadrQayta')}><Ic n="pen" s={13} />Qayta chizish</button></div></>}
    </div>
  );
}
