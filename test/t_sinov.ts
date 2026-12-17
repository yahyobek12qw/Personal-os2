// Sinov rejimi — sof funksiyalar: baholash va joylash vaqtlari. Ishga tushirish: npx tsx test/t_sinov.ts
import assert from "node:assert/strict";
import { bahola, qator, joylashVaqtlari, MIN_QAMROV } from "../lib/sinov";
import { platformaPsd } from "../lib/zernio";

const N = (o: Partial<any>) => ({ korish: 1000, qamrov: 900, ulashish: 2, tomosha_ms: 12000, skip: 40, davomiylik: 30, ...o });

// 1) Ushlab qolish: 12 s / 30 s × (1 − 0,40) = 0,24
assert.equal(Number(qator(1, N({})).ushlash!.toFixed(2)), 0.24);

// 2) Aniq g'olib: ushlab qolish katta farq bilan
let r = bahola([{ n: 1, natija: N({ tomosha_ms: 9000, skip: 50 }) }, { n: 2, natija: N({ tomosha_ms: 18000, skip: 30 }) }, { n: 3, natija: N({}) }]);
assert.equal(r.golib, 2); assert.equal(r.aniq, true);

// 3) Ushlab qolish deyarli teng (< 10 %) — yuborish ko'p bo'lgani yutadi
r = bahola([{ n: 1, natija: N({ tomosha_ms: 12000, ulashish: 1 }) }, { n: 2, natija: N({ tomosha_ms: 11600, ulashish: 9 }) }]);
assert.equal(r.golib, 2); assert.equal(r.aniq, false);

// 4) Qamrov kam — g'olib bor, lekin taxminiy
r = bahola([{ n: 1, natija: N({ qamrov: MIN_QAMROV - 1, tomosha_ms: 20000 }) }, { n: 2, natija: N({ qamrov: 120, tomosha_ms: 6000 }) }]);
assert.equal(r.golib, 1); assert.equal(r.aniq, false);

// 5) Natija yo'q — g'olib yo'q
r = bahola([{ n: 1, natija: null }, { n: 2, natija: N({}) }]);
assert.equal(r.golib, null);

// 6) Skip noma'lum — faqat tomosha bilan
assert.equal(Number(qator(1, N({ skip: null })).ushlash!.toFixed(2)), 0.4);

// 7) Joylash vaqtlari: trial — darhol; reels — har biri alohida kunda, slot soatida
assert.deepEqual(joylashVaqtlari("trial", 3, "20:00", { sana: "2026-12-01", vaqt: "10:00" }), [null, null, null]);
assert.deepEqual(joylashVaqtlari("reels", 3, "20:00", { sana: "2026-12-01", vaqt: "10:00" }), ["2026-12-01T20:00:00", "2026-12-02T20:00:00", "2026-12-03T20:00:00"]);
// slotga 15 daqiqadan kam qolgan — ertadan
assert.deepEqual(joylashVaqtlari("reels", 2, "20:00", { sana: "2026-12-01", vaqt: "19:50" }), ["2026-12-02T20:00:00", "2026-12-03T20:00:00"]);
// oy oxiri
assert.deepEqual(joylashVaqtlari("reels", 2, "19:00", { sana: "2026-12-31", vaqt: "21:00" }), ["2027-01-01T19:00:00", "2027-01-02T19:00:00"]);

// 8) Zernio platformSpecificData: oddiy post o'zgarmaydi; sinov — Trial Reels yoki to'rda emas
assert.deepEqual(platformaPsd("instagram", { muqova: "m.jpg" }), { instagramThumbnail: "m.jpg" });
assert.equal(platformaPsd("instagram", {}), null);
assert.deepEqual(platformaPsd("instagram", { muqova: "m.jpg", sinov: "trial" }), { instagramThumbnail: "m.jpg", trialParams: { graduationStrategy: "SS_PERFORMANCE" } });
assert.deepEqual(platformaPsd("instagram", { sinov: "reels" }), { shareToFeed: false });
assert.deepEqual(platformaPsd("youtube", { sarlavha: "S", sinov: "trial" }), { title: "S", visibility: "public" });

console.log("t_sinov: hammasi o'tdi");
