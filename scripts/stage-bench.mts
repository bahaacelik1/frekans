/* Sahne hesaplarının 100 kişide her güncellemede ne kadar sürdüğü (npx tsx scripts/stage-bench.mts) */
import { ARTIST_ITEMS, SONG_ITEMS, nextDuel, buildProfile, type Pick } from "../src/lib/music.ts";
import { topItems, liveStats, genreShare, helalStats, pickCount } from "../src/lib/stats.ts";
import { makeGroups } from "../src/lib/grouping.ts";
import { meetStatus } from "../src/lib/meet.ts";
const N = 100;
const ps = Array.from({ length: N }, (_, i) => {
  const mk = (pool: typeof ARTIST_ITEMS, seed: number) => { const p: Pick[] = []; for (let r = 0; r < 20; r++) { const d = nextDuel(pool, p, [], seed); if (!d) break; p.push(Math.random() < .5 ? { w: d[0].id, l: d[1].id } : { w: d[1].id, l: d[0].id }); } return p; };
  const g1 = mk(ARTIST_ITEMS, i * 13), g2 = mk(SONG_ITEMS, i * 17);
  return { uid: "u" + i, name: "K" + i, avatar: 0, seed: i, g1: { picks: g1, skipped: [], done: true }, g2: { picks: g2, skipped: [], done: true }, profile: buildProfile([...g1, ...g2]) } as any;
});
const time = (label: string, f: () => unknown, n = 50) => { f(); const t = performance.now(); for (let i = 0; i < n; i++) f(); console.log(label.padEnd(34), ((performance.now() - t) / n).toFixed(2), "ms"); };
time("Oyun panosu (top8+istatistik+tür)", () => { topItems(ps, "g1", 8); liveStats(ps, "g1"); genreShare(ps, "g1", 6); helalStats(ps); pickCount(ps, "g1"); topItems(ps, "g2", 8); });
time("Eşleştirme (makeGroups, 100 kişi)", () => makeGroups(ps.map((p: any) => ({ uid: p.uid, name: p.name, avatar: 0, profile: p.profile })), 2), 5);
const gs = makeGroups(ps.map((p: any) => ({ uid: p.uid, name: p.name, avatar: 0, profile: p.profile })), 2);
gs.forEach((g, i) => { g.code = String(100000 + i); g.holder = g.members[0].uid; });
time("Buluşma sayacı (meetStatus)", () => meetStatus(gs, ps));
