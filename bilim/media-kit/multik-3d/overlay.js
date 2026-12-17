// Umumiy matn qatlami: sarlavha, bob, karaoke subtitr, 3D/2D ga bog'langan yorliqlar, HUD
(function () {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const expoOut = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
  const backOut = (x) => { const c = 1.7; x = cl(x); return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const win = (t, t0, t1, fi = 0.3, fo = 0.2) => cl((t - t0) / fi) * cl((t1 - t) / fo);
  function el(tag, cls, parent, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; }
  const S = {};
  function init(cfg) {
    S.cfg = cfg;
    const ov = document.getElementById('ov');
    el('div', 'vig', ov);
    // don (grain)
    const g = document.createElement('canvas'); g.width = g.height = 512; g.className = 'grain';
    const gx = g.getContext('2d'); const id = gx.createImageData(512, 512);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < id.data.length; i += 4) { const v = rnd() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    gx.putImageData(id, 0, 0); g.style.width = g.style.height = '2160px'; g.style.backgroundSize = '512px';
    S.grain = g; ov.appendChild(g);
    el('div', 'grad-top', ov); el('div', 'grad-bot', ov);
    el('div', 'brand', ov, cfg.brand || 'INKFRAME');
    S.chap = el('div', 'chap', ov); S.chip = el('div', 'chip', ov);
    S.title = el('div', 'title', ov);
    S.temp = el('div', 'temp', ov, '<div class="bar"><b></b></div><span></span>');
    S.cap = el('div', 'cap', ov);
    S.labs = (cfg.labels || []).map((L) => {
      const d = el('div', 'lab ' + (L.cls || ''), ov);
      if (L.ring) { d.innerHTML = '<div class="ring"></div>'; }
      else d.innerHTML = '<svg width="10" height="10"><line stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle r="9" fill="#fff"/></svg><div class="txt">' + L.text + '</div>';
      return d;
    });
    S.endq = el('div', 'endq', ov);
    S.lastTitle = -1; S.lastPhrase = -1;
  }
  function setTitle(i) {
    if (S.lastTitle === i) return; S.lastTitle = i;
    S.title.innerHTML = i < 0 ? '' : S.cfg.titles[i].lines.map((l) => '<span class="ln"><span>' + l + '</span></span>').join('');
  }
  function update(t, P) {
    const c = S.cfg;
    S.grain.style.transform = `translate(${(Math.sin(t * 91.7) * 400) | 0}px,${(Math.cos(t * 57.3) * 400) | 0}px)`;
    // bob yorlig'i
    const ch = (c.chapters || []).find((x) => t >= x.t0 && t < x.t1);
    if (ch) { S.chap.innerHTML = '<span class="dot"></span>' + ch.txt; const a = win(t, ch.t0, ch.t1, 0.25, 0.15); S.chap.style.opacity = a; S.chap.style.transform = `translateX(${(1 - expoOut(cl((t - ch.t0) / 0.4))) * -40}px)`; } else S.chap.style.opacity = 0;
    const cp = (c.chips || []).find((x) => t >= x.t0 && t < x.t1);
    if (cp) { S.chip.textContent = cp.txt; S.chip.style.background = cp.bg || '#D8342B'; const k = backOut(cl((t - cp.t0) / 0.35)); S.chip.style.opacity = win(t, cp.t0, cp.t1, 0.12, 0.15); S.chip.style.transform = `scale(${0.6 + 0.4 * k})`; S.chip.style.transformOrigin = 'left center'; } else S.chip.style.opacity = 0;
    // sarlavha
    const ti = (c.titles || []).findIndex((x) => t >= x.t0 && t < x.t1);
    setTitle(ti);
    if (ti >= 0) {
      const T = c.titles[ti];
      [...S.title.querySelectorAll('.ln>span')].forEach((s, j) => { const k = expoOut(cl((t - T.t0 - j * 0.09) / 0.5)); s.style.transform = `translateY(${(1 - k) * 110}%)`; });
      const out = cl((T.t1 - t) / 0.2); S.title.style.opacity = out; S.title.style.transform = `translateY(${(1 - out) * -24}px)`;
      S.title.style.top = (T.top || 345) + 'px';
    }
    // termometr
    const tp = c.temp;
    if (tp && t >= tp.t0 && t < tp.t1) {
      let v = tp.keys[0][1];
      for (let i = 0; i < tp.keys.length - 1; i++) { const [a, va] = tp.keys[i], [b, vb] = tp.keys[i + 1]; if (t >= a && t <= b) { const u = cl((t - a) / (b - a)); v = va + (vb - va) * (u * u * (3 - 2 * u)); } if (t > b) v = vb; }
      const r = Math.round(v); S.temp.querySelector('span').textContent = (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + '°C';
      const f = cl((v + 8) / 20); const b = S.temp.querySelector('b'); b.style.height = (20 + f * 80) + '%'; b.style.background = v > 0 ? '#F2C14E' : '#7CC8FF';
      S.temp.style.opacity = win(t, tp.t0, tp.t1, 0.3, 0.2); S.temp.style.borderColor = v > 0 ? 'rgba(255,255,255,.18)' : 'rgba(124,200,255,.8)';
    } else S.temp.style.opacity = 0;
    // yorliqlar
    (c.labels || []).forEach((L, i) => {
      const d = S.labs[i];
      if (t < L.t0 - 0.01 || t > L.t1 + 0.01) { d.style.opacity = 0; return; }
      const p = P(L.anchor); if (!p) { d.style.opacity = 0; return; }
      d.style.opacity = win(t, L.t0, L.t1, 0.08, 0.15);
      d.style.transform = `translate(${p.x}px,${p.y}px)`;
      if (L.ring) {
        const r = (L.r || 60) * (1 + 0.08 * Math.sin((t - L.t0) * 7)); const k = backOut(cl((t - L.t0) / 0.35));
        const rg = d.firstChild; const rr = r * (0.3 + 0.7 * k);
        rg.style.width = rg.style.height = rr * 2 + 'px'; rg.style.left = rg.style.top = -rr - 5 + 'px';
        return;
      }
      const u = expoOut(cl((t - L.t0) / 0.3)); const v = backOut(cl((t - L.t0 - 0.18) / 0.3));
      const tx = d.querySelector('.txt'); const w = tx.offsetWidth, h = tx.offsetHeight;
      let bx = p.x + (L.dx < 0 ? L.dx - w : L.dx), by = p.y + L.dy - h / 2;
      bx = cl(bx, 48, 1032 - w); by = cl(by, 665, 1180 - h);
      const ex = (L.dx < 0 ? bx + w : bx) - p.x, ey = by + h / 2 - p.y;
      const ln = d.querySelector('line'); ln.setAttribute('x1', 0); ln.setAttribute('y1', 0); ln.setAttribute('x2', ex * u); ln.setAttribute('y2', ey * u);
      tx.style.left = (bx - p.x) + 'px'; tx.style.top = (by - p.y) + 'px';
      tx.style.transform = `scale(${v})`; tx.style.transformOrigin = L.dx < 0 ? 'right center' : 'left center'; tx.style.opacity = cl(v * 1.5);
    });
    // karaoke subtitr
    const V = window.VO; const W = V.words; let pi = -1;
    for (let i = 0; i < V.phrases.length; i++) {
      const [a, b] = V.phrases[i]; const s = W[a].s - 0.08; const nx = V.phrases[i + 1] ? W[V.phrases[i + 1][0]].s - 0.08 : 99;
      const e = Math.min(nx, W[b - 1].e + 0.45); if (t >= s && t < e) pi = i;
    }
    if (pi !== S.lastPhrase) { S.lastPhrase = pi; S.cap.innerHTML = pi < 0 ? '' : W.slice(V.phrases[pi][0], V.phrases[pi][1]).map((w) => '<span>' + w.w + '</span>').join(' '); }
    if (pi >= 0) {
      const [a] = V.phrases[pi];
      [...S.cap.children].forEach((sp, j) => {
        const w = W[a + j]; const act = t >= w.s - 0.04 && t < w.e + 0.04; const done = t >= w.s - 0.04;
        sp.style.color = act ? '#F2C14E' : done ? '#fff' : 'rgba(255,255,255,.38)';
        const k = act ? backOut(cl((t - w.s + 0.04) / 0.18)) : 1; sp.style.transform = `scale(${act ? 0.92 + 0.12 * k : 1})`;
      });
      const s0 = W[a].s - 0.08; const k = expoOut(cl((t - s0) / 0.25)); S.cap.style.opacity = k; S.cap.style.transform = `translateY(${(1 - k) * 24}px)`;
    }
    const eq = c.endq; if (eq && t >= eq.t0) { S.endq.textContent = eq.txt; S.endq.style.opacity = win(t, eq.t0, 99, 0.35, 0.1); } else S.endq.style.opacity = 0;
  }
  window.OV = { init, update };
})();
