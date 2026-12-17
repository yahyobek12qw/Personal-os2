// mono-kit.js — «Mono hikoyalar» loyihasi uchun 2D chiziqli (oq-qora) sahna kiti (2026-12-13).
// Bitta HTML sahifa: 1080×1920 SVG, qog'oz fon, qora siyoh chiziqlar, bitta qizil urg'u.
// Render: bilim/media-kit/v5/render5.js bilan bir xil shartnoma — window.READY va window.setT(t).
//
// Ishlatish (namuna.html ga qarang):
//   MONO.sahnalar([{ bosh: 0, oxir: 4.2, kamera: {z0:1.15, z1:1, x0:0, x1:0, y0:0, y1:-40}, chiz: (p, t) => svgMatn, yozuv: "…" }, …]);
//   p — sahna ichidagi ulush (0…1), t — butun videodagi soniya. chiz() SVG qatorini qaytaradi.
// Yordamchilar: MONO.odam(), MONO.divan(), MONO.stol(), MONO.eshik(), MONO.telefon(), MONO.devor(), MONO.pufak(), MONO.yurak()
// Har bir shakl `yoz` (0…1) parametrini oladi — chiziq «qo'lda chizilayotgandek» paydo bo'ladi (stroke-dashoffset).
(function () {
  const W = 1080, H = 1920;
  const RANG = { qogoz: "#F3EFE6", siyoh: "#141414", xira: "#9A958B", urgu: "#D7263D" };
  const CH = 7; // asosiy chiziq qalinligi
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
  const lerp = (a, b, k) => a + (b - a) * k;

  // Chiziq: yoz=0 — ko'rinmaydi, yoz=1 — to'liq. pathLength=1 bilan dash hisoblash shart emas.
  const yol = (d, o = {}) => {
    const y = o.yoz == null ? 1 : clamp(o.yoz);
    if (y <= 0) return "";
    const dash = y < 1 ? ` pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${1 - y}"` : ""; // to'liq chiziqda dash yo'q (rasterlashtirgichlar uchun ham xavfsiz)
    return `<path d="${d}"${dash} fill="${o.fill || "none"}" stroke="${o.rang || RANG.siyoh}" stroke-width="${o.ch || CH}" stroke-linecap="round" stroke-linejoin="round" ${o.extra || ""}/>`;
  };

  // Yuz ifodalari (bosh markazi 0,0; radius r)
  function yuz(ifoda, r, rang) {
    const k = r / 60, s = (v) => v * k;
    const koz = (x, y, tur) => tur === "yumuq" ? `M${s(x - 9)},${s(y)} q${s(9)},${s(6)} ${s(18)},0` : `M${s(x)},${s(y - 4)} l0,${s(9)}`;
    let d = "";
    switch (ifoda) {
      case "xafa": d = `${koz(-20, -6)} ${koz(20, -6)} M${s(-18)},${s(28)} q${s(18)},${s(-12)} ${s(36)},0 M${s(-30)},${s(-24)} l${s(16)},${s(6)} M${s(30)},${s(-24)} l${s(-16)},${s(6)}`; break;
      case "jahl": d = `${koz(-20, -4)} ${koz(20, -4)} M${s(-16)},${s(26)} l${s(32)},0 M${s(-32)},${s(-28)} l${s(20)},${s(12)} M${s(32)},${s(-28)} l${s(-20)},${s(12)}`; break;
      case "kulgu": d = `${koz(-20, -6, "yumuq")} ${koz(20, -6, "yumuq")} M${s(-22)},${s(18)} q${s(22)},${s(22)} ${s(44)},0`; break;
      case "hayron": d = `${koz(-20, -8)} ${koz(20, -8)} M${s(0)},${s(28)} m${s(-7)},0 a${s(7)},${s(9)} 0 1,0 ${s(14)},0 a${s(7)},${s(9)} 0 1,0 ${s(-14)},0 M${s(-30)},${s(-30)} q${s(10)},${s(-8)} ${s(20)},0 M${s(30)},${s(-30)} q${s(-10)},${s(-8)} ${s(-20)},0`; break;
      case "charchoq": d = `${koz(-20, -4, "yumuq")} ${koz(20, -4, "yumuq")} M${s(-14)},${s(26)} l${s(28)},0`; break;
      default: d = `${koz(-20, -6)} ${koz(20, -6)} M${s(-16)},${s(24)} q${s(16)},${s(6)} ${s(32)},0`; // xotirjam
    }
    return `<path d="${d}" fill="none" stroke="${rang}" stroke-width="${Math.max(4, CH * 0.75)}" stroke-linecap="round"/>`;
  }

  // Odam: oddiy chiziqli figura. jins: "e" (erkak, kalta soch) | "a" (ayol, ro'mol/uzun soch).
  // poz: "tik" | "otir" | "egilgan" ; qol: "pastda" | "kokrak" (qo'l qovushtirgan) | "uzat" (oldinga cho'zgan) | "yuz" (yuzini yopgan) | "telefon"
  // yon: 1 (o'ngga qaraydi) | -1 (chapga). s: o'lcham (1 = bo'yi ~560 px). urgu: true — figura qizil.
  function odam(o = {}) {
    const x = o.x ?? W / 2, y = o.y ?? 1400, s = o.s ?? 1, yon = o.yon ?? 1, poz = o.poz || "tik", qol = o.qol || "pastda";
    const rang = o.urgu ? RANG.urgu : (o.rang || RANG.siyoh), yz = o.yoz ?? 1;
    const r = 60, otir = poz === "otir", eg = poz === "egilgan";
    const bo = otir ? -330 : -500; // bosh markazi (oyoq ostidan)
    const egX = eg ? 40 : 0;
    const bx = egX, by = bo + (eg ? 30 : 0);
    const yelka = by + r + 40, bel = otir ? -150 : -230;
    const parts = [];
    // bosh
    parts.push(yol(`M${bx + r},${by} a${r},${r} 0 1,0 ${-2 * r},0 a${r},${r} 0 1,0 ${2 * r},0`, { yoz: yz * 1.6, rang }));
    if (o.jins === "a") parts.push(yol(`M${bx - r - 8},${by + 10} q${-6},${-r - 30} ${r + 8},${-r - 22} q${r + 14},${8} ${r + 8},${r + 32} l${-6},${70}`, { yoz: yz * 1.4 - 0.2, rang }));
    else parts.push(yol(`M${bx - r + 6},${by - 22} q${r - 6},${-r + 2} ${2 * r - 12},0`, { yoz: yz * 1.4 - 0.2, rang }));
    // tana
    parts.push(yol(`M${bx * 0.6},${by + r} L${egX * 0.3},${bel}`, { yoz: yz * 1.5 - 0.3, rang }));
    // oyoqlar
    if (otir) parts.push(yol(`M0,${bel} l${110 * yon},0 l0,150 M0,${bel} l${90 * yon},10 l0,140`, { yoz: yz * 1.5 - 0.4, rang }));
    else parts.push(yol(`M0,${bel} L-55,0 M0,${bel} L55,0`, { yoz: yz * 1.5 - 0.4, rang }));
    // qo'llar
    const ya = `${bx * 0.6},${yelka}`;
    const q = {
      pastda: `M${ya} l-70,170 M${ya} l70,170`,
      kokrak: `M${ya} l-60,60 l120,10 M${ya} l60,60 l-120,10`,
      uzat: `M${ya} l${-40 * yon},150 M${ya} l${170 * yon},-20`,
      yuz: `M${ya} l-70,40 l${50},-120 M${ya} l70,40 l-50,-120`,
      telefon: `M${ya} l-60,160 M${ya} l${70 * yon},70 l${-10 * yon},-90`,
    }[qol] || `M${ya} l-70,170 M${ya} l70,170`;
    parts.push(yol(q, { yoz: yz * 1.5 - 0.5, rang }));
    if (qol === "telefon") parts.push(`<rect x="${bx * 0.6 + 50 * yon - 18}" y="${yelka - 70}" width="36" height="62" rx="6" fill="${RANG.siyoh}" opacity="${clamp(yz * 2 - 1)}"/>`);
    // yuz (chiziqlar tugagach paydo bo'ladi)
    if (yz > 0.85 && qol !== "yuz") parts.push(`<g transform="translate(${bx + 8 * yon},${by})" opacity="${clamp((yz - 0.85) / 0.15)}">${yuz(o.ifoda, r, rang)}</g>`);
    return `<g transform="translate(${x},${y}) scale(${s})">${parts.join("")}</g>`;
  }

  // Buyumlar — hammasi bir xil siyoh chizig'ida
  const divan = (o = {}) => `<g transform="translate(${o.x ?? W / 2},${o.y ?? 1400}) scale(${o.s ?? 1})">${yol("M-330,0 l0,-170 q0,-40 40,-40 l580,0 q40,0 40,40 l0,170 M-330,-90 l660,0 M-300,0 l0,40 M300,0 l0,40", { yoz: o.yoz, rang: o.rang })}</g>`;
  const stol = (o = {}) => `<g transform="translate(${o.x ?? W / 2},${o.y ?? 1400}) scale(${o.s ?? 1})">${yol("M-260,-230 l520,0 M-220,-230 l0,230 M220,-230 l0,230", { yoz: o.yoz, rang: o.rang })}</g>`;
  const eshik = (o = {}) => `<g transform="translate(${o.x ?? W / 2},${o.y ?? 1400}) scale(${o.s ?? 1})">${yol("M-140,0 l0,-620 l280,0 l0,620 M90,-300 l0,30", { yoz: o.yoz, rang: o.rang })}</g>`;
  const telefon = (o = {}) => `<g transform="translate(${o.x ?? W / 2},${o.y ?? 900}) scale(${o.s ?? 1})">${yol("M-150,-280 q0,-30 30,-30 l240,0 q30,0 30,30 l0,560 q0,30 -30,30 l-240,0 q-30,0 -30,-30 z M-40,240 l80,0", { yoz: o.yoz, rang: o.rang })}</g>`;
  // Devor: n ta g'isht (urg'u rangida) — «orada devor o'smoqda» metaforasi
  function devor(o = {}) {
    const x = o.x ?? W / 2, y = o.y ?? 1400, n = Math.max(0, Math.floor(o.n ?? 6)), gw = 110, gh = 54;
    let g = "";
    for (let i = 0; i < n; i++) { const qator = Math.floor(i / 2), ust = i % 2; g += `<rect x="${x - gw + ust * gw + (qator % 2 ? -gw / 2 : 0) + 4}" y="${y - (qator + 1) * gh + 4}" width="${gw - 8}" height="${gh - 8}" fill="none" stroke="${RANG.urgu}" stroke-width="${CH}" rx="4"/>`; }
    return g;
  }
  // Pufakcha (fikr/gap): matn ichida, kesib qo'yiladi
  const pufak = (o = {}) => {
    const x = o.x ?? W / 2, y = o.y ?? 700, w = o.w ?? 520, h = o.h ?? 180;
    return `<g opacity="${clamp(o.yoz ?? 1)}">${yol(`M${x - w / 2 + 30},${y - h / 2} l${w - 60},0 q30,0 30,30 l0,${h - 60} q0,30 -30,30 l${-w / 2 + 90},0 l-50,60 l0,-60 l${-w / 2 + 20},0 q-30,0 -30,-30 l0,${-h + 60} q0,-30 30,-30 z`, { yoz: 1 })}<text x="${x}" y="${y + 18}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="${o.fs ?? 52}" fill="${RANG.siyoh}">${o.matn || ""}</text></g>`;
  };
  const yurak = (o = {}) => `<g transform="translate(${o.x ?? W / 2},${o.y ?? 800}) scale(${o.s ?? 1})">${yol(o.siniq ? "M0,60 C-120,-30 -90,-150 0,-90 C90,-150 120,-30 0,60 M0,-90 l-25,50 l40,20 l-20,50" : "M0,60 C-120,-30 -90,-150 0,-90 C90,-150 120,-30 0,60", { yoz: o.yoz, rang: RANG.urgu, ch: 9 })}</g>`;

  // Ekrandagi yozuv: katta qalin matn, <b>…</b> — qizil urg'u. Yuqori 288 px va pastki 480 px bo'sh (platforma interfeysi).
  function yozuv(matn, p, o = {}) {
    if (!matn) return "";
    const y0 = o.y ?? 420, fs = o.fs ?? 72, lh = fs * 1.18;
    const qatorlar = String(matn).split("\n");
    const op = clamp(p * 6) * (o.chiqish ? clamp((1 - p) * 6) : 1);
    const span = (q) => q.replace(/<b>(.*?)<\/b>/g, `<tspan fill="${RANG.urgu}">$1</tspan>`);
    return `<g opacity="${op}" transform="translate(0,${(1 - ease(clamp(p * 5))) * 24})">${qatorlar.map((q, i) => `<text x="${W / 2}" y="${y0 + i * lh}" text-anchor="middle" font-family="Inter Display, Inter, sans-serif" font-weight="900" font-size="${fs}" fill="${RANG.siyoh}" letter-spacing="-1">${span(q)}</text>`).join("")}</g>`;
  }
  // Subtitr (ovoz bilan sinxron): pastki xavfsiz chiziqdan yuqorida, 2–4 so'z
  const subtitr = (matn) => matn ? `<g><rect x="140" y="1300" width="800" height="104" rx="18" fill="${RANG.siyoh}" opacity="0.88"/><text x="${W / 2}" y="1370" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="50" fill="${RANG.qogoz}">${matn}</text></g>` : "";
  // Qog'oz doni (statik, arzon)
  const don = `<filter id="don"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.06 0"/></filter>`;

  let SAHNALAR = [], SUB = [], YORLIQ = "";
  function setT(t) {
    const s = SAHNALAR.find((x) => t >= x.bosh && t < x.oxir) || SAHNALAR[SAHNALAR.length - 1];
    if (!s) return;
    const p = clamp((t - s.bosh) / (s.oxir - s.bosh));
    const k = s.kamera || {}, e = ease(p);
    const z = lerp(k.z0 ?? 1, k.z1 ?? 1, e), dx = lerp(k.x0 ?? 0, k.x1 ?? 0, e), dy = lerp(k.y0 ?? 0, k.y1 ?? 0, e);
    const sub = SUB.find((x) => t >= x[0] && t < x[1]);
    document.getElementById("sahna").innerHTML =
      `<rect width="${W}" height="${H}" fill="${RANG.qogoz}"/>` +
      `<g transform="translate(${W / 2 + dx},${H / 2 + dy}) scale(${z}) translate(${-W / 2},${-H / 2})">${s.chiz(p, t)}</g>` +
      `<rect width="${W}" height="${H}" fill="${RANG.qogoz}" filter="url(#don)"/>` +
      (YORLIQ ? `<text x="${W / 2}" y="330" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-weight="700" font-size="30" letter-spacing="6" fill="${RANG.xira}">${YORLIQ}</text>` : "") +
      yozuv(s.yozuv, p, s.yozuvO || {}) + subtitr(sub && sub[2]);
  }
  window.MONO = {
    W, H, RANG, clamp, ease, lerp, yol, odam, divan, stol, eshik, telefon, devor, pufak, yurak, yozuv, subtitr,
    sahnalar(l, o = {}) {
      SAHNALAR = l; SUB = o.subtitr || []; YORLIQ = o.yorliq || "";
      document.body.style.margin = "0";
      document.body.innerHTML = `<svg id="svg" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${don}</defs><g id="sahna"></g></svg>`;
      window.setT = setT; setT(0);
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { window.READY = true; });
    },
  };
})();
