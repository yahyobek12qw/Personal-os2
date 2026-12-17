import { useEffect, useState } from 'preact/hooks';
import { api, xato, toast, bugun, kunQosh, OYLAR2, HQ, sanaQ, sanaUz, ot, KONTENT_HOLAT, kHolat, LS, sahifalarYukla, store, rang } from './lib.js';
import { Ic, Skel, Modal, Empty, useData, useStore, BrendFiltr, BrendPill, BrendNuqta, TurPill, UslubPill } from './ui.jsx';
import { VIDEO_TURLAR, TUR_MAP, USTUNLAR, turFormatlar, turUzunlik } from '../../lib/turlar.ts';
import { FORMAT } from '../../lib/format.ts';
import { USLUBLAR, USLUB_MAP, uslubRasm } from '../../lib/uslublar.ts';

const PLAT = [['instagram', 'Instagram', 'insta'], ['youtube', 'YouTube', 'yt'], ['telegram', 'Telegram', 'tgram']];
const TURLAR = [['video', 'Video'], ['karusel', 'Karusel'], ['rasm', 'Rasm'], ['story', 'Story'], ['matn', 'Matn']];

function oyChegarasi(oy) {
  const [y, m] = oy.split('-').map(Number);
  const bir = new Date(Date.UTC(y, m - 1, 1));
  const siljish = (bir.getUTCDay() + 6) % 7;
  const bosh = kunQosh(oy + '-01', -siljish);
  return { bosh, oxir: kunQosh(bosh, 41) };
}

// Kontent (video) → chat: ssenariy yoziladi, egasi tasdiqlasa video ishlab chiqarish boshlanadi
// Kalendar bandi nomidan format taxmini (server lib/format.ts bilan bir xil qoida)
export function formatTaxmin(t) {
  t = String(t || '').toLowerCase();
  if (/\bshorts?\b|\breels?\b|qisqa video|9:16|vertikal/.test(t)) return 'shorts';
  if (/\d+\s*[-–]?\s*\d*\s*(min|daq|daqiqa|minut)|uzun video|uzun format|long[- ]?form|asosiy video|16:9|gorizontal/.test(t)) return 'uzun';
  return null;
}
export function tayyorlashMatni(k) {
  const b = (store.brendlar || []).find((x) => x.id === k.brend_id);
  const plat = (k.platformalar || []).map((p) => (PLAT.find((z) => z[0] === p) || [, p])[1]).join(', ');
  const qator = [
    `«${k.nom}» ${k.turi === 'video' || !k.turi ? 'videosi' : 'kontenti'} uchun ssenariy variantlarini tayyorla (Opus, kamida 2 ta).`,
    b ? `Loyiha: ${b.nom}` : '',
    k.sana ? `Chiqish: ${sanaUz(k.sana)}${k.vaqt ? ', ' + k.vaqt : ''}` : '',
    plat ? `Platforma: ${plat}` : '',
    TUR_MAP[k.video_turi] ? `Video turi: ${TUR_MAP[k.video_turi].emoji} ${TUR_MAP[k.video_turi].nom} (${k.video_turi})` : '',
    USLUB_MAP[k.uslub] ? `Vizual uslub: ${USLUB_MAP[k.uslub].emoji} ${USLUB_MAP[k.uslub].nom} (${k.uslub}) — butun video shu uslubda` : 'Vizual uslub: aralash (standart) — Opus har sahnaga mos uslub tanlaydi',
    (() => { const t = TUR_MAP[k.video_turi]; const u = USLUB_MAP[k.uslub]; const f = k.format || (u && u.formatlar.length === 1 ? u.formatlar[0] : null) || (t && turFormatlar(t).length === 1 ? turFormatlar(t)[0] : null) || formatTaxmin(`${k.nom} ${k.izoh || ''}`); return f === 'uzun' ? 'Format: uzun YouTube video (16:9, 5–8 daqiqa)' : f === 'shorts' ? 'Format: Shorts / Reels (9:16, 1 daqiqagacha)' : 'Format: aniq emas — Shorts yoki uzun video ekanini so‘ra'; })(),
    k.izoh ? `Mavzu va izoh: ${k.izoh}` : '',
    `Kontent ID: ${k.id}`,
  ].filter(Boolean);
  return qator.join('\n');
}
export function chatdaTayyorla(k) {
  sessionStorage.setItem('sos-chat-pre', tayyorlashMatni(k));
  if (k.brend_id) sessionStorage.setItem('sos-chat-loyiha', String(k.brend_id));
  ot('chat');
}

const TUR_NOM = { kontent: 'Kontent rejasi', agent: 'Agent ishlari (video, tahlil)', post: 'Postlar (Zernio)', studiya: 'Studiya', hayot: 'Vazifalar' };
const AGENT_HOLAT = { navbatda: 'Navbatda', ishlanmoqda: 'Ishlanmoqda', olindi: 'Ishlanmoqda', tasdiq: 'Joylashni kutmoqda', tasdiqlandi: 'Tasdiqlandi', bajarildi: 'Tayyor', joylandi: 'Joylandi', xato: 'Xato' };

function useMobil() {
  const [m, setM] = useState(innerWidth <= 900);
  useEffect(() => { const f = () => setM(innerWidth <= 900); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return m;
}

// brend berilsa — loyiha bo'limi ichida: faqat shu loyiha (sarlavhasiz)
export function Kalendar({ brend = null, ichki = false } = {}) {
  const [rej, setRej] = useState(LS.g('sos-kal-rej', 'oy'));
  const [oy, setOy] = useState(bugun().slice(0, 7));
  const [fil, setFil] = useState(() => { try { return { agent: true, ...JSON.parse(LS.g('sos-kal-fil') || '') }; } catch { return { hayot: true, kontent: true, post: true, studiya: true, agent: true }; } });
  const [yangi, setYangi] = useState(null);
  const [tan, setTan] = useState(bugun());
  const mob = useMobil();
  const brS = useStore().brend; // tanlangan loyiha (null = hammasi)
  const br = brend || brS;
  const [hafta, setHafta] = useState(() => { const b = bugun(); const d0 = new Date(b + 'T00:00:00Z'); return kunQosh(b, -((d0.getUTCDay() + 6) % 7)); });
  const ch = rej === 'oy' ? oyChegarasi(oy) : rej === 'hafta' ? { bosh: hafta, oxir: kunQosh(hafta, 6) } : { bosh: bugun(), oxir: kunQosh(bugun(), 30) };
  const [d, yukla, err] = useData('kalendar', ch, [rej, oy, hafta]);
  const [kon, kYukla] = useData('kontentlar', null, [rej]);
  useEffect(() => { const f = () => { yukla(true); kYukla(true); }; addEventListener('sos-yangila', f); return () => removeEventListener('sos-yangila', f); }, []);
  const rejim = (r) => { setRej(r); LS.s('sos-kal-rej', r); };
  const filtr = (k) => { const n = { ...fil, [k]: !fil[k] }; setFil(n); LS.s('sos-kal-fil', JSON.stringify(n)); };
  const oyQosh = (n) => { const [y, m] = oy.split('-').map(Number); const yo = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); setOy(yo); setTan(yo === bugun().slice(0, 7) ? bugun() : yo + '-01'); };

  const kunlik = {};
  if (d) {
    const q = (s, x) => (kunlik[s] = kunlik[s] || []).push(x);
    const mos = (x) => !br || x.brend_id === br;
    if (fil.kontent) d.kontent.filter(mos).forEach((x) => q(x.sana, { t: 'kontent', b: x.brend_id, id: x.id, nom: x.nom, vaqt: x.vaqt, h: '#/kontent/' + x.id, done: x.holat === 'chiqdi', ic: x.turi === 'karusel' ? 'image' : 'video', kochir: true, holat: kHolat(x.holat), raw: x }));
    if (fil.agent !== false) (d.agent || []).filter(mos).forEach((x) => q(x.sana, { t: 'agent', b: x.brend_id, id: x.id, nom: `#${x.id} · ${String(x.nom || '').replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, '') || x.tur}`, vaqt: x.vaqt, h: x.media && ['tasdiq', 'tasdiqlandi', 'bajarildi'].includes(x.holat) ? '#/joyla/' + x.id : '#/studiya', ic: x.tur === 'video' ? 'film' : 'spark', done: x.holat === 'joylandi', holat: AGENT_HOLAT[x.holat] || x.holat, raw: x }));
    if (fil.post) d.postlar.filter(mos).forEach((x) => q(x.sana, { t: 'post', b: x.brend_id, nom: x.matn.split('\n')[0].slice(0, 60) || 'Post', vaqt: x.soat, h: x.havola, tashqi: true, ic: x.platformalar.includes('youtube') ? 'yt' : 'insta', holat: x.holat === 'published' ? 'Chiqdi' : x.holat === 'scheduled' ? 'Rejada' : x.holat }));
    if (fil.studiya) d.studiya.filter(mos).forEach((x) => q(x.sana, { t: 'studiya', b: x.brend_id, nom: x.nom, h: '#/studiya/doska?l=' + x.id, ic: 'film' }));
    if (fil.hayot && !brend) d.hayot.forEach((x) => q(x.sana, { t: 'hayot', id: x.id, nom: x.nom, vaqt: x.vaqt, h: '#/e/' + x.id, done: x.holat === 'bajarildi', ic: x.tur === 'xarajat' || x.tur === 'daromad' ? 'coins' : 'check', kochir: !['xarajat', 'daromad'].includes(x.tur), raw: x }));
    Object.values(kunlik).forEach((l) => l.sort((a, b) => (a.vaqt || '99').localeCompare(b.vaqt || '99')));
  }
  const kochir = async (dt, sana) => {
    try { const x = JSON.parse(dt); if (x.t === 'kontent') await api('kontentSaqla', { id: x.id, x: { sana } }); else await api('saqla', { id: x.id, x: { sana } }); toast('Ko‘chirildi: ' + sanaQ(sana)); yukla(true); kYukla(true); } catch (e) { if (e.message) xato(e); }
  };
  const tushir = (sana) => ({ onDragOver: (e) => { e.preventDefault(); e.currentTarget.classList.add('drop'); }, onDragLeave: (e) => e.currentTarget.classList.remove('drop'), onDrop: (e) => { e.preventDefault(); e.currentTarget.classList.remove('drop'); const dt = e.dataTransfer.getData('ev'); dt && kochir(dt, sana); } });
  const Ev = ({ x }) => <a class={`ev ${x.t}${x.done ? ' done' : ''}`} href={x.h || '#'} target={x.tashqi ? '_blank' : undefined} rel="noopener" onClick={(e) => e.stopPropagation()} title={x.nom + (x.kochir ? ' — sudrab boshqa kunga ko‘chiring' : '')} draggable={!!x.kochir} onDragStart={(e) => { e.dataTransfer.setData('ev', JSON.stringify({ t: x.t, id: x.id })); }}>{!br && x.b ? <BrendNuqta id={x.b} /> : null}{x.t === 'kontent' && TUR_MAP[x.raw?.video_turi] ? <TurPill id={x.raw.video_turi} qisqa /> : <Ic n={x.ic} s={11} w={2} />}{x.vaqt && <b style="font-weight:600">{x.vaqt}</b>}<span class="ell">{x.nom}</span></a>;
  const kunTanla = (s) => { setTan(s); if (mob) setTimeout(() => document.getElementById('kunpanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); };
  const panel = d && (rej === 'oy' || rej === 'hafta') ? <KunPanel sana={tan} l={kunlik[tan] || []} br={br} yangi={(x) => setYangi(x)} yukla={() => { yukla(true); kYukla(true); }} /> : null;

  return (
    <div class="page wide">
      <div class="ph">
        {ichki ? <div class="sub">Shu loyihaning kalendari: rejadagi videolar, agent ishlari, postlar. Kunni bosing — tafsilot.</div> : <div><h1>Kalendar</h1><div class="sub">Kunni bosing — o‘sha kungi hamma ish: kontent, videolar, postlar, vazifalar.</div></div>}
        <div class="row wrap">
          <div class="seg hscroll">{[['oy', 'Oy'], ['hafta', 'Hafta'], ['royxat', '30 kun'], ['doska', 'Doska']].map(([v, n]) => <button class={rej === v ? 'on' : ''} onClick={() => rejim(v)}>{n}</button>)}</div>
          <button class="btn clay" onClick={() => setYangi({ sana: tan || bugun(), ...(brend ? { brend_id: brend } : {}) })}><Ic n="plus" s={16} />Kontent</button>
        </div>
      </div>
      {!brend && <div style="margin-bottom:12px"><BrendFiltr /></div>}
      {rej !== 'doska' && <div class="between wrap" style="margin-bottom:12px;gap:10px">
        {rej === 'oy' ? <div class="row"><button class="ib" onClick={() => oyQosh(-1)} aria-label="Oldingi oy"><Ic n="back" /></button><h2 style="min-width:140px;text-align:center">{OYLAR2[Number(oy.slice(5)) - 1]} {oy.slice(0, 4)}</h2><button class="ib" onClick={() => oyQosh(1)} aria-label="Keyingi oy"><Ic n="chev" /></button><button class="btn sm ghost" onClick={() => { setOy(bugun().slice(0, 7)); setTan(bugun()); }}>Bugun</button></div>
          : rej === 'hafta' ? <div class="row"><button class="ib" onClick={() => setHafta(kunQosh(hafta, -7))}><Ic n="back" /></button><h2 style="min-width:170px;text-align:center">{sanaQ(hafta)} – {sanaQ(kunQosh(hafta, 6))}</h2><button class="ib" onClick={() => setHafta(kunQosh(hafta, 7))}><Ic n="chev" /></button></div> : <h2>Keyingi 30 kun</h2>}
        <div class="chips hscroll">{[['kontent', 'Kontent'], ['agent', 'Agent'], ['post', 'Postlar'], ['studiya', 'Studiya'], ...(brend ? [] : [['hayot', 'Vazifalar']])].map(([k, n]) => <button class={'chip' + (fil[k] !== false && fil[k] ? ' on' : '')} onClick={() => filtr(k)}><i class={'dt ' + k} />{n}</button>)}</div>
      </div>}
      {d && !d.zernio.ulangan && rej !== 'doska' && <div class="card p row small" style="margin-bottom:12px;background:var(--blueSoft);color:var(--blue);border:0"><Ic n="insta" s={16} /><span class="grow">Instagram/YouTube postlari kalendarda ko‘rinishi uchun loyiha qo‘shib, Zernio akkauntini ulang.</span><a href="#/sozlamalar" class="btn sm">Loyihalar</a></div>}
      {d && d.zernio.xato && <div class="small" style="color:var(--bad);margin-bottom:8px">Zernio: {d.zernio.xato}</div>}
      {err ? <Empty>{err}</Empty> : rej === 'doska' ? <Doska kon={kon} br={br} yukla={kYukla} yangi={(x) => setYangi(x)} /> : !d ? <Skel h={500} /> : rej === 'oy' ? (
        <div class="kalwrap">
          <div class="calg">
            {HQ.map((h) => <div class="h">{h}</div>)}
            {Array.from({ length: 42 }, (_, i) => { const s = kunQosh(ch.bosh, i); const l = kunlik[s] || []; return (
              <div class={'d' + (s.slice(0, 7) !== oy ? ' out' : '') + (s === bugun() ? ' today' : '') + (s === tan ? ' sel' : '')} onClick={() => kunTanla(s)} {...tushir(s)}>
                <span class="n">{Number(s.slice(8))}</span>
                {mob ? <span class="dots">{l.slice(0, 6).map((x) => <i class={'dt ' + x.t + (x.done ? ' done' : '')} />)}{l.length > 6 && <b>+</b>}</span>
                  : <>{l.slice(0, 4).map((x) => <Ev x={x} />)}{l.length > 4 && <span class="more">+{l.length - 4} ta</span>}</>}
              </div>); })}
          </div>
          {panel}
        </div>
      ) : rej === 'hafta' ? (
        <div class="kalwrap">
          <div class="haftag">{Array.from({ length: 7 }, (_, i) => kunQosh(hafta, i)).map((s, i) => (
            <div class={'hk' + (s === bugun() ? ' today' : '') + (s === tan ? ' sel' : '')} onClick={() => kunTanla(s)} {...tushir(s)}>
              <div class="between"><span class="col"><span class="tiny mut">{HQ[i]}</span><b style={`font-size:20px;font-family:var(--serif);font-weight:500;${s === bugun() ? 'color:var(--clayD)' : ''}`}>{Number(s.slice(8))}</b></span><span class="tiny mut">{(kunlik[s] || []).length || ''}</span></div>
              <div class="col gap4">{(kunlik[s] || []).slice(0, mob ? 3 : 20).map((x) => <Ev x={x} />)}{mob && (kunlik[s] || []).length > 3 && <span class="more">+{(kunlik[s] || []).length - 3} ta</span>}</div>
              {!(kunlik[s] || []).length && <span class="tiny mut" style="margin-top:6px">Bo‘sh</span>}
            </div>))}</div>
          {panel}
        </div>
      ) : (
        <div class="col gap12">{Array.from({ length: 31 }, (_, i) => kunQosh(bugun(), i)).filter((s) => kunlik[s]?.length).map((s) => (
          <KunPanel sana={s} l={kunlik[s]} br={br} yangi={(x) => setYangi(x)} yukla={() => { yukla(true); kYukla(true); }} ixcham />))}
          {!Object.keys(kunlik).length && <Empty>Keyingi 30 kunda hech narsa yo‘q.</Empty>}</div>
      )}
      {yangi && <KontentModal yangi={yangi} yop={() => setYangi(null)} ok={() => { setYangi(null); yukla(true); kYukla(true); }} />}
    </div>
  );
}

// Tanlangan kun: hamma ish ro‘yxati — nomlar havola, video uchun «Ssenariy → video» (chatda)
function KunPanel({ sana, l, br, yangi, yukla, ixcham }) {
  const [band, setBand] = useState(null);
  const hd = new Date(sana + 'T00:00:00Z');
  const guruh = Object.keys(TUR_NOM).map((t) => [t, l.filter((x) => x.t === t)]).filter(([, a]) => a.length);
  const bajar = async (x) => { setBand(x.id); try { await api('saqla', { id: x.id, x: { holat: x.done ? 'reja' : 'bajarildi' } }); yukla(); } catch (e) { xato(e); } setBand(null); };
  const vazifa = async (e) => { e.preventDefault(); const i = e.target.q; const v = i.value.trim(); if (!v) return; i.value = ''; try { await api('tez', { matn: v, x: { sana } }); toast('Qo‘shildi'); yukla(); } catch (er) { xato(er); } };
  const tayyorlanadi = (k) => k && (k.turi === 'video' || !k.turi) && !['tayyor', 'chiqdi', 'rejalashtirildi'].includes(k.holat);
  return (
    <section class="card p kunpanel" id={ixcham ? undefined : 'kunpanel'}>
      <div class="between" style="gap:8px;margin-bottom:6px">
        <div class="col" style="min-width:0"><span class="lab">{sanaQ(sana) === 'Bugun' || sanaQ(sana) === 'Ertaga' ? sanaQ(sana) + ' · ' : ''}{HQ[(hd.getUTCDay() + 6) % 7]}</span><h2 style="margin:0">{sanaUz(sana)}</h2></div>
        <button class="btn sm" onClick={() => yangi({ sana })}><Ic n="plus" s={14} />Kontent</button>
      </div>
      {!l.length && <div class="mut small" style="padding:8px 0">Bu kunga hech narsa yo‘q. Kontent rejalang yoki pastda vazifa yozing.</div>}
      {guruh.map(([t, a]) => (
        <div class="col" style="gap:2px;margin-top:8px">
          <div class="row tiny mut" style="gap:6px;text-transform:uppercase;letter-spacing:.05em;font-weight:600"><i class={'dt ' + t} />{TUR_NOM[t]} · {a.length}</div>
          {a.map((x) => (
            <div class={'kunli' + (x.done ? ' done' : '')}>
              {x.t === 'hayot' && x.kochir ? <button class={'chk' + (x.done ? ' on' : '')} disabled={band === x.id} onClick={() => bajar(x)} aria-label="Bajarildi">{x.done && <Ic n="check" s={13} w={2.6} />}</button> : <span class="kic"><Ic n={x.ic} s={15} /></span>}
              <div class="grow col" style="min-width:0;gap:3px">
                <a class="kunnom" href={x.h || '#'} target={x.tashqi ? '_blank' : undefined} rel="noopener">{x.nom}</a>
                <div class="row wrap" style="gap:4px">{x.vaqt && <span class="pill">{x.vaqt}</span>}{x.b ? <BrendPill id={x.b} /> : null}{x.t === 'kontent' && <TurPill id={x.raw?.video_turi} />}{x.t === 'kontent' && <UslubPill id={x.raw?.uslub} />}{x.t === 'kontent' && x.raw?.format && <span class="pill">{x.raw.format === 'uzun' ? '16:9' : '9:16'}</span>}{x.holat && <span class="pill">{x.holat}</span>}{x.raw?.loyiha_nom && <span class="pill vio">🎬 {x.raw.loyiha_nom.slice(0, 20)}</span>}</div>
                {x.raw?.izoh && x.t === 'kontent' && <span class="tiny mut ell2">{x.raw.izoh}</span>}
              </div>
              {x.t === 'kontent' && tayyorlanadi(x.raw) && <button class="btn sm clay" style="flex:none" onClick={() => chatdaTayyorla(x.raw)} title="Chatda ssenariy yoziladi; tasdiqlasangiz video tayyorlanadi"><Ic n="spark" s={13} />Tayyorlash</button>}
              {x.t === 'kontent' && x.raw?.media_url && !tayyorlanadi(x.raw) && x.raw.holat !== 'chiqdi' && <a class="btn sm" style="flex:none" href={x.h}><Ic n="send" s={13} />Joylash</a>}
              {x.t === 'agent' && x.h.startsWith('#/joyla') && x.holat !== 'Joylandi' && <a class="btn sm clay" style="flex:none" href={x.h}><Ic n="send" s={13} />Joylash</a>}
            </div>))}
        </div>))}
      {!ixcham && <form class="row" style="border-top:.5px solid var(--line);padding-top:8px;margin-top:10px" onSubmit={vazifa}><Ic n="plus" s={16} c="var(--mut)" /><input name="q" class="grow" style="border:0;outline:none;background:transparent;min-height:34px;font-size:14px;min-width:0" placeholder="Shu kunga vazifa: 15:00 montaj…" /></form>}
    </section>
  );
}

function Doska({ kon, br, yukla, yangi }) {
  if (!kon) return <Skel h={400} />;
  const kochir = async (x, holat) => { try { await api('kontentSaqla', { id: x.id, x: { holat } }); yukla(true); } catch (e) { xato(e); } };
  return (
    <div class="kanban">
      {KONTENT_HOLAT.map(([h, n]) => {
        const l = kon.items.filter((x) => x.holat === h && (!br || x.brend_id === br));
        return (
          <div class="kcol" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('id'); const x = kon.items.find((k) => k.id === id); if (x && x.holat !== h) kochir(x, h); }}>
            <div class="between"><span class="lab">{n}</span><span class="tiny mut">{l.length}</span></div>
            {l.map((x) => (
              <a class="kcard" href={'#/kontent/' + x.id} draggable onDragStart={(e) => e.dataTransfer.setData('id', x.id)} style="color:inherit;text-decoration:none">
                <b style="font-weight:500;line-height:1.35">{x.nom}</b>
                <div class="row wrap gap4">{x.sana ? <span class="pill clay">{sanaQ(x.sana)}{x.vaqt ? ' · ' + x.vaqt : ''}</span> : <span class="pill">Sanasiz</span>}{TUR_MAP[x.video_turi] ? <TurPill id={x.video_turi} /> : <span class="pill">{(TURLAR.find((t) => t[0] === x.turi) || [, x.turi])[1]}</span>}<UslubPill id={x.uslub} />{!br && <BrendPill id={x.brend_id} />}{x.loyiha_nom && <span class="pill vio">🎬 {x.loyiha_nom.slice(0, 18)}</span>}</div>
                <div class="row gap4 mut">{(x.platformalar || []).map((p) => <Ic n={(PLAT.find((z) => z[0] === p) || [, , 'globe'])[2]} s={13} />)}</div>
              </a>))}
            <button class="btn ghost sm" style="justify-content:flex-start;color:var(--mut)" onClick={() => yangi({ holat: h })}><Ic n="plus" s={14} />Qo‘shish</button>
          </div>
        );
      })}
    </div>
  );
}

// ======================= Kontent chiqishi (modal) =======================
export function KontentModal({ id, yangi, yop, ok }) {
  const [x, setX] = useState(id ? null : { nom: '', turi: 'video', holat: yangi?.holat || 'goya', sana: yangi?.sana || '', vaqt: '', platformalar: ['instagram'], studio_loyiha_id: null, brend_id: yangi?.brend_id ?? store.brend, caption: '', havola: '', media_url: '', izoh: '', format: null, video_turi: null, uslub: null });
  const [st, setSt] = useState(null);
  const brendlar = useStore().brendlar;
  const [joyla, setJoyla] = useState(false);
  const [band, setBand] = useState(false);
  useEffect(() => { if (id) api('kontentlar').then((r) => { const k = r.items.find((i) => i.id === id); if (!k) { toast('Topilmadi'); yop(); } else setX(k); }).catch(xato); api('studiya').then(setSt).catch(() => {}); }, [id]);
  if (!x) return <Modal title="Kontent" onClose={yop}><Skel h={200} /></Modal>;
  const f = (k, v) => setX({ ...x, [k]: v });
  const saqla = async (yopsin = true) => {
    if (!x.nom.trim()) return toast('Nomini yozing');
    setBand(true);
    try {
      const body = { nom: x.nom, turi: x.turi, holat: x.holat, sana: x.sana || null, vaqt: x.vaqt || null, platformalar: x.platformalar, studio_loyiha_id: x.studio_loyiha_id ? Number(x.studio_loyiha_id) : null, brend_id: x.brend_id || null, caption: x.caption, havola: x.havola, media_url: x.media_url, izoh: x.izoh, format: x.turi === 'video' ? x.format || null : null, video_turi: x.turi === 'video' ? x.video_turi || null : null, uslub: x.turi === 'video' ? x.uslub || null : null };
      const r = await api('kontentSaqla', { id: x.id || null, x: body });
      if (!x.id) setX({ ...x, id: r.id });
      toast('Saqlandi'); dispatchEvent(new Event('sos-yangila'));
      if (yopsin) (ok || yop)();
      return r.id;
    } catch (e) { xato(e); } finally { setBand(false); }
  };
  const loyiha = st?.loyihalar.find((l) => l.id === Number(x.studio_loyiha_id));
  // Video turi va format: tur bitta formatni qo'llasa — format o'zi qo'yiladi; format almashsa — platformalar ham mos
  const vt = TUR_MAP[x.video_turi] || null;
  const vu = USLUB_MAP[x.uslub] || null;
  const fQoll = (vt ? turFormatlar(vt) : ['shorts', 'uzun']).filter((k) => !vu || vu.formatlar.includes(k));
  const formatQoy = (fm, y = x) => {
    const eski = (y.platformalar || []).slice().sort().join(',');
    const plat = fm && ['', 'instagram', 'youtube', 'instagram,youtube'].includes(eski) ? FORMAT[fm].platformalar : y.platformalar;
    return { ...y, format: fm, platformalar: plat };
  };
  const turQoy = (id) => { const t = TUR_MAP[id]; let y = { ...x, video_turi: id || null }; if (t) { const fl = turFormatlar(t); if (fl.length === 1 || (x.format && !fl.includes(x.format))) y = formatQoy(fl[0], y); if (y.uslub && !USLUB_MAP[y.uslub].formatlar.some((k) => fl.includes(k))) y.uslub = null; } setX(y); };
  // Uslub faqat bitta formatni qo'llasa — format o'zi qo'yiladi
  const uslubQoy = (id) => { const u = USLUB_MAP[id]; let y = { ...x, uslub: id || null }; if (u && (u.formatlar.length === 1 || (x.format && !u.formatlar.includes(x.format)))) y = formatQoy(u.formatlar[0], y); setX(y); };
  const usMos = USLUBLAR.filter((u) => !vt || u.formatlar.some((k) => turFormatlar(vt).includes(k)));
  const tayyorlanadi = x.turi === 'video' && ['goya', 'ssenariy'].includes(x.holat);
  // Saqlab, chatga o'tadi (marshrut almashgani uchun oyna o'zi yopiladi)
  const tayyorla = async () => { const kid = await saqla(false); if (kid) chatdaTayyorla({ ...x, id: kid }); };
  const sahifaOch = async () => {
    let kid = x.id || (await saqla(false)); if (!kid) return;
    if (x.sahifa_id) return ot('sahifa/' + x.sahifa_id);
    const s = await api('sahifaSaqla', { x: { nom: '🎬 ' + x.nom, ikon: '🎬', kontent: { type: 'doc', content: [{ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'G‘oya' }] }, { type: 'paragraph' }, { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Hook (0–2 s)' }] }, { type: 'paragraph' }, { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Ssenariy' }] }, { type: 'paragraph' }, { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Caption va CTA' }] }, { type: 'paragraph' }] } } });
    await api('kontentSaqla', { id: kid, x: { sahifa_id: s.id } });
    sahifalarYukla(); ot('sahifa/' + s.id);
  };
  const montajOch = async () => {
    const kid = x.id || (await saqla(false)); if (!kid) return;
    ot('montaj?kontent=' + kid + '&nom=' + encodeURIComponent(x.nom || 'Montaj'));
  };
  return (
    <Modal title={x.id ? 'Kontent chiqishi' : 'Yangi kontent'} onClose={yop} lg foot={
      <div class="row" style="gap:6px;justify-content:flex-end;flex-wrap:nowrap">
        {x.id && <button class="ib" style="color:var(--bad);margin-right:auto" title="O‘chirish" aria-label="O‘chirish" onClick={async () => { if (!confirm('O‘chirilsinmi?')) return; await api('kontentOchir', { id: x.id }); dispatchEvent(new Event('sos-yangila')); (ok || yop)(); }}><Ic n="trash" s={17} /></button>}
        {tayyorlanadi && <button class="btn sm clay" disabled={band || !x.nom} onClick={tayyorla} title="Saqlaydi va chatda Opus’dan ssenariy variantlarini so‘raydi"><Ic n="spark" s={14} />Tayyorlash</button>}
        <button class="btn sm" onClick={() => setJoyla(true)} disabled={!x.nom}><Ic n="upload" s={14} />Joylash</button>
        <button class="btn sm pri" disabled={band} onClick={() => saqla(true)}>{band ? <span class="spin" /> : 'Saqlash'}</button>
      </div>}>
      <input class="inp" style="font-family:var(--serif);font-size:22px;border:0;padding:0;background:transparent;box-shadow:none" autoFocus={!x.id} placeholder="Nomi: masalan, «Bahonalar» 2-qism" value={x.nom} onInput={(e) => f('nom', e.target.value)} />
      {brendlar.length > 0 && <div class="field"><span>Loyiha</span><div class="chips"><button class={'chip' + (!x.brend_id ? ' on' : '')} onClick={() => f('brend_id', null)}>Loyihasiz</button>{brendlar.map((b) => <button class={'chip' + (x.brend_id === b.id ? ' on' : '')} onClick={() => f('brend_id', b.id)}><i class="bdot" style={`background:${rang(b.rang).fg}`} />{b.nom}</button>)}</div></div>}
        <div class="field"><span>Turi</span><div class="chips">{TURLAR.map(([v, n]) => <button class={'chip' + (x.turi === v ? ' on' : '')} onClick={() => f('turi', v)}>{n}</button>)}</div></div>
      {x.turi === 'video' && <div class="grid2" style="gap:12px">
        <label class="field"><span>Video turi</span>
          <select class="inp" value={x.video_turi || ''} onChange={(e) => turQoy(e.target.value)}>
            <option value="">— Opus tanlasin</option>
            {Object.entries(USTUNLAR).map(([k, n]) => { const l = VIDEO_TURLAR.filter((t) => t.ustun === k); return l.length ? <optgroup label={n}>{l.map((t) => <option value={t.id}>{t.emoji} {t.nom}</option>)}</optgroup> : null; })}
          </select>
          {vt && <span class="tiny mut">{vt.qisqa} · {turFormatlar(vt).map((k) => `${k === 'uzun' ? '16:9' : '9:16'} ${turUzunlik(vt, k)}`).join(' / ')}</span>}</label>
        <div class="field"><span>Format</span><div class="seg">{[[null, 'Avto'], ['shorts', 'Shorts 9:16'], ['uzun', 'Uzun 16:9']].filter(([v]) => !v || fQoll.includes(v)).map(([v, n]) => <button class={(x.format || null) === v ? 'on' : ''} onClick={() => setX(formatQoy(v))}>{n}</button>)}</div>
          <span class="tiny mut">{x.format === 'uzun' ? 'Faqat YouTube (oddiy video)' : x.format === 'shorts' ? 'YouTube Shorts + Instagram Reels' : 'Ssenariy bosqichida aniqlanadi'}</span></div>
        <label class="field" style="grid-column:1/-1"><span>Vizual uslub</span>
          <div class="row" style="gap:10px;align-items:flex-start">
            {vu && <img class="us-mini" style="width:36px;height:64px" src={uslubRasm(vu.id)} alt="" />}
            <div class="col grow" style="gap:4px;min-width:0">
              <select class="inp" value={x.uslub || ''} onChange={(e) => uslubQoy(e.target.value)}>
                <option value="">🎲 Aralash — Opus sahnaga mos tanlaydi</option>
                {usMos.map((u) => <option value={u.id}>{u.emoji} {u.nom}{u.formatlar.length === 1 ? ' · faqat Shorts' : ''}{vt && u.mos.includes(vt.id) ? ' · mos' : ''}</option>)}
              </select>
              {vu && <span class="tiny mut">{vu.qisqa}{vu.cheklov ? ` · ⚠️ ${vu.cheklov}` : ''}</span>}
            </div>
          </div></label>
      </div>}
      <div class="grid2" style="gap:12px">
        <label class="field"><span>Sana</span><input type="date" class="inp" value={x.sana || ''} onInput={(e) => f('sana', e.target.value)} /></label>
        <label class="field"><span>Vaqt</span><input type="time" class="inp" value={x.vaqt || ''} onInput={(e) => f('vaqt', e.target.value)} /></label>
      </div>
      <div class="field"><span>Holat</span><div class="chips">{KONTENT_HOLAT.map(([v, n]) => <button class={'chip' + (x.holat === v ? ' on' : '')} onClick={() => f('holat', v)}>{n}</button>)}</div></div>
        <div class="field"><span>Platformalar</span><div class="chips">{PLAT.map(([v, n, ic]) => { const on = (x.platformalar || []).includes(v); return <button class={'chip' + (on ? ' on' : '')} onClick={() => f('platformalar', on ? x.platformalar.filter((p) => p !== v) : [...(x.platformalar || []), v])}><Ic n={ic} s={13} /> {n}</button>; })}</div></div>
      {x.media_url && x.turi === 'video' && /\.(mp4|mov|webm)(\?|$)|\/api\/media\?/i.test(x.media_url) && <video src={x.media_url} controls playsInline preload="metadata" style="width:100%;max-height:46vh;border-radius:12px;background:#000" />}
      <label class="field"><span>Studiya loyihasi (video qayerda tayyorlanadi)</span>
        <select class="inp" value={x.studio_loyiha_id || ''} onChange={(e) => f('studio_loyiha_id', e.target.value || null)}><option value="">— Bog‘lanmagan</option>{(st?.loyihalar || []).map((l) => <option value={l.id}>#{l.id} · {l.nom}</option>)}</select></label>
      {loyiha && <div class="card p row gap12" style="background:var(--vioSoft);border:0"><Ic n="film" c="var(--vio)" /><div class="grow col"><b style="font-weight:600">{loyiha.nom}</b><span class="small mut">{loyiha.foiz}% tayyor{loyiha.tekshiruvda ? ` · ${loyiha.tekshiruvda} ta bosqich ko‘rib chiqishni kutyapti` : ''}</span></div><a class="btn sm" href={loyiha.havola} target="_blank" rel="noopener">Studiyada ochish <Ic n="up" s={14} /></a></div>}
      <div class="row wrap">
        <button class="btn sm" onClick={sahifaOch}><Ic n="page" s={15} />{x.sahifa_id ? 'Ssenariy sahifasi' : 'Ssenariy sahifasi yaratish'}</button>
        <button class="btn sm" onClick={montajOch}><Ic n="cut" s={15} />Montajda ochish</button>
        {x.havola && <a class="btn sm" href={x.havola} target="_blank" rel="noopener"><Ic n="link" s={15} />Post havolasi</a>}
      </div>
      <label class="field"><span>Caption (Instagram)</span><textarea class="inp" rows={4} value={x.caption || ''} onInput={(e) => f('caption', e.target.value)} placeholder="Hook, matn, CTA, heshteglar…" /></label>
      <div class="grid2" style="gap:12px">
        <label class="field"><span>Media URL (tayyor video yoki rasm)</span><input class="inp" value={x.media_url || ''} onInput={(e) => f('media_url', e.target.value)} placeholder="https://…" /></label>
        <label class="field"><span>Post havolasi (chiqqandan keyin)</span><input class="inp" value={x.havola || ''} onInput={(e) => f('havola', e.target.value)} placeholder="https://instagram.com/…" /></label>
      </div>
      <label class="field"><span>Izoh</span><textarea class="inp" rows={2} value={x.izoh || ''} onInput={(e) => f('izoh', e.target.value)} /></label>
      {joyla && <Joylash k={x} yop={() => setJoyla(false)} ok={() => { setJoyla(false); dispatchEvent(new Event('sos-yangila')); (ok || yop)(); }} saqla={() => saqla(false)} />}
    </Modal>
  );
}

// Zernio orqali joylash — faqat egasining aniq tasdig'i bilan
// Arxiv proksi havolasi (Telegram, ≤3.5 MB bo‘laklar) Zernio uchun yaroqsiz — faylni bo‘laklab yig‘ib,
// tanlangan loyihaning Zernio xotirasiga qayta yuklaymiz va yangi havolani qaytaramiz.
async function qaytaJoyla(url, brend, nom) {
  const qism = []; let bosh = 0, turi = '';
  for (let i = 0; i < 40; i++) {
    const r = await fetch(url, { headers: { Range: `bytes=${bosh}-` } });
    if (!r.ok) throw new Error('Arxivdagi fayl ochilmadi (' + r.status + ')');
    turi = turi || r.headers.get('Content-Type') || 'video/mp4';
    qism.push(await r.arrayBuffer());
    const m = (r.headers.get('Content-Range') || '').match(/bytes (\d+)-(\d+)\/(\d+)/);
    if (r.status === 200 || !m) break;
    bosh = Number(m[2]) + 1; if (bosh >= Number(m[3])) break;
  }
  const blob = new Blob(qism, { type: turi });
  const p = await api('zernioPresign', { nom: (nom || 'media').replace(/[^\w\-]+/g, '_').slice(0, 40) + (turi.includes('video') ? '.mp4' : '.jpg'), turi, hajm: blob.size, brend_id: brend, istalgan: true });
  const u = await fetch(p.uploadUrl, { method: 'PUT', headers: { 'Content-Type': turi }, body: blob });
  if (!u.ok) throw new Error('Zernio’ga yuklash xatosi ' + u.status);
  return p.publicUrl;
}

// Montajdan chiqqan fayl (blob) — tanlangan loyihaning Zernio xotirasiga yuklanadi
async function blobniJoyla(blob, brend, nom) {
  const turi = blob.type || 'video/mp4';
  const p = await api('zernioPresign', { nom: (nom || 'montaj').replace(/[^\w\-]+/g, '_').slice(0, 40) + (turi.includes('webm') ? '.webm' : '.mp4'), turi, hajm: blob.size, brend_id: brend, istalgan: true });
  const u = await fetch(p.uploadUrl, { method: 'PUT', headers: { 'Content-Type': turi }, body: blob });
  if (!u.ok) throw new Error('Zernio’ga yuklash xatosi ' + u.status);
  return p.publicUrl;
}

export function Joylash({ k, yop, ok, saqla }) {
  const [akk, setAkk] = useState(null);
  const [tan, setTan] = useState([]);
  const [matn, setMatn] = useState(k.caption || '');
  // Standart — «Hozir»: egasi tasdiqlasa darhol chiqadi (yakuniy «Tasdiqlaysizmi?» qadami bor)
  const [rejim, setRejim] = useState(k.rejim || 'hozir');
  const [vaqt, setVaqt] = useState(k.sana ? `${k.sana}T${k.vaqt || '19:00'}` : '');
  const [media, setMedia] = useState(k.media_url || '');
  const [sarlavha, setSarlavha] = useState(k.sarlavha || k.nom || '');
  const [bosqich, setB] = useState(0);
  const [xat, setXat] = useState(null);
  const barchaB = useStore().brendlar;
  const ulangan = barchaB.filter((b) => b.ulangan);
  // Qaysi loyihaning Zernio akkauntidan joylanadi: kontentning loyihasi, bo‘lmasa — yagona ulangan loyiha, bo‘lmasa egasi tanlaydi
  const [brend, setBrend] = useState(k.brend_id || (ulangan.length === 1 ? ulangan[0].id : null));
  // Loyiha almashsa — boshqa loyihalarning havolalari olib tashlanadi, tanlanganniki qo'shiladi
  useEffect(() => {
    setMatn((m0) => {
      let m = String(m0 || '');
      for (const b of barchaB) { const f = b.havolalar && b.havolalar.ig; if (f) m = m.split(f).join(''); }
      m = m.replace(/\n{3,}/g, '\n\n').trim();
      const f = (barchaB.find((b) => b.id === brend) || {}).havolalar?.ig;
      if (!f) return m;
      // Havola oxirgi heshteg qatorlaridan oldin turadi (bot ham shunday qo‘yardi)
      const q = m.split('\n'); let i = q.length;
      while (i > 0 && /^\s*(#\S+\s*)+$/.test(q[i - 1])) i--;
      return [q.slice(0, i).join('\n').trim(), f, q.slice(i).join('\n').trim()].filter(Boolean).join('\n\n').slice(0, 2200);
    });
  }, [brend, barchaB.length]);
  useEffect(() => {
    setAkk(null); setTan([]); setXat(null);
    if (!brend) return;
    api('zernioAkkauntlar', { brend_id: brend }).then((r) => { setAkk(r.items); setTan(r.items.filter((a) => (k.platformalar || ['instagram']).includes(a.platforma)).map((a) => a.id)); }).catch((e) => setXat(e.message));
  }, [brend]);
  const ytTan = (akk || []).some((a) => a.platforma === 'youtube' && tan.includes(a.id));
  const yubor = async () => {
    setB(2);
    try {
      const kid = k.id || (await saqla(brend)); if (!kid) return setB(1);
      const mUrl = k.blob ? await blobniJoyla(k.blob, brend, k.nom) : media && /\/api\/media\?/.test(media) ? await qaytaJoyla(media, brend, k.nom) : media;
      const tana = { tasdiq: true, brend_id: brend, kontent_id: kid, matn, sarlavha: ytTan ? sarlavha : null, media: mUrl ? [{ url: mUrl, tur: k.turi === 'video' ? 'video' : 'image' }] : [], akkauntlar: akk.filter((a) => tan.includes(a.id)).map((a) => ({ id: a.id, platforma: a.platforma })), vaqt: rejim === 'vaqt' ? vaqt.replace('T', 'T') + ':00' : null, qoralama: rejim === 'qoralama', eski_qoralama: rejim !== 'qoralama' ? k.qoralama_id || null : null };
      // Takror to'sig'i: shu fayl yoki o'xshash sarlavha yaqinda chiqqan bo'lsa — qayta tasdiq
      let r;
      try { r = await api('joylash', tana); }
      catch (e) { if (!/^Takror:/.test(e?.message || '') || !confirm(e.message + '\n\nBaribir joylansinmi?')) throw e; r = await api('joylash', { ...tana, majburiy: true }); }
      toast(rejim === 'qoralama' ? 'Zernio’da qoralama yaratildi' : rejim === 'vaqt' ? 'Rejalashtirildi' : 'Joylandi: ' + (r.holat || ''));
      ok(brend, { ...r, rejim });
    } catch (e) { if (!/^Takror:/.test(e?.message || '')) xato(e); setB(1); }
  };
  return (
    <Modal title="Joylash (Zernio)" onClose={yop} foot={bosqich === 1 ? (
      <div class="col gap8"><div class="card p small" style="background:var(--claySoft);color:var(--clayD);border:0">{(ulangan.find((b) => b.id === brend) || {}).nom ? `«${ulangan.find((b) => b.id === brend).nom}» · ${akk.filter((a) => tan.includes(a.id)).map((a) => a.nom).join(', ')}. ` : ''}{rejim === 'hozir' ? 'Post HOZIR tanlangan akkauntlarga chiqadi.' : rejim === 'vaqt' ? `Post ${vaqt.replace('T', ' ')} da chiqishga rejalashtiriladi.` : 'Zernio’da qoralama bo‘ladi — hech qayerga chiqmaydi.'} Tasdiqlaysizmi?</div>
        <div class="row" style="justify-content:flex-end"><button class="btn" onClick={() => setB(0)}>Orqaga</button><button class="btn clay" onClick={yubor}>Ha, {rejim === 'qoralama' ? 'qoralama qil' : 'joylash'}</button></div></div>
    ) : bosqich === 2 ? <div class="row"><span class="spin" /> Yuborilmoqda…</div> : (
      <div class="row" style="justify-content:flex-end"><button class="btn pri" disabled={!akk || !tan.length || (rejim !== 'qoralama' && !media && !k.blob)} onClick={() => setB(1)}>Davom etish</button></div>
    )}>
      {ulangan.length > 0 && <div class="field"><span>Loyiha (qaysi Zernio akkauntidan)</span><div class="chips">{ulangan.map((b) => <button class={'chip' + (brend === b.id ? ' on' : '')} disabled={bosqich > 0} onClick={() => setBrend(b.id)}><i class="bdot" style={`background:${rang(b.rang).fg}`} />{b.nom}</button>)}</div></div>}
      {!ulangan.length ? <div class="empty">Hech bir loyihaga Zernio ulanmagan.<div style="margin-top:8px"><a class="btn sm" href="#/sozlamalar" onClick={yop}>Loyiha qo‘shish</a></div></div> : !brend ? <div class="empty">Qaysi loyihadan joylashni tanlang.</div> : xat ? <div class="empty">{xat}<div style="margin-top:8px"><a class="btn sm" href="#/sozlamalar" onClick={yop}>Loyihalarni tekshirish</a></div></div> : !akk ? <Skel h={80} /> : <>
        {k.qoralama_id && <div class="card p small" style="background:var(--claySoft);color:var(--clayD);border:0">📝 Bu video Zernio’da qoralama bo‘lib turibdi — hali chiqmagan. «Hozir» bilan joylasangiz, eski qoralama o‘chiriladi.</div>}
        {k.format === 'uzun' && <div class="card p small" style="background:var(--claySoft);color:var(--clayD);border:0">🎬 Uzun video (16:9) — faqat YouTube’ga. Instagram Reels uchun alohida Shorts kerak.</div>}
        <div class="field"><span>Akkauntlar</span><div class="chips">{akk.map((a) => { const on = tan.includes(a.id); return <button class={'chip' + (on ? ' on' : '')} onClick={() => setTan(on ? tan.filter((i) => i !== a.id) : [...tan, a.id])}><Ic n={a.platforma === 'youtube' ? 'yt' : a.platforma === 'instagram' ? 'insta' : a.platforma === 'telegram' ? 'tgram' : 'globe'} s={13} /> {a.nom}</button>; })}</div></div>
{ytTan && <label class="field"><span>YouTube sarlavhasi</span><input class="inp" maxLength={100} value={sarlavha} onInput={(e) => setSarlavha(e.target.value)} placeholder="Video sarlavhasi (≤100 belgi)" /></label>}
{k.blob ? <div class="card p small row" style="gap:8px"><Ic n="film" s={16} />Montajdan tayyor fayl ({Math.round(k.blob.size / 104857.6) / 10} MB) — tanlangan loyihaning Zernio’siga yuklanadi.</div> : <label class="field"><span>Media URL {k.turi === 'video' ? '(video, mp4)' : '(rasm)'}</span><input class="inp" value={media} onInput={(e) => setMedia(e.target.value)} placeholder="https://… (Montaj’dan eksport qilsangiz o‘zi qo‘yiladi)" /></label>}
        <label class="field"><span>Matn</span><textarea class="inp" rows={5} value={matn} onInput={(e) => setMatn(e.target.value)} /></label>
        <div class="field"><span>Qachon</span><div class="seg">{[['qoralama', 'Qoralama'], ['vaqt', 'Rejalashtirish'], ['hozir', 'Hozir']].map(([v, n]) => <button class={rejim === v ? 'on' : ''} onClick={() => setRejim(v)}>{n}</button>)}</div></div>
        {rejim === 'vaqt' && <input type="datetime-local" class="inp" value={vaqt} onInput={(e) => setVaqt(e.target.value)} />}
      </>}
    </Modal>
  );
}

// Agent natijasini (video, rasm) joylash: botdagi «📤 Joylash» va «Ko‘rib chiqish» shu yerga olib keladi.
// Egasi loyiha (Zernio akkaunti), akkauntlar, matn va vaqtni o‘zi tanlaydi.
export function JoylaVazifa({ id }) {
  const [v, setV] = useState(null);
  useEffect(() => { api('vazifaOl', { id }).then((r) => { setV(r); if (r.arxivlash_kerak) api('vazifaArxivla', { id }).catch(() => {}); }).catch((e) => { xato(e); ot('studiya'); }); }, [id]);
  if (!v) return <div class="page"><Skel h={140} /></div>;
  const n = v.natija || {};
  if (v.holat === 'joylandi') return <div class="page"><div class="empty">#{v.id} allaqachon joylangan.<div style="margin-top:8px"><a class="btn sm" href="#/chat">Chatga</a></div></div></div>;
  const media = n.toliq_url || n.media_url || (n.media_urls || [])[0] || '';
  const k = { id: null, nom: String(v.buyruq || '').split('\n')[0].replace(/^Studiya OS chatidan( [A-Z]+( NAMUNA)?)?:\s*/, '').slice(0, 120) || `Agent #${v.id}`, turi: n.media_tur === 'rasm' ? 'rasm' : 'video', media_url: media, caption: n.caption || n.matn || '', brend_id: v.brend_id || null, format: v.format || null, sarlavha: v.sarlavha || null, qoralama_id: n.joylash?.holat === 'qoralama' ? n.joylash.post_id || null : null, platformalar: v.format === 'uzun' ? ['youtube'] : v.format === 'shorts' ? ['youtube', 'instagram'] : ['instagram'] };
  return <div class="page">
    {v.media_eskirgan && <div class="card p small" style="background:var(--claySoft);color:var(--clayD);border:0;margin-bottom:8px">Video havolasi eskirgan (Zernio vaqtinchalik havolasi). Chatda agentdan videoni qayta yuklashni so‘rang yoki faylni o‘zingiz yuklang.</div>}
    <div class="small mut" style="margin-bottom:8px">#{v.id} · agent natijasi{(n.media_urls || []).length > 1 ? ` · ${n.media_urls.length} ta rasmdan birinchisi joylanadi` : ''}</div>
    <Joylash k={k} yop={() => (history.length > 1 ? history.back() : ot('chat'))}
      ok={async (brend, r) => { try { await api('vazifaJoylandi', { id: v.id, brend_id: brend || null, post_id: r?.id || null, holat: r?.rejim === 'qoralama' ? 'qoralama' : r?.rejim === 'vaqt' ? 'rejalashtirildi' : 'joylandi' }); } catch {} toast(r?.rejim === 'qoralama' ? 'Qoralama — hali chiqmadi' : 'Tayyor'); ot('chat'); }}
      saqla={async (br) => { try { const r = await api('kontentSaqla', { x: { nom: k.nom, turi: k.turi === 'rasm' ? 'rasm' : 'video', holat: 'tayyor', platformalar: k.platformalar, format: k.format, media_url: media || null, brend_id: br || v.brend_id || null } }); return r.id; } catch (e) { xato(e); return null; } }} />
  </div>;
}
