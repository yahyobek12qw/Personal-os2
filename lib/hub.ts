// Loyihalar markazi: har loyiha (brend) bo'yicha bir qarashda holat — rejim, menejer, faol reja,
// navbatdagi kalendar bandlari, ishlanayotgan va joylashni kutayotgan videolar, muddati o'tganlar.
import { q } from "./db";
import * as zernio from "./zernio";
import * as X from "./xotira";
import * as R from "./reja";
import { hozirToshkent } from "./v2";
import { yoqilganTurlar } from "./turlar";

export async function loyihalarHolat() {
  await X.jadval();
  const l = await zernio.brendlar();
  const bugun = hozirToshkent().sana;
  const [soz, kontent, agent, otgan, joylandi, rejalar] = await Promise.all([
    q(`select id, sozlama from brendlar`),
    q(`select id, brend_id, nom, turi, holat, video_turi, format, to_char(sana,'YYYY-MM-DD') sana, to_char(vaqt,'HH24:MI') vaqt
       from kontent_reja where holat in ('goya','ssenariy','ishlab_chiqarish','tayyor','rejalashtirildi') and sana >= $1 order by sana, vaqt nulls last limit 200`, [bugun]),
    q(`select brend_id, case when holat in ('navbatda','ishlanmoqda','olindi') then 'ish' else 'kut' end h, count(*)::int n from agent_vazifalar
       where brend_id is not null and (holat in ('navbatda','ishlanmoqda','olindi')
          or (holat in ('tasdiq','bajarildi','tasdiqlandi') and tur = 'video' and (natija ? 'media_url' or natija ? 'toliq_url') and updated_at > now() - interval '21 days'
              and not exists (select 1 from brendlar br where br.id = agent_vazifalar.brend_id and br.sozlama->>'rejim' = 'toliq')))
       group by 1, 2`),
    q(`select brend_id, count(*)::int n from kontent_reja where holat in ('goya','ssenariy','ishlab_chiqarish') and sana < $1 group by 1`, [bugun]),
    q(`select brend_id, count(*)::int n from agent_vazifalar where holat = 'joylandi' and updated_at > now() - interval '7 days' group by 1`),
    q(`select id, brend_id, davr, nom, to_char(bosh,'YYYY-MM-DD') bosh, to_char(oxir,'YYYY-MM-DD') oxir, holat, maqsadlar from loyiha_reja where holat in ('faol','qoralama') order by case davr when 'hafta' then 0 when 'oy' then 1 else 2 end, bosh desc`),
  ]);
  const n = (rows: any[], id: number, h?: string) => rows.filter((r) => r.brend_id === id && (!h || r.h === h)).reduce((a, r) => a + r.n, 0);
  const items = await Promise.all(l.map(async (b) => {
    const s = soz.find((x: any) => x.id === b.id)?.sozlama || {};
    const kl = kontent.filter((k: any) => k.brend_id === b.id);
    const faol = rejalar.find((r: any) => r.brend_id === b.id && r.holat === "faol");
    let reja: any = null;
    if (faol) {
      const p: any = await R.progress(faol).catch(() => null);
      reja = { id: faol.id, davr: faol.davr, nom: faol.nom, bosh: faol.bosh, oxir: faol.oxir, umumiy_foiz: p?.umumiy_foiz ?? null, vaqt_foiz: p?.vaqt_foiz ?? null, holati: p?.holati ?? "nomalum", bandlar_jami: p?.bandlar_jami ?? null, bandlar_chiqdi: p?.bandlar_chiqdi ?? null };
    }
    return {
      id: b.id, nom: b.nom, rang: b.rang, ulangan: b.ulangan, tavsif: b.tavsif || null,
      rejim: s.rejim === "avtonom" || s.rejim === "toliq" ? s.rejim : "nazorat", menejer: s.menejer === true, turlar: yoqilganTurlar(s),
      keyingi: kl.slice(0, 3), rejada: kl.length, bugun: kl.filter((k: any) => k.sana === bugun).length,
      ishlanmoqda: n(agent, b.id, "ish"), kutmoqda: n(agent, b.id, "kut"), otgan: n(otgan, b.id), joylandi7: n(joylandi, b.id),
      reja, qoralama_reja: rejalar.filter((r: any) => r.brend_id === b.id && r.holat === "qoralama").length,
    };
  }));
  return { sana: bugun, items };
}
