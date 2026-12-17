import { suhbat, research } from "../lib/ai";
import * as P from "../lib/platforma";
(async () => {
  const t0 = Date.now();
  console.log(JSON.stringify(await suhbat([], "Bugun nima ishlarim bor va shu oy qancha xarajat qildim?")).slice(0, 900), Date.now() - t0, "ms");
  const r = await research("Instagram Reels uchun 2026-yil noyabrdagi eng ko'p tarqalayotgan qisqa video formatlari");
  console.log(r.model, r.manbalar.length, r.matn.slice(0, 400));
  console.log(JSON.stringify(await P.studiya()).slice(0, 500));
  console.log(JSON.stringify(await P.integratsiyalar()).slice(0, 400));
})().catch((e) => console.error("ERR", e));
