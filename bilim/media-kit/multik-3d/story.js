// Ssenariy: «The tiny hole under a padlock» — 15 s, 2D va 3D uchun umumiy matn rejasi
window.STORY = {
  brand: 'INKFRAME',
  titles: [
    { t0: 0.12, t1: 2.48, lines: ['This <i>tiny</i>', 'hole'] },
    { t0: 2.55, t1: 3.98, lines: ['is <i class="red">not</i> a', 'keyhole'] },
    { t0: 9.15, t1: 10.88, lines: ['It’s a', '<i class="blue">drain</i>'] },
    { t0: 11.3, t1: 13.66, lines: ['Stuck?', '<i>Oil</i> goes here'] },
    { t0: 13.74, t1: 15.3, lines: ['Now check', '<i>yours.</i>'] },
  ],
  chapters: [
    { t0: 0.12, t1: 3.98, txt: '01 · THE HOLE' },
    { t0: 4.02, t1: 5.38, txt: '02 · THE PROBLEM' },
    { t0: 9.15, t1: 10.88, txt: '03 · THE FIX' },
    { t0: 10.95, t1: 13.66, txt: '04 · BONUS' },
  ],
  chips: [{ t0: 5.42, t1: 9.08, txt: 'IF IT HAD NO HOLE', bg: '#D8342B' }],
  temp: { t0: 4.02, t1: 9.1, keys: [[4.0, 6], [7.85, 6], [8.45, -5], [9.1, -5]] },
  labels: [
    { t0: 0.35, t1: 2.45, anchor: 'hole', ring: true, r: 62 },
    { t0: 2.62, t1: 3.98, anchor: 'keyway', text: 'KEYHOLE', cls: 'white', dx: -60, dy: -200 },
    { t0: 2.8, t1: 3.98, anchor: 'hole', text: 'NOT A KEYHOLE', cls: '', dx: -30, dy: -300 },
    { t0: 4.3, t1: 5.38, anchor: 'top', text: 'WATER GETS IN', cls: 'blue', dx: 70, dy: -220 },
    { t0: 5.62, t1: 9.05, anchor: 'hole', text: 'PLUGGED', cls: 'red', dx: -90, dy: -135 },
    { t0: 6.86, t1: 7.95, anchor: 'pins', text: 'RUST', cls: 'red', dx: 190, dy: -190 },
    { t0: 8.05, t1: 9.08, anchor: 'water', text: 'ICE', cls: 'blue', dx: 90, dy: -230 },
    { t0: 9.5, t1: 10.9, anchor: 'hole', text: 'WATER OUT', cls: 'blue', dx: 110, dy: 170 },
    { t0: 12.45, t1: 13.66, anchor: 'hole', text: 'OIL HERE', cls: '', dx: -300, dy: 150 },
  ],
  endq: { t0: 13.85, txt: 'Ever noticed it? ↓' },
};
