# Avtomobil — GLB modellar (egasi bergan, 2026-12-01)

Avtomobil videolarida mashinalar **faqat shu modellardan** (avto-kit.js `car()` qutilari ishlatilmaydi).
Agent ularni o'zi yuklaydi: `bash ornat.sh avtomobil` → `v4/models/`. Qo'lda: `curl -sf -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "$U/api/bilim?f=media-kit/avto-modellar/<fayl>" -o models/<fayl>` (binar, ≤ 4 MB).
Fayllar meshopt bilan siqilgan → three.js'da `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)`. Namuna: `media-kit/v5/avtomobil/glb/avto-glb.js` (`SPEC`, `loadCar`).

| Fayl | Model | Muallif | Litsenziya | Asl old tomoni | Kuzov materiali | Uzunlik |
|---|---|---|---|---|---|---|
| nexia.glb | nexia 2 | uzb_rx7 | CC BY 4.0 | +Z | `carpaint` | 4,48 |
| cobalt.glb | Chevrolet Cobalt LTZ | uzb_rx7 | CC BY 4.0 | −Z | `primary` | 4,48 |
| onix.glb | Chevrolet Onix | uzb_rx7 | CC BY 4.0 | −Z | `primary` | 4,47 |
| trax.glb | Chevrolet Trax 2021 | ItsDiyor | CC BY 4.0 | +Z | `Paint_Color` | 4,26 |
| spark.glb | Chevrolet Spark | Q.SARDOR | Sketchfab Standard | +Z | `Chevrolet_Beat_2010_carpaint` | 3,64 |
| malibu.glb | Chevrolet Malibu 2013 | Q.SARDOR | Sketchfab Standard | +X | `carpaint` | 4,86 |
| politsiya.glb | 2013 Chevrolet Caprice (patrul) | ActsOfDoge | Sketchfab Standard | +X | tekstura (oq) | 5,16 |
| tezyordam.glb | tez yordam (ambulance) | Kenney Car Kit | CC0 | −Z | `paintWhite` (oq), qizil chiziq, ko'k chiroq | ~5,4 (masshtab) |
| yongin.glb | o't o'chirish mashinasi | Kenney Car Kit | CC0 | +Z | `paintRed` | ~6,2 (masshtab) |
| inspektor.fbx + Texture_Police.png | multfilm politsiyachi | noma'lum | **noma'lum — ishlatilmaydi** | — | — | — |

- **Caption** (CC BY modellar kadrda bo'lsa): «3D modellar: uzb_rx7, ItsDiyor — Sketchfab, CC BY 4.0».
- Sketchfab Standard: videoda ishlatish mumkin, muallif shart emas; **fayllar ommaviy joyga qo'yilmaydi** (repo yopiq, API agent kaliti bilan).
- **Brend:** Nexia va Malibu `logo_*` tugunlari olib tashlangan; Onix sariq belgisi kodda kuzov rangiga bo'yaladi; Trax orqa belgilari yamoq bilan yopiladi (`SPEC.trax.patch`). politsiya.glb — AQSh shtat politsiyasi gerbi, bayrog'i, «911», «HIGHWAY PATROL» yozuvlari olib tashlangan; O'zbekiston IIV ramzlari qo'shilmaydi.
- **Sifat:** Nexia, Cobalt, Onix, Trax — yaqin plan uchun yaxshi; politsiya.glb sodda (9 ming uchburchak) — uzoqdan; malibu.glb 4 MB chegarasi uchun soddalashtirilgan.

- **Maxsus mashinalar (2026-12-17, egasi: «tez yordam emas bu politsiya mashina bo'lib qolgan»):** tez yordam — faqat `tezyordam.glb`, o't o'chirish — `yongin.glb`; politsiya.glb faqat politsiya/YPX vaziyatida. Kenney modellari low-poly — yaqin plan emas, o'rta/uzoq plan va harakatda ishlatiladi; ko'k chiroq miltillashi kodda (`lightBlue` materiali emissive). CC0 — muallif ko'rsatish shart emas.
