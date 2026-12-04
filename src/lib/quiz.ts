import { LYRICS, type LyricQ } from "../data/lyrics";
import { ITEM_BY_ID, SONG_ITEMS, mainGenre, type Item } from "./music";
import type { Group } from "./grouping";

export type Question =
  | { id: string; type: "lyric"; song: Item; line: string; answer: string }
  | { id: string; type: "intro"; song: Item };

export function getQuestion(id: string): Question | null {
  if (id.startsWith("intro:")) {
    const song = ITEM_BY_ID[id.slice(6)];
    return song ? { id, type: "intro", song } : null;
  }
  const l = LYRICS.find((x) => x.id === id);
  const song = l && ITEM_BY_ID[l.song];
  return l && song ? { id, type: "lyric", song, line: l.line, answer: l.answer } : null;
}

/** Gruba özel soru seti: önce favori sanatçılar, sonra baskın türler */
export function pickQuestions(g: Group, used: string[], count = 4): string[] {
  const usedSet = new Set(used);
  const rank = (song: Item) => {
    let s = Math.random() * 0.5;
    const fi = g.favArtists.indexOf(song.artistId);
    if (fi >= 0) s += 3 - fi;
    const gi = g.topGenres.indexOf(mainGenre(song.genres));
    if (gi >= 0) s += 2 - gi * 0.6;
    return s;
  };
  const lyricPool = LYRICS.map((l: LyricQ) => ({ id: l.id, song: ITEM_BY_ID[l.song] }))
    .filter((x) => x.song && !usedSet.has(x.id))
    .sort((a, b) => rank(b.song!) - rank(a.song!));
  const introPool = SONG_ITEMS.filter((s) => s.media.preview && !usedSet.has(`intro:${s.id}`))
    .sort((a, b) => rank(b) - rank(a))
    .map((s) => ({ id: `intro:${s.id}`, song: s }));

  const out: string[] = [];
  const wantLyrics = Math.min(lyricPool.length, Math.ceil(count * 0.75));
  out.push(...lyricPool.slice(0, wantLyrics).map((x) => x.id));
  out.push(...introPool.slice(0, count - out.length).map((x) => x.id));
  // sırayı karıştır ama ilk soru söz olsun
  return out;
}

export const normalizeAnswer = (s: string) =>
  s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ı ]/g, "").trim();
