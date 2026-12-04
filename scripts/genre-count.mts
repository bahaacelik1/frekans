import { ARTIST_ITEMS, SONG_ITEMS, mainGenre } from "../src/lib/music.ts";
for (const [n, pool] of [["Sanatçı", ARTIST_ITEMS], ["Şarkı", SONG_ITEMS]] as const) {
  const c: Record<string, string[]> = {};
  pool.forEach((i) => (c[mainGenre(i.genres)] ??= []).push(i.title));
  console.log(`\n${n} (${pool.length})`);
  Object.entries(c).sort((a, b) => b[1].length - a[1].length).forEach(([g, l]) => console.log(` ${g} ${l.length}: ${l.join(", ")}`));
}
