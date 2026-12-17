import { research } from "../lib/ai";
research("2026 Instagram Reels algoritmi qanday ishlaydi").then((r) => console.log(r.usul, r.model, r.manbalar.length, r.matn.slice(0, 500))).catch((e) => console.error("ERR", e.message));
