/*
 * Sahne için canlı istatistikler: katılımcıların o anki seçimlerinden hesaplanır.
 * Ek okuma/yazma yok, sahne zaten katılımcıları dinliyor.
 */
import type { Participant } from "./firebase";
import { GENRE_META, ITEM_BY_ID, mainGenre } from "./music";

export interface LiveStat { k: string; v: string }

export function helalStats(ps: Participant[]) {
  let yes = 0, no = 0;
  for (const p of ps) for (const x of p.g1?.picks ?? []) { if (x.w === "helalfest") yes++; else if (x.l === "helalfest") no++; }
  return { yes, no };
}

const name = (id: string) => ITEM_BY_ID[id]?.title ?? id;

export function liveStats(ps: Participant[], game: "g1" | "g2"): LiveStat[] {
  const pair: Record<string, Record<string, number>> = {};
  const wins: Record<string, number> = {};
  const losses: Record<string, number> = {};
  const genre: Record<string, number> = {};
  let total = 0;
  for (const p of ps) for (const x of p[game]?.picks ?? []) {
    if (x.w === "helalfest" || x.l === "helalfest") continue;
    total++;
    const k = [x.w, x.l].sort().join("|");
    (pair[k] ??= {})[x.w] = (pair[k][x.w] ?? 0) + 1;
    wins[x.w] = (wins[x.w] ?? 0) + 1;
    losses[x.l] = (losses[x.l] ?? 0) + 1;
    const it = ITEM_BY_ID[x.w];
    if (it) { const g = mainGenre(it.genres); genre[g] = (genre[g] ?? 0) + 1; }
  }
  if (total < 6) return [];
  const out: LiveStat[] = [];
  const pairs = Object.entries(pair).map(([k, v]) => {
    const [a, b] = k.split("|");
    const na = v[a] ?? 0, nb = v[b] ?? 0;
    return { a, b, na, nb, n: na + nb };
  });
  // En ezici düello
  const crushed = pairs.filter((x) => x.n >= 3).map((x) => ({ ...x, r: Math.max(x.na, x.nb) / x.n })).sort((x, y) => y.r - x.r || y.n - x.n)[0];
  if (crushed) {
    const [w, l, nw] = crushed.na >= crushed.nb ? [crushed.a, crushed.b, crushed.na] : [crushed.b, crushed.a, crushed.nb];
    const pc = Math.round((nw / crushed.n) * 100);
    out.push({ k: "Ezici zafer", v: `${name(w)} %${pc}  —  %${100 - pc} ${name(l)}` });
  }
  // En tartışmalı düello
  const split = pairs.filter((x) => x.n >= 4).sort((x, y) => Math.abs(x.na - x.nb) / x.n - Math.abs(y.na - y.nb) / y.n || y.n - x.n)[0];
  if (split && split !== crushed) out.push({ k: "En tartışmalı düello", v: `${name(split.a)} vs ${name(split.b)} → ${split.na} - ${split.nb}` });
  const fav = Object.entries(wins).sort((a, b) => b[1] - a[1])[0];
  if (fav) out.push({ k: "Salonun favorisi 👑", v: `${name(fav[0])} · ${fav[1]} kez seçildi` });
  const loser = Object.entries(losses).sort((a, b) => b[1] - a[1])[0];
  if (loser) out.push({ k: "Günün kaybedeni 😢", v: `${name(loser[0])} · ${loser[1]} kez elendi` });
  const tg = Object.entries(genre).sort((a, b) => b[1] - a[1])[0];
  if (tg) out.push({ k: "Salonun frekansı", v: `${GENRE_META[tg[0] as keyof typeof GENRE_META].label} önde · seçimlerde %${Math.round((tg[1] / total) * 100)}` });
  out.push({ k: "Toplam düello", v: `${total} seçim yapıldı` });
  return out;
}
