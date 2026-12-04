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
    out.push({ k: "Ezici zafer", v: `${name(w)}  ${nw} – ${crushed.n - nw}  ${name(l)}` });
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

export interface TopItem { id: string; title: string; subtitle: string; art?: string; wins: number; shown: number; rate: number }

/** En çok seçilenler (Helalfest hariç, onun kendi sayacı var) */
export function topItems(ps: Participant[], game: "g1" | "g2", n = 8): TopItem[] {
  const wins: Record<string, number> = {};
  const shown: Record<string, number> = {};
  for (const p of ps) for (const x of p[game]?.picks ?? []) {
    wins[x.w] = (wins[x.w] ?? 0) + 1;
    shown[x.w] = (shown[x.w] ?? 0) + 1;
    shown[x.l] = (shown[x.l] ?? 0) + 1;
  }
  return Object.keys(wins)
    .filter((id) => id !== "helalfest" && ITEM_BY_ID[id])
    .map((id) => {
      const it = ITEM_BY_ID[id];
      return { id, title: it.title, subtitle: it.kind === "song" ? it.subtitle : it.sub, art: it.media.art, wins: wins[id], shown: shown[id], rate: Math.round((wins[id] / shown[id]) * 100) };
    })
    .sort((a, b) => b.wins - a.wins || b.rate - a.rate)
    .slice(0, n);
}

/** Seçilenlerin tür dağılımı (yüzde) */
export function genreShare(ps: Participant[], game: "g1" | "g2", n = 6) {
  const c: Record<string, number> = {};
  let total = 0;
  for (const p of ps) for (const x of p[game]?.picks ?? []) {
    const it = ITEM_BY_ID[x.w];
    if (!it || x.w === "helalfest") continue;
    const g = mainGenre(it.genres);
    c[g] = (c[g] ?? 0) + 1;
    total++;
  }
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n)
    .map(([g, v]) => ({ g: g as keyof typeof GENRE_META, pct: Math.round((v / Math.max(1, total)) * 100) }));
}

export const pickCount = (ps: Participant[], game: "g1" | "g2") => ps.reduce((s, p) => s + (p[game]?.picks?.length ?? 0), 0);
