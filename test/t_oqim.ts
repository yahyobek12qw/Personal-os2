import { javobBer } from "../lib/oqim";
(async () => {
  const t = Date.now(); let first = 0; const ev: string[] = [];
  const r = await javobBer(process.argv[2] || "gemini-3.5-flash-lite", [], "Bugun nima ishlarim bor? Qisqa.", [], (e: any) => { ev.push(e.t + (e.asbob ? ":" + e.asbob : "")); if (e.t === "matn" && !first) first = Date.now() - t; }, new AbortController().signal);
  console.log(r.model, "first", first, "ms total", Date.now() - t, "ms", ev.slice(0, 8), "\n", r.javob.slice(0, 300));
})().catch((e) => console.error("ERR", e.message));
