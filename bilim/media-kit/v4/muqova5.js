// MUQOVA v5 (egasi 2026-11-28: «Multik muqovasi andoza — qolganlarini qayta ishlash»). Bitta tizim: tepada kichik yorliq
// (mono, chiziqcha bilan), 2–3 qatorli sarlavha, BITTA urg'u so'z (*so'z*), ixtiyoriy chip; pastda katta obyekt (videoning o'z kadri).
// Har loyiha — o'z shrifti va rangi (muqova5.css): mk Multik · qg Qurilish · av Avtomobil · tx Texnika · en Ingliz tili.
//   node muqova5.js --loyiha qurilish-global --fon kadr.jpg --yorliq "UY TEKSHIRUVI · 03" \
//        --sarlavha "Tarnov suvi|*poydevorga*|oqyaptimi?" --chip "1 metr uzaytiring" --chiqish muqova_a.jpg [--fokus 0.5,0.6] [--zoom 1]
//   Fon o'rniga: --sahifa qg2.html --t 1.5 — ishlab turgan kit serveridan (8766) matnsiz kadr (#ov yashiriladi) o'zi olinadi.
//   --sarlavha: qatorlar «|» bilan; *so'z* — urg'u (Qurilish/Multik/Texnika — kursiv rang, Avtomobil — sariq blok).
//   Ingliz tili: --sarlavha "«Pull over»|_«shu yerda to‘xtang»_" — _..._ = o'zbekcha tarjima qatori.
// Kit papkasida (v4, node_modules o'rnatilgan) ishga tushiriladi. Chiqish 1080×1920 JPEG. Matn 3:4 to'r xavfsiz zonasida (y 330–1100).
const puppeteer = require('puppeteer-core'); const fs = require('fs'); const path = require('path');
const A = {}; const av = process.argv.slice(2); for (let i = 0; i < av.length; i += 2) A[av[i].replace(/^--/, '')] = av[i + 1];
const KOD = { multik: 'mk', 'qurilish-global': 'qg', 'qurilish-uz': 'qg', qurilish: 'qg', avtomobil: 'av', texnika: 'tx', 'ingliz-tili': 'en3' };
const k = KOD[A.loyiha] || 'mk';
if (!(A.fon || A.sahifa) || !A.sarlavha || !A.chiqish) { console.error('kerak: --loyiha (--fon | --sahifa --t) --sarlavha --chiqish'); process.exit(1); }
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const urg = (t) => esc(t).replace(/\*([^*]+)\*/g, k === 'av' ? '<b>$1</b>' : k === 'en3' ? '<span class="q">$1</span>' : '<i>$1</i>');
const qator = (l) => /^_.*_$/.test(l.trim()) ? `<i>${esc(l.trim().slice(1, -1))}</i>` : `<span>${urg(l)}</span>`;
const [fx, fy] = String(A.fokus || '0.5,0.55').split(',').map(Number); const zoom = Math.max(1, Number(A.zoom || 1));
let fon = A.fon ? path.resolve(A.fon) : path.resolve('_fon5.jpg');
const sahifa = () => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="muqova5.css"><style>.bg{background-image:url('file://${fon}');background-size:${(zoom * 100).toFixed(0)}% auto;background-position:${fx * 100}% ${fy * 100}%}</style></head>
<body><div class="c ${k}"><div class="bg"></div><div class="vg"></div><div class="sh"></div>${A.yorliq ? `<div class="k"><span></span>${esc(A.yorliq)}</div>` : ''}<div class="h">${A.sarlavha.split('|').map(qator).join('')}${A.chip ? `<div class="chip">${esc(A.chip)}</div>` : ''}</div></div></body></html>`;
const tmp = path.resolve('_muqova5.html');
(async () => {
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  if (!A.fon) { // matnsiz kadr: kit sahifasi, overlay yashirilgan
    const k3 = await b.newPage(); await k3.setViewport({ width: 1080, height: 1920 });
    await k3.goto(`http://127.0.0.1:8766/${A.sahifa}`, { waitUntil: 'load', timeout: 300000 }); await k3.waitForFunction('window.READY', { timeout: 600000 });
    await k3.addStyleTag({ content: '#ov{display:none!important}' }); await k3.evaluate((t) => window.setT(t), Number(A.t || 1));
    await k3.screenshot({ path: fon, type: 'jpeg', quality: 93, clip: { x: 0, y: 0, width: 1080, height: 1920 } }); await k3.close();
  }
  fs.writeFileSync(tmp, sahifa());
  const p = await b.newPage(); await p.setViewport({ width: 1080, height: 1920 });
  await p.goto('file://' + tmp, { waitUntil: 'networkidle0' }); await p.evaluate(() => document.fonts.ready);
  // sarlavha juda uzun bo'lsa — sig'guncha kichraytiramiz (3:4 to'r: matn 1100 px dan pastga tushmasin)
  await p.evaluate(() => { const h = document.querySelector('.h'); let fs = parseFloat(getComputedStyle(h).fontSize); for (let i = 0; i < 12 && (h.scrollWidth > h.clientWidth + 2 || h.getBoundingClientRect().bottom > 1100); i++) { fs *= 0.93; h.style.fontSize = fs + 'px'; } });
  await p.screenshot({ path: A.chiqish, type: 'jpeg', quality: 90 }); await b.close(); fs.unlinkSync(tmp);
  console.log('TAYYOR', A.chiqish);
})();
