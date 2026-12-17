# Skill: studiya-qa — video sifat tekshiruvi, kod-video uchun (v2)

Qachon: render oldidan va yakuniy video yuborilishidan OLDIN. QA'dan o'tmagan video yuborilmaydi. Agent ovozni eshitmaydi va harakatni uzluksiz ko'rmaydi — egasiga har safar aytiladi.

## 1. Render oldidan: kadrlar varag'i (1 ta)
| Dvigatel | Varaq |
|---|---|
| 2D multfilm | `node render.mjs stills "<har kadr o'rtasi + asosiy harakatlar>"` → `python3 sheet.py` → `stills/sheet.jpg` |
| Stickman | `node render.mjs --project projects/<slug> --sheet --scale 0.5` → `build/sheets/sheet_XX.png` |

Varaqni `Read` bilan o'zing ko'r. Tuzatiladi:
- qahramon kadr chetida kesilgan yoki subtitr ostida qolgan;
- qahramon juda kichik (o'rta kadrda bosh kadr enining 15% idan kichik);
- qo'l tanani kesib o'tgan yoki cho'zilgan; buyum yuzni to'sgan;
- yaqin kadrda chetlar bo'sh;
- matn o'qilmaydi yoki o'zbekcha harf (o‘, g‘, sh, ch) buzilgan;
- janr yoki uslub ko'rinishi yo'q; ikki qahramon bir-biriga o'xshab qolgan.

## 2. Hook va ritm
- 0, 0.5, 1.0, 1.5 s kadrlar: birinchi kadrda harakat va aniq mavzu bor; qora yoki bo'sh kadr yo'q.
- Kadr uzunliklari: 2D komediyada 1–2.5 s; bir xil uzunlik ketma-ket 3 marta takrorlanmaydi.
- Hech kim qotib turmaydi: ketma-ket ikki kadrda qahramon holati farq qiladi.

## 3. Xavfsiz zona (9:16)
- 2D: yuqori 260 px (subtitr) va pastki 380 px (ilova tugmalari) da asosiy harakat yo'q.
- Subtitr 2–4 so'zli bo'laklar, ovoz bilan mos.

## 4. Quloq: ovozni o'lchash
- `ffmpeg -i v.mp4 -af ebur128=peak=true -f null -` → −14±1 LUFS, cho'qqi ≤ −1 dBTP.
- Musiqa ovozdan 11–15 dB past; ovoz ustida eshitilib qolmaydi.
- `silencedetect=noise=-45dB:d=0.8` — rejada yo'q uzun sukut yo'q.
- Sinxron: kesishlar va subtitr `ovoz.vaqt.json` satr boshlariga ±2 kadr ichida.

## 5. Yakuniy fayl
- 2D: `out/qa_sheet.jpg`; stickman: har 10 s dan bitta kadrli varaq. Qora, qotgan yoki buzilgan kadr yo'q.
- 1080×1920; 2D — 30 fps, stickman — 24 fps; H.264, yuv420p, AAC, `+faststart`.
- Davomiylik = ovoz + 0.4 s atrofida.

## 6. Egasiga hisobot (qisqa)
3–5 qator: ✅ o'tganlar, ⚠️ tuzatilganlar, ❌ qolgan kamchilik (bo'lsa, sababi bilan). Ikki urinishdan keyin ham tuzalmasa — sababi bilan egasiga.
