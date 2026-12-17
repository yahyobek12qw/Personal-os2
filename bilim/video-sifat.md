# Video sifati — namunalardan saboqlar va motion-kit v2 (egasi topshirig'i, 2026-11-21)

Egasi 9 ta namunaviy reklama/ijodiy video yubordi: «vizual juda oddiy, matnlar uslubini takomillashtir, shunday animatsiyali, o'tishli, sifatli video qil». Bu hujjat — o'sha namunalarning tahlili va har bir aralash/motion videoda bajariladigan qoidalar.

## 1. Namunalardan nima o'rgandik

| Belgi | Bizda edi (v1) | Namunalarda | Qoida |
|---|---|---|---|
| Kadr uzunligi | 5–7 s | 1,2–3 s | **o'rtacha 1,5–3 s**, 40 s da 13–18 kadr |
| Kadr ichida harakat | statik | doim: push-in, drift, parallaks | har kadrda kamera (zoom 1→1,07–1,15, siljish, mayda titrash) |
| Fon | tekis rang | tekstura + yorug'lik | qog'oz/karton/pergament, donador (grain), vinyetka, chiroq doirasi, jalyuzi soyasi, nur (light leak) |
| Matn | bir o'lcham, bir shrift | iyerarxiya: bir iborada 2–3 o'lcham va qalinlik | kichik serif/yozuv + ulkan sarlavha; kalit so'z rangli yoki markerli |
| Shrift | Montserrat | display serif (Cinzel, Playfair), og'ir grotesk (Anton, Archivo Black), mashinka (Special Elite), qo'lyozma (Caveat) | mavzuga mos jamlanma (§3) |
| Matn kirishi | fade | pop, blur, mask-up, typewriter, harf-harf sochilish, slide, drop | har so'z aytilganda chiqadi, 10 xil animatsiya |
| Bezaklar | yo'q | teg/yorliq, muhr, qizil doira, qo'lda chizilgan strelka, marker, tagchiziq | har 2–3 kadrda bitta «qo'l izi» elementi |
| O'tish | hamma joyda whip | asosan **ritmga kesish**, orasida flash, zoom-through, doira ochilishi, whip | 70% kesish, 30% effektli o'tish; effekt ma'no burilishida |
| Subtitr | oq satr pastda | so'zlar kompozitsiyaning bir qismi | **kinetik subtitr**: eng uzun so'z katta va rangli, qolganlari kichik |
| Raqamlar | matn | ulkan, sanaladi, zarb tovush bilan | `raqam` qatlami: 0→58 sanash, zarbda SFX |

Mavzular (namunalardagi 8 xil ko'rinish): neon duotone (qora + yorqin), studiya 3D kartalar, aralash media/telefon maketi, sub'ekt atrofida kinetik yozuv, editorial (oq qog'oz + serif), tekis vektor kino, eski pergament + projektor yorug'ligi + serif + kesib olingan rasmlar, kolaj/skrapbuk + jalyuzi soyasi + ulkan siqiq harflar.

## 2. Har videoda tekshiruv ro'yxati (QA)
1. Kadrlar soni ≥ davomiylik/3; birorta kadr 5 s dan uzun emas (faqat ataylab «nafas» kadri).
2. Har kadrda kamera harakati bor; kamera chetlari ko'rinmaydi (v2 avtomatik masshtablaydi).
3. Har kadrda kamida 2 o'lchamdagi matn; asosiy so'z ≥ 110 px (1080 kenglikda), mayda matn ≥ 40 px.
4. Matn ekran o'rta 70% ida (pastki 20% — kinetik subtitr va platforma tugmalari uchun).
5. 3–4 kadrda bir «qo'l izi» (teg, muhr, doira, strelka, marker).
6. Har kesishda whoosh (−0,12 s, vol 0,3), har muhr/teg/zarbda o'z SFX. Ovoz −14…−16 LUFS.
7. Fakt va raqamlar manbali (`kontent/` hujjatida manbalar).
8. Varaq (`--varaq`) ko'rib chiqiladi: chetdan chiqqan, ustma-ust tushgan, mayda matn yo'q.

## 3. Motion-kit v2 — yangi imkoniyatlar (`motion-kit.mjs`)
Umumiy sozlama (`video.json` ildizi):
- `"mavzu"`: `arxiv` (pergament, Cinzel + IM Fell, qizil/oltin, chiroq doirasi) · `neon` (qora, Inter 900, yashil/qizil duotone nur) · `kolaj` (karton, Anton + Archivo Black + Permanent Marker, jalyuzi soyasi) · `editorial` (kulrang qog'oz, Playfair + Inter, oltin/limon) · `kino` (qora, Inter, sariq/pushti, light leak). Mavzu fon, ustqatlam, shrift va ranglarni belgilaydi; video ichida mavzu bitta, sahnada `fon`/`ust` bilan o'zgartiriladi.
- `"subtitr_uslub":"kinetik"` — so'zma-so'z kinetik subtitr; sahnada `"subtitr":false` — o'chirish; `"subtitr_rang":"oq"|"qora"`.
- `"donador":0.2` (grain kuchi), `"otish":"kesish"` (standart o'tish).

Sahna: `"tur":"kompozitsiya"` — qatlamlardan yig'iladigan kadr:
```json
{"tur":"kompozitsiya","bosh":5.2,"oxir":7.62,"otish":"flash","subtitr":false,"zarb":[6.1],
 "kamera":{"z":[1,1.1],"x":[0,0],"y":[0,0],"r":[0,-1.5],"titra":0.6},
 "ust":["donador","vinyetka","chiroq"],
 "qatlamlar":[
  {"tur":"matn","x":70,"y":440,"w":940,"z":0.4,"tekis":"c","sozlar":[
     {"s":"he was off by","f":"teg","o":82,"t":0.1,"anim":"type"},{"br":true},
     {"s":"JUST","f":"sar","o":96,"r":"ak","t":0.6,"anim":"mask","harf":0.2}]},
  {"tur":"raqam","x":0,"y":660,"w":1080,"z":0.7,"matn":"58","dan":0,"o":620,"r":"ak","t":0.5,"sanash":true},
  {"tur":"doira","x":200,"y":640,"w":680,"h":580,"r":"ak","qalin":7,"t":1.2,"d":0.5},
  {"tur":"teg","x":300,"y":1330,"z":0.6,"matn":"SECONDS","uslub":"qizil","o":84,"t":1.4,"qiya":-3}
 ]}
```
- Qatlam turlari: `rasm` (ramka: polaroid/oval/kartochka, izoh, suzish), `matn` (so'zlar bloki), `teg` (qogoz/qora/qizil/lenta/taxta), `muhr`, `raqam` (sanash), `chiziq`/`tagchiziq` (chiziladi), `doira` (qo'lda chizilgan halqa), `strelka` (`yol` — SVG path), `nuqtalar`, `shakl`.
- Umumiy maydonlar: `x,y,w,h`, `z` (chuqurlik → parallaks), `t` (kirish), `ket` (chiqish), `anim`, `qiya`, `aylan`, `suzish`, `soya`, `o` (o'lcham), `f` (sar|mat|teg|qol|raq), `r` (ink|ak|ak2|oq|#hex).
- So'z: `{s,o,f,w,r,t,anim,marker,chiz (ustidan chizish),yor (nur),harf (tracking),qiya,kat}`; `{"br":true}` — yangi qator.
- Animatsiyalar: `pop blur mask type scatter slide drop zoom roll fade`.
- O'tishlar (`otish`): `kesish flash whip fade zoom doira parda glitch`; `chaqnash:true` — kesishga oq chaqnash; `doira_x/y` — doira markazi.
- Ustqatlamlar (`ust`): `donador vinyetka chiroq jalyuzi nur`.
- Kamera: avtomatik minimal masshtab — siljish/burilishda kadr chetlari ko'rinmaydi (`"erkin":true` — o'chirish).
- Eski sahna turlari (kinetik, xarita, rasm, infografika, taxta, chat, demo, klip) ishlayveradi; xaritada `"palitra":"arxiv"`, `"projeksiya":"mercator"`.

Mavzu almashinuvi (Studiya OS zanjiri, `lib/uslublar.ts` `mavzuTanla`): variantda `"mavzu"` — Opus taklifi; oxirgi 2 videoda bo'lsa rad etiladi va oxirgi 3 tasida yo'q, video turiga mos mavzu qo'yiladi (`agent_vazifalar.zanjir.mavzu`). Formatga o'tkazishda mavzu saqlanadi.

Ish tartibi: ssenariy → ovoz (`ovoz.vaqt.json`) → generator skript (namuna: `namuna-motion-v2.py` — so'z vaqtini `T(satr, 'so'z')` bilan topadi, SFX'ni avtomatik qo'yadi) → `--varaq` → tuzatish → to'liq render (40 s ≈ 5 daq, ~65 MB, 14 Mbit/s).

## 4. Namuna
«The king who measured a year» v2 (Ulug'bek, 40,6 s, ingliz, mavzu `arxiv`): 15 kadr, o'rtacha 2,4 s; 1437 → hisobladi → 58 s (sanash + doira) → ism kartasi (oval + yorliq) → xarita → NO TELESCOPE (qora, chizib tashlash) → R = 40 m (Blender) → 1018 yulduz → yil tarkibi (teglar, kamera pan) → bugungi qiymat (muhr −58 s) → 1449 (qizil nur, flash) → tergov taxtasi (jalyuzi) → 1908 + Vyatkin + FOUND → sekstant kunduzi → FOLLOW.
