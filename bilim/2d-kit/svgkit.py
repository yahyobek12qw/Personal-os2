# Studiya 2D: SVG yordamchilari (barcha loyihalar uchun)
import math, random
W, H = 1080, 1920


def svg(nom, w, h, ichi, defs=''):
    open(nom, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{ichi}</svg>')


def lg(id, stops, x2=0, y2=1):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in stops)
    return f'<linearGradient id="{id}" x1="0" y1="0" x2="{x2}" y2="{y2}">{s}</linearGradient>'


def rg(id, stops, cx=.5, cy=.5, r=.5):
    s = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
    return f'<radialGradient id="{id}" cx="{cx}" cy="{cy}" r="{r}">{s}</radialGradient>'


# qog'oz donadorligi va qo'lda chizilgan chiziq (siyoh tebranishi)
DON = '<filter id="don" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>'
QOL = '<filter id="qol"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>'


def dog(n, w, h, rang, a0, a1, r0, r1, seed=1):
    r = random.Random(seed); s = ''
    for _ in range(n):
        s += f'<circle cx="{r.uniform(0, w):.0f}" cy="{r.uniform(0, h):.0f}" r="{r.uniform(r0, r1):.0f}" fill="{rang}" opacity="{r.uniform(a0, a1):.3f}"/>'
    return s


def qogoz(w=W, h=H, asos='#ead9b4', chet='#b8935a', seed=1):
    d = rg('qq', [(0, asos, 1), (.75, asos, 1), (1, chet, 1)], .5, .45, .75) + DON
    s = f'<rect width="{w}" height="{h}" fill="url(#qq)"/>' + dog(16, w, h, '#8a6a3a', .015, .04, 160, 420) + f'<rect width="{w}" height="{h}" filter="url(#don)"/>'
    return s, d


def yulduzlar(n, w, h, seed=2, r0=1, r1=3.5):
    r = random.Random(seed)
    return ''.join(f'<circle cx="{r.uniform(0, w):.0f}" cy="{r.uniform(0, h):.0f}" r="{r.uniform(r0, r1):.1f}" fill="#fff6dc" opacity="{r.uniform(.35, 1):.2f}"/>' for _ in range(n))
