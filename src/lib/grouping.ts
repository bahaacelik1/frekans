/*
 * Gruplama algoritması
 * ----------------------------------------------------------------------------
 * Amaç: n kişiyi, boyutları k (±1) olan gruplara, grup içi müzik benzerliği
 * EN YÜKSEK olacak şekilde ayırmak.
 *
 * 1) Profil vektörleri normalize edilir → benzerlik = kosinüs.
 * 2) Tohumlar: birbirine en uzak g kişi seçilir (k-means++ benzeri).
 * 3) Pişmanlık (regret) tabanlı açgözlü atama: en "kararlı" kişi önce yerleşir.
 * 4) Yerel iyileştirme: gruplar arası kişi takası, iyileşme kalmayana dek.
 */
import type { Looks } from "./looks";
import { GENRES, type Genre } from "../data/catalog";
import { GENRE_META, funTitle, moodWord, type Profile } from "./music";

export interface Member {
  uid: string;
  name: string;
  avatar: number;
  profile: Profile;
  looks?: Looks;
}

export interface Group {
  id: string;
  index: number;
  name: string;
  color: string;
  members: { uid: string; name: string; avatar: number; label: string; looks?: Looks; fun?: string }[];
  compat: number; // 0–100
  topGenres: Genre[];
  favArtists: string[];
  traits: { energy: number; valence: number; acoustic: number; dance: number; year: number; local: number };
  score: number;
  /** Buluşma kodu: holder'ın kartında görünür, diğerleri girer */
  code?: string;
  holder?: string;
  /** Kodu doğru giren üyeler (admin ekranı açıkken eşitlenir) */
  found?: string[];
}

export const GROUP_COLORS = [
  "#22c55e", "#8b5cf6", "#f472b6", "#facc15", "#22d3ee", "#fb923c",
  "#60a5fa", "#f87171", "#a3e635", "#c084fc", "#34d399", "#fb7185",
];

const unit = (v: number[]) => {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
};

export function groupSizes(n: number, k: number): number[] {
  if (n <= 0) return [];
  // Gruplar k veya k+1 kişi olur; asla k'dan küçük grup kalmaz (ör. ikililerde tek sayı → bir grup 3 kişi)
  const g = Math.max(1, Math.floor(n / k));
  const base = Math.floor(n / g);
  const extra = n % g;
  return Array.from({ length: g }, (_, i) => base + (i < extra ? 1 : 0));
}

export function makeGroups(people: Member[], k: number): Group[] {
  const n = people.length;
  if (n === 0) return [];
  const V = people.map((p) => unit(p.profile.vec));
  const S: number[][] = V.map((a) => V.map((b) => a.reduce((s, x, i) => s + x * b[i], 0)));
  const sizes = groupSizes(n, k);
  const g = sizes.length;

  // 2) Tohumlar
  const seeds: number[] = [];
  // ilk tohum: ortalamaya en uzak kişi (en "uç" zevk)
  const meanSim = S.map((row) => row.reduce((s, x) => s + x, 0) / n);
  seeds.push(meanSim.indexOf(Math.min(...meanSim)));
  while (seeds.length < g) {
    let best = -1, bv = Infinity;
    for (let i = 0; i < n; i++) {
      if (seeds.includes(i)) continue;
      const m = Math.max(...seeds.map((s) => S[i][s]));
      if (m < bv) { bv = m; best = i; }
    }
    seeds.push(best);
  }
  const groups: number[][] = seeds.map((s) => [s]);
  const assigned = new Set(seeds);

  // 3) Pişmanlık tabanlı atama
  const affinity = (i: number, gi: number) => groups[gi].reduce((s, j) => s + S[i][j], 0) / groups[gi].length;
  while (assigned.size < n) {
    let pick = -1, pickG = -1, bestRegret = -Infinity;
    for (let i = 0; i < n; i++) {
      if (assigned.has(i)) continue;
      const opts = groups
        .map((_, gi) => gi)
        .filter((gi) => groups[gi].length < sizes[gi])
        .map((gi) => ({ gi, a: affinity(i, gi) }))
        .sort((x, y) => y.a - x.a);
      if (!opts.length) continue;
      const regret = opts.length > 1 ? opts[0].a - opts[1].a : 10;
      if (regret > bestRegret) { bestRegret = regret; pick = i; pickG = opts[0].gi; }
    }
    if (pick < 0) break;
    groups[pickG].push(pick);
    assigned.add(pick);
  }

  // 4) Yerel iyileştirme (takas)
  const within = (i: number, members: number[], except = -1) =>
    members.reduce((s, j) => (j === i || j === except ? s : s + S[i][j]), 0);
  for (let iter = 0; iter < 60; iter++) {
    let improved = false;
    for (let A = 0; A < g; A++)
      for (let B = A + 1; B < g; B++)
        for (const i of [...groups[A]])
          for (const j of [...groups[B]]) {
            const before = within(i, groups[A]) + within(j, groups[B]);
            const after = within(i, groups[B], j) + within(j, groups[A], i);
            if (after - before > 1e-9) {
              groups[A][groups[A].indexOf(i)] = j;
              groups[B][groups[B].indexOf(j)] = i;
              improved = true;
            }
          }
    if (!improved) break;
  }

  return groups.map((idx, gi) => summarize(idx.map((i) => people[i]), idx.map((i) => V[i]), gi));
}

export function summarize(ms: Member[], vecs?: number[][], index = 0): Group {
  const V = vecs ?? ms.map((m) => unit(m.profile.vec));
  let pairSum = 0, pairs = 0;
  for (let i = 0; i < V.length; i++)
    for (let j = i + 1; j < V.length; j++) {
      pairSum += V[i].reduce((s, x, d) => s + x * V[j][d], 0);
      pairs++;
    }
  const avgSim = pairs ? pairSum / pairs : 1;
  // kosinüs 0.3 ve altı → %40, 1.0 → %100 (rastgele gruplar ~%45, eşleşmiş gruplar ~%90)
  const compat = Math.max(1, Math.min(99, Math.round(40 + 60 * Math.max(0, (avgSim - 0.3) / 0.7))));

  const gsum: Record<string, number> = {};
  const t = { energy: 0, valence: 0, acoustic: 0, dance: 0, year: 0, local: 0 };
  const fav: Record<string, number> = {};
  for (const m of ms) {
    for (const g of GENRES) gsum[g] = (gsum[g] ?? 0) + (m.profile.genres[g] ?? 0);
    t.energy += m.profile.energy; t.valence += m.profile.valence; t.acoustic += m.profile.acoustic;
    t.dance += m.profile.dance; t.year += m.profile.year; t.local += m.profile.local;
    m.profile.favArtists.forEach((a, r) => (fav[a] = (fav[a] ?? 0) + (3 - r)));
  }
  const c = ms.length || 1;
  const traits = {
    energy: Math.round(t.energy / c), valence: Math.round(t.valence / c), acoustic: Math.round(t.acoustic / c),
    dance: Math.round(t.dance / c), year: Math.round(t.year / c), local: Math.round(t.local / c),
  };
  const topGenres = (Object.entries(gsum).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g) as Genre[]);
  const name = `${moodWord(traits)} ${GENRE_META[topGenres[0] ?? "pop"].plural}`;
  return {
    id: `g${String(index + 1).padStart(2, "0")}`,
    index: index + 1,
    name,
    color: GROUP_COLORS[index % GROUP_COLORS.length],
    members: ms.map((m) => ({ uid: m.uid, name: m.name, avatar: m.avatar, label: m.profile.label, fun: `${funTitle(m.profile).emoji} ${funTitle(m.profile).title}`, ...(m.looks ? { looks: m.looks } : {}) })),
    compat,
    topGenres,
    favArtists: Object.entries(fav).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k),
    traits,
    score: 0,
  };
}

/** Yerleşimin genel kalitesi: tüm grupların ortalama uyumu */
export const overallCompat = (gs: Group[]) =>
  gs.length ? Math.round(gs.reduce((s, g) => s + g.compat * g.members.length, 0) / gs.reduce((s, g) => s + g.members.length, 0)) : 0;
