/*
 * FREKANS MÜZİK KATALOĞU
 * ----------------------------------------------------------------------------
 * 1. oyun sanatçı düellolarını (ARTISTS), 2. oyun şarkı düellolarını (SONGS) kullanır.
 *
 * Her kayıt şu boyutlarda etiketlenir:
 *   genres   : ana tür ağırlıkları (0–1). Birden fazla tür olabilir: { rock: 1, indie: 0.4 }
 *   sub      : alt tür etiketi (ekranda görünür)
 *   energy   : 0 sakin  … 100 hareketli
 *   dance    : 0 dinlemelik … 100 oynatır
 *   valence  : 0 hüzünlü … 100 neşeli
 *   acoustic : 0 elektronik … 100 akustik
 *   year     : dönem (yaklaşık yıl)
 *   local    : true = yerli, false = yabancı
 *
 * Şarkılarda boş bırakılan alanlar sanatçıdan devralınır.
 * Kapak ve önizleme bilgileri `npm run artwork` ile media.json'a yazılır.
 */

export const GENRES = [
  "pop",
  "rnb",
  "rap",
  "rock",
  "indie",
  "electronic",
  "metal",
  "arabesk",
  "turku",
  "jazz",
  "latin",
  "acoustic",
] as const;
export type Genre = (typeof GENRES)[number];

export interface Traits {
  energy: number;
  dance: number;
  valence: number;
  acoustic: number;
  year: number;
  local: boolean;
}

export interface Artist extends Traits {
  id: string;
  name: string;
  genres: Partial<Record<Genre, number>>;
  sub: string;
}

export interface Song extends Partial<Traits> {
  id: string;
  title: string;
  artistId: string;
  genres?: Partial<Record<Genre, number>>;
  sub?: string;
}

const a = (
  id: string,
  name: string,
  genres: Partial<Record<Genre, number>>,
  sub: string,
  energy: number,
  dance: number,
  valence: number,
  acoustic: number,
  year: number,
  local: boolean,
): Artist => ({ id, name, genres, sub, energy, dance, valence, acoustic, year, local });

// ───────────────────────────── SANATÇILAR ─────────────────────────────
// (ÖRNEK LİSTE — etkinlik listesi gelince güncellenecek)
export const ARTISTS: Artist[] = [
  // Pop — yerli
  a("tarkan", "Tarkan", { pop: 1 }, "Türkçe Pop", 75, 85, 75, 20, 1997, true),
  a("sezen", "Sezen Aksu", { pop: 0.8, acoustic: 0.3 }, "Türk Sanat Pop", 40, 35, 35, 55, 1992, true),
  a("mabel", "Mabel Matiz", { pop: 0.8, indie: 0.4 }, "Alternatif Pop", 55, 60, 45, 35, 2016, true),
  a("hadise", "Hadise", { pop: 1 }, "Dance-Pop", 82, 88, 72, 12, 2012, true),
  a("edis", "Edis", { pop: 1 }, "Türkçe Pop", 75, 85, 70, 15, 2018, true),
  // Pop — yabancı
  a("dualipa", "Dua Lipa", { pop: 1, electronic: 0.3 }, "Dance-Pop", 85, 90, 75, 8, 2020, false),
  a("taylor", "Taylor Swift", { pop: 1 }, "Global Pop", 62, 65, 60, 35, 2016, false),
  a("harry", "Harry Styles", { pop: 1, rock: 0.2 }, "Pop Rock", 65, 70, 62, 35, 2021, false),
  a("edsheeran", "Ed Sheeran", { pop: 0.8, acoustic: 0.6 }, "Akustik Pop", 50, 65, 60, 70, 2016, false),
  // R&B
  a("weeknd", "The Weeknd", { rnb: 1, pop: 0.5 }, "Alt-R&B", 72, 75, 40, 12, 2019, false),
  a("sza", "SZA", { rnb: 1 }, "Contemporary R&B", 50, 62, 40, 30, 2022, false),
  a("frankocean", "Frank Ocean", { rnb: 1, indie: 0.4 }, "Neo-Soul", 35, 45, 35, 45, 2014, false),
  // Rap — yerli
  a("ezhel", "Ezhel", { rap: 1 }, "Türkçe Rap", 70, 80, 55, 20, 2018, true),
  a("ceza", "Ceza", { rap: 1 }, "Old School", 88, 62, 45, 15, 2004, true),
  a("sagopa", "Sagopa Kajmer", { rap: 1 }, "Melankolik Rap", 45, 45, 25, 40, 2008, true),
  // Rap — yabancı
  a("eminem", "Eminem", { rap: 1 }, "Hip-Hop", 88, 68, 35, 12, 2002, false),
  a("kendrick", "Kendrick Lamar", { rap: 1 }, "Conscious Rap", 72, 72, 40, 20, 2017, false),
  a("travis", "Travis Scott", { rap: 1, electronic: 0.2 }, "Trap", 82, 72, 35, 8, 2018, false),
  // Rock — yerli
  a("duman", "Duman", { rock: 1 }, "Türkçe Rock", 75, 50, 40, 35, 2005, true),
  a("manga", "maNga", { rock: 1, metal: 0.5 }, "Nu-Metal", 87, 50, 45, 12, 2009, true),
  a("barismanco", "Barış Manço", { rock: 0.8, turku: 0.4 }, "Anadolu Rock", 60, 62, 72, 50, 1981, true),
  a("cemkaraca", "Cem Karaca", { rock: 0.8, turku: 0.4 }, "Anadolu Rock", 60, 45, 35, 45, 1976, true),
  a("teoman", "Teoman", { rock: 0.9, acoustic: 0.3 }, "Soft Rock", 50, 40, 30, 50, 2001, true),
  // Rock — yabancı
  a("queen", "Queen", { rock: 1 }, "Klasik Rock", 78, 62, 65, 35, 1980, false),
  a("arcticmonkeys", "Arctic Monkeys", { rock: 0.8, indie: 0.8 }, "Indie Rock", 70, 65, 45, 30, 2013, false),
  a("nirvana", "Nirvana", { rock: 1 }, "Grunge", 88, 45, 30, 20, 1992, false),
  a("coldplay", "Coldplay", { rock: 0.7, pop: 0.5 }, "Alternatif Rock", 60, 50, 50, 45, 2008, false),
  // Metal
  a("metallica", "Metallica", { metal: 1, rock: 0.4 }, "Heavy Metal", 95, 30, 30, 12, 1991, false),
  a("linkinpark", "Linkin Park", { rock: 0.7, metal: 0.6 }, "Nu-Metal", 88, 45, 30, 12, 2003, false),
  // Indie — yerli
  a("adamlar", "Adamlar", { indie: 1, rock: 0.4 }, "Indie Rock", 58, 50, 40, 45, 2015, true),
  a("yyk", "Yüzyüzeyken Konuşuruz", { indie: 1, acoustic: 0.4 }, "Indie Pop", 50, 55, 45, 50, 2017, true),
  a("dkt", "Dolu Kadehi Ters Tut", { indie: 1 }, "Indie Pop", 62, 62, 55, 45, 2016, true),
  // Arabesk
  a("muslum", "Müslüm Gürses", { arabesk: 1 }, "Arabesk", 35, 25, 15, 60, 1985, true),
  a("ferdi", "Ferdi Tayfur", { arabesk: 1 }, "Arabesk", 40, 30, 15, 55, 1980, true),
  a("orhan", "Orhan Gencebay", { arabesk: 1, turku: 0.3 }, "Arabesk", 45, 30, 20, 65, 1976, true),
  // Türkü / Halk
  a("neset", "Neşet Ertaş", { turku: 1, acoustic: 0.6 }, "Bozlak / Türkü", 30, 20, 30, 95, 1975, true),
  a("selda", "Selda Bağcan", { turku: 0.9, rock: 0.4 }, "Özgün Müzik", 55, 40, 35, 70, 1976, true),
  // Elektronik
  a("daftpunk", "Daft Punk", { electronic: 1 }, "French House", 80, 90, 72, 5, 2005, false),
  a("avicii", "Avicii", { electronic: 1, pop: 0.4 }, "EDM", 85, 80, 75, 20, 2013, false),
  a("mahmutorhan", "Mahmut Orhan", { electronic: 1 }, "Deep House", 60, 80, 50, 15, 2017, true),
  // Caz / Soul
  a("norah", "Norah Jones", { jazz: 1, acoustic: 0.5 }, "Vokal Caz", 25, 40, 45, 88, 2002, false),
  a("amy", "Amy Winehouse", { jazz: 0.8, rnb: 0.5 }, "Soul", 55, 60, 40, 55, 2007, false),
  // Latin
  a("badbunny", "Bad Bunny", { latin: 1, rap: 0.3 }, "Reggaeton", 80, 88, 60, 10, 2022, false),
  a("shakira", "Shakira", { latin: 0.8, pop: 0.6 }, "Latin Pop", 82, 88, 72, 25, 2005, false),
];

// ───────────────────────────── ŞARKILAR ─────────────────────────────
// title + artistId yeterli; özel bir şarkıysa alanları ezebilirsin.
export const SONGS: Song[] = [
  { id: "s-simarik", title: "Şımarık", artistId: "tarkan" },
  { id: "s-gidiyorum", title: "Gidiyorum", artistId: "sezen", energy: 45, valence: 30 },
  { id: "s-antidepresan", title: "Antidepresan", artistId: "mabel" },
  { id: "s-dumtektek", title: "Düm Tek Tek", artistId: "hadise" },
  { id: "s-cokcok", title: "Çok Çok", artistId: "edis" },
  { id: "s-levitating", title: "Levitating", artistId: "dualipa" },
  { id: "s-shakeitoff", title: "Shake It Off", artistId: "taylor", energy: 80, valence: 85 },
  { id: "s-asitwas", title: "As It Was", artistId: "harry" },
  { id: "s-perfect", title: "Perfect", artistId: "edsheeran", energy: 35, dance: 45 },
  { id: "s-blinding", title: "Blinding Lights", artistId: "weeknd", energy: 80, dance: 80, valence: 55 },
  { id: "s-killbill", title: "Kill Bill", artistId: "sza" },
  { id: "s-thinkin", title: "Thinkin Bout You", artistId: "frankocean" },
  { id: "s-geceler", title: "Geceler", artistId: "ezhel" },
  { id: "s-galiba", title: "Galiba", artistId: "sagopa" },
  { id: "s-loseyourself", title: "Lose Yourself", artistId: "eminem" },
  { id: "s-humble", title: "HUMBLE.", artistId: "kendrick" },
  { id: "s-sickomode", title: "SICKO MODE", artistId: "travis" },
  { id: "s-buaksam", title: "Bu Akşam", artistId: "duman" },
  { id: "s-birkadin", title: "Bir Kadın Çizeceksin", artistId: "manga" },
  { id: "s-gulpembe", title: "Gülpembe", artistId: "barismanco", energy: 40, valence: 35, dance: 35 },
  { id: "s-resimdeki", title: "Resimdeki Gözyaşları", artistId: "cemkaraca" },
  { id: "s-istanbulda", title: "İstanbul'da Sonbahar", artistId: "teoman" },
  { id: "s-bohemian", title: "Bohemian Rhapsody", artistId: "queen" },
  { id: "s-doiwanna", title: "Do I Wanna Know?", artistId: "arcticmonkeys", energy: 60 },
  { id: "s-teenspirit", title: "Smells Like Teen Spirit", artistId: "nirvana" },
  { id: "s-yellow", title: "Yellow", artistId: "coldplay" },
  { id: "s-nothingelse", title: "Nothing Else Matters", artistId: "metallica", energy: 50, acoustic: 50 },
  { id: "s-intheend", title: "In the End", artistId: "linkinpark" },
  { id: "s-ruyamda", title: "Rüyamda Buluttum", artistId: "adamlar" },
  { id: "s-paramparca", title: "Paramparça", artistId: "muslum" },
  { id: "s-batsin", title: "Batsın Bu Dünya", artistId: "orhan" },
  { id: "s-gonuldagi", title: "Gönül Dağı", artistId: "neset" },
  { id: "s-yazgazeteci", title: "Yaz Gazeteci Yaz", artistId: "selda" },
  { id: "s-getlucky", title: "Get Lucky", artistId: "daftpunk" },
  { id: "s-wakemeup", title: "Wake Me Up", artistId: "avicii" },
  { id: "s-feel", title: "Feel", artistId: "mahmutorhan" },
  { id: "s-dontknow", title: "Don't Know Why", artistId: "norah" },
  { id: "s-backtoblack", title: "Back to Black", artistId: "amy" },
  { id: "s-titi", title: "Tití Me Preguntó", artistId: "badbunny" },
  { id: "s-hips", title: "Hips Don't Lie", artistId: "shakira" },
];
