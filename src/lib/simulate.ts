/*
 * Test için sanal katılımcı üretir: her botun gizli bir "gerçek zevki" var,
 * düelloları bu zevke göre (biraz gürültüyle) oynar. Admin panelindeki
 * "Simülasyon" ve scripts/test-grouping.ts bunu kullanır. Firestore'a yazmaz.
 */
import { ARTIST_ITEMS, SONG_ITEMS, ROUNDS, buildProfile, cosine, nextDuel, type Item, type Pick } from "./music";
import type { Member } from "./grouping";

const NAMES = ["Ayşe","Mehmet","Zeynep","Can","Elif","Emre","Selin","Burak","Deniz","Ece","Mert","Derya","Kaan","İrem","Onur","Naz","Berk","Ceren","Arda","Melis","Tolga","Gizem","Ozan","Sude","Barış","Pelin","Efe","Defne","Umut","Ezgi"];

function playGame(pool: Item[], taste: number[], seed: number, noise: number): Pick[] {
  const picks: Pick[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    const d = nextDuel(pool, picks, [], seed);
    if (!d) break;
    const [x, y] = d;
    const sx = cosine(x.vec, taste) + (Math.random() - 0.5) * noise;
    const sy = cosine(y.vec, taste) + (Math.random() - 0.5) * noise;
    picks.push(sx >= sy ? { w: x.id, l: y.id } : { w: y.id, l: x.id });
  }
  return picks;
}

export function simulateBots(n: number, noise = 0.3): (Member & { taste: number[] })[] {
  // Zevkler, katalogdan rastgele seçilen 1–2 "çekirdek" öğenin karışımı → gerçekçi kümeler
  const all = [...ARTIST_ITEMS, ...SONG_ITEMS];
  return Array.from({ length: n }, (_, i) => {
    const a = all[Math.floor(Math.random() * all.length)];
    const b = all[Math.floor(Math.random() * all.length)];
    const taste = a.vec.map((v, d) => v + 0.4 * b.vec[d] + (Math.random() - 0.5) * 0.3);
    const seed = Math.floor(Math.random() * 1e9);
    const picks = [...playGame(ARTIST_ITEMS, taste, seed, noise), ...playGame(SONG_ITEMS, taste, seed + 1, noise)];
    return {
      uid: `bot-${i}`,
      name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
      avatar: i % 8,
      profile: buildProfile(picks),
      taste,
    };
  });
}
