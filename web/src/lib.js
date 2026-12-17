// Umumiy yordamchilar: API, sana, format, toast, holat (store).

export const tg = typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData ? window.Telegram.WebApp : null;

const LS = {
  g: (k, d = null) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  s: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
};
export { LS };

export const token = () => LS.g('sos-token', '');
export const setToken = (t) => LS.s('sos-token', t);

let kirishKerak = () => {};
export const onKirish = (f) => { kirishKerak = f; };

async function so(url, action, body) {
  const h = { 'Content-Type': 'application/json' };
  const t = token();
  if (t) h.Authorization = 'Bearer ' + t;
  if (tg && tg.initData) h['X-Init-Data'] = tg.initData;
  const r = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ action }, body || {})) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && j.kirish) { kirishKerak(); throw new Error('Kirish kerak'); }
  if (!r.ok) throw new Error(j.error || 'Xatolik');
  return j;
}
export const api = (a, b) => so('/api/os', a, b);
export const chatApi = (a, b) => so('/api/chat', a, b);

// Oqimli chat: SSE hodisalarini onE ga uzatadi; JSON javob qaytsa (Claude agent) — o'shani qaytaradi
export async function chatOqim(action, body, onE, signal) {
  const h = { 'Content-Type': 'application/json' };
  const t = token(); if (t) h.Authorization = 'Bearer ' + t;
  if (tg && tg.initData) h['X-Init-Data'] = tg.initData;
  const r = await fetch('/api/chat', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ action }, body || {})), signal });
  const ct = r.headers.get('content-type') || '';
  if (!ct.includes('event-stream')) {
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && j.kirish) { kirishKerak(); throw new Error('Kirish kerak'); }
    if (!r.ok) throw new Error(j.error || 'Xatolik');
    return j;
  }
  const rd = r.body.getReader(); const dec = new TextDecoder(); let buf = ''; let oxirgi = null;
  for (;;) {
    const { value, done } = await rd.read();
    if (done) break;
    buf += dec.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const blok = buf.slice(0, i); buf = buf.slice(i + 2);
      const d = blok.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      if (!d) continue;
      try { const e = JSON.parse(d); onE(e); if (e.t === 'tugadi') oxirgi = e; if (e.t === 'xato') throw new Error(e.xato); } catch (er) { if (er.message && !(er instanceof SyntaxError)) throw er; }
    }
  }
  return oxirgi;
}

// ---------- toast ----------
export function toast(m) {
  let w = document.getElementById('toasts');
  if (!w) { w = document.createElement('div'); w.id = 'toasts'; document.body.appendChild(w); }
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; w.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2800);
}
export const xato = (e) => toast(e && e.message ? e.message : String(e));

// ---------- sana ----------
export const OYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
export const OYLAR2 = OYLAR.map((x) => x[0].toUpperCase() + x.slice(1));
export const HAFTA = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
export const HQ = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
export const bugun = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
export const hozirVaqt = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(11, 16);
export const kunQosh = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const sanaUz = (s) => { const d = new Date(s + 'T00:00:00Z'); return HAFTA[d.getUTCDay()] + ', ' + d.getUTCDate() + '-' + OYLAR[d.getUTCMonth()]; };
export const sanaQ = (s) => {
  if (!s) return '';
  const b = bugun();
  if (s === b) return 'Bugun'; if (s === kunQosh(b, 1)) return 'Ertaga'; if (s === kunQosh(b, -1)) return 'Kecha';
  const d = new Date(s + 'T00:00:00Z');
  return d.getUTCDate() + '-' + OYLAR[d.getUTCMonth()];
};
export const nisbiy = (iso) => {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'hozir'; if (s < 3600) return Math.floor(s / 60) + ' daq oldin'; if (s < 86400) return Math.floor(s / 3600) + ' soat oldin';
  if (s < 7 * 86400) return Math.floor(s / 86400) + ' kun oldin';
  const d = new Date(new Date(iso).getTime() + 5 * 3600e3).toISOString().slice(0, 10);
  return sanaQ(d);
};
export const salom = () => { const h = new Date(Date.now() + 5 * 3600e3).getUTCHours(); return h < 5 ? 'Xayrli tun' : h < 11 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'; };
export const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ /g, ' ');
export const mb = (b) => (b ? (b / 1048576).toFixed(b > 10485760 ? 0 : 1) + ' MB' : '');
export const vaqtF = (s) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0') + '.' + String(Math.floor((s % 1) * 10)); };

export const b64 = (blob) => new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });

// Rasmni siqish (yuklashdan oldin)
export async function siq(file, max = 1800) {
  if (!file.type.startsWith('image/') || /gif|svg/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob((x) => r(x || file), 'image/jpeg', 0.86));
    return new File([b], (file.name || 'rasm').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch { return file; }
}

// ---------- mavzu ----------
export const mavzu = () => LS.g('sos-mavzu') || (tg && tg.colorScheme) || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
export function mavzuQoy(m) {
  if (m) LS.s('sos-mavzu', m);
  const t = mavzu();
  document.documentElement.dataset.theme = t;
  try { tg && tg.setHeaderColor(t === 'dark' ? '#1F1E1D' : '#FAF9F5'); tg && tg.setBackgroundColor(t === 'dark' ? '#1F1E1D' : '#FAF9F5'); } catch {}
}

// ---------- to'liq ekran ----------
// Telegram ichida: Bot API 8.0+ requestFullscreen (telefon, planshet, kompyuter). Brauzerda: standart Fullscreen API.
// Tanlov eslab qolinadi ('sos-toliq'): Telegram'da keyingi ochilishda o'zi to'liq ekranga o'tadi.
const DE = () => document.documentElement;
const tgToliq = () => Boolean(tg && tg.isVersionAtLeast && tg.isVersionAtLeast('8.0') && tg.requestFullscreen);
const brToliq = () => Boolean(!tg && (DE().requestFullscreen || DE().webkitRequestFullscreen) && (document.fullscreenEnabled || document.webkitFullscreenEnabled));
let toliqRad = false; // qurilma qo'llamaydi (UNSUPPORTED)
let toliqQolda = false; // foydalanuvchi tugmani bosdi (xabar ko'rsatish uchun)
const toliqKuz = new Set();
export const toliqMumkin = () => !toliqRad && (tgToliq() || brToliq());
export const toliqmi = () => (tg ? Boolean(tg.isFullscreen) : Boolean(document.fullscreenElement || document.webkitFullscreenElement));
export const toliqKuzat = (f) => { toliqKuz.add(f); return () => toliqKuz.delete(f); };
function toliqYangila() { DE().classList.toggle('toliq', toliqmi()); toliqKuz.forEach((f) => f()); }
export function toliqQoy(yoq, eslab = true) {
  if (eslab) { LS.s('sos-toliq', yoq ? '1' : '0'); toliqQolda = true; }
  if (yoq === toliqmi()) return;
  try {
    if (tgToliq()) yoq ? tg.requestFullscreen() : tg.exitFullscreen();
    else if (brToliq()) {
      const r = yoq ? (DE().requestFullscreen ? DE().requestFullscreen() : DE().webkitRequestFullscreen()) : (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
      if (r && r.catch) r.catch(() => toast('To‘liq ekranga o‘tib bo‘lmadi'));
    }
  } catch {}
}
export function toliqBoshla() {
  if (tg) {
    DE().classList.add('tg');
    try {
      tg.onEvent('fullscreenChanged', toliqYangila);
      tg.onEvent('fullscreenFailed', (e) => {
        if (e && e.error === 'UNSUPPORTED') { toliqRad = true; if (toliqQolda) toast('Bu qurilmadagi Telegram to‘liq ekranni qo‘llamaydi'); }
        toliqYangila();
      });
    } catch {}
    if (tgToliq() && LS.g('sos-toliq', '1') !== '0') toliqQoy(true, false);
  } else {
    document.addEventListener('fullscreenchange', toliqYangila);
    document.addEventListener('webkitfullscreenchange', toliqYangila);
  }
  toliqYangila();
}

// ---------- sohalar ranglari ----------
const RANG = { ish: ['#3D3D3A', '#ECEAE3', '#D8D5CC', '#3A3936'], oqish: ['#4A6636', '#E4EBDA', '#B9CDA6', '#2E3A26'], loy: ['#A84A26', '#F6E1D7', '#F0A58A', '#43281F'], pul: ['#74552A', '#F0E6D4', '#D8BD8D', '#3B3123'], sog: ['#9E3636', '#F5DDDD', '#EBA3A3', '#432626'], oila: ['#365F78', '#DCE7EF', '#9EC3DB', '#22313B'], riv: ['#574683', '#E6E2F2', '#BDB0E6', '#2F2A40'], qiz: ['#7D5F0E', '#F3EACC', '#E1C574', '#3D3420'], yashil: ['#2F6B5B', '#D9ECE6', '#8FD0BD', '#1F3631'], pushti: ['#8E3A68', '#F3DDEA', '#E3A2C6', '#3E2533'] };
export const RANGLAR = Object.keys(RANG);
export const rang = (r) => { const x = RANG[r] || RANG.ish; return document.documentElement.dataset.theme === 'dark' ? { fg: x[2], bg: x[3] } : { fg: x[0], bg: x[1] }; };

export const TUR = { vazifa: ['Vazifa', 'check'], voqea: ['Voqea', 'cal'], qayd: ['Qayd', 'pen'], goya: ['G‘oya', 'bulb'], havola: ['Havola', 'link'], xarajat: ['Xarajat', 'receipt'], daromad: ['Daromad', 'income'], odat: ['Odat', 'repeat'], loyiha: ['Loyiha', 'folder'], kurs: ['Kurs', 'cap'], dars: ['Dars', 'play'], kitob: ['Kitob', 'book'], qadam: ['Qadam', 'check'], qarz: ['Qarz', 'debt'], maqsad: ['Jamg‘arma', 'target'], tolov: ['Doimiy to‘lov', 'repeat'] };
export const turNom = (t) => (TUR[t] || [t])[0];
export const KAT = ['Maosh', 'Loyiha daromadi', 'Oziq-ovqat', 'Transport', 'Kommunal', 'Internet va servislar', "O'qish", 'Boshqa'];

export const KONTENT_HOLAT = [['goya', 'G‘oya'], ['ssenariy', 'Ssenariy'], ['ishlab_chiqarish', 'Ishlab chiqarish'], ['tayyor', 'Tayyor'], ['rejalashtirildi', 'Rejalashtirildi'], ['chiqdi', 'Chiqdi']];
export const kHolat = (h) => (KONTENT_HOLAT.find((x) => x[0] === h) || [h, h])[1];
export const STUDIYA_HOLAT = { kutmoqda: 'Kutmoqda', navbatda: 'Navbatda', ishlamoqda: 'Ishlamoqda', tekshiruvda: 'Ko‘rib chiqing', tasdiqlandi: 'Tasdiqlandi', qayta: 'Qayta', eskirgan: 'Eskirgan', xato: 'Xato' };

// ---------- oddiy global holat ----------
const kuz = new Set();
export const store = { sohalar: [], sahifalar: [], inbox: 0, tekshiruv: 0, brendlar: [], brend: Number(LS.g('sos-brend', '')) || null };
export function set(x) { Object.assign(store, x); kuz.forEach((f) => f()); }
export const subscribe = (f) => { kuz.add(f); return () => kuz.delete(f); };

export async function sohalarYukla() { const r = await api('sohalar'); set({ sohalar: r.sohalar }); return r; }
// Loyihalar (brendlar): har biri o'z Zernio akkaunti bilan. store.brend — tanlangan loyiha filtri (null = hammasi)
export async function brendlarYukla() {
  const r = await api('brendlar');
  const b = store.brend && r.items.some((x) => x.id === store.brend) ? store.brend : null;
  if (b !== store.brend) LS.s('sos-brend', null);
  set({ brendlar: r.items, brend: b, ochirSon: Number(r.ochirish) || 0 });
  return r;
}
export const brendQoy = (id) => { LS.s('sos-brend', id ? String(id) : null); set({ brend: id || null }); };
export const brendTop = (id) => store.brendlar.find((b) => b.id === id) || null;
export async function sahifalarYukla() { const r = await api('sahifalar'); set({ sahifalar: r.sahifalar }); return r; }

// ---------- marshrut ----------
export const yol = () => (location.hash.replace(/^#\/?/, '') || 'agent').split('?')[0];
export const ot = (h) => { if (location.hash !== '#/' + h) location.hash = '/' + h; };
