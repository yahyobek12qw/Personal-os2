// motion-kit.mjs — Studiya OS «motion» dvigateli: HTML sahnalar → MP4 (kadr-kadr, Chrome + ffmpeg).
// v2 (2026-11-21, egasining 9 ta namuna videosi tahlilidan): mavzular (arxiv, neon, kolaj, editorial, kino) — fon teksturasi, shriftlar,
// ustqatlamlar (donador, vinyetka, chiroq, jalyuzi, nur); har sahnada kamera (push-in, drift); «kompozitsiya» — parallaks qatlamlar
// (rasm, matn, teg, muhr, raqam, chiziq/doira/strelka chiziladi); matn — 10 xil animatsiya, marker, chizish; kinetik subtitr; o'tishlar
// kesish/flash/zoom/doira/parda/glitch/whip/fade. Kadr 1,5–3 s (namunalarda o'rtacha 2,3 s).
// Uslublar (sahna turlari): kinetik · xarita · infografika · chat · taxta · demo · rasm (Blender/boshqa kadrni Ken Burns + belgilar bilan)
// · klip (boshqa dvigatel videosi: multijanr 2D, stickman, Blender animatik — kadr-kadr seek).
// Bitta videoda bir nechta uslub: har sahna o'z turi bilan, orasida o'tish (whip/fade), umumiy subtitr va ovoz.
//
// O'rnatish (loyiha papkasida, bir marta):
//   npm i playwright-core d3-geo topojson-client world-atlas @fontsource/montserrat @fontsource/inter @fontsource/playfair-display @fontsource/special-elite @fontsource/caveat @fontsource/cinzel @fontsource/im-fell-english @fontsource/anton @fontsource/archivo-black @fontsource/permanent-marker @fontsource/courier-prime @fontsource/bebas-neue @fontsource/oswald @fontsource/fraunces @fontsource/roboto-slab @fontsource/manrope @fontsource/nunito @fontsource/barlow-condensed
// Ishlatish:
//   node motion-kit.mjs video.json                 → video.mp4 (ovoz, musiqa, SFX bilan)
//   node motion-kit.mjs video.json --kadr 12.5     → kadr_12.5.jpg (bitta kadr — tez tekshirish)
//   node motion-kit.mjs video.json --varaq         → varaq.jpg (har sahnadan 3 kadr — QA)
// Chrome: CHROME=/usr/bin/google-chrome (standart). ffmpeg PATH'da bo'lishi kerak.
// Konfiguratsiya namunasi va har sahna turi maydonlari — bilim/uslublar.md «Motion» bo'limi.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const cfgPath = resolve(args[0] || 'video.json');
const DIR = dirname(cfgPath);
const C = JSON.parse(readFileSync(cfgPath, 'utf8'));
const req = createRequire(join(DIR, 'package.json'));
const W = C.format === 'uzun' ? 1920 : 1080, H = C.format === 'uzun' ? 1080 : 1920, FPS = C.fps || 30;
const ff = (p) => (p ? resolve(DIR, p) : null);

// ---------- xarita: SVG Node'da (d3-geo + Natural Earth) ----------
async function xaritaSvg(s) {
  const { geoOrthographic, geoPath, geoGraticule10, geoInterpolate, geoDistance } = await import(req.resolve('d3-geo'));
  const tj = await import(req.resolve('topojson-client')); const feature = tj.feature || tj.default.feature;
  const topo = JSON.parse(readFileSync(req.resolve('world-atlas/countries-50m.json'), 'utf8'));
  const dav = feature(topo, topo.objects.countries).features;
  const [lon, lat] = s.markaz || [66, 38];
  const R = s.radius || Math.round(W * 1.39), cx = W * (s.cx ?? 0.52), cy = H * (s.cy ?? 0.66);
  const ARX = s.palitra === 'arxiv'; const P = ARX ? { sea0: '#a7b4a0', sea1: '#8e9d8a', land: '#e3d0a0', ajrat: '#c79a4e', chegara: '#7a5a32', yol: '#8e1b1b', yolGlow: '#b8862b', shahar: '#2a1a0e', yozuv: '#2a1a0e', halo: '#efe3c6', grat: '#6b5a3a' } : { sea0: '#16324f', sea1: '#07131f', land: '#2b4436', ajrat: s.ajrat_rang || '#e9b949', chegara: '#0d1c14', yol: '#fff1c2', yolGlow: '#ffcf5a', shahar: '#3a2a08', yozuv: '#fff', halo: '#07131f', grat: '#5f86b3' };
  const { geoMercator } = await import(req.resolve('d3-geo'));
  const proj = s.projeksiya === 'mercator' ? geoMercator().rotate([-lon, 0, s.aylanish || 0]).center([0, lat]).scale(R).translate([cx, cy]) : geoOrthographic().rotate([-lon, -lat, s.aylanish || 0]).scale(R).translate([cx, cy]).clipAngle(90);
  const path = geoPath(proj);
  const ajrat = new Set((s.ajrat || []).map(String)), qoshni = new Set((s.qoshni || []).map(String));
  let g = (s.projeksiya === 'mercator' ? `<rect x="-${W}" y="-${H}" width="${W * 3}" height="${H * 3}" fill="url(#okean)"/>` : `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#okean)"/>`) + `<path d="${path(geoGraticule10())}" fill="none" stroke="${P.grat}" stroke-opacity="${ARX ? .35 : .16}" stroke-width="${ARX ? 1.6 : 1.2}"${ARX ? ' stroke-dasharray="6 6"' : ''}/>`;
  for (const f of dav) { const a = ajrat.has(f.id), q = qoshni.has(f.id); const d = path(f); if (!d) continue;
    g += `<path d="${d}" fill="${a ? P.ajrat : q && !ARX ? '#3c5a46' : P.land}" stroke="${a ? (ARX ? '#8e1b1b' : '#fff3c4') : P.chegara}" stroke-width="${a ? 3.5 : ARX ? 1.4 : 1}"${a ? ' class="ajrat"' : ''}${ARX ? ' stroke-opacity=".7"' : ''}/>`; }
  // yo'l: shaharlar orasida katta aylana bo'yicha zich nuqtalar, har shaharning yo'ldagi masofasi
  const yol = s.yol || []; const pts = []; const cum = []; let L = 0, prev = null;
  for (let i = 0; i < yol.length; i++) {
    if (i > 0) { const ip = geoInterpolate(yol[i - 1].slice(0, 2), yol[i].slice(0, 2)); for (let k = 1; k <= 40; k++) { const p = proj(ip(k / 40)); if (prev) L += Math.hypot(p[0] - prev[0], p[1] - prev[1]); pts.push(p); prev = p; } }
    else { prev = proj(yol[0].slice(0, 2)); pts.push(prev); }
    cum.push(L);
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  g += `<path d="${d}" fill="none" stroke="${ARX ? P.yol : '#f3d27a'}" stroke-opacity="${ARX ? .35 : .3}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>`;
  if (!ARX) g += `<path class="yol" d="${d}" fill="none" stroke="${P.yolGlow}" stroke-width="24" stroke-linecap="round" filter="url(#gl2)" opacity=".75" stroke-dasharray="${L} ${L}"/>`;
  g += `<path class="yol" d="${d}" fill="none" stroke="${P.yol}" stroke-width="${ARX ? 8 : 7}" stroke-linecap="round"${ARX ? '' : ' filter="url(#gl)"'} stroke-dasharray="${L} ${L}"/>`;
  if (s.projeksiya !== 'mercator') g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#nur)" pointer-events="none"/>`;
  const sh = yol.map((c, i) => { const [x, y] = proj(c.slice(0, 2)); return { x, y, nom: c[2] || '', i, l: cum[i], asosiy: !!c[3], yon: c[4], ko: geoDistance(c.slice(0, 2), [lon, lat]) < Math.PI / 2 }; });
  for (const c of sh) { if (!c.ko || !c.nom) continue; const right = c.yon ? c.yon !== 'chap' : c.x < W * 0.62;
    g += `<g class="sh" data-l="${c.l}"><circle cx="${c.x}" cy="${c.y}" r="${c.asosiy ? 14 : 10}" fill="${ARX ? (c.asosiy ? '#8e1b1b' : P.shahar) : c.asosiy ? '#fff' : '#ffe39a'}" stroke="${ARX ? P.halo : '#3a2a08'}" stroke-width="3"/>`;
    g += `<text x="${c.x + (right ? 24 : -24)}" y="${c.y + 14}" text-anchor="${right ? 'start' : 'end'}" font-family="${ARX ? 'Cinzel' : 'Montserrat'}" font-weight="${c.asosiy ? 900 : 700}" font-size="${c.asosiy ? 52 : 38}" fill="${P.yozuv}" stroke="${P.halo}" stroke-width="${ARX ? 7 : 9}" paint-order="stroke"${ARX ? ' letter-spacing="2"' : ''}>${c.nom}</text>`;
    if (c.asosiy) g += `<circle class="puls" cx="${c.x}" cy="${c.y}" r="30" fill="none" stroke="${ARX ? '#8e1b1b' : '#fff'}" stroke-width="4"/>`;
    g += `</g>`; }
  const fo = sh.find((c) => c.asosiy) || { x: cx, y: cy };
  const defs = `<defs><radialGradient id="okean" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${P.sea0}"/><stop offset="1" stop-color="${P.sea1}"/></radialGradient>
<radialGradient id="nur" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
<filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="gl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter></defs>`;
  return { svg: `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}<g class="z">${g}</g></svg>`, L, fx: fo.x, fy: fo.y };
}

// ---------- subtitr: ovoz.vaqt.json satrlari → 1–3 so'zli bo'laklar, so'zlar vaqti harf soniga mutanosib ----------
function subtitrlar() {
  if (!C.vaqt || C.subtitr === false) return [];
  const v = JSON.parse(readFileSync(ff(C.vaqt), 'utf8')); const out = [];
  for (const x of v) {
    const sozlar = x.matn.split(/\s+/).filter(Boolean); const og = (w) => (/\d/.test(w) ? w.replace(/\D/g, '').length * 5 : w.length) + 1; // raqamlar uzunroq aytiladi
    const jami = sozlar.reduce((a, s) => a + og(s), 0); let t = x.bosh; const d = x.oxir - x.bosh;
    const sv = sozlar.map((s) => { const b = t; t += d * og(s) / jami; return { s, b, o: t }; });
    let chunk = [];
    const push = () => { if (chunk.length) out.push({ b: chunk[0].b, o: chunk[chunk.length - 1].o, w: chunk }); chunk = []; };
    for (const w of sv) { chunk.push(w); if (chunk.length >= 3 || /[,.?!:;—]$/.test(w.s)) push(); }
    push();
  }
  for (let i = 0; i < out.length - 1; i++) out[i].o = Math.min(out[i + 1].b, out[i].o + 0.25);
  return out;
}

// ---------- sahifa (runtime) ----------
const shrift = (fam, pkg, ws) => ws.map((w) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2)}@font-face{font-family:'${fam}';font-weight:${w};src:url(node_modules/@fontsource/${pkg}/files/${pkg}-latin-ext-${w}-normal.woff2);unicode-range:U+0100-02AF,U+1E00-1EFF}`).join('');
const shriftK = (fam, pkg, ws) => ws.map((w) => `@font-face{font-family:'${fam}';font-style:italic;font-weight:${w};src:url(node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-italic.woff2)}@font-face{font-family:'${fam}';font-style:italic;font-weight:${w};src:url(node_modules/@fontsource/${pkg}/files/${pkg}-latin-ext-${w}-italic.woff2);unicode-range:U+0100-02AF,U+1E00-1EFF}`).join(''); // v3: kursiv
const CSS = shriftK('Playfair', 'playfair-display', [400, 700]) + shriftK('Fraunces', 'fraunces', [600, 700]) + shriftK('IM Fell', 'im-fell-english', [400]) + shrift('Montserrat', 'montserrat', [500, 700, 800, 900]) + shrift('Inter', 'inter', [400, 500, 600, 700]) + shrift('Playfair', 'playfair-display', [400, 700, 900]) + shrift('Elite', 'special-elite', [400]) + shrift('Caveat', 'caveat', [400, 700]) + shrift('Cinzel', 'cinzel', [500, 700, 900]) + shrift('IM Fell', 'im-fell-english', [400]) + shrift('Anton', 'anton', [400]) + shrift('Archivo Black', 'archivo-black', [400]) + shrift('Permanent Marker', 'permanent-marker', [400]) + shrift('Courier Prime', 'courier-prime', [400, 700]) + shrift('Bebas Neue', 'bebas-neue', [400]) + shrift('Oswald', 'oswald', [500, 700]) + shrift('Special Elite', 'special-elite', [400]) + shrift('Inter', 'inter', [800, 900]) + shrift('Fraunces', 'fraunces', [700, 900]) + shrift('Roboto Slab', 'roboto-slab', [500, 700, 800, 900]) + shrift('Manrope', 'manrope', [500, 700, 800]) + shrift('Nunito', 'nunito', [600, 800, 900]) + shrift('Barlow Condensed', 'barlow-condensed', [600, 700, 800, 900]) + `
*{box-sizing:border-box;margin:0;padding:0}html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000}body{font-family:Inter,sans-serif;-webkit-font-smoothing:antialiased}
.sahna{position:absolute;inset:0;overflow:hidden;visibility:hidden}
.kq{position:absolute;left:70px;right:70px;font-family:Montserrat;font-weight:900;letter-spacing:-2px;line-height:1;white-space:nowrap;transform-origin:left center}
.kq.outline{color:transparent;-webkit-text-stroke:5px var(--ink)}.kq.oddiy{color:var(--ink)}.kq.kichik{color:var(--ink);font-weight:700;letter-spacing:0}
.kq.blok span{background:var(--ink);color:var(--bg);padding:4px 24px;border-radius:14px;box-shadow:14px 14px 0 var(--ak);display:inline-block}
.kq.sariq{color:var(--ak);-webkit-text-stroke:14px var(--ink);paint-order:stroke fill}
.kq.chizilgan{color:var(--ink);text-decoration:line-through;text-decoration-thickness:14px;text-decoration-color:var(--ak)}
.ust{position:absolute;left:70px;right:70px;top:${C.format === 'uzun' ? 60 : 120}px;color:#fff}
.ust .k{font:700 30px Montserrat;letter-spacing:5px;text-transform:uppercase;color:var(--ak)}
.ust h1{font:900 ${C.format === 'uzun' ? 76 : 92}px/1.02 Montserrat;margin-top:14px;text-shadow:0 4px 18px #000a}
.ust .s{font:500 36px/1.35 Inter;color:#d5dde8;margin-top:14px;text-shadow:0 2px 10px #000}
.rasm{position:absolute;inset:-4%;width:108%;height:108%;object-fit:cover;transform-origin:center}
.bel{position:absolute;font:800 46px Montserrat;color:#fff;background:#000a;border:2px solid #fff6;padding:10px 22px;border-radius:14px;white-space:nowrap}
.bel small{display:block;font:500 26px Inter;color:#cfd8e3}
.hisob{position:absolute;left:0;right:0;text-align:center;color:#fff;font:900 170px/1 Montserrat;text-shadow:0 8px 40px #000c;font-variant-numeric:tabular-nums}
.hisob small{display:block;font:700 44px Montserrat;letter-spacing:4px;text-transform:uppercase;color:var(--ak);margin-top:10px}
.kart{position:absolute;left:70px;right:70px;background:#151a24;border:2px solid #2a3344;border-radius:28px;padding:30px 36px;color:#fff}
.kart .n{font:700 34px Montserrat;color:#9fb0c6}.kart .q{display:flex;gap:18px;align-items:baseline;margin-top:14px;font:900 96px Montserrat;font-variant-numeric:tabular-nums}
.kart .q span small{font:700 40px Montserrat;color:#7f8ca0;margin-left:4px}
.farq{position:absolute;left:50%;font:900 120px Montserrat;color:#111;background:var(--ak);padding:12px 40px;border-radius:24px;transform-origin:center;white-space:nowrap;box-shadow:0 0 80px var(--ak)}
.farq small{display:block;font:700 32px Inter;text-align:center}
.ustq{position:absolute;left:70px;right:70px;display:grid;grid-template-columns:110px 1fr;gap:24px;align-items:center;color:#fff}
.ustq .p{justify-self:center;border-radius:50%}.ustq .lb{display:flex;justify-content:space-between;font:700 36px Montserrat;margin-bottom:10px}.ustq .lb span{font:600 34px Inter;color:#c7d2e0;font-variant-numeric:tabular-nums}
.ustq .bar{height:34px;border-radius:17px;background:#1b2130;overflow:hidden}.ustq .bar i{display:block;height:100%;border-radius:17px}
.taxta{position:absolute;left:0;top:0;transform-origin:0 0;background:#a8743f;background-image:radial-gradient(#0000 0 1px,#5a3a1a33 1.5px),radial-gradient(#fff2 1px,#0000 1.5px);background-size:7px 7px,11px 11px}
.tx{position:absolute;box-shadow:8px 12px 20px #0008;transform-origin:center}
.tx.eslatma{background:#f7f1e3;padding:26px 30px;font:400 40px/1.35 Elite;color:#2a2118}.tx.eslatma.sariq{background:#fff59d}
.tx.foto{background:#fbfaf6;padding:22px 22px 86px}.tx.foto img,.tx.foto .bo{width:100%;height:100%;object-fit:cover;display:block;background:#2e3640}.tx.foto b{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:700 44px Caveat;color:#333}
.tx.gazeta{background:#efe6cf;padding:30px;color:#222}.tx.gazeta h3{font:900 64px/1.05 Playfair}.tx.gazeta p{font:400 30px/1.4 Playfair;margin-top:14px;color:#444}
.tx.muhr{box-shadow:none;border:8px solid #c62828;color:#c62828;font:900 92px Montserrat;padding:6px 30px;border-radius:14px;letter-spacing:8px;background:none}
.tx.qolyozma{box-shadow:none;font:700 64px Caveat;color:#fff;text-shadow:0 3px 8px #000}
.pin{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8a80,#b71c1c);box-shadow:3px 5px 6px #0008;z-index:3}
.tvin{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,#0000 45%,#000b);pointer-events:none}
.chat{position:absolute;inset:0;background:#0e1621;color:#fff}.chat .hd{position:absolute;top:0;left:0;right:0;height:250px;background:#17212b;display:flex;align-items:flex-end;gap:26px;padding:0 40px 34px}
.chat .av{width:110px;height:110px;border-radius:50%;background:linear-gradient(135deg,#f6a35b,#e2574c);display:flex;align-items:center;justify-content:center;font:800 50px Montserrat}.chat .nm{font:700 46px Inter}.chat .st{font:400 32px Inter;color:#6ab3f3;margin-top:6px}
.chat .ls{position:absolute;top:250px;bottom:190px;left:0;right:0;padding:40px 36px;display:flex;flex-direction:column;justify-content:flex-end;gap:22px;overflow:hidden}
.chat .m{max-width:780px;padding:24px 32px 20px;border-radius:34px;font:400 46px/1.3 Inter;transform-origin:bottom left}.chat .m.l{align-self:flex-start;background:#182533;border-bottom-left-radius:10px}.chat .m.r{align-self:flex-end;background:#2b5278;border-bottom-right-radius:10px;transform-origin:bottom right}
.chat .m .v{display:block;text-align:right;font-size:27px;color:#ffffff80;margin-top:6px}.chat .typ{align-self:flex-start;background:#182533;padding:26px 34px;border-radius:34px;display:flex;gap:12px}.chat .typ i{width:18px;height:18px;border-radius:50%;background:#8aa4bd}
.chat .in{position:absolute;bottom:0;left:0;right:0;height:190px;background:#17212b;display:flex;align-items:center;padding:0 36px}.chat .in div{flex:1;height:96px;border-radius:48px;background:#242f3d;font:400 40px Inter;color:#7f91a4;display:flex;align-items:center;padding:0 40px}
.ph{position:absolute;border-radius:96px;background:#111;padding:22px;box-shadow:0 60px 120px #0008, inset 0 0 0 3px #333}.ph img{width:100%;height:100%;border-radius:76px;object-fit:cover;object-position:top}
.lupa{position:absolute;border-radius:50%;border:10px solid #fff;overflow:hidden;box-shadow:0 30px 60px #0006;background:#fff}.lupa img{position:absolute}
.tap{position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:6px solid #fff;background:#fff6}
#sub{position:absolute;left:50px;right:50px;top:${Math.round(H * (C.format === 'uzun' ? 0.8 : 0.7))}px;text-align:center;font:900 ${C.format === 'uzun' ? 64 : 76}px/1.12 Montserrat;color:#fff;text-transform:uppercase;letter-spacing:-1px;-webkit-text-stroke:3px #000;paint-order:stroke fill;text-shadow:0 6px 0 #000,0 0 30px #000c;z-index:20}
#sub b{color:var(--ak);display:inline-block}
.imzo{position:absolute;left:56px;top:${Math.round(H * 0.075)}px;font-size:30px;font-weight:800;letter-spacing:4px;color:#fff;opacity:.72;text-shadow:0 2px 10px #000c;z-index:21;pointer-events:none}
#sub.kin{-webkit-text-stroke:0;text-shadow:none;text-transform:none;font:inherit}#sub .bl{position:relative!important;left:0!important;width:100%!important}
.kam{position:absolute;inset:0;transform-origin:50% 50%;overflow:hidden}
.ust-q{position:absolute;inset:0;pointer-events:none;z-index:15}
.fx-donador{mix-blend-mode:overlay;background-size:540px 960px;opacity:0}
.fx-vinyetka{background:radial-gradient(130% 95% at 50% 46%,#0000 50%,#000b);opacity:0}
.fx-chiroq{mix-blend-mode:multiply;background:radial-gradient(70% 45% at 50% 50%,#fff 0%,#fff 35%,#6b5030 100%);background-size:160% 160%;opacity:0}
.fx-jalyuzi{mix-blend-mode:multiply;inset:-10%;background:repeating-linear-gradient(118deg,#0000 0 150px,#3a2614 150px 230px);filter:blur(34px);opacity:0}
.fx-nur{mix-blend-mode:screen;inset:-20%;background:radial-gradient(60% 45% at 80% 12%,#ffb36b88,#0000 72%);filter:blur(20px);opacity:0}
.flash{position:absolute;inset:0;background:#fff;opacity:0;z-index:30;pointer-events:none}
.glow{position:absolute;left:0;top:0;width:1100px;height:1100px;filter:blur(30px);opacity:.85}
.qt{position:absolute;transform-origin:50% 50%}
.qrasm{width:100%;height:100%;object-fit:cover;display:block}
.ramka-polaroid{background:#fbfaf6;padding:22px 22px 90px;box-shadow:8px 14px 26px #0008}.ramka-polaroid .qrasm{height:100%}
.ramka-oval{border-radius:50%;overflow:hidden;border:10px solid #e9dcc0;box-shadow:0 18px 40px #0007}
.ramka-kartochka{background:#efe3c6;padding:18px;box-shadow:8px 14px 26px #0007;border-radius:6px}
.qiz{position:absolute;left:0;right:0;bottom:22px;text-align:center;font:700 46px Caveat;color:#333}
.bl{position:absolute;display:flex;flex-wrap:wrap;align-items:baseline;column-gap:.24em;row-gap:.02em;line-height:.98}
.bl.c{justify-content:center;text-align:center}.bl.r{justify-content:flex-end}.bl.l{justify-content:flex-start}
.so{display:inline-block;white-space:nowrap;position:relative;transform-origin:50% 70%;z-index:1}
.so .mk{position:absolute;left:-.1em;right:-.1em;top:.12em;bottom:.04em;z-index:-1;transform-origin:left center;transform:scaleX(0);border-radius:.08em;display:block}
.so .st{position:absolute;left:-.06em;right:-.06em;top:50%;height:.09em;transform-origin:left center;transform:scaleX(0);display:block;border-radius:.05em}
.so .ms{display:inline-block;overflow:hidden;vertical-align:bottom;padding:0 .04em}.so .ms>span{display:inline-block}
.br{flex-basis:100%;height:0}
.teg{display:inline-block;padding:.28em .7em .22em;box-shadow:5px 8px 16px #0006;white-space:nowrap;line-height:1}
.teg.qogoz{background:#efe3c6;color:#2a1a0e}.teg.qora{background:#151515;color:#f3ead6}.teg.qizil{background:#8e1b1b;color:#f6ecd4}.teg.lenta{background:#f5e663;color:#111;transform:skewX(-6deg)}
.teg.taxta{background:linear-gradient(#7a4a26,#5c361b);color:#f3e2c0;border:4px solid #3e2410;border-radius:10px;text-shadow:0 2px 0 #2a1608}
.muhr2{display:inline-block;border:.08em solid;padding:.02em .3em;border-radius:.12em;letter-spacing:.08em;opacity:.92;mix-blend-mode:multiply}
.raq{line-height:.85;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:center}
.zarra{position:absolute;border-radius:50%}

`;

const RUNTIME = String.raw`
const C = window.CFG, W = ${W}, H = ${H};
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lr = (a, b, t) => a + (b - a) * t;
const eo = (t) => 1 - Math.pow(1 - cl(t), 3), eio = (t) => { t = cl(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const ob = (t) => { t = cl(t); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
const h = (tag, cls, html, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (par) par.appendChild(e); return e; };
const kirish = (e, a, d = .35, tur = 'pop') => { // element paydo bo'lishi
  if (a < 0) { e.style.opacity = 0; return; }
  const k = a / d; e.style.opacity = cl(k * 1.5);
  if (tur === 'pop') { e.style.transform = (e.dataset.tf || '') + ' scale(' + lr(1.5, 1, ob(k)) + ')'; e.style.filter = k < 1 ? 'blur(' + (1 - eo(k)) * 10 + 'px)' : 'none'; }
  else if (tur === 'slide') { e.style.transform = (e.dataset.tf || '') + ' translateX(' + lr(380, 0, eo(k)) + 'px) skewX(' + lr(-18, 0, eo(k)) + 'deg)'; e.style.filter = k < 1 ? 'blur(' + (1 - eo(k)) * 14 + 'px)' : 'none'; }
  else if (tur === 'tush') { e.style.transform = (e.dataset.tf || '') + ' translateY(' + lr(-90, 0, eo(k)) + 'px) scale(' + lr(1.12, 1, eo(k)) + ')'; }
  else if (tur === 'zarb') { const s = k < 1 ? lr(2.6, 1, eo(k)) : 1; e.style.transform = (e.dataset.tf || '') + ' scale(' + s + ')'; }
  else e.style.transform = e.dataset.tf || '';
};
const T = {};

// ===== kinetik: so'zlar va qatorlar harakati =====
T.kinetik = {
  init(el, s) {
    el.style.setProperty('--bg', s.fon || '#ff4b2b'); el.style.setProperty('--ink', s.rang || '#111');
    if (!el.style.backgroundImage) el.style.background = s.fon_gradient || s.fon || '#ff4b2b';
    const O = { outline: 150, blok: 150, sariq: 250, oddiy: 110, kichik: 64, chizilgan: 110 };
    const gy = {};
    s._q = (s.qatorlar || []).map((q, i) => {
      const g = q.g || 0; const sz = q.olcham || O[q.uslub || 'oddiy'] || 110;
      const e = h('div', 'kq ' + (q.uslub || 'oddiy'), q.uslub === 'blok' ? '<span>' + q.matn + '</span>' : q.matn, el);
      e.style.fontSize = sz + 'px';
      const y = q.y ?? (gy[g] ?? (s.y0 || (H * .16))); e.style.top = y + 'px'; gy[g] = y + sz * 1.02 + (q.oraliq ?? 34);
      if (q.qiya) e.dataset.tf = 'rotate(' + q.qiya + 'deg)';
      return { e, q };
    });
  },
  fit(s) { for (const { e, q } of s._q) { const w = e.scrollWidth; if (w > W - 140) { const f = parseFloat(e.style.fontSize) * (W - 140) / w; e.style.fontSize = f + 'px'; } } },
  upd(el, lt, s) {
    if (!s._fit) { this.fit(s); s._fit = 1; }
    for (const { e, q } of s._q) {
      const a = lt - q.t;
      let txt = q.matn; const m = /\{(\d+)\}/.exec(q.matn);
      if (m) { const n = Math.round(+m[1] * eo(a / (q.hisob || .8))); txt = q.matn.replace(m[0], a < 0 ? '0' : n); if (q.uslub === 'blok') txt = '<span>' + txt + '</span>'; if (e._t !== txt) { e.innerHTML = txt; e._t = txt; } }
      kirish(e, a, q.d || .35, q.kirish || (q.uslub === 'blok' || q.uslub === 'sariq' ? 'pop' : 'slide'));
      if (q.ket != null && lt > q.ket) { const k = cl((lt - q.ket) / .25); e.style.opacity = 1 - k; e.style.transform += ' translateY(' + (-60 * eo(k)) + 'px)'; }
    }
    const z = (s.zarb || []).find((t) => lt > t && lt < t + .22);
    el.style.translate = z != null ? ((rnd(lt * 90) - .5) * 26) + 'px ' + ((rnd(lt * 77) - .5) * 26) + 'px' : '';
  },
};

// ===== xarita: globus, yo'l chiziladi, shaharlar yonadi, kamera yaqinlashadi =====
T.xarita = {
  init(el, s) {
    el.style.background = s.palitra === 'arxiv' ? '#9aa894' : 'radial-gradient(120% 80% at 50% 20%,#0f2238,#03070d 70%)';
    el.innerHTML = s._svg; s._g = el.querySelector('g.z'); s._yol = [...el.querySelectorAll('path.yol')]; s._sh = [...el.querySelectorAll('g.sh')];
    if (s.sarlavha) { s._u = h('div', 'ust', '<div class="k">' + (s.kicker || '') + '</div><h1>' + s.sarlavha + '</h1>' + (s.izoh ? '<div class="s">' + s.izoh + '</div>' : ''), el); }
  },
  upd(el, lt, s) {
    const D = s.oxir - s.bosh, [z0, z1] = s.zoom || [1, 1.5], k = eio(lt / D), z = lr(z0, z1, k);
    const c = s.markazga ?? 1, tx = lr(0, W / 2 - s._fx, k * c), ty = lr(0, H * .5 - s._fy, k * c);
    s._g.setAttribute('transform', 'translate(' + (s._fx + tx) + ',' + (s._fy + ty) + ') scale(' + z + ') translate(' + (-s._fx) + ',' + (-s._fy) + ')');
    const [y0, y1] = s.yol_vaqt || [.3, D * .7]; const p = eio((lt - y0) / (y1 - y0)), vis = p * s._L;
    for (const y of s._yol) y.setAttribute('stroke-dashoffset', s._L - vis);
    for (const g of s._sh) { const a = (vis - +g.dataset.l) / s._L * (y1 - y0); g.style.opacity = a >= -0.01 ? 1 : 0; const c = g.querySelector('circle'); const sc = a >= 0 ? lr(2.2, 1, ob(a / .3)) : 0;
      c.setAttribute('transform', 'translate(' + c.getAttribute('cx') + ',' + c.getAttribute('cy') + ') scale(' + sc + ') translate(' + (-c.getAttribute('cx')) + ',' + (-c.getAttribute('cy')) + ')');
      const pu = g.querySelector('.puls'); if (pu) { const ph = ((lt * 1.2) % 1); pu.setAttribute('r', 20 + ph * 60); pu.setAttribute('opacity', a >= 0 ? (1 - ph) * .9 : 0); } }
    if (s._u) kirish(s._u, lt - .1, .5, 'slide');
  },
};

// ===== rasm: Blender/boshqa kadr — Ken Burns, belgilar, hisoblagich =====
T.rasm = {
  init(el, s) {
    s._i = h('img', 'rasm', null, el); s._i.src = s.fayl; if (s.qoraytir !== false) h('div', null, null, el).style.cssText = 'position:absolute;inset:0;background:linear-gradient(#0008,#0000 35%,#0000 60%,#000a)';
    s._b = (s.belgilar || []).map((b) => { const e = h('div', 'bel', b.matn + (b.izoh ? '<small>' + b.izoh + '</small>' : ''), el); e.style.left = b.x + 'px'; e.style.top = b.y + 'px'; return { e, b }; });
    if (s.hisob) { s._h = h('div', 'hisob', '', el); s._h.style.top = (s.hisob.y ?? H * .36) + 'px'; }
    if (s.sarlavha) s._u = h('div', 'ust', '<div class="k">' + (s.kicker || '') + '</div><h1>' + s.sarlavha + '</h1>', el);
  },
  upd(el, lt, s) {
    const D = s.oxir - s.bosh, k = lt / D, hm = s.harakat || 'zoom_in';
    const sc = hm === 'zoom_out' ? lr(1.18, 1.0, eio(k)) : hm === 'zoom_in' ? lr(1.0, 1.16, k) : 1.1;
    const dx = hm === 'chapga' ? lr(40, -40, k) : hm === 'ongga' ? lr(-40, 40, k) : 0, dy = hm === 'tepaga' ? lr(60, -60, k) : hm === 'pastga' ? lr(-60, 60, k) : 0;
    s._i.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
    for (const { e, b } of s._b) kirish(e, lt - b.t, .35, 'pop');
    if (s._h) { const x = s.hisob; const a = lt - x.t; const n = Math.round(lr(x.dan || 0, x.gacha, eo(a / (x.d || 1.2)))); s._h.innerHTML = (a < 0 ? '' : n.toLocaleString('en-US').replace(/,/g, ' ')) + '<small>' + (x.matn || '') + '</small>'; s._h.style.opacity = a < 0 ? 0 : cl(a * 4); }
    if (s._u) kirish(s._u, lt - (s.sarlavha_t || .1), .5, 'slide');
  },
};

// ===== infografika: taqqoslash kartalari (raqamlar aylanadi) yoki ustunlar =====
T.infografika = {
  init(el, s) {
    if (!el.style.backgroundImage) el.style.background = s.fon || 'radial-gradient(100% 70% at 50% 30%,#141a26,#07090d)';
    el.style.color = '#fff';
    if (s.sarlavha) s._u = h('div', 'ust', '<div class="k">' + (s.kicker || '') + '</div><h1>' + s.sarlavha + '</h1>' + (s.izoh ? '<div class="s">' + s.izoh + '</div>' : ''), el);
    if ((s.rejim || 'taqqoslash') === 'taqqoslash') {
      let y = s.y0 || H * .33;
      s._k = (s.kartalar || []).map((c) => { const e = h('div', 'kart', '<div class="n">' + c.nom + '</div><div class="q">' + c.qism.map((q) => '<span data-v="' + q[0] + '">0<small>' + q[1] + '</small></span>').join('') + '</div>', el); e.style.top = y + 'px'; if (c.rang) e.style.borderColor = c.rang; y += 290; return { e, c }; });
      if (s.farq) { s._f = h('div', 'farq', s.farq.matn + (s.farq.izoh ? '<small>' + s.farq.izoh + '</small>' : ''), el); s._f.style.top = (s.farq.y ?? y + 30) + 'px'; s._f.dataset.tf = 'translateX(-50%) rotate(-3deg)'; }
    } else {
      const M = Math.max(...s.qiymatlar.map((q) => q[1])); let y = s.y0 || H * .3;
      s._r = s.qiymatlar.map(([n, v, c], i) => { const sz = Math.max(26, Math.sqrt(v / M) * 104); const [a, b] = (c || '#7cc4ff,#2b6fd0').split(',');
        const e = h('div', 'ustq', '<div class="p" style="width:' + sz + 'px;height:' + sz + 'px;background:radial-gradient(circle at 35% 30%,' + a + ',' + b + ')"></div><div><div class="lb">' + n + '<span>0</span></div><div class="bar"><i style="width:0;background:linear-gradient(90deg,' + b + ',' + a + ')"></i></div></div>', el);
        e.style.top = y + 'px'; y += s.oraliq || 118; return { e, v, M }; });
    }
  },
  upd(el, lt, s) {
    if (s._u) kirish(s._u, lt - .05, .45, 'slide');
    if (s._k) for (const { e, c } of s._k) { kirish(e, lt - c.t, .4, 'slide'); [...e.querySelectorAll('.q span')].forEach((sp, i) => { const a = lt - (c.qt ? c.qt[i] : c.t + .2 + i * .18), v = +sp.dataset.v; const n = a < 0 ? 0 : Math.round(v * eo(a / .5)); const t = n + '<small>' + sp.querySelector('small').innerHTML + '</small>'; if (sp._t !== t) { sp.innerHTML = t; sp._t = t; } }); }
    if (s._f) { kirish(s._f, lt - s.farq.t, .4, 'zarb'); if (lt > s.farq.t) s._f.style.boxShadow = '0 0 ' + (60 + 40 * Math.sin(lt * 6)) + 'px var(--ak)'; }
    if (s._r) s._r.forEach(({ e, v, M }, i) => { const a = lt - (s.t0 || .5) - i * (s.qadam || .12); const k = eo(a / .7); e.style.opacity = a < 0 ? 0 : cl(a * 5); e.querySelector('.bar i').style.width = (v / M * 100 * k) + '%'; e.querySelector('.lb span').textContent = Math.round(v * k).toLocaleString('en-US').replace(/,/g, ' '); });
  },
};

// ===== taxta: tergov taxtasi — eslatma, foto, gazeta, muhr, qizil ip, kamera taxta bo'ylab =====
T.taxta = {
  init(el, s) {
    const [bw, bh] = s.olcham || [1500, 2700]; const b = h('div', 'taxta', null, el); b.style.width = bw + 'px'; b.style.height = bh + 'px'; s._b = b;
    s._x = (s.elementlar || []).map((x, i) => {
      let html = x.matn || '';
      if (x.tur === 'foto') html = (x.rasm ? '<img src="' + x.rasm + '">' : '<div class="bo" style="background:' + (x.fon || '#2e3640') + '"></div>') + '<b>' + (x.izoh || '') + '</b>';
      if (x.tur === 'gazeta') html = '<h3>' + x.sarlavha + '</h3><p>' + (x.matn || '') + '</p>';
      const e = h('div', 'tx ' + (x.tur || 'eslatma') + (x.sariq ? ' sariq' : ''), html, b);
      e.style.left = x.x + 'px'; e.style.top = x.y + 'px'; if (x.w) e.style.width = x.w + 'px'; if (x.h) e.style.height = x.h + 'px'; e.dataset.tf = 'rotate(' + (x.qiya ?? (rnd(i + 3) - .5) * 9) + 'deg)';
      let pin = null; if (!['muhr', 'qolyozma'].includes(x.tur)) { pin = h('div', 'pin', null, b); pin.style.left = (x.x + (x.w || 300) / 2) + 'px'; pin.style.top = (x.y + 8) + 'px'; }
      return { e, x, pin };
    });
    const sv = '<svg width="' + bw + '" height="' + bh + '" style="position:absolute;left:0;top:0;z-index:2">' + (s.iplar || []).map(([a, c]) => {
      const A = s.elementlar[a], B = s.elementlar[c]; const ax = A.x + (A.w || 300) / 2, ay = A.y + 8, bx = B.x + (B.w || 300) / 2, by = B.y + 8;
      return '<path d="M' + ax + ' ' + ay + ' Q' + ((ax + bx) / 2) + ' ' + (Math.max(ay, by) + 120) + ' ' + bx + ' ' + by + '" stroke="#d32f2f" stroke-width="6" fill="none" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>';
    }).join('') + '</svg>';
    b.insertAdjacentHTML('beforeend', sv); s._ip = [...b.querySelectorAll('svg path')];
    h('div', 'tvin', null, el);
    if (s.sarlavha) { s._u = h('div', 'ust', '<h1 style="text-align:center">' + s.sarlavha + '</h1>', el); s._u.style.zIndex = 5; }
  },
  upd(el, lt, s) {
    const K = s.kamera || [{ t: 0, x: 750, y: 1000, z: 0.9 }]; let a = K[0], c = K[K.length - 1];
    for (let i = 0; i < K.length - 1; i++) if (lt >= K[i].t && lt <= K[i + 1].t) { a = K[i]; c = K[i + 1]; break; }
    const k = c.t > a.t ? eio((lt - a.t) / (c.t - a.t)) : 1; const x = lr(a.x, c.x, lt < K[0].t ? 0 : k), y = lr(a.y, c.y, k), z = lr(a.z, c.z, k);
    s._b.style.transform = 'translate(' + (W / 2 - x * z) + 'px,' + (H / 2 - y * z) + 'px) scale(' + z + ')';
    for (const { e, x: X, pin } of s._x) { const d = lt - X.t; kirish(e, d, X.tur === 'muhr' ? .3 : .45, X.tur === 'muhr' ? 'zarb' : 'tush'); if (pin) pin.style.opacity = d > .3 ? 1 : 0; }
    (s.iplar || []).forEach(([, , t], i) => { const p = s._ip[i]; p.setAttribute('stroke-dashoffset', 1 - eo((lt - (t ?? 0)) / .6)); });
    if (s._u) kirish(s._u, lt - .05, .45, 'slide');
    const z2 = s._x.find(({ x: X }) => X.tur === 'muhr' && lt > X.t && lt < X.t + .2);
    el.style.translate = z2 ? ((rnd(lt * 90) - .5) * 30) + 'px ' + ((rnd(lt * 70) - .5) * 30) + 'px' : '';
  },
};

// ===== chat: messenjer ekrani, xabarlar birma-bir =====
T.chat = {
  init(el, s) {
    const c = h('div', 'chat', '<div class="hd"><div class="av">' + (s.nom || '?')[0] + '</div><div><div class="nm">' + (s.nom || '') + '</div><div class="st">' + (s.holat || 'online') + '</div></div></div><div class="ls"></div><div class="in"><div>Message…</div></div>', el);
    const ls = c.querySelector('.ls'); s._m = (s.xabarlar || []).map((m) => ({ e: h('div', 'm ' + (m.kim === 'r' ? 'r' : 'l'), m.matn + (m.vaqt ? '<span class="v">' + m.vaqt + '</span>' : ''), ls), m }));
    s._typ = h('div', 'typ', '<i></i><i></i><i></i>', ls); s._st = c.querySelector('.st');
    if (s.sarlavha) { s._u = h('div', 'ust', '<h1 style="text-align:center">' + s.sarlavha + '</h1>', el); s._u.style.top = '300px'; s._u.style.zIndex = 5; }
  },
  upd(el, lt, s) {
    for (const { e, m } of s._m) { const a = lt - m.t; e.style.display = a < 0 ? 'none' : ''; if (a >= 0) { e.style.transform = 'scale(' + lr(.6, 1, ob(a / .3)) + ')'; e.style.opacity = cl(a * 6); } }
    const y = (s.yozmoqda || []).some(([a, b]) => lt >= a && lt < b); s._typ.style.display = y ? '' : 'none'; s._typ.parentNode.appendChild(s._typ);
    [...s._typ.children].forEach((d, i) => (d.style.opacity = .35 + .65 * (0.5 + 0.5 * Math.sin(lt * 9 - i))));
    s._st.textContent = y ? 'typing…' : (s.holat || 'online');
    if (s._u) kirish(s._u, lt - .05, .45, 'slide');
  },
};

// ===== demo: ilova ekrani telefon maketida, lupa, bosish =====
T.demo = {
  init(el, s) {
    el.style.background = s.fon || 'radial-gradient(90% 60% at 50% 40%,#f3a07f,#d97757 55%,#a9472b)';
    const pw = s.telefon_eni || 620, ph = pw * 2.1; const p = h('div', 'ph', '<img src="' + s.ekran + '">', el); p.style.width = pw + 'px'; p.style.height = ph + 'px'; p.style.left = (W - pw) / 2 + 'px'; p.style.top = (H - ph) * .7 + 'px'; s._p = p; s._pw = pw; s._ph = ph;
    if (s.lupa) { const L = s.lupa, D = L.d || 460; const l = h('div', 'lupa', '<img src="' + s.ekran + '">', el); l.style.width = l.style.height = D + 'px'; s._l = l; }
    if (s.bosish) s._t = s.bosish.map((b) => ({ e: h('div', 'tap', null, el), b }));
    if (s.sarlavha) s._u = h('div', 'ust', '<div class="k">' + (s.kicker || '') + '</div><h1>' + s.sarlavha + '</h1>', el);
  },
  upd(el, lt, s) {
    const fy = Math.sin(lt * 1.6) * 8; s._p.style.transform = 'translateY(' + fy + 'px) rotate(' + (s.qiya ?? -3) + 'deg)';
    const r = s._p.getBoundingClientRect(), img = s._p.querySelector('img'), ir = img.getBoundingClientRect();
    if (s._l) { const L = s.lupa, D = L.d || 460, z = L.zoom || 1.7; const cx = ir.left + L.x * ir.width, cy = ir.top + L.y * ir.height;
      s._l.style.left = (L.lx ?? cx - D / 2 + 120) + 'px'; s._l.style.top = (L.ly ?? cy - D / 2) + 'px'; const im = s._l.querySelector('img'); im.style.width = ir.width * z + 'px'; im.style.left = (D / 2 - L.x * ir.width * z) + 'px'; im.style.top = (D / 2 - L.y * ir.height * z) + 'px';
      s._l.dataset.tf = ''; kirish(s._l, lt - L.t, .4, 'pop'); }
    if (s._t) for (const { e, b } of s._t) { const a = lt - b.t; e.style.left = (ir.left + b.x * ir.width) + 'px'; e.style.top = (ir.top + b.y * ir.height) + 'px'; e.style.opacity = a < 0 || a > .7 ? 0 : 1 - a / .7; e.style.transform = 'scale(' + lr(.4, 1.4, eo(a / .7)) + ')'; }
    if (s._u) kirish(s._u, lt - .05, .45, 'slide');
  },
};

// ===== klip: boshqa dvigatel videosi (multijanr, stickman, Blender animatik) — kadr-kadr seek =====
T.klip = {
  init(el, s) { const v = h('video', 'rasm', null, el); v.src = s.fayl; v.muted = true; v.preload = 'auto'; v.playsInline = true; s._v = v; if (s.sarlavha) s._u = h('div', 'ust', '<div class="k">' + (s.kicker || '') + '</div><h1>' + s.sarlavha + '</h1>', el); },
  upd(el, lt, s) {
    const v = s._v, t = (s.dan || 0) + lt * (s.tezlik || 1); const sc = s.harakat === 'zoom_in' ? lr(1.0, 1.1, lt / (s.oxir - s.bosh)) : 1.0; v.style.transform = 'scale(' + sc + ')';
    if (s._u) kirish(s._u, lt - .1, .5, 'slide');
    if (Math.abs(v.currentTime - t) < 1 / 120) return null;
    return new Promise((r) => { const ok = () => { v.removeEventListener('seeked', ok); r(); }; v.addEventListener('seeked', ok); v.currentTime = t; setTimeout(ok, 1500); });
  },
};

// ===== v2: mavzular (fon, shriftlar, ranglar, ustqatlamlar) — namunalar tahlilidan (2026-11-21) =====
const MAVZU = {
  arxiv:     { fon: 'pergament', ust: ['donador', 'chiroq', 'vinyetka'], f: { sar: 'Cinzel', mat: 'IM Fell', teg: 'Special Elite', qol: 'Caveat', raq: 'Playfair', sub: 'Cinzel' }, r: { ink: '#2a1a0e', ak: '#8e1b1b', ak2: '#b8862b', oq: '#f3e7cc' } },
  neon:      { fon: 'neon', ust: ['donador', 'vinyetka'], f: { sar: 'Inter', mat: 'Inter', teg: 'Inter', qol: 'Caveat', raq: 'Inter', sub: 'Inter' }, r: { ink: '#ffffff', ak: '#3dff6e', ak2: '#ff2d3d', oq: '#ffffff' } },
  kolaj:     { fon: 'karton', ust: ['donador', 'jalyuzi', 'vinyetka'], f: { sar: 'Anton', mat: 'Archivo Black', teg: 'Special Elite', qol: 'Permanent Marker', raq: 'Anton', sub: 'Archivo Black' }, r: { ink: '#111111', ak: '#e0282e', ak2: '#f5e663', oq: '#ffffff' } },
  editorial: { fon: 'kulrang', ust: ['donador', 'vinyetka'], f: { sar: 'Playfair', mat: 'Inter', teg: 'Inter', qol: 'Caveat', raq: 'Playfair', sub: 'Inter' }, r: { ink: '#1b1b1b', ak: '#c9a227', ak2: '#e3ff3a', oq: '#ffffff' } },
  chizma:    { fon: 'chizma', ust: ['donador', 'vinyetka'], f: { sar: 'Oswald', mat: 'Inter', teg: 'Courier Prime', qol: 'Caveat', raq: 'Oswald', sub: 'Oswald' }, r: { ink: '#ffffff', ak: '#ff7a1a', ak2: '#7fd3ff', oq: '#ffffff' } },
  kino:      { fon: 'qora', ust: ['donador', 'vinyetka', 'nur'], f: { sar: 'Inter', mat: 'Inter', teg: 'Inter', qol: 'Caveat', raq: 'Inter', sub: 'Inter' }, r: { ink: '#ffffff', ak: '#ffcf3a', ak2: '#ff5a8a', oq: '#ffffff' } },
};
// v3: loyiha brendi (C.brend) — mavzu teksturasi saqlanadi, shriftlar va aksent ranglari loyihaniki
const M0 = MAVZU[C.mavzu] || MAVZU.kino, BR = C.brend || {};
const M = { ...M0, f: { ...M0.f, ...(BR.f || {}) }, r: { ...M0.r, ...(BR.r?.ak ? { ak: BR.r.ak } : {}), ...(BR.r?.ak2 ? { ak2: BR.r.ak2 } : {}) } };
const RANG = (r) => (r && M.r[r]) || r || M.r.ink;
const SHRIFT = (f) => (f && M.f[f]) || f || M.f.mat;
const tex = (w, hh, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; fn(c.getContext('2d'), w, hh); return c.toDataURL('image/jpeg', .9); };
const shovqin = (x, w, hh, a) => { const im = x.getImageData(0, 0, w, hh), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * a; d[i] += v; d[i + 1] += v; d[i + 2] += v; } x.putImageData(im, 0, 0); };
const dog = (x, w, hh, n, rgb, a0, a1, r0, r1) => { for (let i = 0; i < n; i++) { const gx = Math.random() * w, gy = Math.random() * hh, r = r0 + Math.random() * (r1 - r0); const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, 'rgba(' + rgb + ',' + (a0 + Math.random() * (a1 - a0)) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, w, hh); } };
const qirra = (x, w, hh, rgb, a) => { const g = x.createRadialGradient(w / 2, hh / 2, Math.min(w, hh) * .35, w / 2, hh / 2, Math.max(w, hh) * .72); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(1, 'rgba(' + rgb + ',' + a + ')'); x.fillStyle = g; x.fillRect(0, 0, w, hh); };
const FON = {
  pergament: () => tex(W / 2, H / 2, (x, w, hh) => { x.fillStyle = '#e6d3a8'; x.fillRect(0, 0, w, hh); dog(x, w, hh, 30, '120,80,30', .04, .14, 30, 200); x.strokeStyle = 'rgba(90,60,20,.07)';
    for (let i = 0; i < 400; i++) { x.beginPath(); const a = Math.random() * w, b = Math.random() * hh; x.moveTo(a, b); x.lineTo(a + (Math.random() - .5) * 50, b + (Math.random() - .5) * 10); x.stroke(); } shovqin(x, w, hh, 24); qirra(x, w, hh, '70,40,12', .6); }),
  karton: () => tex(W / 2, H / 2, (x, w, hh) => { x.fillStyle = '#b58a5a'; x.fillRect(0, 0, w, hh); dog(x, w, hh, 20, '70,45,20', .05, .15, 40, 220); shovqin(x, w, hh, 40); qirra(x, w, hh, '30,18,8', .5); }),
  kulrang: () => tex(W / 2, H / 2, (x, w, hh) => { x.fillStyle = '#dcd8cf'; x.fillRect(0, 0, w, hh); dog(x, w, hh, 12, '80,70,60', .03, .08, 80, 260); shovqin(x, w, hh, 18); qirra(x, w, hh, '30,28,24', .35); }),
  qora: () => tex(W / 2, H / 2, (x, w, hh) => { const g = x.createRadialGradient(w / 2, hh * .4, 0, w / 2, hh * .4, hh * .8); g.addColorStop(0, '#1a1c22'); g.addColorStop(1, '#050506'); x.fillStyle = g; x.fillRect(0, 0, w, hh); shovqin(x, w, hh, 10); }),
  neon: () => tex(W / 2, H / 2, (x, w, hh) => { x.fillStyle = '#030304'; x.fillRect(0, 0, w, hh); shovqin(x, w, hh, 8); }),
  chizma: () => tex(W / 2, H / 2, (x, w, hh) => { const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#13385c'); g.addColorStop(1, '#0a2238'); x.fillStyle = g; x.fillRect(0, 0, w, hh);
    for (const [st, al] of [[w / 40, .07], [w / 8, .16]]) { x.strokeStyle = 'rgba(180,215,255,' + al + ')'; x.lineWidth = 1; for (let i = 0; i <= w; i += st) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, hh); x.stroke(); } for (let j = 0; j <= hh; j += st) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } }
    shovqin(x, w, hh, 10); qirra(x, w, hh, '4,14,26', .45); }),
};
const FONK = {}; const fonUrl = (k) => (FONK[k] = FONK[k] || (FON[k] ? FON[k]() : null));
const SHOV = tex(270, 480, (x, w, hh) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, hh); shovqin(x, w, hh, 160); });

// ===== v2: matn dvigateli — aralash o'lcham/qalinlik, 10 xil kirish animatsiyasi, marker, chizish, teg =====
// so'z: {s, o (px), f (sar|mat|teg|qol|raq yoki shrift), w, r (ink|ak|ak2|oq yoki hex), t, anim, br, marker, chiz, yor, harf, qiya, kat (katta harf)}
const ANIM = ['pop', 'blur', 'mask', 'type', 'scatter', 'slide', 'drop', 'zoom', 'roll', 'fade'];
function bloq(par, B) {
  const b = h('div', 'bl ' + (B.tekis || 'c'), null, par); b.style.left = (B.x ?? 70) + 'px'; b.style.top = (B.y ?? 300) + 'px'; b.style.width = (B.w ?? (W - 140)) + 'px';
  if (B.qiya) b.style.transform = 'rotate(' + B.qiya + 'deg)';
  { const oo = (B.sozlar || []).filter((z) => !z.br).map((z) => z.o || B.o || 90); if (oo.length) b.style.columnGap = (Math.min(...oo) * .26) + 'px'; }
  const so = (B.sozlar || []).map((z, i) => {
    if (z.br) { h('div', 'br', null, b); return null; }
    const e = h('span', 'so', null, b), an = z.anim || B.anim || 'pop';
    e.style.fontFamily = "'" + SHRIFT(z.f || B.f) + "'"; e.style.fontSize = (z.o || B.o || 90) + 'px'; e.style.fontWeight = z.w || B.w || 900; e.style.color = RANG(z.r || B.r);
    e.style.letterSpacing = (z.harf ?? B.harf ?? (SHRIFT(z.f || B.f) === 'Cinzel' ? .04 : -.03)) + 'em'; if (z.kat || B.kat) e.style.textTransform = 'uppercase'; if (z.kursiv || B.kursiv) e.style.fontStyle = 'italic';
    if (z.yor) e.style.textShadow = '0 0 .35em ' + RANG(z.yor === true ? (z.r || B.r) : z.yor);
    else if (B.soya !== false) e.style.textShadow = B.soya || '0 .04em .12em rgba(0,0,0,.25)';
    if (z.qiya) e.dataset.tf = 'rotate(' + z.qiya + 'deg)';
    const txt = String(z.s);
    if (an === 'mask') { const m = h('span', 'ms', null, e); h('span', null, txt, m); }
    else if (an === 'scatter') { for (const ch of txt) h('span', 'hr', ch === ' ' ? '&nbsp;' : ch, e); }
    else e.textContent = txt;
    if (z.marker) { const mk = h('i', 'mk', null, e); mk.style.background = RANG(z.marker === true ? 'ak2' : z.marker); }
    if (z.chiz) { const st = h('i', 'st', null, e); st.style.background = RANG(z.chiz === true ? 'ak' : z.chiz); }
    return { e, z, an, txt, i };
  }).filter(Boolean);
  return { b, so, B };
}
function bloqUpd(o, lt) {
  const { so, B } = o;
  if (B.ket != null && lt > B.ket) { const k = cl((lt - B.ket) / .22); o.b.style.opacity = 1 - k; o.b.style.filter = 'blur(' + k * 12 + 'px)'; } else { o.b.style.opacity = ''; o.b.style.filter = ''; }
  for (const { e, z, an, txt, i } of so) {
    const t0 = z.t ?? ((B.t || 0) + i * (B.qadam ?? .12)), a = lt - t0, d = z.d || .38, k = cl(a / d), tf = e.dataset.tf || '';
    if (a < 0) { e.style.opacity = 0; continue; }
    e.style.opacity = 1; e.style.filter = 'none'; let T2 = tf;
    if (an === 'pop') { T2 += ' scale(' + lr(1.6, 1, ob(k)) + ')'; e.style.filter = k < 1 ? 'blur(' + (1 - eo(k)) * 8 + 'px)' : 'none'; }
    else if (an === 'blur') { T2 += ' scale(' + lr(1.12, 1, eo(k)) + ')'; e.style.filter = 'blur(' + (1 - eo(k)) * 18 + 'px)'; e.style.opacity = eo(k); }
    else if (an === 'mask') { e.querySelector('.ms>span').style.transform = 'translateY(' + (1 - eo(k)) * 105 + '%)'; }
    else if (an === 'slide') { T2 += ' translateX(' + lr(160, 0, eo(k)) + 'px)'; e.style.filter = 'blur(' + (1 - eo(k)) * 14 + 'px)'; e.style.opacity = eo(k); }
    else if (an === 'drop') { T2 += ' translateY(' + lr(-140, 0, ob(k)) + 'px) rotate(' + lr(-12, 0, eo(k)) + 'deg)'; }
    else if (an === 'zoom') { T2 += ' scale(' + lr(4, 1, eo(k)) + ')'; e.style.filter = 'blur(' + (1 - eo(k)) * 20 + 'px)'; e.style.opacity = eo(k * 1.4); }
    else if (an === 'fade') e.style.opacity = eo(k);
    else if (an === 'type') { const n = Math.round(txt.length * cl(a / (z.d || txt.length * .055))); const v = txt.slice(0, n) + (a < (z.d || txt.length * .055) + .4 && (Math.floor(lt * 3) % 2 === 0) ? '|' : ''); if (e._v !== v) { e.textContent = v; e._v = v; } }
    else if (an === 'roll') { const m = /([\d\s]+)/.exec(txt); if (m) { const n = parseInt(m[1].replace(/\s/g, ''), 10), v = Math.round(n * eo(cl(a / (z.d || .9)))); const out = txt.replace(m[1], String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')); if (e._v !== out) { e.textContent = out; e._v = out; } } }
    else if (an === 'scatter') { [...e.children].forEach((c, j) => { if (c.className !== 'hr') return; const kk = cl((a - j * .03) / .4), rx = (rnd(j + i * 7) - .5) * 220, ry = (rnd(j * 3 + i) - .5) * 160; c.style.display = 'inline-block'; c.style.transform = 'translate(' + rx * (1 - eo(kk)) + 'px,' + ry * (1 - eo(kk)) + 'px) rotate(' + (1 - eo(kk)) * (rnd(j) - .5) * 90 + 'deg)'; c.style.opacity = eo(kk); c.style.filter = 'blur(' + (1 - eo(kk)) * 8 + 'px)'; }); }
    e.style.transform = T2;
    const mk = e.querySelector('.mk'); if (mk) mk.style.transform = 'scaleX(' + eo(cl((a - .25) / .35)) + ')';
    const st = e.querySelector('.st'); if (st) st.style.transform = 'scaleX(' + eo(cl((lt - (z.chiz_t ?? t0 + .45)) / .3)) + ')';
  }
}

// ===== v2: kompozitsiya — qatlamlar (rasm, matn, teg, muhr, raqam, chiziq, doira, strelka, nuqtalar), parallaks =====
const SVGNS = 'http://www.w3.org/2000/svg';
T.kompozitsiya = {
  init(el, s) {
    // v3: fon sifatida video (Blender klipi) — kadr-kadr seek; ustida qatlamlar va matn
    if (s.klip) { const v = h('video', 'rasm', null, el); v.src = s.klip; v.muted = true; v.preload = 'auto'; v.playsInline = true; s._kv = v; }
    if (s.qoraytir) { const q0 = h('div', 'qt', null, el); q0.style.cssText = 'left:0;top:0;width:100%;height:100%;z-index:0;background:linear-gradient(rgba(0,0,0,' + s.qoraytir * .6 + '),rgba(0,0,0,' + s.qoraytir + '))'; }
    s._L = (s.qatlamlar || []).map((q, i) => {
      const w = h('div', 'qt', null, el); w.style.left = (q.x ?? 0) + 'px'; w.style.top = (q.y ?? 0) + 'px'; if (q.w) w.style.width = q.w + 'px'; if (q.h) w.style.height = q.h + 'px'; w.style.zIndex = Math.round((q.z ?? .5) * 10);
      let o = null;
      if (q.tur === 'rasm') { const im = h('img', 'qrasm', null, w); im.src = q.fayl; if (q.ramka) w.classList.add('ramka-' + q.ramka); if (q.izoh) h('b', 'qiz', q.izoh, w); if (q.soya !== false) w.style.filter = 'drop-shadow(10px 18px 22px rgba(0,0,0,.45))'; }
      else if (q.tur === 'matn') o = bloq(w, { ...q, x: 0, y: 0, w: q.w ?? (W - 140), qiya: 0 }); // qiya qatlamda (ikki marta burilmasin)
      else if (q.tur === 'teg') { const e = h('div', 'teg ' + (q.uslub || 'qogoz'), q.matn, w); e.style.fontSize = (q.o || 44) + 'px'; e.style.fontFamily = "'" + SHRIFT(q.f || 'teg') + "'"; if (q.r) e.style.color = RANG(q.r); if (q.fon) e.style.background = RANG(q.fon); }
      else if (q.tur === 'muhr') { const e = h('div', 'muhr2', q.matn, w); e.style.fontSize = (q.o || 90) + 'px'; e.style.color = e.style.borderColor = RANG(q.r || 'ak'); e.style.fontFamily = "'" + SHRIFT(q.f || 'sar') + "'"; }
      else if (q.tur === 'raqam') { const e = h('div', 'raq', '', w); if (q.tekis) e.style.textAlign = { l: 'left', r: 'right', c: 'center' }[q.tekis]; e.style.fontSize = (q.o || 360) + 'px'; e.style.fontFamily = "'" + SHRIFT(q.f || 'raq') + "'"; e.style.color = RANG(q.r || 'ink'); if (q.yor) e.style.textShadow = '0 0 .2em ' + RANG(q.yor); }
      else if (['chiziq', 'doira', 'strelka', 'tagchiziq'].includes(q.tur)) {
        const sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('width', q.w || 400); sv.setAttribute('height', q.h || 200); sv.style.overflow = 'visible'; w.appendChild(sv);
        const p = document.createElementNS(SVGNS, 'path'); const ww = q.w || 400, hh = q.h || 200;
        const d = q.yol || (q.tur === 'doira' ? 'M' + ww * .55 + ',' + hh * .04 + ' C' + ww * 1.05 + ',' + hh * .02 + ' ' + ww * 1.02 + ',' + hh * .98 + ' ' + ww * .5 + ',' + hh * .97 + ' C' + ww * -.04 + ',' + hh * .96 + ' ' + ww * -.02 + ',' + hh * .05 + ' ' + ww * .62 + ',' + hh * .1
          : q.tur === 'strelka' ? 'M0,' + hh + ' C' + ww * .3 + ',' + hh * .2 + ' ' + ww * .7 + ',' + hh * .1 + ' ' + ww + ',0 M' + (ww - 40) + ',-6 L' + ww + ',0 L' + (ww - 18) + ',38'
          : q.tur === 'tagchiziq' ? 'M0,' + hh * .6 + ' C' + ww * .3 + ',' + hh * .3 + ' ' + ww * .6 + ',' + hh * .9 + ' ' + ww + ',' + hh * .4 : 'M0,' + hh / 2 + ' L' + ww + ',' + hh / 2);
        p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', RANG(q.r || 'ak')); p.setAttribute('stroke-width', q.qalin || 8); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
        if (q.nuqtali) p.setAttribute('stroke-dasharray', '2 18'); p.setAttribute('pathLength', 1); if (!q.nuqtali) p.setAttribute('stroke-dasharray', '1 1'); sv.appendChild(p); q._p = p;
      }
      else if (q.tur === 'nuqtalar') { for (let k = 0; k < (q.n || 60); k++) { const d = h('i', 'zarra', null, w); d.style.left = rnd(k + 1) * (q.w || W) + 'px'; d.style.top = rnd(k * 7 + 3) * (q.h || H) + 'px'; const sz = 2 + rnd(k * 13) * (q.kat || 5); d.style.width = d.style.height = sz + 'px'; d.style.background = RANG(q.r || 'oq'); } }
      else if (q.tur === 'shakl') { const e = h('div', 'shakl', null, w); e.style.width = '100%'; e.style.height = '100%'; e.style.background = RANG(q.r || 'ak'); if (q.shakl === 'doira') e.style.borderRadius = '50%'; if (q.shakl === 'yulduz') e.style.clipPath = 'polygon(50% 0,61% 32%,95% 18%,72% 47%,100% 65%,64% 66%,68% 100%,50% 74%,32% 100%,36% 66%,0 65%,28% 47%,5% 18%,39% 32%)'; }
      w.dataset.tf = 'rotate(' + (q.qiya || 0) + 'deg)';
      return { w, q, o };
    });
  },
  upd(el, lt, s) {
    const D = s.oxir - s.bosh, pr = (lt / D - .5) * (s.parallaks ?? 70);
    for (const { w, q, o } of s._L) {
      const a = lt - (q.t ?? 0), z = q.z ?? .5; const px = pr * (z - .5) * 2, py = (q.suzish ?? 0) * Math.sin(lt * 1.3 + (q.x || 0)) ;
      let mx = 0, my = 0, ms = 1, mr = 0;
      if (Array.isArray(q.yol) && q.yol.length) { // v3: qatlam harakati (kalit nuqtalar, sahna vaqtida), silliq o'tish
        const Y = q.yol; let i = 0; while (i < Y.length - 1 && lt > Y[i + 1][0]) i++;
        const A = Y[i], B = Y[Math.min(i + 1, Y.length - 1)]; const k = B[0] > A[0] ? cl((lt - A[0]) / (B[0] - A[0])) : 1; const e = q.yol_ease === 'chiziq' ? k : eio(k);
        mx = lr(A[1] || 0, B[1] || 0, e); my = lr(A[2] || 0, B[2] || 0, e); ms = lr(A[3] ?? 1, B[3] ?? 1, e); mr = lr(A[4] || 0, B[4] || 0, e); }
      w.dataset.tf = 'translate(' + (px + mx) + 'px,' + (py + my) + 'px) rotate(' + ((q.qiya || 0) + (q.aylan || 0) * lt + mr) + 'deg)' + (ms !== 1 ? ' scale(' + ms + ')' : '');
      if (q.tur === 'matn') { w.style.transform = w.dataset.tf; bloqUpd(o, lt); continue; }
      if (q.ket != null && lt > q.ket) { const k = cl((lt - q.ket) / .25); w.style.opacity = 1 - k; w.style.transform = w.dataset.tf + ' scale(' + lr(1, .85, k) + ')'; continue; }
      if (q._p) { w.style.opacity = a < 0 ? 0 : 1; w.style.transform = w.dataset.tf; q._p.setAttribute('stroke-dashoffset', q.nuqtali ? 0 : 1 - eo(cl(a / (q.d || .5)))); if (q.nuqtali) q._p.style.clipPath = 'inset(0 ' + (1 - eo(cl(a / (q.d || .8)))) * 100 + '% 0 0)'; continue; }
      if (q.tur === 'raqam') { const e = w.firstChild; const st = String(q.qiymat ?? q.matn ?? ''); const m = /\d+/.exec(st); let v = st; if (m && q.sanash !== false) { const n = +m[0], f = q.dan ?? 0; v = st.replace(m[0], String(Math.round(lr(f, n, eo(cl(a / (q.d || 1))))))); } if (e._v !== v) { e.textContent = v; e._v = v; } }
      if (q.tur === 'nuqtalar') { w.style.opacity = a < 0 ? 0 : cl(a * 2); [...w.children].forEach((d, k) => { d.style.opacity = .3 + .7 * (0.5 + 0.5 * Math.sin(lt * (2 + rnd(k) * 3) + k)); }); w.style.transform = w.dataset.tf; continue; }
      kirish(w, a, q.d || .4, q.anim || (q.tur === 'muhr' ? 'zarb' : q.tur === 'teg' ? 'tush' : q.tur === 'rasm' ? 'pop' : 'pop'));
    }
    if (s._kv) { const v = s._kv, t = (s.klip_dan || 0) + lt * (s.klip_tezlik || 1); if (Math.abs(v.currentTime - t) >= 1 / 120) return new Promise((r) => { const ok = () => { v.removeEventListener('seeked', ok); r(); }; v.addEventListener('seeked', ok); v.currentTime = t; setTimeout(ok, 1500); }); }
  },
};

// ===== v2: o'tishlar — kesish, flash, zoom, doira, whip, fade, parda, glitch =====
const OTV = { kesish: 0, flash: 0, whip: .16, fade: .25, zoom: .22, doira: .3, parda: .28, glitch: .14 };
const ekran = document.getElementById('ekran'), sub = document.getElementById('sub');
document.documentElement.style.setProperty('--ak', C.aksent || M.r.ak);
sub.style.fontFamily = "'" + SHRIFT('sub') + "'";
if (C.sub_o) sub.style.fontSize = C.sub_o + 'px'; if (C.sub_w) sub.style.fontWeight = C.sub_w; if (C.sub_harf != null) sub.style.letterSpacing = C.sub_harf + 'em'; // v3: subtitr o'lchami/qalinligi
if (BR.imzo) { const im = h('div', 'imzo', BR.imzo, document.body); im.style.fontFamily = "'" + SHRIFT('sar') + "'"; }
const S = C.sahnalar.map((s) => {
  const el = h('div', 'sahna', null, ekran), kam = h('div', 'kam', null, el);
  const fk = s.fon || (['kompozitsiya', 'kinetik', 'infografika', 'taxta'].includes(s.tur) ? M.fon : null);
  if (fk && FON[fk]) { kam.style.backgroundImage = 'url(' + fonUrl(fk) + ')'; kam.style.backgroundSize = '100% 100%'; } else if (fk) kam.style.background = fk;
  if (fk === 'neon') { const g1 = h('div', 'glow', null, kam), g2 = h('div', 'glow', null, kam); g1.style.background = 'radial-gradient(circle,' + M.r.ak + 'aa,transparent 65%)'; g2.style.background = 'radial-gradient(circle,' + M.r.ak2 + 'aa,transparent 65%)'; s._glow = [g1, g2]; }
  T[s.tur].init(kam, s); return { el, kam, s };
});
// ustqatlamlar (kadr ustida, subtitr ostida)
const UQ = {};
for (const k of ['chiroq', 'jalyuzi', 'nur', 'vinyetka', 'donador']) { const e = h('div', 'ust-q fx-' + k, null, document.body); UQ[k] = e; }
UQ.donador.style.backgroundImage = 'url(' + SHOV + ')';
const flash = h('div', 'flash', null, document.body);
const kamera = (kam, s, lt) => {
  const D = s.oxir - s.bosh, k = cl(lt / D), K = s.kamera || {}; const zz = K.z || [1, 1.07], xx = K.x || [0, 0], yy = K.y || [0, 0], rr = K.r || [0, 0];
  const e = K.ease === 'chiziq' ? k : eio(k); const ti = K.titra ?? .6;
  const zb = (s.zarb || []).find((t) => lt > t && lt < t + .22), zk = zb != null ? (1 - (lt - zb) / .22) * (s.zarb_kuch ?? 22) : 0; // v3: zarb — kadr silkinishi (har qanday sahna)
  const dx = lr(xx[0], xx[1], e) + Math.sin(lt * 1.1) * 4 * ti + (rnd(lt * 90) - .5) * zk, dy = lr(yy[0], yy[1], e) + Math.cos(lt * .9) * 3 * ti + (rnd(lt * 77) - .5) * zk;
  const rot = lr(rr[0], rr[1], e) + Math.sin(lt * .7) * .25 * ti, a = Math.abs(rot) * Math.PI / 180;
  // chet ko'rinmasin: siljish va burilishga yetarli minimal masshtab (K.erkin=true bo'lsa o'chadi)
  const sr = Math.max(Math.cos(a) + H / W * Math.sin(a), Math.cos(a) + W / H * Math.sin(a));
  const zmin = K.erkin ? 0 : Math.max(sr + 2 * (Math.abs(dx) + 4) / W, sr + 2 * (Math.abs(dy) + 4) / H);
  kam.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + Math.max(lr(zz[0], zz[1], e), zmin) + ') rotate(' + rot + 'deg)';
  if (s._glow) { s._glow[0].style.transform = 'translate(' + (-200 + Math.sin(lt * .6) * 120) + 'px,' + (-300 + Math.cos(lt * .5) * 160) + 'px)'; s._glow[1].style.transform = 'translate(' + (500 + Math.cos(lt * .7) * 140) + 'px,' + (1300 + Math.sin(lt * .4) * 160) + 'px)'; }
};
// kinetik subtitr: 1–3 so'z, eng uzun so'z katta, so'zlar aytilish vaqtida chiqadi
const SUBK = {};
function subKinetik(ch, t, oqmi) {
  const key = ch.b; if (!SUBK[key]) {
    const words = ch.w; const L = Math.max(...words.map((w) => w.s.length)); const big = words.findIndex((w) => w.s.length === L);
    const sp = { tekis: 'c', x: 50, y: 0, w: W - 100, f: 'sub', kat: true, soya: oqmi ? '0 .05em 0 #000, 0 0 .4em rgba(0,0,0,.8)' : '0 .03em .08em rgba(0,0,0,.2)', harf: -.01,
      sozlar: words.flatMap((w, i) => { const z = { s: w.s.replace(/[,.;:]$/, ''), o: i === big ? (words.length === 1 ? 118 : 104) : 60, w: i === big ? 900 : 700, r: i === big ? (oqmi ? 'ak2' : 'ak') : (oqmi ? '#ffffff' : 'ink'), t: w.b - ch.b, anim: i === big ? 'pop' : 'blur', d: .28 }; return words.length > 2 && i === big - 1 ? [z, { br: true }] : i === big && i < words.length - 1 && words.length > 2 ? [z, { br: true }] : [z]; }) };
    sub.innerHTML = ''; SUBK[key] = bloq(sub, sp);
  }
  const o = SUBK[key]; if (o.b.parentNode !== sub) { sub.innerHTML = ''; sub.appendChild(o.b); }
  bloqUpd(o, t - ch.b);
}
window.render = function (t) {
  const P = []; let fl = 0;
  S.forEach(({ el, kam, s }, i) => {
    const tur = s.otish || C.otish || 'whip', ot = OTV[tur] ?? .16, nx = S[i + 1], ntur = nx ? (nx.s.otish || C.otish || 'whip') : null, not = ntur ? (OTV[ntur] ?? .16) : 0;
    const kir = i > 0 ? s.bosh - ot : -1, chiq = nx ? s.oxir + not : 1e9;
    if (t < kir || t >= chiq) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible'; const lt = Math.max(0, t - s.bosh);
    kamera(kam, s, lt);
    const r = T[s.tur].upd(kam, lt, s); if (r && r.then) P.push(r);
    let tf = '', op = 1, bl = 0, cp = '';
    if (i > 0 && t < s.bosh + ot && ot > 0) { const k = eio((t - kir) / (2 * ot));
      if (tur === 'whip') { tf = 'translateX(' + W * (1 - k) + 'px)'; bl = (1 - k) * 40; } else if (tur === 'fade') op = k; else if (tur === 'zoom') { tf = 'scale(' + lr(.7, 1, k) + ')'; op = k; bl = (1 - k) * 20; }
      else if (tur === 'doira') cp = 'circle(' + (k * 120) + '% at ' + (s.doira_x ?? 50) + '% ' + (s.doira_y ?? 50) + '%)'; else if (tur === 'parda') tf = 'translateY(' + H * (1 - k) + 'px)';
      else if (tur === 'glitch') { tf = 'translateX(' + (rnd(t * 99) - .5) * 80 * (1 - k) + 'px)'; el.style.filter = 'hue-rotate(' + (1 - k) * 90 + 'deg) saturate(' + (1 + (1 - k) * 2) + ')'; } }
    if (nx && t > s.oxir - not && not > 0) { const k = eio((t - (s.oxir - not)) / (2 * not));
      if (ntur === 'whip') { tf = 'translateX(' + (-W * k) + 'px)'; bl = k * 40; } else if (ntur === 'fade') op = 1 - k; else if (ntur === 'zoom') { tf = 'scale(' + lr(1, 2.2, k) + ')'; op = 1 - k; bl = k * 24; } else if (ntur === 'parda') tf = 'translateY(' + (-H * .25 * k) + 'px)'; }
    if ((tur === 'flash' || s.chaqnash) && t >= s.bosh && t < s.bosh + .14) fl = Math.max(fl, 1 - (t - s.bosh) / .14);
    el.style.transform = tf; el.style.opacity = op; el.style.clipPath = cp; if (tur !== 'glitch' || t >= s.bosh + ot) el.style.filter = bl > .5 ? 'blur(' + bl + 'px)' : ''; el.style.zIndex = i;
  });
  flash.style.opacity = fl * .85;
  // ustqatlamlar: mavzu + sahna sozlamasi
  const akt = S.find(({ s }) => t >= s.bosh && t < s.oxir) || S[S.length - 1]; const ust = akt.s.ust || M.ust;
  UQ.donador.style.opacity = ust.includes('donador') ? (C.donador ?? .2) : 0; UQ.donador.style.backgroundPosition = Math.floor(rnd(t * 30) * 270) + 'px ' + Math.floor(rnd(t * 31 + 5) * 480) + 'px';
  UQ.vinyetka.style.opacity = ust.includes('vinyetka') ? 1 : 0;
  UQ.chiroq.style.opacity = ust.includes('chiroq') ? 1 : 0; UQ.chiroq.style.backgroundPosition = (50 + Math.sin(t * .35) * 8) + '% ' + (38 + Math.cos(t * .3) * 5) + '%';
  UQ.jalyuzi.style.opacity = ust.includes('jalyuzi') ? .38 : 0; UQ.jalyuzi.style.backgroundPosition = (t * 6) + 'px 0';
  UQ.nur.style.opacity = ust.includes('nur') ? .22 + .1 * Math.sin(t * .8) : 0; UQ.nur.style.transform = 'translate(' + Math.sin(t * .4) * 120 + 'px,' + Math.cos(t * .3) * 80 + 'px)';
  // subtitr
  const ch = C._sub.find((c) => t >= c.b && t < c.o);
  const sy = akt.s.sub_y ?? C.sub_y; if (sy != null) sub.style.top = sy + 'px'; // v3: subtitr joyi (kadr obyektini yopmasin)
  const kin = (akt.s.subtitr_uslub || C.subtitr_uslub) === 'kinetik'; sub.className = kin ? 'kin' : '';
  if (!ch || (akt && akt.s.subtitr === false)) sub.innerHTML = '';
  else if (kin) subKinetik(ch, t, (akt.s.subtitr_rang || (['rasm', 'klip', 'xarita'].includes(akt.s.tur) ? 'oq' : 'qora')) === 'oq');
  else { sub.innerHTML = ch.w.map((w) => (t >= w.b && t < w.o ? '<b>' + w.s + '</b>' : w.s)).join(' '); const a = t - ch.b; sub.style.transform = 'scale(' + lr(1.12, 1, eo(a / .15)) + ')'; }
  return Promise.all(P);
};
window.tayyor = Promise.all([document.fonts.ready, ...[...document.images].map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r; }))), ...[...document.querySelectorAll('video')].map((v) => (v.readyState >= 2 ? 1 : new Promise((r) => { v.onloadeddata = v.onerror = r; })))]);
`;

async function main() {
  for (const s of C.sahnalar) {
    if (s.tur === 'xarita') { const x = await xaritaSvg(s); s._svg = x.svg; s._L = x.L; s._fx = x.fx; s._fy = x.fy; }
  }
  const cfg = { ...C, _sub: subtitrlar() };
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body><div id="ekran"></div><div id="sub"></div><script>window.CFG=${JSON.stringify(cfg)}</script><script>${RUNTIME}</script></body></html>`;
  const hp = join(DIR, '.motion.html'); writeFileSync(hp, html);
  const pw = await import(req.resolve('playwright-core')); const chromium = pw.chromium || pw.default.chromium;
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-web-security'] });
  const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const xatolar = []; pg.on('pageerror', (e) => xatolar.push(String(e))); pg.on('console', (m) => m.type() === 'error' && xatolar.push(m.text()));
  await pg.goto('file://' + hp); await pg.evaluate(() => window.tayyor); await pg.waitForTimeout(300);
  const kadr = async (t) => { const er = await pg.evaluate(async (t) => { try { await window.render(t); return null; } catch (e) { return String(e.stack); } }, t); if (er) throw new Error('t=' + t + ' ' + er); return pg.screenshot({ type: 'jpeg', quality: 92 }); };
  const D = C.davomiylik || Math.max(...C.sahnalar.map((s) => s.oxir));
  if (args.includes('--kadr')) { const t = +args[args.indexOf('--kadr') + 1]; writeFileSync(join(DIR, `kadr_${t}.jpg`), await kadr(t)); }
  else if (args.includes('--varaq')) {
    mkdirSync(join(DIR, '.varaq'), { recursive: true }); const fl = [];
    for (const s of C.sahnalar) for (const f of [0.15, 0.5, 0.92]) { const t = s.bosh + (s.oxir - s.bosh) * f; const p = join(DIR, '.varaq', `${String(fl.length).padStart(2, '0')}.jpg`); writeFileSync(p, await kadr(t)); fl.push(p); }
    const cols = 6, rows = Math.ceil(fl.length / cols);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', join(DIR, '.varaq', '%02d.jpg'), '-vf', `scale=${W / 4}:-1,tile=${cols}x${rows}:padding=8:color=0x202020`, '-frames:v', '1', join(DIR, 'varaq.jpg')]);
  } else {
    const out = resolve(DIR, C.chiqish || cfgPath.replace(/\.json$/, '.mp4')), vid = out.replace(/\.mp4$/, '.video.mp4');
    const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '14M', '-bufsize', '28M', '-pix_fmt', 'yuv420p', vid], { stdio: ['pipe', 'inherit', 'inherit'] });
    const N = Math.ceil(D * FPS); const t0 = Date.now();
    for (let i = 0; i < N; i++) { const buf = await kadr(i / FPS); if (!p.stdin.write(buf)) await new Promise((r) => p.stdin.once('drain', r)); if (i % 150 === 0) console.log(`kadr ${i}/${N} · ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
    p.stdin.end(); await new Promise((r) => p.on('close', r));
    // ovoz: hikoyachi + musiqa (ovoz ostida pasayadi) + SFX
    const inp = ['-i', vid]; const fl = []; let n = 1; const mix = [];
    if (C.ovoz) { inp.push('-i', ff(C.ovoz)); fl.push(`[${n}:a]aresample=48000,adelay=${Math.round((C.ovoz_bosh || 0) * 1000)}|${Math.round((C.ovoz_bosh || 0) * 1000)},apad[v0]`); n++; }
    if (C.musiqa) { inp.push('-stream_loop', '-1', '-i', ff(C.musiqa.fayl)); fl.push(`[${n}:a]aresample=48000,atrim=start=${C.musiqa.bosh || 0},asetpts=PTS-STARTPTS,volume=${C.musiqa.vol ?? 0.22},afade=t=in:d=0.6,afade=t=out:st=${(D - 1.5).toFixed(2)}:d=1.5[m0]`); n++; }
    if (C.ovoz && C.musiqa) { fl.push(`[v0]asplit[v1][vk]`, `[m0][vk]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=350[m1]`); mix.push('[v1]', '[m1]'); }
    else { if (C.ovoz) mix.push('[v0]'); if (C.musiqa) mix.push('[m0]'); }
    for (const [i, x] of (C.sfx || []).entries()) { inp.push('-i', ff(x.fayl)); const ms = Math.round(x.t * 1000); fl.push(`[${n}:a]aresample=48000,volume=${x.vol ?? 0.5},adelay=${ms}|${ms}[s${i}]`); mix.push(`[s${i}]`); n++; }
    if (mix.length) {
      fl.push(`${mix.join('')}amix=inputs=${mix.length}:duration=longest:normalize=0,atrim=0:${D.toFixed(2)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inp, '-filter_complex', fl.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', D.toFixed(2), '-movflags', '+faststart', out]);
    } else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', vid, '-c', 'copy', '-movflags', '+faststart', out]);
    console.log('TAYYOR', out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  if (xatolar.length) console.log('SAHIFA XATOLARI:', xatolar.slice(0, 5));
  await b.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
