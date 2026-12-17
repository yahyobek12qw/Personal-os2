// Tahlil hisob-kitobi — sof funksiyalar. Ishga tushirish: npx tsx test/t_tahlil.ts
// Ma'lumot: Multik loyihasining Zernio analitikasi (learnnewthing1 / realscam1), 01.11–01.12.2026 — 34 ta platforma posti.
import assert from "node:assert/strict";
import { videoSinf, sinflarSoni, chiqishlar, takrorlar, oxshashlik, umumiySozlar, eskirganmi, birinchiQator, type Post } from "../lib/tahlilHisob";

const P = (post_id: string | null, platforma: string, vaqt: string, matn: string): Post => ({ id: `${platforma}-${vaqt}`, post_id, platforma, vaqt, matn });
const MULTIK: Post[] = [
  P("6b0b12e3", "instagram", "2026-11-30T14:05:42Z", "Bu qopqoq ichidan ~15 kg kuch bilan itarilyapti 😮 Nega u uchib ketmaydi?"),
  P("6b0b12e3", "youtube", "2026-11-30T14:00:29Z", "Gazli suv qopqog‘i nega otilib ketmaydi? Rezbadagi yashirin kesik"),
  P("6b09e713", "instagram", "2026-11-29T18:05:17Z", "Deraza pastidagi 2 tirqishni yopsangiz — suv uyga kiradi 😳"),
  P("6b09e713", "youtube", "2026-11-29T18:00:21Z", "Deraza tirqishini yopmang: suv ichkariga oqadi"),
  P(null, "instagram", "2026-11-29T15:00:55Z", "Deraza pastidagi tirqishlarni germetik bilan yopdingizmi? Suv ichkariga oqadi."),
  P(null, "youtube", "2026-11-29T14:51:32Z", "Deraza tirqishini yopsangiz, suv ichkariga oqadi"),
  P("6b09fb77", "instagram", "2026-11-28T18:03:35Z", "Qozon qopqog‘i o‘zini o‘zi qulflab qo‘yishi mumkin 🔒"),
  P("6b09fb77", "youtube", "2026-11-28T18:00:27Z", "Qozon qopqog‘i nega yopishib qoladi? Kichik teshik siri"),
  P("6b081f8e", "instagram", "2026-11-27T18:02:44Z", "A 300-lb manhole lid can fly. Round can't stop that. 🔥"),
  P("6b081f8e", "youtube", "2026-11-27T18:00:31Z", "Why Manhole Lids Fly: Salt, Sparks and a 300-lb Cork"),
  P("6b07701c", "instagram", "2026-11-26T18:06:17Z", "Warm fridge sides? Normal… or a fault? 🤔"),
  P("6b07701c", "youtube", "2026-11-26T18:00:07Z", "Fridge Side Warm? The Hidden Reason (Sweat Test)"),
  P("6b0616dc", "instagram", "2026-11-25T00:32:31Z", "That tiny hole in your plane window? Drilled on purpose. ✈️"),
  P("6b0616da", "youtube", "2026-11-25T00:31:15Z", "Ever spotted the tiny hole in a plane window? It's not a defect — it's a breather hole."),
  P("6b05d956", "instagram", "2026-11-24T18:37:41Z", "That tiny hole under your padlock isn't a keyhole. 🔒"),
  P("6b05d951", "youtube", "2026-11-24T18:37:25Z", "That tiny hole under many padlocks isn't a keyhole. It's a drain. Rain gets in from the top, and wit"),
  P("6b05566f", "youtube", "2026-11-24T11:07:02Z", "He Sold a Machine That Printed $100 Bills. It Printed Nothing."),
  P("6b05566f", "instagram", "2026-11-24T11:06:49Z", "He sold a machine that printed $100 bills. It printed nothing. 💵"),
  P("6b02b10d", "instagram", "2026-11-22T09:09:19Z", "A newspaper announced life on the Moon. Bat-people. And readers believed it."),
  P("6b01b6c1", "instagram", "2026-11-21T15:22:29Z", "In 1437, with no telescope, Ulugh Beg measured a year — and missed by just 58 seconds. 🌌"),
  P("6b01b6c1", "youtube", "2026-11-21T15:22:19Z", "He Measured a Year 589 Years Ago — Off by Just 58 Seconds"),
  P("6b0153ca", "instagram", "2026-11-21T08:18:49Z", "In 1938, Douglas Corrigan took off from New York to fly to California. 28 hours later, he landed in Ireland. ✈️🇮🇪"),
  P(null, "youtube", "2026-11-09T15:00:09Z", "This Lake Vanished Through a 14-Inch Hole"),
  P(null, "youtube", "2026-11-09T02:34:59Z", "He Got Rich Selling Frozen Pond Water #shorts"),
  P(null, "youtube", "2026-11-08T12:32:31Z", "He Measured the Whole Earth From One Hill"),
  P(null, "instagram", "2026-11-08T03:26:06Z", "The Most Ridiculous Olympic Race Ever (1904)"),
  P(null, "youtube", "2026-11-08T03:19:14Z", "He \"Won\" the Olympic Marathon in a Car. The Real Winner Was Worse."),
  P(null, "instagram", "2026-11-07T02:10:23Z", "He sold the Eiffel Tower. For scrap. Twice. 🗼"),
  P(null, "youtube", "2026-11-07T01:58:10Z", "He Sold the Eiffel"),
  P(null, "youtube", "2026-11-06T10:42:25Z", "The Pilot Who Got Lost on Purpose"),
  P(null, "instagram", "2026-11-06T09:45:52Z", "In 1770, a chess-playing robot beat the best players in Europe… and nobody could figure out how. 🤖♟️"),
  P(null, "youtube", "2026-11-06T09:37:13Z", "The Robot That Beat Napoleon at Chess"),
  P(null, "instagram", "2026-11-06T07:07:28Z", "Title:"),
  P(null, "youtube", "2026-11-06T06:51:06Z", "The Tower That a War Saved"),
];

// 1) 34 ta platforma posti → 20 ta chiqqan video (har biri IG + YT yoki bittasi)
assert.equal(MULTIK.length, 34);
const g = chiqishlar(MULTIK);
assert.equal(g.length, 20);
// bitta chiqishda bir platformadan ko'pi bilan bitta post
for (const x of g) assert.equal(new Set(x.map((p) => p.platforma)).size, x.length);
// samolyot oynasi: IG va YT alohida Zernio postlari (6b0616dc / 6b0616da), 1 daqiqa farq — bitta video
assert.ok(g.some((x) => x.length === 2 && x.every((p) => /plane window/i.test(p.matn || ""))));
// 6.11 Pilot (YT 10:42) Robot (IG 09:45 / YT 09:37) bilan qo'shilmaydi
assert.ok(g.some((x) => x.length === 1 && /Pilot Who Got Lost/.test(x[0].matn || "")));

// 2) Takror: «Deraza» 29.11 da 15:00 va 18:00 — YouTube sarlavhalari o'xshash; boshqa juft yo'q
const t = takrorlar(g);
assert.equal(t.length, 1);
assert.equal(t[0].platforma, "youtube");
assert.ok([g[t[0].a], g[t[0].b]].every((x) => x.some((p) => /deraza/i.test(p.matn || ""))));
// qozon va gazli suv qopqog'i (44 soat farq) — takror emas
assert.ok(oxshashlik("Gazli suv qopqog‘i nega otilib ketmaydi? Rezbadagi yashirin kesik", "Qozon qopqog‘i nega yopishib qoladi? Kichik teshik siri") < 0.3);

// 3) Seriya nomi takror hisoblanmaydi
const seriya = ["SIZ NIMA QILASIZ? №3 Svetoforda sariq", "SIZ NIMA QILASIZ? №4 Yo'l chetida GAI", "SIZ NIMA QILASIZ? №5 Piyoda o'tish joyi"];
const um = umumiySozlar(seriya);
assert.ok(um.has("qilasiz") && um.has("nima"));
assert.ok(oxshashlik(seriya[0], seriya[1], um) < 0.6);
assert.ok(oxshashlik(seriya[0], seriya[1]) > 0.3); // umumiy so'zlarsiz bo'lsa — yaqin chiqardi

// 4) Hook sinovi variantlari — takror emas, bitta videoga (vazifa) guruhlanadi
const sv: Post[] = [
  { id: "a", post_id: "s1", platforma: "instagram", vaqt: "2026-12-01T15:00:00Z", matn: "Bu chiroq nega qizil?", vazifa_id: 9, sinov: true },
  { id: "b", post_id: "s2", platforma: "instagram", vaqt: "2026-12-02T15:00:00Z", matn: "Bu chiroq nega qizil yonadi?", vazifa_id: 9, sinov: true },
];
const gs = chiqishlar(sv);
assert.equal(gs.length, 1);
assert.equal(takrorlar(chiqishlar(sv.map((x) => ({ ...x, vazifa_id: null })))).length, 0);
// Bitta video (vazifa #7) bir platformaga ikki marta chiqqan — ikki chiqish va aniq takror
const ikki: Post[] = [
  { id: "c", post_id: "z1", platforma: "instagram", vaqt: "2026-11-20T10:00:00Z", matn: "Birinchi matn", vazifa_id: 7 },
  { id: "d", post_id: "z2", platforma: "instagram", vaqt: "2026-11-26T10:00:00Z", matn: "Butunlay boshqa caption", vazifa_id: 7 },
];
const gi = chiqishlar(ikki);
assert.equal(gi.length, 2);
assert.equal(takrorlar(gi).length, 1);
// IG va YT alohida Zernio postlari, bir vazifaga bog'langan — bitta video
assert.equal(chiqishlar([ikki[0], { ...ikki[1], platforma: "youtube", vaqt: "2026-11-20T10:05:00Z" }]).length, 1);

// 5) Video sinflari
const H = Date.parse("2026-12-01T05:00:00Z");
const eski = "2026-11-25T10:00:00Z", yangi = "2026-11-30T20:00:00Z";
assert.equal(videoSinf({ holat: "joylandi", joylash: { post_id: "x" }, created_at: eski }, false, H), "joylandi");
assert.equal(videoSinf({ holat: "bajarildi", created_at: eski }, true, H), "joylandi"); // chatdan joylangan, media bo'yicha bog'landi
assert.equal(videoSinf({ holat: "bajarildi", avto: "qayta", created_at: eski }, false, H), "eski"); // nazoratchi qaytargan urinish
assert.equal(videoSinf({ holat: "bajarildi", avto: "almashtirildi:412", created_at: eski }, false, H), "eski");
assert.equal(videoSinf({ holat: "rad", almash: true, created_at: eski }, false, H), "eski"); // boshqa formatga o'tkazilgan
assert.equal(videoSinf({ holat: "joylandi", joylash: { post_id: "x", ochirildi: true, almashtirildi: 9 } }, false, H), "eski");
assert.equal(videoSinf({ holat: "joylandi", joylash: { post_id: "x", ochirildi: true } }, false, H), "arxiv");
assert.equal(videoSinf({ holat: "bajarildi", avto: "rad", created_at: eski }, false, H), "rad");
assert.equal(videoSinf({ holat: "bajarildi", avto: "takror", created_at: eski }, false, H), "rad");
assert.equal(videoSinf({ holat: "bekor", created_at: eski }, false, H), "arxiv"); // v5 o'tish
assert.equal(videoSinf({ holat: "bajarildi", avto: "pauza_bekor", created_at: eski }, false, H), "arxiv");
assert.equal(videoSinf({ holat: "bajarildi", avto: "tekshiruvda:500", created_at: yangi }, false, H), "navbatda");
assert.equal(videoSinf({ holat: "bajarildi", avto: "jarayon", created_at: eski }, false, H), "qoldi");
assert.deepEqual(sinflarSoni(["joylandi", "qoldi", "qoldi", "eski"]), { joylandi: 1, navbatda: 0, qoldi: 2, eski: 1, rad: 0, arxiv: 0 });

// 6) Eskirgan analitika
assert.equal(eskirganmi({ sinxron: "unavailable", yangilandi: "2026-11-30T23:00:00Z" }, H), true);
assert.equal(eskirganmi({ sinxron: "synced", yangilandi: "2026-12-01T03:22:37Z" }, H), false);
assert.equal(eskirganmi({ sinxron: "synced", yangilandi: "2026-11-27T18:44:25Z" }, H), true);
assert.equal(eskirganmi({}, H), false);

assert.equal(birinchiQator("\n  Sarlavha\n\nmatn"), "Sarlavha");
console.log("t_tahlil: hammasi o'tdi");
