# Mono hikoyalar — brendbuk (v1, 2026-12-13)

## 1. Auditoriya va u izlaydigan savollar
O'zbekiston, 18–40 yosh. Asosan ayollar (izoh va ulashish), keyin yosh yigitlar. Ular o'zi izlaydigan savollar:
- «U meni rostdan qadrlaydimi?» (sovchilik, va'da, kutish)
- «Nega uyda gaplashmay qo'ydik?» (er-xotin, sukut, telefon)
- «Qaynona/kelin bilan qanday yashash kerak?» (hurmat va chegaralar)
- «Pulim yetmayapti, nima qilay?» (baraka, qarz, isrof — diniy hukmsiz)
- «Bolam meni eshitmaydi» (ota-ona va bola)
- «Do'stim o'zgarib qoldi» (do'stlik, hasad, minnatdorlik)

## 2. Ohang
Iliq, sokin, to'g'ridan-to'g'ri; «siz» bilan murojaat. Nasihatgo'ylik va ayblash yo'q — vaziyat o'zi gapiradi. Bir jumla — bir fikr, 8–14 so'z. Saboq bir qator, esda qoladigan («Birinchi gapirgan yutqazmaydi»). Ikkala jins uchun bir xil o'lchov.

## 3. Ssenariy qolipi (35–50 s, 8–14 gap)
1. **Hook (0–2 s):** natija yoki keskin gap; ekranda katta yozuv, kadrda tayyor vaziyat (masalan, ikkovi orqama-orqa, orada qizil devor).
2. **Vaziyat (2–12 s):** tanish sahna, 2–3 gap; qahramonlar ismsiz yoki oddiy ism (Aziz, Malika…).
3. **Kuchayish (12–25 s):** odatiy xato takrorlanadi; metafora o'sadi (g'isht, soat, bo'sh stul).
4. **Burilish (25–35 s):** bitta kichik harakat hammasini o'zgartiradi («Choy damlaymi?»).
5. **Saboq (35–42 s):** bir qatorli xulosa, ekranda qizil urg'u bilan.
6. **Savol + loop (oxirgi 3–5 s):** izohga savol («Sizda kim birinchi gap boshlaydi?»), oxirgi kadr birinchisiga ulanadi.
Har variantda "bir_jumla" (video nima haqida, ≤ 10 so'z) va "foyda" (ko'rgan odam nimani boshqacha qiladi) yoziladi.

## 4. Vizual uslub («Mono chiziq»)
- Qog'oz fon #F3EFE6, qora siyoh #141414 chiziqlar (qalinligi 7 px), **yagona urg'u — qizil #D7263D** (his, xavf, kalit so'z). Boshqa rang yo'q.
- Qahramonlar — oddiy chiziqli odamchalar (bosh doira, kalta yuz ifodasi: xotirjam, xafa, jahl, kulgu, hayron, charchoq); ayol — sochi/ro'moli bilan. Real yuz, foto, AI rasm yo'q.
- Har sahnada bitta metafora (devor, soat, yurak, bo'sh stul, eshik) — qizil rangda.
- Chiziqlar «qo'lda chizilayotgandek» paydo bo'ladi; kamera sekin zoom/siljish; sahnalar orasida toza kesish; har sahna 3–7 s.
- Yozuv: Inter 900, katta (72 px), 1–2 qator, qizil urg'u so'z bilan; yorliq «MONO HIKOYALAR · NN». Yuqori 288 px va pastki 480 px bo'sh.
- Kit: `bilim/media-kit/mono/mono-kit.js`, namuna `namuna.html`, kadrlar `/uslub/v4/mono-A.jpg`, `-B`, `-C`.

## 5. Ovoz va tovush
Gemini TTS «Algieba» — sokin, iliq erkak hikoyachi (ayol qahramon gapi — «Kore»). Pauzalar gaplar orasida 0,3–0,5 s, tezlashtirish yo'q. Fon — yumshoq pianino/lofi −22 dB, sidechain; burilishda bitta SFX.

## 6. Taqiqlar
- Real shaxs, ism-familiya, real voqea, mashhur odam, boshqa sahifaning matni yoki hikoyasi (raqobatchidan faqat mavzu turi olinadi, gap emas).
- Diniy hukm, oyat/hadis iqtibosi, fatvo; siyosat; millat/hudud kamsitish.
- Zo'ravonlik, o'z joniga qasd, ajrashishga undash; manipulyatsiyani «o'rgatish».
- Bitta jinsni ayblash («hamma erkaklar…», «ayollar doim…»).
- Reklama va havola (sinov bosqichida).

## 7. Mavzular banki (30 ta — har biri: vaziyat → burilish → saboq)
**Er-xotin**
1. Janjaldan keyingi sukut → «Choy damlaymi?» → birinchi gapirgan yutqazmaydi.
2. Uyda telefon, mehmonda shirin so'z → ayol to'kin uyda kambag'al his qiladi → so'z puldan arzon, lekin qimmatroq.
3. «Charchadim» degan ayolga «men ham» javobi → bir stakan suv → charchoqni solishtirmang.
4. Har kuni bir xil gap: «Qachon?» → bitta aniq sana → va'da emas, sana.
5. Er oyligini aytmaydi → ochiq hisob daftari → sir pul emas, ishonch.
6. Bayramni unutish → kichik qog'oz xat → esda qolgan narsa — e'tibor.
**Sovchilik va kutish**
7. «Hali tayyor emasman» deb 3 yil → qiz ketadi → jiddiy niyat uzoq kuttirmaydi.
8. Ota-onaga yoqmagan kuyov → bir yil jim mehnat → hurmat so'z bilan emas, ish bilan.
9. To'yga qarz → to'ydan keyingi 2 yil → baxt dasturxon uzunligida emas.
**Qaynona va kelin**
10. Kelinning har ishi tekshiriladi → qaynona bir kun kasal → g'amxo'rlik devorni buzadi.
11. Er ikki o'rtada → ikkalasini bir dasturxonga → oila — jamoa, sud emas.
12. «Bizda shunday edi» → yangi odat bilan murosa → an'ana sevgi uchun.
**Ota-ona va bola**
13. Bola gapiradi, ota telefonda → bola gapirmay qo'yadi → eshitmagan bolani yo'qotasiz.
14. «Qo'shnining bolasini qara» → bola yopiladi → solishtirish — sevgining dushmani.
15. Keksa ona qo'ng'iroq qiladi, «bandman» → kech bo'lgan kun → vaqtingiz bor paytda.
16. Bolaning xatosi → baqirish emas, savol → qo'rqqan bola yashiradi.
**Pul va baraka (diniy hukmsiz)**
17. Maosh yetmaydi → mayda xarajatlar daftari → baraka kichik narsalarda yo'qoladi.
18. Do'stga qarz, keyin do'stlik yo'q → yozilgan shartnoma → qog'oz do'stlikni saqlaydi.
19. Ko'z-ko'z uchun telefon kreditda → 12 oy qarz → boylik ko'rinishda emas.
20. «Kambag'al bo'lib qolaman» qo'rquvi → bugungi dasturxon → qo'rquv rizqni emas, uyquni oladi.
**Do'stlik va odob**
21. Faqat kerak bo'lganda yozadigan do'st → bir kun siz yozmaysiz → aloqa ikki tomonlama.
22. Dardni hammaga aytish → ertasi butun mahalla biladi → hamma dardni ko'tarmaydi.
23. Muvaffaqiyatga hasad → tabrik → boshqaning yutug'i sizniki emas, lekin yo'lingiz ochiq.
24. «Rahmat» demaslik → bir kun yordam kelmaydi → minnatdorlik — eng arzon sarmoya.
**O'z-o'ziga**
25. Hammaga «ha» → o'zi uchun vaqt yo'q → «yo'q» deyish — o'zini hurmat.
26. Erkak hammaga yetadi, o'ziga emas → charchoq → o'zingizni unutmang.
27. Har kuni «ertadan boshlayman» → bitta 10 daqiqa → kichik qadam katta va'dadan kuchli.
28. Ijtimoiy tarmoqdagi «ideal oila» → o'z oilasidan norozilik → ekranda faqat yaxshi kadr.
29. Kechirim so'rashdan or qilish → yillar o'tadi → kechirim kuchsizlik emas.
30. Ota-onaning gapi «eskirgan» → o'zi ota bo'lgach → tushunish kech keladi.

**Sinov tartibi (birinchi 3 video):** 1-, 2- va 13-mavzu (er-xotin sukuti, e'tibor, bola va telefon) — eng ko'p izoh yig'adigan tur. Keyin har haftada kamida 1 ta sovchilik va 1 ta ota-ona mavzusi.
