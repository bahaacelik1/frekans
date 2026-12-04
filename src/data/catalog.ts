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
  q?: string; // iTunes arama adı farklıysa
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
  q?: string,
): Artist => ({ id, name, genres, sub, energy, dance, valence, acoustic, year, local, q });

// ───────────────────────────── SANATÇILAR ─────────────────────────────
// Yerli ağırlıklı: 39 yerli, 10 yabancı
export const ARTISTS: Artist[] = [
  // Pop — yerli
  a("tarkan", "Tarkan", { pop: 1 }, "Türkçe Pop", 75, 85, 75, 20, 1997, true),
  a("sezen", "Sezen Aksu", { pop: 0.8, acoustic: 0.3 }, "Türk Sanat Pop", 40, 35, 35, 55, 1992, true),
  a("mabel", "Mabel Matiz", { pop: 0.8, indie: 0.4 }, "Alternatif Pop", 55, 60, 45, 35, 2016, true),
  a("hadise", "Hadise", { pop: 1 }, "Dance-Pop", 82, 88, 72, 12, 2012, true),
  a("simge", "Simge", { pop: 1 }, "Türkçe Pop", 72, 82, 62, 15, 2018, true),
  a("zeynepbastik", "Zeynep Bastık", { pop: 1 }, "Türkçe Pop", 65, 72, 55, 25, 2021, true),
  a("kenan", "Kenan Doğulu", { pop: 1 }, "Türkçe Pop", 75, 80, 70, 20, 2006, true),
  a("mustafasandal", "Mustafa Sandal", { pop: 1 }, "Türkçe Pop", 72, 80, 65, 20, 2000, true),
  a("sertab", "Sertab Erener", { pop: 1 }, "Türkçe Pop", 70, 75, 60, 25, 2003, true),
  a("ajda", "Ajda Pekkan", { pop: 1 }, "Klasik Türk Pop", 60, 65, 65, 30, 1985, true),
  a("sila", "Sıla", { pop: 0.9, acoustic: 0.3 }, "Türkçe Pop", 50, 50, 35, 45, 2012, true),
  a("handeyener", "Hande Yener", { pop: 0.9, electronic: 0.3 }, "Dance-Pop", 80, 85, 65, 12, 2006, true),
  // Şaka kartı: iTunes'ta yok, önizlemesi yok, özel kapak public/helalfest.svg
  a("helalfest", "Helalfest", { pop: 1 }, "Kız Grubu · Helal Versiyon", 78, 80, 85, 25, 2025, true),
  a("melike", "Melike Şahin", { pop: 0.7, indie: 0.5 }, "Alternatif Pop", 55, 55, 40, 50, 2022, true),
  // Rap — yerli
  a("ezhel", "Ezhel", { rap: 1 }, "Türkçe Rap", 70, 80, 55, 20, 2018, true),
  a("blok3", "Blok3", { rap: 1, pop: 0.3 }, "Melodik Rap", 62, 70, 35, 20, 2024, true),
  a("eraymansur", "Eray067 & Mansur607", { rap: 1, arabesk: 0.3 }, "Arabesk Rap", 60, 65, 30, 25, 2025, true, "ERAY067 & MANSUR"),
  a("lvbel", "Lvbel C5", { rap: 1, electronic: 0.2 }, "Trap", 85, 85, 55, 8, 2025, true),
  a("uzi", "Uzi", { rap: 1 }, "Trap", 85, 80, 45, 10, 2021, true),
  a("motive", "Motive", { rap: 1 }, "Türkçe Rap", 75, 78, 45, 15, 2021, true),
  a("semicenk", "Semicenk", { rap: 0.6, arabesk: 0.7 }, "Arabesk Rap", 50, 50, 20, 40, 2023, true),
  // Rock — yerli
  a("duman", "Duman", { rock: 1 }, "Türkçe Rock", 75, 50, 40, 35, 2005, true),
  a("manga", "maNga", { rock: 1, metal: 0.5 }, "Nu-Metal", 87, 50, 45, 12, 2009, true),
  a("morveotesi", "Mor ve Ötesi", { rock: 1 }, "Alternatif Rock", 75, 50, 40, 30, 2004, true),
  a("teoman", "Teoman", { rock: 0.9, acoustic: 0.3 }, "Soft Rock", 50, 40, 30, 50, 2001, true),
  a("barismanco", "Barış Manço", { rock: 0.8, turku: 0.4 }, "Anadolu Rock", 60, 62, 72, 50, 1981, true),
  a("cemkaraca", "Cem Karaca", { rock: 0.8, turku: 0.4 }, "Anadolu Rock", 60, 45, 35, 45, 1976, true),
  a("athena", "Athena", { rock: 0.9, latin: 0.2 }, "Ska Punk", 88, 75, 75, 25, 2004, true),
  a("model", "Model", { rock: 1 }, "Alternatif Rock", 65, 45, 30, 35, 2011, true),
  // Indie — yerli
  a("adamlar", "Adamlar", { indie: 1, rock: 0.4 }, "Indie Rock", 58, 50, 40, 45, 2016, true),
  a("dkt", "Dolu Kadehi Ters Tut", { indie: 1 }, "Indie Pop", 62, 62, 55, 45, 2019, true),
  a("yyk", "Yüzyüzeyken Konuşuruz", { indie: 1, acoustic: 0.4 }, "Indie Pop", 50, 55, 45, 50, 2018, true),
  a("emircan", "Emir Can İğrek", { indie: 0.8, acoustic: 0.6 }, "Akustik Indie", 40, 40, 30, 75, 2020, true),
  a("kalben", "Kalben", { acoustic: 1, indie: 0.5 }, "Akustik / Folk", 30, 35, 40, 85, 2017, true),
  // Arabesk
  a("muslum", "Müslüm Gürses", { arabesk: 1 }, "Arabesk", 35, 25, 15, 60, 1985, true),
  a("ferdi", "Ferdi Tayfur", { arabesk: 1 }, "Arabesk", 40, 30, 15, 55, 1990, true),
  a("orhan", "Orhan Gencebay", { arabesk: 1, turku: 0.3 }, "Arabesk", 45, 30, 20, 65, 1976, true),
  // Türkü / Halk
  a("neset", "Neşet Ertaş", { turku: 1, acoustic: 0.6 }, "Bozlak / Türkü", 30, 20, 30, 95, 1975, true),
  a("selda", "Selda Bağcan", { turku: 0.9, rock: 0.4 }, "Özgün Müzik", 55, 40, 35, 70, 1976, true),
  // Elektronik — yerli
  a("mahmutorhan", "Mahmut Orhan", { electronic: 1 }, "Deep House", 60, 80, 50, 15, 2017, true),

  // Yabancı (10)
  a("weeknd", "The Weeknd", { rnb: 1, pop: 0.5 }, "Alt-R&B", 72, 75, 40, 12, 2019, false),
  a("dualipa", "Dua Lipa", { pop: 1, electronic: 0.3 }, "Dance-Pop", 85, 90, 75, 8, 2020, false),
  a("billie", "Billie Eilish", { pop: 0.7, indie: 0.5 }, "Alternatif Pop", 45, 60, 30, 35, 2019, false),
  a("edsheeran", "Ed Sheeran", { pop: 0.8, acoustic: 0.6 }, "Akustik Pop", 50, 65, 60, 70, 2016, false),
  a("coldplay", "Coldplay", { rock: 0.7, pop: 0.5 }, "Alternatif Rock", 60, 50, 50, 45, 2008, false),
  a("queen", "Queen", { rock: 1 }, "Klasik Rock", 78, 62, 65, 35, 1980, false),
  a("arcticmonkeys", "Arctic Monkeys", { rock: 0.8, indie: 0.8 }, "Indie Rock", 70, 65, 45, 30, 2013, false),
  a("eminem", "Eminem", { rap: 1 }, "Hip-Hop", 88, 68, 35, 12, 2002, false),
  a("linkinpark", "Linkin Park", { rock: 0.7, metal: 0.6 }, "Nu-Metal", 88, 45, 30, 12, 2003, false),
  a("daftpunk", "Daft Punk", { electronic: 1 }, "French House", 80, 90, 72, 5, 2005, false),
];

// ───────────────────────────── ŞARKILAR ─────────────────────────────
// Popüler ve temiz (explicit olmayan) sürümler tercih edilir.
export const SONGS: Song[] = [
  // Pop
  { id: "s-simarik", title: "Şımarık", artistId: "tarkan" },
  { id: "s-kuzukuzu", title: "Kuzu Kuzu", artistId: "tarkan" },
  { id: "s-firuze", title: "Firuze", artistId: "sezen", energy: 50, valence: 55 },
  { id: "s-gidiyorum", title: "Gidiyorum", artistId: "sezen", energy: 45, valence: 30 },
  { id: "s-antidepresan", title: "Antidepresan", artistId: "mabel" },
  { id: "s-oylekolaysa", title: "Öyle Kolaysa", artistId: "mabel", energy: 65, dance: 75 },
  { id: "s-dumtektek", title: "Düm Tek Tek", artistId: "hadise" },
  { id: "s-yanki", title: "Yankı", artistId: "simge" },
  { id: "s-uslanmiyor", title: "Uslanmıyor Bu", artistId: "zeynepbastik" },
  { id: "s-cakkidi", title: "Çakkıdı", artistId: "kenan" },
  { id: "s-ayabenzer", title: "Aya Benzer", artistId: "mustafasandal" },
  { id: "s-everyway", title: "Everyway That I Can", artistId: "sertab" },
  { id: "s-bambaska", title: "Bambaşka Biri", artistId: "ajda" },
  { id: "s-yanbenimle", title: "Yan Benimle", artistId: "sila" },
  { id: "s-aceleetme", title: "Acele Etme", artistId: "handeyener" },
  { id: "s-caninbeni", title: "Canın Beni Çekti", artistId: "melike" },
  // Rap
  { id: "s-geceler", title: "Geceler", artistId: "ezhel" },
  { id: "s-felaket", title: "Felaket", artistId: "ezhel" },
  { id: "s-kirginim", title: "Kırgınım", artistId: "blok3" },
  { id: "s-kusurabakma", title: "KUSURA BAKMA", artistId: "blok3" },
  { id: "s-nafile", title: "NAFİLE", artistId: "eraymansur" },
  { id: "s-cokagladim", title: "ÇOK AĞLADIM", artistId: "eraymansur" },
  { id: "s-taktaktak", title: "TAK TAK TAK", artistId: "lvbel" },
  { id: "s-paparazzi", title: "PAPARAZZI", artistId: "uzi" },
  { id: "s-yuceask", title: "Yüce Aşk", artistId: "motive" },
  { id: "s-batikgemi", title: "Batık Gemi", artistId: "semicenk" },
  { id: "s-cikmaz", title: "Çıkmaz Bir Sokakta", artistId: "semicenk" },
  // Rock
  { id: "s-buaksam", title: "Bu Akşam", artistId: "duman" },
  { id: "s-sendendaha", title: "Senden Daha Güzel", artistId: "duman", energy: 55, valence: 45 },
  { id: "s-birkadin", title: "Bir Kadın Çizeceksin", artistId: "manga" },
  { id: "s-birderdim", title: "Bir Derdim Var", artistId: "morveotesi" },
  { id: "s-istanbulda", title: "İstanbul'da Sonbahar", artistId: "teoman" },
  { id: "s-gulpembe", title: "Gülpembe", artistId: "barismanco", energy: 40, valence: 35, dance: 35 },
  { id: "s-resimdeki", title: "Resimdeki Gözyaşları", artistId: "cemkaraca" },
  { id: "s-arsizgonul", title: "Arsız Gönül", artistId: "athena" },
  { id: "s-degmesin", title: "Değmesin Ellerimiz", artistId: "model" },
  // Indie / Akustik
  { id: "s-sarilirim", title: "Sarılırım Birine", artistId: "adamlar" },
  { id: "s-gitme", title: "Gitme", artistId: "dkt" },
  { id: "s-dinlebeni", title: "Dinle Beni Bi'", artistId: "yyk" },
  { id: "s-nalan", title: "Nalan", artistId: "emircan" },
  { id: "s-sadece", title: "Sadece", artistId: "kalben" },
  // Arabesk / Türkü / Elektronik
  { id: "s-paramparca", title: "Paramparça", artistId: "muslum" },
  { id: "s-banasor", title: "Bana Sor", artistId: "ferdi" },
  { id: "s-batsin", title: "Batsın Bu Dünya", artistId: "orhan" },
  { id: "s-gonuldagi", title: "Gönül Dağı", artistId: "neset" },
  { id: "s-yazgazeteci", title: "Yaz Gazeteci Yaz", artistId: "selda" },
  { id: "s-feel", title: "Feel", artistId: "mahmutorhan" },
  // Yabancı
  { id: "s-blinding", title: "Blinding Lights", artistId: "weeknd", energy: 80, dance: 80, valence: 55 },
  { id: "s-levitating", title: "Levitating", artistId: "dualipa" },
  { id: "s-badguy", title: "bad guy", artistId: "billie" },
  { id: "s-perfect", title: "Perfect", artistId: "edsheeran", energy: 35, dance: 45 },
  { id: "s-yellow", title: "Yellow", artistId: "coldplay" },
  { id: "s-bohemian", title: "Bohemian Rhapsody", artistId: "queen" },
  { id: "s-doiwanna", title: "Do I Wanna Know?", artistId: "arcticmonkeys", energy: 60 },
  { id: "s-loseyourself", title: "Lose Yourself", artistId: "eminem" },
  { id: "s-intheend", title: "In the End", artistId: "linkinpark" },
  { id: "s-getlucky", title: "Get Lucky", artistId: "daftpunk" },
];
