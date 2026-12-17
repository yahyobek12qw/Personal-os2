// Video turi tanlagichi: loyiha → tur (yoki «Opus tanlasin») → vizual uslub (namuna rasmlari bilan) → format, mavzu, izoh → Opus ssenariy variantlari.
// Chat bosh sahifasi, chat tepasi, Loyihalar markazi va loyiha sahifasidan ochiladi. Buyurtma Gemini'siz, to'g'ridan-to'g'ri.
import { useState } from 'preact/hooks';
import { chatApi, xato, toast, rang, ot } from './lib.js';
import { Ic, Modal, useStore } from './ui.jsx';
import { VIDEO_TURLAR, TUR_MAP, USTUNLAR, turFormatlar, turUzunlik } from '../../lib/turlar.ts';
import { USLUBLAR_2D as USLUBLAR, USLUB_MAP, uslubRasm } from '../../lib/uslublar.ts';

const FNOM = { shorts: 'Shorts 9:16', uzun: 'Uzun 16:9' };

// Loyihada yoqilgan turlar (bo'sh — hammasi)
export const loyihaTurlari = (b) => (b && Array.isArray(b.turlar) && b.turlar.length ? VIDEO_TURLAR.filter((t) => b.turlar.includes(t.id)) : VIDEO_TURLAR);

// Loyihada yoqilgan uslublar (bo'sh — hammasi)
export const loyihaUslublari = (b) => (b && Array.isArray(b.uslublar) && b.uslublar.length ? USLUBLAR.filter((u) => b.uslublar.includes(u.id)) : USLUBLAR);

// Uslub kartalari (rasm bilan): tanlash yoki faqat ko'rish. on — tanlangan id (null — Opus tanlasin), mos — tavsiya etilgan idlar
export function UslubQator({ list, on, tanla, mos = [], avto = true }) {
  return (
    <div class="us-row">
      {avto && <button class={'us-k us-avto' + (on === null ? ' on' : '')} onClick={() => tanla(null)}><span class="us-im us-aral">{list.slice(0, 4).map((u) => <img src={uslubRasm(u.id)} alt="" loading="lazy" />)}<i>🎲</i></span><span class="us-n">Aralash — sahnaga mos</span></button>}
      {list.map((u) => <button class={'us-k' + (on === u.id ? ' on' : '')} onClick={() => tanla(u.id)} title={u.qisqa}>
        <img class="us-im" src={uslubRasm(u.id)} alt="" loading="lazy" />
        {mos.includes(u.id) && <i class="us-mos">mos</i>}
        <span class="us-n">{u.emoji} {u.nom}</span>
      </button>)}
    </div>
  );
}

export function TurTanlov({ brend: brend0, tur: tur0 = undefined, uslub: uslub0 = null, suhbat = null, kontent = null, mavzu: mavzu0 = '', yop, ok }) {
  const st = useStore();
  const [brend, setBrend] = useState(brend0 || (st.brendlar.length === 1 ? st.brendlar[0].id : null));
  const b = st.brendlar.find((x) => x.id === brend) || null;
  const [hammasi, setHammasi] = useState(false);
  // tur: undefined — hali tanlanmagan; null — «Opus tanlasin»; id — aniq tur
  const [tur, setTur] = useState(tur0);
  const t = tur ? TUR_MAP[tur] : null;
  const [fmt, setFmt] = useState(null);
  const [uslub, setUslub] = useState(uslub0 === 'real' ? null : uslub0);
  // Vizual: null — hali tanlanmagan (majburiy savol), 'real' yoki '2d'. Uslub kartasidan ochilsa — 2D
  const [vizual, setVizual] = useState(uslub0 === 'real' ? 'real' : uslub0 ? '2d' : null);
  const [mavzu, setMavzu] = useState(mavzu0);
  const [izoh, setIzoh] = useState('');
  const [soni, setSoni] = useState(2);
  const [band, setBand] = useState(false);
  const yoqilgan = loyihaTurlari(b);
  const korinadi = hammasi ? VIDEO_TURLAR : yoqilgan;
  const guruhlar = Object.entries(USTUNLAR).map(([k, n]) => [n, korinadi.filter((x) => x.ustun === k)]).filter(([, l]) => l.length);
  const flT = t ? turFormatlar(t) : ['shorts', 'uzun'];
  // Uslublar: loyihada yoqilganlar, tur formatini qo'llaydiganlari; turga moslari oldinda
  const usYoq = loyihaUslublari(b).filter((u) => u.formatlar.some((k) => flT.includes(k)));
  const mos = t ? usYoq.filter((u) => u.mos.includes(t.id)).map((u) => u.id) : [];
  const usList = [...usYoq.filter((u) => mos.includes(u.id)), ...usYoq.filter((u) => !mos.includes(u.id))];
  const us = vizual === '2d' && uslub && USLUB_MAP[uslub] && usYoq.some((u) => u.id === uslub) ? USLUB_MAP[uslub] : null;
  const fl = us ? flT.filter((k) => us.formatlar.includes(k)) : flT;
  const f = fmt && fl.includes(fmt) ? fmt : fl.length === 1 ? fl[0] : null;
  const yubor = async () => {
    if (!brend) return toast('Loyihani tanlang');
    if (!vizual) return toast('Avval tanlang: Real media yoki 2D');
    setBand(true);
    try {
      const r = await chatApi('zanjir', { amal: 'ssenariy', id: suhbat, brend_id: brend, tur: tur || null, vizual, uslub: vizual === 'real' ? 'real' : us ? us.id : 'aralash', format: f, mavzu: mavzu.trim() || null, izoh: izoh.trim(), soni, kontent_id: kontent });
      toast('Opus ssenariy variantlarini tayyorlayapti');
      ok ? ok(r) : ot('chat/' + r.id);
    } catch (e) { xato(e); }
    setBand(false);
  };
  return (
    <Modal title={tur === undefined ? 'Qanday video?' : t ? `${t.emoji} ${t.nom}` : '🎲 Opus tanlasin'} onClose={yop} lg foot={tur !== undefined ? (
      <div class="between wrap" style="gap:8px">
        <button class="btn ghost sm" onClick={() => setTur(undefined)}><Ic n="back" s={14} />Boshqa tur</button>
        <button class="btn clay" disabled={band || !brend || !vizual} onClick={yubor}>{band ? <span class="spin" /> : <Ic n="spark" s={15} />}Opus’dan {soni} ta ssenariy</button>
      </div>) : null}>
      {st.brendlar.length > 1 && <div class="field"><span>Loyiha</span><div class="chips">{st.brendlar.map((x) => <button class={'chip' + (brend === x.id ? ' on' : '')} onClick={() => setBrend(x.id)}><i class="bdot" style={`background:${rang(x.rang).fg}`} />{x.nom}</button>)}</div></div>}
      {tur === undefined ? <>
        <button class="tt-k tt-avto" onClick={() => setTur(null)}><span class="tt-e">🎲</span><span class="col grow" style="min-width:0"><b>Opus tanlasin</b><span class="tiny mut">Har variant boshqa turda — loyiha natijasi va trendga qarab. Solishtirib tanlaysiz.</span></span><Ic n="chev" s={15} /></button>
        {guruhlar.map(([n, l]) => <div class="col" style="gap:6px">
          <div class="lab">{n}</div>
          <div class="tt-grid">{l.map((x) => <button class="tt-k" onClick={() => setTur(x.id)}>
            <span class="tt-e">{x.emoji}</span>
            <span class="col grow" style="min-width:0;gap:1px"><b class="ell">{x.nom}</b><span class="tiny mut ell2">{x.qisqa}</span><span class="tiny mut">{turFormatlar(x).map((k) => `${k === 'uzun' ? '16:9' : '9:16'} · ${turUzunlik(x, k)}`).join(' / ')}</span></span>
          </button>)}</div>
        </div>)}
        {yoqilgan.length < VIDEO_TURLAR.length && <button class="btn sm ghost" style="align-self:flex-start" onClick={() => setHammasi(!hammasi)}>{hammasi ? 'Faqat loyihada yoqilganlar' : `Hamma turlar (${VIDEO_TURLAR.length})`}</button>}
      </> : <>
        {t ? <div class="zj-k">
          <span class="small">{t.qisqa}</span>
          <span class="tiny"><span class="mut">Tuzilma:</span> {t.formula}</span>
          <span class="tiny"><span class="mut">Hook:</span> {t.hook}</span>
          <span class="tiny"><span class="mut">Nima beradi:</span> {t.maqsad}</span>
          {t.ogoh && <span class="tiny mut">⚠️ {t.ogoh}</span>}
        </div> : <div class="small mut">Opus {soni} ta variantni {soni} xil turda yozadi{b && b.turlar?.length ? ` (loyihada yoqilgan ${b.turlar.length} ta turdan)` : ''}. Kartalarda turi ko‘rinadi.</div>}
        <div class="field"><span>Vizual — real yoki 2D?</span>
          <div class="seg">{[['real', '📷 Real media'], ['2d', '🎨 2D']].map(([v, n]) => <button class={vizual === v ? 'on' : ''} onClick={() => setVizual(v)}>{n}</button>)}</div>
          {!vizual && <span class="tiny mut">Tanlang: real — haqiqiy surat va video (loyiha brendbuki uslubida); 2D — multfilm, stickman, Blender va boshqa chizma uslublar.</span>}
          {vizual === 'real' && <span class="tiny mut">Haqiqiy surat va video (stok, arxiv, film kadri) + loyiha belgilari, sarlavha va subtitr. Chizilgan qahramon yo‘q.</span>}
        </div>
        {vizual === '2d' && <div class="field"><span>2D uslub</span>
          <UslubQator list={usList} on={us ? us.id : null} tanla={setUslub} mos={mos} />
          <span class="tiny mut">{us ? <>{us.qisqa}. {us.formatlar.length === 1 ? 'Faqat Shorts 9:16.' : 'Shorts va uzun.'}{us.cheklov ? ` ⚠️ ${us.cheklov}.` : ''}</> : `Standart: bitta videoda 3–5 uslub — Opus har sahnaga mazmuniga mos uslub tanlaydi (joy → xarita, raqam → infografika, hook → kinetik…) va oxirgi videolar kombinatsiyasini takrorlamaydi${b && b.uslublar?.length ? ` (loyihada yoqilgan ${b.uslublar.length} tadan)` : ''}. Butun video bitta uslubda bo‘lsin desangiz — uslubni tanlang${mos.length ? '; «mos» — shu turga tavsiya' : ''}.`}</span>
        </div>}
        <div class="field"><span>Format</span>{fl.length > 1 ? <div class="seg">{[[null, 'Opus tanlasin'], ...fl.map((k) => [k, FNOM[k]])].map(([v, n]) => <button class={f === v ? 'on' : ''} onClick={() => setFmt(v)}>{n}</button>)}</div> : <span class="small">{FNOM[fl[0]]} · {t ? turUzunlik(t, fl[0]) : ''}{fl[0] === 'uzun' ? ' · faqat YouTube' : ' · YouTube Shorts + Instagram'}</span>}</div>
        <label class="field"><span>Mavzu (ixtiyoriy — bo‘sh bo‘lsa Opus trenddan taklif qiladi)</span><input class="inp" value={mavzu} onInput={(e) => setMavzu(e.target.value)} placeholder={t ? `Masalan: ${t.misol}` : 'Masalan: oy oxiri hisob-kitobi'} /></label>
        <label class="field"><span>Istaklaringiz (ixtiyoriy)</span><textarea class="inp" rows={2} value={izoh} onInput={(e) => setIzoh(e.target.value)} placeholder="«oxiri kutilmagan bo‘lsin», «ovoz xotirjam erkak»…" /></label>
        <div class="field"><span>Variantlar</span><div class="seg">{[2, 3].map((n) => <button class={soni === n ? 'on' : ''} onClick={() => setSoni(n)}>{n} ta</button>)}</div></div>
        {b && <div class="tiny mut">Rejim: {b.rejim === 'toliq' ? 'To‘liq avtonom — variantni avtopilot tanlaydi, video tayyor bo‘lgach o‘zi joylanadi.' : b.rejim === 'avtonom' ? 'Avtonom — tanlaganingizdan keyin video o‘zi yasaladi, oxirida joylashni tasdiqlaysiz.' : 'Nazorat — tanlov → 2 ta kadr namunasi → video → joylash.'}</div>}
      </>}
    </Modal>
  );
}
