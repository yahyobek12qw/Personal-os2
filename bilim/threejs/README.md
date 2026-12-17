# Three.js bilimi — 3D kitlar uchun (2026-11-28)

Manba: [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) (MIT, `LICENSE.md`). 13 skilldan bizga keraklilari — 7 ta, asl matnda. Fayllar three r183–r187 ga yozilgan; bizning kitlar **three@0.187.0** (`media-kit/v4/ornat.sh`) — mos.

**Kim o'qiydi:** Opus — KADRLAR / KADR TUZATISH da 3D sahna kodini yozganda yoki tuzatganda; nazoratchi — kadrda yorug'lik, soya, material yoki rang xatosi ko'rinsa. Oddiy render (RENDER REJIMI) da o'qilmaydi.

## 1. Bizning stekka moslik (o'qishdan oldin)
- **WebGLRenderer**, WebGPU emas → har fayldagi «WebGPU and TSL» bo'limini **o'qima**.
- Post-effektlar — **pmndrs `postprocessing`** (`EffectComposer`, `EffectPass`, `BloomEffect`, `ToneMappingEffect`, `n8ao`), three'ning `addons/postprocessing` emas. `threejs-postprocessing.md` dagi `OutputPass`, `UnrealBloomPass`, `FXAAPass` qoidalari bizga **to'g'ridan-to'g'ri tegishli emas** — faqat tamoyil (o'tishlar tartibi, bloom/DOF/AO sozlash g'oyasi).
- Render **kadrma-kadr va deterministik**: vaqt `t = kadr / fps`, tasodif — urug'li `rnd()`. Skillardagi `renderer.setAnimationLoop`, `THREE.Timer`, `Clock` maslahatlari real vaqt ilovalari uchun — kitlarda ishlatilmaydi va qo'shilmaydi.
- Import: `three/addons/...` (kitlar shunday; `three/examples/jsm` yozma).

## 2. Qaysi vazifada qaysi fayl (faqat kerakli bo'limni o'qi — token)
| Vazifa | Fayl | Bo'lim |
|---|---|---|
| Kamera yoki buyum harakati, easing, klip | `threejs-animation.md` | Procedural Motion, Interpolation, Common Mistakes |
| Yorug'lik, soya «acne», HDR muhit, yorqinlik | `threejs-lighting.md` | Shadows, Tuning a directional shadow, Environment Lighting (IBL), Common Mistakes |
| Shisha, metall, bo'yoq, mato, suv | `threejs-materials.md` | MeshStandardMaterial, MeshPhysicalMaterial, Environment Maps, Common Mistakes |
| Bloom, DOF, AO g'oyasi | `threejs-postprocessing.md` | Pass Order, Depth of Field, Ambient Occlusion (faqat tamoyil — 1-bo'lim) |
| Kadr sekin render bo'lyapti | `threejs-performance.md` | Draw Calls, Fill Rate, CPU Work in the Loop |
| Canvas tekstura, rang fazosi, xira/yuvilgan rang | `threejs-textures.md` | Color Space, Filtering/Mipmaps/Anisotropy |
| Ko'p bir xil buyum, shakl, matn geometriyasi | `threejs-geometry.md` | InstancedMesh, Geometry Utilities |

Bitta bo'limni o'qish:
```bash
curl -s -H "Authorization: Bearer agent:$STUDIYA_AGENT_KEY" "https://studiya-os.vercel.app/api/bilim?f=threejs/threejs-lighting.md" | sed -n '/^## Shadows/,/^## Light Helpers/p'
```

## 3. Kitlarda tekshirilgan (three 0.187 manba kodi bilan, 2026-11-28)
1. **`envMapIntensity` hozir ishlamaydi.** `scene.environment` ishlatilganda va materialda o'z `envMap`i bo'lmasa, three material qiymatini `scene.environmentIntensity` bilan almashtiradi (`WebGLRenderer.js`, `material.envMap === null && scene.environment !== null`). Kitlarda: `multik/film.js` (munchoq 2.2, kishan va boshqalar), `avtomobil/avto-kit.js` (shisha 1.6, bo'yoq 1.2) — bu sonlar ko'rinishga ta'sir qilmaydi. **Tasdiqlangan ko'rinish shu holat — o'zing o'zgartirma.** Yaltiroqroq shisha yoki bo'yoq kerak bo'lsa: `material.envMap = env` qo'shiladi (shunda son ishlay boshlaydi) — faqat egasi «oldin/keyin» kadrlarini ko'rib tasdiqlasa.
2. **`PCFSoftShadowMap`** r182 da olib tashlangan: three uni o'zi `PCFShadowMap` ga almashtirib, har renderda ogohlantirish yozardi. `texnika/texnika.js` va `texnika/vitrina.js` da `PCFShadowMap` yozildi — ko'rinish o'zgarmaydi. Yangi kodda `PCFShadowMap` (yumshoqlik — `shadow.radius`) yoki `VSMShadowMap`.
3. **Rang fazosi:** canvas va rasm teksturalarida `colorSpace = THREE.SRGBColorSpace` (kitlar shunday); normal/roughness/AO xaritalarida — yo'q (`NoColorSpace`). Aks holda rang yuvilgan yoki to'q chiqadi.
4. **Nuqta va spot chiroq** yorqinligi kandela, masofa kvadrati bilan so'nadi: `PointLight(…, 1)` deyarli ko'rinmaydi — odatda o'nlab–yuzlab.

## 4. Qo'shilmagan (bizga kerak emas)
`threejs-react-three-fiber`, `threejs-interaction` (sichqoncha, raycast), `threejs-loaders`, `threejs-asset-pipeline`, `threejs-shaders` (kitlarda o'z shader yo'q), `threejs-fundamentals` (asoslar kitlarda bor). Kerak bo'lsa — manba repodan.
