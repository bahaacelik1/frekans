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
  start?: number; // önizlemenin kaçıncı saniyesinden başlasın (nakarata denk getirmek için)
  q?: string; // iTunes arama metni farklıysa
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
// Yerli ağırlıklı: 54 yerli (Helalfest dahil), 4 yabancı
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

  // Ek yerli sanatçılar
  a("uygar", "Uygar Doğanay", { arabesk: 0.7, pop: 0.5 }, "Fantezi Pop", 55, 55, 25, 45, 2020, true),
  a("muratboz", "Murat Boz", { pop: 1 }, "Türkçe Pop", 78, 85, 68, 15, 2012, true),
  a("ebrugundes", "Ebru Gündeş", { pop: 0.7, arabesk: 0.5 }, "Pop / Fantezi", 50, 45, 25, 45, 2005, true),
  a("fundaarar", "Funda Arar", { pop: 0.7, turku: 0.4 }, "Türkçe Pop", 40, 40, 40, 60, 2012, true),
  a("gokhanturkmen", "Gökhan Türkmen", { pop: 0.8, acoustic: 0.4 }, "Akustik Pop", 45, 45, 40, 60, 2018, true),
  a("mertdemir", "Mert Demir", { pop: 0.8, indie: 0.4 }, "Alternatif Pop", 60, 65, 35, 30, 2024, true),
  a("reynmen", "Reynmen", { pop: 0.7, rap: 0.4 }, "Pop Rap", 75, 82, 55, 15, 2020, true),
  a("murda", "Murda", { rap: 1, pop: 0.3 }, "Melodik Rap", 72, 80, 45, 15, 2020, true),
  a("gripin", "Gripin", { rock: 1 }, "Pop Rock", 65, 50, 35, 40, 2010, true),
  a("sebnemferah", "Şebnem Ferah", { rock: 1 }, "Türkçe Rock", 75, 45, 30, 35, 2001, true),
  a("pinhani", "Pinhani", { indie: 0.8, acoustic: 0.5 }, "Indie / Akustik", 45, 45, 45, 70, 2010, true),
  a("cemadrian", "Cem Adrian", { indie: 0.7, acoustic: 0.6 }, "Alternatif", 30, 25, 15, 70, 2014, true),
  a("kirac", "Kıraç", { rock: 0.6, turku: 0.6 }, "Anadolu Rock", 55, 40, 30, 60, 2001, true),
  a("ahmetkaya", "Ahmet Kaya", { turku: 0.8, acoustic: 0.5 }, "Özgün Müzik", 40, 25, 20, 80, 1992, true),
  a("tatlises", "İbrahim Tatlıses", { arabesk: 0.8, turku: 0.5 }, "Arabesk / Türkü", 55, 55, 30, 55, 1996, true),
  a("bergen", "Bergen", { arabesk: 1 }, "Arabesk", 35, 25, 15, 55, 1990, true),
  a("ahiyan", "Ahiyan", { pop: 0.8, indie: 0.5 }, "Indie Pop", 55, 60, 45, 45, 2023, true),
  // Türkü / Halk
  a("veysel", "Aşık Veysel", { turku: 1, acoustic: 0.7 }, "Halk Ozanı", 25, 15, 35, 95, 1970, true),
  a("musaeroglu", "Musa Eroğlu", { turku: 1, acoustic: 0.5 }, "Bağlama / Türkü", 30, 20, 30, 90, 1990, true, "Musa Eroglu"),
  a("kazim", "Kazım Koyuncu", { turku: 0.8, rock: 0.5 }, "Karadeniz Rock", 55, 45, 40, 60, 2004, true),
  // Akustik / Indie
  a("senasener", "Sena Şener", { acoustic: 1, indie: 0.5 }, "Akustik Folk", 30, 30, 30, 85, 2018, true),
  a("dedubluman", "Dedublüman", { indie: 1, pop: 0.4 }, "Indie Pop", 55, 60, 40, 40, 2021, true),
  a("evdekisaat", "Evdeki Saat", { indie: 1, rock: 0.3 }, "Indie Rock", 55, 45, 35, 45, 2019, true),
  // Elektronik
  a("burakyeter", "Burak Yeter", { electronic: 1, pop: 0.3 }, "EDM / Dance", 85, 92, 65, 5, 2016, true),
  // Caz
  a("karsu", "Karsu", { jazz: 1, pop: 0.5 }, "Caz Pop", 50, 50, 55, 60, 2016, true),
  a("aysetutuncu", "Ayşe Tütüncü", { jazz: 1, latin: 0.5 }, "Caz / Tango", 45, 50, 50, 75, 2010, true),
  // Yeni nesil rap
  a("sefo", "Sefo", { rap: 0.8, pop: 0.6 }, "Pop Rap", 72, 82, 55, 15, 2022, true),
  a("cakal", "Cakal", { rap: 1, pop: 0.3 }, "Melodik Rap", 65, 72, 40, 20, 2022, true),
  a("ati242", "Ati242", { rap: 1 }, "Yeni Nesil Rap", 75, 78, 40, 12, 2023, true),

  // Yabancı (4)
  a("weeknd", "The Weeknd", { rnb: 1, pop: 0.5 }, "Alt-R&B", 72, 75, 40, 12, 2019, false),
  a("dualipa", "Dua Lipa", { pop: 1, electronic: 0.3 }, "Dance-Pop", 85, 90, 75, 8, 2020, false),
  a("queen", "Queen", { rock: 1 }, "Klasik Rock", 78, 62, 65, 35, 1980, false),
  a("eminem", "Eminem", { rap: 1 }, "Hip-Hop", 88, 68, 35, 12, 2002, false),
];

// ───────────────────────────── ŞARKILAR ─────────────────────────────
// Popüler ve temiz (explicit olmayan) sürümler tercih edilir.
export const SONGS: Song[] = [
  // Pop
  { id: "s-simarik", title: "Şımarık", artistId: "tarkan" },
  { id: "s-kuzukuzu", title: "Kuzu Kuzu", artistId: "tarkan" },
  { id: "s-firuze", title: "Firuze", artistId: "sezen", energy: 50, valence: 55 },
  { id: "s-hadibakalim", title: "Hadi Bakalim", artistId: "sezen", energy: 65, dance: 65, valence: 60, year: 1991 },
  { id: "s-antidepresan", title: "Antidepresan", artistId: "mabel", genres: { rnb: 1, pop: 0.5 }, sub: "Türkçe R&B" },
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
  { id: "s-kelepce", title: "Kelepçe", artistId: "handeyener", genres: { electronic: 1, pop: 0.6 }, sub: "Elektro Pop", energy: 88, dance: 90 },
  { id: "s-caninbeni", title: "Canın Beni Çekti", artistId: "melike" },
  // Rap
  { id: "s-felaket", title: "Felaket", artistId: "ezhel" },
  { id: "s-nafile", title: "NAFİLE", artistId: "eraymansur" },
  { id: "s-cokagladim", title: "ÇOK AĞLADIM", artistId: "eraymansur" },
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
  { id: "s-dinlebeni", title: "Dinle Beni Bi'", artistId: "yyk", start: 10 },
  { id: "s-nalan", title: "Nalan", artistId: "emircan" },
  { id: "s-sadece", title: "Sadece", artistId: "kalben", start: 12 },
  // Arabesk / Türkü / Elektronik
  { id: "s-nilufer", title: "Nilüfer", artistId: "muslum", energy: 50, valence: 40 },
  { id: "s-banasor", title: "Bana Sor", artistId: "ferdi" },
  { id: "s-batsin", title: "Batsın Bu Dünya", artistId: "orhan" },
  { id: "s-gonuldagi", title: "Gönül Dağı", artistId: "neset" },
  { id: "s-dikenler", title: "Yürüyorum Dikenlerin Üstünde", artistId: "selda" },
  { id: "s-feel", title: "Feel", artistId: "mahmutorhan" },
  { id: "s-saveme", title: "Save Me", artistId: "mahmutorhan", q: "Mahmut Orhan Save Me Eneli" },
  { id: "s-tuesday", title: "Tuesday", artistId: "burakyeter", q: "Burak Yeter Tuesday Danelle Sandoval", local: true },
  // Türkü
  { id: "s-uzunince", title: "Uzun İnce Bir Yoldayım", artistId: "veysel" },
  { id: "s-neredesin", title: "Neredesin Sen", artistId: "neset" },
  { id: "s-mihriban", title: "Mihriban", artistId: "musaeroglu", q: "Musa Eroglu Mihriban" },
  { id: "s-gelevera", title: "Gelevera Deresi", artistId: "kazim", q: "Kazım Koyuncu Gelevera Deresi" },
  // Akustik / Indie
  { id: "s-haydisoyle", title: "Haydi Söyle", artistId: "kalben" },
  { id: "s-sevmemeliyiz", title: "Sevmemeliyiz", artistId: "senasener" },
  { id: "s-sakladigin", title: "Sakladığın Bir Şeyler Var", artistId: "dedubluman" },
  { id: "s-sarmasik", title: "Sarmaşık", artistId: "evdekisaat" },
  // Caz
  { id: "s-jestoldu", title: "Jest Oldu", artistId: "karsu" },
  { id: "s-tangoblues", title: "Tango Blues", artistId: "aysetutuncu" },
  // Ek yerli şarkılar
  { id: "s-gel", title: "Gel", artistId: "uygar" },
  { id: "s-koptum", title: "Koptum Bu Gece", artistId: "uygar", energy: 70, dance: 70 },
  { id: "s-janti", title: "Janti", artistId: "muratboz" },
  { id: "s-uzuleceksin", title: "Üzüleceksin", artistId: "muratboz" },
  { id: "s-olumsuz", title: "Ölümsüz Aşklar", artistId: "ebrugundes" },
  { id: "s-yakgel", title: "Yak Gel", artistId: "fundaarar" },
  { id: "s-bitmesin", title: "Bitmesin", artistId: "gokhanturkmen" },
  { id: "s-olmazlara", title: "Olmazlara Vuruluyorum", artistId: "mertdemir" },
  { id: "s-misafir", title: "bu gece misafirinim", artistId: "eraymansur" },
  { id: "s-alisamadim", title: "Alışamadım", artistId: "eraymansur", q: "MANSUR ERAY067 Alışamadım" },
  { id: "s-aya", title: "AYA", artistId: "murda" },
  { id: "s-boylekahpe", title: "Böyle Kahpedir Dünya", artistId: "gripin" },
  { id: "s-durmayagmur", title: "Durma Yağmur Durma", artistId: "gripin" },
  { id: "s-mayin", title: "Mayın Tarlası", artistId: "sebnemferah" },
  { id: "s-buaskfazla", title: "Bu Aşk Fazla Sana", artistId: "sebnemferah" },
  { id: "s-benisen", title: "Beni Sen İnandır", artistId: "pinhani" },
  { id: "s-dunyaya", title: "Dön Bak Dünyaya", artistId: "pinhani", genres: { acoustic: 1, indie: 0.5 }, sub: "Akustik" },
  { id: "s-bensenicok", title: "Ben Seni Çok Sevdim", artistId: "cemadrian", genres: { acoustic: 1, indie: 0.5 }, sub: "Akustik" },
  { id: "s-endamin", title: "Endamın Yeter", artistId: "kirac" },
  { id: "s-tasduvarlar", title: "Taş Duvarlar", artistId: "kirac" },
  { id: "s-kumgibi", title: "Kum Gibi", artistId: "ahmetkaya", start: 14 },
  { id: "s-nesevdalar", title: "Ne Sevdalar Yaşadım", artistId: "tatlises" },
  { id: "s-acilarin", title: "Acıların Kadını", artistId: "bergen" },
  { id: "s-kralinkizi", title: "Kralın Kızı", artistId: "ahiyan" },
  // Yeni nesil rap
  { id: "s-bilmemmi", title: "Bilmem Mi?", artistId: "sefo" },
  { id: "s-asksolsun", title: "Aşk Olsun", artistId: "cakal" },
  { id: "s-keske", title: "Keşke", artistId: "ati242", q: "Ati242 BLOK3 Keşke" },
  { id: "s-sebebiyar", title: "Sebebi Yar", artistId: "blok3" },
  // Yabancı
  { id: "s-blinding", title: "Blinding Lights", artistId: "weeknd", energy: 80, dance: 80, valence: 55 },
  { id: "s-levitating", title: "Levitating", artistId: "dualipa" },
  { id: "s-bohemian", title: "Bohemian Rhapsody", artistId: "queen" },
];
