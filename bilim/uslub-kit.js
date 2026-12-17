// uslub-kit.js — multijanr-short (2D canvas) dvigateli uchun vizual uslublar: qogoz, akvarel, komiks, siluet, piksel.
// O'rnatish: shu faylni loyihaga web/uslub.js qilib saqlang va web/index.html da genres.js DAN KEYIN, scene.js DAN OLDIN ulang:
//   <script src="core.js"></script><script src="genres.js"></script><script src="uslub.js"></script><script src="timeline.js"></script><script src="scene.js"></script>
// Shriftlar (komiks, piksel): npm i @fontsource/bangers @fontsource/press-start-2p  (bo'lmasa Fredoka/Nunito ishlatiladi).
// Uslublar: qogoz, akvarel, komiks, siluet, piksel; kontur asosidagi: bor (doska), eskiz (qalam), neon, chizma (blueprint), miniatyura (Sharq); kino: vhs, noir.
// scene.js da: useGenre('<janr>'); useUslub('<uslub>');  — keyin STYLE'ni odatdagidek o'zgartirsa bo'ladi.
// Qahramonlar (char) avtomatik uslubga moslanadi. Buyumlar/fon qismlari uchun: uq(() => { ...chizish... }) — uslub effekti bilan chizadi
// (qogoz: soya; siluet: qora). Siluetda osmon, oy, chiroq va yorug' eshikni uq() dan TASHQARIDA chizing. Piksel: PS2P shrifti keng — matn o'lchami ~0.55×.
// core.js o'zgartirilmaydi: kit char() va window.render ni o'raydi.
(function () {
  const KIT_FONTS = [];
  const font = (fam, pkg, w) => { try { const f = new FontFace(fam, `url(../node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2)`, { weight: String(w) });
    KIT_FONTS.push(f.load().then((ff) => { document.fonts.add(ff); return fam; }).catch(() => null)); } catch (e) {} };
  font('Bangers', 'bangers', 400); font('PS2P', 'press-start-2p', 400);
  const fontsDone = Promise.all(KIT_FONTS);
  const _ready = window.ready; window.ready = _ready.then((r) => fontsDone.then(() => r));
  const bor = (fam) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === fam && f.status === 'loaded');

  // SVG filtrlari (canvas ctx.filter = 'url(#…)')
  document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute"><defs>
<filter id="uk-akvarel" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".013" numOctaves="3" seed="7" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.1"/></filter>
<filter id="uk-siyoh"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5"/></filter>
</defs></svg>`);

  // Qog'oz/akvarel teksturasi (bir marta yasaladi)
  const tex = document.createElement('canvas'); tex.width = W; tex.height = H;
  (() => { const c = tex.getContext('2d'), s = document.createElement('canvas'); s.width = 270; s.height = 480; const sc = s.getContext('2d'), im = sc.createImageData(270, 480);
    for (let i = 0; i < im.data.length; i += 4) { const v = 222 + Math.random() * 33; im.data[i] = v; im.data[i + 1] = v * .985; im.data[i + 2] = v * .95; im.data[i + 3] = 255; }
    sc.putImageData(im, 0, 0); c.filter = 'blur(1.2px)'; c.drawImage(s, 0, 0, W, H); c.filter = 'none';
    const f = c.createImageData(W, H); const r = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < f.data.length; i += 4) { const p = i / 4, y = Math.floor(p / W); const v = 235 + r(p * .37) * 20 - (r(y * 1.3) > .985 ? 14 : 0); f.data[i] = f.data[i + 1] = f.data[i + 2] = v; f.data[i + 3] = 46; }
    const t2 = document.createElement('canvas'); t2.width = W; t2.height = H; t2.getContext('2d').putImageData(f, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(t2, 0, 0); })();

  // ---------- qatlam: alohida canvasda chizib, effekt bilan qo'yish ----------
  const pool = [];
  const tmp = () => { let c = pool.find((x) => !x.busy); if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; pool.push(c); } c.busy = true; return c; };
  function qatlam(fn, o = {}) {
    const dst = g, m = dst.getTransform(), c = tmp(), x = c.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.setTransform(m); g = x;
    try { fn(); } finally { g = dst; }
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (o.siluet) { x.globalCompositeOperation = 'source-in'; x.fillStyle = o.siluet; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0); if (o.filter) dst.filter = o.filter; if (o.alpha != null) dst.globalAlpha = o.alpha; dst.drawImage(c, 0, 0); dst.restore();
    c.busy = false;
  }
  window.qatlam = qatlam;


  // ---------- kontur (Sobel): kadr 540×960 da, har kanal bo'yicha — chiziqli uslublar uchun ----------
  const KW = W >> 1, KH = H >> 1;
  const kc = document.createElement('canvas'); kc.width = KW; kc.height = KH; const kx = kc.getContext('2d', { willReadFrequently: true });
  const oc = document.createElement('canvas'); oc.width = KW; oc.height = KH; const ox = oc.getContext('2d');
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function kontur(c, a = 0.06, b = 0.3) {
    kx.setTransform(1, 0, 0, 1, 0, 0); kx.clearRect(0, 0, KW, KH); kx.drawImage(c.canvas, 0, 0, KW, KH);
    const im = kx.getImageData(0, 0, KW, KH), d = im.data, n = KW * KH, E = new Float32Array(n), L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
    for (let y = 1; y < KH - 1; y++) for (let x = 1; x < KW - 1; x++) {
      const i = y * KW + x; let m = 0;
      for (let ch = 0; ch < 3; ch++) {
        const v = (o) => d[(i + o) * 4 + ch];
        const gx = -v(-KW - 1) - 2 * v(-1) - v(KW - 1) + v(-KW + 1) + 2 * v(1) + v(KW + 1);
        const gy = -v(-KW - 1) - 2 * v(-KW) - v(-KW + 1) + v(KW - 1) + 2 * v(KW) + v(KW + 1);
        const g2 = gx * gx + gy * gy; if (g2 > m) m = g2;
      }
      E[i] = ss(a, b, Math.sqrt(m) / 1020);
    }
    return { im, d, L, E, n };
  }
  function chiq(c, im, blur) { ox.putImageData(im, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; if (blur) c.filter = `blur(${blur}px)`; c.drawImage(oc, 0, 0, W, H); c.restore(); }
  const nusxa = (c) => { const t = tmp(), x = t.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.drawImage(c.canvas, 0, 0); return t; };
  // donador shovqin (noir, vhs, bor)
  const shov = document.createElement('canvas'); shov.width = 540; shov.height = 960;
  (() => { const x = shov.getContext('2d'), im = x.createImageData(540, 960); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); })();
  const donador = (c, a, mode = 'overlay') => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = mode; c.globalAlpha = a; const ox_ = -Math.random() * 270, oy_ = -Math.random() * 480; c.drawImage(shov, ox_, oy_, W * 1.5, H * 1.5); c.restore(); };
  // sharqona hoshiya (miniatyura)
  function hoshiya(c) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const G = '#c9a24a', G2 = '#8a6a22', K = '#1f3f8f', Q = '#7a1e1a', o = 18, w = 40;
    c.fillStyle = G; c.fillRect(0, 0, W, o + w); c.fillRect(0, H - o - w, W, o + w); c.fillRect(0, 0, o + w, H); c.fillRect(W - o - w, 0, o + w, H);
    c.fillStyle = Q; c.fillRect(0, 0, W, o); c.fillRect(0, H - o, W, o); c.fillRect(0, 0, o, H); c.fillRect(W - o, 0, o, H);
    c.lineWidth = 3; c.strokeStyle = G2; c.strokeRect(o + 4, o + 4, W - 2 * o - 8, H - 2 * o - 8); c.strokeRect(o + w - 4, o + w - 4, W - 2 * (o + w) + 8, H - 2 * (o + w) + 8);
    c.lineWidth = 10; c.strokeStyle = K; c.strokeRect(o + w + 5, o + w + 5, W - 2 * (o + w) - 10, H - 2 * (o + w) - 10);
    // gul naqsh: barg + nuqta
    const gul = (x, y, r) => { c.fillStyle = Q; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + Math.cos(k * Math.PI / 2) * r, y + Math.sin(k * Math.PI / 2) * r, r * 0.9, r * 0.45, k * Math.PI / 2, 0, Math.PI * 2); c.fill(); } c.fillStyle = K; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill(); };
    const m = o + w / 2;
    for (let x = m + 60; x < W - m - 30; x += 70) { gul(x, m, 9); gul(x, H - m, 9); }
    for (let y = m + 60; y < H - m - 30; y += 70) { gul(m, y, 9); gul(W - m, y, 9); }
    for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) { c.fillStyle = K; c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); gul(x, y, 12); }
    c.restore();
  }
  const QOGOZ_SOYA = 'drop-shadow(5px 9px 5px rgba(42,20,8,.42))';
  const SILUET = '#140d0a';
  const P = {
    qogoz: { style: { lw: 0, tint: null, sat: 1.05, contrast: 1, vig: .12, grain: 0, backBlur: 0, frontBlur: 3, rim: 'rgba(0,0,0,0)' }, char: { filter: QOGOZ_SOYA }, prop: { filter: QOGOZ_SOYA },
      post(c) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .32; c.drawImage(tex, 0, 0); c.restore(); } },
    akvarel: { style: { lw: 3.5, out: '#3a2a22', tint: 'rgba(255,220,180,.10)', sat: .95, contrast: .96, vig: .1, grain: 0, backBlur: 1.5, frontBlur: 3 }, char: null, prop: null,
      post(c) { const t = tmp(), x = t.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.drawImage(c.canvas, 0, 0);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.fillStyle = '#fbf4e6'; c.fillRect(0, 0, W, H);
        c.filter = 'url(#uk-akvarel)'; c.globalAlpha = .93; c.drawImage(t, 0, 0); c.filter = 'none';
        c.globalCompositeOperation = 'multiply'; c.globalAlpha = .22; c.filter = 'blur(7px)'; c.drawImage(t, 0, 0); c.filter = 'none';
        c.globalAlpha = .42; c.drawImage(tex, 0, 0); c.restore(); t.busy = false; } },
    komiks: { style: { lw: 9, out: '#111', tint: null, sat: 1.28, contrast: 1.12, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null, font: 'Bangers',
      post(c) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.lineWidth = 16; c.strokeStyle = '#111'; c.strokeRect(30, 30, W - 60, H - 60);
        c.fillStyle = '#fff'; c.fillRect(0, 0, W, 22); c.fillRect(0, H - 22, W, 22); c.fillRect(0, 0, 22, H); c.fillRect(W - 22, 0, 22, H); c.restore(); } },
    siluet: { style: { lw: 0, tint: null, sat: 1.1, contrast: 1.05, vig: .5, grain: .05, backBlur: 0, frontBlur: 0 }, char: { siluet: SILUET }, prop: { siluet: SILUET },
      post(c) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .35; c.drawImage(tex, 0, 0); c.restore(); } },
    piksel: { style: { lw: 5, tint: null, sat: 1.15, contrast: 1.05, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null, font: 'PS2P',
      post(c) { const pw = 135, ph = 240, s = tmp(), x = s.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true; x.clearRect(0, 0, W, H); x.drawImage(c.canvas, 0, 0, pw, ph);
        const im = x.getImageData(0, 0, pw, ph), d = im.data, q = (v) => Math.round(v / 255 * 5) * 51;
        for (let i = 0; i < d.length; i += 4) { d[i] = q(d[i]); d[i + 1] = q(d[i + 1]); d[i + 2] = q(d[i + 2]); } x.putImageData(im, 0, 0);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(s, 0, 0, pw, ph, 0, 0, W, H); c.restore(); s.busy = false; } },

    // ---- kontur asosidagi va kino uslublari (2026-11-21, 2-to'plam) ----
    bor: { style: { lw: 4, tint: null, sat: 1, contrast: 1, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const k = kontur(c, 0.05, 0.28), d = k.d;
        for (let i = 0; i < k.n; i++) { const j = i * 4, r = d[j], g = d[j + 1], b = d[j + 2], f = 0.2, e = k.E[i] * (0.65 + 0.35 * Math.random());
          let R = 30 + (r - 30) * f, G = 52 + (g - 52) * f, B = 42 + (b - 42) * f; R += (238 - R) * e; G += (240 - G) * e; B += (230 - B) * e; d[j] = R; d[j + 1] = G; d[j + 2] = B; }
        chiq(c, k.im, 0.7); donador(c, 0.16);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen';
        for (const [x, y, rr] of [[260, 520, 380], [820, 1350, 420], [540, 1720, 300]]) { const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
        c.globalCompositeOperation = 'source-over'; c.fillStyle = '#6b4626'; c.fillRect(0, 0, W, 26); c.fillRect(0, 0, 26, H); c.fillRect(W - 26, 0, 26, H); c.fillRect(0, H - 58, W, 58);
        c.fillStyle = '#4e321b'; c.fillRect(0, H - 58, W, 10); c.fillStyle = '#f2f0e8'; c.fillRect(760, H - 74, 90, 16); c.fillStyle = '#f4c7d2'; c.fillRect(870, H - 72, 60, 14); c.restore(); } },
    eskiz: { style: { lw: 3, tint: null, sat: 1, contrast: 1, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const k = kontur(c, 0.05, 0.3), d = k.d;
        for (let i = 0; i < k.n; i++) { const j = i * 4, x = i % KW, y = (i / KW) | 0, l = k.L[i];
          let R = 248 + (d[j] - 248) * 0.34, G = 244 + (d[j + 1] - 244) * 0.34, B = 236 + (d[j + 2] - 236) * 0.34;
          let t = 0; if (l < 0.5 && (x + y) % 6 === 0) t = 0.35; if (l < 0.3 && (x - y + 6000) % 6 === 0) t = Math.max(t, 0.45);
          const e = Math.max(k.E[i] * 0.88, t); R += (58 - R) * e; G += (56 - G) * e; B += (64 - B) * e; d[j] = R; d[j + 1] = G; d[j + 2] = B; }
        chiq(c, k.im, 0.5); c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.5; c.drawImage(tex, 0, 0); c.restore(); } },
    neon: { style: { lw: 4, tint: null, sat: 1.2, contrast: 1, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const k = kontur(c, 0.05, 0.26), d = k.d;
        for (let i = 0; i < k.n; i++) { const j = i * 4, r = d[j], g = d[j + 1], b = d[j + 2], m = Math.max(r, g, b, 1), mn = Math.min(r, g, b), e = k.E[i];
          let nr = r / m * 255, ng = g / m * 255, nb = b / m * 255; if (m - mn < 30) { nr = 120; ng = 230; nb = 255; }
          d[j] = 8 + r * 0.09 + nr * e * 1.1; d[j + 1] = 6 + g * 0.09 + ng * e * 1.1; d[j + 2] = 22 + b * 0.11 + nb * e * 1.1; }
        chiq(c, k.im); const t = nusxa(c);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.filter = 'blur(14px)'; c.globalAlpha = 0.9; c.drawImage(t, 0, 0); c.filter = 'blur(4px)'; c.globalAlpha = 0.7; c.drawImage(t, 0, 0); c.restore(); t.busy = false; } },
    chizma: { style: { lw: 3, tint: null, sat: 1, contrast: 1, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const k = kontur(c, 0.05, 0.3), d = k.d;
        for (let i = 0; i < k.n; i++) { const j = i * 4, e = k.E[i], f = (1 - k.L[i]) * 0.1;
          let R = 22 - 22 * f, G = 72 - 30 * f, B = 140 - 40 * f; R += (236 - R) * e; G += (244 - G) * e; B += (255 - B) * e; d[j] = R; d[j + 1] = G; d[j + 2] = B; }
        chiq(c, k.im, 0.4);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; c.beginPath();
        for (let x = 0; x <= W; x += 54) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y <= H; y += 54) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.beginPath(); for (let x = 0; x <= W; x += 270) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 0; y <= H; y += 270) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
        c.strokeStyle = 'rgba(236,244,255,.85)'; c.lineWidth = 5; c.strokeRect(36, 36, W - 72, H - 72); c.lineWidth = 2; c.strokeRect(50, 50, W - 100, H - 100);
        c.strokeRect(W - 400, H - 170, 350, 120); c.beginPath(); c.moveTo(W - 400, H - 110); c.lineTo(W - 50, H - 110); c.moveTo(W - 230, H - 170); c.lineTo(W - 230, H - 50); c.stroke(); c.restore(); } },
    miniatyura: { style: { lw: 3, out: '#3a2214', tint: null, sat: 1.3, contrast: 1.05, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const t = nusxa(c), x = t.getContext('2d');
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'blur(2.2px) saturate(1.35)'; c.drawImage(t, 0, 0); c.restore(); t.busy = false;
        const k = kontur(c, 0.07, 0.32), d = k.d, q = (v) => Math.round(v / 255 * 4) * 63.75;
        for (let i = 0; i < k.n; i++) { const j = i * 4, e = k.E[i] * 0.85; d[j] = q(d[j]) * (1 - e) + 58 * e; d[j + 1] = q(d[j + 1]) * (1 - e) + 34 * e; d[j + 2] = q(d[j + 2]) * (1 - e) + 20 * e; }
        chiq(c, k.im, 0.6); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.drawImage(tex, 0, 0);
        c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.35; c.fillStyle = '#e8c88a'; c.fillRect(0, 0, W, H); c.restore(); hoshiya(c); } },
    vhs: { style: { tint: null, sat: 0.9, contrast: 1.05, vig: 0.25, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const im = c.getImageData(0, 0, W, H), s0 = new Uint8ClampedArray(im.data), d = im.data, sh = 5;
        for (let y = 0; y < H; y++) { const band = Math.abs(y - ((this._t || 0) * 420 % (H + 400) - 200)) < 40 ? 14 : 0; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4;
          const xr = Math.min(W - 1, x + sh + band), xb = Math.max(0, x - sh + band); d[i] = s0[(y * W + xr) * 4]; d[i + 2] = s0[(y * W + xb) * 4 + 2] * 0.92 + 14; d[i + 1] = s0[i + 1] * 0.96 + 6; if (y % 4 < 1) { d[i] *= 0.86; d[i + 1] *= 0.86; d[i + 2] *= 0.86; } } }
        c.putImageData(im, 0, 0); const t = nusxa(c); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'blur(1.4px)'; c.drawImage(t, 0, 0); c.restore(); t.busy = false;
        donador(c, 0.12, 'screen');
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = 'bold 54px "VT323", "Courier New", monospace'; c.fillStyle = '#f4f4f4'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 0; c.shadowOffsetX = 4; c.shadowOffsetY = 4;
        c.fillText('▶ PLAY', 64, 120); c.fillText('SP', W - 160, 120); c.font = 'bold 50px "VT323", "Courier New", monospace'; c.fillText('23:40', 64, H - 190); c.fillText('NOV. 21 1996', 64, H - 130); c.restore(); } },
    noir: { style: { tint: null, sat: 1, contrast: 1, vig: 0, grain: 0, backBlur: 0, frontBlur: 0 }, char: null, prop: null,
      post(c) { const t = nusxa(c); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'grayscale(1) contrast(1.6) brightness(0.88)'; c.drawImage(t, 0, 0); c.filter = 'none';
        c.translate(W * 0.75, -200); c.rotate(0.42); c.fillStyle = 'rgba(0,0,0,.42)'; for (let k = 0; k < 14; k++) c.fillRect(-1400, k * 150, 2600, 70); c.restore(); t.busy = false;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const g2 = c.createRadialGradient(W / 2, H * 0.5, H * 0.2, W / 2, H * 0.5, H * 0.75); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.78)'); c.fillStyle = g2; c.fillRect(0, 0, W, H); c.restore(); donador(c, 0.2); } },
  };
  window.USLUB = null;
  window.useUslub = function (id) {
    const u = P[id]; if (!u) { console.error('useUslub: noma\'lum uslub ' + id); return; }
    window.USLUB = u; Object.assign(STYLE, u.style);
    if (u.font) fontsDone.then(() => { if (bor(u.font)) { STYLE.font = u.font; STYLE.cap = { ...STYLE.cap, font: u.font, size: u.font === 'PS2P' ? 44 : STYLE.cap.size, upper: true }; } });
  };
  window.uq = (fn) => { const U = window.USLUB; if (U && U.prop) qatlam(fn, U.prop); else fn(); };   // buyumlar uchun uslub effekti
  window.SILUET = SILUET;
  // char() ni o'rash: qahramonlar avtomatik uslubga moslanadi
  const _char = window.char;
  window.char = function (d, st) { const U = window.USLUB; if (U && U.char) qatlam(() => _char(d, st), U.char); else _char(d, st); };
  // render() ni o'rash: kadr ishlovidan (post) keyin yozuvlar (drawOverlay + subtitr) aniq chiziladi
  const _render = window.render;
  window.render = function (t) {
    const U = window.USLUB;
    if (!U) return _render(t);
    const ov = typeof drawOverlay === 'function' ? drawOverlay : null, capOn = STYLE.cap.on;
    window.drawOverlay = null; STYLE.cap.on = false;
    try { _render(t); } finally { window.drawOverlay = ov; STYLE.cap.on = capOn; }
    g = G0; g.setTransform(1, 0, 0, 1, 0, 0); U._t = t; U.post(G0);
    g = G0; g.setTransform(1, 0, 0, 1, 0, 0); if (U === P.piksel) g.imageSmoothingEnabled = false;
    if (ov) ov(t, camFor(t)); captions(t); g.imageSmoothingEnabled = true;
  };
})();
