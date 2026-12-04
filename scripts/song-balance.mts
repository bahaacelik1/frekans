import { SONG_ITEMS, nextDuel, mainGenre, ROUNDS, type Pick } from "../src/lib/music.ts";
const pool: Record<string, number> = {};
SONG_ITEMS.forEach((i) => (pool[mainGenre(i.genres)] = (pool[mainGenre(i.genres)] ?? 0) + 1));
console.log("Havuz:", SONG_ITEMS.length, pool);
const tot: Record<string, number> = {};
const N = 200;
for (let p = 0; p < N; p++) {
  const picks: Pick[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    const d = nextDuel(SONG_ITEMS, picks, [], 1000 + p * 31);
    if (!d) break;
    d.forEach((i) => (tot[mainGenre(i.genres)] = (tot[mainGenre(i.genres)] ?? 0) + 1));
    picks.push(Math.random() < 0.5 ? { w: d[0].id, l: d[1].id } : { w: d[1].id, l: d[0].id });
  }
}
console.log("Kişi başı 20 turda tür sayısı (40 kart):", Object.fromEntries(Object.entries(tot).map(([k, v]) => [k, +(v / N).toFixed(1)]).sort((a, b) => +b[1] - +a[1])));
