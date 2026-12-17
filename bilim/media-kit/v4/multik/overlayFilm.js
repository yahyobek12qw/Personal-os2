// Film matn qatlami (B uslubi): bitta matn qatlami — sarlavha ovozni takrorlaydi; yorliq ≤ 1 ta bir vaqtda; kun hisoblagichi
import { yorliqY, yorliqJoy, ZONA } from './zona.js';
const NS = 'http://www.w3.org/2000/svg';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)); const eo = (x) => { x = cl(x); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); };
const back = (x) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.18) => cl((t - a) / fi) * cl((b - t) / fo);
function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; }
function svgEl(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; }
const S = {};
function init(EV, VT, END) {
  const ov = document.getElementById('ov'); ov.className = 'stB'; const T = EV.T; S.EV = EV;
  S.heads = [
    { a: -0.7, b: EV.tJam - 0.06, lines: [['Plug this', 0], ['<i>tiny</i> hole…', 0.12]] },
    { a: EV.tJam, b: EV.tWipe + 0.1, lines: [['…and your', 0], ['padlock <i class="rd">jams.</i>', 0.3]] },
    { a: T[1] - 0.05, b: T[3] - 0.1, lines: [['Rain gets in.', 0], ['<i class="cy">No way out.</i>', T[2] - T[1] + 0.05]] },
    { a: T[3] - 0.02, b: T[4] - 0.1, lines: [['The pins', 0], ['<i class="or">rust solid.</i>', 0.42]] },
    { a: T[4] - 0.02, b: T[5] - 0.08, lines: [['That hole', 0], ['is a <i class="cy">drain.</i>', 0.38]] },
    { a: T[5], b: END + 1, lines: [['Keep it', 0], ['<i>clear.</i>', 0.3]] },
  ];
  S.labels = [
    { a: T[0] + 0.72, b: EV.tJam + 0.1, anchor: 'hole', t: 'PLUGGED', c: '#ff5a4e', pos: (p) => [p.x - 150, p.y + 150] },
    { a: T[2] + 0.1, b: EV.tRust - 0.05, anchor: 'water', t: 'TRAPPED<br>WATER', c: '#39b8ff', pos: (p) => [Math.min(830, p.x + 130), p.y - 215] },
    { a: EV.tRust + 0.25, b: EV.tPop + 0.05, anchor: 'pins', t: 'RUSTY<br>PINS', c: '#ff9a5a', pos: (p) => [Math.max(215, p.x - 250), p.y - 40] },
    { a: EV.tPop + 0.35, b: EV.tBack + 0.2, anchor: 'hole', t: 'DRAIN', c: '#39b8ff', pos: (p) => [Math.min(880, p.x + 150), p.y + 120] },
  ];
  S.svg = svgEl('svg', { width: 1080, height: 1920, viewBox: '0 0 1080 1920', class: 'lines' }, ov);
  S.scan = el('div', 'scan', ov);
  S.ring = svgEl('ellipse', { fill: 'none', stroke: '#FFC857', 'stroke-width': 8 }, S.svg);
  S.labels.forEach((L) => { L.l1 = svgEl('line', { stroke: 'rgba(6,12,22,.55)', 'stroke-width': 7, 'stroke-linecap': 'round' }, S.svg); L.l2 = svgEl('line', { stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }, S.svg); L.dot = svgEl('circle', { r: 11, fill: L.c, stroke: '#fff', 'stroke-width': 4 }, S.svg); L.el = el('div', 'labB', ov, `<i style="background:${L.c}"></i>${L.t}`); });
  el('div', 'kB', ov, '<span></span>INKFRAME · THE TEST');
  S.day = el('div', 'day', ov);
  S.head = el('div', 'hB', ov); S.cur = -1;
}
function update(t, P, st) {
  const EV = S.EV;
  const hi = S.heads.findIndex((h) => t >= h.a && t < h.b);
  if (hi !== S.cur) { S.cur = hi; S.head.innerHTML = hi < 0 ? '' : S.heads[hi].lines.map((l) => `<span class="ln"><span>${l[0]}</span></span>`).join(''); }
  if (hi >= 0) { const h = S.heads[hi]; [...S.head.querySelectorAll('.ln>span')].forEach((s, j) => { const k = eo((t - h.a - h.lines[j][1]) / 0.42); s.style.transform = `translateY(${(1 - k) * 112}%)`; }); const out = cl((h.b - t) / 0.12); S.head.style.opacity = out; }
  // teshik halqasi (hook)
  const rw = win(t, 0.12, EV.T[0] + 0.5, 0.2, 0.12); const hp = P('hole'); const pr = 1 + 0.07 * Math.sin(t * 9); const k = back(cl((t - 0.12) / 0.35));
  S.ring.setAttribute('cx', hp.x); S.ring.setAttribute('cy', hp.y); S.ring.setAttribute('rx', Math.max(0, 74 * pr * k)); S.ring.setAttribute('ry', Math.max(0, 44 * pr * k)); S.ring.setAttribute('opacity', rw);
  S.labels.forEach((L) => {
    const o = win(t, L.a, L.b, 0.1, 0.15); L.el.style.opacity = o; for (const e of [L.l1, L.l2, L.dot]) e.setAttribute('opacity', o); if (o <= 0) return;
    const p = P(L.anchor); const J = yorliqJoy(p, L.el.offsetWidth || 220, L.el.offsetHeight || 80, window.KADR && window.KADR.box); const x2 = J.x, y2 = J.y; const u = eo((t - L.a) / 0.3), v = back(cl((t - L.a - 0.12) / 0.3));
    for (const ln of [L.l1, L.l2]) { ln.setAttribute('x1', p.x); ln.setAttribute('y1', p.y); ln.setAttribute('x2', p.x + (x2 - p.x) * u); ln.setAttribute('y2', p.y + (y2 - p.y) * u); }
    L.dot.setAttribute('cx', p.x); L.dot.setAttribute('cy', p.y);
    const left = J.chap; L.el.style.left = x2 + 'px'; L.el.style.top = y2 + 'px'; L.el.style.transform = `translate(${left ? '-100%' : '0'},-50%) scale(${v})`; L.el.style.transformOrigin = left ? 'right center' : 'left center';
  });
  // kun hisoblagichi
  const dO = win(t, EV.tWipe + 0.35, EV.tPop + 0.25, 0.25, 0.2); S.day.style.opacity = dO;
  const n = 1 + Math.round(29 * cl((t - EV.tRise0) / (EV.tRust + 0.7 - EV.tRise0))); S.day.innerHTML = `<small>DAY</small>${n}`; S.day.classList.toggle('hot', n >= 30);
  // skaner chizig'i
  if (st.scan) { const a = P('scanA', st.sweep), b = P('scanB', st.sweep); S.scan.style.opacity = 1; S.scan.style.left = (a.x + b.x) / 2 - 4 + 'px'; S.scan.style.top = a.y - 20 + 'px'; S.scan.style.height = b.y - a.y + 40 + 'px'; } else S.scan.style.opacity = 0;
}
export const OVF = { init, update };
