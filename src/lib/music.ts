/*
 * Sınıflandırma motoru
 * ----------------------------------------------------------------------------
 * Her sanatçı/şarkı çok boyutlu bir "frekans vektörüne" dönüşür:
 *   [12 tür ağırlığı] + [enerji, dans, duygu, akustiklik] + [dönem] + [yerli/yabancı]
 * Katılımcının seçimleri bu vektörleri toplar → kişisel profil.
 * İki kişi arasındaki uyum = profil vektörlerinin kosinüs benzerliği.
 */
import { ARTISTS, GENRES, SONGS, type Artist, type Genre, type Song } from "../data/catalog";
import mediaJson from "../data/media.json";

export type Media = { art?: string; preview?: string; url?: string; matched?: string; ok?: boolean; explicit?: boolean };
const RAW_MEDIA = mediaJson as Record<string, Media>;
// Yalnızca doğrulanmış eşleşmeler kullanılır; yanlış kapak göstermektense hiç göstermemek daha iyi.
// Küfürlü (explicit) sürümlerin önizlemesi çalınmaz; yalnızca kapak gösterilir.
const MEDIA: Record<string, Media> = Object.fromEntries(
  Object.entries(RAW_MEDIA)
    .filter(([, m]) => m.ok)
    .map(([k, m]) => [k, m.explicit ? { ...m, preview: undefined } : m]),
);

export const GENRE_META: Record<Genre, { label: string; plural: string; color: string }> = {
  pop: { label: "Pop", plural: "Popçular", color: "#f472b6" },
  rnb: { label: "R&B / Soul", plural: "R&B Ruhları", color: "#c084fc" },
  rap: { label: "Rap / Hip-Hop", plural: "Rapçiler", color: "#facc15" },
  rock: { label: "Rock", plural: "Rockçılar", color: "#f87171" },
  indie: { label: "Indie / Alternatif", plural: "Indie Kafalar", color: "#34d399" },
  electronic: { label: "Elektronik", plural: "Elektronikçiler", color: "#22d3ee" },
  metal: { label: "Metal", plural: "Metalciler", color: "#a3a3a3" },
  arabesk: { label: "Arabesk / Fantezi", plural: "Arabesk Ruhlar", color: "#fb923c" },
  turku: { label: "Türkü / Halk", plural: "Türkü Sevdalıları", color: "#a3e635" },
  jazz: { label: "Caz / Blues", plural: "Cazcılar", color: "#60a5fa" },
  latin: { label: "Latin / Reggaeton", plural: "Latin Ateşi", color: "#fb7185" },
  acoustic: { label: "Akustik / Lo-fi", plural: "Akustikçiler", color: "#fcd34d" },
};

// ─── Tüm kartlar ortak bir biçime dönüştürülür ───
export interface Item {
  id: string;
  kind: "artist" | "song";
  title: string; // sanatçı adı veya şarkı adı
  subtitle: string; // alt tür veya sanatçı adı
  artistId: string;
  genres: Partial<Record<Genre, number>>;
  sub: string;
  energy: number;
  dance: number;
  valence: number;
  acoustic: number;
  year: number;
  local: boolean;
  media: Media;
  vec: number[];
  start?: number; // önizlemede başlangıç saniyesi
}

const artistById = Object.fromEntries(ARTISTS.map((x) => [x.id, x])) as Record<string, Artist>;

// Ağırlıklar: tür bloğu en belirleyici, eksenler ince ayar yapar.
const W = { genre: 1.0, axis: 0.55, era: 0.45, local: 0.6 };
export const DIM = GENRES.length + 6;

function toVec(x: Omit<Item, "vec" | "media" | "id" | "kind" | "title" | "subtitle" | "artistId" | "sub">): number[] {
  const g = GENRES.map((k) => (x.genres[k] ?? 0) * W.genre);
  const ax = (v: number) => ((v - 50) / 50) * W.axis;
  const era = Math.max(-1, Math.min(1, (x.year - 2005) / 20)) * W.era;
  return [...g, ax(x.energy), ax(x.dance), ax(x.valence), ax(x.acoustic), era, (x.local ? 1 : -1) * W.local];
}

function artistItem(ar: Artist): Item {
  const base = { genres: ar.genres, energy: ar.energy, dance: ar.dance, valence: ar.valence, acoustic: ar.acoustic, year: ar.year, local: ar.local };
  return { id: ar.id, kind: "artist", title: ar.name, subtitle: ar.sub, artistId: ar.id, sub: ar.sub, ...base, media: MEDIA[ar.id] ?? {}, vec: toVec(base) };
}

function songItem(s: Song): Item | null {
  const ar = artistById[s.artistId];
  if (!ar) return null;
  const base = {
    genres: s.genres ?? ar.genres,
    energy: s.energy ?? ar.energy,
    dance: s.dance ?? ar.dance,
    valence: s.valence ?? ar.valence,
    acoustic: s.acoustic ?? ar.acoustic,
    year: s.year ?? ar.year,
    local: s.local ?? ar.local,
  };
  return { id: s.id, kind: "song", title: s.title, subtitle: ar.name, artistId: ar.id, sub: s.sub ?? ar.sub, ...base, media: MEDIA[s.id] ?? { art: MEDIA[ar.id]?.art }, vec: toVec(base), start: s.start };
}

export const ARTIST_ITEMS: Item[] = ARTISTS.map(artistItem);
export const SONG_ITEMS: Item[] = SONGS.map(songItem).filter(Boolean) as Item[];
export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries([...ARTIST_ITEMS, ...SONG_ITEMS].map((i) => [i.id, i]));
export const ARTIST_NAME = (id: string) => artistById[id]?.name ?? id;

export function mainGenre(g: Partial<Record<Genre, number>>): Genre {
  let best: Genre = "pop";
  let bv = -1;
  for (const k of GENRES) if ((g[k] ?? 0) > bv) { bv = g[k] ?? 0; best = k; }
  return best;
}

// ─── Vektör yardımcıları ───
export const add = (a: number[], b: number[], k = 1) => a.map((v, i) => v + b[i] * k);
export const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
export const norm = (a: number[]) => Math.sqrt(dot(a, a));
export const cosine = (a: number[], b: number[]) => {
  const n = norm(a) * norm(b);
  return n === 0 ? 0 : dot(a, b) / n;
};
export const dist = (a: number[], b: number[]) => norm(add(a, b, -1));

// ─── Seçim ve profil ───
export interface Pick {
  w: string; // kazanan (seçilen) id
  l: string; // kaybeden id
}

const LOSER_PENALTY = 0.35;

export interface Profile {
  vec: number[];
  genres: Record<Genre, number>; // yüzde (toplam 100)
  energy: number;
  dance: number;
  valence: number;
  acoustic: number;
  year: number;
  local: number; // yerli oranı (0–100)
  topGenre: Genre;
  favArtists: string[]; // en çok seçilen sanatçı id'leri
  label: string;
}

export function buildProfile(picks: Pick[]): Profile {
  let vec = new Array(DIM).fill(0);
  const gsum: Record<string, number> = {};
  const ax = { energy: 0, dance: 0, valence: 0, acoustic: 0, year: 0, local: 0 };
  const artistCount: Record<string, number> = {};
  let n = 0;
  for (const p of picks) {
    const w = ITEM_BY_ID[p.w];
    const l = ITEM_BY_ID[p.l];
    if (!w) continue;
    vec = add(vec, w.vec);
    if (l) vec = add(vec, l.vec, -LOSER_PENALTY);
    for (const [g, v] of Object.entries(w.genres)) gsum[g] = (gsum[g] ?? 0) + (v ?? 0);
    ax.energy += w.energy; ax.dance += w.dance; ax.valence += w.valence; ax.acoustic += w.acoustic;
    ax.year += w.year; ax.local += w.local ? 100 : 0;
    artistCount[w.artistId] = (artistCount[w.artistId] ?? 0) + (w.kind === "artist" ? 2 : 1);
    n++;
  }
  const total = Object.values(gsum).reduce((s, v) => s + v, 0) || 1;
  const genres = Object.fromEntries(GENRES.map((g) => [g, Math.round(((gsum[g] ?? 0) / total) * 100)])) as Record<Genre, number>;
  const d = n || 1;
  const prof = {
    vec,
    genres,
    energy: Math.round(ax.energy / d) || 50,
    dance: Math.round(ax.dance / d) || 50,
    valence: Math.round(ax.valence / d) || 50,
    acoustic: Math.round(ax.acoustic / d) || 50,
    year: Math.round(ax.year / d) || 2005,
    local: Math.round(ax.local / d),
    topGenre: mainGenre(genres),
    favArtists: Object.entries(artistCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k),
    label: "",
  };
  prof.label = personaLabel(prof);
  return prof;
}

export function moodWord(p: { energy: number; valence: number; acoustic: number; dance: number }): string {
  if (p.dance >= 72 && p.energy >= 65) return "Hareketli";
  if (p.energy >= 75 && p.valence < 45) return "Asi Ruhlu";
  if (p.energy >= 68) return "Enerjik";
  if (p.valence <= 35) return "Melankolik";
  if (p.acoustic >= 60) return "Akustik Kalpli";
  if (p.valence >= 62) return "Güneşli";
  if (p.energy <= 42) return "Sakin";
  return "Dengeli";
}

export function eraWord(year: number): string {
  if (year < 1985) return "70'ler-80'ler";
  if (year < 1998) return "90'lar";
  if (year < 2010) return "2000'ler";
  if (year < 2018) return "2010'lar";
  return "Yeni Nesil";
}

export function personaLabel(p: Omit<Profile, "label">): string {
  return `${moodWord(p)} ${GENRE_META[p.topGenre].plural}`;
}

// ─── Düello üretimi (uyarlamalı) ───
// İlk turlar keşif: farklı türleri karşılaştırır.
// Sonraki turlar derinleşme: kişinin yöneldiği türlerin içinde
// enerji/dönem/köken/duygu farkı en büyük olan ikilileri sorar.
export const ROUNDS = 20;
const EXPLORE_ROUNDS = 7;
// Herkese mutlaka bir kez gösterilecek özel kartlar: [id, hangi turda]
const FEATURED: [string, number][] = [["helalfest", 3]];

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function nextDuel(pool: Item[], picks: Pick[], skipped: string[], seed: number): [Item, Item] | null {
  const used = new Set([...picks.flatMap((p) => [p.w, p.l]), ...skipped]);
  const avail = pool.filter((i) => !used.has(i.id));
  if (avail.length < 2) return null;
  const r = rng(seed + picks.length * 7919 + skipped.length * 104729);
  const round = picks.length;

  // Bugüne kadar gösterilen ana türler
  const shownGenres: Record<string, number> = {};
  for (const id of used) {
    const it = ITEM_BY_ID[id];
    if (it) shownGenres[mainGenre(it.genres)] = (shownGenres[mainGenre(it.genres)] ?? 0) + 1;
  }

  // Özel kart: belirlenen turda, ona en benzeyen kartla eşleştirilir
  for (const [fid, at] of FEATURED) {
    const f = avail.find((i) => i.id === fid);
    if (f && round >= at) {
      const rival = avail.filter((i) => i.id !== fid).sort((p, q) => cosine(q.vec, f.vec) - cosine(p.vec, f.vec))[Math.floor(r() * 3)];
      if (rival) return r() < 0.5 ? [f, rival] : [rival, f];
    }
  }

  const sample = (arr: Item[], k: number) => {
    const c = [...arr];
    for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
    return c.slice(0, k);
  };

  // ŞARKI OYUNU: türler 20 tura eşit dağıtılır. Her turda en az gösterilmiş iki farklı tür karşılaşır;
  // tür içinde ise (keşiften sonra) kişinin profiline yakın şarkı seçilir → hem dengeli hem kişisel.
  if (pool[0]?.kind === "song") {
    const byGenre = new Map<Genre, Item[]>();
    for (const i of avail) { const g = mainGenre(i.genres); byGenre.set(g, [...(byGenre.get(g) ?? []), i]); }
    const order = [...byGenre.keys()].map((g) => ({ g, k: (shownGenres[g] ?? 0) + r() * 0.9 })).sort((a, b) => a.k - b.k).map((x) => x.g);
    if (order.length >= 2) {
      const prof = round >= EXPLORE_ROUNDS ? buildProfile(picks).vec : null;
      const pickFrom = (g: Genre) => {
        const list = byGenre.get(g)!;
        if (!prof) return sample(list, 1)[0];
        const top = list.map((i) => ({ i, s: cosine(i.vec, prof) + r() * 0.35 })).sort((a, b) => b.s - a.s);
        return top[0].i;
      };
      const x = pickFrom(order[0]);
      const y = pickFrom(order[1]);
      return r() < 0.5 ? [x, y] : [y, x];
    }
  }


  if (round < EXPLORE_ROUNDS || r() < 0.15) {
    // KEŞİF: az gösterilmiş türlerden, birbirinden en uzak ikili
    const fresh = avail.filter((i) => !(shownGenres[mainGenre(i.genres)] > 0));
    const base = fresh.length >= 2 ? fresh : avail;
    const cand = sample(base, Math.min(base.length, 14));
    let best: [Item, Item] = [cand[0], cand[1]];
    let bs = -Infinity;
    for (let i = 0; i < cand.length; i++)
      for (let j = i + 1; j < cand.length; j++) {
        if (mainGenre(cand[i].genres) === mainGenre(cand[j].genres)) continue;
        const s = dist(cand[i].vec, cand[j].vec) + r() * 0.4;
        if (s > bs) { bs = s; best = [cand[i], cand[j]]; }
      }
    return r() < 0.5 ? best : [best[1], best[0]];
  }

  // DERİNLEŞME: profile yakın adaylar, aralarında belirgin eksen farkı olan ikili
  const prof = buildProfile(picks).vec;
  const scored = avail.map((i) => ({ i, s: cosine(i.vec, prof) + r() * 0.15 })).sort((a, b) => b.s - a.s);
  const top = scored.slice(0, Math.min(10, scored.length)).map((x) => x.i);
  const axisGap = (x: Item, y: Item) =>
    Math.abs(x.energy - y.energy) / 100 +
    Math.abs(x.valence - y.valence) / 100 +
    Math.abs(x.acoustic - y.acoustic) / 100 +
    Math.min(1, Math.abs(x.year - y.year) / 25) +
    (x.local !== y.local ? 0.6 : 0);
  let best: [Item, Item] = [top[0], top[1]];
  let bs = -Infinity;
  for (let i = 0; i < top.length; i++)
    for (let j = i + 1; j < top.length; j++) {
      const s = axisGap(top[i], top[j]) + r() * 0.3;
      if (s > bs) { bs = s; best = [top[i], top[j]]; }
    }
  return r() < 0.5 ? best : [best[1], best[0]];
}

// ─── Komik müzik DNA unvanı ───
// Profilden kurallarla çıkar; ilk eşleşen kural kazanır.
export interface FunTitle { title: string; quip: string; emoji: string }
export function funTitle(p: Pick2<Profile, "genres" | "energy" | "dance" | "valence" | "acoustic" | "year" | "topGenre">): FunTitle {
  const v = (k: Genre) => p.genres[k] ?? 0;
  const top = p.topGenre;
  const second = (Object.entries(p.genres) as [Genre, number][]).filter(([k]) => k !== top).sort((x, y) => y[1] - x[1])[0]?.[0];
  if (v(top) < 16) return { emoji: "🎛️", title: "Her Telden Çalan Frekans", quip: "Playlist'in bir müzik festivali." };
  if (top !== "arabesk" && second === "arabesk" && v("arabesk") >= 12) return { emoji: "🤫", title: "Gizli Arabeskçi", quip: "Dışarıdan " + GENRE_META[top].label.toLowerCase() + ", içeriden Müslüm." };
  switch (top) {
    case "arabesk": return { emoji: "🚬", title: "Kalbi Kırık Arabesk Ruhu", quip: "Dertlerin bile sana dert yanıyor." };
    case "turku": return { emoji: "🪕", title: "Bozkırın Bağlama Ustası", quip: "Bir türkü açılsa gözlerin dolar." };
    case "rap": return p.energy >= 65
      ? { emoji: "🎤", title: "Mahallenin Trap Efsanesi", quip: "Bas gelmeden yürüyemiyorsun." }
      : { emoji: "🎧", title: "Kulaklıkta Rap, Kalpte Dert", quip: "Kafiyen hazır, derdin de." };
    case "rock": case "metal": return p.energy >= 66
      ? { emoji: "🤘", title: "Kafa Sallama Şampiyonu", quip: "Boyun ağrısı senin için madalya." }
      : { emoji: "🌧️", title: "Yağmurda Yürüyen Rockçı", quip: "Kapüşon, kulaklık, Teoman." };
    case "electronic": return { emoji: "🪩", title: "Sabah 5 Festival Ruhu", quip: "Gece bitti sanıyorlar, sen yeni ısındın." };
    case "jazz": case "latin": return { emoji: "🎷", title: "Kadife Sesli Caz Tutkunu", quip: "Kahven sade, zevkin sofistike." };
    case "rnb": return { emoji: "🌃", title: "Gece Yarısı R&B Sürücüsü", quip: "Sahil yolu, camlar açık, ses sonuna kadar." };
    case "indie": case "acoustic": return p.valence < 40
      ? { emoji: "🪟", title: "Cam Kenarı Hüzün Şairi", quip: "Otobüste cama yaslanıp klip çekersin." }
      : { emoji: "☕", title: "Kahve Dükkânı Filozofu", quip: "Gitar sesi duyunca derin düşüncelere dalarsın." };
    default:
      if (p.year < 2000) return { emoji: "📼", title: "Kasetçalar Nostaljisti", quip: "Kalemle kaset saran son nesil." };
      if (p.dance >= 66) return { emoji: "💃", title: "Düğün Pistinin Efendisi", quip: "Halay başı mendil senden sorulur." };
      if (p.valence < 45) return { emoji: "🥲", title: "Gözyaşlı Pop Divası", quip: "Sıla çalınca camdan dışarı bakarsın." };
      return { emoji: "🚐", title: "Dolmuşun Resmî DJ'i", quip: "Aux kablosu hep sende." };
  }
}
type Pick2<T, K extends keyof T> = { [P in K]: T[P] };
